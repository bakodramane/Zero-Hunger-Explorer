# Zero Hunger Explorer — Project Status

**Last updated:** 2026-11-28  
**Branch:** `feat/zero-hunger-explorer-mvp`  
**Release maturity:** In development (Phase 0 complete; moving to Phase 1)

## Phase Tracker

| Phase | Description | Status | Commit SHA | Verification Notes |
|---|---|---|---|---|
| 0 | Repo assessment, source discovery, registries, core docs | `done` | `0315289` | Verified remote SHA `0315289f2c4993e92eddba074f29cbcfbe0fc82e` |
| 1 | Real-data ingestion, harmonisation, validation, browser assets | `done` | Pending commit | 53,013 canonical rows, 15 indicators, 13/13 validation gates PASS, 23/23 raw reconciliations PASS, 7/7 pytest PASS |
| 2 | Map-first atlas UI, PoU & FIES vertical slice | `in_progress` | — | — |
| 3 | CoAHD, JME child nutrition, profiles, comparison, EN/FR, exports | `pending` | — | — |
| 4 | Stories, SDG 2 tracker, scenario lab, IPC auth-gated module, a11y | `pending` | — | — |
| 5 | Country observatory toolkit, CI workflows, institutional docs | `pending` | — | — |
| 6 | E2E/a11y/build verification, screenshots, PR creation | `pending` | — | — |

## Active Risks & Blockers

1. **IPC/CH Acute Food Insecurity API (`api.ipcinfo.org`)**: Returns HTTP 401 without an official `IPC_API_TOKEN`. **Mitigation:** Implemented as a clean, documented, auth-gated adapter + UI module explaining IPC/CH phases (1–5) and linking to official `ipcinfo.org` analyses without inventing data.
2. **FAOSTAT Authenticated API**: `FAOSTAT_API_TOKEN` is not set in this environment. **Mitigation:** Adapter supports `auto`, `bulk`, and `api` modes; `auto` cleanly uses official FAOSTAT public bulk ZIP downloads (`bulks-faostat.fao.org`).
