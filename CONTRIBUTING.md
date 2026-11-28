# Contributing to Zero Hunger Explorer

Contributions from food security statisticians, agricultural economists, geospatial developers, NSO staff, translators, and UX/accessibility specialists are warmly welcomed.

## Statistical Integrity Requirements

All pull requests modifying indicators, data transformations, or visualisations must preserve the core rules in `AGENTS.md`:
1. Maintain strict separation between chronic hunger (PoU), experience-based food insecurity (FIES), healthy-diet affordability (CoAHD), child malnutrition (JME), and acute food insecurity (IPC/CH).
2. Preserve censored values (`<2.5`, `<0.1`) and publisher suppression/missing flags (`Q`, `L`, `O`, `M`) verbatim.
3. Never coerce missing data to zero or fabricate unavailable observations.
4. Provide English and French translations for all user-facing strings and indicator definitions.

## Development Workflow

1. Branch off `main` (never commit directly to `main`).
2. Run verification checks before opening a PR:
   ```bash
   npm run check:secrets
   npm run test:py
   npm run typecheck
   npm run lint
   npm run test
   npm run build
   ```
3. Update `docs/PROJECT_STATUS.md` and `CHANGELOG.md` for notable changes.
4. All code contributions are licensed under Apache-2.0 (see `LICENSE`).
