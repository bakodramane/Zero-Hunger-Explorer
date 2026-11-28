#!/usr/bin/env python3
"""Harmonise FAOSTAT (FS, CAHD, CP) and UNICEF/WHO/World Bank JME into canonical Parquet tables."""

from __future__ import annotations

import json
import pathlib
import re
import sys
from typing import Any

import pandas as pd

from pipelines.common import (
    CONFIG_DIR,
    MANIFESTS_DIR,
    PROCESSED_DIR,
    RAW_DIR,
    atomic_write_json,
    ensure_dirs,
    load_json,
    parse_statistical_value,
    utc_now_iso,
)

# Official regional & global aggregate definitions (EN/FR)
REGION_LABELS_FR: dict[str, str] = {
    "001": "Monde",
    "002": "Afrique",
    "202": "Afrique subsaharienne",
    "015": "Afrique du Nord",
    "014": "Afrique de l'Est",
    "017": "Afrique centrale",
    "018": "Afrique australe",
    "011": "Afrique de l'Ouest",
    "142": "Asie",
    "034": "Asie du Sud",
    "035": "Asie du Sud-Est",
    "030": "Asie de l'Est",
    "143": "Asie centrale",
    "145": "Asie de l'Ouest",
    "419": "Amérique latine et Caraïbes",
    "005": "Amérique du Sud",
    "013": "Amérique centrale",
    "029": "Caraïbes",
    "021": "Amérique du Nord",
    "150": "Europe",
    "009": "Océanie",
    "199": "Pays les moins avancés (PMA)",
    "432": "Pays en développement sans littoral (PDSL)",
    "722": "Petits États insulaires en développement (PEID)",
    "901": "Pays à faible revenu et à déficit vivrier (PFRDV)",
    "903": "Économies à revenu élevé",
    "904": "Économies à faible revenu",
    "905": "Économies à revenu intermédiaire de la tranche inférieure",
    "906": "Économies à revenu intermédiaire de la tranche supérieure",
}

# Mapping UNICEF SDMX aggregate codes to canonical M49 region codes
UNICEF_AGG_TO_M49: dict[str, tuple[str, str]] = {
    "WORLD": ("001", "World"),
    "UNSDG_REGION_GLOBAL": ("001", "World"),
    "UNSDG_SUBSAHARANAFRICA": ("202", "Sub-Saharan Africa"),
    "UNSDG_NORTHERN_AFRICA": ("015", "Northern Africa"),
    "UNSDG_EASTERNAFR": ("014", "Eastern Africa"),
    "UNSDG_MIDDLEAFR": ("017", "Middle Africa"),
    "UNSDG_SOUTHERNAFR": ("018", "Southern Africa"),
    "UNSDG_WESTERNAFR": ("011", "Western Africa"),
    "UNSDG_SOUTHERNASIA": ("034", "Southern Asia"),
    "UNSDG_SOUTHEASTERNASIA": ("035", "South-eastern Asia"),
    "UNSDG_EASTERNASIA": ("030", "Eastern Asia"),
    "UNSDG_CENTRALASIA": ("143", "Central Asia"),
    "UNSDG_WESTERNASIA": ("145", "Western Asia"),
    "UNSDG_LAC": ("419", "Latin America and the Caribbean"),
    "UNSDG_SOUTHAMR": ("005", "South America"),
    "UNSDG_CENTRALAMR": ("013", "Central America"),
    "UNSDG_CARIBBEAN": ("029", "Caribbean"),
    "UNSDG_NORTHERNAMR": ("021", "Northern America"),
    "UNSDG_EUROPE": ("150", "Europe"),
    "UNSDG_OCEANIA": ("009", "Oceania"),
}

FAOSTAT_FLAG_MAP: dict[str, tuple[str, str]] = {
    "A": ("observed", "Official value"),
    "E": ("estimated", "Estimated value"),
    "X": ("external", "Value from external organisation"),
    "L": ("not_collected", "Missing value; data exist but were not collected"),
    "O": ("missing", "Missing value"),
    "Q": ("suppressed", "Missing value; suppressed"),
    "M": ("not_applicable", "Missing value; data cannot exist"),
}

