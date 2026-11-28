/* Generates synthetic bank statements for three made-up Indore businesses (clearly fictional demo data). */
import fs from "node:fs";
import path from "node:path";
import PDFDocument from "pdfkit";

let seed = 42;
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
const round = (n: number) => Math.round(n);

const FIRST = ["Rahul","Pooja","Amit","Sneha","Vikas","Neha","Rohit","Anjali","Suresh","Kavita","Manoj","Priya","Deepak","Ritu","Ajay","Swati","Nitin","Meena","Arjun","Divya","Sanjay","Komal","Harsh","Shalini","Gaurav","Payal","Ankit","Rekha","Yash","Sonal"];
const LAST = ["Verma","Jain","Patidar","Sharma","Joshi","Malviya","Rathore","Agrawal","Dubey","Chouhan","Yadav","Gupta","Soni","Mishra","Khandelwal"];
const APPS = ["PHONEPE","GPAY","PAYTM","BHIM"];
const payerPool = (n: number) => Array.from({ length: n }, () => `${pick(FIRST)} ${pick(LAST)}`.toUpperCase());

interface Row { date: string; narration: string; debit: number; credit: number }
interface Biz {
  file: string; name: string; account: string; opening: number;
  dailyUpi: [number, number]; ticket: [number, number]; payers: number; regularShare: number;
  cashDepositWeekly: number; suppliers: string[]; supplierPct: number; rent: number; wages: number;
  emi?: { name: string; amt: number }; bounceMonths?: string[]; monthFactor?: number[]; growth: number; festivalBoost: number;
  personalWithdraw: number; posSales?: number; b2b?: string[];
}

const BIZ: Biz[] = [
  { file: "sharma-kirana", name: "SHARMA KIRANA STORE", account: "XXXXXXXX4821", opening: 38000,
    dailyUpi: [28, 45], ticket: [60, 900], payers: 420, regularShare: 0.55, cashDepositWeekly: 22000,
    suppliers: ["BALAJI TRADERS SIYAGANJ", "MALWA FMCG DISTRIBUTORS", "HINDUSTAN AGENCIES INDORE"], supplierPct: 0.78,
    rent: 18000, wages: 12000, growth: 0.035, festivalBoost: 0.35, personalWithdraw: 25000 },
  { file: "sarafa-poha-corner", name: "ANNAPURNA POHA CORNER", account: "XXXXXXXX7730", opening: 6500,
    dailyUpi: [22, 40], ticket: [20, 120], payers: 700, regularShare: 0.35, cashDepositWeekly: 9000,
    suppliers: ["SHREE GANESH POHA MILLS", "MAHALAXMI DAIRY", "INDORE GAS AGENCY"], supplierPct: 0.62,
    rent: 0, wages: 6000, growth: 0.0, festivalBoost: 0.25, personalWithdraw: 18000, monthFactor: [1, 0.72, 0.8, 1.05, 1.2, 1.0] },
  { file: "malwa-namkeen-works", name: "MALWA NAMKEEN WORKS", account: "XXXXXXXX1166", opening: 120000,
    dailyUpi: [8, 16], ticket: [300, 4000], payers: 160, regularShare: 0.4, cashDepositWeekly: 15000,
    suppliers: ["DEWAS OIL REFINERY", "RAJ BESAN UDYOG", "KHANDELWAL PACKAGING"], supplierPct: 0.72,
    rent: 32000, wages: 68000, emi: { name: "BAJAJ FINANCE LTD", amt: 46500 }, bounceMonths: ["2026-08", "2026-10"], monthFactor: [1, 0.7, 0.65, 0.95, 1.1, 0.9],
    growth: 0.015, festivalBoost: 0.6, personalWithdraw: 40000, posSales: 0,
    b2b: ["AGRAWAL NAMKEEN BHANDAR", "VIJAY NAGAR MART"] },
];

const pad = (n: number) => String(n).padStart(2, "0");
function* days(from: Date, to: Date) { for (let d = new Date(from); d <= to; d.setDate(d.getDate() + 1)) yield new Date(d); }
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const ref = () => String(Math.floor(rnd() * 9e11) + 1e11);

