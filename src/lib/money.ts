/**
 * All monetary values are stored as integer paisa (1 BDT = 100 paisa).
 * Never use floating point arithmetic for financial calculations.
 */

export function bdtToPaisa(bdtInput: number | string): number {
  const str = String(bdtInput).trim();
  if (!str || !/^-?\d+(\.\d{1,2})?$/.test(str)) {
    throw new Error(`Invalid BDT amount: ${bdtInput}`);
  }
  const negative = str.startsWith("-");
  const clean = negative ? str.slice(1) : str;
  const [whole, frac = ""] = clean.split(".");
  const paisa = parseInt(whole, 10) * 100 + parseInt(frac.padEnd(2, "0"), 10);
  return negative ? -paisa : paisa;
}

export function paisaToBdtNumber(paisa: number): number {
  return paisa / 100;
}

export function formatBdt(paisa: number, showDecimals = false): string {
  const negative = paisa < 0;
  const abs = Math.abs(Math.round(paisa));
  const whole = Math.floor(abs / 100);
  const frac = abs % 100;

  const formattedWhole = whole.toLocaleString("en-IN");
  const prefix = negative ? "-৳" : "৳";

  if (showDecimals || frac !== 0) {
    return `${prefix}${formattedWhole}.${String(frac).padStart(2, "0")}`;
  }
  return `${prefix}${formattedWhole}`;
}

export function calcLineTotalPaisa(quantity: number, unitPricePaisa: number): number {
  return Math.round(quantity) * Math.round(unitPricePaisa);
}

export interface ProfitSummaryInput {
  partsSalesPaisa: number;
  serviceChargesPaisa: number;
  discountsPaisa: number;
  returnsPaisa: number;
  cogsPaisa: number; // Cost of parts sold / used in jobs
  expensesPaisa: number; // Operating expenses + staff salaries/advances
}

export interface ProfitSummary {
  revenuePaisa: number;
  grossProfitPaisa: number;
  netProfitPaisa: number;
}

/**
 * Business Rules:
 * - Revenue = parts sales + service charges, minus discounts and returns
 * - Gross profit = revenue - cost of parts sold
 * - Net profit = gross profit - expenses (including salaries)
 * - Stock purchases are NOT expenses in profit/loss
 */
export function calculateProfitSummary(input: ProfitSummaryInput): ProfitSummary {
  const revenuePaisa =
    input.partsSalesPaisa +
    input.serviceChargesPaisa -
    input.discountsPaisa -
    input.returnsPaisa;
  const grossProfitPaisa = revenuePaisa - input.cogsPaisa;
  const netProfitPaisa = grossProfitPaisa - input.expensesPaisa;
  return { revenuePaisa, grossProfitPaisa, netProfitPaisa };
}