UNICEF_OBS_STATUS_MAP: dict[str, tuple[str, str]] = {
    "": ("estimated", "Modelled JME estimate"),
    "RA": ("observed", "Reanalysed primary survey microdata"),
    "RP": ("observed", "Reported national survey estimate"),
    "ER": ("estimated", "Adjusted / external report"),
    "U": ("low_reliability", "Low reliability survey estimate"),
}

COAH_FOOD_GROUPS: dict[str, str] = {
    "70070": "starchy_staples",
    "70080": "animal_source_foods",
    "70090": "legumes_nuts_seeds",
    "70100": "vegetables",
    "70110": "fruits",
    "70120": "oils_fats",
}

FIES_SEX_ITEMS: dict[str, tuple[str, str]] = {
    "210091F": ("fies_mod_sev_3yr_pct", "female_adult"),
    "210091M": ("fies_mod_sev_3yr_pct", "male_adult"),
    "210401F": ("fies_sev_3yr_pct", "female_adult"),
    "210401M": ("fies_sev_3yr_pct", "male_adult"),
}


def clean_m49(raw: Any) -> str:
    s = str(raw).strip().lstrip("'").strip()
    if s.isdigit():
        return s.zfill(3)
    return s


def parse_period(year_str: str, default_type: str) -> tuple[str, str, str, str]:
    """Return (period_id, period_start, period_end, period_type)."""
    s = str(year_str).strip()
    m_range = re.match(r"^(\d{4})-(\d{4})$", s)
    if m_range:
        y1, y2 = m_range.group(1), m_range.group(2)
        return s, f"{y1}-01-01", f"{y2}-12-31", "3-year average"
    m_ym = re.match(r"^(\d{4})-(\d{2})$", s)
    if m_ym:
        y, mo = m_ym.group(1), m_ym.group(2)
        return s, f"{y}-{mo}-01", f"{y}-{mo}-28", default_type
    m_yr = re.match(r"^(\d{4})$", s)
    if m_yr:
        y = m_yr.group(1)
        return y, f"{y}-01-01", f"{y}-12-31", default_type
    return s, s, s, default_type


def build_geo_crosswalk(
    iso_ref: dict[str, Any],
    fs_areas: pd.DataFrame,
    cahd_areas: pd.DataFrame,
) -> dict[str, dict[str, Any]]:
    """Build canonical geography dictionary indexed by geo_id (M49 3-digit code)."""
    countries_ref = iso_ref["countries"]
    geos: dict[str, dict[str, Any]] = {}

    # Seed from ISO/M49 reference
    for m49, rec in countries_ref.items():
        geos[m49] = {
            "geo_id": m49,
            "m49": m49,
            "iso3": rec["iso3"],
            "faostat_area_code": None,
            "name_en": rec["name_en"],
            "name_fr": rec["name_fr"],
            "geo_level": "country",
            "has_geometry": bool(rec.get("has_geometry", False)),
            "centroid": rec.get("centroid"),
        }

    # Merge FAOSTAT area codes (FS + CAHD)
    all_fao = pd.concat([fs_areas, cahd_areas], ignore_index=True).drop_duplicates(subset=["Area Code"])
    for _, row in all_fao.iterrows():
        area_code = int(row["Area Code"])
        m49 = clean_m49(row["M49 Code"])
        area_name = str(row["Area"]).strip()

        if area_code == 5000 or m49 == "001":
            geo_level = "world"
        elif area_code >= 5000 or area_code == 420:
            geo_level = "region"
        elif area_code == 351:
            # FAOSTAT composite "China" (mainland + HK + Macao + Taiwan) — keep distinct from 156 CHN
            geo_level = "composite_area"
        else:
            geo_level = "country"

        if m49 in geos and geo_level == "country":
            geos[m49]["faostat_area_code"] = area_code
            geos[m49]["faostat_name_en"] = area_name
        else:
            geos[m49] = {
                "geo_id": m49,
                "m49": m49,
                "iso3": geos[m49]["iso3"] if m49 in geos else None,
                "faostat_area_code": area_code,
                "name_en": area_name,
                "name_fr": REGION_LABELS_FR.get(m49, geos[m49]["name_fr"] if m49 in geos else area_name),
                "geo_level": geo_level,
                "has_geometry": bool(geos[m49]["has_geometry"]) if m49 in geos else False,
                "centroid": geos[m49]["centroid"] if m49 in geos else None,
            }

    return geos


