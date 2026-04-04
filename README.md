# Spatial Data Framework for CDR Logistics – Land Cover Module (Nigeria Case Study)

## Project Context

This repository is part of a larger intrapreneurial project aimed at developing a **scalable spatial data framework for mineral logistics in Carbon Dioxide Removal (CDR) systems**.

The overall objective is to design a reproducible and extensible data infrastructure that integrates large-scale spatial datasets (e.g., land cover, deployment sites, environmental data) into consistent spatial grids for analysis.

---

## Current Scope (This Repository)

This repository represents the **first module of the framework**, focusing on:

* Processing ESA WorldCover land cover data
* Aggregating high-resolution data (10 m) to coarser resolutions
* Designing a reproducible geospatial workflow
* Validating the approach using **Nigeria as a case study**

This serves as a **proof of concept** for how large spatial datasets can be structured and transformed into analysis-ready formats.

---

## Role Within the Larger Project

This module corresponds to the:

👉 **Deployment-site data processing layer**

It demonstrates:

* Spatial aggregation techniques
* Data harmonization into consistent grids
* Reproducible processing workflows

The same approach will later be extended to:

* Global datasets
* Additional regions
* Other CDR-relevant data categories (e.g., logistics, infrastructure, environmental constraints)

---

## Data Sources

* **ESA WorldCover 2021** (`ESA/WorldCover/v200/2021`)
* **FAO GAUL Administrative Boundaries** (`FAO/GAUL/2015/level0`)

---

## Methodology

The workflow follows a structured geospatial pipeline:

1. Load Nigeria boundary
2. Load ESA WorldCover raster (10 m resolution)
3. Reproject to target resolution (1 km / 5 km)
4. Aggregate using majority (mode) classification
5. Clip to national boundary
6. Compute land cover area per class (km²)
7. Compute class shares (%)
8. Compare results across resolutions

---

## Repository Structure

```
src/
  nigeria_1km.js           # Aggregation to 1 km
  nigeria_5km.js           # Aggregation to 5 km
  compare_resolutions.js   # Comparison between resolutions
```

---

## Google Earth Engine Access

The scripts can be accessed and executed directly in Google Earth Engine:

* 1 km aggregation: https://code.earthengine.google.com/8b6ecee45e27cfcd8d38f66638ec2767
* 5 km aggregation: https://code.earthengine.google.com/c4fea130005137519afe3def03d2a100
* Resolution comparison: https://code.earthengine.google.com/ff7bb29108561fa388b4073b4e88b93b

**Note:** A Google Earth Engine account is required to run the scripts.

---

## Outputs

The scripts generate both spatial and statistical outputs:

### Spatial Outputs

* Aggregated land cover maps at:

  * 1 km resolution
  * 5 km resolution

These are visualized directly in the Google Earth Engine map interface.

### Tabular Outputs

* Land cover area per class (km²)
* Land cover share per class (%)
* Comparison table including:

  * share_1km
  * share_5km
  * delta (difference between resolutions)

---

## Key Insights

* Coarser resolutions amplify dominant land cover classes
* Fragmented classes (e.g., built-up, water) decrease at larger scales
* Majority aggregation smooths spatial variability
* Resolution choice significantly impacts analytical outcomes

---

## Technologies Used

* Google Earth Engine (JavaScript API)
* Remote sensing (ESA WorldCover)
* Geospatial data processing
