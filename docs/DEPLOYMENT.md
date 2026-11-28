# Deployment, Data Refresh & Rollback Guide

## 1. Static Deployment Architecture

Zero Hunger Explorer compiles to a 100% static bundle (`dist/`) with zero server runtime dependencies, compatible with:
- **GitHub Pages** (via `.github/workflows/deploy-pages.yml` using `VITE_BASE_PATH=/Zero-Hunger-Explorer/`)
- **National / Institutional Web Servers** (Nginx, Apache, IIS, Cloudflare Pages, Netlify, or S3/MinIO object storage)
- **Offline / Intranet Kiosks** (serve `dist/` over any local HTTP server)

### Manual Production Build for Subpath Hosting

```bash
# Linux / macOS
VITE_BASE_PATH=/Zero-Hunger-Explorer/ npm run build

# Windows PowerShell
$env:VITE_BASE_PATH="/Zero-Hunger-Explorer/"; npm run build
```

## 2. GitHub Pages Deployment (Owner-Approved)

1. Merge the reviewed Pull Request to `main` (owner approval required).
2. Enable GitHub Pages under **Settings → Pages → Source: GitHub Actions**.
3. Manually trigger `.github/workflows/deploy-pages.yml` (`workflow_dispatch`) with `base_path=/Zero-Hunger-Explorer/`.

## 3. Data Refresh & Human Review Workflow

- `.github/workflows/data-refresh.yml` runs on manual dispatch or monthly on the 1st at 04:00 UTC.
- It executes `discover → download → prepare → validate → publish → pytest → check:secrets` and uploads `docs/DATA_VALIDATION_REPORT.md`, `validation_report.json`, and `manifest.json` as review artifacts.
- Material methodology revisions, PPP base changes, schema drift, or licensing updates require **human review** before merging into `main`.

## 4. Atomic Snapshot Rollback Procedure

`public/data/manifest.json` points to an immutable directory (`public/data/releases/<release_id>/`) and records `previous_releases`.
To roll back instantaneously without rebuilding code:
1. Update `active_release` and asset paths in `public/data/manifest.json` to the prior validated release folder (or `git revert` the data-refresh commit).
2. Verify `npm run build` and redeploy `dist/`.
