"""Comprehensive Python tests for statistical parsing, security, adapters, and real-data integrity."""

from __future__ import annotations

import io
import json
import os
import pathlib
import zipfile

import pandas as pd
import pytest

from pipelines.acquisition.faostat_adapter import authenticate_faostat_api, get_faostat_mode
from pipelines.acquisition.ipc_adapter import check_ipc_access
from pipelines.common import (
    MANIFESTS_DIR,
    PROCESSED_DIR,
    PUBLIC_DATA_DIR,
    parse_statistical_value,
    redact_url,
    safe_extract_zip,
)


def test_parse_statistical_value_censoring_and_exact_zero() -> None:
    lt = parse_statistical_value("<2.5")
    assert lt["value_numeric"] is None
    assert lt["value_raw"] == "<2.5"
    assert lt["comparator"] == "<"
    assert lt["bound_lower"] == 0.0
    assert lt["bound_upper"] == 2.5
    assert lt["is_censored"] is True

    lt_m = parse_statistical_value("<0.1")
    assert lt_m["value_numeric"] is None
    assert lt_m["bound_upper"] == 0.1
    assert lt_m["is_censored"] is True

    zero = parse_statistical_value("0")
    assert zero["value_numeric"] == 0.0
    assert zero["comparator"] == "="
    assert zero["is_censored"] is False

    missing = parse_statistical_value("")
    assert missing["value_numeric"] is None
    assert missing["is_censored"] is False

    normal = parse_statistical_value("11.7")
    assert normal["value_numeric"] == 11.7
    assert normal["is_censored"] is False


def test_redact_url_masks_secrets() -> None:
    raw = "https://api.ipcinfo.org/country?format=json&key=supersecret123&token=abc999"
    redacted = redact_url(raw)
    assert "supersecret123" not in redacted
    assert "abc999" not in redacted
    assert "REDACTED" in redacted
    assert "format=json" in redacted


def test_safe_extract_zip_rejects_path_traversal(tmp_path: pathlib.Path) -> None:
    bad_zip = tmp_path / "bad.zip"
    with zipfile.ZipFile(bad_zip, "w") as zf:
        zf.writestr("../escape.txt", "malicious")
    with pytest.raises(ValueError, match="Path traversal"):
        safe_extract_zip(bad_zip, tmp_path / "out")


def test_safe_extract_zip_allows_clean_archive(tmp_path: pathlib.Path) -> None:
    ok_zip = tmp_path / "ok.zip"
    with zipfile.ZipFile(ok_zip, "w") as zf:
        zf.writestr("subdir/data.csv", "a,b\n1,2\n")
    extracted = safe_extract_zip(ok_zip, tmp_path / "out")
    assert len(extracted) == 1
    assert extracted[0].read_text(encoding="utf-8") == "a,b\n1,2\n"


def test_faostat_mode_fallback_without_credentials(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("FAOSTAT_API_TOKEN", raising=False)
    monkeypatch.delenv("FAOSTAT_API_KEY", raising=False)
    monkeypatch.delenv("FAOSTAT_USERNAME", raising=False)
    monkeypatch.delenv("FAOSTAT_PASSWORD", raising=False)
    monkeypatch.setenv("FAOSTAT_DATA_MODE", "auto")
    mode = get_faostat_mode()
    assert mode["effective_mode"] == "bulk"
    assert mode["has_api_token"] is False
    assert mode["has_login_credentials"] is False

    monkeypatch.setenv("FAOSTAT_DATA_MODE", "api")
    mode_api = get_faostat_mode()
    assert mode_api["effective_mode"] == "bulk_fallback_missing_credentials"


def test_faostat_cognito_login_mode_and_host_guard(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("FAOSTAT_API_TOKEN", raising=False)
    monkeypatch.delenv("FAOSTAT_API_KEY", raising=False)
    monkeypatch.setenv("FAOSTAT_USERNAME", "dev@example.org")
    monkeypatch.setenv("FAOSTAT_PASSWORD", "test-only-placeholder")
    monkeypatch.setenv("FAOSTAT_DATA_MODE", "auto")

    mode = get_faostat_mode()
    assert mode["effective_mode"] == "api_and_bulk"
    assert mode["has_login_credentials"] is True
    # Ensure credentials never appear in metadata dictionary
    assert "dev@example.org" not in json.dumps(mode)
    assert "test-only-placeholder" not in json.dumps(mode)

    # Unapproved host must be blocked before any credential is sent
    tok, meta = authenticate_faostat_api("https://evil.example.com/api/v1/")
    assert tok is None
    assert meta["auth_status"] == "blocked_unapproved_host"

    # Mock successful Cognito login against approved host
    class DummyResp:
        status_code = 200

        def json(self) -> dict[str, object]:
            return {"AuthenticationResult": {"AccessToken": "jwt-sample-token", "ExpiresIn": 3600}}

    import pipelines.acquisition.faostat_adapter as fa_mod

    monkeypatch.setattr(fa_mod.requests, "post", lambda *a, **kw: DummyResp())
    tok_ok, meta_ok = authenticate_faostat_api("https://faostatservices.fao.org/api/v1/")
    assert tok_ok == "jwt-sample-token"
    assert meta_ok["auth_method"] == "cognito_login"
    assert meta_ok["auth_status"] == "ok"
    assert "jwt-sample-token" not in json.dumps(meta_ok)


def test_ipc_adapter_never_fabricates_without_token(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("IPC_API_TOKEN", raising=False)
    res = check_ipc_access()
    assert res["status"] == "auth_required"
    assert res["has_token"] is False
    assert res["analyses_count"] == 0


def test_real_validated_release_integrity() -> None:
    val_path = MANIFESTS_DIR / "validation_report.json"
    manifest_path = PUBLIC_DATA_DIR / "manifest.json"
    assert val_path.exists(), "Validation report must exist after pipeline run"
    assert manifest_path.exists(), "Published manifest.json must exist"

    val = json.loads(val_path.read_text(encoding="utf-8"))
    assert val["overall_status"] == "PASS"
    assert val["blocking_failures"] == 0
    assert val["gates_passed"] == val["gates_total"]

    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    assert manifest["data_mode"] == "real_authoritative_release"
    assert len(manifest["indicator_assets"]) >= 12

    df = pd.read_parquet(PROCESSED_DIR / "canonical_observations.parquet")
    # Italy PoU must be censored (<2.5), never coerced to numeric 2.5 or 0
    ita_pou = df[(df["indicator_id"] == "pou_3yr_pct") & (df["m49"] == "380")].sort_values("period_id").iloc[-1]
    assert ita_pou["status"] == "censored"
    assert pd.isna(ita_pou["value_numeric"])
    assert ita_pou["value_raw"] == "<2.5"

    # India FIES must be suppressed (Flag Q), never coerced to 0
    ind_fies = df[(df["indicator_id"] == "fies_mod_sev_3yr_pct") & (df["m49"] == "356")].sort_values("period_id").iloc[-1]
    assert ind_fies["source_flag"] == "Q"
    assert ind_fies["status"] == "suppressed"
    assert pd.isna(ind_fies["value_numeric"])

    # Burkina Faso & Uganda real values present across PoU, FIES, CoAHD, JME
    for m49 in ("854", "800"):
        for iid in ("pou_3yr_pct", "fies_mod_sev_3yr_pct", "coahd_unaffordability_pct", "jme_stunting_u5_pct"):
            sub = df[(df["indicator_id"] == iid) & (df["m49"] == m49) & (df["value_numeric"].notna())]
            assert len(sub) > 0, f"Expected real observations for {m49} {iid}"
