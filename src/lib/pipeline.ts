import { createHash, randomUUID } from "node:crypto";
import { parseCsv, parseStatementText } from "./parse";
import { classifyAll } from "./classify";
import { computeMetrics } from "./metrics";
import { band, lakh, loanView, scoreFactors } from "./score";
import { matchSchemes } from "./schemes";
import { aiAvailable, classifyUnknown, extractRows, writeNarrative } from "./ai";
import type { Lang, Metrics, Profile, Report, TraceStep, Txn } from "./types";

export interface Input { kind: "csv" | "pdf-text"; content: string; profile: Profile; lang: Lang }

export async function analyze(input: Input): Promise<Report> {
  const trace: TraceStep[] = [];
  const t = async <T,>(step: string, fn: () => Promise<T> | T, detail: (r: T) => string): Promise<T> => {
    const s = Date.now(); const r = await fn(); trace.push({ step, detail: detail(r), ms: Date.now() - s }); return r;
  };
  let aiUsed = false;

  let rows: Txn[] = await t("Read statement", () => input.kind === "csv" ? parseCsv(input.content) : parseStatementText(input.content),
    r => `${r.length} transactions found`);
  if (rows.length < 10 && input.kind === "pdf-text" && aiAvailable()) {
    rows = await t("Read messy statement with Gemini", () => withTimeout(extractRows(input.content), 40000), r => `${r.length} transactions recovered`);
    aiUsed = true;
  }
  if (rows.length < 10) throw new Error("Couldn't read enough transactions from this statement. Try the CSV export from net banking.");

  rows = await t("Classify transactions", () => classifyAll(rows), r => {
    const known = r.filter(x => !["other_income", "other_expense"].includes(x.category!)).length;
    return `${known} of ${r.length} placed by rules`;
  });
  if (aiAvailable()) {
    const unknown = [...new Set(rows.filter(x => x.category === "other_income" || x.category === "other_expense").map(x => x.narration))].slice(0, 80);
    if (unknown.length) {
      try {
        const map = await t("Ask Gemini about unclear lines", () => withTimeout(classifyUnknown(unknown), 9000), r => `${Object.keys(r).length} lines categorised`);
        rows = rows.map(x => (map[x.narration] ? { ...x, category: map[x.narration] } : x));
        aiUsed = true;
      } catch { trace.push({ step: "Ask Gemini about unclear lines", detail: "skipped (model unavailable)", ms: 0 }); }
    }
  }

  const metrics = await t("Compute lender metrics", () => computeMetrics(rows), m => `${m.months} months, average sales ${lakh(m.avgMonthlyInflow)} a month`);
  const factors = await t("Score credit readiness", () => scoreFactors(metrics), f => `${f.reduce((s, x) => s + x.score, 0)} / 100 across ${f.length} factors`);
  const score = factors.reduce((s, x) => s + x.score, 0);
  const loan = loanView(metrics);
  const schemes = await t("Match loan schemes", () => matchSchemes(input.profile, metrics, loan), s => `${s.filter(x => x.fit !== "no").length} of ${s.length} schemes fit`);

  const ranked = [...factors].sort((a, b) => a.score / a.max - b.score / b.max);
  const weak = ranked.filter(f => !f.good).length ? ranked.filter(f => !f.good) : ranked.slice(0, 1);
  const risks = weak.slice(0, 3).map(f => f.note);
  const improve = weak.slice(0, 3).map(f => IMPROVE[f.key] ?? { en: "Keep your account active and transactions on record.", hi: "खाता सक्रिय रखें और लेन-देन रिकॉर्ड में रखें।" });

  let summary = templateSummary(input.lang, input.profile, score, loan.suggested, loan.monthlyEmi, improve[0]);
  let lenderNote = templateLenderNote(input.profile, metrics, score, loan.suggested);
  if (aiAvailable()) {
    try {
      const n = await t("Write summary and lender note with Gemini", () => withTimeout(writeNarrative(input.lang, input.profile, metrics, score, factors, loan, schemes, improve.map(x => x.en)), 9000), () => "done");
      if (n.summary) summary = n.summary; if (n.lenderNote) lenderNote = n.lenderNote; aiUsed = true;
    } catch { trace.push({ step: "Write summary with Gemini", detail: "skipped, used template", ms: 0 }); }
  }

  const core = { profile: input.profile, metrics, score, factors, loan, schemes };
  const fileHash = createHash("sha256").update(JSON.stringify(core)).digest("hex");
  trace.push({ step: "Seal credit file", detail: `SHA-256 ${fileHash.slice(0, 12)}…`, ms: 0 });

  return { id: randomUUID(), generatedAt: new Date().toISOString(), lang: input.lang, ...core, band: band(score), risks, improve, summary, lenderNote, aiUsed, trace, fileHash };
}

