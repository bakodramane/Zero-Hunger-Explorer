import { useEffect, useState } from 'react';
import type { DataManifest, GeographyEntry, IndicatorDataset, Locale } from '../../types/data';
import { loadIndicatorDataset } from '../../services/dataService';
import { computeStatisticalChange, formatNumber, getGeoName } from '../../utils/formatters';
import { t } from '../../locales/translations';

interface SdgTrackerViewProps {
  manifest: DataManifest;
  geographies: Record<string, GeographyEntry>;
  locale: Locale;
  onOpenAtlasIndicator: (indicatorId: string) => void;
}

const SDG_ITEMS = [
  {
    sdgCode: 'SDG 2.1.1',
    indicatorId: 'pou_3yr_pct',
    targetText: {
      en: 'Target 2.1: By 2030, end hunger and ensure access by all people to safe, nutritious and sufficient food all year round.',
      fr: 'Cible 2.1 : D’ici à 2030, éliminer la faim et assurer l’accès de tous à une alimentation saine, nutritive et suffisante toute l’année.',
    },
    baselineHint: '2014-2016',
  },
  {
    sdgCode: 'SDG 2.1.2',
    indicatorId: 'fies_mod_sev_3yr_pct',
    targetText: {
      en: 'Target 2.1: End moderate or severe food insecurity by 2030 (universal access to adequate food).',
      fr: 'Cible 2.1 : Mettre fin à l’insécurité alimentaire modérée ou grave d’ici à 2030.',
    },
    baselineHint: '2014-2016',
  },
  {
    sdgCode: 'SDG 2.2.1',
    indicatorId: 'jme_stunting_u5_pct',
    targetText: {
      en: 'Target 2.2 / WHA 2030: 50% reduction in the number of stunted children under 5 compared with 2012 baseline.',
      fr: 'Cible 2.2 / AMS 2030 : Réduction de 50 % du nombre d’enfants < 5 ans en retard de croissance par rapport à 2012.',
    },
    baselineHint: '2012',
  },
  {
    sdgCode: 'SDG 2.2.2',
    indicatorId: 'jme_overweight_u5_pct',
    targetText: {
      en: 'Target 2.2 / WHA 2030: Reduce and maintain childhood overweight below 3% globally by 2030.',
      fr: 'Cible 2.2 / AMS 2030 : Ramener et maintenir le surpoids infantile mondial sous 3 % d’ici à 2030.',
    },
    baselineHint: '2012',
  },
  {
    sdgCode: 'SDG 2.2.3',
    indicatorId: 'women_anaemia_15_49_pct',
    targetText: {
      en: 'Target 2.2 / WHA 2030: 50% reduction of anaemia in women of reproductive age (15–49 years) compared with 2012 baseline.',
      fr: 'Cible 2.2 / AMS 2030 : Réduction de 50 % de l’anémie chez les femmes de 15 à 49 ans par rapport à 2012.',
    },
    baselineHint: '2012',
  },
];

const REGIONS_DISPLAY = ['001', '002', '202', '142', '034', '419', '150', '009'];

