# Zero Hunger Explorer — Developer Guide

## 1. Environment Setup (Windows PowerShell, macOS & Linux)

### Node.js & Python
- **Node.js:** 22+ (verified on v24.16.0, npm 12.0.2)
- **Python:** 3.11+ (verified on 3.14.3)

```bash
# macOS / Linux
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
npm ci
```

```powershell
# Windows PowerShell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
npm ci
```

## 2. Optional Credentials (`.env`)

Copy `.env.example` to `.env` (never commit `.env`):
- `FAOSTAT_DATA_MODE=auto` (`auto` | `bulk` | `api`) — falls back cleanly to official FAOSTAT public bulk ZIPs when `FAOSTAT_API_TOKEN` is unset.
- `IPC_API_TOKEN=` — optional officially issued IPC API key; when unset, `ipc_adapter.py` records `auth_required` and publishes zero fabricated classifications.

## 3. Reproducible Pipeline & Testing Commands

```bash
npm run data:discover   # Query live FAOSTAT catalog, UNICEF SDMX endpoint & IPC access status
npm run data:download   # Stream-download & safely extract FS, CAHD, CP, and UNICEF JME CSV
npm run data:prepare    # Build Natural Earth GeoJSON + M49/ISO3 crosswalk + canonical Parquet
npm run data:validate   # Run 13 automated statistical integrity gates + raw source reconciliation
npm run data:publish    # Atomically publish compact release assets + manifest.json (blocks on FAIL)
npm run check:secrets   # Scan tracked files for credentials or >15 MB artifacts
npm run test:py         # Run pytest suite (parsing, ZIP security, adapters, real release integrity)
npm run typecheck       # TypeScript strict check
npm run lint            # ESLint check
npm run test            # Vitest unit tests
npm run build           # Production Vite build
npm run test:e2e        # Playwright browser + axe-core accessibility verification
```

## 4. Adding a New Indicator

1. Register the source in `config/sources/sources.json` (verify licence & redistribution class first).
2. Add the indicator definition (EN/FR labels, definition, caveat, unit, universe, map style) to `config/indicators/indicators.json`.
3. Add extraction logic in `pipelines/transformation/prepare.py` and integrity checks in `pipelines/validation/validate.py`.
4. Run `npm run data:prepare && npm run data:validate && npm run data:publish` — the React UI automatically renders the new indicator from `manifest.json`!
