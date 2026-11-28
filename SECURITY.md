# Security Policy

## Security Architecture

- **Static-First Client:** Zero Hunger Explorer deploys as a static web application with no always-on database or public write API.
- **Zero Secrets in Browser Bundles:** Optional source tokens (`FAOSTAT_API_TOKEN`, `IPC_API_TOKEN`) are read exclusively by local or CI Python build pipelines (`pipelines/`), never embedded in `src/`, `public/`, or `dist/`.
- **Controlled Network Acquisition:** Pipeline downloads restrict requests to allowlisted official hostnames, strip `Authorization` and `X-API-Key` headers on cross-origin redirects, redact sensitive query strings from logs, and enforce safe ZIP extraction (rejecting path traversal, symlinks, and excessive decompression sizes).
- **CSV Formula Injection Protection:** All browser CSV exports neutralise leading `=`, `+`, `-`, `@`, tab, and carriage-return characters.
- **Automated Scanning:** Run `npm run check:secrets` before every commit and PR.

## Supported Versions

Only the latest release candidate / main branch snapshot receives security updates.

## Reporting a Vulnerability

If you discover a security issue, exposed credential, or statistical-disclosure risk:

1. **Do not** open a public GitHub issue with sensitive details.
2. Contact the repository maintainer directly via GitHub security advisories or private contact on `https://github.com/bakodramane/Zero-Hunger-Explorer`.
3. If an API credential is ever accidentally committed, immediately revoke/rotate the token at the issuing provider (FAOSTAT / IPC), halt publishing workflows, and purge the affected artifact.
