"use client";
import { useState } from "react";

// Small working models of a decision described in a case study. The rule matches the real product; the names are invented.

type Row = { id: number; text: string; amount: number };

function Shell({ title, message, onReset, children }: { title: string; message: string; onReset: () => void; children: React.ReactNode }) {
  return (
    <div className="trial" role="group" aria-label={title}>
      <div className="trial-head">
        <h3>{title}</h3>
        <button type="button" className="trial-reset" onClick={onReset}>Start again</button>
      </div>
      {children}
      <p className="trial-message" role="status">{message}</p>
      <p className="trial-note">A small model of the real rule. The names and amounts are invented.</p>
      <noscript>
        <p className="trial-note">The buttons need JavaScript.</p>
      </noscript>
    </div>
  );
}

/** Four characters that change whenever the list of parties changes. */
const fingerprint = (parties: string[]) => {
  let h = 2166136261;
  for (const c of parties.join("|")) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0).toString(16).padStart(8, "0").slice(0, 4);
};
const PARTIES = ["Lakeview Transport, the client", "Baobab Holdings, the other side"];
const LATE = ["T. Example, a director of Baobab", "Riverside Farm, a creditor"];

function Approval() {
  const [parties, setParties] = useState(PARTIES);
  const [approved, setApproved] = useState<string | null>(null);
  const [message, setMessage] = useState("Approve the check, add a party, then try to accept the client.");
  const [accepted, setAccepted] = useState(false);
  const now = fingerprint(parties);
  const valid = approved === now;
  const reset = () => {
    setParties(PARTIES);
    setApproved(null);
    setAccepted(false);
    setMessage("Approve the check, add a party, then try to accept the client.");
  };
  return (
    <Shell title="Try to slip a party past the check" message={message} onReset={reset}>
      <ul className="trial-rows">
        {parties.map((p) => <li key={p}>{p}</li>)}
      </ul>
      <dl className="trial-facts">
        <div><dt>Parties now</dt><dd>{now}</dd></div>
        <div data-state={approved ? (valid ? "good" : "bad") : undefined}>
          <dt>Approval covers</dt>
          <dd>{approved ?? "nothing yet"}{approved && !valid && ", void"}</dd>
        </div>
      </dl>
      <div className="trial-buttons">
        <button type="button" disabled={accepted || valid} onClick={() => { setApproved(now); setMessage(`Approved by a partner, for exactly these ${parties.length} parties.`); }}>
          Approve as partner
        </button>
        <button
          type="button"
          disabled={accepted || parties.length === PARTIES.length + LATE.length}
          onClick={() => {
            setParties([...parties, LATE[parties.length - PARTIES.length]]);
            setMessage(approved ? "The parties changed, so the approval no longer counts." : "Party added. Nothing has been approved yet.");
          }}
        >
          Add a party
        </button>
        <button
          type="button"
          disabled={accepted}
          onClick={() => {
            if (valid) {
              setAccepted(true);
              setMessage("Accepted. The client and the matter open together.");
            } else setMessage(approved ? `Refused. The approval covers ${approved}, but the parties are now ${now}.` : "Refused. No partner has approved this check.");
          }}
        >
          Accept the client
        </button>
      </div>
    </Shell>
  );
}

const SHEET: Row[] = [
  { id: 14, text: "Amina, rose perfume 50 ml", amount: 25 },
  { id: 15, text: "Amina, rose perfume 50 ml", amount: 25 },
  { id: 16, text: "Brian, cedar perfume 30 ml", amount: 18 },
];

function Importer() {
  const [rows, setRows] = useState(SHEET);
  const [seen, setSeen] = useState<number[]>([]);
  const [message, setMessage] = useState("Rows 14 and 15 are identical, and both are real sales. Import the sheet twice.");
  const total = rows.filter((r) => seen.includes(r.id)).reduce((n, r) => n + r.amount, 0);
  const reset = () => {
    setRows(SHEET);
    setSeen([]);
    setMessage("Rows 14 and 15 are identical, and both are real sales. Import the sheet twice.");
  };
  return (
    <Shell title="Try to import the same sale twice" message={message} onReset={reset}>
      <ol className="trial-rows">
        {rows.map((r) => (
          <li key={r.id} data-in={seen.includes(r.id) || undefined}>
            <span>Row {r.id}. {r.text}</span>
            <span>${r.amount}{seen.includes(r.id) && ", imported"}</span>
          </li>
        ))}
      </ol>
      <dl className="trial-facts">
        <div><dt>Sales recorded</dt><dd>{seen.length}</dd></div>
        <div><dt>Total</dt><dd>${total}</dd></div>
      </dl>
      <div className="trial-buttons">
        <button
          type="button"
          onClick={() => {
            const fresh = rows.filter((r) => !seen.includes(r.id));
            setSeen(rows.map((r) => r.id));
            setMessage(
              fresh.length === rows.length
                ? `${fresh.length} sales imported, including both identical ones.`
                : `${fresh.length} new, ${rows.length - fresh.length} already imported from the same rows and skipped.`,
            );
          }}
        >
          Import the sheet
        </button>
        <button
          type="button"
          disabled={rows.length > SHEET.length}
          onClick={() => {
            setRows([...rows, { id: 17, text: "Amina, rose perfume 50 ml", amount: 25 }]);
            setMessage("Amina bought a third bottle. It looks like the others, but it’s a new row.");
          }}
        >
          Add another identical sale
        </button>
      </div>
    </Shell>
  );
}

const FEE = 75;
const PAID = 40;

function Payment() {
  const [state, setState] = useState<"owed" | "reported" | "matched" | "missing">("owed");
  const messages = {
    owed: "A parent owes $75 for the term. Report a payment as the parent.",
    reported: "The bursar can see it, but the balance hasn’t moved. A report isn’t money received.",
    matched: "Matched to the statement. The balance drops and a receipt is issued.",
    missing: "It wasn’t on the statement, so it’s marked as not received. The balance never changed.",
  };
  return (
    <Shell title="Try to pay without paying" message={messages[state]} onReset={() => setState("owed")}>
      <dl className="trial-facts">
        <div><dt>Balance</dt><dd>${state === "matched" ? FEE - PAID : FEE}</dd></div>
        <div data-state={state === "matched" ? "good" : undefined}><dt>Money received</dt><dd>${state === "matched" ? PAID : 0}</dd></div>
        <div><dt>Waiting to be checked</dt><dd>${state === "reported" ? PAID : 0}</dd></div>
      </dl>
      <div className="trial-buttons">
        <button type="button" disabled={state === "reported" || state === "matched"} onClick={() => setState("reported")}>Parent: I sent ${PAID}</button>
        <button type="button" disabled={state !== "reported"} onClick={() => setState("matched")}>Bursar: it’s on the statement</button>
        <button type="button" disabled={state !== "reported"} onClick={() => setState("missing")}>Bursar: it isn’t there</button>
      </div>
    </Shell>
  );
}

const TRIALS: Record<string, () => React.JSX.Element> = { acta: Approval, "luxe-esscents": Importer, "school-system": Payment };

export default function Trial({ slug }: { slug: string }) {
  const Found = TRIALS[slug];
  return Found ? <Found /> : null;
}
