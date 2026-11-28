"""FAOSTAT acquisition adapter supporting bulk, api, and auto modes.

Supports official FAOSTAT Cognito JWT login (FAOSTAT_USERNAME + FAOSTAT_PASSWORD via
POST /api/v1/auth/login) as well as direct Bearer tokens (FAOSTAT_API_TOKEN).
Credentials and tokens remain strictly in memory and are never logged or persisted.
"""

from __future__ import annotations

import os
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
    has_user = bool(os.environ.get("FAOSTAT_USERNAME", "").strip())
    has_pass = bool(os.environ.get("FAOSTAT_PASSWORD", "").strip())
    has_login_creds = has_user and has_pass
    has_any_auth = has_token or has_key or has_login_creds
    api_base = os.environ.get("FAOSTAT_API_BASE_URL", "https://faostatservices.fao.org/api/v1/").strip()

    if requested_mode == "bulk":
        effective = "bulk"
    elif requested_mode == "api":
        effective = "api" if has_any_auth else "bulk_fallback_missing_credentials"
    else:
        effective = "api_and_bulk" if has_any_auth else "bulk"

    return {
        "requested_mode": requested_mode,
        "effective_mode": effective,
        "has_api_token": has_token,
        "has_api_key": has_key,
        "has_login_credentials": has_login_creds,
        "api_base_url": api_base,
    }


def authenticate_faostat_api(api_base_url: str) -> tuple[str | None, dict[str, Any]]:
    """Obtain an in-memory Bearer JWT via POST /api/v1/auth/login without logging secrets."""
    parsed = urllib.parse.urlsplit(api_base_url)
    if parsed.hostname not in FAOSTAT_ALLOWED_API_HOSTS:
        return None, {"auth_status": "blocked_unapproved_host", "host": parsed.hostname}

    direct_token = os.environ.get("FAOSTAT_API_TOKEN", "").strip()
    if direct_token:
        return direct_token, {"auth_method": "bearer_token", "auth_status": "ok"}

    username = os.environ.get("FAOSTAT_USERNAME", "").strip()
    password = os.environ.get("FAOSTAT_PASSWORD", "").strip()
    if not (username and password):
        return None, {"auth_method": "none", "auth_status": "missing_credentials"}

    login_url = urllib.parse.urljoin(api_base_url.rstrip("/") + "/", "auth/login")
    try:
        resp = requests.post(
            login_url,
            data={"username": username, "password": password},
            headers={
                "User-Agent": USER_AGENT,
                "Accept": "application/json",
                "Content-Type": "application/x-www-form-urlencoded",
            },
            timeout=20,
            allow_redirects=False,
        )
        if resp.status_code != 200:
            return None, {
                "auth_method": "cognito_login",
                "auth_status": f"http_{resp.status_code}",
                "status_code": resp.status_code,
            }

        payload = resp.json()
        auth_result = payload.get("AuthenticationResult", payload) if isinstance(payload, dict) else {}
        token = auth_result.get("AccessToken") or auth_result.get("IdToken") or auth_result.get("access_token")
        if not token:
            return None, {"auth_method": "cognito_login", "auth_status": "token_missing_in_response"}

        return str(token), {
            "auth_method": "cognito_login",
            "auth_status": "ok",
            "expires_in": auth_result.get("ExpiresIn"),
        }
    except Exception as exc:  # noqa: BLE001
        return None, {"auth_method": "cognito_login", "auth_status": "error", "error": type(exc).__name__}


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
    if mode_info["effective_mode"] in {"api", "api_and_bulk"}:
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
    """Authenticate and probe FAOSTAT API v1 definitions endpoint without logging secrets."""
    parsed = urllib.parse.urlsplit(api_base_url)
    if parsed.hostname not in FAOSTAT_ALLOWED_API_HOSTS:
        return {"status": "blocked_unapproved_host", "host": parsed.hostname}

    token, auth_meta = authenticate_faostat_api(api_base_url)
    headers = {"User-Agent": USER_AGENT, "Accept": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    api_key = os.environ.get("FAOSTAT_API_KEY", "").strip()
    if api_key:
        headers["X-API-Key"] = api_key

    if not token and not api_key:
        return {
            "status": f"auth_failed:{auth_meta.get('auth_status', 'unknown')}",
            "auth": auth_meta,
            "checked_at": utc_now_iso(),
        }

    url = urllib.parse.urljoin(api_base_url.rstrip("/") + "/", "en/definitions/domain/FS")
    try:
        resp = requests.get(url, headers=headers, timeout=20, allow_redirects=False)
        record_count = None
        if resp.status_code == 200:
            try:
                body = resp.json()
                data = body.get("data") if isinstance(body, dict) else body
                if isinstance(data, list):
                    record_count = len(data)
            except ValueError:
                pass
        return {
            "status": "ok" if resp.status_code == 200 else f"http_{resp.status_code}",
            "status_code": resp.status_code,
            "auth": auth_meta,
            "fs_definitions_count": record_count,
            "checked_at": utc_now_iso(),
        }
    except Exception as exc:  # noqa: BLE001
        return {
            "status": "error",
            "error": type(exc).__name__,
            "auth": auth_meta,
            "checked_at": utc_now_iso(),
        }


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
        "api_probe": catalog.get("api_probe"),
        "domains": results,
    }
    atomic_write_json(RAW_DIR / "faostat" / "download_receipt.json", summary)
    return summary