const IMPROVE: Record<string, { en: string; hi: string }> = {
  consistency: { en: "Deposit daily cash sales into the bank the same day so monthly sales look steady.", hi: "रोज़ की नकद बिक्री उसी दिन बैंक में जमा करें ताकि मासिक बिक्री स्थिर दिखे।" },
  growth: { en: "Push UPI at the counter in slow months; lenders read the last 3 months most closely.", hi: "धीमे महीनों में काउंटर पर UPI को बढ़ावा दें; बैंक पिछले 3 महीने सबसे ध्यान से देखते हैं।" },
  digital: { en: "Ask customers to pay by UPI QR instead of cash; every digital payment adds to your record.", hi: "ग्राहकों से नकद की जगह UPI QR से भुगतान करवाएँ; हर डिजिटल भुगतान आपका रिकॉर्ड मज़बूत करता है।" },
  customers: { en: "Put your QR code where every customer sees it, so more buyers show up in your statement.", hi: "QR कोड ऐसी जगह लगाएँ जहाँ हर ग्राहक देखे, ताकि ज़्यादा ग्राहक स्टेटमेंट में दिखें।" },
  cushion: { en: "Keep a minimum balance of about a week's sales in the account instead of withdrawing it all.", hi: "पूरी रकम निकालने की बजाय खाते में लगभग एक हफ़्ते की बिक्री जितना बैलेंस रखें।" },
  discipline: { en: "Keep the EMI amount in the account two days before the due date; one more bounce hurts badly.", hi: "EMI की तारीख से दो दिन पहले रकम खाते में रखें; एक और बाउंस बहुत नुकसान करेगा।" },
  debt: { en: "Close or reduce a running loan before taking a new one.", hi: "नया लोन लेने से पहले चल रहे लोन को बंद या कम करें।" },
  concentration: { en: "Add more buyers so no single customer brings most of your sales.", hi: "ज़्यादा ग्राहक जोड़ें ताकि कोई एक ग्राहक ज़्यादातर बिक्री न लाए।" },
};

function templateSummary(lang: Lang, p: Profile, score: number, amt: number, emi: number, tip: { en: string; hi: string }) {
  const hi = (s: string) => s.replace("lakh", "लाख").replace("crore", "करोड़");
  if (lang === "hi") return `${p.businessName} का साख स्कोर ${score}/100 है। आपके बैंक रिकॉर्ड के आधार पर लगभग ${hi(lakh(amt))} का लोन मिल सकता है, जिसकी EMI करीब ${hi(lakh(emi))} महीना होगी। अगला कदम: ${tip.hi}`;
  return `${p.businessName} scores ${score}/100 on Saakh. Based on your bank record, a loan of about ${lakh(amt)} looks affordable, at an EMI of around ${lakh(emi)} a month. Next step: ${tip.en}`;
}
function templateLenderNote(p: Profile, m: Metrics, score: number, amt: number) {
  return `${p.businessName}, ${p.city}, ${p.yearsInBusiness} years in business. Bank statement analysis over ${m.months} months shows average business inflows of ${lakh(m.avgMonthlyInflow)} a month (${m.digitalSharePct.toFixed(0)}% digital) from ${m.uniqueUpiPayers} distinct UPI payers, ${m.inflowGrowthPct >= 0 ? "growing" : "declining"} ${Math.abs(m.inflowGrowthPct).toFixed(0)}% over the period. ${m.bounces ? `${m.bounces} payment bounce(s) noted.` : "No payment bounces noted."} Saakh readiness score ${score}/100; suggested facility ${lakh(amt)}. Figures are derived from bank statements and are not verified income documents.`;
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);
}
