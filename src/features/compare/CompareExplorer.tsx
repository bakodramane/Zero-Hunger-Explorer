import { useEffect, useMemo, useState } from 'react';
import { Download, Plus, X } from 'lucide-react';
import type { DataManifest, GeographyEntry, IndicatorDataset, Locale } from '../../types/data';
import { loadIndicatorDataset } from '../../services/dataService';
import {
  buildCsvDocument,
  computeStatisticalChange,
  formatNumber,
  formatObservationValue,
  getGeoName,
  triggerFileDownload,
} from '../../utils/formatters';
import { t } from '../../locales/translations';
import { EChartBox } from '../../charts/EChartBox';

interface CompareExplorerProps {
  manifest: DataManifest;
  geographies: Record<string, GeographyEntry>;
  compareIds: string[];
  locale: Locale;
  onUpdateCompareIds: (ids: string[]) => void;
}

const COMPARE_COLORS = ['#b45309', '#0f766e', '#1d4ed8', '#6d28d9', '#be123c'];

export function CompareExplorer({
  manifest,
  geographies,
  compareIds,
  locale,
  onUpdateCompareIds,
}: CompareExplorerProps) {
  const [activeIndId, setActiveIndId] = useState('pou_3yr_pct');
  const [scatterXId, setScatterXId] = useState('coahd_unaffordability_pct');
  const [scatterYId, setScatterYId] = useState('fies_mod_sev_3yr_pct');
  const [datasets, setDatasets] = useState<Record<string, IndicatorDataset>>({});
  const [addGeo, setAddGeo] = useState('');

  const eligibleIndicators = useMemo(
    () => manifest.indicators.filter((i) => i.reference_period_type !== 'survey_year'),
    [manifest.indicators]
  );

  useEffect(() => {
    const needed = [...new Set([activeIndId, scatterXId, scatterYId])];
    Promise.all(needed.map((id) => loadIndicatorDataset(manifest, id).then((ds) => [id, ds] as const))).then(
      (entries) => {
        setDatasets((prev) => {
          const next = { ...prev };
          for (const [id, ds] of entries) next[id] = ds;
          return next;
        });
      }
    );
  }, [manifest, activeIndId, scatterXId, scatterYId]);

  const activeInd = manifest.indicators.find((i) => i.indicator_id === activeIndId)!;
  const activeDs = datasets[activeIndId];

  const sortedCountries = useMemo(
    () =>
      Object.values(geographies)
        .filter((g) => g.geo_level === 'country')
        .sort((a, b) => getGeoName(a, locale).localeCompare(getGeoName(b, locale))),
    [geographies, locale]
  );

  // Multi-country trend line option
  const trendOption = useMemo(() => {
    if (!activeDs) return null;
    const periods = activeDs.periods;
    const series = compareIds.map((m49, idx) => {
      const geo = geographies[m49];
      return {
        name: getGeoName(geo, locale),
        type: 'line',
        connectNulls: false,
        symbolSize: 6,
        lineStyle: { width: 2.5, color: COMPARE_COLORS[idx % COMPARE_COLORS.length] },
        itemStyle: { color: COMPARE_COLORS[idx % COMPARE_COLORS.length] },
        data: periods.map((p) => {
          const obs = activeDs.by_period[p]?.[m49];
          return obs && obs.s !== 'censored' ? obs.v : null;
        }),
      };
    });

    return {
      tooltip: { trigger: 'axis' },
      legend: { bottom: 0 },
      grid: { top: 20, right: 24, bottom: 44, left: 48 },
      xAxis: { type: 'category', data: periods, axisLabel: { fontSize: 11 } },
      yAxis: {
        type: 'value',
        name: activeInd.unit_label[locale],
        nameTextStyle: { fontSize: 11 },
      },
      series,
    };
  }, [activeDs, compareIds, geographies, locale, activeInd]);

  // Cross-indicator scatter plot (matched on latest common countries, with sample size & missingness disclosure)
  const scatterAnalysis = useMemo(() => {
    const dsX = datasets[scatterXId];
    const dsY = datasets[scatterYId];
    const indX = manifest.indicators.find((i) => i.indicator_id === scatterXId);
    const indY = manifest.indicators.find((i) => i.indicator_id === scatterYId);
    if (!dsX || !dsY || !indX || !indY) return null;

    const pX = dsX.default_period;
    const pY = dsY.default_period;
    const points: { name: string; m49: string; x: number; y: number; highlighted: boolean }[] = [];
    let totalCountries = 0;

    for (const g of Object.values(geographies)) {
      if (g.geo_level !== 'country') continue;
      totalCountries++;
      const ox = dsX.by_period[pX]?.[g.m49];
      const oy = dsY.by_period[pY]?.[g.m49];
      if (ox && oy && ox.s !== 'censored' && oy.s !== 'censored' && ox.v !== null && oy.v !== null) {
        points.push({
          name: getGeoName(g, locale),
          m49: g.m49,
          x: ox.v,
          y: oy.v,
          highlighted: compareIds.includes(g.m49),
        });
      }
    }

    // Pearson r computed only when n >= 15
    let r: number | null = null;
    if (points.length >= 15) {
      const mx = points.reduce((s, p) => s + p.x, 0) / points.length;
      const my = points.reduce((s, p) => s + p.y, 0) / points.length;
      let num = 0;
      let dx = 0;
      let dy = 0;
      for (const pt of points) {
        num += (pt.x - mx) * (pt.y - my);
        dx += (pt.x - mx) ** 2;
        dy += (pt.y - my) ** 2;
      }
      if (dx > 0 && dy > 0) r = Number((num / Math.sqrt(dx * dy)).toFixed(2));
    }

    const option = {
      tooltip: {
        trigger: 'item',
        formatter: (params: { data: { name: string; value: [number, number] } }) =>
          `<strong>${params.data.name}</strong><br/>${indX.short_label[locale]} (${pX}): ${params.data.value[0]}<br/>${indY.short_label[locale]} (${pY}): ${params.data.value[1]}`,
      },
      grid: { top: 20, right: 24, bottom: 48, left: 56 },
      xAxis: { type: 'value', name: `${indX.short_label[locale]} (${pX})`, nameLocation: 'middle', nameGap: 30 },
      yAxis: { type: 'value', name: `${indY.short_label[locale]} (${pY})` },
      series: [
        {
          type: 'scatter',
          symbolSize: (_val: unknown, params: { data?: { highlighted?: boolean } }) =>
            params.data?.highlighted ? 13 : 7,
          data: points.map((pt) => ({
            name: pt.name,
            value: [pt.x, pt.y],
            highlighted: pt.highlighted,
            itemStyle: {
              color: pt.highlighted ? '#b45309' : 'rgba(15, 118, 110, 0.58)',
              borderColor: pt.highlighted ? '#14202e' : '#ffffff',
              borderWidth: pt.highlighted ? 2 : 0.8,
            },
          })),
        },
      ],
    };

    return {
      option,
      matchedN: points.length,
      missingN: totalCountries - points.length,
      pX,
      pY,
      r,
    };
  }, [datasets, scatterXId, scatterYId, manifest.indicators, geographies, locale, compareIds]);

  const handleExportCompare = () => {
    if (!activeDs) return;
    const headers = ['indicator_id', 'period', 'm49', 'country', 'value_numeric', 'value_raw', 'status', 'flag', 'unit'];
    const rows: unknown[][] = [];
    for (const m49 of compareIds) {
      const geo = geographies[m49];
      for (const p of activeDs.periods) {
        const obs = activeDs.by_period[p]?.[m49];
        if (!obs) continue;
        rows.push([
          activeInd.indicator_id,
          p,
          m49,
          getGeoName(geo, locale),
          obs.v ?? '',
          obs.r,
          obs.s,
          obs.f,
          activeInd.unit_label[locale],
        ]);
      }
    }
    triggerFileDownload(
      buildCsvDocument(headers, rows),
      `zhe_comparison_${activeInd.indicator_id}_${compareIds.join('-')}.csv`
    );
  };

  return (
    <div className="page-container">
      <header className="page-header">
        <div>
          <h1 className="page-title">{t(locale, 'compareTitle')}</h1>
          <p className="page-subtitle">{t(locale, 'compareSubtitle')}</p>
        </div>
        <button type="button" className="btn-secondary" onClick={handleExportCompare}>
          <Download size={15} /> {t(locale, 'exportCsv')}
        </button>
      </header>

      {/* Country chip selector */}
      <section className="card-surface">
        <div className="compare-controls-row">
          <div className="chip-list">
            {compareIds.map((m49, idx) => (
              <span
                key={m49}
                className="country-chip"
                style={{ borderColor: COMPARE_COLORS[idx % COMPARE_COLORS.length] }}
              >
                <span className="chip-dot" style={{ backgroundColor: COMPARE_COLORS[idx % COMPARE_COLORS.length] }} />
                {getGeoName(geographies[m49], locale)}
                {compareIds.length > 2 && (
                  <button
                    type="button"
                    className="chip-remove"
                    aria-label={`Remove ${getGeoName(geographies[m49], locale)}`}
                    onClick={() => onUpdateCompareIds(compareIds.filter((id) => id !== m49))}
                  >
                    <X size={13} />
                  </button>
                )}
              </span>
            ))}
          </div>

          {compareIds.length < 5 && (
            <div className="add-country-row">
              <select
                className="select-input"
                aria-label={locale === 'fr' ? 'Ajouter un pays' : 'Add a country'}
                value={addGeo}
                onChange={(e) => setAddGeo(e.target.value)}
              >
                <option value="">{locale === 'fr' ? 'Ajouter un pays (max 5)…' : 'Add a country (max 5)…'}</option>
                {sortedCountries
                  .filter((c) => !compareIds.includes(c.m49))
                  .map((c) => (
                    <option key={c.m49} value={c.m49}>
                      {getGeoName(c, locale)}
                    </option>
                  ))}
              </select>
              <button
                type="button"
                className="btn-primary"
                disabled={!addGeo}
                onClick={() => {
                  if (addGeo && !compareIds.includes(addGeo)) {
                    onUpdateCompareIds([...compareIds, addGeo]);
                    setAddGeo('');
                  }
                }}
              >
                <Plus size={15} /> {locale === 'fr' ? 'Ajouter' : 'Add'}
              </button>
            </div>
          )}
        </div>

        <div className="indicator-select-row">
          <label htmlFor="compare-indicator" className="field-label">
            {locale === 'fr' ? 'Indicateur comparé (période commune)' : 'Compared indicator (shared period)'}
          </label>
          <select
            id="compare-indicator"
            className="select-input"
            value={activeIndId}
            onChange={(e) => setActiveIndId(e.target.value)}
          >
            {eligibleIndicators.map((ind) => (
              <option key={ind.indicator_id} value={ind.indicator_id}>
                {ind.labels[locale]} ({ind.unit_label[locale]})
              </option>
            ))}
          </select>
        </div>

        {trendOption && (
          <div className="chart-panel">
            <EChartBox option={trendOption} height={310} ariaLabel={`Trend comparison for ${activeInd.labels[locale]}`} />
          </div>
        )}

        {/* Comparison summary table */}
        {activeDs && (
          <div className="table-scroll" style={{ marginTop: 16 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>{locale === 'fr' ? 'Pays' : 'Country'}</th>
                  <th>
                    {locale === 'fr' ? 'Début' : 'Earliest'} ({activeDs.periods[0]})
                  </th>
                  <th>
                    {locale === 'fr' ? 'Dernière période' : 'Latest'} ({activeDs.default_period})
                  </th>
                  <th>{locale === 'fr' ? 'Variation (pts / unités)' : 'Absolute / pp change'}</th>
                  <th>{locale === 'fr' ? 'Variation relative (%)' : 'Relative change (%)'}</th>
                </tr>
              </thead>
              <tbody>
                {compareIds.map((m49) => {
                  const firstObs = activeDs.by_period[activeDs.periods[0]]?.[m49];
                  const lastObs = activeDs.by_period[activeDs.default_period]?.[m49];
                  const change = computeStatisticalChange(
                    firstObs && firstObs.s !== 'censored' ? firstObs.v : null,
                    lastObs && lastObs.s !== 'censored' ? lastObs.v : null
                  );
                  return (
                    <tr key={m49}>
                      <td>
                        <strong>{getGeoName(geographies[m49], locale)}</strong>
                      </td>
                      <td className="tabular-nums">{formatObservationValue(firstObs, activeInd, locale)}</td>
                      <td className="tabular-nums">{formatObservationValue(lastObs, activeInd, locale)}</td>
                      <td className="tabular-nums">
                        {change.diff !== null
                          ? `${change.diff >= 0 ? '+' : ''}${formatNumber(change.diff, locale, activeInd.decimals)}`
                          : '—'}
                      </td>
                      <td className="tabular-nums">
                        {change.relativePct !== null
                          ? `${change.relativePct >= 0 ? '+' : ''}${formatNumber(change.relativePct, locale, 1)}%`
                          : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Cross-indicator scatter explorer */}
      <section className="card-surface" style={{ marginTop: 20 }}>
        <h2 className="section-heading">
          {locale === 'fr' ? 'Exploration croisée entre indicateurs' : 'Cross-Indicator Scatter Exploration'}
        </h2>
        <p className="callout-note">
          {locale === 'fr'
            ? 'Note méthodologique : une corrélation descriptive entre pays ne constitue jamais une preuve de causalité. Les observations censurées ou manquantes sont exclues de l’échantillon apparié.'
            : 'Methodological caveat: descriptive cross-country association is not proof of causation. Censored or missing observations are excluded from the matched sample.'}
        </p>

        <div className="scatter-controls">
          <div>
            <label htmlFor="scatter-x" className="field-label">X Axis</label>
            <select id="scatter-x" className="select-input" value={scatterXId} onChange={(e) => setScatterXId(e.target.value)}>
              {eligibleIndicators.map((ind) => (
                <option key={ind.indicator_id} value={ind.indicator_id}>{ind.short_label[locale]}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="scatter-y" className="field-label">Y Axis</label>
            <select id="scatter-y" className="select-input" value={scatterYId} onChange={(e) => setScatterYId(e.target.value)}>
              {eligibleIndicators.map((ind) => (
                <option key={ind.indicator_id} value={ind.indicator_id}>{ind.short_label[locale]}</option>
              ))}
            </select>
          </div>
        </div>

        {scatterAnalysis && (
          <>
            <div className="scatter-stats-bar">
              <span>
                {locale === 'fr' ? 'Pays appariés' : 'Matched countries'}: <strong>n = {scatterAnalysis.matchedN}</strong>
              </span>
              <span>
                {locale === 'fr' ? 'Exclus (manquants/censurés)' : 'Excluded (missing/censored)'}:{' '}
                <strong>{scatterAnalysis.missingN}</strong>
              </span>
              {scatterAnalysis.r !== null && (
                <span>
                  Pearson r ({locale === 'fr' ? 'descriptif, non pondéré' : 'descriptive, unweighted'}):{' '}
                  <strong>{scatterAnalysis.r}</strong>
                </span>
              )}
            </div>
            <EChartBox option={scatterAnalysis.option} height={320} ariaLabel="Cross-indicator scatter plot" />
          </>
        )}
      </section>
    </div>
  );
}
