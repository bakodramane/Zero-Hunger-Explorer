# Zero Hunger Explorer — Statistical Data Validation Report

**Validated at:** 2026-12-01T16:29:18Z  
**Overall gate status:** `PASS` (13/13 gates passed; 0 blocking failures)  
**Total canonical observations:** 53,013

## 1. Automated Statistical Integrity Gates

| Gate ID | Status | Blocking | Violations | Details |
|---|---|---|---:|---|
| `schema_completeness` | **PASS** | Yes | 0 | All canonical columns present. |
| `duplicate_canonical_keys` | **PASS** | Yes | 0 | Checked 53013 rows; 0 duplicate observation_id keys. |
| `valid_periods` | **PASS** | Yes | 0 | 0 invalid period rows found. |
| `possible_percentage_rates` | **PASS** | Yes | 0 | Verified 24295 percentage observations in [0, 100]; 0 out-of-range. |
| `non_negative_counts_and_costs` | **PASS** | Yes | 0 | Verified 12898 count/cost observations >= 0; 0 negative. |
| `censoring_integrity` | **PASS** | Yes | 0 | Verified 3931 censored observations retain null value_numeric and explicit comparator/bounds. |
| `missing_flags_never_zero` | **PASS** | Yes | 0 | Verified 7107 missing/suppressed-flagged rows (L/O/Q/M) have null value_numeric. |
| `uncertainty_interval_ordering` | **PASS** | Yes | 0 | Verified 14704 observations with 95% confidence/uncertainty intervals satisfy lower <= estimate <= upper. |
| `nested_fies_monotonicity` | **PASS** | Yes | 0 | Checked 1585 matched FIES pairs; 0 severe > moderate-or-severe anomalies. |
| `unit_and_vintage_coherence` | **PASS** | Yes | 0 | Indicators with mixed units: 0; distinct CoAHD release vintages: 1. |
| `population_universe_integrity` | **PASS** | Yes | 0 | Verified child nutrition (0-59m) and women's anaemia (15-49y) universes; 0 conflicts. |
| `no_composite_area_double_count` | **PASS** | Yes | 0 | Confirmed FAOSTAT composite area 351 (M49 159) excluded from country observations (0 rows). |
| `raw_source_reconciliation` | **PASS** | Yes | 0 | Reconciled 23 sample observations (BFA, UGA, ITA, BRA, IND, World) against raw CSVs; 0 discrepancies. |

## 2. Indicator Coverage & Data Quality Profile

| Indicator ID | Source | Periods | Range | Observed | Censored | Missing/Suppr. | Countries (Ever) | Countries (Latest) |
|---|---|---:|---|---:|---:|---:|---:|---:|
| `pou_3yr_pct` | `faostat_fs` | 24 | 2000-2002 → 2023-2025 | 3,561 | 1,437 | 882 | 169 | 166 |
| `pou_3yr_millions` | `faostat_fs` | 24 | 2000-2002 → 2023-2025 | 3,103 | 458 | 2,319 | 138 | 102 |
| `fies_mod_sev_3yr_pct` | `faostat_fs` | 10 | 2014-2016 → 2023-2025 | 1,670 | 0 | 780 | 157 | 135 |
| `fies_mod_sev_3yr_millions` | `faostat_fs` | 10 | 2014-2016 → 2023-2025 | 1,558 | 112 | 780 | 157 | 135 |
| `fies_sev_3yr_pct` | `faostat_fs` | 10 | 2014-2016 → 2023-2025 | 1,585 | 65 | 800 | 155 | 133 |
| `fies_sev_3yr_millions` | `faostat_fs` | 10 | 2014-2016 → 2023-2025 | 1,302 | 283 | 865 | 152 | 125 |
| `coahd_cost_ppp` | `faostat_cahd` | 9 | 2017 → 2025 | 1,825 | 0 | 101 | 166 | 165 |
| `coahd_unaffordability_pct` | `faostat_cahd` | 9 | 2017 → 2025 | 1,636 | 0 | 290 | 147 | 146 |
| `coahd_unaffordability_millions` | `faostat_cahd` | 9 | 2017 → 2025 | 1,636 | 0 | 290 | 147 | 146 |
| `jme_stunting_u5_pct` | `unicef_who_wb_jme` | 25 | 2000 → 2024 | 4,475 | 0 | 0 | 162 | 162 |
| `jme_stunting_u5_millions` | `faostat_fs` | 25 | 2000 → 2024 | 3,474 | 1,576 | 0 | 160 | 160 |
| `jme_wasting_u5_pct` | `unicef_who_wb_jme` | 102 | 2000 → 2024 | 1,276 | 0 | 0 | 161 | 6 |
| `jme_overweight_u5_pct` | `unicef_who_wb_jme` | 25 | 2000 → 2024 | 4,500 | 0 | 0 | 163 | 163 |
| `des_adequacy_3yr_pct` | `faostat_fs` | 24 | 2000-2002 → 2023-2025 | 4,782 | 0 | 0 | 160 | 157 |
| `women_anaemia_15_49_pct` | `faostat_fs` | 24 | 2000 → 2023 | 5,592 | 0 | 0 | 191 | 191 |

