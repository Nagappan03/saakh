import type { Metrics, MonthRow, Txn } from "./types";

export const BUSINESS_IN = new Set(["upi_sales", "card_pos_sales", "cash_deposit", "bank_transfer_in"]);
const DIGITAL_IN = new Set(["upi_sales", "card_pos_sales", "bank_transfer_in"]);
const OPERATING_OUT = new Set(["supplier", "rent", "utilities", "wages", "tax", "bank_charges", "transfer_out", "other_expense"]);

const sum = (a: number[]) => a.reduce((s, x) => s + x, 0);
const mean = (a: number[]) => (a.length ? sum(a) / a.length : 0);
const sd = (a: number[]) => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) ** 2))); };

export function computeMetrics(txns: Txn[]): Metrics {
  const sorted = [...txns].sort((a, b) => a.date.localeCompare(b.date));
  const periodStart = sorted[0].date, periodEnd = sorted[sorted.length - 1].date;
  const byMonth = new Map<string, Txn[]>();
  for (const t of sorted) { const k = t.date.slice(0, 7); byMonth.set(k, [...(byMonth.get(k) ?? []), t]); }

  // end-of-day balances
  const eod = new Map<string, number>();
  for (const t of sorted) if (t.balance !== null) eod.set(t.date, t.balance);

  const payerMonths = new Map<string, Set<string>>();
  const payerAmt = new Map<string, number>();
  const monthly: MonthRow[] = [];
  for (const [month, ts] of byMonth) {
    const inflow = sum(ts.filter(t => BUSINESS_IN.has(t.category!)).map(t => t.credit));
    const outflow = sum(ts.map(t => t.debit));
    const payers = new Set<string>();
    for (const t of ts) if (t.category === "upi_sales" && t.counterparty && !/SETTLEMENT|TXNS/i.test(t.counterparty)) {
      payers.add(t.counterparty);
      payerMonths.set(t.counterparty, (payerMonths.get(t.counterparty) ?? new Set()).add(month));
    }
    for (const t of ts) if (BUSINESS_IN.has(t.category!) && t.counterparty) payerAmt.set(t.counterparty, (payerAmt.get(t.counterparty) ?? 0) + t.credit);
    const bals = [...eod.entries()].filter(([d]) => d.startsWith(month)).map(([, b]) => b);
    monthly.push({ month, inflow, outflow, net: inflow - outflow, upiPayers: payers.size, avgBalance: bals.length ? mean(bals) : null });
  }
  // drop a trailing partial month from trend maths if it has < 20 days of data
  const lastDay = Number(periodEnd.slice(8, 10));
  const full = lastDay < 20 && monthly.length > 3 ? monthly.slice(0, -1) : monthly;
  const scaleLast = (m: MonthRow, i: number, arr: MonthRow[]) => (i === arr.length - 1 && lastDay >= 20 && lastDay < 28 ? m.inflow * (30 / lastDay) : m.inflow);
  const inflows = full.map(scaleLast);

  const businessIn = sorted.filter(t => BUSINESS_IN.has(t.category!));
  const totalIn = sum(businessIn.map(t => t.credit));
  const digitalIn = sum(businessIn.filter(t => DIGITAL_IN.has(t.category!)).map(t => t.credit));
  const outflowAll = sum(sorted.map(t => t.debit));
  const opOut = sum(sorted.filter(t => OPERATING_OUT.has(t.category!)).map(t => t.debit));
  const drawings = sum(sorted.filter(t => t.category === "cash_withdrawal" || t.category === "personal").map(t => t.debit));
  const emiPaid = sum(sorted.filter(t => t.category === "emi").map(t => t.debit));
  const emiReturned = sum(sorted.filter(t => t.category === "bounce" && t.credit > 0).map(t => t.credit));
  const days = (Date.parse(periodEnd) - Date.parse(periodStart)) / 86400000 + 1;
  const months = Math.max(1, days / 30.4);

  const avgMonthlyInflow = mean(inflows);
  const first3 = mean(inflows.slice(0, 3)), last3 = mean(inflows.slice(-3));
  const allBals = [...eod.values()];
  const avgBal = allBals.length ? mean(allBals) : null;
  const lowThreshold = avgMonthlyInflow * 0.05;
  const uniquePayers = payerMonths.size;
  const repeat = [...payerMonths.values()].filter(s => s.size >= 2).length;
  const top5 = sum([...payerAmt.values()].sort((a, b) => b - a).slice(0, 5));

  return {
    periodStart, periodEnd, months: Math.round(months * 10) / 10, txnCount: sorted.length, monthly,
    avgMonthlyInflow,
    annualTurnoverEst: avgMonthlyInflow * 12,
    inflowGrowthPct: first3 ? ((last3 - first3) / first3) * 100 : 0,
    inflowVolatility: avgMonthlyInflow ? sd(inflows) / avgMonthlyInflow : 1,
    digitalSharePct: totalIn ? (digitalIn / totalIn) * 100 : 0,
    uniqueUpiPayers: uniquePayers,
    repeatPayerSharePct: uniquePayers ? (repeat / uniquePayers) * 100 : 0,
    topPayerSharePct: totalIn ? (top5 / totalIn) * 100 : 0,
    avgMonthlyBalance: avgBal,
    lowBalanceDays: allBals.filter(b => b < lowThreshold).length,
    bounces: sorted.filter(t => t.category === "bounce" && t.credit > 0).length,
    existingEmi: (emiPaid - emiReturned) / months,
    cashWithdrawalSharePct: outflowAll ? (drawings / outflowAll) * 100 : 0,
    avgMonthlySurplus: (totalIn - opOut - drawings) / months,
  };
}
