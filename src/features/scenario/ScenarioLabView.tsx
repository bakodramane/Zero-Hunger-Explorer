import { useMemo, useState } from 'react';
import { AlertTriangle, Download, RotateCcw } from 'lucide-react';
import type { Locale } from '../../types/data';
import { computeAffordabilityGap, computeBudgetPressure } from '../../utils/scenarioMath';
import { formatNumber, triggerFileDownload } from '../../utils/formatters';
import { t } from '../../locales/translations';

interface ScenarioLabViewProps {
  locale: Locale;
}

const DEFAULTS = {
  baselineFoodSharePct: 50,
  priceChangePct: 15,
  incomeChangePct: -5,
  dailyDietCost: 4.0,
  dailyFoodBudget: 3.5,
};

export function ScenarioLabView({ locale }: ScenarioLabViewProps) {
  const [foodShare, setFoodShare] = useState(DEFAULTS.baselineFoodSharePct);
  const [priceChange, setPriceChange] = useState(DEFAULTS.priceChangePct);
  const [incomeChange, setIncomeChange] = useState(DEFAULTS.incomeChangePct);
  const [dietCost, setDietCost] = useState(DEFAULTS.dailyDietCost);
  const [foodBudget, setFoodBudget] = useState(DEFAULTS.dailyFoodBudget);

  const budgetRes = useMemo(
    () =>
      computeBudgetPressure({
        baselineFoodSharePct: foodShare,
        priceChangePct: priceChange,
        incomeChangePct: incomeChange,
      }),
    [foodShare, priceChange, incomeChange]
  );

  const gapRes = useMemo(
    () =>
      computeAffordabilityGap({
        dailyDietCost: dietCost,
        dailyFoodBudget: foodBudget,
        priceChangePct: priceChange,
        incomeChangePct: incomeChange,
      }),
    [dietCost, foodBudget, priceChange, incomeChange]
  );

  const handleReset = () => {
    setFoodShare(DEFAULTS.baselineFoodSharePct);
    setPriceChange(DEFAULTS.priceChangePct);
    setIncomeChange(DEFAULTS.incomeChangePct);
    setDietCost(DEFAULTS.dailyDietCost);
    setFoodBudget(DEFAULTS.dailyFoodBudget);
  };

  const handleExportParams = () => {
    const payload = {
      type: 'hypothetical_educational_scenario',
      disclaimer:
        'Clearly hypothetical accounting illustration. Not an official estimate, forecast, or national statistic.',
      inputs: {
        baseline_food_share_pct: foodShare,
        food_price_change_pct: priceChange,
        income_change_pct: incomeChange,
        daily_diet_cost_ppp: dietCost,
        hypothetical_daily_food_budget_ppp: foodBudget,
      },
      outputs: {
        budget_pressure: budgetRes,
        affordability_gap: gapRes,
      },
    };
    triggerFileDownload(JSON.stringify(payload, null, 2), 'zhe_hypothetical_scenario.json', 'application/json');
  };

  return (
    <div className="page-container">
      <div className="hypothetical-banner" role="alert">
        <AlertTriangle size={18} />
        <strong>{t(locale, 'scenarioBanner')}</strong>
      </div>

      <header className="page-header">
        <div>
          <h1 className="page-title">{t(locale, 'scenarioTitle')}</h1>
          <p className="page-subtitle">{t(locale, 'scenarioSubtitle')}</p>
        </div>
        <div className="header-actions">
          <button type="button" className="btn-secondary" onClick={handleReset}>
            <RotateCcw size={15} /> {t(locale, 'resetDefaults')}
          </button>
          <button type="button" className="btn-secondary" onClick={handleExportParams}>
            <Download size={15} /> JSON
          </button>
        </div>
      </header>

      <div className="scenario-grid">
        {/* Controls */}
        <section className="card-surface">
          <h2 className="section-heading">
            {locale === 'fr' ? 'Hypothèses du ménage (éditables)' : 'Hypothetical Household Assumptions (Editable)'}
          </h2>
          <p className="callout-note">
            {locale === 'fr'
              ? 'Les valeurs par défaut sont purement pédagogiques et ne représentent aucun pays réel.'
              : 'Default values are purely illustrative examples and do not represent any official national statistic.'}
          </p>

          <div className="slider-field">
            <label htmlFor="sc-share">
              {locale === 'fr' ? 'Part alimentaire initiale du budget (s)' : 'Baseline food expenditure share (s)'}:{' '}
              <strong className="tabular-nums">{foodShare}%</strong>
            </label>
            <input
              id="sc-share"
              type="range"
              min={5}
              max={95}
              step={1}
              value={foodShare}
              onChange={(e) => setFoodShare(Number(e.target.value))}
            />
          </div>

          <div className="slider-field">
            <label htmlFor="sc-price">
              {locale === 'fr' ? 'Variation des prix alimentaires (p)' : 'Food price change (p)'}:{' '}
              <strong className="tabular-nums">
                {priceChange >= 0 ? '+' : ''}
                {priceChange}%
              </strong>
            </label>
            <input
              id="sc-price"
              type="range"
              min={-50}
              max={100}
              step={1}
              value={priceChange}
              onChange={(e) => setPriceChange(Number(e.target.value))}
            />
          </div>

          <div className="slider-field">
            <label htmlFor="sc-income">
              {locale === 'fr' ? 'Variation du revenu du ménage (i)' : 'Household income change (i)'}:{' '}
              <strong className="tabular-nums">
                {incomeChange >= 0 ? '+' : ''}
                {incomeChange}%
              </strong>
            </label>
            <input
              id="sc-income"
              type="range"
              min={-80}
              max={100}
              step={1}
              value={incomeChange}
              onChange={(e) => setIncomeChange(Number(e.target.value))}
            />
          </div>

          <hr className="divider" />

          <div className="dual-number-fields">
            <div>
              <label htmlFor="sc-cost" className="field-label">
                {locale === 'fr' ? 'Coût quotidien du panier sain C ($ PPA)' : 'Daily healthy diet cost C (PPP $)'}
              </label>
              <input
                id="sc-cost"
                type="number"
                className="text-input"
                min={0.5}
                max={20}
                step={0.1}
                value={dietCost}
                onChange={(e) => setDietCost(Number(e.target.value))}
              />
            </div>
            <div>
              <label htmlFor="sc-budget" className="field-label">
                {locale === 'fr' ? 'Budget alimentaire quotidien B ($ PPA)' : 'Hypothetical daily food budget B (PPP $)'}
              </label>
              <input
                id="sc-budget"
                type="number"
                className="text-input"
                min={0}
                max={20}
                step={0.1}
                value={foodBudget}
                onChange={(e) => setFoodBudget(Number(e.target.value))}
              />
            </div>
          </div>
        </section>

        {/* Outputs */}
        <section className="card-surface scenario-output-card">
          <span className="sim-tag">{locale === 'fr' ? 'SORTIE SIMULÉE' : 'SIMULATED OUTPUT'}</span>
          <h2 className="section-heading">
            {locale === 'fr' ? '1. Pression sur le budget alimentaire' : '1. Household Food Budget Pressure'}
          </h2>
          <code className="formula-block">s&apos; = s × (1 + p) / (1 + i)</code>

          {budgetRes.valid && budgetRes.simulatedSharePct !== null ? (
            <>
              <div className="scenario-kpis">
                <div className="sc-kpi">
                  <span>{locale === 'fr' ? 'Part initiale' : 'Baseline share'}</span>
                  <strong className="tabular-nums">{formatNumber(budgetRes.baselineSharePct, locale, 1)}%</strong>
                </div>
                <div className="sc-kpi highlight">
                  <span>{locale === 'fr' ? 'Part simulée (panier fixe)' : 'Simulated share (fixed basket)'}</span>
                  <strong className="tabular-nums">{formatNumber(budgetRes.simulatedSharePct, locale, 1)}%</strong>
                </div>
                <div className="sc-kpi">
                  <span>{locale === 'fr' ? 'Variation (points de %)' : 'Change (pp)'}</span>
                  <strong className="tabular-nums">
                    {budgetRes.ppChange !== null && budgetRes.ppChange >= 0 ? '+' : ''}
                    {budgetRes.ppChange !== null ? formatNumber(budgetRes.ppChange, locale, 1) : '—'} pp
                  </strong>
                </div>
              </div>

              {budgetRes.exceedsTotalIncome && (
                <div className="exceeds-warning" role="alert">
                  {locale === 'fr'
                    ? `La part simulée (${formatNumber(budgetRes.simulatedSharePct, locale, 1)} %) dépasse 100 % du revenu total disponible : le panier alimentaire fixe supposé excède l’ensemble du revenu du ménage (non plafonné silencieusement).`
                    : `Simulated share (${formatNumber(budgetRes.simulatedSharePct, locale, 1)}%) exceeds 100% of total available income: the assumed fixed food basket costs more than total household income (not silently capped).`}
                </div>
              )}
            </>
          ) : (
            <div className="exceeds-warning">{budgetRes.error}</div>
          )}

          <hr className="divider" />

          <h2 className="section-heading">
            {locale === 'fr' ? '2. Écart quotidien d’accessibilité (panier sain)' : '2. Daily Healthy-Diet Affordability Gap'}
          </h2>
          <code className="formula-block">C&apos; = C(1+p), B&apos; = B(1+i), Gap = max(0, C&apos; − B&apos;)</code>

          {gapRes.valid && gapRes.simulatedGap !== null ? (
            <div className="scenario-kpis">
              <div className="sc-kpi">
                <span>{locale === 'fr' ? 'Coût simulé C’' : 'Simulated cost C’'}</span>
                <strong className="tabular-nums">${formatNumber(gapRes.simulatedCost!, locale, 2)}</strong>
              </div>
              <div className="sc-kpi">
                <span>{locale === 'fr' ? 'Budget simulé B’' : 'Simulated budget B’'}</span>
                <strong className="tabular-nums">${formatNumber(gapRes.simulatedBudget!, locale, 2)}</strong>
              </div>
              <div className="sc-kpi highlight">
                <span>{locale === 'fr' ? 'Écart simulé / pers. / jour' : 'Simulated gap / person / day'}</span>
                <strong className="tabular-nums">${formatNumber(gapRes.simulatedGap, locale, 2)}</strong>
              </div>
            </div>
          ) : (
            <div className="exceeds-warning">{gapRes.error}</div>
          )}

          <p className="callout-note" style={{ marginTop: 14 }}>
            {locale === 'fr'
              ? 'Limites méthodologiques : un budget hypothétique unique ne permet jamais d’estimer la prévalence nationale d’inaccessibilité ni le nombre de personnes souffrant de la faim, qui requièrent une distribution complète des revenus/dépenses et un modèle validé.'
              : 'Methodological boundary: a single hypothetical household budget cannot estimate national unaffordability prevalence or numbers of hungry people, which require full income distributions and validated models.'}
          </p>
        </section>
      </div>
    </div>
  );
}
