# Zero Hunger Explorer — Architecture & Statistical Decision Log

## ADR-001: Preserve Apache-2.0 Licence and Independent Attribution
- **Date:** 2026-11-28
- **Decision:** Keep the existing `Apache-2.0` licence in `LICENSE` for software code, while tracking third-party dataset licences separately in `config/sources/sources.json` and `THIRD_PARTY_NOTICES.md`. Explicitly disclaim official FAO/UN/UNICEF/WHO/IPC affiliation across UI, README, and exports.

## ADR-002: Static-First Architecture with Build-Time Python Data Pipeline
- **Date:** 2026-11-28
- **Decision:** Run all data acquisition, harmonisation, crosswalk resolution, and validation in Python (`pipelines/`) during local or CI builds, emitting compact versioned JSON snapshots under `public/data/releases/<release_id>/` referenced by a single atomic `public/data/manifest.json`.
- **Rationale:** Zero always-on backend cost, full compatibility with GitHub Pages and low-bandwidth country hosting, zero credentials in browser bundles, and reproducible immutable snapshots with rollback support.

## ADR-003: Python Data Processing Engine (`pandas` + `pyarrow`) on Python 3.14
- **Date:** 2026-11-28
- **Decision:** Use `pandas 3.0.2` and `pyarrow 24.0.0` (Parquet) with `requests`/`httpx` and `pytest` rather than forcing uncompiled wheels for `polars`/`duckdb` on Python 3.14.
- **Rationale:** `pandas` and `pyarrow` are natively installed and verified on Python 3.14.3, emit standard Apache Parquet canonical tables in `data/processed/`, and keep installation fast and deterministic across Windows/macOS/Linux.

## ADR-004: Primary Source Selection for Child Nutrition (UNICEF SDMX JME)
- **Date:** 2026-11-28
- **Decision:** Ingest country and regional child stunting (modelled), child overweight (modelled), child wasting (survey), and child severe wasting (survey) directly from the official UNICEF SDMX Data Warehouse (`UNICEF,NUTRITION,1.0`), preserving 95% uncertainty bounds, survey source citations, and exact survey dates. Use FAOSTAT `FS` for published stunted child headcounts in millions (`210250`) and women's anaemia (`21043`), clearly documenting source provenance per indicator.
- **Rationale:** Honours the principle of using original custodian sources while retaining full confidence/uncertainty intervals and distinguishing survey vs modelled series.

## ADR-005: Censoring Preservation (`<2.5`, `<0.1`)
- **Date:** 2026-11-28
- **Decision:** Store raw strings (`value_raw`), parsed comparator (`<`, `>`, `=`), and numeric bounds (`bound_lower`, `bound_upper`) separately from exact `value_numeric`. For censored values like `<2.5`, set `value_numeric = null`, `comparator = "<"`, `bound_upper = 2.5`, `status = "censored"`, render with a distinct legend swatch, and exclude from exact numerical rankings.

## ADR-006: Authentic Handling of Unavailable IPC/CH Data
- **Date:** 2026-11-28
- **Decision:** Because `api.ipcinfo.org` returns HTTP 401 without an issued `IPC_API_TOKEN`, keep the IPC/CH Acute Food Insecurity Observatory clearly marked as auth-gated when no token is provided. Provide the full `ipc_adapter.py` ready for authorised tokens, display official IPC/CH phase semantics (1–5) and links to `ipcinfo.org`, and never substitute or infer phases from PoU or FIES.

## ADR-007: Map Engine & Cartography
- **Date:** 2026-11-28
- **Decision:** Use MapLibre GL JS with bundled Natural Earth 110m/50m TopoJSON (`world-atlas`) converted to lightweight GeoJSON with UN M49 / ISO3 crosswalk properties, rendered cleanly with a self-contained style (no mandatory paid basemap API keys; works offline and in low-bandwidth mode). Provide an accessible synchronised tabular view for all indicators and small island states.
