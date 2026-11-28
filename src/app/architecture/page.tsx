const Box = ({ title, sub, tone = "stone" }: { title: string; sub?: string; tone?: "stone" | "brand" | "green" | "blue" }) => {
  const c = { stone: "bg-white border-stone-300", brand: "bg-[#7a2e0e] text-white border-[#7a2e0e]", green: "bg-emerald-50 border-emerald-300", blue: "bg-sky-50 border-sky-300" }[tone];
  return <div className={`rounded-xl border-2 px-4 py-3 text-center ${c}`}><div className="font-semibold">{title}</div>{sub && <div className={`mt-0.5 text-xs ${tone === "brand" ? "text-white/80" : "text-stone-500"}`}>{sub}</div>}</div>;
};
const Arrow = ({ label }: { label?: string }) => <div className="flex flex-col items-center justify-center px-1 text-stone-400"><span className="text-[10px] leading-none">{label}</span><span className="text-2xl leading-none">→</span></div>;

export const metadata = { title: "Saakh architecture" };

export default function Architecture() {
  return (
    <main className="min-h-screen bg-[#fbf7f0] p-10 text-stone-900">
      <h1 className="text-3xl font-semibold">Saakh: how a statement becomes a credit file</h1>
      <p className="mt-1 text-stone-500">Numbers are computed deterministically. Gemini reads messy statements and writes the words, using only the computed facts.</p>
      <div className="mt-8 flex items-stretch gap-2">
        <Box title="Shop owner" sub="Hindi or English, phone or desktop" />
        <Arrow label="CSV / PDF" />
        <Box title="Next.js web app" sub="React, Tailwind" tone="blue" />
        <Arrow label="/api/analyze" />
        <div className="flex-1 rounded-2xl border-2 border-dashed border-[#7a2e0e]/40 p-3">
          <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#7a2e0e]">Saakh agent pipeline (Node.js)</div>
          <div className="grid grid-cols-4 gap-2">
            <Box title="1. Read" sub="CSV parser, PDF line parser" />
            <Box title="2. Classify" sub="17 categories, rules first" />
            <Box title="3. Metrics" sub="sales, growth, volatility, customers, balance, bounces, EMIs" />
            <Box title="4. Score" sub="8 explainable factors, 0 to 100" />
            <Box title="5. Loan sizing" sub="20% turnover norm vs repayment capacity" />
            <Box title="6. Scheme match" sub="MUDRA, CGTMSE, SVANidhi, Vishwakarma, Stand-Up India, MP Udyam Kranti" />
            <Box title="7. Narrative" sub="owner summary (Hindi/English) + lender note" />
            <Box title="8. Seal" sub="consent + SHA-256 fingerprint" tone="green" />
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2">
            <Box title="Gemini" sub="reads messy PDFs, sorts unclear lines" tone="brand" />
            <Box title="Gemini" sub="writes summaries from computed facts" tone="brand" />
            <Box title="Template fallback" sub="works with no AI key" />
          </div>
        </div>
        <Arrow label="credit file" />
        <Box title="Lender / NBFC" sub="loan officer gets file + cover note" tone="green" />
      </div>
      <div className="mt-8 grid grid-cols-3 gap-4 text-sm">
        <div className="rounded-xl bg-white p-4"><div className="font-semibold">Hosting</div><div className="text-stone-600">Railway (Node 20, Next.js server). Stateless: statements are processed in memory and not stored.</div></div>
        <div className="rounded-xl bg-white p-4"><div className="font-semibold">Next: Account Aggregator</div><div className="text-stone-600">Pull statements with the owner&apos;s consent through RBI&apos;s AA framework instead of uploads; add GST and Udyam lookups.</div></div>
        <div className="rounded-xl bg-white p-4"><div className="font-semibold">Next: WhatsApp + lender desk</div><div className="text-stone-600">Hindi voice/WhatsApp intake for owners; a lender dashboard to receive sealed files and pre-approve.</div></div>
      </div>
    </main>
  );
}
