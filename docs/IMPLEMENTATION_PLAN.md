# Zero Hunger Explorer — Implementation Plan

**Product:** Zero Hunger Explorer (independent open-source proof of concept; not an official FAO product)  
**Branch:** `feat/zero-hunger-explorer-mvp`  
**Licence:** Apache-2.0 (preserved from repository root `LICENSE`)

## 1. Strategic Objective

Deliver a statistically rigorous, map-first, bilingual (English/French), static-deployable global food security and nutrition atlas powered by verified authoritative public data (FAOSTAT bulk downloads and UNICEF/WHO/World Bank JME via UNICEF SDMX), structured from day one as a reusable foundation for FAO-assisted national food security and nutrition observatories.

## 2. Phase-by-Phase Execution Plan

| Phase | Scope | Exit Evidence |
|---|---|---|
| **Phase 0** | Repo assessment, source discovery, reference UX study, branch setup, source/indicator/theme registries, core architecture docs | `config/`, `docs/{IMPLEMENTATION_PLAN,PROJECT_STATUS,DECISIONS,ARCHITECTURE}.md`, `AGENTS.md`, initial commit + remote push |
| **Phase 1** | Real-data acquisition (`bulk`/`api`/`auto` FAOSTAT adapter, UNICEF SDMX JME adapter, auth-gated IPC adapter), harmonised long-form canonical Parquet tables, M49/ISO3/Natural Earth geographic crosswalk, automated statistical validation gates, compact versioned JSON browser assets | Verified snapshot in `public/data/`, `docs/DATA_VALIDATION_REPORT.md`, `pytest` suite passing with sample source reconciliation (BFA, UGA, ITA, BRA, IND) |
| **Phase 2** | Map-first React + TypeScript + Vite + MapLibre GL JS + ECharts atlas with Analytical choropleth & Human-Scale proportional symbol modes, PoU & FIES themes, time machine, legend with censored/no-data distinction, country search, metadata drawer | Working real-data vertical slice, unit tests, browser render verification |
| **Phase 3** | CoAHD (diet cost + food-group breakdown + unaffordability), Child Nutrition (JME stunting, wasting survey, overweight, women's anaemia), Food Supply context, Country Profiles (printable + deep-linked), Comparative Explorer (2–5 countries + scatter plot with caveats), CSV/JSON export with formula-injection protection, EN/FR i18n | All 4 P0 themes + P1 context operational, responsive desktop + mobile, bilingual |
| **Phase 4** | Curated real-data Guided Stories (4 verified stories), SDG 2 Progress Tracker, Educational Household Food Budget & Affordability Scenario Lab (clearly hypothetical + tested), Acute Food Insecurity Observatory (honest auth-gated IPC/CH module), accessibility & low-bandwidth mode | Stories tied to release manifest, scenario unit tests, WCAG 2.2 AA automated + keyboard checks |
| **Phase 5** | Reusable National Food Security Observatory toolkit (`templates/country_observatory/`, validation CLI, synthetic training dataset separated from real data), GitHub Actions CI + scheduled refresh + Pages workflow, complete documentation (`FAO_CONCEPT_NOTE.md`, `COUNTRY_ADAPTATION.md`, `ETHICS_AND_GOVERNANCE.md`, `METHODOLOGY.md`, etc.) | Validated national template pipeline, CI workflows, full doc suite |
| **Phase 6** | Full verification (Python pytest, Vitest, TypeScript, ESLint, Playwright E2E desktop + mobile + axe accessibility + screenshots, secret scan, production build), final status update, remote push verification, Pull Request against `main` | Passing test reports, verified screenshots, remote branch SHA, PR URL (unmerged awaiting owner approval) |

## 3. Environment & Source Verification Summary (Phase 0)

- **Runtime:** Node v24.16.0, npm 12.0.2, Python 3.14.3, `gh` v2.106.0 (authenticated as `bakodramane`).
- **Credentials in environment:** `FAOSTAT_API_TOKEN`, `FAOSTAT_API_KEY`, `IPC_API_TOKEN` are **NOT SET** (presence checked without printing values).
- **Verified live public endpoints:**
  - FAOSTAT bulk catalog (`https://bulks-faostat.fao.org/production/datasets_E.json`): 69 datasets, including `FS` (updated 2026-11-23), `CAHD` (updated 2026-07-21, release `7S2026`), `CP` (updated 2026-10-20), `SDGB` (updated 2026-09-29).
  - UNICEF SDMX Data Warehouse (`https://sdmx.data.unicef.org/ws/public/sdmxapi/rest/data/UNICEF,NUTRITION,1.0/`): HTTP 200 for JME modelled stunting (`NT_ANT_HAZ_NE2_MOD`), modelled overweight (`NT_ANT_WHZ_PO2_MOD`), survey wasting (`NT_ANT_WHZ_NE2`), and survey severe wasting (`NT_ANT_WHZ_NE3`), with 95% confidence/uncertainty intervals.
  - IPC API (`https://api.ipcinfo.org/country`): HTTP 401 Unauthorized without `IPC_API_TOKEN`. Handled transparently via auth-gated module with zero fabricated classifications.
