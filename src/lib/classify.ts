import type { Category, Txn } from "./types";

const RULES: [RegExp, Category, "cr" | "dr" | "any"][] = [
  [/RETURN|RTN(?! CHGS)|BOUNCE|INSUFFICIENT|DISHONOU?R/i, "bounce", "any"],
  [/RTN CHGS|RETURN CHG|BOUNCE CHG|SMS CHG|MIN BAL|CHARGES|CHGS/i, "bank_charges", "dr"],
  [/\bEMI\b|ACH D-|NACH|LOAN|BAJAJ FIN|HDFC LN|EMI REPRESENT/i, "emi", "dr"],
  [/GST|TDS|INCOME TAX|CBDT|CHALLAN/i, "tax", "dr"],
  [/ATM|CASH WDL|CASH WITHDRAWAL|SELF CHQ/i, "cash_withdrawal", "dr"],
  [/RENT/i, "rent", "dr"],
  [/SALARY|WAGES|STAFF/i, "wages", "dr"],
  [/ELECTRIC|MPPKVVCL|MPEZ|MPMKVVCL|WATER|GAS|BROADBAND|AIRTEL|JIO|BSNL|RECHARGE/i, "utilities", "dr"],
  [/PURCHASE|TRADERS|DISTRIBUT|AGENC|WHOLESALE|MILLS|UDYOG|REFINERY|PACKAGING|DAIRY|SUPPL/i, "supplier", "dr"],
  [/CASH DEP|CDM|BY CASH|CASH DEPOSIT/i, "cash_deposit", "cr"],
  [/POS|CARD SETTL|MDR|PINE ?LABS|RAZORPAY|PAYU|SETTLEMENT(?!.*UPI)/i, "card_pos_sales", "cr"],
  [/UPI\/CR|UPI CR|UPI-CR|MERCHANT QR|QR SETTL|UPI.*SETTLEMENT/i, "upi_sales", "cr"],
  [/NEFT|RTGS|IMPS/i, "bank_transfer_in", "cr"],
  [/INTEREST|INT\.PD|CASHBACK|REFUND/i, "other_income", "cr"],
  [/UPI\/DR|IMPS\/DR|NEFT DR|TRANSFER/i, "transfer_out", "dr"],
];

export function classify(t: Txn): Category {
  const side = t.credit > 0 ? "cr" : "dr";
  for (const [re, cat, s] of RULES) if ((s === "any" || s === side) && re.test(t.narration)) return cat;
  return side === "cr" ? "other_income" : "other_expense";
}

export function counterparty(t: Txn): string | undefined {
  const upi = t.narration.match(/UPI\/(?:CR|DR)\/\d{6,}\/([^/]+)\//i);
  if (upi) return upi[1].trim();
  const neft = t.narration.match(/NEFT (?:CR|DR)-([^-]+)/i);
  if (neft) return neft[1].trim();
  return undefined;
}

export function classifyAll(txns: Txn[]): Txn[] {
  return txns.map(t => ({ ...t, category: t.category ?? classify(t), counterparty: t.counterparty ?? counterparty(t) }));
}
