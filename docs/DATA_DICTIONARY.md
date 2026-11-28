# Canonical Data Dictionary

## 1. Canonical Long-Form Observation Schema (`data/processed/canonical_observations.parquet`)

| Column | Type | Nullable | Description |
|---|---|---|---|
| `observation_id` | string | No | Deterministic unique key: `<indicator_id>|<m49>|<period_id>|<sex>` |
| `indicator_id` | string | No | Internal stable ID from `config/indicators/indicators.json` |
| `source_id` | string | No | Source ID from `config/sources/sources.json` |
| `release_id` | string | No | Publisher release date or code (e.g., `2026-11-23`, `7S2026`) |
| `source_indicator_code` | string | No | Custodian official code (e.g., `210041`, `NT_ANT_HAZ_NE2_MOD`) |
| `source_item_code` | string | No | Source item/indicator code |
| `source_element_code` | string | No | Source element/unit code (`6121`, `6132`, `6226`, `PCNT`) |
| `geo_id` | string | No | Canonical 3-digit zero-padded UN M49 code (`001`, `854`, `800`, …) |
| `source_geo_code` | string | No | Raw FAOSTAT Area Code or UNICEF `REF_AREA` |
| `m49` | string | No | UN M49 3-digit code |
| `iso3` | string | Yes | ISO-3166-1 alpha-3 code for countries; null for regional/global aggregates |
| `boundary_version` | string | No | Cartography version (`natural_earth_110m_v2`) |
| `geo_level` | string | No | `country`, `region`, or `world` (`composite_area` excluded from country maps) |
| `period_id` | string | No | Exact period label (`2023-2025`, `2025`, `2021-10`, etc.) |
| `period_start` / `period_end` | string | No | ISO start and end dates |
| `period_type` | string | No | `3-year average`, `annual`, `annual_modelled`, `survey_year` |
| `sex`, `age_group`, `residence`, `population_group` | string | No | Demographic dimensions (`total`, `0-59m`, `15-49y`, etc.) |
| `unit_id` | string | No | `pct`, `pct_u5`, `pct_wra`, `pct_ader`, `millions`, `millions_u5`, `ppp_int_usd_day` |
| `value_numeric` | float64 | Yes | Exact numeric observation; strictly `null` for censored (`<2.5`) or missing/suppressed rows |
| `value_raw` | string | No | Original publisher string (`<2.5`, `<0.1`, `11.7`, or empty string) |
| `comparator` | string | Yes | `=`, `<`, `<=`, `>`, `>=` or `null` |
| `bound_lower` / `bound_upper` | float64 | Yes | Censoring bounds (separate from confidence/uncertainty intervals) |
| `status` | string | No | `observed`, `estimated`, `external`, `censored`, `suppressed`, `missing`, `not_collected`, `not_applicable`, `low_reliability` |
| `source_flag` | string | No | Official publisher flag (`A`, `E`, `X`, `Q`, `L`, `O`, `M`, `MOD`, `RA`, `RP`, `ER`, `U`) |
| `uncertainty_lower` / `uncertainty_upper` | float64 | Yes | Published 95% confidence or uncertainty interval bounds |
| `population_universe` | string | No | Exact denominator universe |
| `source_record_ref` | string | No | Traceable record reference back to raw file |
| `retrieval_timestamp` | string | No | UTC ISO-8601 acquisition timestamp |
| `note` | string | No | Survey citation, aggregate method note, or publisher footnote |

## 2. Published Indicators (`config/indicators/indicators.json`)

15 indicators are published in release `v2026.11.28`: `pou_3yr_pct`, `pou_3yr_millions`, `fies_mod_sev_3yr_pct`, `fies_mod_sev_3yr_millions`, `fies_sev_3yr_pct`, `fies_sev_3yr_millions`, `coahd_cost_ppp`, `coahd_unaffordability_pct`, `coahd_unaffordability_millions`, `jme_stunting_u5_pct`, `jme_stunting_u5_millions`, `jme_wasting_u5_pct`, `jme_overweight_u5_pct`, `women_anaemia_15_49_pct`, and `des_adequacy_3yr_pct` — supplemented by CoAHD 6-food-group daily costs, FIES male/female adult disaggregations, cereal import dependency, and national Food CPI.
