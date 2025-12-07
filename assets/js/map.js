import 'ol/ol.css';
import { Map, View, Overlay } from 'ol';
import { Tile, Image, Group, Vector as VectorLayer } from 'ol/layer';
import { OSM, ImageWMS, BingMaps, StadiaMaps, GeoTIFF, XYZ } from 'ol/source';
import VectorSource from 'ol/source/Vector';
import { GeoJSON } from 'ol/format';
import { fromLonLat } from 'ol/proj';
import { ScaleLine, FullScreen, MousePosition } from 'ol/control';
import LayerSwitcher from 'ol-layerswitcher';
import { createStringXY } from 'ol/coordinate';
import { Style, Stroke } from 'ol/style';

// Use the geoserver workspace for all WMS layers (kept for reference, but fall back to local files below).
const geoserverUrl = 'https://www.gis-geoserver.polimi.it/geoserver/gisgeoserver_20/wms';
const getJQuery = () => window.jQuery ?? window.$;

// --- Base layers ---
const baseLayers = [
    new Tile({
        type: 'base',
        title: 'OpenStreetMap',
        visible: true,
        source: new OSM()
    }),
    new Tile({
        type: 'base',
        title: 'Carto Light',
        visible: false,
        source: new XYZ({
            url: 'https://{a-d}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
            attributions: '© OpenStreetMap, © Carto'
        })
    }),
    new Tile({
        type: 'base',
        title: 'Carto Dark Matter',
        visible: false,
        source: new XYZ({
            url: 'https://{a-d}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
            attributions: '© OpenStreetMap, © Carto'
        })
    }),
    new Tile({
        type: 'base',
        title: 'Esri World Imagery',
        visible: false,
        source: new XYZ({
            url: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
            attributions: 'Tiles © Esri'
        })
    }),
    new Tile({
        type: 'base',
        title: 'Bing Maps – Roads',
        visible: false,
        source: new BingMaps({
            key: 'AqbDxABFot3cmpxfshRqLmg8UTuPv_bg69Ej3d5AkGmjaJy_w5eFSSbOzoHeN2_H',
            imagerySet: 'Road'
        })
    }),
    new Tile({
        type: 'base',
        title: 'Bing Maps – Aerial',
        visible: false,
        source: new BingMaps({
            key: 'AqbDxABFot3cmpxfshRqLmg8UTuPv_bg69Ej3d5AkGmjaJy_w5eFSSbOzoHeN2_H',
            imagerySet: 'Aerial'
        })
    }),
    new Tile({
        type: 'base',
        title: 'Stadia Watercolor',
        visible: false,
        source: new StadiaMaps({
            layer: 'stamen_watercolor'
        })
    }),
    new Tile({
        type: 'base',
        title: 'Stadia Toner',
        visible: false,
        source: new StadiaMaps({
            layer: 'stamen_toner'
        })
    })
];

// --- Overlay layers ---
const localTiff = (title, filename, visible = false) =>
    new Image({
        title,
        visible,
        source: new GeoTIFF({
            sources: [{ url: `/map_layers_bin/${filename}.bin` }],
            convertToRGB: true
        })
    });

const overlayLayers = [
    localTiff('Landslide Susceptibility Map', 'landslide_susceptibility', true),
    localTiff('Landslide Reclass', 'landslide_reclass'),
    localTiff('Aspect', 'aspect'),
    localTiff('Confidence', 'confidence'),
    localTiff('DTM', 'dtm'),
    localTiff('Land Use (DUSAF)', 'dusaf'),
    localTiff('Faults', 'faults'),
    localTiff('NDVI', 'ndvi'),
    localTiff('Plan Curvature', 'plan'),
    localTiff('Population', 'population'),
    localTiff('Profile Curvature', 'profile'),
    localTiff('Rivers', 'rivers'),
    localTiff('Roads', 'roads'),
    localTiff('Slope', 'slope')
];

const basemapGroup = new Group({
    title: 'Base Maps',
    layers: baseLayers
});

const overlayGroup = new Group({
    title: 'Overlay Layers',
    layers: overlayLayers
});

const map = new Map({
    target: document.getElementById('map'),
    layers: [basemapGroup, overlayGroup],
    view: new View({
        center: fromLonLat([9.19, 46.13]),
        zoom: 11
    })
});

map.addControl(new ScaleLine());
map.addControl(new FullScreen());
map.addControl(new MousePosition({
    coordinateFormat: createStringXY(4),
    projection: 'EPSG:4326',
    className: 'custom-control',
    placeholder: '9.19, 46.13'
}));

