#!/usr/bin/env python3
"""Automated statistical integrity gates and raw-to-canonical source reconciliation."""

from __future__ import annotations

import json
import sys
from typing import Any

import pandas as pd

from pipelines.common import (
    CONFIG_DIR,
    MANIFESTS_DIR,
    PROCESSED_DIR,
    RAW_DIR,
    ROOT_DIR,
    atomic_write_json,
    load_json,
    parse_statistical_value,
    utc_now_iso,
)

REQUIRED_COLUMNS = [
    "observation_id", "indicator_id", "source_id", "release_id",
    "source_indicator_code", "source_item_code", "source_element_code",
    "geo_id", "source_geo_code", "m49", "iso3", "boundary_version", "geo_level",
    "period_id", "period_start", "period_end", "period_type", "publication_date",
    "sex", "age_group", "residence", "population_group", "other_dimensions",
    "unit_id", "value_numeric", "value_raw", "comparator", "bound_lower", "bound_upper",
    "status", "source_flag", "method_type", "uncertainty_lower", "uncertainty_upper",
    "uncertainty_level", "population_universe", "source_record_ref", "retrieval_timestamp",
    "transformation_id", "note",
]

SAMPLE_COUNTRIES = [
    ("854", "BFA", 233, "Burkina Faso"),
    ("800", "UGA", 226, "Uganda"),
    ("380", "ITA", 106, "Italy"),
    ("076", "BRA", 21, "Brazil"),
    ("356", "IND", 100, "India"),
    ("001", None, 5000, "World"),
]


