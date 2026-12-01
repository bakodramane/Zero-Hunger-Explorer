# Zero Hunger Explorer — Comprehensive Agent Development Mandate

**Repository:** https://github.com/bakodramane/Zero-Hunger-Explorer  
**Product:** Zero Hunger Explorer  
**Reference experience:** https://karpathy.ai/usaciv/  
**Status:** Independent open-source proof of concept; not an official FAO product.  
**Language:** Professional British English; initial interface in English and French.  
**Delivery model:** Phased, real-data-first implementation, with incremental Git commits and verified recovery checkpoints.

## 1. Role and mission

Act as a multidisciplinary team comprising a senior full-stack and geospatial engineer, data engineer, food security and nutrition statistician, agricultural economist, humanitarian information-management specialist, UX and information designer, accessibility specialist, and DevSecOps engineer.

Design, implement, test, document and prepare for deployment **Zero Hunger Explorer**, an immersive interactive global atlas for understanding hunger, food insecurity, malnutrition, food affordability and related vulnerabilities. Work in the specified repository. Deliver working software, not merely a concept, wireframe or architecture proposal.

The application should be useful to policymakers, national statistical offices (NSOs), ministries of agriculture and health, food security observatories, international organisations, development partners, researchers, journalists, educators and the general public. It should demonstrate how open statistical data can be made more engaging and useful for decision-making, particularly in countries with constrained dissemination resources.

## 2. Vision and differentiation

Study the interaction patterns of Andrej Karpathy's USACiv map at https://karpathy.ai/usaciv/. Where accessible, inspect its documentation and appropriately licensed code. Borrow the principles of immersive geographical discovery, thematic layers, contextual panels, guided exploration, visual storytelling and intuitive controls. Create original designs and assets; do not copy proprietary game art or branding.

Build a map-first experience rather than a conventional grid of dashboards. Users should discover where hunger occurs, how it has evolved, what different indicators actually measure, which populations are represented and what complementary evidence may help contextualise the patterns.

Unlike a simple hunger map, the product should support historical and geographical comparisons, documented indicator definitions, data quality and uncertainty, downloadable evidence, food affordability scenarios, and a reusable national-data publication workflow.

Complement existing FAO, WFP, IPC, UNICEF and UN dissemination platforms rather than competing with them as a source of official estimates. Link back to original authoritative sources. No official FAO endorsement, partnership or operational early-warning capability may be claimed without authorisation.

## 3. Repository assessment and operating rules

The repository was observed to be public, with default branch `main`, a README and a licence file. Reconfirm this when starting; it may have changed. Read `AGENTS.md` if present, the existing licence, README, Git status, branches, CI settings and any other instructions. Preserve useful work and the existing licence unless the owner explicitly approves a change. Do not initialise a second Git repository.

Create a feature branch such as `feat/zero-hunger-explorer-mvp` from the current default branch. Do not commit directly to main, force-push, delete branches or merge without approval. Establish `docs/IMPLEMENTATION_PLAN.md`, `docs/PROJECT_STATUS.md`, `docs/DECISIONS.md` and `docs/ARCHITECTURE.md` early.

Identify network restrictions, runtime limits, credential availability (presence only, never values), hosting constraints and source reuse permissions. Document choices and blockers. Implement the smallest end-to-end real-data slice early, then expand. If some datasets are unavailable, continue with independently usable sources. Never present fixture data as real data or claim unexecuted tests succeeded.

## 4. Product scope and delivery priorities

| Priority | Capability | Expected outcome |
|---|---|---|
| P0 — MVP | Chronic hunger, FIES, healthy diet affordability, child nutrition | Real-data global atlas, source-linked profiles, timelines, comparison, bilingual UI and downloads |
| P1 | Acute food insecurity (IPC/CH), food prices, food supply | Separate crisis mode with analysis-period controls and market series, subject to lawful data access |
| P1 | SDG progress, stories and educational scenarios | Transparent progress views, guided exploration and clearly hypothetical scenarios |
| P2 | Agricultural shocks, climate and vulnerability context | Optional spatial overlays and reproducible contextual analyses |
| P2 | National food security observatory toolkit | Configurable national boundaries, approved aggregates, precision and disclosure controls |
| P3 | Optional AI assistant, advanced models and automation | Grounded queries and governed research features, not necessary for basic operation |

Do not let P2/P3 work delay a tested P0 release. Build each module through a shared indicator registry and common UI/data contracts. Unavailable features must be clearly labelled or hidden, not represented by fake values or non-functional controls.

## 5. Authoritative sources and discovery

The URLs below are starting points for source discovery; verify current documentation, download locations, authentication, coverage, licensing and permitted redistribution before implementing. Prefer machine-readable first-party sources, not scraped visualisations. Do not bypass access controls or paywalls.

| Source | Purpose | Starting URL | Priority |
|---|---|---|---|
| FAOSTAT Suite of Food Security Indicators | PoU, FIES, dietary energy and other food security indicators | https://www.fao.org/faostat/en/ | P0 |
| FAOSTAT Cost and Affordability of a Healthy Diet | Cost, unaffordability prevalence and population | https://www.fao.org/faostat/en/ | P0 |
| FAO SDG data portal | Indicator definitions and official series | https://www.fao.org/sustainable-development-goals-data-portal/ | P0 |
| FAOData Explorer | SDMX data and metadata, where supported | https://dataexplorer.fao.org/ | P0/alternative |
| FAO measuring hunger | PoU, FIES and food consumption methodology | https://www.fao.org/measuring-hunger/en/ | P0 |
| SOFI | Authoritative annual report and contextual interpretation | https://www.fao.org/publications/sofi/ | P0 |
| UNICEF/WHO/World Bank JME | Child stunting, wasting and overweight | https://data.unicef.org/resources/dataset/malnutrition-data/ | P0 |
| WHO JME methodology | Definitions, modelling and comparability | https://www.who.int/publications/i/item/9789240100190 | P0 |
| UN SDG metadata and database | SDG definitions, targets and disaggregations | https://unstats.un.org/sdgs/metadata/ ; https://unstats.un.org/sdgs/dataportal | P0/P1 |
| IPC and Cadre Harmonisé (CH) | Published acute food insecurity analyses | https://www.ipcinfo.org/ipc-country-analysis/api | P1 |
| IPC technical manual | Classification methodology | https://www.ipcinfo.org/ipc-manual-interactive/ | P1 |
| FAO GIEWS/FPMA | Domestic market prices and price context | https://www.fao.org/giews/data-tools/en/ | P1 |
| WFP / HDX | Public market price, vulnerability and humanitarian datasets where permitted | https://data.humdata.org/organization/wfp | P1 |
| FAOSTAT Food Balance Sheets and production | Food availability, supply and agricultural output | https://www.fao.org/faostat/en/ | P1 |
| World Bank open data | Poverty, population, economic context, food inflation where available | https://data.worldbank.org/ | P1 |
| UN World Population Prospects | Population denominators, when compatible | https://population.un.org/wpp/ | P1 |
| FAO DIEM | Agricultural livelihoods, shocks and food security assessments | https://data-in-emergencies.fao.org/ | P2 |
| FAO Hand-in-Hand | Geospatial and agricultural context | https://www.fao.org/hih-geospatial-platform/en/ | P2 |
| CHIRPS, Copernicus, NASA | Rainfall, vegetation and drought context | https://www.chc.ucsb.edu/data/chirps ; https://www.copernicus.eu/ ; https://earthdata.nasa.gov/ | P2 |
| National statistical offices / surveys | Approved subnational and subgroup statistics | Country-specific official portals | P2 |

