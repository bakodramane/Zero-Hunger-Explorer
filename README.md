# Zero Hunger Explorer

**Interactive Global Food Security, Diet Affordability & Nutrition Atlas**

> **Independent Open-Source Proof of Concept:** Zero Hunger Explorer is an independent open-source project licensed under Apache-2.0. It is **not** an official FAO, UN, UNICEF, WHO, WFP or IPC product, does not claim institutional endorsement, and is **not** an operational famine early-warning system. Official estimates should always be verified at their originating portals linked throughout the application.

**[Explore the live atlas](https://bakodramane.github.io/Zero-Hunger-Explorer/)** · [Developer portfolio](https://bakodramane.github.io/) · [Methodology](docs/METHODOLOGY.md)

Developed by Dramane Bako as an independent open-source dissemination project for statisticians, researchers, educators and policy analysts. The atlas supports exploration of SDG 2 indicators and illustrates approaches that national statistical offices and ministries could adapt to their own approved statistics.

## Mission

Zero Hunger Explorer demonstrates how authoritative public statistics on hunger, food insecurity, healthy-diet affordability, and child nutrition can be transformed into an engaging, statistically defensible, map-first atlas — while serving as a reusable, static-deployable foundation for **national food security and nutrition observatories** maintained by National Statistical Offices (NSOs) and ministries.

## Key Capabilities (MVP Release `v2026.11.28`)

- **Real Validated Data Only (53,013 canonical observations, 13/13 validation gates passing):**
  - **Chronic Hunger (SDG 2.1.1):** FAOSTAT Suite of Food Security Indicators (`FS`, release `2026-11-23`) — Prevalence of Undernourishment (PoU, 3-year averages `2000-2002` to `2023-2025`, 169 countries) and published headcounts (millions), preserving `<2.5` and `<0.1` censoring verbatim.
  - **Experience-Based Food Insecurity (SDG 2.1.2):** FAOSTAT `FS` FIES moderate-or-severe and severe prevalence & counts (`2014-2016` to `2023-2025`) with 95% confidence intervals and female/male adult disaggregations. Preserves publisher suppression flags (e.g., Flag `Q`) without coercion to zero.
  - **Cost & Affordability of a Healthy Diet (CoAHD):** FAOSTAT `CAHD` (July 2026 SOFI release `7S2026`, `2017`–`2025`, 166 countries) — daily PPP diet cost, 6-food-group cost breakdown, unaffordability prevalence (PUA), and people unable to afford (NUA).
  - **Child Nutrition & SDG 2.2:** Official UNICEF/WHO/World Bank Joint Child Malnutrition Estimates (JME) retrieved directly from the UNICEF SDMX Data Warehouse (`NT_ANT_HAZ_NE2_MOD`, `NT_ANT_WHZ_PO2_MOD`, `NT_ANT_WHZ_NE2`, `NT_ANT_WHZ_NE3`, `2000`–`2024`) with 95% uncertainty bounds, preserving the distinction between modelled series and discrete national wasting surveys; plus women's anaemia (SDG 2.2.3).
  - **Contextual Food Supply & National Food CPI:** FAOSTAT Dietary Energy Supply adequacy (`21010`), cereal import dependency (`21035`), and national Food CPI inflation (`CP`, `2026-10-20`).
  - **Auth-Gated Acute Food Insecurity Observatory (IPC/CH):** Separate module displaying official IPC Phase 1–5 semantics and source links (`ipcinfo.org`) with zero fabricated classifications when `IPC_API_TOKEN` is absent.
- **Map-First Interactive Experience:** MapLibre GL JS vector choropleths, area-proportional Human Scale symbols (`area ∝ count`), synchronised Split-Screen period comparison with fixed breaks, interactive legend bin brushing, Historical Time Machine, and a Low-Bandwidth SVG + Accessible Table mode.
- **Analytical Modules:** Country Statistical Profiles (printable & CSV-exportable), 2–5 Country Comparative Explorer with cross-indicator scatter plot, SDG 2 Progress Tracker, 4 release-verified Guided Data Stories, clearly hypothetical Educational Scenario Lab, and searchable Statistical Almanac.
- **Bilingual & Accessible:** British English and French (`EN`/`FR`) throughout all P0 screens, official terminology, keyboard navigation, reduced-motion support, and formula-injection-safe UTF-8 CSV exports.
- **National Observatory Toolkit:** Configuration-driven CSV/GeoJSON import templates (`templates/country_observatory/`) and local disclosure/precision validator (`pipelines/country_observatory/validate_national.py`).

## Quick Start

### Prerequisites
- Node.js 22+ (tested on Node v24.16.0, npm 12.0.2)
- Python 3.11+ (tested on Python 3.14.3)

### Local Setup & Run

```bash
# 1. Install frontend dependencies
npm ci

# 2. Install Python pipeline dependencies (recommended inside a virtualenv)
pip install -r requirements.txt

# 3. (Optional) Refresh data from live FAOSTAT & UNICEF SDMX sources
npm run data:discover
npm run data:download
npm run data:prepare
npm run data:validate
npm run data:publish

# 4. Run development server
npm run dev
```

### Verification & Build Commands

```bash
npm run check:secrets   # Scan for accidental credentials or oversized tracked files
npm run test:py         # Python statistical integrity, adapter, and snapshot tests
npm run typecheck       # TypeScript strict check
npm run lint            # ESLint check
npm run test            # Vitest unit tests (statistical rules & scenario math)
npm run build           # Production static build (dist/)
npm run preview         # Local preview of production build
npm run test:e2e        # Playwright browser + axe-core accessibility tests
```

## Screenshots

Verified desktop and mobile screenshots captured during Playwright validation are stored under `docs/screenshots/` (see Pull Request description for inline previews).

## Data Credits & Attribution

- **FAOSTAT:** Suite of Food Security Indicators (`FS`), Cost and Affordability of a Healthy Diet (`CAHD`), Consumer Price Indices (`CP`). Food and Agriculture Organization of the United Nations.
- **UNICEF / WHO / World Bank:** Joint Child Malnutrition Estimates (JME), retrieved via the UNICEF SDMX Data Warehouse.
- **Natural Earth (`world-atlas@2`):** Public domain 110m boundaries for visualisation only.

See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), [docs/DATA_SOURCES.md](docs/DATA_SOURCES.md), and [docs/DATA_VALIDATION_REPORT.md](docs/DATA_VALIDATION_REPORT.md) for complete licences, coverage, and reconciliation evidence.

## Documentation Index

- [Architecture](docs/ARCHITECTURE.md) · [Implementation Plan](docs/IMPLEMENTATION_PLAN.md) · [Decision Log](docs/DECISIONS.md) · [Project Status](docs/PROJECT_STATUS.md)
- [Data Sources](docs/DATA_SOURCES.md) · [Data Dictionary](docs/DATA_DICTIONARY.md) · [Methodology](docs/METHODOLOGY.md) · [Validation Report](docs/DATA_VALIDATION_REPORT.md)
- [User Guide](docs/USER_GUIDE.md) · [Developer Guide](docs/DEVELOPER_GUIDE.md) · [Deployment Guide](docs/DEPLOYMENT.md)
- [Country Adaptation Guide](docs/COUNTRY_ADAPTATION.md) · [FAO Capacity-Development Concept Note](docs/FAO_CONCEPT_NOTE.md) · [Ethics & Governance](docs/ETHICS_AND_GOVERNANCE.md) · [Roadmap](docs/ROADMAP.md)
