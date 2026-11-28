# Statistical Methodology & Analytical Safeguards

Zero Hunger Explorer enforces strict methodological boundaries across all five domains of food security and nutrition measurement.

## 1. Conceptual Separation of Domains

| Domain | Core Indicator | What It Measures | Population Universe | Key Caveat |
|---|---|---|---|---|
| **Chronic Hunger (SDG 2.1.1)** | Prevalence of Undernourishment (PoU) | Habitual dietary energy inadequacy below Minimum Dietary Energy Requirement (MDER) | Total population | Parametric population model in 3-year moving averages; not acute starvation or individual headcount |
| **Experience-Based Food Insecurity (SDG 2.1.2)** | Food Insecurity Experience Scale (FIES) | Self-reported constrained access to food over 12 months (moderate-or-severe & severe) | Total / adult population | Severe is a subset of moderate-or-severe (never sum); Rasch-calibrated against global reference scale |
| **Diet Affordability (CoAHD)** | Least-cost healthy diet & unaffordability (PUA / NUA) | Minimum daily cost of 6-food-group diet (PPP Int$/day) vs income distribution net of non-food needs | Total population / reference adult | Economic access benchmark, not observed dietary consumption; never mix PPP and local currency |
| **Child Malnutrition (SDG 2.2)** | JME Stunting, Wasting, Overweight | Anthropometric z-scores vs WHO Child Growth Standards (`HAZ < -2`, `WHZ < -2`, `WHZ > +2`) | Children aged 0–59 months | Never sum anthropometric prevalences; wasting is discrete survey-based (no interpolated national annual trend) |
| **Acute Food Insecurity (IPC/CH)** | Acute Phase Classification (1–5) | Short-term crisis severity for analysed areas and populations (Current & Projected) | Analysed population only | Auth-gated (`IPC_API_TOKEN`); area phase != everyone in that phase; never inferred from PoU/FIES |

## 2. Handling Censored, Missing, Suppressed, and Zero Values

- **Censored values (`<2.5`, `<0.1`, `<0.5`):** Stored with `value_numeric = null`, `comparator = "<"`, `bound_upper = 2.5` (or `0.1` / `0.5`), `status = "censored"`. Displayed in a distinct pale-blue swatch (`#dbeafe`), labelled verbatim, and excluded from exact numerical rankings.
- **Missing & Suppressed (`Flag Q`, `L`, `O`, `M`):** Never mapped to zero or the lowest choropleth class. For example, India's FIES estimate carries FAOSTAT `Flag Q` and is rendered explicitly as *Suppressed by publisher (Q)*.
- **Exact Zero (`0.0`):** Retained as numeric `0.0` with `status = "observed"`.

## 3. Aggregation, Comparisons, and Change Formulas

- **Regional & Global Benchmarks:** Strictly sourced from official published aggregates (`World`, `Africa`, `Sub-Saharan Africa`, `Asia`, `Southern Asia`, `Latin America and the Caribbean`, `Europe`, `Oceania`, etc.). The platform never computes an unweighted mean of country prevalence rates as a population prevalence.
- **Changes:**
  - Absolute / percentage-point change: $\Delta = v_{t_2} - v_{t_1}$
  - Relative percentage change: $100 \times (v_{t_2} - v_{t_1}) / v_{t_1}$, computed **only** when $v_{t_1} > 0$.
- **Scatter Associations:** Unweighted Pearson $r$ is computed only when matched non-censored sample size $n \ge 15$, accompanied by explicit matched $n$, excluded missing/censored count, and an *association is not causation* disclaimer.
- **Proportional Symbols (Human Scale Mode):** Circle **area** is proportional to headcount in millions ($r \propto \sqrt{N}$), never linear radius.

## 4. Educational Scenario Identities (Clearly Hypothetical)

1. **Household Food Budget Pressure:** Under fixed food quantities and composition, given baseline food share $s \in [0, 1]$, proportional food price change $p \ge -1$, and proportional income change $i > -1$:
   $$s' = s \times \frac{1 + p}{1 + i}$$
   Values exceeding $100\%$ are **not** silently capped; the UI explicitly warns that the assumed fixed basket exceeds total household income.
2. **Daily Healthy-Diet Affordability Gap:** Given baseline daily diet cost $C \ge 0$ and hypothetical daily food budget $B \ge 0$:
   $$C' = C(1+p), \quad B' = B(1+i), \quad \text{Gap} = \max(0, C' - B')$$
   A single hypothetical budget never estimates national unaffordability prevalence or numbers of hungry people.