Use the original source for each canonical indicator. Where a series is republished by multiple organisations, select one source and release, and document reconciliation. Do not mix competing releases within a series without explicit versioning. Global SOFI summaries are useful cross-checks, not a substitute for machine-readable source observations. Additional data sources require explicit metadata, licensing and fitness-for-purpose checks.

Maintain a machine-readable source registry with source ID, publisher, URL, data and methodology URLs, access mechanism, licence, attribution, restrictions, update cadence, release identifier, retrieval timestamp, coverage, contact (public institutional only), and validation status. Classify each source as public redistribution permitted, access permitted but redistribution restricted, requires approval, or unavailable. A public web page does not automatically grant redistribution rights.

## 6. FAOSTAT acquisition: bulk first, API enabled

Official entry points to verify:

- https://www.fao.org/faostat/en/#developer-portal
- https://www.fao.org/faostat/en/docs/redoc-static.html
- https://bulks-faostat.fao.org/production/datasets_E.json
- Candidate production API base: `https://faostatservices.fao.org/api/v1/` (confirm against current documentation before use).

Implement `bulk`, `api` and `auto` modes. Use official bulk datasets for historical initial ingestion and large updates; use authenticated API for targeted retrieval, metadata, domain discovery and validation when available. Discover domain, item and element codes and exact parameter names from current documentation/catalogues; do not hardcode guessed IDs. Verify the API authentication scheme, pagination, response format, rate limits and error semantics. Support SDMX acquisition from official services as a separate adapter where useful.

Read credentials from the authorised environment only. Suggested variables: `FAOSTAT_API_TOKEN`, `FAOSTAT_API_KEY` (only if required), `FAOSTAT_API_BASE_URL`, `FAOSTAT_DATA_MODE=auto`, and optional source-specific secrets such as `IPC_API_TOKEN` if officially issued. Adapt to actual source requirements. Provide `.env.example` with placeholders and `.gitignore` exclusions. Never print, commit, expose in client bundles, send to unrelated hosts or package credentials in artifacts. Redact headers and query strings from logs. Restrict credentialed requests to verified source hosts; do not forward authentication on cross-origin redirects. If a secret is exposed, stop affected publishing, notify the owner and recommend rotation.

If authentication is missing, expired or inaccessible, fall back to public FAOSTAT bulk downloads where permitted. If network restrictions block both methods, implement adapters and tests using clearly labelled fixtures, provide a reproducible local ingestion command and do not present the release as real-data ready. Record precise blockers. Do not circumvent network controls.

Implement streaming downloads and extraction, retry/backoff for transient errors and 429, timeouts, cache/ETag or release checks, atomic writes, safe ZIP extraction (path traversal, symlinks, decompression limits), file checksums, schema detection, incremental processing and reproducible snapshots. Download only needed domains. Never load all historical FAOSTAT observations into memory unnecessarily.

## 7. Core statistical indicators and semantics

Build a documented indicator registry. Each entry must contain a stable internal ID, official code and source, English/French labels, short and full definitions, unit, population universe, numerator/denominator where applicable, reference-period type, geographic grain, disaggregation dimensions, method, value domain, rounding rules, uncertainty fields, official thresholds if any, ranking eligibility, allowable transformations, aggregation policy and map style. Display this metadata in the UI and exports.

### 7.1 Chronic hunger — SDG 2.1.1

- Prevalence of undernourishment (PoU, percentage of the relevant population).
- Number of undernourished people (prefer published counts and their precision/units).
- Historical evolution, regional and global estimates, where available.
- Show the actual reference period, including multi-year averages. Do not label a three-year average as an independent annual observation. Overlapping windows are not independent estimates.
- Explain that PoU models habitual dietary energy inadequacy at population level; it is not a count of people identified as hungry, acute starvation or household-level diagnosis.
- Preserve bounded/censored observations such as publisher-specific below-threshold values. Never coerce `<2.5` into an exact 2.5, 0 or 1.25. Retain original text, comparator and numeric bound; use a distinct legend category and exclude from exact rankings/calculations unless an explicit valid interval approach is implemented.

### 7.2 Experience-based food insecurity — SDG 2.1.2

- Moderate or severe food insecurity prevalence and published counts.
- Severe food insecurity prevalence and published counts.
- Sex, age, urban/rural and other approved disaggregations when actually available.
- Explain that FIES measures experiences of constrained food access, not dietary energy intake or anthropometry. Respect individual versus household reference populations, recall period and calibration methodology.
- Severe is a subset of moderate-or-severe; never add both. Derive moderate-only only from compatible, sufficiently precise series and label it as derived.
- Do not calculate official FIES prevalence by simply counting raw survey affirmative responses. National estimates require validated scale calibration/equating, design-based or appropriate model-based estimation and methodological review.

### 7.3 Cost and affordability of a healthy diet (CoAHD)

- Cost of a healthy diet in the published monetary unit (e.g. PPP-adjusted international dollars per person per day, as specified by the release).
- Percentage and number of people unable to afford a healthy diet.
- National and regional trends, where comparable.
- Document PPP reference year, currency basis, food-group requirements, affordability methodology, income/expenditure distribution and non-food needs according to the source.
- Do not equate diet affordability with actual diet consumption, malnutrition or FIES prevalence. Do not mix nominal local currency and PPP-adjusted units.
- Where sources revise PPP bases or methodology, show version breaks and use coherent vintages for trends.

