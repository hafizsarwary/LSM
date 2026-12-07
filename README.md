# Landslide susceptibility and population exposure

A course WebGIS presenting a Random Forest susceptibility map, terrain and environmental layers, and population exposure summaries for Ticino. The analysis was prepared in QGIS with Dzetsaka; OpenLayers displays the exported rasters.

[Open the project](https://hafizsarwary.github.io/LSM/) ? [Open the map](https://hafizsarwary.github.io/LSM/pages/webgis.html)

## Run and build

Use Node.js 20 or later.

```sh
npm ci
npm run start
npm run build
```

The build writes to `docs/`. GitHub Pages serves the main branch's `docs/` folder. `public/map_layers/` contains the TIFFs copied into the published site. Raster URLs are relative to the project path, and the map loads overlays when selected. The web TIFFs use lossless DEFLATE compression with nearest-neighbour overviews; full-resolution values, CRS and transforms were checked against the supplied rasters. Loading the selected file as a browser Blob avoids dependence on HTTP range support. The map uses OpenLayers' GeoTIFF source with a WebGL tile layer. It does not depend on the course GeoServer or private basemap keys. The raster display uses greyscale ranges measured from the supplied TIFFs; these ranges are display settings, not susceptibility-class thresholds.

## Analysis and limitations

The layers include terrain derivatives, land use, proximity factors, susceptibility classes and population. The results page presents the existing error matrix and exposure summaries. Population exposure describes people in susceptibility classes; it is not an estimate of casualties or expected loss.

This repository mainly contains the WebGIS and exported analysis. A reproducible modelling record still needs the training-point provenance, feature preparation steps, train/test split, model settings and class thresholds. An error matrix alone does not establish performance on independent locations. These details should be recovered from the original course materials before making stronger performance claims.

Large raster copies from earlier versions remain in the repository history. The deployed map uses the canonical files in `public/map_layers/`; it no longer requests the mismatched `.bin` paths.

## Credits

Politecnico di Milano course project, Group 20. The original site credits Hafizullah Sarwary. The complete team list and individual roles still need to be recorded.

HTML/CSS adapted from Twenty by HTML5 UP, under its attribution licence. OpenLayers/Vite setup adapted from the Polimi WebGIS course template. Basemap attribution appears on the map.
