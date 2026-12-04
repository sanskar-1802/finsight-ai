# Risk engine specification

Deterministic, explainable scoring. Lives in `lib/services/ratios.ts` and `lib/services/riskEngine.ts`. No LLM involved in any number on this page.

## 1. Inputs (FinancialRecord + SmeProfile)

| Field | Unit | Sample (ABC Enterprises) |
|---|---|---|
| revenue (annual) | ₹ | 48,50,000 |
| monthlyRevenue (latest) | ₹ | 4,90,000 |
| operatingExpenses (annual) | ₹ | 39,20,000 |
| netProfit (annual) | ₹ | 9,30,000 |
| totalAssets | ₹ | 25,00,000 |
| currentAssets | ₹ | 12,40,000 |
| totalLiabilities | ₹ | 15,70,000 |
| currentLiabilities | ₹ | 7,30,000 |
| accountsReceivable | ₹ | 10,36,000 |
| accountsPayable | ₹ | 4,20,000 |
| cashBalance | ₹ | 3,92,000 |
| totalDebt (outstanding loans) | ₹ | 15,70,000 |
| monthlyEmi (all loans) | ₹ | 40,800 |
| interestRate | % p.a. | 11.5 |
| topCustomerShare | % of revenue | 26 |
| activeCustomers | count | 64 |
| yearsInOperation (profile) | years | 4.8 |

Derived: `equity = totalAssets - totalLiabilities` (sample ₹9,30,000), `workingCapital = currentAssets - currentLiabilities` (₹5,10,000), `profitMargin = netProfit / revenue`.

## 2. Factors, formulas, bands, weights

Each factor gives a **risk sub-score r from 0 (safe) to 100 (risky)**. At or better than the "low" threshold, r = 0. At or worse than the "high" threshold, r = 100. In between, interpolate linearly.

| # | Factor | Formula | Low risk (r=0) | High risk (r=100) | Weight |
|---|---|---|---|---|---|
| 1 | Profitability | netProfit / revenue | >= 15% | <= 0% | 0.15 |
| 2 | Liquidity | currentAssets / currentLiabilities | >= 2.0 | <= 1.0 | 0.15 |
| 3 | Leverage | totalDebt / equity | <= 0.5 | >= 2.0 | 0.20 |
| 4 | Debt service (DSCR) | netProfit / (monthlyEmi x 12) | >= 2.0 | <= 1.0 | 0.15 |
| 5 | Cash reserve | cashBalance / (operatingExpenses / 12) months | >= 3 | <= 1 | 0.10 |
| 6 | Receivables (DSO) | accountsReceivable / revenue x 365 days | <= 30 | >= 90 | 0.10 |
| 7 | Customer concentration | topCustomerShare % | <= 20 | >= 50 | 0.10 |
| 8 | Business maturity | yearsInOperation | >= 5 | <= 2 | 0.05 |

Weights sum to 1.0. Edge cases: equity <= 0 means leverage r = 100; no EMI means DSCR r = 0; revenue 0 means profitability r = 100.

```ts
// higherIsBetter: low = good threshold, high = bad threshold
function subScore(value: number, good: number, bad: number): number {
  const t = (value - good) / (bad - good);       // 0 at good, 1 at bad
  return Math.min(100, Math.max(0, t * 100));
}
```

## 3. Score and explanation (exact decomposition)

```
points_i = w_i x (r_i - 50)                 // positive raises risk, negative lowers it
score    = clamp(50 + SUM(Math.round(points_i)), 0, 100)
```

Rounding each factor's points before summing guarantees that the points shown in the UI add up exactly to the score ("Base 50 + 13 - 21 = 42"). Missing inputs: drop the factor, re-normalise the remaining weights, and report `confidence = availableWeight` (High >= 0.85, Medium >= 0.6, else Low).

Bands: **0-30 Low, 31-60 Moderate, 61-80 High, 81-100 Critical.**

## 4. Expected output for the sample company (use as a unit test)

