import type { CompactObs, GeographyEntry, IndicatorConfig, Locale } from '../types/data';
import { FLAG_DESCRIPTIONS, t } from '../locales/translations';

export function formatNumber(value: number, locale: Locale, decimals = 1): string {
  return new Intl.NumberFormat(locale === 'fr' ? 'fr-FR' : 'en-GB', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatObservationValue(
  obs: CompactObs | null | undefined,
  indicator: IndicatorConfig,
  locale: Locale
): string {
  if (!obs) return t(locale, 'noData');
  if (obs.s === 'censored') {
    if (indicator.unit_id === 'pct' || indicator.unit_id === 'pct_u5' || indicator.unit_id === 'pct_wra') {
      return `${obs.r}%`;
    }
    return obs.r;
  }
  if (obs.v === null || obs.v === undefined) {
    if (obs.s === 'suppressed') return t(locale, 'suppressedPublisher');
    if (obs.s === 'not_collected') return t(locale, 'notCollected');
    if (obs.s === 'not_applicable') return t(locale, 'notApplicable');
    return t(locale, 'noData');
  }
  const formatted = formatNumber(obs.v, locale, indicator.decimals);
  if (indicator.unit_id === 'pct' || indicator.unit_id === 'pct_u5' || indicator.unit_id === 'pct_wra' || indicator.unit_id === 'pct_ader') {
    return `${formatted}%`;
  }
  if (indicator.unit_id === 'ppp_int_usd_day') {
    return `$${formatted}`;
  }
  if (indicator.unit_id === 'millions' || indicator.unit_id === 'millions_u5') {
    return `${formatted}M`;
  }
  return formatted;
}

export function formatFlag(flag: string | undefined, locale: Locale): string {
  if (!flag) return '—';
  const entry = FLAG_DESCRIPTIONS[flag];
  return entry ? entry[locale] : flag;
}

export function getGeoName(geo: GeographyEntry | undefined, locale: Locale): string {
  if (!geo) return '';
  return locale === 'fr' ? geo.name_fr || geo.name_en : geo.name_en;
}

export function getChoroplethColor(obs: CompactObs | null | undefined, indicator: IndicatorConfig): string {
  const style = indicator.map_style;
  if (!obs) return style.nodata_color;
  if (obs.s === 'censored') return style.censored_color;
  if (obs.v === null || obs.v === undefined) return style.nodata_color;

  const { breaks, colors } = style;
  for (let i = 0; i < breaks.length; i++) {
    if (obs.v < breaks[i]) return colors[i];
  }
  return colors[colors.length - 1];
}

export function getBinIndex(obs: CompactObs | null | undefined, indicator: IndicatorConfig): number | 'censored' | 'nodata' {
  if (!obs) return 'nodata';
  if (obs.s === 'censored') return 'censored';
  if (obs.v === null || obs.v === undefined) return 'nodata';
  const { breaks } = indicator.map_style;
  for (let i = 0; i < breaks.length; i++) {
    if (obs.v < breaks[i]) return i;
  }
  return breaks.length;
}

/**
 * Compute percentage-point change (later - earlier) and relative percentage change
 * (100 * (later - earlier) / earlier) strictly for valid positive baselines.
 */
export function computeStatisticalChange(earlier: number | null, later: number | null): {
  diff: number | null;
  relativePct: number | null;
} {
  if (earlier === null || later === null || Number.isNaN(earlier) || Number.isNaN(later)) {
    return { diff: null, relativePct: null };
  }
  const diff = Number((later - earlier).toFixed(3));
  const relativePct = earlier > 0 ? Number((((later - earlier) / earlier) * 100).toFixed(2)) : null;
  return { diff, relativePct };
}

/**
 * Neutralise CSV spreadsheet formula injection (=, +, -, @, tab, CR) and quote properly.
 */
export function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  let s = String(value);
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function buildCsvDocument(headers: string[], rows: unknown[][]): string {
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const row of rows) {
    lines.push(row.map(escapeCsvCell).join(','));
  }
  // UTF-8 BOM for clean Excel French accent rendering
  return '\uFEFF' + lines.join('\r\n');
}

export function triggerFileDownload(content: string, filename: string, mimeType = 'text/csv;charset=utf-8'): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
