import type { NewTxn } from "../data/finance";
import { categorize } from "../data/finance";

const norm = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");

function parseDate(s: string): string {
  s = (s || "").trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = s.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})/);
  if (m) {
    let [, d, mo, y] = m;
    if (y.length === 2) y = "20" + y;
    return `${y}-${mo.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }
  return new Date().toISOString().slice(0, 10);
}

// CSV line split that respects quoted fields
function splitLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') q = !q;
    else if (c === "," && !q) { out.push(cur); cur = ""; }
    else cur += c;
  }
  out.push(cur);
  return out.map((s) => s.trim().replace(/^"|"$/g, ""));
}

const toNum = (v: string | undefined) => {
  if (!v) return NaN;
  const n = parseFloat(v.replace(/[, ₹]/g, ""));
  return isNaN(n) ? NaN : n;
};

export async function parseStatementCsv(file: File): Promise<NewTxn[]> {
  const text = await file.text();
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length);
  if (!lines.length) return [];

  // locate the header row
  let headerIdx = 0;
  let cols: string[] = [];
  for (let i = 0; i < Math.min(lines.length, 20); i++) {
    const c = splitLine(lines[i]).map(norm);
    const hasDate = c.some((x) => x.includes("date"));
    const hasMoney = c.some((x) =>
      ["debit", "credit", "amount", "withdrawal", "deposit", "narration", "description", "particular"].some((k) => x.includes(k))
    );
    if (hasDate && hasMoney) { headerIdx = i; cols = c; break; }
  }
  if (!cols.length) cols = splitLine(lines[0]).map(norm);

  const find = (...keys: string[]) => cols.findIndex((c) => keys.some((k) => c.includes(k)));
  const di = find("date");
  const desci = find("narration", "description", "particular", "remarks", "details", "transaction");
  const debiti = find("debit", "withdrawal");
  const crediti = find("credit", "deposit");
  const amounti = find("amount");

  const txns: NewTxn[] = [];
  for (let i = headerIdx + 1; i < lines.length; i++) {
    const r = splitLine(lines[i]);
    if (!r.length || r.every((x) => !x)) continue;

    const dateStr = di >= 0 ? r[di] : "";
    const label = (desci >= 0 ? r[desci] : r.find((x) => x && isNaN(toNum(x)))) || "Transaction";

    const deb = toNum(r[debiti]);
    const cred = toNum(r[crediti]);
    const amt = toNum(r[amounti]);

    let amount = NaN;
    let type: "income" | "expense" = "expense";
    if (!isNaN(deb) && deb > 0) { amount = deb; type = "expense"; }
    else if (!isNaN(cred) && cred > 0) { amount = cred; type = "income"; }
    else if (!isNaN(amt)) { amount = Math.abs(amt); type = amt < 0 ? "expense" : "income"; }

    if (isNaN(amount) || amount <= 0) continue;

    const { category, confidence } = categorize(label, type);
    txns.push({
      amount,
      type,
      category,
      label: label.slice(0, 80),
      txn_date: parseDate(dateStr),
      note: null,
      mood: null,
      confidence,
      source: "statement",
    });
  }
  return txns;
}