## 3. Sample Raw-to-Canonical Source Reconciliation

Representative geographies spanning sub-Saharan Africa, Europe, Latin America, South Asia, and the global aggregate were independently re-read from raw FAOSTAT and UNICEF SDMX files and matched against the canonical Parquet table:

| Geography | M49 | Indicator | Period | Raw Source Value | Flag | Canonical Value | Status | Match |
|---|---|---|---|---|---|---|---|---|
| Burkina Faso | `854` | `pou_3yr_pct` | `2023-2025` | `11.7` | `E` | `11.7` | `estimated` | PASS |
| Burkina Faso | `854` | `fies_mod_sev_3yr_pct` | `2023-2025` | `41.2` | `E` | `41.2` | `estimated` | PASS |
| Burkina Faso | `854` | `coahd_unaffordability_pct` | `2025` | `65.5` | `E` | `65.5` | `estimated` | PASS |
| Burkina Faso | `854` | `jme_stunting_u5_pct` | `2024` | `19.5408` | `MOD` | `19.5408` | `estimated` | PASS |
| Uganda | `800` | `pou_3yr_pct` | `2023-2025` | `20.9` | `E` | `20.9` | `estimated` | PASS |
| Uganda | `800` | `fies_mod_sev_3yr_pct` | `2023-2025` | `51.6` | `E` | `51.6` | `estimated` | PASS |
| Uganda | `800` | `coahd_unaffordability_pct` | `2025` | `73.6` | `E` | `73.6` | `estimated` | PASS |
| Uganda | `800` | `jme_stunting_u5_pct` | `2024` | `23.4973` | `MOD` | `23.4973` | `estimated` | PASS |
| Italy | `380` | `pou_3yr_pct` | `2023-2025` | `<2.5` | `E` | `<2.5` | `censored` | PASS |
| Italy | `380` | `fies_mod_sev_3yr_pct` | `2023-2025` | `1.7` | `A` | `1.7` | `observed` | PASS |
| Italy | `380` | `coahd_unaffordability_pct` | `2025` | `8.4` | `E` | `8.4` | `estimated` | PASS |
| Brazil | `076` | `pou_3yr_pct` | `2023-2025` | `<2.5` | `E` | `<2.5` | `censored` | PASS |
| Brazil | `076` | `fies_mod_sev_3yr_pct` | `2023-2025` | `9.6` | `A` | `9.6` | `observed` | PASS |
| Brazil | `076` | `coahd_unaffordability_pct` | `2025` | `21.1` | `E` | `21.1` | `estimated` | PASS |
| Brazil | `076` | `jme_stunting_u5_pct` | `2024` | `8.8894` | `MOD` | `8.8894` | `estimated` | PASS |
| India | `356` | `pou_3yr_pct` | `2023-2025` | `9.8` | `E` | `9.8` | `estimated` | PASS |
| India | `356` | `fies_mod_sev_3yr_pct` | `2023-2025` | `(missing/suppressed)` | `Q` | `(missing/suppressed)` | `suppressed` | PASS |
| India | `356` | `coahd_unaffordability_pct` | `2025` | `35.5` | `E` | `35.5` | `estimated` | PASS |
| India | `356` | `jme_stunting_u5_pct` | `2024` | `32.9066` | `MOD` | `32.9066` | `estimated` | PASS |
| World | `001` | `pou_3yr_pct` | `2023-2025` | `8.1` | `E` | `8.1` | `estimated` | PASS |
| World | `001` | `fies_mod_sev_3yr_pct` | `2023-2025` | `26.8` | `E` | `26.8` | `estimated` | PASS |
| World | `001` | `coahd_unaffordability_pct` | `2025` | `32.7` | `E` | `32.7` | `estimated` | PASS |
| World | `001` | `jme_stunting_u5_pct` | `2024` | `23.225` | `MOD` | `23.225` | `estimated` | PASS |

## 4. Documented Caveats & Unresolved External Limitations

- **Censored values (`<2.5`, `<0.1`, `<0.5`):** Retained verbatim with `value_numeric = null`, explicit comparator/bound, distinct map legend class, and exclusion from exact numerical rankings.
- **Suppressed FIES records (Flag `Q`):** e.g. India and China FIES estimates are suppressed by FAOSTAT (`Flag Q`) and displayed explicitly as suppressed/unavailable, never coerced to zero.
- **JME Child Wasting (`jme_wasting_u5_pct`):** Survey-based indicator with sparse country-years. Never interpolated into annual national trends; cross-country latest-available comparisons explicitly disclose mixed survey years.
- **IPC/CH Acute Food Insecurity:** `api.ipcinfo.org` returns HTTP 401 without an officially issued `IPC_API_TOKEN`. No acute crisis classifications are included or fabricated in this release.
- **Natural Earth 110m Cartography:** Small island developing states (SIDS) and microstates smaller than 110m polygon resolution remain fully accessible in the searchable table, country profile selector, and exports.
