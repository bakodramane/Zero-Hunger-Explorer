/**
 * Educational Scenario Laboratory mathematical identities (Section 13).
 * Clearly hypothetical accounting illustrations — never official forecasts.
 */

export interface BudgetPressureInput {
  /** Baseline food expenditure share as percentage (0 to 100) */
  baselineFoodSharePct: number;
  /** Proportional food price change in % (e.g., +20 for +20%, must be >= -100) */
  priceChangePct: number;
  /** Proportional household income change in % (e.g., -10 for -10%, must be > -100) */
  incomeChangePct: number;
}

export interface BudgetPressureResult {
  valid: boolean;
  error?: string;
  baselineSharePct: number;
  simulatedSharePct: number | null;
  ppChange: number | null;
  exceedsTotalIncome: boolean;
}

export function computeBudgetPressure(input: BudgetPressureInput): BudgetPressureResult {
  const { baselineFoodSharePct, priceChangePct, incomeChangePct } = input;
  if (
    !Number.isFinite(baselineFoodSharePct) ||
    !Number.isFinite(priceChangePct) ||
    !Number.isFinite(incomeChangePct)
  ) {
    return {
      valid: false,
      error: 'Inputs must be finite numbers.',
      baselineSharePct: baselineFoodSharePct,
      simulatedSharePct: null,
      ppChange: null,
      exceedsTotalIncome: false,
    };
  }
  if (baselineFoodSharePct < 0 || baselineFoodSharePct > 100) {
    return {
      valid: false,
      error: 'Baseline food expenditure share must be between 0% and 100%.',
      baselineSharePct: baselineFoodSharePct,
      simulatedSharePct: null,
      ppChange: null,
      exceedsTotalIncome: false,
    };
  }
  const p = priceChangePct / 100;
  const i = incomeChangePct / 100;
  if (p < -1) {
    return {
      valid: false,
      error: 'Price change cannot be below -100%.',
      baselineSharePct: baselineFoodSharePct,
      simulatedSharePct: null,
      ppChange: null,
      exceedsTotalIncome: false,
    };
  }
  if (i <= -1) {
    return {
      valid: false,
      error: 'Income change must be strictly greater than -100% (positive denominator required).',
      baselineSharePct: baselineFoodSharePct,
      simulatedSharePct: null,
      ppChange: null,
      exceedsTotalIncome: false,
    };
  }

  // Exact accounting identity: s' = s * (1 + p) / (1 + i). Do NOT silently cap above 100%.
  const simulated = (baselineFoodSharePct * (1 + p)) / (1 + i);
  const ppChange = simulated - baselineFoodSharePct;
  return {
    valid: true,
    baselineSharePct: baselineFoodSharePct,
    simulatedSharePct: Number(simulated.toFixed(2)),
    ppChange: Number(ppChange.toFixed(2)),
    exceedsTotalIncome: simulated > 100,
  };
}

export interface AffordabilityGapInput {
  /** Baseline daily cost of healthy diet C (PPP Int$/person/day, >= 0) */
  dailyDietCost: number;
  /** Hypothetical daily food budget B (same unit as C, >= 0) */
  dailyFoodBudget: number;
  /** Food price change in % (>= -100) */
  priceChangePct: number;
  /** Household food budget / income change in % (>= -100) */
  incomeChangePct: number;
}

export interface AffordabilityGapResult {
  valid: boolean;
  error?: string;
  baselineGap: number | null;
  simulatedCost: number | null;
  simulatedBudget: number | null;
  simulatedGap: number | null;
  gapChange: number | null;
}

export function computeAffordabilityGap(input: AffordabilityGapInput): AffordabilityGapResult {
  const { dailyDietCost, dailyFoodBudget, priceChangePct, incomeChangePct } = input;
  if (
    !Number.isFinite(dailyDietCost) ||
    !Number.isFinite(dailyFoodBudget) ||
    !Number.isFinite(priceChangePct) ||
    !Number.isFinite(incomeChangePct)
  ) {
    return {
      valid: false,
      error: 'Inputs must be finite numbers.',
      baselineGap: null,
      simulatedCost: null,
      simulatedBudget: null,
      simulatedGap: null,
      gapChange: null,
    };
  }
  if (dailyDietCost < 0 || dailyFoodBudget < 0) {
    return {
      valid: false,
      error: 'Diet cost and daily food budget must be non-negative.',
      baselineGap: null,
      simulatedCost: null,
      simulatedBudget: null,
      simulatedGap: null,
      gapChange: null,
    };
  }
  if (priceChangePct < -100 || incomeChangePct < -100) {
    return {
      valid: false,
      error: 'Percentage changes cannot be below -100%.',
      baselineGap: null,
      simulatedCost: null,
      simulatedBudget: null,
      simulatedGap: null,
      gapChange: null,
    };
  }

  const cPrime = dailyDietCost * (1 + priceChangePct / 100);
  const bPrime = dailyFoodBudget * (1 + incomeChangePct / 100);
  const baseGap = Math.max(0, dailyDietCost - dailyFoodBudget);
  const simGap = Math.max(0, cPrime - bPrime);

  return {
    valid: true,
    baselineGap: Number(baseGap.toFixed(2)),
    simulatedCost: Number(cPrime.toFixed(2)),
    simulatedBudget: Number(bPrime.toFixed(2)),
    simulatedGap: Number(simGap.toFixed(2)),
    gapChange: Number((simGap - baseGap).toFixed(2)),
  };
}
