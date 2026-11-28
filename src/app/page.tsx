"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Lang, Profile, Report } from "@/lib/types";
import { SAMPLES } from "@/lib/samples";

const T = {
  en: {
    tag: "Your shop's bank record, ready for a loan.",
    sub: "Upload a bank or UPI statement. Saakh's agent reads every transaction, works out what a lender checks, and builds a credit file with the loan schemes you qualify for.",
    pick: "Try a sample shop from Indore", or: "or upload your own statement", upload: "Choose CSV or PDF statement",
    name: "Business name", city: "City", type: "Type of business", years: "Years in business", udyam: "Udyam registered", woman: "Woman or SC/ST owner", newUnit: "New unit (not yet running)",
    run: "Build my credit file", running: "Saakh is working…", asPdf: "Read the PDF statement instead of CSV",
    score: "Saakh readiness score", ready: "Lender-ready", almost: "Almost there", build: "Build your record first",
    sales: "Average monthly sales", turnover: "Yearly turnover (est.)", digital: "Paid digitally", customers: "UPI customers",
    monthly: "Monthly sales from the statement", factors: "What a lender sees", risks: "Watch-outs", improve: "How to raise your score",
    loan: "Loan you can likely carry", emi: "EMI", wc: "Working-capital need", cap: "Repayment capacity",
    schemes: "Schemes checked for you", strong: "Strong fit", possible: "Possible", no: "Not a fit", needs: "You'll need",
    summary: "In short", lender: "Note for the lender", share: "Share with a lender", consent: "I agree to share this credit file with the lender I choose, for this loan application only.",
    seal: "Seal and download credit file", sealed: "Sealed. Fingerprint", print: "Print or save as PDF", trace: "Agent steps", again: "Check another statement",
    disclaimer: "Demo with synthetic statements of fictional businesses. Saakh estimates readiness; it is not a credit decision. Scheme details change, so confirm with the bank.",
    ai: "Gemini used for reading and writing", noai: "Rules engine only (no Gemini key set)",
  },
  hi: {
    tag: "आपकी दुकान का बैंक रिकॉर्ड, लोन के लिए तैयार।",
    sub: "बैंक या UPI स्टेटमेंट अपलोड करें। साख का एजेंट हर लेन-देन पढ़ता है, वही आंकड़े निकालता है जो बैंक देखता है, और आपकी पात्र योजनाओं के साथ क्रेडिट फ़ाइल बनाता है।",
    pick: "इंदौर की एक सैंपल दुकान आज़माएँ", or: "या अपना स्टेटमेंट अपलोड करें", upload: "CSV या PDF स्टेटमेंट चुनें",
    name: "व्यवसाय का नाम", city: "शहर", type: "व्यवसाय का प्रकार", years: "व्यवसाय के साल", udyam: "उद्यम रजिस्ट्रेशन है", woman: "महिला या SC/ST मालिक", newUnit: "नई इकाई (अभी शुरू नहीं)",
    run: "मेरी क्रेडिट फ़ाइल बनाएँ", running: "साख काम कर रहा है…", asPdf: "CSV की जगह PDF स्टेटमेंट पढ़ें",
    score: "साख स्कोर", ready: "लोन के लिए तैयार", almost: "लगभग तैयार", build: "पहले रिकॉर्ड मज़बूत करें",
    sales: "औसत मासिक बिक्री", turnover: "सालाना टर्नओवर (अनुमान)", digital: "डिजिटल भुगतान", customers: "UPI ग्राहक",
    monthly: "स्टेटमेंट से मासिक बिक्री", factors: "बैंक क्या देखता है", risks: "ध्यान दें", improve: "स्कोर कैसे बढ़ाएँ",
    loan: "आप कितना लोन चुका सकते हैं", emi: "EMI", wc: "कार्यशील पूंजी ज़रूरत", cap: "चुकाने की क्षमता",
    schemes: "आपके लिए जाँची गई योजनाएँ", strong: "पूरी तरह उपयुक्त", possible: "संभव", no: "उपयुक्त नहीं", needs: "ज़रूरी दस्तावेज़",
    summary: "संक्षेप में", lender: "बैंक के लिए नोट", share: "बैंक के साथ साझा करें", consent: "मैं यह क्रेडिट फ़ाइल केवल इस लोन आवेदन के लिए अपने चुने हुए बैंक के साथ साझा करने की सहमति देता/देती हूँ।",
    seal: "फ़ाइल सील करें और डाउनलोड करें", sealed: "सील हो गई। फ़िंगरप्रिंट", print: "प्रिंट करें या PDF सेव करें", trace: "एजेंट के कदम", again: "दूसरा स्टेटमेंट जाँचें",
    disclaimer: "काल्पनिक व्यवसायों के नकली स्टेटमेंट के साथ डेमो। साख तैयारी का अनुमान देता है; यह लोन का फ़ैसला नहीं है। योजनाओं की शर्तें बदलती हैं, बैंक से पुष्टि करें।",
    ai: "पढ़ने और लिखने में Gemini का उपयोग", noai: "केवल नियम इंजन (Gemini key नहीं)",
  },
};

