export type Locale = 'en' | 'fr';

export type BilingualText = {
  en: string;
  fr: string;
};

export type MapMode = 'analytical' | 'human_scale' | 'compare' | 'table';

export type ActiveView =
  | 'atlas'
  | 'compare'
  | 'sdg2'
  | 'stories'
  | 'scenario'
  | 'acute_ipc'
  | 'almanac';

export interface ThemeConfig {
  theme_id: string;
  priority: string;
  status: 'active' | 'auth_required';
  order: number;
  icon: string;
  accent_color: string;
  default_indicator_id: string;
  labels: BilingualText;
  description: BilingualText;
}

export interface IndicatorMapStyle {
  palette_id: string;
  breaks: number[];
  colors: string[];
  censored_color: string;
  nodata_color: string;
}

export interface IndicatorConfig {
  indicator_id: string;
  theme_id: string;
  official_code: string;
  sdg_code: string | null;
  source_id: string;
  source_domain: string;
  source_item_code: string;
  source_element_code: string;
  paired_count_indicator_id: string | null;
  labels: BilingualText;
  short_label: BilingualText;
  short_definition: BilingualText;
  full_definition: BilingualText;
  caveat: BilingualText;
  unit_id: string;
  unit_label: BilingualText;
  population_universe: BilingualText;
  numerator_desc: string | null;
  denominator_desc: string | null;
  reference_period_type: string;
  geographic_grain: string;
  disaggregation_dimensions: string[];
  method_type: string;
  value_domain: { min: number | null; max: number | null };
  decimals: number;
  has_uncertainty: boolean;
  has_censoring: boolean;
  censoring_note?: string;
  official_thresholds: number[];
  ranking_eligible: boolean;
  allowable_transformations: string[];
  aggregation_policy: string;
  map_style: IndicatorMapStyle;
}

export interface GeographyEntry {
  geo_id: string;
  m49: string;
  iso3: string | null;
  faostat_area_code: number | null;
  name_en: string;
  name_fr: string;
  geo_level: 'country' | 'region' | 'world' | 'composite_area';
  has_geometry: boolean;
  centroid: [number, number] | null;
}

export interface CompactObs {
  v: number | null;
  r: string;
  s: string;
  f: string;
  lo?: number;
  hi?: number;
  bu?: number;
  n?: string;
  p?: string;
}

export interface AggregatePoint {
  p: string;
  v: number | null;
  r: string;
  s: string;
  f: string;
  lo?: number;
  hi?: number;
}

export interface IndicatorDataset {
  indicator_id: string;
  release_id: string;
  periods: string[];
  default_period: string;
  country_count_default: number;
  country_count_ever: number;
  by_period: Record<string, Record<string, CompactObs>>;
  latest_by_country: Record<string, CompactObs>;
  aggregates: Record<string, AggregatePoint[]>;
}

export interface HeadlineMetric {
  indicator_id: string;
  period_id: string;
  period_type: string;
  value: number;
  value_raw: string;
  unit_id: string;
  source_id: string;
  release_id: string;
  uncertainty_lower: number | null;
  uncertainty_upper: number | null;
  previous_period_id: string | null;
  previous_value: number | null;
  baseline_period_id: string;
  baseline_value: number;
}

export interface HeadlinesPayload {
  computed_at: string;
  pou_pct: HeadlineMetric | null;
  pou_millions: HeadlineMetric | null;
  fies_mod_sev_pct: HeadlineMetric | null;
  fies_mod_sev_millions: HeadlineMetric | null;
  fies_sev_pct: HeadlineMetric | null;
  coahd_pua_pct: HeadlineMetric | null;
  coahd_nua_millions: HeadlineMetric | null;
  coahd_cost_ppp: HeadlineMetric | null;
  jme_stunting_pct: HeadlineMetric | null;
  jme_stunting_millions: HeadlineMetric | null;
  jme_overweight_pct: HeadlineMetric | null;
  women_anaemia_pct: HeadlineMetric | null;
}

export interface SourceRecord {
  source_id: string;
  publisher: string;
  name: string;
  url: string;
  data_url: string;
  methodology_url: string;
  access_mechanism: string;
  licence: string;
  attribution: string;
  redistribution_class: string;
  restrictions: string;
  update_cadence: string;
  release_identifier: string;
  retrieval_timestamp: string | null;
  coverage: string;
  contact: string;
  validation_status: string;
}

export interface SourcesSnapshot {
  sources: SourceRecord[];
  ipc_status: {
    status: string;
    has_token: boolean;
    message?: string;
    official_portal?: string;
    api_docs?: string;
    methodology?: string;
  };
}

export interface ValidationCoverageRow {
  indicator_id: string;
  source_id: string;
  unit_id: string;
  total_rows: number;
  observed_rows: number;
  censored_rows: number;
  missing_or_suppressed_rows: number;
  countries_ever_covered: number;
  countries_in_latest_period: number;
  total_mapped_countries: number;
  period_min: string | null;
  period_max: string | null;
  period_count: number;
}

export interface ValidationSummary {
  validated_at: string;
  overall_status: string;
  gates_passed: number;
  gates_total: number;
  total_canonical_rows: number;
  coverage: ValidationCoverageRow[];
}

export interface StoryDataEntry {
  story_id: string;
  verified_facts: Record<string, unknown>;
}

export interface FiesDisaggEntry {
  indicator_id: string;
  geo_id: string;
  period_id: string;
  sex: 'female_adult' | 'male_adult';
  value_numeric: number | null;
  value_raw: string;
  ci_lower: number | null;
  ci_upper: number | null;
  flag: string;
}

export interface FoodCpiPoint {
  year: string;
  food_cpi_2015: number | null;
  food_inflation_pct: number | null;
  months: number;
}

export interface DataManifest {
  schema_version: string;
  data_mode: string;
  active_release: string;
  published_at: string;
  previous_releases: string[];
  disclaimer: string;
  themes: ThemeConfig[];
  indicators: IndicatorConfig[];
  indicator_assets: Record<
    string,
    {
      path: string;
      periods: string[];
      default_period: string;
      country_count_default: number;
      country_count_ever: number;
      release_id: string;
    }
  >;
  assets: {
    geographies: string;
    headlines: string;
    stories_data: string;
    sources: string;
    validation: string;
    coahd_food_groups: string;
    fies_disagg: string;
    food_cpi: string;
    context_extra: string;
    world_map: string;
  };
  ipc_status: {
    status: string;
    has_token: boolean;
    message?: string;
    official_portal?: string;
  };
}
