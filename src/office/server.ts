import { getCloudflareContext } from "@opennextjs/cloudflare";
import { collections, FROZEN, schemas, SINGLE, type Collection } from "./types.ts";
import { checkTotp, newTotpSecret } from "./totp.ts";

type Statement = { bind(...v: unknown[]): Statement; first<T = any>(): Promise<T | null>; all<T = any>(): Promise<{ results: T[] }>; run(): Promise<{ meta: { changes: number } }> };
type DB = { prepare(sql: string): Statement; batch(s: Statement[]): Promise<unknown> };

const COOKIE = "office";
const IDLE = 12 * 3600e3, LONGEST = 14 * 24 * 3600e3;
const TRIES = 5, LOCK = 15 * 60e3;
const HEX = /^[0-9a-f]{64}$/;

class Refuse extends Error {
  constructor(public status: number, message: string) { super(message); }
}
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b as ArrayBuffer)].map((x) => x.toString(16).padStart(2, "0")).join("");
const sha = async (s: string) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
const random = (n: number) => hex(crypto.getRandomValues(new Uint8Array(n)));
/** Compares digests, so the time taken says nothing about the secret. */
const same = async (a: string, b: string) => (await sha(a)) === (await sha(b));

const reply = (body: unknown, status = 200, cookie?: string) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...(cookie !== undefined && { "Set-Cookie": cookie }) } });

async function limit(db: DB, ip: string) {
  // Counted before the check, so parallel guesses can't slip past the limit.
  const now = Date.now();
  const row = await db.prepare("INSERT INTO attempts (ip, count, since) VALUES (?1, 1, ?2) ON CONFLICT (ip) DO UPDATE SET count = CASE WHEN since < ?3 THEN 1 ELSE count + 1 END, since = CASE WHEN since < ?3 THEN ?2 ELSE since END RETURNING count").bind(ip, now, now - LOCK).first<{ count: number }>();
  if (row!.count > TRIES) throw new Refuse(429, "Too many attempts. Wait 15 minutes, then try again.");
}
const log = (db: DB, kind: string, device: string) => db.prepare("INSERT INTO events (at, kind, device) VALUES (?, ?, ?)").bind(new Date().toISOString(), kind, device);