### 7.4 Child nutrition and broader SDG 2.2

Use official JME country, regional and global estimates and their source metadata:

- Stunting among children under five (SDG 2.2.1).
- Wasting and overweight among children under five (SDG 2.2.2).
- Severe wasting if available and appropriately defined.
- Anaemia among women aged 15–49 (SDG 2.2.3), and minimum dietary diversity indicators under the applicable current SDG framework, as an expansion when verified.

Explain that stunting, wasting and overweight capture different anthropometric outcomes and may coexist. Respect ages, reference standards, z-score definitions, modelled versus survey estimates, confidence/uncertainty intervals, survey dates and availability differences. Do not infer wasting trends from sparse surveys by inventing annual estimates. Do not sum child nutrition prevalences to calculate a total malnutrition prevalence. Do not use total national population as the denominator for under-five or women's indicators. Keep acute malnutrition classifications separate from acute food insecurity classifications.

### 7.5 Acute food insecurity — IPC/CH (conditional P1)

Ingest only officially published analysis results from approved APIs, datasets or authorised files. Confirm applicable IPC/CH access and map/data reuse rules. If unavailable, provide source links and a clearly labelled unavailable module, without scraping protected interfaces or reconstructing unofficial classifications.

Support separate **Current** and **Projected** modes; display analysis ID, publication date, validity period, analysis type, geography, analysed population, covered/uncovered areas and source notes. Acute Food Insecurity phases: 1 Minimal/None, 2 Stressed, 3 Crisis, 4 Emergency, 5 Catastrophe/Famine (distinguish household-level Catastrophe and area-level Famine according to official rules). Use the official legend, colour specifications and source classifications. Preserve source-specific CH nomenclature when relevant.

Display counts and shares by phase and phase 3+ only for the analysed population and matching period. Show the exact denominator. Distinguish area phase from household population distribution. An area's phase does not mean everyone in that area is in the same phase. Never infer phase 5/Famine from a generic hunger threshold, from PoU or FIES, from phase 5 household counts alone or from a composite score. Never create IPC classifications or predict a famine independently.

Respect analysis geography versions, partial coverage, excluded populations and assistance annotations. Avoid double counting overlapping assessments and geographic levels. A projection is a published conditional assessment, not an observed outcome. Never roll old classifications forward as current; show expired or historical status and no-analysis coverage explicitly. If IPC and CH data overlap, document precedence and provenance. A global sum of phase 3+ is not a global census of food insecurity; use a published aggregate or label scope precisely and explain coverage.

### 7.6 Food prices and affordability pressure

Use GIEWS/FPMA, WFP/HDX and official national price data as licensing permits. Support commodity, market, market type (retail/wholesale), currency, unit, observation month/date and source filters. Separate domestic market prices from the FAO Food Price Index (international commodity price movements) and national food CPI.

Support nominal series, month-on-month and year-on-year percentage change, and rebased series (e.g. 100 in a user-selected base period). Convert units only through documented exact conversion factors. Compute real prices only with a compatible official deflator. Never compare raw local currency levels across countries. Show gaps, series breaks, market coverage and exchange rate or deflator details. Do not treat market-level prices as representative national prices without an official aggregation method.

SDG 2.c.1 (indicator of food price anomalies) may be shown from official data. Any custom statistical price alert must be labelled as an exploratory calculation, not as an official SDG or GIEWS warning.

### 7.7 Food availability, agriculture and contextual indicators

Use FAOSTAT Food Balance Sheets, agricultural production, trade and suitable open data to show dietary energy supply, protein/fat supply, cereal production and yield, food supply variability, import dependency, poverty, rainfall and other context where available. Food balance sheet supply is apparent availability, not observed individual intake. Distinguish production year, marketing year and calendar year. Do not imply that a country producing enough food necessarily has no hunger.

Climate/shock overlays must use actual spatiotemporal datasets with explicit baseline, spatial resolution and date. Context indicators are not proof of causal drivers; avoid calling a rainfall, poverty or price association a cause unless supported by credible causal evidence. Do not use sensitive conflict-event locations or beneficiary locations without a documented safety review.

## 8. Harmonised data model and provenance

Use separate dimensions for geography, source, indicator, unit, period, subgroup and release. Store observations in a long-form canonical table. At minimum include:

```text
observation_id, indicator_id, source_id, release_id,
source_indicator_code, source_item_code, source_element_code,
geo_id, source_geo_code, m49, iso3, boundary_version, geo_level,
period_id, period_start, period_end, period_type, publication_date,
sex, age_group, residence, population_group, other_dimensions,
unit_id, value_numeric, value_raw, comparator, bound_lower, bound_upper,
status, source_flag, method_type, uncertainty_lower, uncertainty_upper,
uncertainty_level, numerator, denominator, population_universe,
source_record_ref, retrieval_timestamp, transformation_id, note
```

Allow nullable fields where the source does not provide them. Do not manufacture uncertainty intervals or denominators. Retain the original labels and flags. Separate estimate intervals from censoring bounds. Add domain-specific extensions: IPC analysis ID, classification scale, phase, geographic analysis unit, analysed population and current/projected type; market ID, commodity, price type, currency and unit; nutrition survey/model status; PPP version and basis for affordability.

A canonical observation key must include all dimensions necessary to distinguish observations; duplicate-key failures must be resolved before publishing. Use explicit release IDs so old results can be reproduced. Store raw data outside the public application, canonical analytical tables in Parquet/DuckDB and compact partitioned static assets for browser delivery. Prefer lossless numeric processing before display rounding.

Maintain a geographical crosswalk with FAOSTAT area codes, UN M49, ISO codes, source-specific codes and geometry identifiers. Track historical entities and changes to administrative areas. Do not silently map an obsolete entity to a current country, or assume country/territory identifiers always have ISO codes. Distinguish aggregate areas from individual countries. Use official geographical nomenclature where possible. Include a boundaries disclaimer and require institutional geographical review before any FAO-branded adoption.

Use actual period start/end dates or documented period labels. For multi-year averages, preserve start and end years and display them prominently. Do not combine current-year acute analysis, latest available nutrition survey and three-year PoU averages under one misleading year label.

