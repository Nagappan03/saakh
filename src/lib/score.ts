import type { Factor, LoanView, Metrics } from "./types";

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
export const lakh = (n: number) => n >= 1e7 ? `₹${(n / 1e7).toFixed(2)} crore` : n >= 1e5 ? `₹${(n / 1e5).toFixed(1)} lakh` : inr(n);

export function scoreFactors(m: Metrics): Factor[] {
  const vol = m.inflowVolatility, g = m.inflowGrowthPct, dig = m.digitalSharePct;
  const cushion = m.avgMonthlyBalance && m.avgMonthlyInflow ? m.avgMonthlyBalance / m.avgMonthlyInflow : 0;
  const debtLoad = m.avgMonthlySurplus > 0 ? m.existingEmi / m.avgMonthlySurplus : 1;
  const f = (key: string, en: string, hi: string, max: number, frac: number, noteEn: string, noteHi: string): Factor =>
    ({ key, label: { en, hi }, max, score: Math.round(max * clamp(frac)), note: { en: noteEn, hi: noteHi }, good: frac >= 0.6 });
  return [
    f("consistency", "Steady sales", "स्थिर बिक्री", 15, 1 - (vol - 0.08) / 0.4,
      `Monthly sales vary by ${(vol * 100).toFixed(0)}% around the average.`, `मासिक बिक्री औसत से ${(vol * 100).toFixed(0)}% ऊपर-नीचे होती है।`),
    f("growth", "Growing business", "बढ़ता कारोबार", 10, (g + 5) / 25,
      `Sales in the last 3 months are ${g >= 0 ? "up" : "down"} ${Math.abs(g).toFixed(0)}% on the first 3.`, `पिछले 3 महीनों की बिक्री पहले 3 महीनों से ${Math.abs(g).toFixed(0)}% ${g >= 0 ? "ज़्यादा" : "कम"} है।`),
    f("digital", "Digital trail", "डिजिटल लेन-देन", 15, (dig - 30) / 55,
      `${dig.toFixed(0)}% of sales come in through UPI, cards or bank transfer.`, `${dig.toFixed(0)}% बिक्री UPI, कार्ड या बैंक ट्रांसफ़र से आती है।`),
    f("customers", "Wide, loyal customer base", "बड़ा और भरोसेमंद ग्राहक आधार", 15, (Math.min(m.uniqueUpiPayers, 400) / 400) * 0.5 + (m.repeatPayerSharePct / 60) * 0.5,
      `${m.uniqueUpiPayers} different customers paid by UPI; ${m.repeatPayerSharePct.toFixed(0)}% came back in another month.`, `${m.uniqueUpiPayers} अलग ग्राहकों ने UPI से भुगतान किया; ${m.repeatPayerSharePct.toFixed(0)}% दोबारा आए।`),
    f("cushion", "Bank balance cushion", "खाते में बचत", 15, cushion / 0.5 - m.lowBalanceDays / 60,
      `Average balance ${lakh(m.avgMonthlyBalance ?? 0)}, about ${(cushion * 30).toFixed(0)} days of sales; ${m.lowBalanceDays} low-balance days.`, `औसत बैलेंस ${lakh(m.avgMonthlyBalance ?? 0)}, लगभग ${(cushion * 30).toFixed(0)} दिन की बिक्री के बराबर; ${m.lowBalanceDays} दिन बैलेंस कम रहा।`),
    f("discipline", "No bounced payments", "कोई भुगतान बाउंस नहीं", 15, 1 - m.bounces / 2,
      m.bounces ? `${m.bounces} payment${m.bounces > 1 ? "s" : ""} bounced for low funds.` : "No EMI or cheque bounced in the period.", m.bounces ? `${m.bounces} भुगतान कम बैलेंस के कारण बाउंस हुआ।` : "इस अवधि में कोई EMI या चेक बाउंस नहीं हुआ।"),
    f("debt", "Room for a new EMI", "नई EMI की गुंजाइश", 10, 1 - debtLoad / 0.5,
      m.existingEmi > 0 ? `Existing EMIs take ${(debtLoad * 100).toFixed(0)}% of monthly surplus.` : "No existing loan EMIs.", m.existingEmi > 0 ? `मौजूदा EMI मासिक बचत का ${(debtLoad * 100).toFixed(0)}% लेती हैं।` : "कोई मौजूदा लोन EMI नहीं।"),
    f("concentration", "Not dependent on few buyers", "कुछ ग्राहकों पर निर्भर नहीं", 5, 1 - (m.topPayerSharePct - 10) / 40,
      `Top 5 payers bring ${m.topPayerSharePct.toFixed(0)}% of sales.`, `शीर्ष 5 ग्राहक ${m.topPayerSharePct.toFixed(0)}% बिक्री लाते हैं।`),
  ];
}

export function band(score: number): "ready" | "almost" | "build" {
  return score >= 85 ? "ready" : score >= 65 ? "almost" : "build";
}

export function loanView(m: Metrics): LoanView {
  const r = 0.12 / 12, n = 36;
  const annuity = (1 - (1 + r) ** -n) / r;
  const wc = 0.2 * m.annualTurnoverEst;
  const emiRoom = Math.max(0, 0.5 * m.avgMonthlySurplus - m.existingEmi);
  const capacity = emiRoom * annuity;
  const haircut = m.bounces ? 0.6 : 1;
  const suggested = Math.floor((Math.min(wc, capacity) * haircut) / 10000) * 10000;
  return {
    workingCapitalNorm: wc,
    repaymentCapacity: capacity,
    suggested,
    monthlyEmi: suggested / annuity,
    assumptions: [
      "Working-capital need taken as 20% of projected annual turnover (the Nayak Committee norm banks use for small enterprises).",
      "New EMI capped so that all EMIs stay within 50% of the average monthly surplus after expenses and owner drawings.",
      "Illustrative terms: 12% a year over 36 months. Actual rate and tenure are set by the lender.",
      ...(m.bounces ? ["Amount reduced by 40% because of bounced payments in the period."] : []),
    ],
  };
}
