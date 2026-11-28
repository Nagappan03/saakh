import fs from "node:fs";
import { analyze } from "../src/lib/pipeline";
import type { Profile } from "../src/lib/types";
const P: Record<string, Profile> = {
  "sharma-kirana": { businessName: "Sharma Kirana Store", ownerName: "Ramesh Sharma", city: "Indore", type: "kirana", yearsInBusiness: 6, udyam: true, gst: false },
  "sarafa-poha-corner": { businessName: "Annapurna Poha Corner", ownerName: "Sunita Malviya", city: "Indore", type: "food_stall", yearsInBusiness: 3, udyam: false, gst: false, womanOrScSt: true },
  "malwa-namkeen-works": { businessName: "Malwa Namkeen Works", ownerName: "Vijay Patidar", city: "Indore", type: "manufacturer", yearsInBusiness: 9, udyam: true, gst: true },
};
(async () => {
  for (const [f, p] of Object.entries(P)) {
    for (const kind of ["csv", "pdf"] as const) {
      let content: string;
      if (kind === "csv") content = fs.readFileSync(`public/samples/${f}.csv`, "utf8");
      else { const pdf = (await import("pdf-parse/lib/pdf-parse.js")).default; content = (await pdf(fs.readFileSync(`public/samples/${f}.pdf`))).text; }
      const r = await analyze({ kind: kind === "csv" ? "csv" : "pdf-text", content, profile: p, lang: "en" });
      console.log(f, kind, "score", r.score, r.band, "txns", r.metrics.txnCount, "avgIn", Math.round(r.metrics.avgMonthlyInflow), "growth", r.metrics.inflowGrowthPct.toFixed(1), "vol", r.metrics.inflowVolatility.toFixed(2), "dig", r.metrics.digitalSharePct.toFixed(0), "payers", r.metrics.uniqueUpiPayers, "rep", r.metrics.repeatPayerSharePct.toFixed(0), "bal", Math.round(r.metrics.avgMonthlyBalance ?? 0), "bounces", r.metrics.bounces, "emi", Math.round(r.metrics.existingEmi), "surplus", Math.round(r.metrics.avgMonthlySurplus), "loan", r.loan.suggested, "emiNew", Math.round(r.loan.monthlyEmi));
      if (kind === "csv") { console.log("  factors", r.factors.map(x => `${x.key}:${x.score}/${x.max}`).join(" ")); console.log("  schemes", r.schemes.map(s => `${s.id}:${s.fit}`).join(" ")); }
    }
  }
})();
