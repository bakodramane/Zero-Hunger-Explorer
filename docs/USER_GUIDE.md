# Zero Hunger Explorer — User Guide

## 1. Exploring the Global Atlas

- **Global Vital Signs Strip:** Four independent real-data cards sit at the top of the Atlas (Chronic Hunger PoU, FIES Food Insecurity, Healthy Diet Unaffordability, and Child Stunting under 5). Each displays its own reference period and unit — click any card to load its map layer.
- **Visual Modes:**
  - **Analytical Map:** Country choropleths with distinct colour scales per domain, pale-blue `<2.5` censored swatch, and grey no-data swatch. Click any legend band to isolate matching countries.
  - **Human Scale (People):** Area-proportional circles (`area ∝ published headcount in millions`) at country centroids.
  - **Split Compare:** Side-by-side Baseline vs Selected period maps with fixed legend breaks.
  - **Accessible Table:** Keyboard-navigable, searchable, sortable table including small island states and CSV export.
- **Historical Time Machine:** Step backward/forward, scrub the period slider, or press Play/Pause (honours reduced-motion settings). Multi-year averages always display full ranges (e.g., `2023-2025`). Sparse survey indicators (JME Child Wasting) disclose mixed survey years explicitly.
- **Country Search (`/`):** Press `/` anywhere to jump straight to country search by English name, French name, ISO3, or M49 code.
- **Country Statistical Profile:** Click any country to open its multi-domain statistical dossier (PoU history, FIES with 95% CIs and female/male disaggregation, 6-food-group healthy diet cost breakdown, child stunting/wasting/overweight, Food CPI inflation context, Print Profile, and CSV Export).
- **Low-Bandwidth Mode:** Click **Low-Bandwidth** in the top bar to switch to the lightweight SVG map without WebGL overhead.
- **Language & Sharing:** Switch between **EN** (British English) and **FR** (French) anytime. Click **Share View** to copy a reproducible deep link encoding the exact indicator, period, country, mode, and language.

## 2. Secondary Analytical Views

- **Compare:** Compare 2–5 countries over shared periods and explore cross-indicator scatter associations (with sample size, missingness, and association-not-causation notice).
- **SDG 2 Tracker:** Compare official global and regional baseline vs latest observations for SDG 2.1.1, 2.1.2, 2.2.1, 2.2.2, and 2.2.3.
- **Guided Stories:** Step through 4 curated narratives tied directly to the active validated data release.
- **Scenario Lab:** Experiment with clearly hypothetical household food budget pressure and daily healthy-diet affordability gap identities.
- **Acute Crises (IPC):** Review official IPC Phase 1–5 definitions and access official `ipcinfo.org` links (live layers require an authorised `IPC_API_TOKEN`).
- **Almanac & Sources:** Search the complete indicator dictionary, source licences, validation gate coverage, and national observatory overview.

## 3. Recommended User Acceptance Testing Protocol (Future Studies)

When evaluating comprehension with statisticians, policymakers, and non-specialists, measure time-to-complete and accuracy on:
1. Locate PoU for Burkina Faso and Italy in `2023-2025`, and explain why Italy shows `<2.5%` rather than `0%`.
2. Distinguish India's suppressed FIES record (`Flag Q`) from zero food insecurity.
3. Explain one methodological difference between PoU (SDG 2.1.1) and FIES (SDG 2.1.2).
4. Compare Uganda and Brazil across a shared period and export the CSV evidence.
5. Interpret healthy-diet unaffordability alongside the 6-food-group daily cost breakdown.
6. Confirm why the IPC/CH view shows no fabricated crisis classifications without an authorised token.
