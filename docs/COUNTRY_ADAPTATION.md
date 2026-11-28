# National Food Security & Nutrition Observatory Adaptation Guide

Zero Hunger Explorer is architected from day one so that a **National Statistical Office (NSO)**, Ministry of Agriculture, Ministry of Health, or National Food Security Observatory can deploy a **country-owned, low-bandwidth subnational observatory** without rebuilding the web application from scratch.

## 1. Supported National Data Sources (Approved Aggregates Only)

- **Household Income/Expenditure & Living Standards Surveys (HIES / EHCVM / LSMS):** Official FIES modules, food expenditure shares, poverty/affordability context.
- **Demographic & Nutrition Surveys (DHS / MICS / SMART):** Subnational child stunting, wasting, overweight, and women's anaemia with survey design standard errors and confidence intervals.
- **Agricultural Censuses & Annual Agricultural Surveys:** Contextual production, yield, and crop-area indicators respecting official sampling domains (an agricultural census is **not** a hunger measure unless a validated food-security module is administered).
- **National Market Information Systems (SIM / MIS):** Domestic retail/wholesale commodity prices by market, unit, and currency.
- **Validated Small Area Estimation (SAE) Outputs:** Permitted **only** when explicitly tagged `estimate_type = sae_model_based` with documented model validation, uncertainty bounds, and institutional release sign-off.

## 2. National Data Package Contract (`templates/country_observatory/`)

### Observations CSV (`observations_template.csv`)
```csv
geo_id,indicator_id,period_start,period_end,value,unit,sex,age_group,residence,denominator,estimate_type,standard_error,ci_lower,ci_upper,cv,unweighted_n,disclosure_status,source_id,release_id,note
```

### Geographies CSV (`geographies_template.csv`)
```csv
geo_id,parent_id,level,name_en,name_fr,boundary_vintage
```
Paired with an official country-approved GeoJSON boundary file indexed by `geo_id` (Admin 1 / Admin 2).

### Indicator Dictionary (`indicator_dictionary_template.json`)
Specifies universe, estimand, weighting/estimation method, country-specific precision policy (e.g., CV thresholds), allowable disaggregations, and publication sign-off status.

## 3. Survey Precision & Statistical Disclosure Control

1. **No Raw Microdata:** Only pre-tabulated, design-weighted approved aggregates enter the publication pipeline. Never commit or upload household coordinates, beneficiary lists, or identifiable survey records.
2. **Design-Based Variance:** Compute `standard_error`, `ci_lower`, `ci_upper`, and `cv` using survey weights, strata, and primary sampling units (PSUs) in R (`survey`), Stata (`svy`), or Python before export. Never map direct estimates below supported sampling domains.
3. **Disclosure & Complementary Suppression:** Populate `disclosure_status` with `approved`, `suppressed_small_n`, `suppressed_complementary`, or `pending_review`. The local validator (`pipelines/country_observatory/validate_national.py`) **blocks** publication if any suppressed cell retains a numeric value or if any `pending_review` row remains.

## 4. End-to-End National Publication Workflow

```text
1. Tabulate approved weighted aggregates (R/Stata/CSPro) + official GeoJSON boundaries
2. Populate observations.csv, geographies.csv & indicator_dictionary.json locally
3. Run local validation CLI (never transmits private files externally):
     python pipelines/country_observatory/validate_national.py \
       --observations <path> --geographies <path>
4. Configure national language(s), themes & metadata
5. Conduct statistical quality & ethics review → record NSO publication sign-off
6. Build static site (npm run build) → deploy on country-controlled web server / intranet / low-bandwidth CDN
7. Archive immutable release folder for audit & rollback
```

## 5. Synthetic Training Example

A complete fictional example (*Republic of Agraria*) is provided in [`templates/country_observatory/synthetic_example/`](../templates/country_observatory/synthetic_example/README.md) for hands-on workshops, strictly isolated from `public/data/`.

## 6. Indicative 3-Day Capacity-Building Workshop Agenda

- **Day 1 — Statistical Foundations & Indicator Governance:** PoU vs FIES vs CoAHD vs JME vs IPC/CH; survey design precision, CV/CI reporting, and disclosure/differencing review.
- **Day 2 — Data Packaging & Local Validation:** Preparing official GeoJSON boundaries, populating the national CSV/dictionary templates, running `validate_national.py`, resolving suppression and SAE flags.
- **Day 3 — Customisation, Low-Bandwidth Hosting & Institutional Ownership:** Localising UI strings (including national languages), reviewing accessibility, publishing static releases on ministry/NSO infrastructure, and establishing annual update SOPs.