def prepare_faostat_fs(
    indicators: list[dict[str, Any]],
    geos: dict[str, dict[str, Any]],
    release_id: str,
    retrieved_at: str,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]], dict[str, Any]]:
    """Transform FAOSTAT FS domain into canonical observations and FIES sex disaggregations."""
    fs_csv = RAW_DIR / "faostat" / "FS" / "Food_Security_Data_E_All_Data_(Normalized).csv"
    df = pd.read_csv(fs_csv, low_memory=False)
    df["Item Code"] = df["Item Code"].astype(str).str.strip()
    df["Element Code"] = df["Element Code"].astype(str).str.strip()
    df["m49"] = df["Area Code (M49)"].apply(clean_m49)

    fs_indicators = [ind for ind in indicators if ind["source_id"] == "faostat_fs"]
    item_to_ind = {str(ind["source_item_code"]): ind for ind in fs_indicators}

    # Build lookup of confidence intervals (61211/61212 for %, 61321/61322 for millions)
    ci_codes = {"61211", "61212", "61321", "61322"}
    ci_df = df[df["Element Code"].isin(ci_codes)].copy()
    ci_lookup: dict[tuple[str, str, str, str], float | None] = {}
    for _, r in ci_df.iterrows():
        parsed = parse_statistical_value(r["Value"])
        ci_lookup[(r["m49"], r["Item Code"], str(r["Year"]).strip(), r["Element Code"])] = parsed["value_numeric"]

    rows: list[dict[str, Any]] = []
    # Main canonical indicators
    target_items = set(item_to_ind.keys())
    sub = df[df["Item Code"].isin(target_items)].copy()

    for _, r in sub.iterrows():
        ind = item_to_ind[r["Item Code"]]
        if r["Element Code"] != str(ind["source_element_code"]):
            continue

        m49 = r["m49"]
        geo = geos.get(m49)
        if not geo:
            continue
        # Skip FAOSTAT composite "China" (351 / 159) from country map to avoid double counting with 156 CHN
        if geo["geo_level"] == "composite_area":
            continue

        parsed = parse_statistical_value(r["Value"])
        flag = str(r["Flag"]).strip() if pd.notna(r["Flag"]) else ""
        flag_status, _ = FAOSTAT_FLAG_MAP.get(flag, ("estimated", flag))
        if parsed["is_censored"]:
            status = "censored"
        elif parsed["value_numeric"] is None:
            status = flag_status if flag_status in {"missing", "suppressed", "not_collected", "not_applicable"} else "missing"
        else:
            status = flag_status

        period_id, p_start, p_end, p_type = parse_period(str(r["Year"]), ind["reference_period_type"])
        yr_str = str(r["Year"]).strip()

        ci_lo = None
        ci_hi = None
        if ind.get("ci_lower_element_code"):
            ci_lo = ci_lookup.get((m49, r["Item Code"], yr_str, str(ind["ci_lower_element_code"])))
        if ind.get("ci_upper_element_code"):
            ci_hi = ci_lookup.get((m49, r["Item Code"], yr_str, str(ind["ci_upper_element_code"])))

        note = str(r["Note"]).strip() if "Note" in r and pd.notna(r["Note"]) else ""

        rows.append({
            "observation_id": f"{ind['indicator_id']}|{m49}|{period_id}|total",
            "indicator_id": ind["indicator_id"],
            "source_id": "faostat_fs",
            "release_id": release_id,
            "source_indicator_code": ind["official_code"],
            "source_item_code": r["Item Code"],
            "source_element_code": r["Element Code"],
            "geo_id": m49,
            "source_geo_code": str(r["Area Code"]),
            "m49": m49,
            "iso3": geo["iso3"],
            "boundary_version": "natural_earth_110m_v2",
            "geo_level": geo["geo_level"],
            "period_id": period_id,
            "period_start": p_start,
            "period_end": p_end,
            "period_type": p_type,
            "publication_date": release_id,
            "sex": "total",
            "age_group": "0-59m" if ind["indicator_id"].startswith("jme_") else ("15-49y" if ind["indicator_id"] == "women_anaemia_15_49_pct" else "total"),
            "residence": "total",
            "population_group": "total",
            "other_dimensions": "",
            "unit_id": ind["unit_id"],
            "value_numeric": parsed["value_numeric"],
            "value_raw": parsed["value_raw"],
            "comparator": parsed["comparator"],
            "bound_lower": parsed["bound_lower"],
            "bound_upper": parsed["bound_upper"],
            "status": status,
            "source_flag": flag,
            "method_type": ind["method_type"],
            "uncertainty_lower": ci_lo,
            "uncertainty_upper": ci_hi,
            "uncertainty_level": "95%" if (ci_lo is not None or ci_hi is not None) else "",
            "numerator": None,
            "denominator": None,
            "population_universe": ind["population_universe"]["en"],
            "source_record_ref": f"FAOSTAT:FS:{r['Area Code']}:{r['Item Code']}:{r['Element Code']}:{yr_str}",
            "retrieval_timestamp": retrieved_at,
            "transformation_id": "canonical_v1",
            "note": note,
        })

    # Extract FIES sex disaggregations (female vs male adult, 3-yr avg)
    fies_disagg: list[dict[str, Any]] = []
    sex_sub = df[df["Item Code"].isin(FIES_SEX_ITEMS.keys()) & (df["Element Code"] == "6121")].copy()
    for _, r in sex_sub.iterrows():
        m49 = r["m49"]
        geo = geos.get(m49)
        if not geo or geo["geo_level"] == "composite_area":
            continue
        parsed = parse_statistical_value(r["Value"])
        if parsed["value_numeric"] is None and not parsed["is_censored"]:
            continue
        ind_id, sex_label = FIES_SEX_ITEMS[r["Item Code"]]
        yr_str = str(r["Year"]).strip()
        fies_disagg.append({
            "indicator_id": ind_id,
            "geo_id": m49,
            "period_id": yr_str,
            "sex": sex_label,
            "value_numeric": parsed["value_numeric"],
            "value_raw": parsed["value_raw"],
            "ci_lower": ci_lookup.get((m49, r["Item Code"], yr_str, "61211")),
            "ci_upper": ci_lookup.get((m49, r["Item Code"], yr_str, "61212")),
            "flag": str(r["Flag"]).strip() if pd.notna(r["Flag"]) else "",
        })

    # Extract contextual cereal import dependency (21035) & DES kcal (22000) for country profiles / stories
    context_extra: dict[str, Any] = {"cereal_import_dep": {}, "des_kcal": {}}
    for item_code, key in (("21035", "cereal_import_dep"), ("22000", "des_kcal")):
        csub = df[(df["Item Code"] == item_code) & (df["Element Code"].isin(["6121", "6128"]))].copy()
        for _, r in csub.iterrows():
            m49 = r["m49"]
            parsed = parse_statistical_value(r["Value"])
            if parsed["value_numeric"] is None:
                continue
            yr_str = str(r["Year"]).strip()
            context_extra[key].setdefault(m49, {})[yr_str] = parsed["value_numeric"]

    return rows, fies_disagg, context_extra