## 9. Statistical integrity: mandatory analytical rules

### 9.1 Data availability and quality

Distinguish exact zero, missing, suppressed, censored, not applicable, not assessed, outside geographic coverage, provisional, estimated, imputed and projected observations. Use source flag dictionaries; do not assign undocumented meanings to codes. The UI must not map no-data locations to zero or the lowest severity category.

Display confidence or uncertainty intervals when published and explain their type. Avoid false decimal precision, especially for estimates rounded by the publisher. Provide a data coverage panel with countries covered, total eligible countries, population coverage when defensibly computable, periods and gaps. Do not describe lack of data as lack of hunger.

### 9.2 Comparisons and rankings

Default to a common reference period for cross-country comparison. A latest-available mode may be offered, but must show actual periods next to every observation and warn about mixed periods. Do not rank unlike definitions, units, population universes or methodologies. Respect source-specific rules for geography and comparability. Exclude non-exact censored values from exact ranks; handle ties and missing values explicitly. Where estimates have uncertainty, warn that small apparent rank differences may not be meaningful. Avoid country league tables that stigmatise populations; present descriptive comparisons and make eligibility visible.

### 9.3 Aggregation and changes

- Prefer published regional/global estimates. When deriving an aggregate, document denominator weights, geographic coverage and missing-data policy; never use an unweighted mean of prevalence rates as a population prevalence.
- Never sum percentages, mix countries with regional aggregates or add overlapping population subgroups.
- Use source-aligned denominators for counts and display derived counts as estimates; do not recalculate a published count from a rounded prevalence when a source count exists.
- Percentage-point change = later prevalence minus earlier prevalence. Relative percentage change = 100 × (later − earlier) / earlier for valid positive baseline. Show both only with clear units. A zero baseline does not yield a finite relative growth rate.
- Do not calculate year-on-year changes across a missing year, inconsistent period lengths, methodology breaks or incomparable population universes. Use actual elapsed time for long-term rates and document overlapping periods.
- Do not claim statistically significant change based solely on observed differences or overlapping confidence intervals. Use an appropriate variance/covariance method and explicitly state assumptions if inference is implemented.
- Do not produce one composite hunger/vulnerability score by adding PoU, FIES, IPC, malnutrition and prices. Optional multi-criteria exploratory indices require a separately documented research methodology, sensitivity analysis and explicit labels; exclude them from MVP.

### 9.4 Data validation gates

Automate checks for schema changes, duplicates, unmapped geographies, invalid periods, impossible rates, unexpected units, invalid negative counts, inconsistent bounds, missing source metadata, age/population universe conflicts, logically inconsistent nested prevalence rates, IPC phase distributions, denominator inconsistencies and stale sources. Use appropriate rounding tolerances. Treat source anomalies as review flags, not automatic grounds to alter official values.

Compare representative raw observations against processed values and official source tables, covering regions, indicators, periods, missing/censored values, zeros and units. Include Burkina Faso, Uganda, Italy, Brazil, India and other diverse examples when data exist. Reconcile selected aggregates with published release summaries. Produce `docs/DATA_VALIDATION_REPORT.md` and machine-readable reports including test counts, sample selection, discrepancies, resolutions and unresolved issues. Block publication on material integrity failures.

## 10. UX and original visual identity

Create a premium, dignified and accessible visual design. The aesthetic should combine an interactive atlas with an educational strategy-map experience, not sensationalise human suffering or gamify deprivation as entertainment. Avoid stereotypical images, dehumanising icons, competitive scores or distressing visual effects. Use neutral, person-centred language throughout.

Suggested palette: warm off-white, deep charcoal/navy, muted earth tones, teal and restrained amber. Use perceptually ordered, colour-vision-friendly scales; reserve IPC official phase colours for the IPC module. Do not use the same colours to imply identical severity thresholds across unrelated indicators. Use original or licensed vector iconography for food, crops, markets, nutrition and water.

Desktop layout: full-width map, compact top bar (search, language, accessibility, help), collapsible theme panel, contextual right-hand country/analysis panel, bottom time navigation, dynamic legend and source/period footer. On mobile, use full-screen map with bottom sheets or a dedicated accessible table view. Ensure controls do not obscure essential geography or legends.

The first screen must load a validated, common-period PoU map or another explicitly selected core indicator with actual data, clear headline figures and dates. Offer guided entry points: Where is chronic hunger most prevalent? How does food insecurity differ from hunger? Can households afford a healthy diet? Where are official acute crises currently assessed? How has child nutrition changed? Headline values must be computed from validated published series or sourced directly, not written as fixed marketing numbers.

## 11. Map engine and visual modes

Implement zoom, pan, reset, search, hover/tap, selection, thematic layers, country highlighting, optional regional grouping, legends, fullscreen, accessible keyboard interaction, map state sharing and map/table synchronisation.

Provide:

1. **Analytical mode:** country-level choropleths for national estimates; administrative boundaries only for actual subnational estimates; sequential or diverging palettes as appropriate; explicit unit, classification thresholds, period and no-data legend.
2. **Human scale mode:** proportional symbols for published people counts, with an explanation of symbol size. Area, not radius, must be proportional to the quantity. Avoid placing individual-level dots on arbitrary locations; decorative symbols must be clearly illustrative and non-identifying.
3. **Context mode:** optional actual gridded or market-level datasets, independently switchable and labelled by resolution and period.
4. **Acute crisis mode:** official IPC/CH analysis polygons and legend, only when authorised data and valid assessment geometry are available.
5. **Comparison mode:** synchronised split-screen maps of two compatible periods or distinct indicators with separate legends. Fixed colour breaks across periods for change comparison unless the user explicitly changes them.

Use MapLibre GL JS and, where beneficial, deck.gl. H3 hexagons are optional for genuine gridded data or purely decorative overview cartography. Do not assign national hunger prevalence to hexagons as though measured locally. Do not randomly distribute affected people to precise locations. Do not interpolate IPC phases across national boundaries or generate subnational estimates from national figures. Keep accessibility and performance ahead of visual effects.

Handle antimeridian, small island states, disputed boundaries, map projection limitations and geographical crosswalk gaps. Offer a searchable table for entities too small to select reliably. Attribute all geographic datasets and avoid unapproved official branding.

## 12. Core application views

### 12.1 Global overview