const STEP_HI: Record<string, string> = {
  "Read statement": "स्टेटमेंट पढ़ा", "Read messy statement with Gemini": "Gemini से उलझा स्टेटमेंट पढ़ा", "Classify transactions": "लेन-देन छाँटे",
  "Ask Gemini about unclear lines": "अस्पष्ट लाइनें Gemini से पूछीं", "Compute lender metrics": "बैंक के आंकड़े निकाले", "Score credit readiness": "साख स्कोर बनाया",
  "Match loan schemes": "लोन योजनाएँ मिलाईं", "Write summary and lender note with Gemini": "Gemini से सारांश और बैंक नोट लिखा", "Write summary with Gemini": "Gemini से सारांश लिखा", "Seal credit file": "क्रेडिट फ़ाइल सील की",
};
const ASSUME_HI = [
  "कार्यशील पूंजी ज़रूरत: अनुमानित सालाना टर्नओवर का 20% (नायक समिति मानक, जिसे बैंक छोटे उद्यमों के लिए इस्तेमाल करते हैं)।",
  "नई EMI इतनी रखी गई है कि सभी EMI खर्च और मालिक की निकासी के बाद औसत मासिक बचत के 50% के अंदर रहें।",
  "उदाहरण की शर्तें: 12% सालाना, 36 महीने। असली ब्याज दर और अवधि बैंक तय करेगा।",
  "इस अवधि में भुगतान बाउंस होने के कारण राशि 40% घटाई गई।",
];
const fmt = (n: number) => n >= 1e7 ? `₹${(n / 1e7).toFixed(2)} Cr` : n >= 1e5 ? `₹${(n / 1e5).toFixed(1)} L` : `₹${Math.round(n).toLocaleString("en-IN")}`;
const TYPES: [Profile["type"], string, string][] = [["kirana", "Kirana / retail", "किराना / खुदरा"], ["food_stall", "Food stall / street vendor", "फ़ूड स्टॉल / रेहड़ी"], ["manufacturer", "Small manufacturer", "छोटा निर्माता"], ["services", "Services", "सेवाएँ"], ["artisan", "Artisan / craft", "कारीगर / शिल्प"], ["other", "Other", "अन्य"]];