def prepare_faostat_cahd(
    indicators: list[dict[str, Any]],
    geos: dict[str, dict[str, Any]],
    retrieved_at: str,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]], str]:
    """Transform FAOSTAT CAHD domain preserving release vintage & PPP unit separation."""
    cahd_csv = RAW_DIR / "faostat" / "CAHD" / "Cost_Affordability_Healthy_Diet_(CoAHD)_E_All_Data_(Normalized).csv"
    df = pd.read_csv(cahd_csv, low_memory=False)
    df["Item Code"] = df["Item Code"].astype(str).str.strip()
    df["Element Code"] = df["Element Code"].astype(str).str.strip()
    df["m49"] = df["Area Code (M49)"].apply(clean_m49)

    # Select latest coherent release vintage (avoid mixing PPP methodology vintages)
    releases = sorted(df["Release Code"].dropna().astype(str).unique().tolist())
    active_release_code = releases[-1] if releases else "unknown"
    df = df[df["Release Code"].astype(str) == active_release_code].copy()
    release_label = str(df["Release"].iloc[0]) if len(df) else active_release_code
    release_id = f"{active_release_code} ({release_label})"

    cahd_indicators = [ind for ind in indicators if ind["source_id"] == "faostat_cahd"]
    item_to_ind = {str(ind["source_item_code"]): ind for ind in cahd_indicators}

    # For regional aggregates of CoHD cost, FAOSTAT publishes 70043 (weighted average) and 70042 (simple average)
    # whereas country values are 70040. We map 70043 -> coahd_cost_ppp for regions/world ONLY, noting weighted average.
    rows: list[dict[str, Any]] = []
    for _, r in df.iterrows():
        ic = r["Item Code"]
        el = r["Element Code"]
        m49 = r["m49"]
        geo = geos.get(m49)
        if not geo or geo["geo_level"] == "composite_area":
            continue

        ind = item_to_ind.get(ic)
        note_extra = ""
        if ind is None and ic == "70043" and el == "6226" and geo["geo_level"] in {"world", "region"}:
            ind = item_to_ind.get("70040")
            note_extra = "Regional/global population-weighted average (FAOSTAT item 70043)"
        if ind is None or el != str(ind["source_element_code"]):
            continue

        parsed = parse_statistical_value(r["Value"])
        flag = str(r["Flag"]).strip() if pd.notna(r["Flag"]) else ""
        flag_status, _ = FAOSTAT_FLAG_MAP.get(flag, ("estimated", flag))
        if parsed["is_censored"]:
            status = "censored"
        elif parsed["value_numeric"] is None:
            status = flag_status if flag_status in {"missing", "suppressed", "not_collected", "not_applicable"} else "missing"
        else:
            status = flag_status

        period_id, p_start, p_end, p_type = parse_period(str(r["Year"]), ind["reference_period_type"])
        rows.append({
            "observation_id": f"{ind['indicator_id']}|{m49}|{period_id}|total",
            "indicator_id": ind["indicator_id"],
            "source_id": "faostat_cahd",
            "release_id": release_id,
            "source_indicator_code": ic,
            "source_item_code": ic,
            "source_element_code": el,
            "geo_id": m49,
            "source_geo_code": str(r["Area Code"]),
            "m49": m49,
            "iso3": geo["iso3"],
            "boundary_version": "natural_earth_110m_v2",
            "geo_level": geo["geo_level"],
            "period_id": period_id,
            "period_start": p_start,
            "period_end": p_end,
            "period_type": p_type,
            "publication_date": release_id,
            "sex": "total",
            "age_group": "total",
            "residence": "total",
            "population_group": "total",
            "other_dimensions": f"release={active_release_code}",
            "unit_id": ind["unit_id"],
            "value_numeric": parsed["value_numeric"],
            "value_raw": parsed["value_raw"],
            "comparator": parsed["comparator"],
            "bound_lower": parsed["bound_lower"],
            "bound_upper": parsed["bound_upper"],
            "status": status,
            "source_flag": flag,
            "method_type": ind["method_type"],
            "uncertainty_lower": None,
            "uncertainty_upper": None,
            "uncertainty_level": "",
            "numerator": None,
            "denominator": None,
            "population_universe": ind["population_universe"]["en"],
            "source_record_ref": f"FAOSTAT:CAHD:{r['Area Code']}:{ic}:{el}:{period_id}:{active_release_code}",
            "retrieval_timestamp": retrieved_at,
            "transformation_id": "canonical_v1",
            "note": note_extra,
        })

    # Extract 6 food-group daily costs in PPP Int$/person/day
    fg_rows: list[dict[str, Any]] = []
    fg_sub = df[df["Item Code"].isin(COAH_FOOD_GROUPS.keys()) & (df["Element Code"] == "6226")].copy()
    for _, r in fg_sub.iterrows():
        m49 = r["m49"]
        geo = geos.get(m49)
        if not geo or geo["geo_level"] == "composite_area":
            continue
        parsed = parse_statistical_value(r["Value"])
        if parsed["value_numeric"] is None:
            continue
        fg_rows.append({
            "geo_id": m49,
            "period_id": str(r["Year"]).strip(),
            "food_group": COAH_FOOD_GROUPS[r["Item Code"]],
            "value_ppp": parsed["value_numeric"],
        })

    return rows, fg_rows, release_id