Display separate headline metrics with independent periods, such as PoU and published number undernourished, moderate/severe food insecurity, healthy-diet unaffordability and child stunting. Do not make a visually misleading composite total. Use cards that open corresponding map layers. Show global/regional trends and explain the difference between percentage and number affected. Provide coverage and source notices.

### 12.2 Country profiles

Selecting a country opens a statistical profile with chronic hunger, FIES, affordability, nutrition and relevant contextual statistics, only where available. Include source, period, unit, status, trend, uncertainty and coverage for each item. Present the latest comparable observation and its previous comparable reference period. Show regional/global benchmarks only when comparable. Include actual IPC/CH assessments and market prices in separately dated sections. Offer a printable/downloadable profile and deep link.

### 12.3 Historical time machine

Use a dynamic period selector determined by each indicator's actual coverage. Support play/pause, speed, previous/next available period, fixed legends and comparison of endpoints. For multi-year periods, display ranges rather than individual years. Do not animate missing periods as measured values. Keep current and projected acute assessments separate and navigate by analysis window rather than a generic annual slider. Honour reduced-motion preference.

### 12.4 Comparative explorer

Compare two to five countries or eligible regions using a shared period, line charts, dot plots, small multiples and accessible tables. Enable absolute counts, prevalence and documented changes as separate views. Display actual periods in latest-available mode. Provide scatter plots of compatible indicators (e.g. diet affordability versus FIES) with sample size, missingness and a clear association-not-causation note. Any correlation must document matching keys, inclusion criteria, sample size, weights if used, transformations and missingness. Do not force a trend line or correlation on an insufficient or incompatible sample.

### 12.5 SDG 2 progress tracker

Support SDG 2.1.1, 2.1.2 and available SDG 2.2 indicators, with official definitions and target language. Add other SDG 2 indicators where verified and relevant. Use published global and regional estimates. Show baseline and latest comparable observations, direction of change, remaining period to 2030 and official target where quantifiable and applicable to the population. Where no numerical country target exists, do not invent one. Any extrapolation must be optional, explicitly illustrative, methodologically documented and not represented as an official forecast or probability of achieving the SDG.

### 12.6 Acute food insecurity observatory

Provide a dedicated route or mode: assessment timeline, current/projected switch, source-reported area phase, distribution of analysed population by phase, count/share in phase 3+, and coverage status. Include links to the original analysis and methodology. Highlight assessment expiry and uncertainty. No app-generated operational warnings, famine determinations or recommendations to allocate humanitarian aid. This is a dissemination and contextual exploration tool, not an operational crisis management system.

### 12.7 Market prices and affordability explorer

Provide market and commodity search, unit/currency-aware time series, rebasing, valid MoM/YoY change and side-by-side comparison. Use market points only at source-provided permissible resolution. Show food CPI and international price indices in separate cards. Add a national CoAHD history and explain why price inflation, diet costs and diet unaffordability differ.

## 13. Educational scenario laboratory

Implement a transparent, optional scenario sandbox. It must never imply a forecast of the number of hungry people or a change in IPC phase without an independently validated model and appropriate approval.

Initial scenario: household food budget pressure. Let baseline food expenditure share be s (0–1), proportional price change p and proportional income change i. Under fixed food quantities and composition, simulated share = s × (1+p)/(1+i), for i > −1 and valid price factor. Show the baseline, scenario value and percentage-point change. If share exceeds 100%, explain that the assumed basket exceeds total available income; do not cap the numerical result silently. Let users edit assumptions; label any default values as hypothetical, not national statistics.

Optional affordability illustration: compare a daily diet cost C and an explicitly defined food budget B, then simulate C' = C(1+p), B' = B(1+i). Show the affordability gap max(0, C'−B') with compatible units and dates. Explain that a single hypothetical budget cannot estimate national unaffordability prevalence, which requires an income/expenditure distribution and validated methodology. Never convert a price shock directly into affected-person counts using an arbitrary elasticity.

Provide formula, units, assumptions, source of any inputs, reset control, accessible labels, bounds validation and export of scenario parameters. Add unit tests for baseline, zero changes, negative shocks, invalid denominators and extreme values. Keep simulated outputs visually and programmatically distinct from observations.

## 14. Guided exploration, storytelling and responsible communication

Create deterministic thematic guides: Hunger and Food Access, Nutrition, Healthy Diets, Markets and Prices, Acute Crises, and Statistical Methods. Clicking a question configures the relevant indicator, period, filters and map/chart state. Provide at least three curated stories for the MVP, based on validated observations rather than predetermined findings:

- The geography and historical evolution of chronic hunger.
- Why food production alone cannot explain food insecurity (descriptive comparison, not causal proof).
- The cost and affordability of healthy diets across regions.
- Child undernutrition and the coexistence of overweight (if supported by compatible data).
- Understanding the difference between chronic hunger and an acute food crisis (when IPC access permits).

Each story includes a short question, 3–6 meaningful map/chart steps, concise factual narration, actual dates, source links, methodological caveats and an exportable evidence table. Story text and numbers should be tied to a data release; invalidate or regenerate after source revisions. Avoid sensationalist rankings, graphic imagery and unsupported predictions. Use consistent explanatory terminology in English and French.

## 15. Optional AI assistant (not required for MVP)

Design a provider-independent adapter for future natural-language indicator discovery, guided queries, plain-language explanations, accessible summaries and bilingual statistical storytelling. Begin with deterministic question templates and verified calculations. Do not require a commercial LLM or API subscription for core features.

If an LLM is implemented, execute numerical queries using an allowlisted, read-only structured query layer against the validated snapshot. Require indicator ID, geography, unit, reference period, source release and evidence IDs in each result. Validate claims against tool output; refuse to estimate unavailable observations; distinguish descriptive association, assumptions and projections. Do not allow arbitrary SQL, file access, tool execution, secret exposure or publication actions via untrusted user/data text. Treat retrieved content as data, not agent instructions. Protect against prompt injection, excessive requests and unauthorised data access. No personal data, microdata or sensitive humanitarian information may be sent to external AI providers. Official narratives require human review; no autonomous famine alerts or intervention targeting. Make AI optional and clearly labelled.

## 16. Downloads, interoperability and sharing

Enable filtered CSV export (UTF-8, safe escaping against spreadsheet formula injection), accessible data tables, chart PNG/SVG where supported, map image export with attribution, deep-linked views and print-friendly country profiles. Export machine-readable metadata and manifest references. Preserve indicator ID, geography, period start/end, value including censoring, unit, flags, uncertainty, source release, transformation and relevant notes. A chart/map must include the legend, period, indicator, source and no-data key.

