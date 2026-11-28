import { useMemo, useState } from 'react';
import { ArrowUpDown, Download } from 'lucide-react';
import type { CompactObs, GeographyEntry, IndicatorConfig, Locale } from '../types/data';
import {
  buildCsvDocument,
  formatFlag,
  formatObservationValue,
  getGeoName,
  triggerFileDownload,
} from '../utils/formatters';
import { t } from '../locales/translations';

interface AccessibleTableViewProps {
  geographies: Record<string, GeographyEntry>;
  indicator: IndicatorConfig;
  observations: Record<string, CompactObs>;
  periodLabel: string;
  releaseId: string;
  locale: Locale;
  selectedGeoId: string | null;
  onSelectGeo: (m49: string) => void;
}

export function AccessibleTableView({
  geographies,
  indicator,
  observations,
  periodLabel,
  releaseId,
  locale,
  selectedGeoId,
  onSelectGeo,
}: AccessibleTableViewProps) {
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'value'>('value');
  const [sortAsc, setSortAsc] = useState(false);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = Object.values(geographies)
      .filter((g) => g.geo_level === 'country')
      .map((g) => {
        const obs = observations[g.m49];
        return {
          geo: g,
          name: getGeoName(g, locale),
          obs,
          numeric: obs && obs.s !== 'censored' && obs.v !== null ? obs.v : null,
        };
      })
      .filter((item) => {
        if (!q) return true;
        return (
          item.name.toLowerCase().includes(q) ||
          item.geo.name_en.toLowerCase().includes(q) ||
          item.geo.name_fr.toLowerCase().includes(q) ||
          (item.geo.iso3 || '').toLowerCase().includes(q) ||
          item.geo.m49.includes(q)
        );
      });

    list.sort((a, b) => {
      if (sortBy === 'name') {
        return sortAsc ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name);
      }
      // Put missing/censored at the bottom for exact numerical ordering
      if (a.numeric === null && b.numeric === null) return a.name.localeCompare(b.name);
      if (a.numeric === null) return 1;
      if (b.numeric === null) return -1;
      return sortAsc ? a.numeric - b.numeric : b.numeric - a.numeric;
    });

    // Assign exact rank only to eligible non-censored numeric observations
    let rankCounter = 0;
    return list.map((item) => {
      let rank: number | null = null;
      if (indicator.ranking_eligible && sortBy === 'value' && !sortAsc && item.numeric !== null) {
        rankCounter += 1;
        rank = rankCounter;
      }
      return { ...item, rank };
    });
  }, [geographies, observations, query, sortBy, sortAsc, locale, indicator.ranking_eligible]);

  const handleExport = () => {
    const headers = [
      'indicator_id',
      'indicator_label',
      'm49',
      'iso3',
      'country',
      'period',
      'value_numeric',
      'value_raw',
      'status',
      'flag',
      'ci_lower',
      'ci_upper',
      'unit',
      'source_id',
      'release_id',
      'note',
    ];
    const csvRows = rows.map(({ geo, name, obs }) => [
      indicator.indicator_id,
      indicator.labels[locale],
      geo.m49,
      geo.iso3 || '',
      name,
      obs?.p || periodLabel,
      obs?.v ?? '',
      obs?.r ?? '',
      obs?.s ?? 'missing',
      obs?.f ?? '',
      obs?.lo ?? '',
      obs?.hi ?? '',
      indicator.unit_label[locale],
      indicator.source_id,
      releaseId,
      obs?.n ?? '',
    ]);
    const csv = buildCsvDocument(headers, csvRows);
    triggerFileDownload(csv, `zhe_${indicator.indicator_id}_${periodLabel.replace(/[^a-zA-Z0-9-]/g, '_')}.csv`);
  };

  return (
    <section className="table-view-panel" aria-label={t(locale, 'modeTable')}>
      <div className="table-toolbar">
        <div>
          <h2 className="panel-heading">{indicator.labels[locale]}</h2>
          <p className="panel-sub">
            {t(locale, 'periodLabel')}: <strong>{periodLabel}</strong> · {indicator.unit_label[locale]} ·{' '}
            {indicator.population_universe[locale]}
          </p>
        </div>
        <div className="table-actions">
          <input
            type="search"
            className="text-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t(locale, 'searchPlaceholder')}
            aria-label={t(locale, 'searchPlaceholder')}
          />
          <button type="button" className="btn-secondary" onClick={handleExport}>
            <Download size={15} /> {t(locale, 'exportCsv')}
          </button>
        </div>
      </div>

      <p className="callout-note">
        {t(locale, 'rankCaveat')} {indicator.has_censoring ? t(locale, 'rankExcludedCensored') + '.' : ''}
      </p>

      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              {indicator.ranking_eligible && <th>#</th>}
              <th>
                <button
                  type="button"
                  className="th-sort-btn"
                  onClick={() => {
                    if (sortBy === 'name') setSortAsc(!sortAsc);
                    else {
                      setSortBy('name');
                      setSortAsc(true);
                    }
                  }}
                >
                  {locale === 'fr' ? 'Pays / Territoire' : 'Country / Territory'} <ArrowUpDown size={13} />
                </button>
              </th>
              <th>ISO3</th>
              <th>{locale === 'fr' ? 'Période' : 'Period'}</th>
              <th>
                <button
                  type="button"
                  className="th-sort-btn"
                  onClick={() => {
                    if (sortBy === 'value') setSortAsc(!sortAsc);
                    else {
                      setSortBy('value');
                      setSortAsc(false);
                    }
                  }}
                >
                  {locale === 'fr' ? 'Valeur' : 'Value'} <ArrowUpDown size={13} />
                </button>
              </th>
              {indicator.has_uncertainty && <th>95% CI</th>}
              <th>{t(locale, 'flagLabel')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ geo, name, obs, rank }) => {
              const isSelected = geo.m49 === selectedGeoId;
              return (
                <tr
                  key={geo.m49}
                  className={isSelected ? 'selected-row' : ''}
                  onClick={() => onSelectGeo(geo.m49)}
                >
                  {indicator.ranking_eligible && (
                    <td className="tabular-nums">{rank !== null ? rank : '—'}</td>
                  )}
                  <td>
                    <button type="button" className="table-country-btn" onClick={() => onSelectGeo(geo.m49)}>
                      {name}
                    </button>
                  </td>
                  <td className="mono">{geo.iso3 || geo.m49}</td>
                  <td className="tabular-nums">{obs?.p || periodLabel}</td>
                  <td className="tabular-nums">
                    <span className={`val-badge status-${obs?.s || 'missing'}`}>
                      {formatObservationValue(obs, indicator, locale)}
                    </span>
                  </td>
                  {indicator.has_uncertainty && (
                    <td className="tabular-nums">
                      {obs?.lo !== undefined && obs?.hi !== undefined ? `${obs.lo} – ${obs.hi}` : '—'}
                    </td>
                  )}
                  <td>{formatFlag(obs?.f, locale)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
