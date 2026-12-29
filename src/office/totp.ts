const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export function newTotpSecret() {
  return [...crypto.getRandomValues(new Uint8Array(32))].map((b) => ABC[b % 32]).join("");
}
function decode(secret: string) {
  let bits = "";
  for (const c of secret) bits += ABC.indexOf(c).toString(2).padStart(5, "0");
  return new Uint8Array((bits.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2)));
}
export async function totpAt(secret: string, step: number) {
  const key = await crypto.subtle.importKey("raw", decode(secret), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const msg = new DataView(new ArrayBuffer(8));
  msg.setUint32(0, Math.floor(step / 2 ** 32));
  msg.setUint32(4, step >>> 0);
  const h = new Uint8Array(await crypto.subtle.sign("HMAC", key, msg.buffer));
  const o = h[19] & 15;
  const n = ((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1e6).padStart(6, "0");
}
/** The matching time step, one either side for clock drift, or null. */
export async function checkTotp(secret: string, code: string, now = Date.now()) {
  const step = Math.floor(now / 30000);
  for (const s of [step, step - 1, step + 1]) if ((await totpAt(secret, s)) === code) return s;
  return null;
}
