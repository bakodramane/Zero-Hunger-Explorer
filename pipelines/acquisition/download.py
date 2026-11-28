#!/usr/bin/env python3
"""Download real authoritative datasets from FAOSTAT (bulk/api) and UNICEF JME (SDMX)."""

from __future__ import annotations

import json
import sys

from pipelines.acquisition.faostat_adapter import download_faostat_domains
from pipelines.acquisition.ipc_adapter import check_ipc_access
from pipelines.acquisition.jme_adapter import download_jme
from pipelines.common import MANIFESTS_DIR, atomic_write_json, ensure_dirs, utc_now_iso


def main() -> int:
    ensure_dirs()
    print("[1/3] Downloading FAOSTAT bulk domains (FS, CAHD, CP)...")
    faostat_res = download_faostat_domains()
    print("[2/3] Downloading UNICEF/WHO/World Bank JME (SDMX CSV, 2000-2025)...")
    jme_res = download_jme(2000, 2025)
    print("[3/3] Checking IPC/CH API availability (auth-gated)...")
    ipc_res = check_ipc_access()

    receipt = {
        "downloaded_at": utc_now_iso(),
        "faostat": faostat_res,
        "jme": jme_res,
        "ipc": ipc_res,
    }
    out = MANIFESTS_DIR / "download_receipt.json"
    atomic_write_json(out, receipt)
    print(json.dumps({
        "downloaded_at": receipt["downloaded_at"],
        "faostat_domains": {k: v["date_update"] for k, v in faostat_res["domains"].items()},
        "jme_bytes": jme_res["download_meta"]["bytes"],
        "ipc_status": ipc_res["status"],
    }, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