def run_reconciliation(df: pd.DataFrame) -> list[dict[str, Any]]:
    """Independently cross-check raw source CSV records against canonical observations."""
    fs_raw = pd.read_csv(RAW_DIR / "faostat" / "FS" / "Food_Security_Data_E_All_Data_(Normalized).csv", low_memory=False)
    fs_raw["Item Code"] = fs_raw["Item Code"].astype(str).str.strip()
    fs_raw["Element Code"] = fs_raw["Element Code"].astype(str).str.strip()

    cahd_raw = pd.read_csv(RAW_DIR / "faostat" / "CAHD" / "Cost_Affordability_Healthy_Diet_(CoAHD)_E_All_Data_(Normalized).csv", low_memory=False)
    cahd_raw["Item Code"] = cahd_raw["Item Code"].astype(str).str.strip()
    cahd_raw["Element Code"] = cahd_raw["Element Code"].astype(str).str.strip()

    jme_raw = pd.read_csv(RAW_DIR / "jme" / "unicef_jme_nutrition.csv", low_memory=False)

    checks: list[dict[str, Any]] = []

    for m49, iso3, fao_code, label in SAMPLE_COUNTRIES:
        # 1. PoU (210041) latest period
        sub_c = df[(df["indicator_id"] == "pou_3yr_pct") & (df["m49"] == m49)].sort_values("period_id")
        if len(sub_c):
            c_row = sub_c.iloc[-1]
            r_match = fs_raw[
                (fs_raw["Area Code"] == fao_code)
                & (fs_raw["Item Code"] == "210041")
                & (fs_raw["Element Code"] == "6121")
                & (fs_raw["Year"].astype(str).str.strip() == str(c_row["period_id"]))
            ]
            raw_val = str(r_match.iloc[0]["Value"]).strip() if len(r_match) and pd.notna(r_match.iloc[0]["Value"]) else ""
            raw_flag = str(r_match.iloc[0]["Flag"]).strip() if len(r_match) and pd.notna(r_match.iloc[0]["Flag"]) else ""
            ok = raw_val == str(c_row["value_raw"]).strip() and raw_flag == str(c_row["source_flag"]).strip()
            checks.append({
                "geography": label,
                "m49": m49,
                "indicator_id": "pou_3yr_pct",
                "period_id": str(c_row["period_id"]),
                "raw_value": raw_val or "(missing)",
                "raw_flag": raw_flag,
                "canonical_value_raw": str(c_row["value_raw"]) or "(missing)",
                "canonical_status": str(c_row["status"]),
                "matched": ok,
            })

        # 2. FIES moderate or severe (210091) latest period
        sub_f = df[(df["indicator_id"] == "fies_mod_sev_3yr_pct") & (df["m49"] == m49)].sort_values("period_id")
        if len(sub_f):
            c_row = sub_f.iloc[-1]
            r_match = fs_raw[
                (fs_raw["Area Code"] == fao_code)
                & (fs_raw["Item Code"] == "210091")
                & (fs_raw["Element Code"] == "6121")
                & (fs_raw["Year"].astype(str).str.strip() == str(c_row["period_id"]))
            ]
            raw_val = str(r_match.iloc[0]["Value"]).strip() if len(r_match) and pd.notna(r_match.iloc[0]["Value"]) else ""
            raw_flag = str(r_match.iloc[0]["Flag"]).strip() if len(r_match) and pd.notna(r_match.iloc[0]["Flag"]) else ""
            ok = raw_val == str(c_row["value_raw"]).strip() and raw_flag == str(c_row["source_flag"]).strip()
            checks.append({
                "geography": label,
                "m49": m49,
                "indicator_id": "fies_mod_sev_3yr_pct",
                "period_id": str(c_row["period_id"]),
                "raw_value": raw_val or "(missing/suppressed)",
                "raw_flag": raw_flag,
                "canonical_value_raw": str(c_row["value_raw"]) or "(missing/suppressed)",
                "canonical_status": str(c_row["status"]),
                "matched": ok,
            })

        # 3. CoAHD Unaffordability (7005) latest observed period
        sub_a = df[(df["indicator_id"] == "coahd_unaffordability_pct") & (df["m49"] == m49) & (df["value_numeric"].notna())].sort_values("period_id")
        if len(sub_a):
            c_row = sub_a.iloc[-1]
            r_match = cahd_raw[
                (cahd_raw["Area Code"] == fao_code)
                & (cahd_raw["Item Code"] == "7005")
                & (cahd_raw["Element Code"] == "6121")
                & (cahd_raw["Year"].astype(str).str.strip() == str(c_row["period_id"]))
            ]
            raw_val = parse_statistical_value(r_match.iloc[0]["Value"])["value_numeric"] if len(r_match) else None
            ok = raw_val is not None and abs(raw_val - float(c_row["value_numeric"])) < 1e-6
            checks.append({
                "geography": label,
                "m49": m49,
                "indicator_id": "coahd_unaffordability_pct",
                "period_id": str(c_row["period_id"]),
                "raw_value": str(raw_val),
                "raw_flag": str(r_match.iloc[0]["Flag"]).strip() if len(r_match) else "",
                "canonical_value_raw": str(c_row["value_raw"]),
                "canonical_status": str(c_row["status"]),
                "matched": ok,
            })

        # 4. UNICEF JME Stunting (NT_ANT_HAZ_NE2_MOD) latest period
        sub_j = df[(df["indicator_id"] == "jme_stunting_u5_pct") & (df["m49"] == m49) & (df["value_numeric"].notna())].sort_values("period_id")
        if len(sub_j):
            c_row = sub_j.iloc[-1]
            ref_area = iso3 if iso3 else "WORLD"
            r_match = jme_raw[
                (jme_raw["REF_AREA"] == ref_area)
                & (jme_raw["INDICATOR"] == "NT_ANT_HAZ_NE2_MOD")
                & (jme_raw["TIME_PERIOD"].astype(str).str.strip() == str(c_row["period_id"]))
            ]
            if len(r_match) == 0 and m49 == "001":
                r_match = jme_raw[
                    (jme_raw["REF_AREA"] == "UNSDG_REGION_GLOBAL")
                    & (jme_raw["INDICATOR"] == "NT_ANT_HAZ_NE2_MOD")
                    & (jme_raw["TIME_PERIOD"].astype(str).str.strip() == str(c_row["period_id"]))
                ]
            raw_val = round(float(r_match.iloc[0]["OBS_VALUE"]), 4) if len(r_match) else None
            ok = raw_val is not None and abs(raw_val - float(c_row["value_numeric"])) < 1e-4
            checks.append({
                "geography": label,
                "m49": m49,
                "indicator_id": "jme_stunting_u5_pct",
                "period_id": str(c_row["period_id"]),
                "raw_value": str(raw_val),
                "raw_flag": "MOD",
                "canonical_value_raw": str(c_row["value_numeric"]),
                "canonical_status": str(c_row["status"]),
                "matched": ok,
            })

    return checks


