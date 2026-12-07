import 'ol/ol.css';
import proj4 from 'proj4';
import {register} from 'ol/proj/proj4';
proj4.defs('EPSG:32632', '+proj=utm +zone=32 +datum=WGS84 +units=m +no_defs');
register(proj4);
import rasterRanges from '../raster-ranges.json';
import {Map, View} from 'ol';
import TileLayer from 'ol/layer/Tile';
import WebGLTileLayer from 'ol/layer/WebGLTile';
import {OSM, XYZ, GeoTIFF} from 'ol/source';
import {fromLonLat} from 'ol/proj';
import {ScaleLine, FullScreen, MousePosition} from 'ol/control';
import {createStringXY} from 'ol/coordinate';

const status = document.querySelector('.controls-note');
const baseLayers = {
    'OpenStreetMap': new TileLayer({source: new OSM()}),
    'Carto Light': new TileLayer({visible: false, source: new XYZ({
        url: 'https://{a-d}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
        attributions: '? OpenStreetMap contributors, ? CARTO'})}),
    'Carto Dark Matter': new TileLayer({visible: false, source: new XYZ({
        url: 'https://{a-d}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
        attributions: '? OpenStreetMap contributors, ? CARTO'})}),
    'Esri World Imagery': new TileLayer({visible: false, source: new XYZ({
        url: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        attributions: 'Tiles ? Esri'})}),
};
const map = new Map({
    target: 'map', layers: Object.values(baseLayers),
    view: new View({center: fromLonLat([9.19, 46.13]), zoom: 11}),
});
map.addControl(new ScaleLine());
map.addControl(new FullScreen());
map.addControl(new MousePosition({coordinateFormat: createStringXY(4), projection: 'EPSG:4326'}));
const baseSwitch = document.getElementById('base-switch');
baseSwitch.addEventListener('change', () => {
    Object.entries(baseLayers).forEach(([name, layer]) => layer.setVisible(name === baseSwitch.value));
});

// The map page lives in pages/. Relative URLs also work under the GitHub project path.
const layers = {items: {}};
const overlaySwitch = document.getElementById('overlay-switch');
let selection = 0;
async function selectOverlay() {
    const requestId = ++selection;
    const name = overlaySwitch.value;
    Object.values(layers.items).forEach(layer => layer.setVisible(false));
    if (!name) {
        status.textContent = 'No raster overlay selected.';
        status.dataset.state = 'none';
        return;
    }
    status.textContent = 'Loading raster?';
    status.dataset.state = 'loading';
    try {
    let layer = layers.items[name];
    if (!layer) {
        const response = await fetch(new URL(`../map_layers/${name}.tif`, location.href));
        if (!response.ok) throw new Error(`Raster request failed: ${response.status}`);
        const blob = await response.blob();
        if (requestId !== selection) return;
        const source = new GeoTIFF({sources: [{blob, ...rasterRanges[name]}], convertToRGB: 'auto'});
        layer = new WebGLTileLayer({source});
        layers.items[name] = layer;
        source.on('tileloaderror', () => {
            if (overlaySwitch.value === name) {
                status.textContent = 'This raster could not be loaded. Try another layer or reload the page.';
                status.dataset.state = 'error';
            }
        });
        map.addLayer(layer);
    }
    layer.setVisible(true);
        const options = await layer.getSource().getView();
        if (requestId !== selection) return;
        map.setView(new View(options));
        if (options.extent) map.getView().fit(options.extent, {size: map.getSize(), padding: [40, 40, 40, 40]});
        status.textContent = `Raster loaded. Greyscale display: ${rasterRanges[name].min.toFixed(2)} (dark) to ${rasterRanges[name].max.toFixed(2)} (light). Values come from the supplied TIFF; display ranges do not define risk classes.`;
        status.dataset.state = 'ready';
    } catch (error) {
        if (requestId !== selection) return;
        status.textContent = 'This raster could not be loaded. Try another layer or reload the page.';
        status.dataset.state = 'error';
        console.error('Raster loading failed:', name, error);
    }
}
overlaySwitch.addEventListener('change', selectOverlay);
selectOverlay();