def prepare_unicef_jme(
    indicators: list[dict[str, Any]],
    geos: dict[str, dict[str, Any]],
    retrieved_at: str,
) -> list[dict[str, Any]]:
    """Transform official UNICEF/WHO/World Bank JME SDMX CSV into canonical observations."""
    jme_csv = RAW_DIR / "jme" / "unicef_jme_nutrition.csv"
    df = pd.read_csv(jme_csv, low_memory=False)

    # Map ISO3 -> M49
    iso3_to_m49 = {g["iso3"]: m49 for m49, g in geos.items() if g.get("iso3")}
    jme_indicators = [ind for ind in indicators if ind["source_id"] == "unicef_who_wb_jme"]
    code_to_ind = {str(ind["source_item_code"]): ind for ind in jme_indicators}

    # Filter to total population disaggregations only
    for col in ("SEX", "AGE", "WEALTH_QUINTILE", "RESIDENCE", "MATERNAL_EDU_LVL", "HEAD_OF_HOUSE"):
        if col in df.columns:
            df = df[df[col].fillna("_T").astype(str).isin({"_T", "Y0T4", "M0T59"})].copy()

    rows: list[dict[str, Any]] = []
    seen_keys: set[tuple[str, str, str]] = set()

    # Sort so primary/higher-priority records come first if multiple survey entries share same period
    if "DATA_SOURCE_PRIORITY" in df.columns:
        df = df.sort_values(by=["REF_AREA", "INDICATOR", "TIME_PERIOD", "DATA_SOURCE_PRIORITY"])

    for _, r in df.iterrows():
        ind_code = str(r["INDICATOR"]).strip()
        ind = code_to_ind.get(ind_code)
        if not ind:
            continue

        ref_area = str(r["REF_AREA"]).strip()
        m49 = None
        if ref_area in iso3_to_m49:
            m49 = iso3_to_m49[ref_area]
        elif ref_area in UNICEF_AGG_TO_M49:
            m49 = UNICEF_AGG_TO_M49[ref_area][0]
            if m49 not in geos:
                geos[m49] = {
                    "geo_id": m49,
                    "m49": m49,
                    "iso3": None,
                    "faostat_area_code": None,
                    "name_en": UNICEF_AGG_TO_M49[ref_area][1],
                    "name_fr": REGION_LABELS_FR.get(m49, UNICEF_AGG_TO_M49[ref_area][1]),
                    "geo_level": "world" if m49 == "001" else "region",
                    "has_geometry": False,
                    "centroid": None,
                }
        else:
            continue

        geo = geos[m49]
        raw_tp = str(r["TIME_PERIOD"]).strip()
        period_id, p_start, p_end, p_type = parse_period(raw_tp, ind["reference_period_type"])

        # For survey wasting, deduplicate by (indicator, m49, period_id) keeping highest priority
        key = (ind["indicator_id"], m49, period_id)
        if key in seen_keys:
            continue
        seen_keys.add(key)

        parsed = parse_statistical_value(r["OBS_VALUE"])
        if parsed["value_numeric"] is None and not parsed["is_censored"]:
            continue

        obs_status = str(r.get("OBS_STATUS", "")).strip() if pd.notna(r.get("OBS_STATUS")) else ""
        status, status_desc = UNICEF_OBS_STATUS_MAP.get(obs_status, ("observed", obs_status))

        lo = float(r["LOWER_BOUND"]) if pd.notna(r.get("LOWER_BOUND")) and str(r["LOWER_BOUND"]).strip() != "" else None
        hi = float(r["UPPER_BOUND"]) if pd.notna(r.get("UPPER_BOUND")) and str(r["UPPER_BOUND"]).strip() != "" else None
        data_src = str(r.get("DATA_SOURCE", "")).strip() if pd.notna(r.get("DATA_SOURCE")) else ""
        pub_date = str(r.get("PUBLICATION_DATE", "")).strip() if pd.notna(r.get("PUBLICATION_DATE")) else "JME_SDMX_2025_2026"

        rows.append({
            "observation_id": f"{ind['indicator_id']}|{m49}|{period_id}|total",
            "indicator_id": ind["indicator_id"],
            "source_id": "unicef_who_wb_jme",
            "release_id": pub_date or "JME_SDMX_2025_2026",
            "source_indicator_code": ind_code,
            "source_item_code": ind_code,
            "source_element_code": str(r.get("UNIT_MEASURE", "PCNT")).strip(),
            "geo_id": m49,
            "source_geo_code": ref_area,
            "m49": m49,
            "iso3": geo["iso3"],
            "boundary_version": "natural_earth_110m_v2",
            "geo_level": geo["geo_level"],
            "period_id": period_id,
            "period_start": p_start,
            "period_end": p_end,
            "period_type": p_type,
            "publication_date": pub_date or "JME_SDMX_2025_2026",
            "sex": "total",
            "age_group": "0-59m",
            "residence": "total",
            "population_group": "children_under_5",
            "other_dimensions": f"obs_status={obs_status}" if obs_status else "modelled",
            "unit_id": ind["unit_id"],
            "value_numeric": round(parsed["value_numeric"], 4) if parsed["value_numeric"] is not None else None,
            "value_raw": parsed["value_raw"],
            "comparator": parsed["comparator"],
            "bound_lower": parsed["bound_lower"],
            "bound_upper": parsed["bound_upper"],
            "status": status,
            "source_flag": obs_status or "MOD",
            "method_type": ind["method_type"],
            "uncertainty_lower": round(lo, 4) if lo is not None else None,
            "uncertainty_upper": round(hi, 4) if hi is not None else None,
            "uncertainty_level": "95%" if (lo is not None or hi is not None) else "",
            "numerator": None,
            "denominator": None,
            "population_universe": ind["population_universe"]["en"],
            "source_record_ref": f"UNICEF_SDMX:NUTRITION:{ref_area}:{ind_code}:{raw_tp}",
            "retrieval_timestamp": retrieved_at,
            "transformation_id": "canonical_v1",
            "note": data_src or status_desc,
        })

    return rows


