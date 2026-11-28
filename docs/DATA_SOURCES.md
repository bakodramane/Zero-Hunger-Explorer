# Authoritative Data Sources & Licensing Register

All active sources are tracked in machine-readable form in [`config/sources/sources.json`](../config/sources/sources.json) and published per release in `public/data/releases/<release_id>/sources_snapshot.json`.

## 1. Active P0 & P1 Sources in Release `v2026.11.28`

| Source ID | Publisher | Acquisition Mode Used | Release ID | Redistribution Status | Coverage |
|---|---|---|---|---|---|
| `faostat_fs` | FAO | Public bulk ZIP (`bulks-faostat.fao.org`) | `2026-11-23` | Public redistribution permitted with attribution (CC BY-NC-SA 3.0 IGO) | 169 countries (PoU), 157 countries (FIES), 191 countries (Women's anaemia), global & UN regions |
| `faostat_cahd` | FAO & World Bank | Public bulk ZIP (`bulks-faostat.fao.org`) | `7S2026 (July 2026 SOFI)` | Public redistribution permitted with attribution (CC BY-NC-SA 3.0 IGO) | 166 countries (CoHD), 147 countries (PUA/NUA), 2017–2025 |
| `unicef_who_wb_jme` | UNICEF, WHO, World Bank | Public UNICEF SDMX REST CSV (`sdmx.data.unicef.org`) | `JME_SDMX_2025_2026` | Public redistribution permitted with attribution (CC BY 3.0 IGO) | 162 countries (stunting modelled), 163 (overweight modelled), 161 (wasting surveys), 2000–2024 |
| `faostat_cp` | FAO | Public bulk ZIP (`bulks-faostat.fao.org`) | `2026-10-20` | Public redistribution permitted with attribution (CC BY-NC-SA 3.0 IGO) | 204 countries (annual mean Food CPI & food inflation, 2015+) |
| `natural_earth_world_atlas` | Natural Earth / `world-atlas@2.0.2` | Bundled npm TopoJSON → GeoJSON | `2.0.2` | Public Domain / ISC (mandatory non-official boundaries disclaimer) | 173 country polygons (110m, Antarctica excluded) |

## 2. Conditional / Auth-Gated Sources

| Source ID | Publisher | Status | Reason & Handling |
|---|---|---|---|
| `ipc_ch_official` | IPC Global Support Unit / CILSS | `auth_required` (HTTP 401 without `IPC_API_TOKEN`) | Adapter (`pipelines/acquisition/ipc_adapter.py`) supports authorised tokens during local/CI builds. Public build displays official phase methodology and links to `ipcinfo.org` with zero fabricated data. |

## 3. Source Reconciliation Policy

- Each canonical indicator is sourced from **one** primary custodian release without mixing competing vintages.
- Child stunting, wasting, and overweight prevalences come directly from UNICEF SDMX JME (preserving 95% uncertainty intervals and primary survey citations), whereas published child stunting headcounts in millions (`210250`) and women's anaemia (`21043`) come from FAOSTAT `FS`, with explicit source provenance per indicator.
- FAOSTAT `CAHD` filters strictly to the latest coherent release vintage (`7S2026`) so PPP bases are never mixed across trend lines.
