"""UNICEF/WHO/World Bank Joint Child Malnutrition Estimates (JME) SDMX adapter."""

from __future__ import annotations

from typing import Any

from pipelines.common import RAW_DIR, atomic_write_json, download_stream, utc_now_iso

UNICEF_SDMX_ALLOWED_HOSTS = {"sdmx.data.unicef.org"}
UNICEF_JME_INDICATORS = (
    "NT_ANT_HAZ_NE2_MOD",  # Stunting under 5 (modelled)
    "NT_ANT_WHZ_PO2_MOD",  # Overweight under 5 (modelled)
    "NT_ANT_WHZ_NE2",      # Wasting under 5 (survey)
    "NT_ANT_WHZ_NE3",      # Severe wasting under 5 (survey)
)


def build_jme_sdmx_url(start_year: int = 2000, end_year: int = 2025) -> str:
    ind_expr = "+".join(UNICEF_JME_INDICATORS)
    # Dimensions in UNICEF,NUTRITION,1.0:
    # REF_AREA.INDICATOR.SEX.AGE.WEALTH_QUINTILE.RESIDENCE.MATERNAL_EDU_LVL.HEAD_OF_HOUSE.REPORTING_LVL
    # Restrict disaggregation dimensions to _T (total) for clean canonical national/regional totals.
    return (
        f"https://sdmx.data.unicef.org/ws/public/sdmxapi/rest/data/"
        f"UNICEF,NUTRITION,1.0/.{ind_expr}._T._T._T._T._T._T.?format=csv"
        f"&startPeriod={start_year}&endPeriod={end_year}"
    )


def discover_jme() -> dict[str, Any]:
    url = build_jme_sdmx_url(2024, 2024)
    return {
        "source": "UNICEF_WHO_WB_JME",
        "discovered_at": utc_now_iso(),
        "endpoint": "https://sdmx.data.unicef.org/ws/public/sdmxapi/rest/data/UNICEF,NUTRITION,1.0/",
        "indicators": list(UNICEF_JME_INDICATORS),
        "probe_url": url,
    }


def download_jme(start_year: int = 2000, end_year: int = 2025) -> dict[str, Any]:
    url = build_jme_sdmx_url(start_year, end_year)
    dest = RAW_DIR / "jme" / "unicef_jme_nutrition.csv"
    dl_meta = download_stream(
        url,
        dest,
        allowed_hosts=UNICEF_SDMX_ALLOWED_HOSTS,
        timeout=90,
    )
    receipt = {
        "source": "UNICEF_WHO_WB_JME",
        "retrieved_at": utc_now_iso(),
        "indicators": list(UNICEF_JME_INDICATORS),
        "period_range": f"{start_year}-{end_year}",
        "download_meta": dl_meta,
        "local_file": dest.name,
    }
    atomic_write_json(RAW_DIR / "jme" / "download_receipt.json", receipt)
    return receipt
