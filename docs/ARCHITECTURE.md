# Zero Hunger Explorer — System Architecture

## 1. High-Level Data & Application Flow

```mermaid
flowchart LR
    subgraph Sources["Authoritative Public Sources"]
        FS["FAOSTAT Bulk / API (FS, CAHD, CP)"]
        JME["UNICEF SDMX Data Warehouse (JME)"]
        IPC["IPC / CH API (Token-Gated)"]
        NE["Natural Earth / world-atlas"]
    end

    subgraph Pipeline["Build-Time Python Pipeline (pipelines/)"]
        ACQ["Acquisition Adapters (bulk/api/auto, safe ZIP, caching)"]
        TRN["Harmonisation & Crosswalk (M49 / ISO3 / Aggregates)"]
        VAL["Statistical Validation Gates (pytest + report)"]
        PUB["Atomic Snapshot Publisher"]
    end

    subgraph Storage["Immutable Artifacts"]
        PARQ["Canonical Parquet (data/processed/, local)"]
        STATIC["Partitioned JSON + GeoJSON + manifest.json (public/data/)"]
    end

    subgraph Frontend["Static React + TypeScript SPA (src/)"]
        MAP["MapLibre GL JS Atlas (Analytical / Human Scale / Split Compare)"]
        CHARTS["Apache ECharts (Trends, CIs, Scatter, Food Groups)"]
        VIEWS["Profiles, SDG 2 Tracker, Stories, Scenario Lab, IPC Observatory"]
        EXPORT["Safe CSV / JSON / Print Exports & URL Deep Links"]
    end

    Sources --> ACQ --> TRN --> PARQ
    TRN --> VAL --> PUB --> STATIC --> Frontend
```

## 2. Core Architectural Principles

1. **Registry-Driven Design:** Themes (`config/themes/themes.json`), indicators (`config/indicators/indicators.json`), and sources (`config/sources/sources.json`) drive both the Python pipeline and the React UI, minimising hardcoded indicator logic and enabling rapid country observatory adaptation.
2. **Canonical Long-Form Statistical Model:** Every observation preserves `observation_id`, `indicator_id`, `source_id`, `release_id`, source codes, `geo_id` / `m49` / `iso3` / `geo_level`, `period_id` / `period_start` / `period_end` / `period_type`, subgroup dimensions, `unit_id`, `value_numeric`, `value_raw`, `comparator`, `bound_lower`, `bound_upper`, `status`, `source_flag`, `method_type`, `uncertainty_lower`, `uncertainty_upper`, `population_universe`, and `retrieval_timestamp`.
3. **Atomic Release Manifest:** The frontend reads `public/data/manifest.json`, which points to a versioned release folder (e.g., `releases/v2026.11.28/`). Failed pipeline runs never overwrite the active manifest, preserving instant rollback.
4. **Low-Bandwidth & Offline-Friendly Cartography:** Vector polygons are served as a compact simplified world GeoJSON (~180 KB gzipped) joined client-side with partitioned per-indicator JSON files (lazy-loaded on demand), eliminating external tile-server API keys and keeping initial transfer well below 2 MB compressed.
5. **Reusable National Observatory Contract:** The same UI and validation engine can consume a country-configured data package (`templates/country_observatory/`) containing approved subnational boundaries and survey/administrative aggregates with disclosure status controls.
