# Institutional Concept Note: Scaling Open-Source Food Security & Nutrition Observatories

> **Status:** Independent Open-Source Proof of Concept & Technical Proposal. This concept note does **not** represent an official FAO policy, commitment, or approved budget. All staffing and cost figures are explicitly labelled as **indicative planning assumptions** subject to country context and institutional verification.

## 1. The Dissemination Gap

Countries and development partners invest heavily in producing authoritative food security, nutrition, and agricultural statistics — including SDG 2 reporting (PoU, FIES), national household surveys (HIES/EHCVM), child nutrition surveys (DHS/MICS/SMART), and agricultural censuses. Yet dissemination often remains confined to static PDF tables or complex multidimensional query portals that are difficult for policymakers, journalists, subnational planners, and citizens to explore interactively — particularly in countries with constrained IT budgets and low-bandwidth connectivity.

## 2. Target Users & Value Proposition

- **National Statistical Offices (NSOs) & Ministries of Agriculture / Health:** Turnkey, zero-licence-fee static web observatory that publishes approved aggregates with built-in methodological safeguards, confidence intervals, and bilingual/multilingual accessibility.
- **Policymakers & Parliamentarians:** Immediate geographical discovery paired with disciplined indicator separation (chronic hunger vs food access experience vs diet affordability vs child nutrition vs acute crisis).
- **Researchers, Journalists & Educators:** Reproducible deep links, formula-safe CSV downloads with full provenance metadata, release-tied guided stories, and transparent educational scenarios.

## 3. Complementarity with FAO & Partner Ecosystem

Zero Hunger Explorer **complements** rather than competes with official data custodians:
- **FAOSTAT & FAO SDG Portal:** Remain the canonical systems of record; Zero Hunger Explorer consumes their official bulk/API releases and links directly back to them.
- **SOFI (State of Food Security and Nutrition in the World):** Provides authoritative annual narrative synthesis; Zero Hunger Explorer translates underlying series into interactive spatial exploration.
- **GIEWS/FPMA, DIEM & Hand-in-Hand Geospatial Platform:** Provide specialised market-price monitoring, emergency livelihood assessments, and high-resolution geospatial analytics; Zero Hunger Explorer provides a lightweight national dissemination layer adaptable to NSO publishing workflows.
- **IPC / Cadre Harmonisé:** Remain the sole authorities for acute food insecurity classification; Zero Hunger Explorer displays IPC/CH only via authorised official APIs/files in a strictly separated mode.

## 4. Potential FAO Technical Assistance Role

Subject to institutional mandate and partner interest, FAO technical cooperation programmes (e.g., 50x2030, Agrisurvey, FIES technical assistance, SDG 2 capacity development) could leverage this open-source blueprint for:
1. Harmonised open-source dissemination templates aligned with SDMX and UN M49 standards.
2. Joint NSO/ministry workshops integrating FIES, diet affordability, nutrition, and agricultural survey aggregates.
3. Methodological quality assurance checklists (sampling precision, SAE validation, statistical disclosure control).
4. Low-bandwidth static hosting guidance ensuring sustainable country ownership after project completion.

## 5. Pilot Selection Criteria

Candidate pilot countries should ideally exhibit:
1. Active institutional champion (NSO and/or Inter-Ministerial Food Security Observatory) committed to open data dissemination.
2. Recent approved aggregate datasets (e.g., FIES module, national nutrition survey, HIES, or market prices) with official Admin 1/Admin 2 boundaries.
3. Clear national governance sign-off process for statistical disclosure and boundary approval.
4. Sustainable local hosting capacity (static web server, national cloud, or institutional Git hosting).

## 6. Governance, Country Ownership & Risk Management

- **Country Ownership:** All source code is Apache-2.0 open source; countries retain full custody of their data, boundaries, branding, domain, and release approval gates.
- **Mandatory Institutional Review:** Any UN/FAO-branded or national-branded deployment requires formal cartographic/boundary review, statistical clearance, and data-protection verification.
- **Key Risks & Mitigations:**
  - *Misinterpretation across indicators* → Enforced visual palette separation, mandatory caveats, and no composite hunger scores.
  - *Disclosure of small subnational cells* → Local `validate_national.py` blocks unapproved/unsuppressed cells and never transmits microdata externally.
  - *Post-project abandonment* → Static architecture eliminates database/server administration costs; updates require only regenerating CSV/JSON assets via documented scripts.

## 7. Indicative Planning Assumptions (Labelled Estimates — Not Confirmed Budgets)

*The figures below are purely indicative assumptions for scoping a 6-month national pilot and require local validation:*
- **Core Technical Support (indicative):** 0.5 FTE geospatial/frontend engineer + 0.5 FTE food security statistician during initial 3-month setup; 0.1–0.2 FTE NSO data officer for ongoing quarterly/annual updates.
- **Infrastructure Cost (indicative):** Near-zero to minimal (~USD 0–300/year) for static object storage/CDN or existing government web server hosting (no always-on database server required).
- **Capacity Building (indicative):** One 3-day national workshop (15–25 NSO/ministry staff) + bilingual operations manual.

## 8. Monitoring & Evaluation Framework (Privacy-Respecting)

Establish baseline measurements before setting numeric targets; avoid personal user tracking by default:
- **Institutional Adoption:** Number of partner countries deploying and independently publishing ≥ 2 release cycles without external contractor support.
- **Publication Efficiency:** Time and staff-days required from survey sign-off to interactive web release.
- **Statistical Quality:** 100% pass rate on automated validation gates, metadata completeness, and disclosure checks.
- **Usability & Comprehension:** Structured user-testing task success rates (e.g., distinguishing PoU vs FIES, identifying censored `<2.5` values vs zero, exporting evidence CSVs) and low-bandwidth page-load performance.
