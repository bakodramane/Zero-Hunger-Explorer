# Changelog

All notable changes to Zero Hunger Explorer are documented in this file.

## [0.1.0-rc1] — 2026-11-28 (MVP Release Candidate on `feat/zero-hunger-explorer-mvp`)

### Added
- **Data Acquisition & Harmonisation Pipeline:**
  - FAOSTAT adapter (`bulk`, `api`, `auto` modes) ingesting Suite of Food Security Indicators (`FS`, `2026-11-23`), Cost and Affordability of a Healthy Diet (`CAHD`, `7S2026`), and Consumer Price Indices (`CP`, `2026-10-20`).
  - Official UNICEF SDMX adapter ingesting UNICEF/WHO/World Bank Joint Child Malnutrition Estimates (`NT_ANT_HAZ_NE2_MOD`, `NT_ANT_WHZ_PO2_MOD`, `NT_ANT_WHZ_NE2`, `NT_ANT_WHZ_NE3`).
  - Auth-gated IPC/CH adapter respecting HTTP 401 access controls without fabricating acute classifications.
  - UN M49 / ISO3 / FAOSTAT / Natural Earth 110m geographic crosswalk cleanly isolating world, regional, and composite aggregates from countries.
  - 13 automated statistical validation gates (`13/13 PASS`, 53,013 canonical observations, 23/23 raw source reconciliations).
- **Interactive Global Atlas Frontend:**
  - Map-first React + TypeScript + MapLibre GL JS + Apache ECharts SPA with Low-Bandwidth SVG fallback.
  - Analytical choropleth, area-proportional Human Scale symbols, Split-Screen comparison, interactive legend bin filtering, Historical Time Machine, and Accessible Table view.
  - Country Statistical Profiles with PoU history, FIES sex disaggregation, 6-food-group healthy diet cost breakdown, JME child nutrition, and Food CPI context.
  - Comparative Explorer (2–5 countries + cross-indicator scatter plot), SDG 2 Progress Tracker, 4 release-verified Guided Stories, Educational Scenario Lab, Auth-Gated IPC Observatory, and Statistical Almanac.
  - Full English and French (`EN`/`FR`) interface, deep-linked URL state, print-friendly profiles, and formula-injection-safe CSV exports.
- **National Food Security Observatory Toolkit & Institutional Docs:**
  - CSV/JSON templates, isolated synthetic training example, and local validation CLI (`pipelines/country_observatory/validate_national.py`).
  - GitHub Actions CI, candidate data-refresh, and manual GitHub Pages deployment workflows.
  - Complete documentation including `docs/COUNTRY_ADAPTATION.md`, `docs/FAO_CONCEPT_NOTE.md`, `docs/ETHICS_AND_GOVERNANCE.md`, and `docs/DATA_VALIDATION_REPORT.md`.
