#!/usr/bin/env python3
"""Local validation CLI for National Food Security Observatory CSV packages.

Runs strictly locally — never transmits input files to external servers.
Enforces disclosure status, schema compliance, SAE labelling, and precision flags.
"""

from __future__ import annotations

import argparse
import csv
import json
import pathlib
import sys
from typing import Any

REQUIRED_OBS_COLS = [
    "geo_id", "indicator_id", "period_start", "period_end", "value", "unit",
    "sex", "age_group", "residence", "denominator", "estimate_type",
    "standard_error", "ci_lower", "ci_upper", "cv", "unweighted_n",
    "disclosure_status", "source_id", "release_id", "note",
]

REQUIRED_GEO_COLS = ["geo_id", "parent_id", "level", "name_en", "name_fr", "boundary_vintage"]
ALLOWED_DISCLOSURE = {"approved", "suppressed_small_n", "suppressed_complementary", "pending_review"}


def validate_package(obs_csv: pathlib.Path, geo_csv: pathlib.Path, max_cv_warn: float = 20.0) -> dict[str, Any]:
    errors: list[str] = []
    warnings: list[str] = []

    with geo_csv.open("r", encoding="utf-8-sig", newline="") as fh:
        geo_reader = csv.DictReader(fh)
        geo_cols = geo_reader.fieldnames or []
        missing_geo_cols = [c for c in REQUIRED_GEO_COLS if c not in geo_cols]
        if missing_geo_cols:
            errors.append(f"Geography file missing required columns: {missing_geo_cols}")
        geo_ids = {row["geo_id"].strip() for row in geo_reader if row.get("geo_id")}

    approved_rows = 0
    suppressed_rows = 0
    sae_rows = 0
    total_rows = 0

    with obs_csv.open("r", encoding="utf-8-sig", newline="") as fh:
        obs_reader = csv.DictReader(fh)
        obs_cols = obs_reader.fieldnames or []
        missing_obs_cols = [c for c in REQUIRED_OBS_COLS if c not in obs_cols]
        if missing_obs_cols:
            errors.append(f"Observations file missing required columns: {missing_obs_cols}")

        for idx, row in enumerate(obs_reader, start=2):
            total_rows += 1
            gid = (row.get("geo_id") or "").strip()
            if gid not in geo_ids:
                errors.append(f"Line {idx}: unmapped geo_id '{gid}' not present in geographies file.")

            disc = (row.get("disclosure_status") or "").strip()
            val_str = (row.get("value") or "").strip()
            if disc not in ALLOWED_DISCLOSURE:
                errors.append(f"Line {idx}: invalid disclosure_status '{disc}'. Allowed: {sorted(ALLOWED_DISCLOSURE)}")

            if disc.startswith("suppressed") and val_str != "":
                errors.append(f"Line {idx}: suppressed cell MUST have blank value (prevent disclosure leak).")
            if disc == "pending_review":
                errors.append(f"Line {idx}: pending_review row cannot be published until approved.")

            if disc == "approved":
                approved_rows += 1
            elif disc.startswith("suppressed"):
                suppressed_rows += 1

            est_type = (row.get("estimate_type") or "").strip()
            if est_type == "sae_model_based":
                sae_rows += 1
                if not (row.get("ci_lower") and row.get("ci_upper")):
                    warnings.append(f"Line {idx}: SAE model-based estimate should include ci_lower and ci_upper.")

            cv_str = (row.get("cv") or "").strip()
            if cv_str:
                try:
                    cv = float(cv_str)
                    if cv > max_cv_warn:
                        warnings.append(f"Line {idx}: high coefficient of variation (CV={cv}% > {max_cv_warn}%). Review domain precision.")
                except ValueError:
                    errors.append(f"Line {idx}: non-numeric CV '{cv_str}'.")

            if val_str and (row.get("unit") or "").startswith("%"):
                try:
                    v = float(val_str)
                    if v < 0 or v > 100:
                        errors.append(f"Line {idx}: percentage value {v} out of [0, 100].")
                except ValueError:
                    if not val_str.startswith(("<", ">")):
                        errors.append(f"Line {idx}: invalid numeric value '{val_str}'.")

    return {
        "status": "PASS" if not errors else "FAIL",
        "total_rows": total_rows,
        "approved_rows": approved_rows,
        "suppressed_rows": suppressed_rows,
        "sae_model_based_rows": sae_rows,
        "errors": errors,
        "warnings": warnings,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate a National Food Security Observatory CSV package locally.")
    parser.add_argument("--observations", required=True, type=pathlib.Path)
    parser.add_argument("--geographies", required=True, type=pathlib.Path)
    args = parser.parse_args()

    result = validate_package(args.observations, args.geographies)
    print(json.dumps(result, indent=2))
    return 0 if result["status"] == "PASS" else 1


if __name__ == "__main__":
    sys.exit(main())