| Factor | Value | r | points (rounded) |
|---|---|---|---|
| Profitability | 19.2% | 0 | -7 |
| Liquidity | 1.70 | 30 | -3 |
| Leverage | 1.69 | 79.3 | +6 |
| Debt service | 1.90 | 10 | -6 |
| Cash reserve | 1.2 months | 90 | +4 |
| Receivables | 78 days | 80 | +3 |
| Concentration | 26% | 20 | -3 |
| Maturity | 4.8 years | 6.7 | -2 |

Raises risk: +13. Lowers risk: -21. **Score = 50 + 13 - 21 = 42, Moderate.** Confidence High (8 of 8 inputs).

(JS `Math.round(-7.5)` is `-7`; keep `Math.round` so the test matches.)

## 5. LLM usage (explain and advise only)

- **Extraction:** OCR text -> JSON with exactly the input fields above, `null` when absent, plus a 0-1 confidence per field. Validate with Zod, then check `totalAssets ≈ totalLiabilities + equity`. The user must confirm the values before they are saved.
- **Explanations:** for each factor send `{name, value, goodThreshold, badThreshold, points}`; ask for 2-3 plain-language sentences. The text must not contain numbers that are not in the input.
- **Recommendations:** send the top risk factors and the profile; ask for up to 5 actions as JSON `{title, problem, why, action, impact: "High"|"Medium"|"Low", expectedPoints}`. Rank by `expectedPoints`. Sample set for ABC Enterprises:
  1. Reduce debt level (High, up to -4 points)
  2. Improve receivables collection (High, -2 points, about ₹4 L cash released)
  3. Build a 3-month cash reserve (Medium, up to -4 points, about ₹9.8 L)
  4. Optimize operating expenses (Medium, about ₹3 L saved a year, -1 point)
  5. Diversify customer base (Low, -1 point)
- Low temperature, structured output, Zod validation, template fallback on failure. Label as decision support.

## 6. Collections (Mongoose)

- `users`: name, email (unique), passwordHash, image, provider
- `smeprofiles`: userId (unique), businessName, industry, businessType, yearsInOperation, employees, location, primaryMarket, annualRevenue
- `financialrecords`: smeId, periodStart, periodEnd, all input fields, source (manual | document). Index `{smeId, periodEnd}`
- `documents`: smeId, fileName, fileType, category, fileUrl, status, ocrText, extractedFields[{field, value, confidence, confirmed}]
- `riskassessments`: smeId, recordId, riskScore, category, confidence, subScores, factors[{factor, metricValue, subScore, weight, points, explanation}], summary, engineVersion. Index `{smeId, createdAt}`
- `recommendations`: assessmentId, smeId, title, problem, action, impact, priority, status
- `reports`: assessmentId, fileUrl, generatedAt

## 7. Trend sample data (Dec to Nov, ₹ lakh)

- Revenue: 3.4, 3.6, 3.5, 3.8, 3.9, 4.0, 4.1, 4.0, 4.3, 4.4, 4.6, 4.9 (sum 48.5)
- Expenses: 2.9, 3.0, 3.0, 3.1, 3.2, 3.3, 3.3, 3.3, 3.4, 3.5, 3.6, 3.6 (sum 39.2)
- Cash inflow: 3.1, 3.3, 3.3, 3.5, 3.6, 3.7, 3.8, 3.6, 3.9, 4.0, 4.2, 4.4; net cash: 0.4, 0.5, 0.5, 0.6, 0.5, 0.6, 0.6, 0.4, 0.5, 0.5, 0.6, 0.5 (sum 6.2)
- Debt: 13.3, 13.3, 13.6, 13.6, 14.0, 14.2, 14.5, 14.5, 15.0, 15.2, 15.5, 15.7
- Assets vs liabilities by quarter: 21.0/13.1, 22.4/13.9, 23.6/14.8, 25.0/15.7
- Yearly (FY24, FY25, FY26): revenue 36.2, 43.3, 48.5; expenses 30.0, 34.7, 39.2
