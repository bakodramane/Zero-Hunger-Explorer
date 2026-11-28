"""Shared utilities for Zero Hunger Explorer data pipelines."""

from __future__ import annotations

import hashlib
import json
import math
import os
import pathlib
import tempfile
import time
import urllib.parse
import zipfile
from datetime import datetime, timezone
from typing import Any

import requests

ROOT_DIR = pathlib.Path(__file__).resolve().parents[1]
CONFIG_DIR = ROOT_DIR / "config"
DATA_DIR = ROOT_DIR / "data"
RAW_DIR = DATA_DIR / "raw"
CACHE_DIR = DATA_DIR / "cache"
PROCESSED_DIR = DATA_DIR / "processed"
MANIFESTS_DIR = DATA_DIR / "manifests"
PUBLIC_DATA_DIR = ROOT_DIR / "public" / "data"

USER_AGENT = "ZeroHungerExplorer/0.1.0 (+https://github.com/bakodramane/Zero-Hunger-Explorer)"
MAX_ZIP_UNCOMPRESSED_BYTES = 500 * 1024 * 1024  # 500 MB safety ceiling
MAX_ZIP_ENTRIES = 200


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def ensure_dirs() -> None:
    for d in (RAW_DIR, CACHE_DIR, PROCESSED_DIR, MANIFESTS_DIR, PUBLIC_DATA_DIR):
        d.mkdir(parents=True, exist_ok=True)


def load_json(path: pathlib.Path) -> Any:
    return json.loads(path.read_text(encoding="utf-8"))


def atomic_write_bytes(dest: pathlib.Path, content: bytes) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=dest.parent, delete=False) as tmp:
        tmp.write(content)
        tmp_path = pathlib.Path(tmp.name)
    os.replace(tmp_path, dest)


def atomic_write_json(dest: pathlib.Path, payload: Any, indent: int | None = 2) -> None:
    data = json.dumps(payload, ensure_ascii=False, indent=indent).encode("utf-8")
    atomic_write_bytes(dest, data)