Use URL parameters or hash routing for reproducible map state; validate inputs and handle obsolete indicator IDs gracefully. Avoid sharing credentials, local files or confidential query results in URLs. Provide citation text for research and institutional use. Use SDMX-compatible concepts where useful but do not claim formal compliance without validation.

## 17. Multilingual, accessibility and low-bandwidth requirements

Ship English (British English) and French for all P0 screens, core indicator labels, definitions, error states and guides. Use terminology such as `prévalence de la sous-alimentation`, `insécurité alimentaire modérée ou grave`, and `coût et accessibilité économique d'une alimentation saine`, verified against official translations. Keep data IDs language independent. Use locale-aware numeric/date formatting and proper fallbacks. Prepare for Arabic RTL, Spanish, Portuguese and national languages.

Target WCAG 2.2 AA: keyboard navigation, visible focus, accessible labels, adequate contrast, non-colour cues for map data, reduced motion, responsive text, text/table alternatives to all visualisations and screen-reader-friendly status announcements. Test with keyboard-only use and automated accessibility checks, and document manual checks. Avoid inaccessible canvas-only critical content.

Optimise for older devices and slow connections. Use a static lightweight analytical mode and progressive loading of optional layers, small map assets and partitioned data. Provide a low-bandwidth mode without heavy map effects. Avoid tracking by default. Do not require sign-in for public data. Target an initial compressed transfer below 2 MB (excluding user-requested layers), LCP around 2.5 seconds under a documented representative test configuration, Lighthouse performance >=85 and accessibility >=95 as engineering goals, not guarantees or proof of WCAG compliance. Report measured results and test conditions.

## 18. Architecture and technology choices

Prefer a static-first, open-source deployment compatible with GitHub Pages, with no always-on backend required. All authenticated retrieval and expensive data processing occur during local/CI builds, not in public browser clients.

| Layer | Recommended stack |
|---|---|
| Frontend | React, TypeScript, Vite |
| Map | MapLibre GL JS; deck.gl only for justified advanced layers |
| Charts | Apache ECharts or a lightweight accessible alternative |
| Styling/state | CSS variables; lightweight state management; design tokens |
| Translation | i18next or equivalent |
| Data acquisition | Python, requests/httpx, typed adapters |
| Processing | Polars, DuckDB, PyArrow/Parquet |
| Geography | GeoJSON/TopoJSON for small layers; PMTiles/vector tiles for larger permitted layers |
| Browser delivery | Versioned JSON or columnar assets, lazy loading, compressed partitioned chunks |
| Validation | pytest, schema validation, deterministic data checks |
| Frontend testing | Vitest, Testing Library, Playwright, axe |
| CI/CD | GitHub Actions; Pages deployment after approval |
| Optional future backend | FastAPI, PostGIS, server-side AI query service |

Choose alternatives only when justified and document decisions. Minimise dependencies and avoid expensive proprietary services. Respect GitHub Pages file, artifact, bandwidth and build limits; design release assets/hosting accordingly, verify current limits. Use a single versioned manifest pointing to immutable assets; publish atomically so no user receives incompatible data/schema versions. Retain a previous validated release for rollback. Public assets contain only data authorised for redistribution. Do not package confidential raw files, credentials or sensitive logs.

Recommended repository structure (adapt as needed):

```text
Zero-Hunger-Explorer/
  .github/workflows/
  config/{sources,indicators,themes,countries}/
  pipelines/{acquisition,transformation,validation,publication}/
  scripts/
  data/{raw,cache,processed,manifests}/
  src/{components,maps,charts,features,pages,services,stores,locales,types,utils}/
  public/{assets,data,maps}/
  tests/{unit,integration,e2e,fixtures}/
  docs/
  AGENTS.md
  README.md
  LICENSE
  SECURITY.md
  CONTRIBUTING.md
  CHANGELOG.md
  .env.example
  .gitignore
```

Keep large raw data/caches out of Git. Pin dependency lockfiles and document supported Python/Node versions. Keep an adapter boundary between sources and the canonical model, a registry-driven UI and reusable geo/metadata/export components. Consider compatibility with AgriWorld's future data contracts and visual conventions only where it reduces maintenance; do not modify the separate AgriWorld repository or create a runtime dependency on it without permission.

## 19. Reproducible commands and data refresh

Provide working commands or clearly documented equivalents:

```bash
npm ci
npm run data:discover
npm run data:download
npm run data:prepare
npm run data:validate
npm run dev
npm run lint
npm run typecheck
npm run test
npm run test:e2e
npm run build
npm run preview
```

Document virtual environment creation, pinned Python requirements, credential setup (placeholders only), source permissions, initial data build and Windows PowerShell/macOS/Linux workflows. Provide a small, clearly labelled test fixture mode and a real-data release mode; do not silently switch a production build to fixture mode.

Create manual and optional scheduled refresh workflows (monthly as a starting point for global indicators; source-appropriate cadence for other modules). Discover source updates, skip unchanged datasets, rebuild affected assets, validate data, compare coverage and release changes, run tests and produce a candidate release. Require human review for material revisions, schema changes, licensing changes and acute-crisis updates. Do not advertise real-time coverage. Show last successful source refresh, actual reference periods and stale status separately. On failure retain the previous validated release and produce a redacted report. Do not schedule paid or externally impactful processes without owner approval.

## 20. Security, data ethics and licensing

Implement least-privilege GitHub Actions permissions, pinned trusted actions/dependencies where feasible, no secret access from untrusted pull requests, dependency auditing, secret scanning, safe file parsing, controlled external requests, input sanitisation, secure handling of map popups/Markdown, appropriate CSP compatible with hosting and reproducible builds. Do not blindly run arbitrary scripts downloaded from sources or force dependency upgrades. Produce a software bill of materials if practical.

Preserve the repository's existing software licence. Data, cartography, third-party icons, fonts and software dependencies have separate terms. Maintain a third-party notices file and data attribution manifest. Verify reuse, modification and redistribution permissions for each dataset, including partner-only humanitarian products; obtain approvals or exclude the dataset if rights are unclear. Avoid FAO, UN, IPC or other agency logos, official endorsement claims and protected marks without permission.

