#!/usr/bin/env python3
"""Discover live metadata and access status across authoritative data sources."""

from __future__ import annotations

import json
import sys

from pipelines.acquisition.faostat_adapter import discover_faostat_catalog
from pipelines.acquisition.ipc_adapter import check_ipc_access
from pipelines.acquisition.jme_adapter import discover_jme
from pipelines.common import MANIFESTS_DIR, atomic_write_json, ensure_dirs, utc_now_iso


def main() -> int:
    ensure_dirs()
    report = {
        "discovered_at": utc_now_iso(),
        "faostat": discover_faostat_catalog(),
        "jme": discover_jme(),
        "ipc": check_ipc_access(),
    }
    out = MANIFESTS_DIR / "discovery_report.json"
    atomic_write_json(out, report)
    print(json.dumps({
        "discovered_at": report["discovered_at"],
        "faostat_mode": report["faostat"]["mode"]["effective_mode"],
        "faostat_domains": list(report["faostat"]["target_domains"].keys()),
        "jme_indicators": report["jme"]["indicators"],
        "ipc_status": report["ipc"]["status"],
        "report_path": str(out),
    }, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