def sha256_file(path: pathlib.Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def redact_url(url: str) -> str:
    """Strip query parameters that might ever carry tokens/keys when logging."""
    parsed = urllib.parse.urlsplit(url)
    if not parsed.query:
        return url
    safe_qs = []
    for k, v in urllib.parse.parse_qsl(parsed.query, keep_blank_values=True):
        if any(s in k.lower() for s in ("token", "key", "secret", "auth", "password")):
            safe_qs.append((k, "REDACTED"))
        else:
            safe_qs.append((k, v))
    return urllib.parse.urlunsplit(
        (parsed.scheme, parsed.netloc, parsed.path, urllib.parse.urlencode(safe_qs), "")
    )


def download_stream(
    url: str,
    dest: pathlib.Path,
    headers: dict[str, str] | None = None,
    allowed_hosts: set[str] | None = None,
    timeout: int = 60,
    max_retries: int = 3,
) -> dict[str, Any]:
    """Stream download with retry/backoff, host restriction, ETag caching, and atomic write."""
    parsed = urllib.parse.urlsplit(url)
    if allowed_hosts and parsed.hostname not in allowed_hosts:
        raise ValueError(f"Blocked request to unapproved host: {parsed.hostname}")

    req_headers = {"User-Agent": USER_AGENT}
    if headers:
        req_headers.update(headers)

    meta_path = dest.with_suffix(dest.suffix + ".meta.json")
    if dest.exists() and meta_path.exists():
        meta = load_json(meta_path)
        if meta.get("etag"):
            req_headers["If-None-Match"] = meta["etag"]
        if meta.get("last_modified"):
            req_headers["If-Modified-Since"] = meta["last_modified"]

    last_err: Exception | None = None
    for attempt in range(1, max_retries + 1):
        try:
            with requests.get(
                url,
                headers=req_headers,
                stream=True,
                timeout=timeout,
                allow_redirects=False,
            ) as resp:
                # Manually follow same-host redirects only, never forwarding credentials cross-origin
                if resp.status_code in (301, 302, 303, 307, 308) and resp.headers.get("Location"):
                    next_url = urllib.parse.urljoin(url, resp.headers["Location"])
                    next_host = urllib.parse.urlsplit(next_url).hostname
                    if next_host != parsed.hostname:
                        req_headers.pop("Authorization", None)
                        req_headers.pop("X-API-Key", None)
                    url = next_url
                    parsed = urllib.parse.urlsplit(url)
                    if allowed_hosts and parsed.hostname not in allowed_hosts:
                        raise ValueError(f"Redirect blocked to unapproved host: {parsed.hostname}")
                    continue

                if resp.status_code == 304 and dest.exists():
                    meta = load_json(meta_path)
                    meta["cache_hit"] = True
                    meta["checked_at"] = utc_now_iso()
                    atomic_write_json(meta_path, meta)
                    return meta

                if resp.status_code == 429 or resp.status_code >= 500:
                    raise requests.HTTPError(f"Transient HTTP {resp.status_code}", response=resp)

                resp.raise_for_status()
                dest.parent.mkdir(parents=True, exist_ok=True)
                with tempfile.NamedTemporaryFile(dir=dest.parent, delete=False) as tmp:
                    total_bytes = 0
                    for chunk in resp.iter_content(chunk_size=65536):
                        if chunk:
                            tmp.write(chunk)
                            total_bytes += len(chunk)
                    tmp_path = pathlib.Path(tmp.name)
                os.replace(tmp_path, dest)

                meta = {
                    "url": redact_url(url),
                    "retrieved_at": utc_now_iso(),
                    "status_code": resp.status_code,
                    "bytes": total_bytes,
                    "sha256": sha256_file(dest),
                    "etag": resp.headers.get("ETag"),
                    "last_modified": resp.headers.get("Last-Modified"),
                    "cache_hit": False,
                }
                atomic_write_json(meta_path, meta)
                return meta
        except Exception as exc:  # noqa: BLE001
            last_err = exc
            if attempt < max_retries:
                time.sleep(min(2**attempt, 8))
            else:
                break

    raise RuntimeError(f"Failed downloading {redact_url(url)} after {max_retries} attempts: {last_err}")


def safe_extract_zip(zip_path: pathlib.Path, extract_dir: pathlib.Path) -> list[pathlib.Path]:
    """Safely extract ZIP rejecting path traversal, symlinks, and zip bombs."""
    extract_dir.mkdir(parents=True, exist_ok=True)
    base = extract_dir.resolve()
    extracted: list[pathlib.Path] = []
    total_size = 0

    with zipfile.ZipFile(zip_path, "r") as zf:
        infos = zf.infolist()
        if len(infos) > MAX_ZIP_ENTRIES:
            raise ValueError(f"ZIP {zip_path.name} has too many entries ({len(infos)})")

        for info in infos:
            # Reject symlinks (Unix mode 0120000 in upper 16 bits)
            unix_mode = (info.external_attr >> 16) & 0o170000
            if unix_mode == 0o120000:
                raise ValueError(f"Refusing to extract symlink from ZIP: {info.filename}")

            total_size += info.file_size
            if total_size > MAX_ZIP_UNCOMPRESSED_BYTES:
                raise ValueError(f"ZIP uncompressed size limit exceeded in {zip_path.name}")

            target = (base / info.filename).resolve()
            if not str(target).startswith(str(base)):
                raise ValueError(f"Path traversal blocked in ZIP entry: {info.filename}")

            if info.is_dir():
                target.mkdir(parents=True, exist_ok=True)
                continue

            target.parent.mkdir(parents=True, exist_ok=True)
            with zf.open(info, "r") as src, target.open("wb") as dst:
                while True:
                    chunk = src.read(65536)
                    if not chunk:
                        break
                    dst.write(chunk)
            extracted.append(target)

    return extracted


def parse_statistical_value(raw_val: Any) -> dict[str, Any]:
    """Parse raw string value preserving censoring (<2.5, <0.1, >99) and exact zero."""
    if raw_val is None or (isinstance(raw_val, float) and math.isnan(raw_val)):
        return {
            "value_numeric": None,
            "value_raw": "",
            "comparator": None,
            "bound_lower": None,
            "bound_upper": None,
            "is_censored": False,
        }

    s = str(raw_val).strip()
    if s == "" or s.lower() in {"na", "nan", "null", "none", "..", "-"}:
        return {
            "value_numeric": None,
            "value_raw": "",
            "comparator": None,
            "bound_lower": None,
            "bound_upper": None,
            "is_censored": False,
        }

    if s.startswith("<="):
        num = float(s[2:].strip())
        return {
            "value_numeric": None,
            "value_raw": s,
            "comparator": "<=",
            "bound_lower": 0.0,
            "bound_upper": num,
            "is_censored": True,
        }
    if s.startswith("<"):
        num = float(s[1:].strip())
        return {
            "value_numeric": None,
            "value_raw": s,
            "comparator": "<",
            "bound_lower": 0.0,
            "bound_upper": num,
            "is_censored": True,
        }
    if s.startswith(">="):
        num = float(s[2:].strip())
        return {
            "value_numeric": None,
            "value_raw": s,
            "comparator": ">=",
            "bound_lower": num,
            "bound_upper": None,
            "is_censored": True,
        }
    if s.startswith(">"):
        num = float(s[1:].strip())
        return {
            "value_numeric": None,
            "value_raw": s,
            "comparator": ">",
            "bound_lower": num,
            "bound_upper": None,
            "is_censored": True,
        }

    num = float(s)
    return {
        "value_numeric": num,
        "value_raw": s,
        "comparator": "=",
        "bound_lower": None,
        "bound_upper": None,
        "is_censored": False,
    }
