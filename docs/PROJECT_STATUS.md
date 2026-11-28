# Zero Hunger Explorer — Project Status

**Last updated:** 2026-11-29  
**Branch:** `feat/zero-hunger-explorer-mvp`  
**Release maturity:** Validated MVP Release Candidate (`v0.1.0-rc1`, awaiting owner PR review and merge/deployment approval)

## Phase Tracker

| Phase | Description | Status | Commit SHA | Verification Notes |
|---|---|---|---|---|
| 0 | Repo assessment, source discovery, registries, core docs | `done` | `0315289` | Verified remote SHA `0315289f2c4993e92eddba074f29cbcfbe0fc82e` |
| 1 | Real-data ingestion, harmonisation, validation, browser assets | `done` | `1baf339` | 53,013 canonical rows, 15 indicators, 13/13 validation gates PASS, 23/23 raw reconciliations PASS, 7/7 pytest PASS |
| 2–4 | Map-first atlas UI, 4 P0 themes, profiles, comparison, SDG 2, stories, scenario lab, IPC auth-gated observatory, EN/FR, exports | `done` | `082676f` | Verified remote SHA `082676f870f23419978a99fde428d9c6339d7d5d`; Vitest 9/9 PASS, ESLint 0 errors, TypeScript 0 errors |
| 5–6 | Country observatory toolkit, CI/CD workflows, full docs, WCAG 2.2 AA polish, antimeridian fix, patched production deps, E2E + axe verification | `done` | Final PR commit | 0 production npm vulnerabilities (`maplibre-gl@^6.20.0`, `echarts@^6.1.0`), 6/6 Playwright E2E + axe-core WCAG 2.2 AA PASS, 7/7 pytest PASS, 9/9 Vitest PASS, national template validator PASS, secret scan PASS |

## Verified Test Matrix (Final Sweep)

- `npm run check:secrets`: **PASS** (0 secrets, 0 oversized files)
- `npm run test:py`: **7/7 PASS** (`pytest 9.2.0` on Python 3.14.3)
- `python pipelines/country_observatory/validate_national.py` (synthetic training example): **PASS** (`4 approved, 1 suppressed, 1 sae_model_based`)
- `npm run typecheck`: **PASS** (0 TypeScript errors)
- `npm run lint`: **PASS** (0 ESLint errors)
- `npm run test`: **9/9 PASS** (Vitest 3.2.7)
- `npm run build`: **PASS** (`dist/` built cleanly; total JS+CSS gzipped ~802 KB)
- `npm audit --omit=dev`: **0 production vulnerabilities**
- `npx playwright test`: **6/6 PASS** (Chromium desktop 1440×900 + mobile 390×844, axe-core WCAG 2.2 AA 0 critical/serious violations, 6 verified screenshots under `docs/screenshots/`)

## Known Limitations & Deferred Work

1. **IPC/CH Acute Food Insecurity (`api.ipcinfo.org`)**: Returns HTTP 401 without an issued `IPC_API_TOKEN`. Handled via auth-gated adapter + UI observatory with zero fabricated classifications.
2. **FAOSTAT Authenticated API**: `FAOSTAT_API_TOKEN` not set in environment; `auto` mode used official public FAOSTAT bulk downloads cleanly.
3. **Playwright Firefox**: Chromium desktop & mobile executed and verified; Firefox browser binary not downloaded in this session.
4. **Deferred P1/P2/P3 items**: Live GIEWS/FPMA domestic market-level commodity prices, CHIRPS/DIEM gridded shock overlays, RTL Arabic/Spanish/Portuguese locales, and optional governed AI query assistant are tracked in `docs/ROADMAP.md`.
