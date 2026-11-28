import { describe, expect, it } from 'vitest';
import { computeAffordabilityGap, computeBudgetPressure } from '../../src/utils/scenarioMath';

describe('Educational Scenario Lab — Budget Pressure & Affordability Gap', () => {
  it('returns exact baseline when price and income changes are zero', () => {
    const res = computeBudgetPressure({
      baselineFoodSharePct: 45,
      priceChangePct: 0,
      incomeChangePct: 0,
    });
    expect(res.valid).toBe(true);
    expect(res.simulatedSharePct).toBe(45);
    expect(res.ppChange).toBe(0);
    expect(res.exceedsTotalIncome).toBe(false);
  });

  it('computes s * (1+p) / (1+i) accurately without silently capping above 100%', () => {
    const res = computeBudgetPressure({
      baselineFoodSharePct: 70,
      priceChangePct: 50,
      incomeChangePct: -20,
    });
    // 70 * 1.5 / 0.8 = 131.25
    expect(res.valid).toBe(true);
    expect(res.simulatedSharePct).toBe(131.25);
    expect(res.ppChange).toBe(61.25);
    expect(res.exceedsTotalIncome).toBe(true);
  });

  it('rejects invalid denominator when income change <= -100%', () => {
    const res = computeBudgetPressure({
      baselineFoodSharePct: 50,
      priceChangePct: 10,
      incomeChangePct: -100,
    });
    expect(res.valid).toBe(false);
    expect(res.simulatedSharePct).toBeNull();
  });

  it('handles negative price shocks reducing food share', () => {
    const res = computeBudgetPressure({
      baselineFoodSharePct: 50,
      priceChangePct: -20,
      incomeChangePct: 0,
    });
    expect(res.valid).toBe(true);
    expect(res.simulatedSharePct).toBe(40);
    expect(res.ppChange).toBe(-10);
  });

  it('computes daily healthy-diet affordability gap max(0, C\' - B\')', () => {
    const res = computeAffordabilityGap({
      dailyDietCost: 4.0,
      dailyFoodBudget: 3.5,
      priceChangePct: 20,
      incomeChangePct: -10,
    });
    // C' = 4.80, B' = 3.15, gap = 1.65 (baseline gap 0.50, change +1.15)
    expect(res.valid).toBe(true);
    expect(res.simulatedCost).toBe(4.8);
    expect(res.simulatedBudget).toBe(3.15);
    expect(res.simulatedGap).toBe(1.65);
    expect(res.gapChange).toBe(1.15);

    const surplus = computeAffordabilityGap({
      dailyDietCost: 3.0,
      dailyFoodBudget: 5.0,
      priceChangePct: 0,
      incomeChangePct: 0,
    });
    expect(surplus.simulatedGap).toBe(0);
  });
});
