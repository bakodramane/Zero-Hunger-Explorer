# AGENTS.md — Zero Hunger Explorer Engineering & Statistical Rules

This repository implements **Zero Hunger Explorer**, an independent open-source global food security and nutrition exploration platform. It is **not** an official FAO product and must never claim FAO, UN, UNICEF, WHO, WFP or IPC endorsement.

## Mandatory Statistical Integrity Rules

1. **Distinct conceptual domains**: Never merge, sum, or build a single composite score from chronic hunger (PoU), experience-based food insecurity (FIES), acute food insecurity (IPC/CH), diet affordability (CoAHD), and child malnutrition (JME).
2. **Real data only in releases**: Never present fixture or synthetic data as official statistics. Clearly separate test fixtures (`tests/fixtures/`) and national training templates (`templates/country_observatory/synthetic_example/`) from published data assets (`public/data/`).
3. **Preserve censoring and flags**: Retain publisher-specific censored values such as `<2.5` verbatim (`value_raw`, `comparator`, `bound_upper`). Never coerce `<2.5` to `2.5`, `0`, or `1.25`, and exclude non-exact censored observations from exact numerical rankings.
4. **No-data vs exact zero**: Never map missing, suppressed (`Q`), not collected (`L`), or not assessed geographies to `0` or the lowest severity category.
5. **Reference periods**: Preserve multi-year average labels (e.g., `2023-2025` for PoU and FIES 3-year averages) alongside `period_start` and `period_end`. Never present overlapping 3-year windows as independent annual series or mix unlike periods under a single year label.
6. **Population universes and denominators**: Respect exact universes (total population for PoU/CoAHD, total or adult population for FIES, children under 5 for JME stunting/wasting/overweight, women 15–49 for anaemia). Never sum overlapping categories (severe FIES is a subset of moderate-or-severe; never sum stunting + wasting + overweight).
7. **Aggregates**: Prefer official published global/regional aggregates. Never compute an unweighted mean of country prevalence rates as a population prevalence.
8. **IPC/CH integrity**: Ingest only authorised published analyses. Never infer IPC phases from PoU/FIES or fabricate crisis classifications when `IPC_API_TOKEN` is absent.
9. **Scenarios**: Label all scenario sandbox outputs as clearly hypothetical illustrations, visually and programmatically distinct from observed data.

## Security & Credential Rules

- Read secrets exclusively from environment variables (`FAOSTAT_API_TOKEN`, `IPC_API_TOKEN`, etc.).
- Never print, log, commit, or bundle secrets into `dist/`, `public/`, or documentation.
- Run `python scripts/check_secrets.py` before committing.
- Use safe ZIP extraction (reject path traversal, symlinks, and excessive decompression ratios).
- Escape CSV exports against spreadsheet formula injection (`=`, `+`, `-`, `@`, tab, CR).

## Git & Verification Checkpoints

- Work on feature branches; never commit directly to `main`, force-push, or merge without owner approval.
- At each milestone: run relevant Python/frontend tests, update `docs/PROJECT_STATUS.md`, verify `git status` and `git diff`, scan for secrets/large files, commit cleanly, push to remote, and record verified commit SHAs.
