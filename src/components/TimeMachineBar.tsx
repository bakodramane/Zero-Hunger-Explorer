import { useEffect } from 'react';
import { Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import type { IndicatorConfig, Locale } from '../types/data';
import { t } from '../locales/translations';

interface TimeMachineBarProps {
  indicator: IndicatorConfig;
  periods: string[];
  activePeriod: string;
  useLatestMixed: boolean;
  isPlaying: boolean;
  locale: Locale;
  onChangePeriod: (period: string) => void;
  onToggleLatestMixed: (useLatest: boolean) => void;
  onTogglePlay: () => void;
}

export function TimeMachineBar({
  indicator,
  periods,
  activePeriod,
  useLatestMixed,
  isPlaying,
  locale,
  onChangePeriod,
  onToggleLatestMixed,
  onTogglePlay,
}: TimeMachineBarProps) {
  const idx = Math.max(0, periods.indexOf(activePeriod));
  const isSparseSurvey = indicator.reference_period_type === 'survey_year';

  useEffect(() => {
    if (!isPlaying || periods.length < 2 || useLatestMixed) return;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const intervalMs = prefersReduced ? 1800 : 950;
    const timer = window.setInterval(() => {
      const nextIdx = (idx + 1) % periods.length;
      onChangePeriod(periods[nextIdx]);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, idx, periods, useLatestMixed, onChangePeriod]);

  return (
    <section className="time-machine no-print" aria-label="Historical time machine">
      <div className="tm-controls">
        {!isSparseSurvey && periods.length > 1 && (
          <>
            <button
              type="button"
              className="tm-btn"
              aria-label={t(locale, 'prevPeriod')}
              disabled={idx <= 0 || useLatestMixed}
              onClick={() => onChangePeriod(periods[Math.max(0, idx - 1)])}
            >
              <SkipBack size={15} />
            </button>
            <button
              type="button"
              className="tm-btn tm-btn-primary"
              aria-label={isPlaying ? t(locale, 'pause') : t(locale, 'play')}
              disabled={useLatestMixed}
              onClick={onTogglePlay}
            >
              {isPlaying ? <Pause size={15} /> : <Play size={15} />}
            </button>
            <button
              type="button"
              className="tm-btn"
              aria-label={t(locale, 'nextPeriod')}
              disabled={idx >= periods.length - 1 || useLatestMixed}
              onClick={() => onChangePeriod(periods[Math.min(periods.length - 1, idx + 1)])}
            >
              <SkipForward size={15} />
            </button>
          </>
        )}

        <div className="tm-period-badge">
          <span className="tm-period-type">{indicator.reference_period_type}</span>
          <strong className="tm-period-value tabular-nums">
            {useLatestMixed ? t(locale, 'latestAvailable') : activePeriod}
          </strong>
        </div>
      </div>

      {!useLatestMixed && periods.length > 1 && (
        <div className="tm-slider-wrap">
          <span className="tm-endpoint tabular-nums">{periods[0]}</span>
          <input
            type="range"
            className="tm-slider"
            min={0}
            max={periods.length - 1}
            value={idx}
            aria-label={t(locale, 'periodLabel')}
            aria-valuetext={activePeriod}
            onChange={(e) => onChangePeriod(periods[Number(e.target.value)])}
          />
          <span className="tm-endpoint tabular-nums">{periods[periods.length - 1]}</span>
        </div>
      )}

      {isSparseSurvey && (
        <div className="tm-survey-toggle">
          <button
            type="button"
            className={`pill-btn ${useLatestMixed ? 'active' : ''}`}
            onClick={() => onToggleLatestMixed(true)}
          >
            {t(locale, 'latestAvailable')}
          </button>
          <button
            type="button"
            className={`pill-btn ${!useLatestMixed ? 'active' : ''}`}
            onClick={() => onToggleLatestMixed(false)}
          >
            {t(locale, 'commonPeriod')} ({activePeriod})
          </button>
        </div>
      )}

      {useLatestMixed && (
        <div className="tm-mixed-warning" role="note">
          {t(locale, 'latestMixedWarning')}
        </div>
      )}
    </section>
  );
}