Use public, approved aggregate data only for the public MVP. Do not publish household coordinates, identifiable survey records, beneficiary lists or vulnerable-population microdata. Consider disclosure by differencing, small cell counts, sensitive subgroups, refugee/displacement information and location precision. Do not infer individual hunger from residence or ethnicity. Provide a human review gate for any national subnational or humanitarian release. Document ethical risks, data protection requirements and escalation procedures. Use non-stigmatising language and ensure country comparisons cannot be interpreted as judgments about individuals.

## 21. Country adaptation and FAO capacity development

Design the global application as a foundation for a reusable national food security and nutrition observatory, not a one-off website. Provide a configuration-driven country package that an NSO or ministry can maintain without developing a new application from scratch.

Support approved aggregate data from household income/expenditure and living standards surveys, FIES modules, DHS/MICS and national nutrition surveys, agricultural censuses and surveys, market monitoring systems, administrative sources, national food security assessments and validated small area estimation (SAE) outputs. Do not assume an agricultural census measures hunger; use it as contextual evidence or a frame only, unless an actual validated indicator is collected. Agricultural survey estimates must respect their sampling and estimation domains.

Implement a documented national adapter contract with CSV/Excel import templates, GeoJSON or vector boundary import, administrative hierarchy, official area IDs, reference periods, source flags, units, subgroup categories, sampling precision, disclosure status and metadata. Provide a template such as:

```csv
geo_id,indicator_id,period_start,period_end,value,unit,sex,age_group,residence,denominator,estimate_type,standard_error,ci_lower,ci_upper,cv,unweighted_n,disclosure_status,source_id,release_id,note
```

A separate geography file links area IDs to parent IDs, level, boundary vintage and geometry. The indicator dictionary specifies universe, estimand, weighting/estimation method, precision policy, allowable disaggregations and publication status. Publish only approved cells. A national workflow should support local validation reports, previews, administrative approval and static export; it must not automatically upload private input files to the public repository or third-party services.

For complex survey estimates, use survey weights, design variables, appropriate variance estimators and domains; compute precision from underlying approved analysis processes rather than inventing it. Never map direct estimates below supported domains. SAE results must be clearly labelled model-based and include appropriate uncertainty, model/validation documentation and release approval. Suppression rules must be country-specific and include complementary suppression/differencing risk. No universal sample-size threshold is assumed. Distinguish official national estimates from international harmonised estimates and explain discrepancies.

Country workflow: import approved aggregates and boundaries → validate → configure language, themes and indicators → preview with statistical/ethics review → obtain national publication approval → deploy on country-controlled infrastructure → update and archive releases. Provide a small synthetic training example, clearly separated from public real data, and a real public country pilot only if licensing, geography, national interest and data availability permit.

Produce `docs/COUNTRY_ADAPTATION.md`, template files, data dictionary, validation checklist, deployment instructions and a short training agenda. Explain potential FAO support: harmonised dissemination templates; technical assistance for FIES and SDG reporting; integration of agricultural statistics with food security evidence; workshops for NSOs, ministries and observatories; low-bandwidth hosting guidance; methodological quality assurance; country ownership and sustainable maintenance. Position alongside FAOSTAT, SOFI, GIEWS, DIEM, Hand-in-Hand and relevant national programmes, without claiming official endorsement or substituting for IPC/CH operational analysis.

## 22. Testing and acceptance evidence

Data tests: parsing raw/bulk/API/SDMX responses; missing/censored values; all flag types; exact zero; multi-year periods; geographic crosswalk and aggregates; nested FIES categories; unit conversion and PPP/currency incompatibility; JME age denominators; uncertainty; IPC current vs projected, expired analysis, phase distributions and partial coverage; price change gaps; scenario edge cases; duplicate keys and schema drift. Use fixtures for reproducible tests plus independent checks against actual source records. Do not silently skip critical validation failures.

Frontend tests: load a real-data release; country/indicator search; map selection; legend and tooltip; missing/censored status; period selector; comparison and rankings; data downloads; locale switching; deep links; mobile bottom sheets; keyboard navigation; reduced motion; loading and failure recovery; no secrets in browser assets. Test that unauthorised or unavailable IPC layers cannot present fabricated classifications. Test scenarios separately from real observations.

Run Playwright in Chromium and Firefox where supported, desktop and mobile viewports, and test the GitHub Pages base path and static routing. Capture major view screenshots at desktop and mobile sizes. Test a slow connection and data request failure. Run automated accessibility and dependency/security checks. Report actual results, commands, failures/skips and limitations. A test fixture run is not evidence of real-source integration.

User acceptance tasks: find PoU for a country and period; explain how PoU differs from FIES; compare two countries in a common period; locate the unit/definition/source; distinguish missing from zero; interpret an unaffordability estimate; download the evidence; identify whether an IPC view is projected or current (if available). Evaluate time, task success and comprehension; do not fabricate participant results. Provide a protocol for future testing with statisticians, policymakers and non-specialists.

## 23. Implementation phases and gates

| Phase | Work | Exit evidence |
|---|---|---|
| 0 | Repo assessment, source discovery, licence review, architecture and branch | Plan, source registry, decision log, initial commit |
| 1 | Real FAOSTAT bulk/API adapter, JME ingestion, canonical data, geographies | Validated snapshot and manifest; sample source reconciliation |
| 2 | Map-first UI, PoU and FIES, selection, period controls and metadata | Functional real-data vertical slice, screenshots, tests |
| 3 | CoAHD, nutrition, profiles, comparison, downloads, EN/FR | Four P0 themes operational, responsive and verified |
| 4 | Storytelling, SDG tracker, educational scenario and accessibility | At least three verified stories, scenario tests, audit results |
| 5 | IPC/CH and market price modules where authorised; contextual layers | Separate semantics, verified permissions, no fake coverage |
| 6 | Country adapter, training materials, data refresh and release hardening | Country templates, CI, documentation, security and release candidate |

Complete phases in order where dependencies require it; make an end-to-end slice usable before expanding. For each phase maintain a checklist marked implemented/tested/blocked/deferred with actual evidence and commit IDs. If the execution environment limits the session, deliver the most complete functional subset, preserve work and state the precise next steps. Never mark the MVP production-ready if P0 source data are absent or statistical validation fails.

## 24. Minimum MVP acceptance criteria

