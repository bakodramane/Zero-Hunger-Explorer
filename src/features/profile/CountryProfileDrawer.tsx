import { useEffect, useMemo, useState } from 'react';
import { Download, GitCompare, Printer, X } from 'lucide-react';
import type {
  DataManifest,
  FiesDisaggEntry,
  FoodCpiPoint,
  GeographyEntry,
  IndicatorDataset,
  Locale,
} from '../../types/data';
import {
  loadCoahdFoodGroups,
  loadContextExtra,
  loadFiesDisagg,
  loadFoodCpi,
  loadIndicatorDataset,
} from '../../services/dataService';
import {
  buildCsvDocument,
  formatFlag,
  formatNumber,
  formatObservationValue,
  getGeoName,
  triggerFileDownload,
} from '../../utils/formatters';
import { FOOD_GROUP_LABELS, t } from '../../locales/translations';
import { EChartBox } from '../../charts/EChartBox';

interface CountryProfileDrawerProps {
  manifest: DataManifest;
  geographies: Record<string, GeographyEntry>;
  geoId: string;
  locale: Locale;
  compareIds: string[];
  onToggleCompare: (m49: string) => void;
  onClose: () => void;
  onSelectIndicator: (indicatorId: string) => void;
}

const PROFILE_INDICATORS = [
  'pou_3yr_pct',
  'pou_3yr_millions',
  'fies_mod_sev_3yr_pct',
  'fies_sev_3yr_pct',
  'coahd_cost_ppp',
  'coahd_unaffordability_pct',
  'coahd_unaffordability_millions',
  'jme_stunting_u5_pct',
  'jme_wasting_u5_pct',
  'jme_overweight_u5_pct',
  'women_anaemia_15_49_pct',
  'des_adequacy_3yr_pct',
];

