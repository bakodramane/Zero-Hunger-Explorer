# Zero Hunger Explorer — Product Roadmap

## Delivered in MVP (`v0.1.0-rc1`)
- Real-data automated ingestion, harmonisation, and 13-gate statistical validation across FAOSTAT (`FS`, `CAHD`, `CP`) and UNICEF SDMX JME (53,013 observations, 15 indicators).
- Map-first interactive atlas (MapLibre GL JS + Low-Bandwidth SVG fallback) with Analytical Choropleth, Human Scale proportional symbols, Split Compare, Accessible Table, Interactive Legend Bin Filtering, and Historical Time Machine.
- Country Statistical Profiles (PoU history, FIES sex disaggregation, 6-food-group healthy diet cost breakdown, child nutrition, Food CPI context), 2–5 Country Comparative Explorer with scatter plot, SDG 2 Progress Tracker, 4 release-verified Guided Stories, Educational Scenario Lab, Auth-Gated IPC Observatory, and Statistical Almanac.
- Bilingual British English & French UI, deep links, formula-safe CSV exports, National Observatory Toolkit templates & local validator, and CI/CD workflows.

## Planned P1 / P2 Expansions (Deferred & Tracked Honestly)
1. **Authorised Live IPC / Cadre Harmonisé Acute Crisis Module:** Connect `pipelines/acquisition/ipc_adapter.py` with an institutional `IPC_API_TOKEN` to render official Current vs Projected acute analysis polygons, analysis validity dates, and phase distributions.
2. **Domestic Market Prices Explorer (GIEWS/FPMA & WFP/HDX):** Commodity-level retail/wholesale market time series with currency/unit-aware rebasing and MoM/YoY calculations once dataset redistribution terms are confirmed.
3. **Climate & Agricultural Shocks Context Layers (P2):** Spatiotemporal CHIRPS rainfall anomalies and FAO DIEM livelihood shocks with explicit baseline, resolution, and date metadata.
4. **Expanded Multilingual Support (P2):** Arabic (with full RTL layout mirroring), Spanish, Portuguese, and national languages for country observatory pilots.
5. **Governed Optional AI Query Assistant (P3):** Provider-independent, read-only structured query layer over the validated snapshot requiring indicator ID, geography, unit, period, and release citations — strictly optional and never required for core operation.
