# Data Ethics, Protection & Governance Framework

## 1. Responsible Communication & Non-Stigmatising Design

- **Dignity First:** Food insecurity and malnutrition statistics represent real people. Zero Hunger Explorer avoids sensationalist imagery, gamified scores, or stigmatising country "league tables".
- **Neutral Person-Centred Language:** All English and French UI strings use official statistical terminology rather than emotive labels.
- **No Unfounded Causal or Predictive Claims:** Cross-indicator scatter plots carry explicit *association is not causation* notices; scenarios are unmistakably flagged as hypothetical accounting identities; no composite vulnerability scores or autonomous famine alerts are generated.

## 2. Statistical Disclosure & Privacy Controls

- **Public Aggregate Data Only:** The public global atlas ingests exclusively published national and regional aggregates from FAOSTAT and UNICEF/WHO/World Bank JME. Zero personal data, microdata, household coordinates, or sensitive conflict/beneficiary locations are stored or transmitted.
- **No Default User Tracking:** The frontend contains zero third-party analytics scripts, cookies, or sign-in requirements.
- **National Subnational Safeguards:** Country observatories using `templates/country_observatory/` must enforce country-specific statistical disclosure rules (`suppressed_small_n`, `suppressed_complementary`) locally via `validate_national.py`, addressing differencing risks before institutional publication approval.

## 3. Institutional Boundaries & Attribution

- Zero Hunger Explorer is an independent Apache-2.0 project and does not use FAO, UN, UNICEF, WHO, WFP, or IPC logos or claim endorsement.
- Any future institutional adoption requires formal cartographic boundary clearance (e.g., UN Geospatial / national mapping agency review) and statistical governance sign-off.
- Data licences (`CC BY-NC-SA 3.0 IGO` for FAOSTAT, `CC BY 3.0 IGO` for UNICEF/JME, Public Domain for Natural Earth) are preserved in `config/sources/sources.json`, `THIRD_PARTY_NOTICES.md`, and the in-app Almanac.