def prepare_food_cpi(geos: dict[str, dict[str, Any]]) -> dict[str, list[dict[str, Any]]]:
    """Compute annual mean Food CPI (2015=100) and Food Price Inflation (%) from FAOSTAT CP."""
    cp_csv = RAW_DIR / "faostat" / "CP" / "ConsumerPriceIndices_E_All_Data_(Normalized).csv"
    if not cp_csv.exists():
        return {}
    df = pd.read_csv(cp_csv, low_memory=False)
    df["Item Code"] = df["Item Code"].astype(str).str.strip()
    df["m49"] = df["Area Code (M49)"].apply(clean_m49)
    df["Year"] = pd.to_numeric(df["Year"], errors="coerce")
    df["Value_num"] = pd.to_numeric(df["Value"], errors="coerce")
    df = df[df["Item Code"].isin({"23013", "23014"}) & df["Year"].ge(2015) & df["Value_num"].notna()].copy()

    # Annual average across available months (require >= 6 months for annual average robustness)
    grouped = (
        df.groupby(["m49", "Item Code", "Year"], as_index=False)
        .agg(mean_val=("Value_num", "mean"), months=("Value_num", "count"))
    )
    grouped = grouped[grouped["months"] >= 6]

    out: dict[str, list[dict[str, Any]]] = {}
    for m49, g in grouped.groupby("m49"):
        if m49 not in geos or geos[m49]["geo_level"] != "country":
            continue
        by_year: dict[int, dict[str, Any]] = {}
        for _, r in g.iterrows():
            yr = int(r["Year"])
            entry = by_year.setdefault(yr, {"year": str(yr), "food_cpi_2015": None, "food_inflation_pct": None, "months": int(r["months"])})
            if r["Item Code"] == "23013":
                entry["food_cpi_2015"] = round(float(r["mean_val"]), 2)
            elif r["Item Code"] == "23014":
                entry["food_inflation_pct"] = round(float(r["mean_val"]), 2)
        out[m49] = [by_year[y] for y in sorted(by_year.keys())]
    return out


