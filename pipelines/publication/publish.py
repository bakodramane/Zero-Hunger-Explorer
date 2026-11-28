#!/usr/bin/env python3
"""Publish validated canonical datasets into compact atomic browser-ready JSON assets."""

from __future__ import annotations

import json
import sys
from datetime import datetime, timezone
from typing import Any

import pandas as pd

from pipelines.common import (
    CONFIG_DIR,
    MANIFESTS_DIR,
    PROCESSED_DIR,
    PUBLIC_DATA_DIR,
    atomic_write_json,
    load_json,
    utc_now_iso,
)

KEY_REGIONS_ORDER = [
    "001",  # World
    "002",  # Africa
    "202",  # Sub-Saharan Africa
    "015",  # Northern Africa
    "142",  # Asia
    "034",  # Southern Asia
    "035",  # South-eastern Asia
    "030",  # Eastern Asia
    "145",  # Western Asia
    "419",  # Latin America and the Caribbean
    "021",  # Northern America
    "150",  # Europe
    "009",  # Oceania
    "199",  # LDCs
    "722",  # SIDS
    "904",  # Low-income
    "905",  # Lower-middle-income
    "906",  # Upper-middle-income
    "903",  # High-income
]


def latest_world_obs(df: pd.DataFrame, indicator_id: str) -> dict[str, Any] | None:
    sub = df[(df["indicator_id"] == indicator_id) & (df["m49"] == "001") & (df["value_numeric"].notna())].sort_values("period_id")
    if len(sub) == 0:
        return None
    latest = sub.iloc[-1]
    prev = sub.iloc[-2] if len(sub) >= 2 else None
    earliest = sub.iloc[0]
    return {
        "indicator_id": indicator_id,
        "period_id": str(latest["period_id"]),
        "period_type": str(latest["period_type"]),
        "value": round(float(latest["value_numeric"]), 2),
        "value_raw": str(latest["value_raw"]),
        "unit_id": str(latest["unit_id"]),
        "source_id": str(latest["source_id"]),
        "release_id": str(latest["release_id"]),
        "uncertainty_lower": round(float(latest["uncertainty_lower"]), 2) if pd.notna(latest["uncertainty_lower"]) else None,
        "uncertainty_upper": round(float(latest["uncertainty_upper"]), 2) if pd.notna(latest["uncertainty_upper"]) else None,
        "previous_period_id": str(prev["period_id"]) if prev is not None else None,
        "previous_value": round(float(prev["value_numeric"]), 2) if prev is not None else None,
        "baseline_period_id": str(earliest["period_id"]),
        "baseline_value": round(float(earliest["value_numeric"]), 2),
    }


