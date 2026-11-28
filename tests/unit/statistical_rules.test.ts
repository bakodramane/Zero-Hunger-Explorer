import { describe, expect, it } from 'vitest';
import {
  buildCsvDocument,
  computeStatisticalChange,
  escapeCsvCell,
  formatObservationValue,
  getBinIndex,
  getChoroplethColor,
} from '../../src/utils/formatters';
import type { IndicatorConfig } from '../../src/types/data';

const mockPou: IndicatorConfig = {
  indicator_id: 'pou_3yr_pct',
  theme_id: 'chronic_hunger',
  official_code: '210041',
  sdg_code: '2.1.1',
  source_id: 'faostat_fs',
  source_domain: 'FS',
  source_item_code: '210041',
  source_element_code: '6121',
  paired_count_indicator_id: 'pou_3yr_millions',
  labels: { en: 'PoU', fr: 'PoU' },
  short_label: { en: 'PoU', fr: 'PoU' },
  short_definition: { en: 'PoU', fr: 'PoU' },
  full_definition: { en: 'PoU', fr: 'PoU' },
  caveat: { en: 'Caveat', fr: 'Caveat' },
  unit_id: 'pct',
  unit_label: { en: '%', fr: '%' },
  population_universe: { en: 'Total', fr: 'Total' },
  numerator_desc: null,
  denominator_desc: null,
  reference_period_type: '3-year average',
  geographic_grain: 'country',
  disaggregation_dimensions: ['total'],
  method_type: 'model',
  value_domain: { min: 0, max: 100 },
  decimals: 1,
  has_uncertainty: false,
  has_censoring: true,
  official_thresholds: [2.5, 5, 15, 25, 35],
  ranking_eligible: true,
  allowable_transformations: ['pp_change'],
  aggregation_policy: 'use_published_regional_global_only',
  map_style: {
    palette_id: 'amber',
    breaks: [2.5, 5, 10, 20, 35],
    colors: ['#fef3c7', '#fcd34d', '#f59e0b', '#d97706', '#9a3412', '#5c1d0c'],
    censored_color: '#dbeafe',
    nodata_color: '#e5e7eb',
  },
};

describe('Statistical formatting and integrity rules', () => {
  it('preserves censored <2.5 values without coercing to numeric', () => {
    const obs = { v: null, r: '<2.5', s: 'censored', f: 'E', bu: 2.5 };
    expect(formatObservationValue(obs, mockPou, 'en')).toBe('<2.5%');
    expect(getChoroplethColor(obs, mockPou)).toBe('#dbeafe');
    expect(getBinIndex(obs, mockPou)).toBe('censored');
  });

  it('distinguishes exact zero from missing and suppressed', () => {
    const zero = { v: 0, r: '0', s: 'observed', f: 'A' };
    const suppressed = { v: null, r: '', s: 'suppressed', f: 'Q' };
    expect(formatObservationValue(zero, mockPou, 'en')).toBe('0.0%');
    expect(getChoroplethColor(zero, mockPou)).toBe('#fef3c7');
    expect(formatObservationValue(suppressed, mockPou, 'en')).toBe('Suppressed by publisher');
    expect(formatObservationValue(suppressed, mockPou, 'fr')).toBe('Supprimé par l’éditeur');
    expect(getChoroplethColor(suppressed, mockPou)).toBe('#e5e7eb');
  });

  it('computes pp change and guards against zero baseline in relative change', () => {
    const valid = computeStatisticalChange(10, 15);
    expect(valid.diff).toBe(5);
    expect(valid.relativePct).toBe(50);

    const zeroBase = computeStatisticalChange(0, 5);
    expect(zeroBase.diff).toBe(5);
    expect(zeroBase.relativePct).toBeNull();
  });

  it('prevents CSV spreadsheet formula injection', () => {
    expect(escapeCsvCell('=CMD()')).toBe("'=CMD()");
    expect(escapeCsvCell('+1+1')).toBe("'+1+1");
    expect(escapeCsvCell('-2.5')).toBe("'-2.5");
    expect(escapeCsvCell('@SUM(A1)')).toBe("'@SUM(A1)");
    expect(escapeCsvCell('Burkina Faso')).toBe('Burkina Faso');
    const doc = buildCsvDocument(['country', 'note'], [['Italy', '=HYPERLINK("http://evil")']]);
    expect(doc.startsWith('\uFEFF')).toBe(true);
    expect(doc).toContain(`"'=HYPERLINK(""http://evil"")"`);
  });
});