export default function Home() {
  const [lang, setLang] = useState<Lang>("en");
  const t = T[lang];
  const [sample, setSample] = useState<string | null>(SAMPLES[0].id);
  const [asPdf, setAsPdf] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [profile, setProfile] = useState<Profile>({ businessName: "", ownerName: "", city: "Indore", type: "kirana", yearsInBusiness: 2, udyam: false, gst: false });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [shown, setShown] = useState(0);
  const [consent, setConsent] = useState(false);
  const [sealed, setSealed] = useState(false);
  const top = useRef<HTMLDivElement>(null);

  // reveal agent steps one by one, so the work is visible
  useEffect(() => {
    if (!report) return;
    setShown(0);
    let i = 0;
    const id = setInterval(() => { i++; setShown(i); if (i >= report.trace.length) clearInterval(id); }, 380);
    return () => clearInterval(id);
  }, [report]);

  async function run() {
    setBusy(true); setErr(null); setReport(null); setSealed(false); setConsent(false);
    const fd = new FormData();
    fd.set("lang", lang);
    if (file) { fd.set("file", file); fd.set("profile", JSON.stringify({ ...profile, businessName: profile.businessName || "My business" })); }
    else if (sample) { fd.set("sample", sample); if (asPdf) fd.set("format", "pdf"); }
    try {
      const res = await fetch("/api/analyze", { method: "POST", body: fd });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error);
      setReport(j);
      setTimeout(() => top.current?.scrollIntoView({ behavior: "smooth" }), 50);
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(false); }
  }

  const done = report && shown >= report.trace.length;

  return (
    <main className="min-h-screen bg-[#fbf7f0] text-stone-900">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 print:hidden">
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-bold tracking-tight text-[#7a2e0e]">Saakh</span>
          <span className="text-xl text-[#7a2e0e]/80">साख</span>
        </div>
        <div className="flex rounded-full border border-stone-300 bg-white p-0.5 text-sm">
          {(["en", "hi"] as Lang[]).map(l => (
            <button key={l} onClick={() => setLang(l)} className={`rounded-full px-3 py-1 ${lang === l ? "bg-[#7a2e0e] text-white" : "text-stone-600"}`}>{l === "en" ? "English" : "हिंदी"}</button>
          ))}
        </div>
      </header>

      {!report && (
        <section className="mx-auto max-w-6xl px-5 pb-16">
          <h1 className="max-w-3xl text-4xl font-semibold leading-tight tracking-tight md:text-5xl">{t.tag}</h1>
          <p className="mt-4 max-w-2xl text-lg text-stone-600">{t.sub}</p>

          <div className="mt-10 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
            <div>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-stone-500">{t.pick}</h2>
              <div className="grid gap-3 sm:grid-cols-3">
                {SAMPLES.map(s => (
                  <button key={s.id} onClick={() => { setSample(s.id); setFile(null); }}
                    className={`rounded-2xl border bg-white p-4 text-left transition ${sample === s.id && !file ? "border-[#7a2e0e] ring-2 ring-[#7a2e0e]/20" : "border-stone-200 hover:border-stone-400"}`}>
                    <div className="font-semibold">{lang === "hi" ? s.titleHi : s.title}</div>
                    <div className="mt-1 text-sm text-stone-500">{lang === "hi" ? s.blurbHi : s.blurb}</div>
                    <div className="mt-3 text-xs text-stone-400">Indore · 6 months</div>
                  </button>
                ))}
              </div>
              <label className="mt-3 flex items-center gap-2 text-sm text-stone-600">
                <input type="checkbox" checked={asPdf} onChange={e => setAsPdf(e.target.checked)} /> {t.asPdf}
              </label>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-stone-500">{t.or}</h2>
              <label className="flex cursor-pointer items-center justify-center rounded-xl border-2 border-dashed border-stone-300 px-4 py-5 text-sm text-stone-600 hover:border-[#7a2e0e]">
                <input type="file" accept=".csv,.pdf,text/csv,application/pdf" className="hidden" onChange={e => { const f = e.target.files?.[0] ?? null; setFile(f); if (f) setSample(null); }} />
                {file ? file.name : t.upload}
              </label>
              {file && (
                <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <input className="col-span-2 rounded-lg border px-3 py-2" placeholder={t.name} value={profile.businessName} onChange={e => setProfile({ ...profile, businessName: e.target.value })} />
                  <input className="rounded-lg border px-3 py-2" placeholder={t.city} value={profile.city} onChange={e => setProfile({ ...profile, city: e.target.value })} />
                  <input type="number" min={0} className="rounded-lg border px-3 py-2" placeholder={t.years} value={profile.yearsInBusiness} onChange={e => setProfile({ ...profile, yearsInBusiness: Number(e.target.value) })} />
                  <select className="col-span-2 rounded-lg border px-3 py-2" value={profile.type} onChange={e => setProfile({ ...profile, type: e.target.value as Profile["type"] })}>
                    {TYPES.map(([v, en, hi]) => <option key={v} value={v}>{lang === "hi" ? hi : en}</option>)}
                  </select>
                  {([["udyam", t.udyam], ["womanOrScSt", t.woman], ["newUnit", t.newUnit]] as const).map(([k, label]) => (
                    <label key={k} className="col-span-2 flex items-center gap-2"><input type="checkbox" checked={Boolean(profile[k])} onChange={e => setProfile({ ...profile, [k]: e.target.checked })} />{label}</label>
                  ))}
                </div>
              )}
            </div>
          </div>

          <button onClick={run} disabled={busy || (!sample && !file)}
            className="mt-8 rounded-full bg-[#7a2e0e] px-7 py-3.5 text-lg font-medium text-white shadow-sm transition hover:bg-[#5e230a] disabled:opacity-60">
            {busy ? t.running : t.run}
          </button>
          {err && <p className="mt-4 text-red-700">{err}</p>}
          <p className="mt-10 max-w-3xl text-xs text-stone-400">{t.disclaimer}</p>
        </section>
      )}

      {report && (
        <section ref={top} className="mx-auto max-w-6xl px-5 pb-20">
          <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
            <aside className="h-fit rounded-2xl border border-stone-200 bg-white p-5 lg:sticky lg:top-5 print:hidden">
              <div className="text-sm font-semibold uppercase tracking-wide text-stone-500">{t.trace}</div>
              <ol className="mt-3 space-y-2.5">
                {report.trace.map((s, i) => (
                  <li key={i} className={`flex gap-2.5 text-sm transition-opacity duration-300 ${i < shown ? "opacity-100" : "opacity-0"}`}>
                    <span className="mt-0.5 h-4 w-4 flex-none rounded-full bg-emerald-600 text-center text-[10px] leading-4 text-white">✓</span>
                    <span><span className="font-medium">{lang === "hi" ? STEP_HI[s.step] ?? s.step : s.step}</span><br /><span className="text-stone-500">{s.detail}{s.ms ? ` · ${s.ms} ms` : ""}</span></span>
                  </li>
                ))}
              </ol>
              <div className="mt-4 text-xs text-stone-400">{report.aiUsed ? t.ai : t.noai}</div>
              <button onClick={() => setReport(null)} className="mt-5 text-sm text-[#7a2e0e] underline">{t.again}</button>
            </aside>

            <div className={`space-y-6 transition-opacity duration-500 ${done ? "opacity-100" : "opacity-0"}`}>
              <Card>
                <div className="flex flex-wrap items-center gap-6">
                  <Gauge score={report.score} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm text-stone-500">{report.profile.businessName} · {report.profile.city}</div>
                    <div className="text-sm font-semibold uppercase tracking-wide text-stone-500">{t.score}</div>
                    <div className={`mt-1 inline-block rounded-full px-3 py-1 text-sm font-medium ${report.band === "ready" ? "bg-emerald-100 text-emerald-800" : report.band === "almost" ? "bg-amber-100 text-amber-800" : "bg-red-100 text-red-800"}`}>{t[report.band]}</div>
                    <p className="mt-3 text-[15px] leading-relaxed">{report.summary}</p>
                  </div>
                </div>
                <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
                  <Stat label={t.sales} value={fmt(report.metrics.avgMonthlyInflow)} />
                  <Stat label={t.turnover} value={fmt(report.metrics.annualTurnoverEst)} />
                  <Stat label={t.digital} value={`${report.metrics.digitalSharePct.toFixed(0)}%`} />
                  <Stat label={t.customers} value={String(report.metrics.uniqueUpiPayers)} />
                </div>
              </Card>

              <div className="grid gap-6 md:grid-cols-2">
                <Card title={t.loan}>
                  <div className="text-4xl font-semibold text-[#7a2e0e]">{fmt(report.loan.suggested)}</div>
                  <div className="mt-1 text-stone-600">{t.emi} ≈ {fmt(report.loan.monthlyEmi)} / {lang === "hi" ? "महीना" : "month"}</div>
                  <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    <Stat label={t.wc} value={fmt(report.loan.workingCapitalNorm)} />
                    <Stat label={t.cap} value={fmt(report.loan.repaymentCapacity)} />
                  </div>
                  <ul className="mt-4 list-disc space-y-1 pl-5 text-xs text-stone-500">{report.loan.assumptions.map((a, i) => <li key={i}>{lang === "hi" ? ASSUME_HI[i] ?? a : a}</li>)}</ul>
                </Card>
                <Card title={t.monthly}><Bars rows={report.metrics.monthly} /></Card>
              </div>

              <Card title={t.factors}>
                <div className="grid gap-4 md:grid-cols-2">
                  {report.factors.map(f => (
                    <div key={f.key}>
                      <div className="flex justify-between text-sm"><span className="font-medium">{f.label[lang]}</span><span className="text-stone-500">{f.score}/{f.max}</span></div>
                      <div className="mt-1 h-2 rounded-full bg-stone-100"><div className={`h-2 rounded-full ${f.good ? "bg-emerald-500" : f.score / f.max > 0.35 ? "bg-amber-500" : "bg-red-500"}`} style={{ width: `${(f.score / f.max) * 100}%` }} /></div>
                      <div className="mt-1 text-xs text-stone-500">{f.note[lang]}</div>
                    </div>
                  ))}
                </div>
              </Card>

              <div className="grid gap-6 md:grid-cols-2">
                <Card title={t.risks}><ul className="space-y-2 text-sm">{report.risks.map((r, i) => <li key={i} className="flex gap-2"><span className="text-amber-600">●</span>{r[lang]}</li>)}</ul></Card>
                <Card title={t.improve}><ol className="space-y-2 text-sm">{report.improve.map((r, i) => <li key={i} className="flex gap-2"><span className="font-semibold text-emerald-700">{i + 1}.</span>{r[lang]}</li>)}</ol></Card>
              </div>

              <Card title={t.schemes}>
                <div className="divide-y divide-stone-100">
                  {report.schemes.map(s => (
                    <div key={s.id} className={`py-3 ${s.fit === "no" ? "opacity-55" : ""}`}>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium">{lang === "hi" ? s.nameHi : s.name}</span>
                        <span className={`rounded-full px-2 py-0.5 text-xs ${s.fit === "strong" ? "bg-emerald-100 text-emerald-800" : s.fit === "possible" ? "bg-amber-100 text-amber-800" : "bg-stone-100 text-stone-500"}`}>{t[s.fit]}</span>
                        <span className="text-xs text-stone-400">{s.by} · {s.amount}</span>
                      </div>
                      <div className="mt-1 text-sm text-stone-600">{s.why[lang]}</div>
                      {s.fit !== "no" && <div className="mt-1 text-xs text-stone-500">{t.needs}: {s.needs.join(" · ")} · <a className="underline" href={s.source} target="_blank" rel="noreferrer">source</a></div>}
                    </div>
                  ))}
                </div>
              </Card>

              <Card title={t.lender}><p className="text-sm leading-relaxed text-stone-700">{report.lenderNote}</p></Card>

              <Card title={t.share}>
                <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={consent} onChange={e => setConsent(e.target.checked)} />{t.consent}</label>
                <div className="mt-4 flex flex-wrap gap-3 print:hidden">
                  <button disabled={!consent} onClick={() => { download(report); setSealed(true); }} className="rounded-full bg-[#7a2e0e] px-5 py-2.5 text-white disabled:opacity-40">{t.seal}</button>
                  <button onClick={() => window.print()} className="rounded-full border border-stone-300 px-5 py-2.5">{t.print}</button>
                </div>
                {sealed && <div className="mt-3 break-all font-mono text-xs text-emerald-700">{t.sealed}: sha256:{report.fileHash}</div>}
              </Card>
              <p className="text-xs text-stone-400">{t.disclaimer}</p>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}

function download(r: Report) {
  const file = { schema: "saakh.credit-file/v1", generatedAt: r.generatedAt, fingerprint: `sha256:${r.fileHash}`, consent: { purpose: "loan application", grantedAt: new Date().toISOString(), scope: "this report only" }, business: r.profile, score: r.score, band: r.band, metrics: r.metrics, factors: r.factors, loan: r.loan, schemes: r.schemes.filter(s => s.fit !== "no"), lenderNote: r.lenderNote };
  const url = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type: "application/json" }));
  const a = document.createElement("a"); a.href = url; a.download = `saakh-credit-file-${r.profile.businessName.replace(/\W+/g, "-").toLowerCase()}.json`; a.click(); URL.revokeObjectURL(url);
}