def build_stories_data(df: pd.DataFrame, geos: dict[str, Any]) -> list[dict[str, Any]]:
    """Compute real-data verified figures backing the 4 curated guided stories."""
    w_pou = latest_world_obs(df, "pou_3yr_pct")
    w_pou_m = latest_world_obs(df, "pou_3yr_millions")
    w_fies = latest_world_obs(df, "fies_mod_sev_3yr_pct")
    w_fies_m = latest_world_obs(df, "fies_mod_sev_3yr_millions")
    w_pua = latest_world_obs(df, "coahd_unaffordability_pct")
    w_nua = latest_world_obs(df, "coahd_unaffordability_millions")
    w_cohd = latest_world_obs(df, "coahd_cost_ppp")
    w_stunt = latest_world_obs(df, "jme_stunting_u5_pct")
    w_over = latest_world_obs(df, "jme_overweight_u5_pct")

    # Helper to grab a regional value for latest common period
    def reg_val(iid: str, m49: str, period: str | None = None) -> dict[str, Any] | None:
        s = df[(df["indicator_id"] == iid) & (df["m49"] == m49) & (df["value_numeric"].notna())].sort_values("period_id")
        if period:
            sp = s[s["period_id"] == period]
            if len(sp):
                s = sp
        if not len(s):
            return None
        row = s.iloc[-1]
        return {"geo_id": m49, "name_en": geos[m49]["name_en"], "name_fr": geos[m49]["name_fr"], "period": str(row["period_id"]), "value": round(float(row["value_numeric"]), 1)}

    # Find real countries where DES adequacy >= 105% YET PoU >= 10% (supply alone != no hunger)
    latest_pou_p = w_pou["period_id"] if w_pou else "2023-2025"
    des_sub = df[(df["indicator_id"] == "des_adequacy_3yr_pct") & (df["geo_level"] == "country") & (df["value_numeric"].notna())]
    latest_des_p = sorted(des_sub["period_id"].unique().tolist())[-1] if len(des_sub) else latest_pou_p
    pou_match = df[(df["indicator_id"] == "pou_3yr_pct") & (df["geo_level"] == "country") & (df["period_id"] == latest_des_p) & (df["value_numeric"].notna())][["m49", "value_numeric"]].rename(columns={"value_numeric": "pou"})
    des_match = des_sub[des_sub["period_id"] == latest_des_p][["m49", "value_numeric"]].rename(columns={"value_numeric": "des"})
    paradox = pou_match.merge(des_match, on="m49")
    paradox_cases = paradox[(paradox["des"] >= 105) & (paradox["pou"] >= 10)].sort_values("pou", ascending=False).head(6)
    paradox_list = [
        {
            "geo_id": r["m49"],
            "name_en": geos[r["m49"]]["name_en"],
            "name_fr": geos[r["m49"]]["name_fr"],
            "des_pct": round(float(r["des"]), 0),
            "pou_pct": round(float(r["pou"]), 1),
            "period": latest_des_p,
        }
        for _, r in paradox_cases.iterrows()
    ]

    # Find real countries with double burden of child malnutrition (stunting >= 15% AND overweight >= 7%)
    stunt_2024 = df[(df["indicator_id"] == "jme_stunting_u5_pct") & (df["geo_level"] == "country") & (df["period_id"] == "2024") & (df["value_numeric"].notna())][["m49", "value_numeric"]].rename(columns={"value_numeric": "stunting"})
    over_2024 = df[(df["indicator_id"] == "jme_overweight_u5_pct") & (df["geo_level"] == "country") & (df["period_id"] == "2024") & (df["value_numeric"].notna())][["m49", "value_numeric"]].rename(columns={"value_numeric": "overweight"})
    double_b = stunt_2024.merge(over_2024, on="m49")
    double_cases = double_b[(double_b["stunting"] >= 15) & (double_b["overweight"] >= 7)].sort_values("overweight", ascending=False).head(6)
    double_list = [
        {
            "geo_id": r["m49"],
            "name_en": geos[r["m49"]]["name_en"],
            "name_fr": geos[r["m49"]]["name_fr"],
            "stunting_pct": round(float(r["stunting"]), 1),
            "overweight_pct": round(float(r["overweight"]), 1),
            "period": "2024",
        }
        for _, r in double_cases.iterrows()
    ]

    return [
        {
            "story_id": "geography_of_chronic_hunger",
            "verified_facts": {
                "world_pou_pct": w_pou,
                "world_pou_millions": w_pou_m,
                "ssa_pou": reg_val("pou_3yr_pct", "202", latest_pou_p),
                "southern_asia_pou": reg_val("pou_3yr_pct", "034", latest_pou_p),
                "lac_pou": reg_val("pou_3yr_pct", "419", latest_pou_p),
                "world_fies_pct": w_fies,
                "world_fies_millions": w_fies_m,
            },
        },
        {
            "story_id": "supply_vs_access",
            "verified_facts": {
                "common_period": latest_des_p,
                "paradox_count": int(len(paradox[(paradox["des"] >= 105) & (paradox["pou"] >= 10)])),
                "total_matched_countries": int(len(paradox)),
                "examples": paradox_list,
            },
        },
        {
            "story_id": "healthy_diet_affordability",
            "verified_facts": {
                "world_pua_pct": w_pua,
                "world_nua_millions": w_nua,
                "world_cohd_ppp": w_cohd,
                "africa_pua": reg_val("coahd_unaffordability_pct", "002", w_pua["period_id"] if w_pua else None),
                "asia_pua": reg_val("coahd_unaffordability_pct", "142", w_pua["period_id"] if w_pua else None),
                "lac_pua": reg_val("coahd_unaffordability_pct", "419", w_pua["period_id"] if w_pua else None),
                "europe_pua": reg_val("coahd_unaffordability_pct", "150", w_pua["period_id"] if w_pua else None),
            },
        },
        {
            "story_id": "child_malnutrition_double_burden",
            "verified_facts": {
                "world_stunting": w_stunt,
                "world_overweight": w_over,
                "double_burden_count": int(len(double_b[(double_b["stunting"] >= 15) & (double_b["overweight"] >= 7)])),
                "total_matched_countries": int(len(double_b)),
                "examples": double_list,
            },
        },
    ]


