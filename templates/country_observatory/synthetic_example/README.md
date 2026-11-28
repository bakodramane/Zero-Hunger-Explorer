# Synthetic National Observatory Training Example

> **WARNING: SYNTHETIC TRAINING DATA ONLY.**  
> The files in this folder (`synthetic_observations.csv` and `synthetic_geographies.csv`) depict a fictional country (*Republic of Agraria*) created strictly for NSO/ministry capacity-building workshops and automated validator testing. They are completely isolated from `public/data/` and never loaded by the public global atlas.

## Local Validation Command

```bash
python pipelines/country_observatory/validate_national.py \
  --observations templates/country_observatory/synthetic_example/synthetic_observations.csv \
  --geographies templates/country_observatory/synthetic_example/synthetic_geographies.csv
```

Notice how `SYN-R04` demonstrates disclosure suppression (`suppressed_small_n` with a blank value cell) and `SYN-R03` demonstrates explicit `sae_model_based` Small Area Estimation labelling with 95% confidence bounds.
