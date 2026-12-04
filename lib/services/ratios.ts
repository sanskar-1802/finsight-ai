/**
 * Financial ratios used by the risk engine. Pure functions, no I/O, no LLM.
 * Spec: docs/RISK_ENGINE.md sections 1 and 2.
 *
 * Every input is optional. A ratio is `null` when an input it needs is missing
 * or when the ratio is undefined (division by zero). The risk engine decides
 * what a `null` means for scoring.
 */

type Maybe = number | null | undefined;

export interface FinancialInputs {
  /** Annual revenue, rupees. */
  revenue?: Maybe;
  /** Latest monthly revenue, rupees. Not used by any ratio; kept for trends. */
  monthlyRevenue?: Maybe;
  /** Annual operating expenses, rupees. */
  operatingExpenses?: Maybe;
  /** Annual net profit, rupees. */
  netProfit?: Maybe;
  totalAssets?: Maybe;
  currentAssets?: Maybe;
  totalLiabilities?: Maybe;
  currentLiabilities?: Maybe;
  accountsReceivable?: Maybe;
  accountsPayable?: Maybe;
  cashBalance?: Maybe;
  /** Outstanding loans, rupees. */
  totalDebt?: Maybe;
  /** Monthly EMI across all loans, rupees. */
  monthlyEmi?: Maybe;
  /** Percent per annum. Not used by any ratio. */
  interestRate?: Maybe;
  /** Share of revenue from the largest customer, percent (0 to 100). */
  topCustomerShare?: Maybe;
  activeCustomers?: Maybe;
  /** From the SME profile. */
  yearsInOperation?: Maybe;
}

export interface Ratios {
  /** totalAssets - totalLiabilities, rupees. */
  equity: number | null;
  /** currentAssets - currentLiabilities, rupees. */
  workingCapital: number | null;
  /** netProfit / revenue, as a fraction (0.192 = 19.2%). */
  profitMargin: number | null;
  /** currentAssets / currentLiabilities. */
  currentRatio: number | null;
  /** totalDebt / equity. Null when equity is zero or negative. */
  debtToEquity: number | null;
  /** netProfit / (monthlyEmi x 12). Null when there is no EMI. */
  dscr: number | null;
  /** cashBalance / (operatingExpenses / 12), in months. */
  cashReserveMonths: number | null;
  /** accountsReceivable / revenue x 365, in days. */
  dsoDays: number | null;
  /** Percent of revenue from the largest customer. */
  topCustomerShare: number | null;
  yearsInOperation: number | null;
}

/** True for a usable number (not null, undefined, NaN or infinite). */
export function isNumber(value: Maybe): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/** a / b, or null when either side is missing or b is zero. */
function divide(a: Maybe, b: Maybe): number | null {
  if (!isNumber(a) || !isNumber(b) || b === 0) return null;
  return a / b;
}

/** a - b, or null when either side is missing. */
function subtract(a: Maybe, b: Maybe): number | null {
  if (!isNumber(a) || !isNumber(b)) return null;
  return a - b;
}

export function computeRatios(input: FinancialInputs): Ratios {
  const equity = subtract(input.totalAssets, input.totalLiabilities);
  const workingCapital = subtract(input.currentAssets, input.currentLiabilities);

  const annualEmi = isNumber(input.monthlyEmi) ? input.monthlyEmi * 12 : null;
  const monthlyExpenses = isNumber(input.operatingExpenses)
    ? input.operatingExpenses / 12
    : null;
  const receivableShare = divide(input.accountsReceivable, input.revenue);

  return {
    equity,
    workingCapital,
    profitMargin: divide(input.netProfit, input.revenue),
    currentRatio: divide(input.currentAssets, input.currentLiabilities),
    debtToEquity:
      equity !== null && equity > 0 ? divide(input.totalDebt, equity) : null,
    dscr: divide(input.netProfit, annualEmi),
    cashReserveMonths: divide(input.cashBalance, monthlyExpenses),
    dsoDays: receivableShare === null ? null : receivableShare * 365,
    topCustomerShare: isNumber(input.topCustomerShare)
      ? input.topCustomerShare
      : null,
    yearsInOperation: isNumber(input.yearsInOperation)
      ? input.yearsInOperation
      : null,
  };
}
