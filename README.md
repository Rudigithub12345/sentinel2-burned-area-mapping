# Sentinel-2 Based Burned Area Mapping

## Overview

This repository contains scripts and resources for satellite-based burned area detection and mapping using **Sentinel-2 Level-2A Harmonized imagery** and **Google Earth Engine (GEE)**.

Burned areas are identified using a spectral change-detection approach based on the Normalized Burn Ratio (NBR) and differenced Normalized Burn Ratio (dNBR). The approach supports the identification and spatial assessment of fire-affected areas using multispectral satellite observations.

## Methodology

Burned area detection is based on the following indices:

**1. Normalized Burn Ratio (NBR)**

NBR is calculated using near-infrared (NIR) and shortwave-infrared (SWIR) bands:

\[
NBR = \frac{B8-B12}{B8+B12}
\]

Where:
- B8: Near-infrared (NIR), 10 m resolution.
- B12: Shortwave-infrared (SWIR), 20 m resolution.

**2. Differenced Normalized Burn Ratio (dNBR)**

The change in NBR between pre-fire and post-fire observations is calculated as:

\[
dNBR = NBR_{pre-fire}-NBR_{post-fire}
\]

Pixels with dNBR ≥ 0.27 are classified as candidate burned areas.

## Data Sources

- Sentinel-2 Level-2A Harmonized imagery.
- Google Earth Engine satellite data catalog.
- Ancillary land-cover and fire datasets, where applicable.

## Study Application

The methodology is applied to burned area mapping across Indonesia during the 2026 fire season (1 July–15 November 2026), covering the major Indonesian island groups.

## Tools and Technologies

- Google Earth Engine
- JavaScript
- Sentinel-2 Multispectral Instrument (MSI)
- Remote sensing and GIS

## Applications

This workflow can support:
- Regional and national burned area mapping.
- Spatial assessment of fire-affected landscapes.
- Monitoring of fire impacts on peatlands and forests.
- Post-fire environmental and carbon emission assessments.

## Citation

If you use this code or methodology in your research, please cite this repository.

## License

Please refer to the repository license for terms of use.