def main() -> int:
    ensure_dirs()
    iso_ref_path = CONFIG_DIR / "countries" / "iso_m49_reference.json"
    if not iso_ref_path.exists():
        raise FileNotFoundError("Run `npm run data:crosswalk` first to generate config/countries/iso_m49_reference.json")

    iso_ref = load_json(iso_ref_path)
    indicators = load_json(CONFIG_DIR / "indicators" / "indicators.json")["indicators"]
    receipt = load_json(MANIFESTS_DIR / "download_receipt.json")
    retrieved_at = receipt.get("downloaded_at", utc_now_iso())

    fs_areas = pd.read_csv(RAW_DIR / "faostat" / "FS" / "Food_Security_Data_E_AreaCodes.csv")
    cahd_areas = pd.read_csv(RAW_DIR / "faostat" / "CAHD" / "Cost_Affordability_Healthy_Diet_(CoAHD)_E_AreaCodes.csv")
    geos = build_geo_crosswalk(iso_ref, fs_areas, cahd_areas)

    fs_release = receipt["faostat"]["domains"]["FS"]["date_update"][:10]
    print("[1/4] Harmonising FAOSTAT FS (PoU, FIES, DES, Anaemia, Stunting counts)...")
    fs_rows, fies_disagg, context_extra = prepare_faostat_fs(indicators, geos, fs_release, retrieved_at)

    print("[2/4] Harmonising FAOSTAT CAHD (Healthy Diet Cost & Affordability + 6 Food Groups)...")
    cahd_rows, fg_rows, cahd_release = prepare_faostat_cahd(indicators, geos, retrieved_at)

    print("[3/4] Harmonising UNICEF/WHO/World Bank JME (Stunting, Wasting, Overweight)...")
    jme_rows = prepare_unicef_jme(indicators, geos, retrieved_at)

    print("[4/4] Computing FAOSTAT CP national Food CPI annual series...")
    food_cpi = prepare_food_cpi(geos)

    all_rows = fs_rows + cahd_rows + jme_rows
    canonical_df = pd.DataFrame(all_rows)
    # Remove any accidental exact duplicate keys only after flagging — validation gate will strictly check
    canonical_path = PROCESSED_DIR / "canonical_observations.parquet"
    canonical_df.to_parquet(canonical_path, index=False)

    atomic_write_json(PROCESSED_DIR / "geographies.json", geos)
    atomic_write_json(PROCESSED_DIR / "coahd_food_groups.json", fg_rows, indent=None)
    atomic_write_json(PROCESSED_DIR / "fies_disagg.json", fies_disagg, indent=None)
    atomic_write_json(PROCESSED_DIR / "food_cpi.json", food_cpi, indent=None)
    atomic_write_json(PROCESSED_DIR / "context_extra.json", context_extra, indent=None)

    summary = {
        "prepared_at": utc_now_iso(),
        "canonical_rows": len(canonical_df),
        "geographies_count": len(geos),
        "indicators_present": sorted(canonical_df["indicator_id"].unique().tolist()),
        "rows_per_indicator": canonical_df["indicator_id"].value_counts().to_dict(),
        "cahd_release": cahd_release,
        "fs_release": fs_release,
        "food_group_rows": len(fg_rows),
        "fies_disagg_rows": len(fies_disagg),
        "food_cpi_countries": len(food_cpi),
    }
    atomic_write_json(PROCESSED_DIR / "prepare_summary.json", summary)
    print(json.dumps(summary, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