function Card({ title, children }: { title?: string; children: React.ReactNode }) {
  return <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-[0_1px_0_rgba(0,0,0,0.03)]">{title && <div className="mb-3 text-sm font-semibold uppercase tracking-wide text-stone-500">{title}</div>}{children}</div>;
}
function Stat({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl bg-stone-50 p-3"><div className="text-xs text-stone-500">{label}</div><div className="mt-0.5 text-lg font-semibold">{value}</div></div>;
}
function Gauge({ score }: { score: number }) {
  const r = 52, c = 2 * Math.PI * r, color = score >= 85 ? "#059669" : score >= 65 ? "#d97706" : "#dc2626";
  return (
    <svg width="132" height="132" viewBox="0 0 132 132" role="img" aria-label={`Score ${score} out of 100`}>
      <circle cx="66" cy="66" r={r} fill="none" stroke="#f1ece4" strokeWidth="12" />
      <circle cx="66" cy="66" r={r} fill="none" stroke={color} strokeWidth="12" strokeLinecap="round" strokeDasharray={`${(score / 100) * c} ${c}`} transform="rotate(-90 66 66)" style={{ transition: "stroke-dasharray 1s ease" }} />
      <text x="66" y="72" textAnchor="middle" fontSize="34" fontWeight="700" fill="#1c1917">{score}</text>
      <text x="66" y="92" textAnchor="middle" fontSize="11" fill="#78716c">/ 100</text>
    </svg>
  );
}
function Bars({ rows }: { rows: Report["metrics"]["monthly"] }) {
  const max = useMemo(() => Math.max(...rows.map(r => r.inflow)), [rows]);
  const name = (m: string) => new Date(`${m}-01`).toLocaleString("en-IN", { month: "short" });
  return (
    <div className="flex h-44 items-end gap-3">
      {rows.map(r => (
        <div key={r.month} className="flex flex-1 flex-col items-center gap-1">
          <div className="text-[11px] text-stone-500">{fmt(r.inflow)}</div>
          <div className="w-full rounded-t-md bg-[#c2410c]/80" style={{ height: `${(r.inflow / max) * 120}px` }} />
          <div className="text-xs text-stone-500">{name(r.month)}</div>
        </div>
      ))}
    </div>
  );
}