export async function handle(req: Request, path: string): Promise<Response> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    const { DB: db, OFFICE_SETUP_CODE: setupCode } = env as unknown as { DB?: DB; OFFICE_SETUP_CODE?: string };
    if (!db) throw new Refuse(503, "The database isn’t connected.");
    const url = new URL(req.url);
    const secure = process.env.NODE_ENV === "production";
    const ip = req.headers.get("cf-connecting-ip") ?? "local";
    const device = (req.headers.get("user-agent") ?? "").slice(0, 200);
    const cookie = (value: string, age: number) => `${COOKIE}=${value}; Path=/office; HttpOnly; SameSite=Strict; Max-Age=${age}${secure ? "; Secure" : ""}`;
    const token = /(?:^|;\s*)office=([0-9a-f]{64})/.exec(req.headers.get("cookie") ?? "")?.[1];
    const tokenHash = token ? await sha(token) : "";

    let body: any = {};
    if (req.method === "POST") {
      const origin = req.headers.get("origin");
      if (!origin || new URL(origin).host !== (req.headers.get("host") ?? url.host) || !req.headers.get("content-type")?.startsWith("application/json")) throw new Refuse(403, "That request didn’t come from this page.");
      const raw = await req.text();
      if (raw.length > (path === "import" ? 8e6 : 4e5)) throw new Refuse(413, "That’s too much to save at once.");
      try { body = JSON.parse(raw); } catch { throw new Refuse(400, "That request couldn’t be read."); }
      if (!body || typeof body !== "object") throw new Refuse(400, "That request couldn’t be read.");
    }

    const now = Date.now();
    const session = token ? await db.prepare("SELECT seen FROM sessions WHERE token = ? AND seen > ? AND created > ?").bind(tokenHash, now - IDLE, now - LONGEST).first<{ seen: number }>() : null;
    const owner = () => db.prepare("SELECT salt, hash, totp, totp_step FROM owner WHERE id = 1").first<{ salt: string; hash: string; totp: string | null; totp_step: number }>();
    const signIn = async (extra: Statement[] = [], kind = "Signed in") => {
      const fresh = random(32);
      await db.batch([
        ...extra,
        db.prepare("DELETE FROM sessions WHERE seen < ? OR created < ?").bind(now - IDLE, now - LONGEST),
        db.prepare("INSERT INTO sessions (token, created, seen, device) VALUES (?, ?, ?, ?)").bind(await sha(fresh), now, now, device),
        db.prepare("DELETE FROM attempts WHERE ip = ?").bind(ip),
        log(db, kind, device),
      ]);
      return reply({ ok: true }, 200, cookie(fresh, LONGEST / 1000));
    };
    const checkKey = (k: unknown): string => { if (typeof k !== "string" || !HEX.test(k)) throw new Refuse(400, "That password couldn’t be read."); return k; };

    const route = `${req.method} ${path}`;
    if (route === "GET state") {
      const o = await owner();
      return reply({ ready: !!o, signedIn: !!session, salt: o?.salt ?? null, twoStep: !!o?.totp });
    }
    if (route === "POST setup") {
      await limit(db, ip);
      if (await owner()) throw new Refuse(409, "This office already has an owner. Sign in instead.");
      if (!setupCode || setupCode.length < 20) throw new Refuse(503, "The setup code isn’t set on the server yet.");
      if (typeof body.code !== "string" || !(await same(body.code.trim(), setupCode))) throw new Refuse(401, "That setup code isn’t right.");
      if (typeof body.salt !== "string" || !/^[0-9a-f]{32}$/.test(body.salt)) throw new Refuse(400, "That request couldn’t be read.");
      return await signIn([db.prepare("INSERT INTO owner (id, salt, hash, created_at) VALUES (1, ?, ?, ?)").bind(body.salt, await sha(checkKey(body.key)), new Date().toISOString())], "Office opened");
    }
    if (route === "POST login") {
      await limit(db, ip);
      const o = await owner();
      if (!o || !(await same(o.hash, await sha(checkKey(body.key))))) {
        await log(db, "Sign-in refused", device).run();
        throw new Refuse(401, "That password isn’t right.");
      }
      if (o.totp) {
        if (!/^\d{6}$/.test(body.code ?? "")) return reply({ needsCode: true });
        const step = await checkTotp(o.totp, body.code);
        // Each code works once.
        const used = step === null ? null : await db.prepare("UPDATE owner SET totp_step = ?1 WHERE id = 1 AND totp_step < ?1").bind(step).run();
        if (!used?.meta.changes) {
          await log(db, "Code refused", device).run();
          throw new Refuse(401, "That code isn’t right, or it’s been used. Wait for the next one.");
        }
      }
      return await signIn();
    }

    // Everything below needs a session.
    if (!session) throw new Refuse(401, "Sign in first.");
    if (now - session.seen > 5 * 60e3) await db.prepare("UPDATE sessions SET seen = ? WHERE token = ?").bind(now, tokenHash).run();

    if (route === "POST logout") {
      await db.prepare(body.everywhere ? "DELETE FROM sessions WHERE ? <> ''" : "DELETE FROM sessions WHERE token = ?").bind(tokenHash).run();
      return reply({ ok: true }, 200, cookie("", 0));
    }
    if (route === "GET data") {
      const { results } = await db.prepare("SELECT collection, id, version, data, created_at, updated_at FROM records WHERE voided = 0 ORDER BY created_at").all();
      return reply({ records: results.map((r) => ({ collection: r.collection, id: r.id, version: r.version, createdAt: r.created_at, updatedAt: r.updated_at, data: JSON.parse(r.data) })) });
    }
    if (route === "POST save") {
      const items = body.items;
      if (!Array.isArray(items) || !items.length || items.length > 100) throw new Refuse(400, "There’s nothing to save.");
      const reason = String(body.reason ?? "").slice(0, 500);
      const at = new Date().toISOString();
      const saved: object[] = [];
      const statements = items.map((i: any) => {
        const c = i.collection as Collection;
        if (!collections.includes(c) || typeof i.id !== "string" || !/^[a-z0-9-]{1,64}$/.test(i.id)) throw new Refuse(400, "That record type isn’t known.");
        if (SINGLE.includes(c) && (i.id !== "main" || i.void)) throw new Refuse(400, "That record can’t be removed.");
        const base = Number.isInteger(i.version) ? i.version : 0;
        if (base && FROZEN.includes(c)) throw new Refuse(409, "That record is kept as it was first written. Add a new one instead.");
        if (i.void) return db.prepare("UPDATE records SET voided = 1, version = ?, reason = ?, updated_at = ? WHERE collection = ? AND id = ?").bind(base + 1, reason, at, c, i.id);
        const parsed = schemas[c].safeParse(i.data);
        if (!parsed.success) throw new Refuse(422, parsed.error.issues.map((x) => `${x.path.join(".")}: ${x.message}`).join(". "));
        const data = JSON.stringify(parsed.data);
        saved.push({ collection: c, id: i.id, version: base + 1, createdAt: at, updatedAt: at, data: parsed.data });
        return base
          ? db.prepare("UPDATE records SET data = ?, voided = 0, version = ?, reason = ?, updated_at = ? WHERE collection = ? AND id = ?").bind(data, base + 1, reason, at, c, i.id)
          : db.prepare("INSERT INTO records (collection, id, version, data, reason, created_at, updated_at) VALUES (?, ?, 1, ?, ?, ?, ?)").bind(c, i.id, data, reason, at, at);
      });
      try {
        await db.batch(statements);
      } catch (e) {
        if (/version conflict|UNIQUE/.test(String(e))) throw new Refuse(409, "This was changed somewhere else. Reload to see the latest, then make your change again.");
        throw e;
      }
      return reply({ saved });
    }
    if (route === "GET history") {
      const c = url.searchParams.get("collection"), id = url.searchParams.get("id"), before = Number(url.searchParams.get("before")) || Number.MAX_SAFE_INTEGER;
      const q = c && id
        ? db.prepare("SELECT * FROM history WHERE collection = ? AND record_id = ? AND seq < ? ORDER BY seq DESC LIMIT 100").bind(c, id, before)
        : db.prepare("SELECT * FROM history WHERE seq < ? ORDER BY seq DESC LIMIT 100").bind(before);
      return reply({ history: (await q.all()).results.map((h) => ({ ...h, data: JSON.parse(h.data) })) });
    }
    if (route === "GET security") {
      const [events, sessions] = await Promise.all([db.prepare("SELECT at, kind, device FROM events ORDER BY seq DESC LIMIT 20").all(), db.prepare("SELECT count(*) AS n FROM sessions WHERE seen > ? AND created > ?").bind(now - IDLE, now - LONGEST).first()]);
      return reply({ events: events.results, sessions: sessions!.n });
    }
    if (route === "GET export") {
      const [records, history] = await Promise.all([db.prepare("SELECT * FROM records ORDER BY created_at").all(), db.prepare("SELECT * FROM history ORDER BY seq").all()]);
      const open = (r: any) => ({ ...r, data: JSON.parse(r.data) });
      return reply({ format: "personal-office/1", exportedAt: new Date().toISOString(), records: records.results.map(open), history: history.results.map(open) });
    }
    if (route === "POST import") {
      if (body.format !== "personal-office/1" || !Array.isArray(body.records)) throw new Refuse(400, "That file isn’t a backup from this office.");
      const have = new Set((await db.prepare("SELECT collection || '/' || id AS k FROM records").all()).results.map((r) => r.k));
      const fresh = body.records.filter((r: any) => !have.has(`${r.collection}/${r.id}`));
      const at = new Date().toISOString();
      const statements = fresh.map((r: any) => {
        const schema = schemas[r.collection as Collection];
        const parsed = schema?.safeParse(r.data);
        if (!parsed?.success || typeof r.id !== "string" || !/^[a-z0-9-]{1,64}$/.test(r.id)) throw new Refuse(422, "Part of that backup couldn’t be read, so nothing was added.");
        return db.prepare("INSERT INTO records (collection, id, version, data, voided, reason, created_at, updated_at) VALUES (?, ?, 1, ?, ?, 'Restored from a backup', ?, ?)").bind(r.collection, r.id, JSON.stringify(parsed.data), r.voided ? 1 : 0, typeof r.created_at === "string" ? r.created_at.slice(0, 30) : at, at);
      });
      if (statements.length) await db.batch(statements);
      return reply({ added: statements.length, skipped: body.records.length - statements.length });
    }

    // Changing how you sign in needs the password again.
    const confirm = async () => {
      await limit(db, ip);
      const o = (await owner())!;
      if (!(await same(o.hash, await sha(checkKey(body.key))))) throw new Refuse(403, "That password isn’t right.");
      await db.prepare("DELETE FROM attempts WHERE ip = ?").bind(ip).run();
      return o;
    };
    if (route === "POST password") {
      await confirm();
      if (typeof body.salt !== "string" || !/^[0-9a-f]{32}$/.test(body.salt)) throw new Refuse(400, "That request couldn’t be read.");
      await db.batch([db.prepare("UPDATE owner SET salt = ?, hash = ? WHERE id = 1").bind(body.salt, await sha(checkKey(body.newKey))), db.prepare("DELETE FROM sessions WHERE token <> ?").bind(tokenHash), log(db, "Password changed", device)]);
      return reply({ ok: true });
    }
    if (route === "GET twostep") return reply({ secret: newTotpSecret() });
    if (route === "POST twostep") {
      await confirm();
      if (body.off) {
        await db.batch([db.prepare("UPDATE owner SET totp = NULL WHERE id = 1"), log(db, "Two-step sign-in turned off", device)]);
        return reply({ ok: true });
      }
      if (!/^[A-Z2-7]{32}$/.test(body.secret ?? "")) throw new Refuse(400, "That request couldn’t be read.");
      const step = await checkTotp(body.secret, String(body.code ?? ""));
      if (step === null) throw new Refuse(422, "That code doesn’t match. Check that the time on your phone is right.");
      await db.batch([db.prepare("UPDATE owner SET totp = ?, totp_step = ? WHERE id = 1").bind(body.secret, step), log(db, "Two-step sign-in turned on", device)]);
      return reply({ ok: true });
    }
    throw new Refuse(404, "Not found.");
  } catch (e) {
    if (e instanceof Refuse) return reply({ error: e.message }, e.status);
    // The message only: never the request, which may hold figures.
    console.error("office", e instanceof Error ? e.message.slice(0, 200) : "error");
    return reply({ error: "Something went wrong on the server. Nothing was changed." }, 500);
  }
}