- [ ] Working responsive public-facing world map with real validated data, not simulated observations.
- [ ] Four substantive P0 modules: PoU, FIES, healthy-diet cost/affordability and child nutrition, each with usable source data and metadata.
- [ ] Common-period selection, historical exploration where supported, and explicit actual period labels.
- [ ] Country profiles, two-country comparison, trends, eligible rankings and CSV export.
- [ ] Clear units, flags, uncertainty where available, denominators/population universes and source/release information.
- [ ] Correct handling of zero, missing, censored values, geographic aggregates and incompatible periods.
- [ ] English/French interface and definitions; accessible non-map alternatives and mobile support.
- [ ] At least three source-verified guided stories and one clearly hypothetical tested scenario (Phase 4 release enhancement).
- [ ] Reproducible real-data build using official bulk/API acquisition and JME source data; secrets excluded.
- [ ] Statistical validation report, unit/integration/browser tests, successful production build and documented deployment workflow.
- [ ] Data licensing/attribution checks completed; no unsupported official affiliation claims.
- [ ] Incremental commits, recoverable work and pull request ready for review if permitted.

IPC/CH and market data are conditional expansion features, not a reason to fake or delay the validated P0 core. Do not advertise them as operational unless actually implemented and authorised. Record all deferred work in the roadmap.

## 25. Git workflow, resilience and pull request

At each meaningful milestone: run relevant tests; update `docs/PROJECT_STATUS.md`; inspect diff and status; scan for credentials, sensitive data and large files; commit with a clear message; push the feature branch where authorised; verify remote branch SHA (for example `git ls-remote --heads origin <branch>`). Keep exact SHAs and test outcomes in the status file. Avoid a single long uncommitted implementation session. Preserve work even when a later phase is blocked.

Suggested commit sequence:

```text
chore: initialise zero hunger explorer architecture
feat: add FAOSTAT and JME source adapters
feat: harmonise and validate food security statistics
feat: implement real-data global hunger map
feat: add food insecurity and nutrition profiles
feat: add affordability and comparison tools
feat: implement bilingual guided exploration and exports
test: verify statistical integrity and browser workflows
docs: add country adaptation and deployment guidance
```

Do not rewrite unrelated history, force-push, change repository visibility, modify secrets or deploy public changes without required permission. If push fails, preserve local commits, record exact hashes and remote failure, create a Git bundle or patch and recoverable source archive if supported, exclude credentials and prohibited data, and verify artifact existence. Do not claim remote preservation unless verified. Open a PR against main when a coherent release is ready, include change summary, screenshots, data coverage, validation/tests, known limitations, security/licensing notes and deployment steps. Leave merging and public release approval to the owner.

## 26. Documentation and institutional concept note

Required files (combine only if equally discoverable):

- `README.md` — mission, independent-project disclaimer, screenshots, quick start and data credits.
- `AGENTS.md` — repository development, validation, security and Git checkpoint rules (preserve existing instructions if present).
- `docs/IMPLEMENTATION_PLAN.md`, `docs/PROJECT_STATUS.md`, `docs/DECISIONS.md`, `docs/ROADMAP.md`.
- `docs/ARCHITECTURE.md` — data flow, source adapters, UI, release and deployment architecture.
- `docs/DATA_SOURCES.md`, `docs/DATA_DICTIONARY.md`, `docs/METHODOLOGY.md`, `docs/DATA_VALIDATION_REPORT.md` — sources, licences, indicator definitions, formulas, data caveats and test evidence.
- `docs/USER_GUIDE.md`, `docs/DEVELOPER_GUIDE.md`, `docs/DEPLOYMENT.md` — use, extension, recovery and update procedures.
- `docs/COUNTRY_ADAPTATION.md`, `docs/FAO_CONCEPT_NOTE.md`, `docs/ETHICS_AND_GOVERNANCE.md` — national capacity development and responsible dissemination.
- `SECURITY.md`, `CONTRIBUTING.md`, `CHANGELOG.md`, third-party notices and data manifest.

The FAO concept note should address the dissemination gap; target users; innovation relative to existing FAO and partner tools; links with SDG 2, SOFI, FIES, national food security and agricultural statistics systems; reusable toolkit; pilot selection criteria; governance, institutional review and country ownership; indicative staffing/cost assumptions (labelled, not invented as confirmed); training and maintenance; scalability; risks; and evaluation. Possible indicators: country adoption and independent update rates, time/cost to publish, completeness of metadata, data quality gate pass rate, low-bandwidth performance, user task success, comprehension of indicator differences, downloads and documented evidence of policy/research use. Establish baselines before setting numeric institutional targets. Avoid collecting personal analytics by default.

## 27. Final deliverables and report

Deliver functional source code, validated data pipeline and release assets, interactive atlas, country profiles, comparisons, timelines, bilingual UI, exports, guided stories and scenario as applicable, source registry and metadata, automated tests, documentation, country adapter and templates, CI/CD workflows, security/accessibility/performance reports, screenshots and a recoverable feature branch/PR. Prepare a versioned candidate such as `v0.1.0` only after relevant gates pass. Do not publish a release without approval.

Final report must include:

1. Executive summary and actual features implemented (and deferred).
2. Sources, licences, actual reference periods, observation counts, number of covered countries/territories and data coverage per indicator.
3. Acquisition modes tested, credential availability status without secrets, source failures and limitations.
4. Statistical validation outcomes, discrepancies, caveats and unresolved risks.
5. Test commands, results, skipped tests, performance and accessibility measurements with test conditions.
6. Security/dependency findings, attribution and public data permissions.
7. Local run/build/deployment commands, data refresh instructions and rollback procedure.
8. Branch, exact commit IDs, remote verification, PR URL and deployment URL only if actually available.
9. Recovery artifacts if applicable, their verified paths, and next steps.
10. Country-level adaptation and FAO capacity-development potential.

Never invent URLs, test results, Git actions, statistics, data availability or approvals. Distinguish a prototype, an MVP, a validated release candidate and an approved public deployment. Report any remaining blockers and decisions made autonomously.

## 28. Start implementation now

Inspect the repository and its instructions; verify the official data sources and current access mechanisms; create the feature branch; establish source registry, status file and architecture; then build the real-data ingestion and map vertical slice. Prefer official public bulk data if credentials are absent. Do not stop after planning. Commit and preserve progress at each milestone. Prioritise a high-quality, statistically defensible and visually engaging application that can be used and independently verified, with a clear path to future national food security observatories supported by FAO and country partners.