// Quick picker: show only the chosen overlay
// Overlay fit helper: fit to first visible overlay at load
const overlays = overlayGroup.getLayers().getArray();
const bases = basemapGroup.getLayers().getArray();
const view = map.getView();
const fitToLayer = (layer) => {
    const src = layer && layer.getSource && layer.getSource();
    if (!src || !src.getState || src.getState() !== 'ready') return;
    try {
        const grid = src.getTileGrid && src.getTileGrid();
        const extent = grid && grid.getExtent && grid.getExtent();
        if (extent) {
            view.fit(extent, { padding: [40, 40, 40, 40], duration: 300 });
        }
    } catch (e) {
        // ignore fit errors
    }
};

// Bind UI dropdowns for modern switches
const baseSwitch = document.getElementById('base-switch');
if (baseSwitch) {
    baseSwitch.addEventListener('change', (e) => {
        const target = e.target.value;
        bases.forEach((lyr) => {
            const title = lyr.get('title') || '';
            lyr.setVisible(title === target);
        });
    });
    const currentBase = bases.find((l) => l.getVisible());
    if (currentBase) baseSwitch.value = currentBase.get('title');
}

const overlaySwitch = document.getElementById('overlay-switch');
if (overlaySwitch) {
    overlaySwitch.addEventListener('change', (e) => {
        const target = e.target.value;
        overlays.forEach((lyr) => {
            const title = lyr.get('title') || '';
            const key = title.toLowerCase().replace(/\s+/g, '_');
            lyr.setVisible(target && key.includes(target.toLowerCase()));
            if (lyr.getVisible()) {
                const src = lyr.getSource && lyr.getSource();
                if (src && src.on) {
                    const handler = () => {
                        fitToLayer(lyr);
                        src.un('change', handler);
                    };
                    src.on('change', handler);
                }
                fitToLayer(lyr);
            }
        });
    });
    // initialize selection visibility
    const initial = overlaySwitch.value;
    overlays.forEach((lyr) => {
        const title = lyr.get('title') || '';
        const key = title.toLowerCase().replace(/\s+/g, '_');
        lyr.setVisible(initial && key.includes(initial.toLowerCase()));
        if (lyr.getVisible()) fitToLayer(lyr);
    });
}

const initialOverlay = overlays.find((l) => l.getVisible());
if (initialOverlay) {
    const src = initialOverlay.getSource && initialOverlay.getSource();
    if (src && src.on) {
        const handler = () => {
            fitToLayer(initialOverlay);
            src.un('change', handler);
        };
        src.on('change', handler);
    }
}

// --- Optional WFS overlay (loaded via JSONP because of CORS) ---
const wfsSource = new VectorSource();
const wfsLayer = new VectorLayer({
    title: 'NLZ',
    source: wfsSource,
    style: new Style({
        stroke: new Stroke({
            color: 'rgb(255, 102, 102)',
            width: 4
        })
    }),
    zIndex: 9999,
    visible: false
});
overlayGroup.getLayers().push(wfsLayer);

function loadFeatures(response) {
    wfsSource.addFeatures(new GeoJSON().readFeatures(response));
}
window.loadFeatures = loadFeatures;

const wfsUrl = 'https://www.gis-geoserver.polimi.it/geoserver/gis/ows?service=WFS&version=2.0.0&request=GetFeature&typeName=gis%3ACOL_water_areas&outputFormat=text%2Fjavascript&srsname=EPSG:3857&format_options=callback:loadFeatures';

map.once('postrender', () => {
    const $ = getJQuery();
    if (!$) {
        console.warn('jQuery not available – skipping WFS overlay load.');
        return;
    }
    $.ajax({ url: wfsUrl, dataType: 'jsonp' });
});

// --- Popup handling for vector clicks ---
const container = document.getElementById('popup');
const content = document.getElementById('popup-content');
const closer = document.getElementById('popup-closer');

const popup = new Overlay({
    element: container
});
map.addOverlay(popup);

const $ = getJQuery();
if ($) {
    $(document).ready(function () {
        map.on('singleclick', function (event) {
            const feature = map.forEachFeatureAtPixel(event.pixel, function (feat) {
                return feat;
            });

            if (feature != null) {
                const coord = map.getCoordinateFromPixel(event.pixel);
                popup.setPosition(coord);
                content.innerHTML =
                    '<h5>Colombia Water Areas</h5><br><b>Name: </b>' +
                    feature.get('NAME') +
                    '</br><b>Description: </b>' +
                    feature.get('HYC_DESCRI');
            }
        });
    });
}

closer.onclick = function () {
    popup.setPosition(undefined);
    closer.blur();
    return false;
};

map.on('pointermove', function (event) {
    const pixel = map.getEventPixel(event.originalEvent);
    const hit = map.hasFeatureAtPixel(pixel);
    map.getTarget().style.cursor = hit ? 'pointer' : '';
});

map.on('moveend', function () {
    console.log('moved map');
});