def validate_canonical() -> dict[str, Any]:
    canonical_path = PROCESSED_DIR / "canonical_observations.parquet"
    if not canonical_path.exists():
        raise FileNotFoundError("Canonical Parquet missing. Run `npm run data:prepare` first.")

    df = pd.read_parquet(canonical_path)
    indicators_cfg = {i["indicator_id"]: i for i in load_json(CONFIG_DIR / "indicators" / "indicators.json")["indicators"]}
    geos = load_json(PROCESSED_DIR / "geographies.json")

    gates: list[dict[str, Any]] = []

    def record_gate(gate_id: str, passed: bool, blocking: bool, details: str, count: int = 0) -> None:
        gates.append({
            "gate_id": gate_id,
            "status": "PASS" if passed else ("FAIL" if blocking else "WARN"),
            "blocking": blocking,
            "violations": count,
            "details": details,
        })

    # 1. Schema completeness
    missing_cols = [c for c in REQUIRED_COLUMNS if c not in df.columns]
    record_gate(
        "schema_completeness",
        len(missing_cols) == 0,
        True,
        "All canonical columns present." if not missing_cols else f"Missing columns: {missing_cols}",
        len(missing_cols),
    )

    # 2. Duplicate canonical keys
    dup_count = int(df["observation_id"].duplicated().sum())
    record_gate(
        "duplicate_canonical_keys",
        dup_count == 0,
        True,
        f"Checked {len(df)} rows; {dup_count} duplicate observation_id keys.",
        dup_count,
    )

    # 3. Valid periods
    bad_periods = df[(df["period_id"].isna()) | (df["period_id"].astype(str).str.strip() == "") | (df["period_start"] > df["period_end"])]
    record_gate(
        "valid_periods",
        len(bad_periods) == 0,
        True,
        f"{len(bad_periods)} invalid period rows found.",
        len(bad_periods),
    )

    # 4. Impossible rates (% indicators must be 0..100)
    pct_ids = [iid for iid, cfg in indicators_cfg.items() if cfg["unit_id"] in {"pct", "pct_u5", "pct_wra"}]
    pct_df = df[df["indicator_id"].isin(pct_ids) & df["value_numeric"].notna()]
    bad_pct = pct_df[(pct_df["value_numeric"] < 0) | (pct_df["value_numeric"] > 100)]
    record_gate(
        "possible_percentage_rates",
        len(bad_pct) == 0,
        True,
        f"Verified {len(pct_df)} percentage observations in [0, 100]; {len(bad_pct)} out-of-range.",
        len(bad_pct),
    )

    # 5. Non-negative counts & costs
    nonneg_ids = [iid for iid, cfg in indicators_cfg.items() if cfg["unit_id"] in {"millions", "millions_u5", "ppp_int_usd_day"}]
    nonneg_df = df[df["indicator_id"].isin(nonneg_ids) & df["value_numeric"].notna()]
    bad_nonneg = nonneg_df[nonneg_df["value_numeric"] < 0]
    record_gate(
        "non_negative_counts_and_costs",
        len(bad_nonneg) == 0,
        True,
        f"Verified {len(nonneg_df)} count/cost observations >= 0; {len(bad_nonneg)} negative.",
        len(bad_nonneg),
    )

    # 6. Censoring integrity (<2.5, <0.1 never coerced to numeric)
    censored_df = df[df["status"] == "censored"]
    bad_censored = censored_df[
        censored_df["value_numeric"].notna()
        | (~censored_df["comparator"].isin(["<", "<=", ">", ">="]))
        | (censored_df["bound_upper"].isna() & censored_df["bound_lower"].isna())
    ]
    record_gate(
        "censoring_integrity",
        len(bad_censored) == 0,
        True,
        f"Verified {len(censored_df)} censored observations retain null value_numeric and explicit comparator/bounds.",
        len(bad_censored),
    )

    # 7. Missing/suppressed flags never coerced to zero
    missing_flags = df[df["source_flag"].isin(["L", "O", "Q", "M"])]
    bad_missing = missing_flags[missing_flags["value_numeric"].notna()]
    record_gate(
        "missing_flags_never_zero",
        len(bad_missing) == 0,
        True,
        f"Verified {len(missing_flags)} missing/suppressed-flagged rows (L/O/Q/M) have null value_numeric.",
        len(bad_missing),
    )

    # 8. Uncertainty bound ordering (within 0.2 rounding tolerance)
    ci_df = df[df["value_numeric"].notna() & df["uncertainty_lower"].notna() & df["uncertainty_upper"].notna()]
    bad_ci = ci_df[
        (ci_df["uncertainty_lower"] > ci_df["value_numeric"] + 0.2)
        | (ci_df["value_numeric"] > ci_df["uncertainty_upper"] + 0.2)
    ]
    record_gate(
        "uncertainty_interval_ordering",
        len(bad_ci) == 0,
        True,
        f"Verified {len(ci_df)} observations with 95% confidence/uncertainty intervals satisfy lower <= estimate <= upper.",
        len(bad_ci),
    )

    # 9. Nested FIES monotonicity (severe <= moderate_or_severe + 0.15)
    f_mod = df[(df["indicator_id"] == "fies_mod_sev_3yr_pct") & df["value_numeric"].notna()][["geo_id", "period_id", "value_numeric"]].rename(columns={"value_numeric": "mod_sev"})
    f_sev = df[(df["indicator_id"] == "fies_sev_3yr_pct") & df["value_numeric"].notna()][["geo_id", "period_id", "value_numeric"]].rename(columns={"value_numeric": "sev"})
    f_join = f_mod.merge(f_sev, on=["geo_id", "period_id"], how="inner")
    bad_fies = f_join[f_join["sev"] > f_join["mod_sev"] + 0.15]
    record_gate(
        "nested_fies_monotonicity",
        len(bad_fies) == 0,
        True,
        f"Checked {len(f_join)} matched FIES pairs; {len(bad_fies)} severe > moderate-or-severe anomalies.",
        len(bad_fies),
    )

    # 10. Single unit per indicator & single coherent CoAHD vintage
    multi_unit = [iid for iid, g in df.groupby("indicator_id") if g["unit_id"].nunique() > 1]
    cahd_releases = df[df["source_id"] == "faostat_cahd"]["release_id"].nunique()
    record_gate(
        "unit_and_vintage_coherence",
        len(multi_unit) == 0 and cahd_releases == 1,
        True,
        f"Indicators with mixed units: {len(multi_unit)}; distinct CoAHD release vintages: {cahd_releases}.",
        len(multi_unit) + (0 if cahd_releases == 1 else 1),
    )

    # 11. Population universe alignment
    jme_bad_age = df[df["indicator_id"].str.startswith("jme_") & (df["age_group"] != "0-59m")]
    wra_bad_age = df[(df["indicator_id"] == "women_anaemia_15_49_pct") & (df["age_group"] != "15-49y")]
    pop_viol = len(jme_bad_age) + len(wra_bad_age)
    record_gate(
        "population_universe_integrity",
        pop_viol == 0,
        True,
        f"Verified child nutrition (0-59m) and women's anaemia (15-49y) universes; {pop_viol} conflicts.",
        pop_viol,
    )

    # 12. No FAOSTAT composite China (351/159) mixed into country records
    comp_china = df[(df["m49"] == "159") | (df["source_geo_code"] == "351")]
    record_gate(
        "no_composite_area_double_count",
        len(comp_china) == 0,
        True,
        f"Confirmed FAOSTAT composite area 351 (M49 159) excluded from country observations ({len(comp_china)} rows).",
        len(comp_china),
    )

    # 13. Independent raw-to-canonical source reconciliation
    recon = run_reconciliation(df)
    recon_failures = [r for r in recon if not r["matched"]]
    record_gate(
        "raw_source_reconciliation",
        len(recon) >= 15 and len(recon_failures) == 0,
        True,
        f"Reconciled {len(recon)} sample observations (BFA, UGA, ITA, BRA, IND, World) against raw CSVs; {len(recon_failures)} discrepancies.",
        len(recon_failures),
    )

    # Coverage summary per indicator
    coverage: list[dict[str, Any]] = []
    total_countries_with_geom = sum(1 for g in geos.values() if g["geo_level"] == "country" and g["has_geometry"])
    for iid, cfg in indicators_cfg.items():
        sub = df[df["indicator_id"] == iid]
        sub_c = sub[sub["geo_level"] == "country"]
        valid_c = sub_c[sub_c["value_numeric"].notna() | (sub_c["status"] == "censored")]
        periods = sorted(sub["period_id"].dropna().unique().tolist())
        latest_p = periods[-1] if periods else None
        latest_countries = int(valid_c[valid_c["period_id"] == latest_p]["geo_id"].nunique()) if latest_p else 0
        coverage.append({
            "indicator_id": iid,
            "source_id": cfg["source_id"],
            "unit_id": cfg["unit_id"],
            "total_rows": int(len(sub)),
            "observed_rows": int(sub["value_numeric"].notna().sum()),
            "censored_rows": int((sub["status"] == "censored").sum()),
            "missing_or_suppressed_rows": int(sub["status"].isin(["missing", "suppressed", "not_collected", "not_applicable"]).sum()),
            "countries_ever_covered": int(valid_c["geo_id"].nunique()),
            "countries_in_latest_period": latest_countries,
            "total_mapped_countries": total_countries_with_geom,
            "period_min": periods[0] if periods else None,
            "period_max": latest_p,
            "period_count": len(periods),
        })

    blocking_failures = [g for g in gates if g["status"] == "FAIL"]
    overall_status = "PASS" if len(blocking_failures) == 0 else "FAIL"

    report = {
        "validated_at": utc_now_iso(),
        "overall_status": overall_status,
        "total_canonical_rows": int(len(df)),
        "gates_passed": sum(1 for g in gates if g["status"] == "PASS"),
        "gates_total": len(gates),
        "blocking_failures": len(blocking_failures),
        "gates": gates,
        "coverage": coverage,
        "reconciliation_sample": recon,
    }

    atomic_write_json(MANIFESTS_DIR / "validation_report.json", report)
    write_markdown_report(report)
    return report


