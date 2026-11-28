import { GoogleGenAI, Type } from "@google/genai";
import type { Category, Factor, Lang, LoanView, Metrics, Profile, SchemeMatch, Txn } from "./types";

const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const key = () => process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "";
export const aiAvailable = () => Boolean(key());
const client = () => new GoogleGenAI({ apiKey: key() });

const CATS: Category[] = ["upi_sales","card_pos_sales","cash_deposit","bank_transfer_in","other_income","supplier","rent","utilities","wages","emi","tax","cash_withdrawal","bank_charges","bounce","personal","transfer_out","other_expense"];

/** Reads a messy statement (PDF text) into rows when the line parser can't. */
export async function extractRows(text: string): Promise<Txn[]> {
  const res = await client().models.generateContent({
    model: MODEL,
    contents: `Extract every transaction from this Indian bank statement text. Dates as YYYY-MM-DD. Amounts in rupees as numbers. Use 0 for the side that is empty. Keep the narration text as written.\n\n${text.slice(0, 120000)}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: {
        date: { type: Type.STRING }, narration: { type: Type.STRING }, debit: { type: Type.NUMBER }, credit: { type: Type.NUMBER }, balance: { type: Type.NUMBER, nullable: true } },
        required: ["date", "narration", "debit", "credit"] } },
    },
  });
  return JSON.parse(res.text ?? "[]") as Txn[];
}

/** Classifies narrations the rules couldn't place. Returns narration -> category. */
export async function classifyUnknown(narrations: string[]): Promise<Record<string, Category>> {
  if (!narrations.length) return {};
  const res = await client().models.generateContent({
    model: MODEL,
    contents: `You categorise Indian small-business bank statement lines. Allowed categories: ${CATS.join(", ")}. "personal" means the owner's personal spending. Return one category per line.\n\n${narrations.map((n, i) => `${i}. ${n}`).join("\n")}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { i: { type: Type.INTEGER }, category: { type: Type.STRING, enum: CATS } }, required: ["i", "category"] } },
    },
  });
  const arr = JSON.parse(res.text ?? "[]") as { i: number; category: Category }[];
  return Object.fromEntries(arr.filter(x => narrations[x.i]).map(x => [narrations[x.i], x.category]));
}

/** Writes the owner's summary (in their language) and a lender cover note (English). Facts come only from the computed numbers. */
export async function writeNarrative(lang: Lang, p: Profile, m: Metrics, score: number, factors: Factor[], loan: LoanView, schemes: SchemeMatch[], nextSteps: string[]) {
  const facts = {
    business: p, score, factors: factors.map(f => ({ factor: f.label.en, score: `${f.score}/${f.max}`, note: f.note.en })),
    period: `${m.periodStart} to ${m.periodEnd}`, avgMonthlySales: Math.round(m.avgMonthlyInflow), annualTurnoverEst: Math.round(m.annualTurnoverEst),
    growthPct: Math.round(m.inflowGrowthPct), digitalSharePct: Math.round(m.digitalSharePct), uniqueUpiCustomers: m.uniqueUpiPayers,
    bounces: m.bounces, existingMonthlyEmi: Math.round(m.existingEmi), suggestedLoan: loan.suggested, suggestedEmi: Math.round(loan.monthlyEmi),
    schemes: schemes.filter(s => s.fit !== "no").map(s => s.name),
    nextStepOptions: nextSteps,
  };
  const res = await client().models.generateContent({
    model: MODEL,
    contents: `You are Saakh, a credit-readiness assistant for small Indian businesses. Use ONLY the facts below; do not invent numbers.
1) "summary": 3 or 4 short sentences for the shop owner in ${lang === "hi" ? "simple Hindi (Devanagari)" : "simple English"}: where they stand, the loan they can likely get and the EMI, and the next step, which must be the first item of nextStepOptions in your own words. Do not add advice, legal requirements or loan terms that are not in the facts. Use ₹ and Indian number style.
2) "lenderNote": 4 or 5 sentences in formal English for a loan officer: business, cash-flow evidence, risks, and the suggested facility. Mention that figures come from bank statement analysis and are not verified income documents.
Facts: ${JSON.stringify(facts)}`,
    config: { responseMimeType: "application/json", responseSchema: { type: Type.OBJECT, properties: { summary: { type: Type.STRING }, lenderNote: { type: Type.STRING } }, required: ["summary", "lenderNote"] } },
  });
  return JSON.parse(res.text ?? "{}") as { summary: string; lenderNote: string };
}