def main() -> int:
    val_path = MANIFESTS_DIR / "validation_report.json"
    if not val_path.exists():
        raise FileNotFoundError("Run `npm run data:validate` before publishing.")

    val_report = load_json(val_path)
    if val_report.get("overall_status") != "PASS":
        raise RuntimeError(f"Publication blocked: validation status is {val_report.get('overall_status')}.")

    df = pd.read_parquet(PROCESSED_DIR / "canonical_observations.parquet")
    geos = load_json(PROCESSED_DIR / "geographies.json")
    sources_cfg = load_json(CONFIG_DIR / "sources" / "sources.json")["sources"]
    themes_cfg = load_json(CONFIG_DIR / "themes" / "themes.json")["themes"]
    indicators_cfg = load_json(CONFIG_DIR / "indicators" / "indicators.json")["indicators"]
    receipt = load_json(MANIFESTS_DIR / "download_receipt.json")

    release_id = f"v{datetime.now(timezone.utc).strftime('%Y.%m.%d')}"
    rel_dir = PUBLIC_DATA_DIR / "releases" / release_id
    (rel_dir / "indicators").mkdir(parents=True, exist_ok=True)
    (rel_dir / "supplements").mkdir(parents=True, exist_ok=True)

    # 1. Geographies (only include geographies referenced in canonical data or having map geometry)
    referenced_geos = set(df["m49"].unique().tolist())
    pub_geos = {
        m49: g
        for m49, g in geos.items()
        if (m49 in referenced_geos or g.get("has_geometry")) and g.get("geo_level") != "composite_area"
    }
    atomic_write_json(rel_dir / "geographies.json", pub_geos, indent=None)

    # 2. Per-indicator compact payloads
    indicator_index: dict[str, Any] = {}
    for ind in indicators_cfg:
        iid = ind["indicator_id"]
        sub = df[df["indicator_id"] == iid].copy()
        if len(sub) == 0:
            continue

        # Sort periods chronologically
        periods = sorted(sub["period_id"].dropna().unique().tolist())
        # Determine default period: latest period with >= 40 countries observed/censored (or latest available)
        country_sub = sub[sub["geo_level"] == "country"]
        valid_country = country_sub[country_sub["value_numeric"].notna() | (country_sub["status"] == "censored")]
        default_period = periods[-1]
        for p in reversed(periods):
            cnt = int(valid_country[valid_country["period_id"] == p]["m49"].nunique())
            if cnt >= 40 or (iid == "jme_wasting_u5_pct" and cnt >= 10):
                default_period = p
                break

        # Compact observations: by_period[period][m49] = { v, r, s, f, lo?, hi?, n? }
        by_period: dict[str, dict[str, Any]] = {}
        for p, grp in country_sub.groupby("period_id"):
            p_map: dict[str, Any] = {}
            for _, row in grp.iterrows():
                val = round(float(row["value_numeric"]), 3) if pd.notna(row["value_numeric"]) else None
                entry: dict[str, Any] = {
                    "v": val,
                    "r": str(row["value_raw"]),
                    "s": str(row["status"]),
                    "f": str(row["source_flag"]),
                }
                if pd.notna(row["uncertainty_lower"]):
                    entry["lo"] = round(float(row["uncertainty_lower"]), 2)
                if pd.notna(row["uncertainty_upper"]):
                    entry["hi"] = round(float(row["uncertainty_upper"]), 2)
                if row["status"] == "censored" and pd.notna(row["bound_upper"]):
                    entry["bu"] = float(row["bound_upper"])
                if ind["reference_period_type"] == "survey_year" and row["note"]:
                    entry["n"] = str(row["note"])[:120]
                p_map[str(row["m49"])] = entry
            by_period[str(p)] = p_map

        # Also precompute latest-available map for sparse survey indicators (like wasting)
        latest_by_country: dict[str, Any] = {}
        for m49, grp in valid_country.sort_values("period_id").groupby("m49"):
            row = grp.iloc[-1]
            entry = {
                "p": str(row["period_id"]),
                "v": round(float(row["value_numeric"]), 3) if pd.notna(row["value_numeric"]) else None,
                "r": str(row["value_raw"]),
                "s": str(row["status"]),
                "f": str(row["source_flag"]),
            }
            if pd.notna(row["uncertainty_lower"]):
                entry["lo"] = round(float(row["uncertainty_lower"]), 2)
            if pd.notna(row["uncertainty_upper"]):
                entry["hi"] = round(float(row["uncertainty_upper"]), 2)
            if row["note"]:
                entry["n"] = str(row["note"])[:140]
            latest_by_country[str(m49)] = entry

        # Official global & regional time series
        agg_sub = sub[sub["geo_level"].isin(["world", "region"]) & (sub["value_numeric"].notna() | (sub["status"] == "censored"))]
        aggregates: dict[str, list[dict[str, Any]]] = {}
        for m49, grp in agg_sub.sort_values("period_id").groupby("m49"):
            if m49 not in KEY_REGIONS_ORDER:
                continue
            series = []
            for _, row in grp.iterrows():
                pt: dict[str, Any] = {
                    "p": str(row["period_id"]),
                    "v": round(float(row["value_numeric"]), 3) if pd.notna(row["value_numeric"]) else None,
                    "r": str(row["value_raw"]),
                    "s": str(row["status"]),
                    "f": str(row["source_flag"]),
                }
                if pd.notna(row["uncertainty_lower"]):
                    pt["lo"] = round(float(row["uncertainty_lower"]), 2)
                if pd.notna(row["uncertainty_upper"]):
                    pt["hi"] = round(float(row["uncertainty_upper"]), 2)
                series.append(pt)
            aggregates[str(m49)] = series

        payload = {
            "indicator_id": iid,
            "release_id": str(sub["release_id"].iloc[0]),
            "periods": periods,
            "default_period": default_period,
            "country_count_default": int(valid_country[valid_country["period_id"] == default_period]["m49"].nunique()),
            "country_count_ever": int(valid_country["m49"].nunique()),
            "by_period": by_period,
            "latest_by_country": latest_by_country,
            "aggregates": aggregates,
        }
        atomic_write_json(rel_dir / "indicators" / f"{iid}.json", payload, indent=None)
        indicator_index[iid] = {
            "path": f"releases/{release_id}/indicators/{iid}.json",
            "periods": periods,
            "default_period": default_period,
            "country_count_default": payload["country_count_default"],
            "country_count_ever": payload["country_count_ever"],
            "release_id": payload["release_id"],
        }

    # 3. Supplements (CoAHD food groups, FIES sex disagg, Food CPI, Context extra)
    fg_raw = load_json(PROCESSED_DIR / "coahd_food_groups.json")
    fg_by_geo: dict[str, dict[str, dict[str, float]]] = {}
    for item in fg_raw:
        fg_by_geo.setdefault(item["geo_id"], {}).setdefault(item["period_id"], {})[item["food_group"]] = round(float(item["value_ppp"]), 3)
    atomic_write_json(rel_dir / "supplements" / "coahd_food_groups.json", fg_by_geo, indent=None)

    fies_raw = load_json(PROCESSED_DIR / "fies_disagg.json")
    fies_by_geo: dict[str, list[dict[str, Any]]] = {}
    for item in fies_raw:
        fies_by_geo.setdefault(item["geo_id"], []).append(item)
    atomic_write_json(rel_dir / "supplements" / "fies_disagg.json", fies_by_geo, indent=None)

    atomic_write_json(rel_dir / "supplements" / "food_cpi.json", load_json(PROCESSED_DIR / "food_cpi.json"), indent=None)
    atomic_write_json(rel_dir / "supplements" / "context_extra.json", load_json(PROCESSED_DIR / "context_extra.json"), indent=None)

    # 4. Real-data global headlines (each with independent period & release!)
    headlines = {
        "computed_at": utc_now_iso(),
        "pou_pct": latest_world_obs(df, "pou_3yr_pct"),
        "pou_millions": latest_world_obs(df, "pou_3yr_millions"),
        "fies_mod_sev_pct": latest_world_obs(df, "fies_mod_sev_3yr_pct"),
        "fies_mod_sev_millions": latest_world_obs(df, "fies_mod_sev_3yr_millions"),
        "fies_sev_pct": latest_world_obs(df, "fies_sev_3yr_pct"),
        "coahd_pua_pct": latest_world_obs(df, "coahd_unaffordability_pct"),
        "coahd_nua_millions": latest_world_obs(df, "coahd_unaffordability_millions"),
        "coahd_cost_ppp": latest_world_obs(df, "coahd_cost_ppp"),
        "jme_stunting_pct": latest_world_obs(df, "jme_stunting_u5_pct"),
        "jme_stunting_millions": latest_world_obs(df, "jme_stunting_u5_millions"),
        "jme_overweight_pct": latest_world_obs(df, "jme_overweight_u5_pct"),
        "women_anaemia_pct": latest_world_obs(df, "women_anaemia_15_49_pct"),
    }
    atomic_write_json(rel_dir / "headlines.json", headlines)

    # 5. Verified stories data
    stories_data = build_stories_data(df, pub_geos)
    atomic_write_json(rel_dir / "stories_data.json", stories_data)

    # 6. Sources snapshot + validation summary
    retrieved_at = receipt.get("downloaded_at", utc_now_iso())
    enriched_sources = []
    for s in sources_cfg:
        s_copy = dict(s)
        if s["source_id"] in {"faostat_fs", "faostat_cahd", "faostat_cp", "unicef_who_wb_jme"}:
            s_copy["retrieval_timestamp"] = retrieved_at
            s_copy["validation_status"] = "validated_in_release"
        elif s["source_id"] == "ipc_ch_official":
            s_copy["validation_status"] = receipt.get("ipc", {}).get("status", "auth_required")
        enriched_sources.append(s_copy)
    atomic_write_json(rel_dir / "sources_snapshot.json", {"sources": enriched_sources, "ipc_status": receipt.get("ipc", {})})
    atomic_write_json(rel_dir / "validation_summary.json", {
        "validated_at": val_report["validated_at"],
        "overall_status": val_report["overall_status"],
        "gates_passed": val_report["gates_passed"],
        "gates_total": val_report["gates_total"],
        "total_canonical_rows": val_report["total_canonical_rows"],
        "coverage": val_report["coverage"],
    })

    # 7. Atomic manifest pointing to immutable release
    manifest_path = PUBLIC_DATA_DIR / "manifest.json"
    previous_releases: list[str] = []
    if manifest_path.exists():
        old = load_json(manifest_path)
        prev = old.get("active_release")
        previous_releases = old.get("previous_releases", [])
        if prev and prev != release_id and prev not in previous_releases:
            previous_releases = [prev] + previous_releases[:4]

    manifest = {
        "schema_version": "1.0.0",
        "data_mode": "real_authoritative_release",
        "active_release": release_id,
        "published_at": utc_now_iso(),
        "previous_releases": previous_releases,
        "disclaimer": (
            "Independent open-source proof of concept using official FAOSTAT and UNICEF/WHO/World Bank JME public data. "
            "Not an official FAO, UN, UNICEF, WHO, or IPC product."
        ),
        "themes": themes_cfg,
        "indicators": indicators_cfg,
        "indicator_assets": indicator_index,
        "assets": {
            "geographies": f"releases/{release_id}/geographies.json",
            "headlines": f"releases/{release_id}/headlines.json",
            "stories_data": f"releases/{release_id}/stories_data.json",
            "sources": f"releases/{release_id}/sources_snapshot.json",
            "validation": f"releases/{release_id}/validation_summary.json",
            "coahd_food_groups": f"releases/{release_id}/supplements/coahd_food_groups.json",
            "fies_disagg": f"releases/{release_id}/supplements/fies_disagg.json",
            "food_cpi": f"releases/{release_id}/supplements/food_cpi.json",
            "context_extra": f"releases/{release_id}/supplements/context_extra.json",
            "world_map": "maps/world-110m.geojson",
        },
        "ipc_status": receipt.get("ipc", {}),
    }
    atomic_write_json(manifest_path, manifest)
    print(json.dumps({
        "published_release": release_id,
        "indicators_published": len(indicator_index),
        "geographies_published": len(pub_geos),
        "manifest": str(manifest_path),
    }, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
