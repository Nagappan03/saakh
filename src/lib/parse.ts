import Papa from "papaparse";
import type { Txn } from "./types";

const num = (s: unknown): number => {
  if (s === null || s === undefined) return 0;
  const t = String(s).replace(/[₹,\s]/g, "").replace(/\((.*)\)/, "-$1");
  if (!t || t === "-") return 0;
  const n = Number(t.replace(/(CR|DR)$/i, ""));
  return Number.isFinite(n) ? n : 0;
};

export function toIsoDate(s: string): string | null {
  const t = s.trim();
  let m = t.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);
  if (m) { const y = m[3].length === 2 ? `20${m[3]}` : m[3]; return `${y}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`; }
  m = t.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  const months: Record<string, string> = { jan:"01",feb:"02",mar:"03",apr:"04",may:"05",jun:"06",jul:"07",aug:"08",sep:"09",oct:"10",nov:"11",dec:"12" };
  m = t.match(/^(\d{1,2})[\s\-]([A-Za-z]{3})[a-z]*[\s\-,]+(\d{2,4})$/);
  if (m && months[m[2].toLowerCase()]) { const y = m[3].length === 2 ? `20${m[3]}` : m[3]; return `${y}-${months[m[2].toLowerCase()]}-${m[1].padStart(2, "0")}`; }
  return null;
}

/** Parses common Indian bank CSV exports by guessing columns from the header row. */
export function parseCsv(text: string): Txn[] {
  const res = Papa.parse<string[]>(text.trim(), { skipEmptyLines: true });
  const rows = res.data as string[][];
  const headerIdx = rows.findIndex(r => r.some(c => /date/i.test(c)) && r.some(c => /narration|description|particular|remark/i.test(c)));
  if (headerIdx < 0) throw new Error("Couldn't find a header row with Date and Narration columns");
  const h = rows[headerIdx].map(c => c.toLowerCase());
  const col = (re: RegExp) => h.findIndex(c => re.test(c));
  const iDate = col(/date/), iNar = col(/narration|description|particular|remark/);
  const iDr = col(/withdraw|debit|\bdr\b/), iCr = col(/deposit|credit|\bcr\b/), iBal = col(/balance/);
  const iAmt = col(/^amount/), iType = col(/type|dr\/cr|cr\/dr/);
  const out: Txn[] = [];
  for (const r of rows.slice(headerIdx + 1)) {
    const date = toIsoDate(r[iDate] ?? "");
    if (!date) continue;
    let debit = iDr >= 0 ? Math.abs(num(r[iDr])) : 0;
    let credit = iCr >= 0 ? Math.abs(num(r[iCr])) : 0;
    if (iAmt >= 0 && iDr < 0 && iCr < 0) {
      const a = num(r[iAmt]); const ty = (r[iType] ?? "").toLowerCase();
      if (ty.startsWith("d") || a < 0) debit = Math.abs(a); else credit = Math.abs(a);
    }
    if (!debit && !credit) continue;
    out.push({ date, narration: (r[iNar] ?? "").trim(), debit, credit, balance: iBal >= 0 ? num(r[iBal]) : null });
  }
  return out;
}

/** Line parser for text-based PDF statements: DATE  NARRATION  [DEBIT]  [CREDIT]  BALANCE. */
export function parseStatementText(text: string): Txn[] {
  const out: Txn[] = [];
  let prevBal: number | null = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/\s+$/, "");
    const m = line.match(/^\s*(\d{2}[\/\-]\d{2}[\/\-]\d{2,4})\s+(.+?)\s+([\d,]+\.\d{2})(?:\s+([\d,]+\.\d{2}))?(?:\s+([\d,]+\.\d{2}))?\s*$/);
    if (!m) continue;
    const date = toIsoDate(m[1]); if (!date) continue;
    const nums = [m[3], m[4], m[5]].filter(Boolean).map(num);
    const balance = nums[nums.length - 1];
    let amt = nums.length >= 2 ? nums[nums.length - 2] : 0;
    let debit = 0, credit = 0;
    if (nums.length === 3) { debit = nums[0]; credit = nums[1]; }
    else if (prevBal !== null) { if (balance >= prevBal) credit = amt; else debit = amt; }
    else { if (/\bCR\b|\/CR\/|DEPOSIT|NEFT CR|RETURN/i.test(m[2])) credit = amt; else debit = amt; }
    if (!debit && !credit && amt) credit = amt;
    out.push({ date, narration: m[2].trim(), debit, credit, balance });
    prevBal = balance;
    amt = 0;
  }
  return out;
}
