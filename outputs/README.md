# Outputs

This folder contains exported results from the Google Earth Engine land cover aggregation workflow.

These outputs allow users to analyze results without re-running the scripts.

## Files

### nigeria_1km_landcover_table.csv
Land cover distribution at 1 km resolution:
- Area (km²)
- Share (%)

### nigeria_5km_landcover_table.csv
Land cover distribution at 5 km resolution:
- Area (km²)
- Share (%)

### nigeria_1km_vs_5km_comparison_table.csv
Comparison between resolutions:
- Share at 1 km
- Share at 5 km
- Difference (Δ)

## Notes
- Values are aggregated using majority (mode) resampling  
- Differences highlight the impact of spatial resolution on land cover analysis  
