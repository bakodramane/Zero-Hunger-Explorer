"""IPC / Cadre Harmonisé Acute Food Insecurity auth-gated adapter.

Strictly enforces authorised API access. Never fabricates classifications or scrapes
protected interfaces when IPC_API_TOKEN is absent.
"""

from __future__ import annotations

import os
import urllib.parse
from typing import Any

import requests

from pipelines.common import RAW_DIR, USER_AGENT, atomic_write_json, utc_now_iso

IPC_ALLOWED_HOSTS = {"api.ipcinfo.org"}


def check_ipc_access() -> dict[str, Any]:
    """Check whether authorised IPC API credentials are present (never logs secret)."""
    token = os.environ.get("IPC_API_TOKEN", "").strip()
    base_url = os.environ.get("IPC_API_BASE_URL", "https://api.ipcinfo.org/").strip()
    parsed = urllib.parse.urlsplit(base_url)

    if not token:
        return {
            "source": "IPC_CH",
            "status": "auth_required",
            "has_token": False,
            "checked_at": utc_now_iso(),
            "official_portal": "https://www.ipcinfo.org/",
            "api_docs": "https://www.ipcinfo.org/ipc-country-analysis/api",
            "methodology": "https://www.ipcinfo.org/ipc-manual-interactive/",
            "message": (
                "IPC API requires an officially issued IPC_API_TOKEN (HTTP 401 without credentials). "
                "Zero Hunger Explorer does not fabricate or infer IPC phases from PoU/FIES."
            ),
            "analyses_count": 0,
        }

    if parsed.hostname not in IPC_ALLOWED_HOSTS:
        return {
            "source": "IPC_CH",
            "status": "blocked_unapproved_host",
            "has_token": True,
            "checked_at": utc_now_iso(),
            "analyses_count": 0,
        }

    url = urllib.parse.urljoin(base_url.rstrip("/") + "/", "country")
    try:
        resp = requests.get(
            url,
            params={"format": "json", "key": token},
            headers={"User-Agent": USER_AGENT, "Accept": "application/json"},
            timeout=20,
            allow_redirects=False,
        )
        if resp.status_code == 200:
            payload = resp.json()
            out_path = RAW_DIR / "ipc" / "ipc_country_analyses.json"
            atomic_write_json(out_path, payload)
            return {
                "source": "IPC_CH",
                "status": "available",
                "has_token": True,
                "checked_at": utc_now_iso(),
                "analyses_count": len(payload) if isinstance(payload, list) else 0,
            }
        return {
            "source": "IPC_CH",
            "status": f"http_{resp.status_code}",
            "has_token": True,
            "checked_at": utc_now_iso(),
            "analyses_count": 0,
        }
    except Exception as exc:  # noqa: BLE001
        return {
            "source": "IPC_CH",
            "status": "error",
            "error": type(exc).__name__,
            "has_token": True,
            "checked_at": utc_now_iso(),
            "analyses_count": 0,
        }