function build(b: Biz): Row[] {
  const rows: Row[] = [];
  const payers = payerPool(b.payers);
  const regulars = payers.slice(0, Math.floor(b.payers * 0.15));
  const start = new Date(2026, 5, 1), end = new Date(2026, 10, 27);
  let mi = 0, lastMonth = 5;
  for (const d of days(start, end)) {
    if (d.getMonth() !== lastMonth) { mi++; lastMonth = d.getMonth(); }
    const m = d.getMonth();
    const festival = (m === 9 && d.getDate() >= 15) || (m === 10 && d.getDate() <= 12) ? b.festivalBoost : 0;
    const factor = (1 + b.growth * mi) * (b.monthFactor?.[mi] ?? 1) * (1 + festival) * (d.getDay() === 0 ? 1.25 : 1);
    const n = round((b.dailyUpi[0] + rnd() * (b.dailyUpi[1] - b.dailyUpi[0])) * factor);
    let upiTotal = 0;
    for (let i = 0; i < n; i++) {
      const who = rnd() < b.regularShare ? pick(regulars) : pick(payers);
      const amt = round(b.ticket[0] + rnd() ** 2 * (b.ticket[1] - b.ticket[0]));
      upiTotal += amt;
      if (i < 6 || rnd() < 0.08) rows.push({ date: iso(d), narration: `UPI/CR/${ref()}/${who}/${pick(APPS)}`, debit: 0, credit: amt });
      else upiTotal -= 0; // batched below
    }
    // remaining small UPI credits batched per day to keep statement readable
    const listed = rows.filter(r => r.date === iso(d) && r.narration.startsWith("UPI/CR")).reduce((s, r) => s + r.credit, 0);
    const rest = upiTotal - listed;
    if (rest > 0) rows.push({ date: iso(d), narration: `UPI/CR/SETTLEMENT/${n} TXNS/MERCHANT QR`, debit: 0, credit: rest });
    if (b.b2b && rnd() < 0.3) rows.push({ date: iso(d), narration: `NEFT CR-${pick(b.b2b)}-INV${Math.floor(rnd()*900+100)}`, debit: 0, credit: round((30000 + rnd() * 50000) * (b.monthFactor?.[mi] ?? 1) * (1 + festival)) });
    if (d.getDay() === 1) rows.push({ date: iso(d), narration: "CASH DEPOSIT BY SELF CDM INDORE", debit: 0, credit: round(b.cashDepositWeekly * (0.8 + rnd() * 0.4) * (1 + festival)) });
    if (d.getDay() === 3 || d.getDay() === 6) {
      const s = pick(b.suppliers);
      rows.push({ date: iso(d), narration: `UPI/DR/${ref()}/${s}/PURCHASE`, debit: 0, credit: 0 } as Row);
      rows[rows.length - 1].debit = -1; // placeholder, filled after weekly sales known
    }
    if (d.getDate() === 5 && b.rent) rows.push({ date: iso(d), narration: "IMPS/DR/SHOP RENT/LANDLORD", debit: b.rent, credit: 0 });
    if (d.getDate() === 7) rows.push({ date: iso(d), narration: "BILLPAY/DR/MPPKVVCL INDORE ELECTRICITY", debit: round(1800 + rnd() * 2500 + (b.wages > 50000 ? 9000 : 0)), credit: 0 });
    if (d.getDate() === 1 || d.getDate() === 15) rows.push({ date: iso(d), narration: "UPI/DR/STAFF SALARY/WAGES", debit: round(b.wages / 2), credit: 0 });
    if (d.getDate() === 10 && b.emi) {
      rows.push({ date: iso(d), narration: `ACH D- ${b.emi.name} EMI`, debit: b.emi.amt, credit: 0 });
      if (b.bounceMonths?.some(bm => iso(d).startsWith(bm))) {
        rows.push({ date: iso(d), narration: `ACH RETURN ${b.emi.name} INSUFFICIENT FUNDS`, debit: 0, credit: b.emi.amt });
        rows.push({ date: iso(d), narration: "ACH RTN CHGS INCL GST", debit: 590, credit: 0 });
        rows.push({ date: iso(new Date(d.getFullYear(), d.getMonth(), 14)), narration: `ACH D- ${b.emi.name} EMI REPRESENT`, debit: b.emi.amt, credit: 0 });
      }
    }
    if (d.getDate() === 20) rows.push({ date: iso(d), narration: "ATM WDL INDORE MG ROAD", debit: b.personalWithdraw, credit: 0 });
    if (d.getDate() === 25 && rnd() < 0.5) rows.push({ date: iso(d), narration: "UPI/DR/JIO PREPAID RECHARGE", debit: 349, credit: 0 });
  }
  // fill supplier payments as share of trailing 3-4 days inflow
  let trailing = 0;
  for (const r of rows) {
    if (r.credit > 0 && !r.narration.startsWith("ACH RETURN")) trailing += r.credit;
    if (r.debit === -1) { r.debit = round(trailing * b.supplierPct * (0.9 + rnd() * 0.2)); trailing = 0; }
  }
  rows.sort((a, z) => a.date.localeCompare(z.date));
  return rows;
}

function withBalance(rows: Row[], opening: number) {
  let bal = opening;
  return rows.map(r => { bal += r.credit - r.debit; return { ...r, balance: Math.round(bal * 100) / 100 }; });
}

const out = path.join(process.cwd(), "public", "samples");
fs.mkdirSync(out, { recursive: true });
for (const b of BIZ) {
  const rows = withBalance(build(b), b.opening);
  const csv = ["Date,Narration,Withdrawal (Dr),Deposit (Cr),Balance",
    ...rows.map(r => `${r.date.split("-").reverse().join("/")},"${r.narration}",${r.debit ? r.debit.toFixed(2) : ""},${r.credit ? r.credit.toFixed(2) : ""},${r.balance.toFixed(2)}`)].join("\n");
  fs.writeFileSync(path.join(out, `${b.file}.csv`), csv);
  // PDF version, laid out like a typical bank statement export
  const doc = new PDFDocument({ size: "A4", margin: 36 });
  doc.pipe(fs.createWriteStream(path.join(out, `${b.file}.pdf`)));
  doc.fontSize(13).text("DEMO BANK OF MALWA  -  ACCOUNT STATEMENT (SYNTHETIC SAMPLE)", { align: "left" });
  doc.fontSize(9).text(`Account name: ${b.name}    A/c No: ${b.account}    Branch: INDORE    Period: 01/06/2026 to 27/11/2026`);
  doc.moveDown(0.5);
  doc.font("Courier").fontSize(7);
  doc.text("DATE        NARRATION                                              DEBIT        CREDIT        BALANCE");
  for (const r of rows) {
    const line = `${r.date.split("-").reverse().join("/")}  ${r.narration.slice(0, 52).padEnd(52)}  ${(r.debit ? r.debit.toFixed(2) : "").padStart(11)}  ${(r.credit ? r.credit.toFixed(2) : "").padStart(12)}  ${r.balance.toFixed(2).padStart(13)}`;
    doc.text(line);
  }
  doc.end();
  console.log(b.file, rows.length, "rows");
}
