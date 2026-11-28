"""FAOSTAT acquisition adapter supporting bulk, api, and auto modes."""

from __future__ import annotations

import json
import os
import pathlib
import urllib.parse
from typing import Any

import requests

from pipelines.common import (
    RAW_DIR,
    USER_AGENT,
    atomic_write_json,
    download_stream,
    load_json,
    safe_extract_zip,
    utc_now_iso,
)

FAOSTAT_CATALOG_URL = "https://bulks-faostat.fao.org/production/datasets_E.json"
FAOSTAT_ALLOWED_BULK_HOSTS = {"bulks-faostat.fao.org", "fenixservices.fao.org"}
FAOSTAT_ALLOWED_API_HOSTS = {"faostatservices.fao.org", "fenixservices.fao.org"}

TARGET_DOMAINS = ("FS", "CAHD", "CP")


def get_faostat_mode() -> dict[str, Any]:
    """Return configured acquisition mode and credential presence (never values)."""
    requested_mode = os.environ.get("FAOSTAT_DATA_MODE", "auto").strip().lower()
    if requested_mode not in {"auto", "bulk", "api"}:
        requested_mode = "auto"

    has_token = bool(os.environ.get("FAOSTAT_API_TOKEN", "").strip())
    has_key = bool(os.environ.get("FAOSTAT_API_KEY", "").strip())
    api_base = os.environ.get("FAOSTAT_API_BASE_URL", "https://faostatservices.fao.org/api/v1/").strip()

    if requested_mode == "bulk":
        effective = "bulk"
    elif requested_mode == "api":
        effective = "api" if (has_token or has_key) else "bulk_fallback_missing_credentials"
    else:
        effective = "api_and_bulk" if (has_token or has_key) else "bulk"

    return {
        "requested_mode": requested_mode,
        "effective_mode": effective,
        "has_api_token": has_token,
        "has_api_key": has_key,
        "api_base_url": api_base,
    }


def discover_faostat_catalog() -> dict[str, Any]:
    """Fetch official FAOSTAT bulk dataset catalog and return metadata for target domains."""
    dest = RAW_DIR / "faostat" / "datasets_E.json"
    meta = download_stream(
        FAOSTAT_CATALOG_URL,
        dest,
        allowed_hosts=FAOSTAT_ALLOWED_BULK_HOSTS,
        timeout=30,
    )
    payload = load_json(dest)
    datasets = payload.get("Datasets", {}).get("Dataset", [])

    found: dict[str, Any] = {}
    for ds in datasets:
        code = ds.get("DatasetCode")
        if code in TARGET_DOMAINS:
            found[code] = {
                "dataset_code": code,
                "dataset_name": ds.get("DatasetName"),
                "date_update": ds.get("DateUpdate"),
                "file_size": ds.get("FileSize"),
                "file_location": ds.get("FileLocation"),
                "compression_format": ds.get("CompressionFormat"),
                "contact": ds.get("Contact"),
            }

    mode_info = get_faostat_mode()
    api_probe = None
    if mode_info["has_api_token"] or mode_info["has_api_key"]:
        api_probe = probe_authenticated_api(mode_info["api_base_url"])

    return {
        "source": "FAOSTAT",
        "discovered_at": utc_now_iso(),
        "catalog_meta": meta,
        "mode": mode_info,
        "total_catalog_datasets": len(datasets),
        "target_domains": found,
        "api_probe": api_probe,
    }


def probe_authenticated_api(api_base_url: str) -> dict[str, Any]:
    """Optionally probe authenticated FAOSTAT API v1 without logging secrets."""
    parsed = urllib.parse.urlsplit(api_base_url)
    if parsed.hostname not in FAOSTAT_ALLOWED_API_HOSTS:
        return {"status": "blocked_unapproved_host", "host": parsed.hostname}

    headers = {"User-Agent": USER_AGENT, "Accept": "application/json"}
    token = os.environ.get("FAOSTAT_API_TOKEN", "").strip()
    api_key = os.environ.get("FAOSTAT_API_KEY", "").strip()
    if token:
        headers["Authorization"] = f"Bearer {token}"
    if api_key:
        headers["X-API-Key"] = api_key

    url = urllib.parse.urljoin(api_base_url.rstrip("/") + "/", "en/definitions/domain/FS")
    try:
        resp = requests.get(url, headers=headers, timeout=15, allow_redirects=False)
        return {
            "status": "ok" if resp.status_code == 200 else f"http_{resp.status_code}",
            "status_code": resp.status_code,
            "checked_at": utc_now_iso(),
        }
    except Exception as exc:  # noqa: BLE001
        return {"status": "error", "error": type(exc).__name__, "checked_at": utc_now_iso()}


def download_faostat_domains(domains: tuple[str, ...] = TARGET_DOMAINS) -> dict[str, Any]:
    """Download and safely extract target FAOSTAT bulk ZIP domains."""
    catalog = discover_faostat_catalog()
    results: dict[str, Any] = {}

    for code in domains:
        info = catalog["target_domains"].get(code)
        if not info or not info.get("file_location"):
            raise RuntimeError(f"FAOSTAT domain {code} not found in official catalog")

        zip_dest = RAW_DIR / "faostat" / f"{code}.zip"
        dl_meta = download_stream(
            info["file_location"],
            zip_dest,
            allowed_hosts=FAOSTAT_ALLOWED_BULK_HOSTS,
            timeout=90,
        )
        extract_dir = RAW_DIR / "faostat" / code
        extracted = safe_extract_zip(zip_dest, extract_dir)
        results[code] = {
            "dataset_name": info["dataset_name"],
            "date_update": info["date_update"],
            "file_location": info["file_location"],
            "download_meta": dl_meta,
            "extracted_files": [p.name for p in extracted],
        }

    summary = {
        "retrieved_at": utc_now_iso(),
        "mode": catalog["mode"],
        "domains": results,
    }
    atomic_write_json(RAW_DIR / "faostat" / "download_receipt.json", summary)
    return summary
