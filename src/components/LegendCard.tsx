import { useMemo } from 'react';
import type { CompactObs, IndicatorConfig, Locale, MapMode } from '../types/data';
import { getBinIndex } from '../utils/formatters';
import { t } from '../locales/translations';

interface LegendCardProps {
  indicator: IndicatorConfig;
  observations: Record<string, CompactObs>;
  periodLabel: string;
  locale: Locale;
  mapMode: MapMode;
  activeBinFilter: number | 'censored' | 'nodata' | null;
  onToggleBin: (bin: number | 'censored' | 'nodata' | null) => void;
}

export function LegendCard({
  indicator,
  observations,
  periodLabel,
  locale,
  mapMode,
  activeBinFilter,
  onToggleBin,
}: LegendCardProps) {
  const { breaks, colors, censored_color, nodata_color } = indicator.map_style;

  const counts = useMemo(() => {
    const binCounts = new Array<number>(colors.length).fill(0);
    let censored = 0;
    let nodata = 0;
    for (const obs of Object.values(observations)) {
      const b = getBinIndex(obs, indicator);
      if (b === 'censored') censored++;
      else if (b === 'nodata') nodata++;
      else binCounts[b]++;
    }
    return { binCounts, censored, nodata };
  }, [observations, indicator, colors.length]);

  const binLabels = useMemo(() => {
    const labels: string[] = [];
    for (let i = 0; i < colors.length; i++) {
      if (i === 0) labels.push(`< ${breaks[0]}`);
      else if (i === colors.length - 1) labels.push(`≥ ${breaks[breaks.length - 1]}`);
      else labels.push(`${breaks[i - 1]}–${breaks[i]}`);
    }
    return labels;
  }, [breaks, colors.length]);

  return (
    <aside className="legend-card no-print" aria-label="Map legend">
      <div className="legend-header">
        <div>
          <div className="legend-title">{indicator.short_label[locale]}</div>
          <div className="legend-sub">
            {indicator.unit_label[locale]} · <strong>{periodLabel}</strong>
          </div>
        </div>
        {activeBinFilter !== null && (
          <button type="button" className="btn-link-sm" onClick={() => onToggleBin(null)}>
            {t(locale, 'clearFilter')}
          </button>
        )}
      </div>

      {mapMode === 'human_scale' ? (
        <div className="human-scale-legend">
          <div className="circle-scale-demo" aria-hidden="true">
            <span className="demo-circle c-sm" />
            <span className="demo-circle c-md" />
            <span className="demo-circle c-lg" />
          </div>
          <p className="legend-hint">{t(locale, 'humanScaleExplain')}</p>
        </div>
      ) : (
        <>
          <div className="legend-bins" role="group" aria-label={t(locale, 'clickBinHint')}>
            {colors.map((color, idx) => {
              const isActive = activeBinFilter === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  className={`legend-bin-btn ${isActive ? 'active' : ''}`}
                  aria-pressed={isActive}
                  onClick={() => onToggleBin(isActive ? null : idx)}
                  title={`${binLabels[idx]} (${counts.binCounts[idx]})`}
                >
                  <span className="legend-swatch" style={{ backgroundColor: color }} />
                  <span className="legend-bin-label tabular-nums">{binLabels[idx]}</span>
                  <span className="legend-bin-count tabular-nums">{counts.binCounts[idx]}</span>
                </button>
              );
            })}
          </div>
          <div className="legend-special-row">
            {indicator.has_censoring && (
              <button
                type="button"
                className={`legend-special-btn ${activeBinFilter === 'censored' ? 'active' : ''}`}
                aria-pressed={activeBinFilter === 'censored'}
                onClick={() => onToggleBin(activeBinFilter === 'censored' ? null : 'censored')}
              >
                <span className="legend-swatch-sm" style={{ backgroundColor: censored_color }} />
                <span>
                  {t(locale, 'censoredBelow')} ({counts.censored})
                </span>
              </button>
            )}
            <button
              type="button"
              className={`legend-special-btn ${activeBinFilter === 'nodata' ? 'active' : ''}`}
              aria-pressed={activeBinFilter === 'nodata'}
              onClick={() => onToggleBin(activeBinFilter === 'nodata' ? null : 'nodata')}
            >
              <span className="legend-swatch-sm" style={{ backgroundColor: nodata_color }} />
              <span>{t(locale, 'noData')}</span>
            </button>
          </div>
          <div className="legend-hint">{t(locale, 'clickBinHint')}</div>
        </>
      )}
    </aside>
  );
}