def write_markdown_report(report: dict[str, Any]) -> None:
    lines: list[str] = [
        "# Zero Hunger Explorer — Statistical Data Validation Report",
        "",
        f"**Validated at:** {report['validated_at']}  ",
        f"**Overall gate status:** `{report['overall_status']}` ({report['gates_passed']}/{report['gates_total']} gates passed; {report['blocking_failures']} blocking failures)  ",
        f"**Total canonical observations:** {report['total_canonical_rows']:,}",
        "",
        "## 1. Automated Statistical Integrity Gates",
        "",
        "| Gate ID | Status | Blocking | Violations | Details |",
        "|---|---|---|---:|---|",
    ]
    for g in report["gates"]:
        lines.append(f"| `{g['gate_id']}` | **{g['status']}** | {'Yes' if g['blocking'] else 'No'} | {g['violations']} | {g['details']} |")

    lines.extend([
        "",
        "## 2. Indicator Coverage & Data Quality Profile",
        "",
        "| Indicator ID | Source | Periods | Range | Observed | Censored | Missing/Suppr. | Countries (Ever) | Countries (Latest) |",
        "|---|---|---:|---|---:|---:|---:|---:|---:|",
    ])
    for c in report["coverage"]:
        lines.append(
            f"| `{c['indicator_id']}` | `{c['source_id']}` | {c['period_count']} | {c['period_min']} → {c['period_max']} | "
            f"{c['observed_rows']:,} | {c['censored_rows']:,} | {c['missing_or_suppressed_rows']:,} | "
            f"{c['countries_ever_covered']} | {c['countries_in_latest_period']} |"
        )

    lines.extend([
        "",
        "## 3. Sample Raw-to-Canonical Source Reconciliation",
        "",
        "Representative geographies spanning sub-Saharan Africa, Europe, Latin America, South Asia, and the global aggregate were independently re-read from raw FAOSTAT and UNICEF SDMX files and matched against the canonical Parquet table:",
        "",
        "| Geography | M49 | Indicator | Period | Raw Source Value | Flag | Canonical Value | Status | Match |",
        "|---|---|---|---|---|---|---|---|---|",
    ])
    for r in report["reconciliation_sample"]:
        lines.append(
            f"| {r['geography']} | `{r['m49']}` | `{r['indicator_id']}` | `{r['period_id']}` | "
            f"`{r['raw_value']}` | `{r['raw_flag']}` | `{r['canonical_value_raw']}` | `{r['canonical_status']}` | "
            f"{'PASS' if r['matched'] else 'FAIL'} |"
        )

    lines.extend([
        "",
        "## 4. Documented Caveats & Unresolved External Limitations",
        "",
        "- **Censored values (`<2.5`, `<0.1`, `<0.5`):** Retained verbatim with `value_numeric = null`, explicit comparator/bound, distinct map legend class, and exclusion from exact numerical rankings.",
        "- **Suppressed FIES records (Flag `Q`):** e.g. India and China FIES estimates are suppressed by FAOSTAT (`Flag Q`) and displayed explicitly as suppressed/unavailable, never coerced to zero.",
        "- **JME Child Wasting (`jme_wasting_u5_pct`):** Survey-based indicator with sparse country-years. Never interpolated into annual national trends; cross-country latest-available comparisons explicitly disclose mixed survey years.",
        "- **IPC/CH Acute Food Insecurity:** `api.ipcinfo.org` returns HTTP 401 without an officially issued `IPC_API_TOKEN`. No acute crisis classifications are included or fabricated in this release.",
        "- **Natural Earth 110m Cartography:** Small island developing states (SIDS) and microstates smaller than 110m polygon resolution remain fully accessible in the searchable table, country profile selector, and exports.",
        "",
    ])

    out_md = ROOT_DIR / "docs" / "DATA_VALIDATION_REPORT.md"
    out_md.write_text("\n".join(lines), encoding="utf-8")


def main() -> int:
    report = validate_canonical()
    print(json.dumps({
        "overall_status": report["overall_status"],
        "gates_passed": report["gates_passed"],
        "gates_total": report["gates_total"],
        "total_canonical_rows": report["total_canonical_rows"],
        "reconciliation_checks": len(report["reconciliation_sample"]),
    }, indent=2))
    return 0 if report["overall_status"] == "PASS" else 1


if __name__ == "__main__":
    sys.exit(main())
