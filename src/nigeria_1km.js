// Nigeria land cover aggregation at 1 km (ESA WorldCover 2021)

// Load Nigeria boundary
var nigeria = ee.FeatureCollection('FAO/GAUL/2015/level0')
  .filter(ee.Filter.eq('ADM0_NAME', 'Nigeria'))
  .geometry();

// Load WorldCover data (10 m resolution)
var wc10 = ee.Image('ESA/WorldCover/v200/2021').select('Map');

// Define 1 km projection
var proj1km = ee.Projection('EPSG:3857').atScale(1000);

// Aggregate to 1 km using majority (mode)
var wc1km = wc10
  .reproject({crs: proj1km})
  .reduceResolution({
    reducer: ee.Reducer.mode(),
    maxPixels: 20000
  })
  .reproject({crs: proj1km})
  .clip(nigeria);

// Show result on the map
Map.centerObject(nigeria, 6);
Map.addLayer(wc1km, {}, 'WorldCover 1km (Nigeria)');

// Pixel count per class
var hist = wc1km.reduceRegion({
  reducer: ee.Reducer.frequencyHistogram(),
  geometry: nigeria,
  scale: 1000,
  maxPixels: 1e13
});
print('Pixel counts by class (1km):', hist);

// Total number of 1 km pixels
var classCounts = ee.Dictionary(hist.get('Map'));
var totalPixels1km = ee.Number(classCounts.values().reduce(ee.Reducer.sum()));
print('Total pixels (1km):', totalPixels1km);

// Area per class (km²)
var areaImg = ee.Image.pixelArea().divide(1e6).rename('area_km2');
var areaGroups = areaImg.addBands(wc1km.rename('lc')).reduceRegion({
  reducer: ee.Reducer.sum().group({
    groupField: 1,
    groupName: 'lc'
  }),
  geometry: nigeria,
  scale: 1000,
  maxPixels: 1e13
});
print('Area by class (km²):', areaGroups);

// Class labels
var legend = ee.Dictionary({
  10: 'Trees',
  20: 'Shrubland',
  30: 'Grassland',
  40: 'Cropland',
  50: 'Built-up',
  60: 'Bare / sparse vegetation',
  70: 'Snow and ice',
  80: 'Permanent water bodies',
  90: 'Herbaceous wetland',
  95: 'Mangroves',
  100: 'Moss and lichen'
});

// Convert grouped results into a clean table
var groupsList = ee.List(areaGroups.get('groups'));

var tableFC = ee.FeatureCollection(
  groupsList.map(function(g) {
    g = ee.Dictionary(g);
    var code = ee.Number(g.get('lc')).toInt();
    var area_km2 = ee.Number(g.get('sum'));
    return ee.Feature(null, {
      code: code,
      class_name: legend.get(code),
      area_km2: area_km2
    });
  })
);

// Compute percentage share
var totalArea_km2 = ee.Number(tableFC.aggregate_sum('area_km2'));
tableFC = tableFC.map(function(f) {
  var share = ee.Number(f.get('area_km2')).divide(totalArea_km2).multiply(100);
  return f.set('share_percent', share);
});

print('Land cover table (km² and %):', tableFC);
print('Total area (km²):', totalArea_km2);

// Display as table
var chartTable = ui.Chart.feature.byFeature(
  tableFC,
  'class_name',
  ['area_km2', 'share_percent']
).setChartType('Table').setOptions({
  title: 'Nigeria land cover (1km)'
});

print(chartTable);

// Export table to Google Drive
Export.table.toDrive({
  collection: tableFC.sort('class_name'),
  description: 'nigeria_1km_landcover_table',
  fileFormat: 'CSV'
});
