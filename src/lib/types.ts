export type Lang = "en" | "hi";

export type Category =
  | "upi_sales" | "card_pos_sales" | "cash_deposit" | "bank_transfer_in" | "other_income"
  | "supplier" | "rent" | "utilities" | "wages" | "emi" | "tax" | "cash_withdrawal"
  | "bank_charges" | "bounce" | "personal" | "transfer_out" | "other_expense";

export interface Txn {
  date: string;          // YYYY-MM-DD
  narration: string;
  debit: number;         // INR, 0 if credit
  credit: number;        // INR, 0 if debit
  balance: number | null;
  category?: Category;
  counterparty?: string;
}

export interface MonthRow {
  month: string;         // YYYY-MM
  inflow: number;        // business inflows only
  outflow: number;
  net: number;
  upiPayers: number;
  avgBalance: number | null;
}

export interface Metrics {
  periodStart: string;
  periodEnd: string;
  months: number;
  txnCount: number;
  monthly: MonthRow[];
  avgMonthlyInflow: number;
  annualTurnoverEst: number;
  inflowGrowthPct: number;        // last 3 months vs first 3 months
  inflowVolatility: number;       // coefficient of variation of monthly inflow
  digitalSharePct: number;        // UPI + card + transfers of business inflow
  uniqueUpiPayers: number;
  repeatPayerSharePct: number;    // payers seen in 2+ months
  topPayerSharePct: number;       // share of inflow from top 5 payers
  avgMonthlyBalance: number | null;
  lowBalanceDays: number;         // days below 5% of avg monthly inflow
  bounces: number;
  existingEmi: number;            // monthly
  cashWithdrawalSharePct: number; // of outflow
  avgMonthlySurplus: number;      // inflow - operating outflow (before EMI)
}

export interface Factor {
  key: string;
  label: { en: string; hi: string };
  score: number;          // 0..max
  max: number;
  note: { en: string; hi: string };
  good: boolean;
}

export interface LoanView {
  workingCapitalNorm: number;   // 20% of turnover
  repaymentCapacity: number;    // loan supportable by surplus
  suggested: number;
  monthlyEmi: number;
  assumptions: string[];
}

export interface SchemeMatch {
  id: string;
  name: string;
  nameHi: string;
  by: string;
  fit: "strong" | "possible" | "no";
  why: { en: string; hi: string };
  amount: string;
  needs: string[];
  source: string;
}

export interface Profile {
  businessName: string;
  ownerName: string;
  city: string;
  type: "kirana" | "food_stall" | "manufacturer" | "services" | "artisan" | "other";
  yearsInBusiness: number;
  udyam: boolean;
  gst: boolean;
  newUnit?: boolean;
  ownerAge?: number;
  womanOrScSt?: boolean;
}

export interface TraceStep { step: string; detail: string; ms: number }

export interface Report {
  id: string;
  generatedAt: string;
  lang: Lang;
  profile: Profile;
  metrics: Metrics;
  score: number;
  band: "ready" | "almost" | "build";
  factors: Factor[];
  risks: { en: string; hi: string }[];
  improve: { en: string; hi: string }[];
  loan: LoanView;
  schemes: SchemeMatch[];
  summary: string;        // owner-facing, in lang
  lenderNote: string;     // English, for lender
  aiUsed: boolean;
  trace: TraceStep[];
  fileHash: string;
}