export function SdgTrackerView({ manifest, geographies, locale, onOpenAtlasIndicator }: SdgTrackerViewProps) {
  const [datasets, setDatasets] = useState<Record<string, IndicatorDataset>>({});

  useEffect(() => {
    Promise.all(
      SDG_ITEMS.map((item) => loadIndicatorDataset(manifest, item.indicatorId).then((ds) => [item.indicatorId, ds] as const))
    ).then((entries) => {
      setDatasets(Object.fromEntries(entries));
    });
  }, [manifest]);

  return (
    <div className="page-container">
      <header className="page-header">
        <div>
          <h1 className="page-title">{t(locale, 'sdgTitle')}</h1>
          <p className="page-subtitle">{t(locale, 'sdgSubtitle')}</p>
        </div>
      </header>

      <div className="sdg-grid">
        {SDG_ITEMS.map((item) => {
          const ind = manifest.indicators.find((i) => i.indicator_id === item.indicatorId);
          const ds = datasets[item.indicatorId];
          if (!ind || !ds) return null;

          const worldSeries = ds.aggregates['001'] || [];
          const basePt = worldSeries.find((p) => p.p === item.baselineHint) || worldSeries[0];
          const latestPt = worldSeries.at(-1);
          const change = computeStatisticalChange(basePt?.v ?? null, latestPt?.v ?? null);

          return (
            <article key={item.indicatorId} className="card-surface sdg-card">
              <div className="sdg-card-top">
                <span className="sdg-pill">{item.sdgCode}</span>
                <button type="button" className="btn-link-sm" onClick={() => onOpenAtlasIndicator(item.indicatorId)}>
                  {locale === 'fr' ? 'Ouvrir sur la carte →' : 'Open on map →'}
                </button>
              </div>
              <h2 className="sdg-title">{ind.labels[locale]}</h2>
              <p className="sdg-target">{item.targetText[locale]}</p>

              <div className="sdg-kpis">
                <div className="sdg-kpi">
                  <span className="sdg-kpi-label">
                    {locale === 'fr' ? 'Référence' : 'Baseline'} ({basePt?.p || '—'})
                  </span>
                  <strong className="tabular-nums">
                    {basePt?.v !== null && basePt?.v !== undefined ? `${formatNumber(basePt.v, locale, 1)}%` : '—'}
                  </strong>
                </div>
                <div className="sdg-kpi">
                  <span className="sdg-kpi-label">
                    {locale === 'fr' ? 'Dernière publiée' : 'Latest published'} ({latestPt?.p || '—'})
                  </span>
                  <strong className="tabular-nums">
                    {latestPt?.v !== null && latestPt?.v !== undefined ? `${formatNumber(latestPt.v, locale, 1)}%` : '—'}
                  </strong>
                </div>
                <div className="sdg-kpi">
                  <span className="sdg-kpi-label">{locale === 'fr' ? 'Écart (pts de %)' : 'Change (pp)'}</span>
                  <strong
                    className={`tabular-nums ${
                      change.diff !== null ? (change.diff <= 0 ? 'trend-good' : 'trend-worse') : ''
                    }`}
                  >
                    {change.diff !== null ? `${change.diff >= 0 ? '+' : ''}${formatNumber(change.diff, locale, 1)} pp` : '—'}
                  </strong>
                </div>
              </div>

              <div className="table-scroll" style={{ marginTop: 12 }}>
                <table className="data-table compact-table">
                  <thead>
                    <tr>
                      <th>{locale === 'fr' ? 'Région officielle' : 'Official Region'}</th>
                      <th>{basePt?.p || 'Baseline'}</th>
                      <th>{latestPt?.p || 'Latest'}</th>
                      <th>Δ (pp)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {REGIONS_DISPLAY.map((m49) => {
                      const regSeries = ds.aggregates[m49];
                      if (!regSeries?.length) return null;
                      const b = regSeries.find((p) => p.p === (basePt?.p || item.baselineHint)) || regSeries[0];
                      const l = regSeries.at(-1);
                      const d = computeStatisticalChange(b?.v ?? null, l?.v ?? null);
                      return (
                        <tr key={m49}>
                          <td>
                            <strong>{getGeoName(geographies[m49], locale)}</strong>
                          </td>
                          <td className="tabular-nums">{b?.v !== null && b?.v !== undefined ? `${formatNumber(b.v, locale, 1)}%` : '—'}</td>
                          <td className="tabular-nums">{l?.v !== null && l?.v !== undefined ? `${formatNumber(l.v, locale, 1)}%` : '—'}</td>
                          <td className="tabular-nums">
                            {d.diff !== null ? `${d.diff >= 0 ? '+' : ''}${formatNumber(d.diff, locale, 1)}` : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="sdg-footer-meta">
                {t(locale, 'universeLabel')}: {ind.population_universe[locale]} · {t(locale, 'releaseLabel')}: {ds.release_id}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