export function CountryProfileDrawer({
  manifest,
  geographies,
  geoId,
  locale,
  compareIds,
  onToggleCompare,
  onClose,
  onSelectIndicator,
}: CountryProfileDrawerProps) {
  const [datasets, setDatasets] = useState<Record<string, IndicatorDataset>>({});
  const [foodGroups, setFoodGroups] = useState<Record<string, Record<string, number>> | null>(null);
  const [fiesSex, setFiesSex] = useState<FiesDisaggEntry[]>([]);
  const [foodCpi, setFoodCpi] = useState<FoodCpiPoint[]>([]);
  const [cerealDep, setCerealDep] = useState<{ period: string; value: number } | null>(null);
  const [loading, setLoading] = useState(true);

  const geo = geographies[geoId];
  const indicatorMap = useMemo(
    () => Object.fromEntries(manifest.indicators.map((i) => [i.indicator_id, i])),
    [manifest.indicators]
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    Promise.all([
      Promise.all(
        PROFILE_INDICATORS.map(async (id) => {
          try {
            const ds = await loadIndicatorDataset(manifest, id);
            return [id, ds] as const;
          } catch {
            return null;
          }
        })
      ),
      loadCoahdFoodGroups(manifest).catch(() => ({})),
      loadFiesDisagg(manifest).catch(() => ({})),
      loadFoodCpi(manifest).catch(() => ({})),
      loadContextExtra(manifest).catch(() => ({ cereal_import_dep: {}, des_kcal: {} })),
    ]).then(([indEntries, fgAll, fiesAll, cpiAll, ctxAll]) => {
      if (cancelled) return;
      const dsMap: Record<string, IndicatorDataset> = {};
      for (const pair of indEntries) {
        if (pair) dsMap[pair[0]] = pair[1];
      }
      setDatasets(dsMap);
      setFoodGroups((fgAll as Record<string, Record<string, Record<string, number>>>)[geoId] || null);
      setFiesSex((fiesAll as Record<string, FiesDisaggEntry[]>)[geoId] || []);
      setFoodCpi((cpiAll as Record<string, FoodCpiPoint[]>)[geoId] || []);

      const ctxTyped = ctxAll as { cereal_import_dep?: Record<string, Record<string, number>> };
      const cMap = ctxTyped.cereal_import_dep?.[geoId];
      if (cMap) {
        const latestP = Object.keys(cMap).sort().at(-1);
        setCerealDep(latestP ? { period: latestP, value: cMap[latestP] } : null);
      } else {
        setCerealDep(null);
      }
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [manifest, geoId]);

  const pouSeriesOption = useMemo(() => {
    const ds = datasets.pou_3yr_pct;
    if (!ds) return null;
    const x: string[] = [];
    const yCountry: (number | null)[] = [];
    const yWorld: (number | null)[] = [];
    const worldMap = new Map((ds.aggregates['001'] || []).map((p) => [p.p, p.v]));

    for (const p of ds.periods) {
      const obs = ds.by_period[p]?.[geoId];
      x.push(p);
      yCountry.push(obs && obs.s !== 'censored' ? obs.v : null);
      yWorld.push(worldMap.get(p) ?? null);
    }
    if (!yCountry.some((v) => v !== null)) return null;

    return {
      tooltip: { trigger: 'axis' },
      legend: { bottom: 0, textStyle: { fontSize: 11 } },
      grid: { top: 16, right: 16, bottom: 38, left: 42 },
      xAxis: { type: 'category', data: x, axisLabel: { fontSize: 10 } },
      yAxis: { type: 'value', name: '%', nameTextStyle: { fontSize: 10 }, axisLabel: { fontSize: 10 } },
      series: [
        {
          name: getGeoName(geo, locale),
          type: 'line',
          data: yCountry,
          smooth: false,
          symbolSize: 5,
          lineStyle: { width: 2.5, color: '#b45309' },
          itemStyle: { color: '#b45309' },
        },
        {
          name: t(locale, 'worldBenchmark'),
          type: 'line',
          data: yWorld,
          smooth: false,
          symbol: 'none',
          lineStyle: { width: 1.5, type: 'dashed', color: '#64748b' },
          itemStyle: { color: '#64748b' },
        },
      ],
    };
  }, [datasets.pou_3yr_pct, geoId, geo, locale]);

  const latestFoodGroupBreakdown = useMemo(() => {
    if (!foodGroups) return null;
    const years = Object.keys(foodGroups).sort();
    const yr = years.at(-1);
    if (!yr) return null;
    const groups = foodGroups[yr];
    const total = Object.values(groups).reduce((a, b) => a + b, 0);
    return { year: yr, groups, total };
  }, [foodGroups]);

  const latestSexDisagg = useMemo(() => {
    const modSev = fiesSex.filter((e) => e.indicator_id === 'fies_mod_sev_3yr_pct');
    if (!modSev.length) return null;
    const latestP = [...new Set(modSev.map((e) => e.period_id))].sort().at(-1);
    if (!latestP) return null;
    const f = modSev.find((e) => e.period_id === latestP && e.sex === 'female_adult');
    const m = modSev.find((e) => e.period_id === latestP && e.sex === 'male_adult');
    if (!f && !m) return null;
    return { period: latestP, female: f, male: m };
  }, [fiesSex]);

  const handleExportProfile = () => {
    const headers = [
      'country',
      'm49',
      'iso3',
      'indicator_id',
      'indicator_label',
      'period',
      'value_numeric',
      'value_raw',
      'status',
      'flag',
      'ci_lower',
      'ci_upper',
      'unit',
      'population_universe',
      'source_id',
      'release_id',
      'note',
    ];
    const rows: unknown[][] = [];
    for (const id of PROFILE_INDICATORS) {
      const ds = datasets[id];
      const ind = indicatorMap[id];
      if (!ds || !ind) continue;
      const latest = ds.latest_by_country[geoId] || ds.by_period[ds.default_period]?.[geoId];
      rows.push([
        getGeoName(geo, locale),
        geo?.m49 || geoId,
        geo?.iso3 || '',
        id,
        ind.labels[locale],
        latest?.p || ds.default_period,
        latest?.v ?? '',
        latest?.r ?? '',
        latest?.s ?? 'missing',
        latest?.f ?? '',
        latest?.lo ?? '',
        latest?.hi ?? '',
        ind.unit_label[locale],
        ind.population_universe[locale],
        ind.source_id,
        ds.release_id,
        latest?.n ?? '',
      ]);
    }
    const csv = buildCsvDocument(headers, rows);
    triggerFileDownload(csv, `zhe_profile_${geo?.iso3 || geoId}_${manifest.active_release}.csv`);
  };

  if (!geo) return null;
  const inCompare = compareIds.includes(geoId);

  const renderMetricRow = (id: string) => {
    const ind = indicatorMap[id];
    const ds = datasets[id];
    if (!ind || !ds) return null;
    const latest = ds.latest_by_country[geoId] || ds.by_period[ds.default_period]?.[geoId];
    const periodShown = latest?.p || ds.default_period;

    return (
      <div key={id} className="profile-metric-card">
        <div className="pm-top">
          <button type="button" className="pm-title-btn" onClick={() => onSelectIndicator(id)}>
            {ind.short_label[locale]}
          </button>
          <span className="pm-period tabular-nums">{periodShown}</span>
        </div>
        <div className="pm-val-row">
          <strong className={`pm-value tabular-nums status-${latest?.s || 'missing'}`}>
            {formatObservationValue(latest, ind, locale)}
          </strong>
          {latest?.lo !== undefined && latest?.hi !== undefined && (
            <span className="pm-ci tabular-nums">
              (95% CI: {latest.lo}–{latest.hi})
            </span>
          )}
        </div>
        <div className="pm-meta">
          <span>{ind.population_universe[locale]}</span> · <span>{formatFlag(latest?.f, locale)}</span>
        </div>
        {latest?.n && ind.reference_period_type === 'survey_year' && (
          <div className="pm-survey-src">{latest.n}</div>
        )}
      </div>
    );
  };

  return (
    <aside className="profile-drawer" aria-label={t(locale, 'countryProfile')} data-testid="country-profile-drawer">
      <div className="profile-header">
        <div>
          <span className="profile-kicker">{t(locale, 'countryProfile')}</span>
          <h2 className="profile-name">
            {getGeoName(geo, locale)}{' '}
            <span className="profile-code">
              {geo.iso3 ? `${geo.iso3} · ` : ''}M49 {geo.m49}
            </span>
          </h2>
        </div>
        <button type="button" className="icon-btn no-print" onClick={onClose} aria-label={t(locale, 'close')}>
          <X size={18} />
        </button>
      </div>

      <div className="profile-actions no-print">
        <button
          type="button"
          className={`btn-sm ${inCompare ? 'btn-active' : 'btn-secondary'}`}
          onClick={() => onToggleCompare(geoId)}
        >
          <GitCompare size={14} /> {inCompare ? t(locale, 'inComparison') : t(locale, 'compareWith')}
        </button>
        <button type="button" className="btn-sm btn-secondary" onClick={handleExportProfile}>
          <Download size={14} /> {t(locale, 'exportCsv')}
        </button>
        <button type="button" className="btn-sm btn-secondary" onClick={() => window.print()}>
          <Printer size={14} /> {t(locale, 'printProfile')}
        </button>
      </div>

      {loading ? (
        <div className="profile-loading">{t(locale, 'loadingData')}</div>
      ) : (
        <div className="profile-body">
          {/* 1. Chronic Hunger & FIES */}
          <section className="profile-section">
            <h3 className="profile-section-title">
              {locale === 'fr' ? 'Faim chronique (ODD 2.1.1) & FIES (ODD 2.1.2)' : 'Chronic Hunger (SDG 2.1.1) & FIES (SDG 2.1.2)'}
            </h3>
            <p className="profile-caveat">
              {locale === 'fr'
                ? 'PoU et FIES mesurent des concepts distincts. L’insécurité grave est un sous-ensemble de l’insécurité modérée ou grave : ne jamais les additionner.'
                : 'PoU and FIES measure distinct constructs. Severe FIES is a subset of moderate-or-severe; never sum them.'}
            </p>
            <div className="profile-grid">
              {renderMetricRow('pou_3yr_pct')}
              {renderMetricRow('pou_3yr_millions')}
              {renderMetricRow('fies_mod_sev_3yr_pct')}
              {renderMetricRow('fies_sev_3yr_pct')}
            </div>

            {pouSeriesOption && (
              <div className="profile-chart-box">
                <div className="chart-caption">
                  {locale === 'fr'
                    ? 'Évolution historique PoU (% population totale, moyennes triennales)'
                    : 'Historical PoU trajectory (% of total population, 3-year averages)'}
                </div>
                <EChartBox
                  option={pouSeriesOption}
                  height={190}
                  ariaLabel={`PoU trend for ${getGeoName(geo, locale)}`}
                />
              </div>
            )}

            {latestSexDisagg && (
              <div className="disagg-box">
                <div className="chart-caption">
                  {t(locale, 'fiesSexDisaggTitle')} ({latestSexDisagg.period})
                </div>
                <div className="disagg-bars">
                  <div className="disagg-row">
                    <span>{locale === 'fr' ? 'Femmes adultes' : 'Female adults'}</span>
                    <strong className="tabular-nums">
                      {latestSexDisagg.female?.value_numeric !== null && latestSexDisagg.female?.value_numeric !== undefined
                        ? `${formatNumber(latestSexDisagg.female.value_numeric, locale, 1)}%`
                        : latestSexDisagg.female?.value_raw || '—'}
                    </strong>
                  </div>
                  <div className="disagg-row">
                    <span>{locale === 'fr' ? 'Hommes adultes' : 'Male adults'}</span>
                    <strong className="tabular-nums">
                      {latestSexDisagg.male?.value_numeric !== null && latestSexDisagg.male?.value_numeric !== undefined
                        ? `${formatNumber(latestSexDisagg.male.value_numeric, locale, 1)}%`
                        : latestSexDisagg.male?.value_raw || '—'}
                    </strong>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* 2. Healthy Diet Affordability */}
          <section className="profile-section">
            <h3 className="profile-section-title">
              {locale === 'fr' ? 'Coût et accessibilité d’une alimentation saine (CoAHD)' : 'Healthy Diet Cost & Affordability (CoAHD)'}
            </h3>
            <div className="profile-grid">
              {renderMetricRow('coahd_cost_ppp')}
              {renderMetricRow('coahd_unaffordability_pct')}
              {renderMetricRow('coahd_unaffordability_millions')}
            </div>

            {latestFoodGroupBreakdown && (
              <div className="food-groups-box">
                <div className="chart-caption">
                  {t(locale, 'dietFoodGroupsTitle')} ({latestFoodGroupBreakdown.year})
                </div>
                <div className="fg-stacked-bar" role="presentation">
                  {Object.entries(latestFoodGroupBreakdown.groups).map(([k, val]) => {
                    const meta = FOOD_GROUP_LABELS[k];
                    const pct = latestFoodGroupBreakdown.total > 0 ? (val / latestFoodGroupBreakdown.total) * 100 : 0;
                    return (
                      <div
                        key={k}
                        style={{ width: `${pct}%`, backgroundColor: meta?.color || '#64748b' }}
                        title={`${meta?.[locale] || k}: $${formatNumber(val, locale, 2)}`}
                      />
                    );
                  })}
                </div>
                <div className="fg-legend-grid">
                  {Object.entries(latestFoodGroupBreakdown.groups).map(([k, val]) => {
                    const meta = FOOD_GROUP_LABELS[k];
                    return (
                      <div key={k} className="fg-item">
                        <span className="fg-dot" style={{ backgroundColor: meta?.color || '#64748b' }} />
                        <span>{meta?.[locale] || k}</span>
                        <strong className="tabular-nums">${formatNumber(val, locale, 2)}</strong>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* 3. Child Nutrition & SDG 2.2 */}
          <section className="profile-section">
            <h3 className="profile-section-title">
              {locale === 'fr' ? 'Nutrition infantile (< 5 ans, JME) & Anémie (ODD 2.2)' : 'Child Nutrition (<5y, JME) & Anaemia (SDG 2.2)'}
            </h3>
            <p className="profile-caveat">
              {locale === 'fr'
                ? 'Le retard de croissance, l’émaciation et le surpoids concernent les enfants de 0 à 59 mois et ne doivent jamais être additionnés. L’émaciation provient d’enquêtes ponctuelles.'
                : 'Stunting, wasting, and overweight apply to children aged 0–59 months and must never be summed. Wasting reflects discrete national surveys.'}
            </p>
            <div className="profile-grid">
              {renderMetricRow('jme_stunting_u5_pct')}
              {renderMetricRow('jme_wasting_u5_pct')}
              {renderMetricRow('jme_overweight_u5_pct')}
              {renderMetricRow('women_anaemia_15_49_pct')}
            </div>
          </section>

          {/* 4. Food Supply & Food CPI Context */}
          <section className="profile-section">
            <h3 className="profile-section-title">
              {locale === 'fr' ? 'Disponibilité alimentaire & inflation alimentaire' : 'Food Supply & Food Price Inflation Context'}
            </h3>
            <div className="profile-grid">
              {renderMetricRow('des_adequacy_3yr_pct')}
              {cerealDep && (
                <div className="profile-metric-card">
                  <div className="pm-top">
                    <span className="pm-title-static">
                      {locale === 'fr' ? 'Dépendance importations céréalières' : 'Cereal import dependency ratio'}
                    </span>
                    <span className="pm-period tabular-nums">{cerealDep.period}</span>
                  </div>
                  <strong className="pm-value tabular-nums">{formatNumber(cerealDep.value, locale, 1)}%</strong>
                  <div className="pm-meta">FAOSTAT FS (21035)</div>
                </div>
              )}
            </div>

            {foodCpi.length > 0 && (
              <div className="cpi-box">
                <div className="chart-caption">{t(locale, 'foodCpiTitle')}</div>
                <p className="profile-caveat">{t(locale, 'foodCpiCaveat')}</p>
                <div className="cpi-strip">
                  {foodCpi.slice(-5).map((pt) => (
                    <div key={pt.year} className="cpi-chip">
                      <span className="cpi-yr">{pt.year}</span>
                      <strong className="tabular-nums">
                        {pt.food_inflation_pct !== null
                          ? `${pt.food_inflation_pct >= 0 ? '+' : ''}${formatNumber(pt.food_inflation_pct, locale, 1)}%`
                          : '—'}
                      </strong>
                      <span className="cpi-idx tabular-nums">
                        idx {pt.food_cpi_2015 !== null ? formatNumber(pt.food_cpi_2015, locale, 0) : '—'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </aside>
  );
}
