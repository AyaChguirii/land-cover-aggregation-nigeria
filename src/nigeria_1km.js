 * Nigeria Land Cover Aggregation (1 km)
 * Data: ESA WorldCover 2021
 * Platform: Google Earth Engine (JavaScript)
 *
 * Description:
 * Aggregates 10 m land cover data to 1 km resolution
 * using majority (mode) classification and computes
 * land cover area and share statistics.

// 1) Nigeria geometry
var nigeria = ee.FeatureCollection('FAO/GAUL/2015/level0')
  .filter(ee.Filter.eq('ADM0_NAME', 'Nigeria'))
  .geometry();

// 2) WorldCover 2021 (10m) - do NOT clip yet
var wc10 = ee.Image('ESA/WorldCover/v200/2021').select('Map');

// 3) 1km target projection (Web Mercator)
var proj1km = ee.Projection('EPSG:3857').atScale(1000);

// 4) Aggregate to 1km majority (mode) WITHOUT clipping first
var wc1km = wc10
  .reproject({crs: proj1km})            // snap to 1km grid first
  .reduceResolution({
    reducer: ee.Reducer.mode(),
    maxPixels: 20000
  })
  .reproject({crs: proj1km})            // keep it at 1km
  .clip(nigeria);                       // clip at the end

// 5) Visualize
Map.centerObject(nigeria, 6);
Map.addLayer(wc1km, {}, 'WorldCover 1km (Nigeria) - majority');

// 6) Histogram of class counts (pixel counts per class)
var hist = wc1km.reduceRegion({
  reducer: ee.Reducer.frequencyHistogram(),
  geometry: nigeria,
  scale: 1000,
  maxPixels: 1e13
});
print('Land cover distribution (1km) - pixel counts:', hist);

// 7) Total number of 1km pixels (sum of histogram counts)
var classCounts = ee.Dictionary(hist.get('Map'));
var totalPixels1km = ee.Number(classCounts.values().reduce(ee.Reducer.sum()));
print('Total 1km pixels (sum of histogram):', totalPixels1km);

// 8) Area (km²) per class
var areaImg = ee.Image.pixelArea().divide(1e6).rename('area_km2'); // m² -> km²
var areaGroups = areaImg.addBands(wc1km.rename('lc')).reduceRegion({
  reducer: ee.Reducer.sum().group({
    groupField: 1,
    groupName: 'lc'
  }),
  geometry: nigeria,
  scale: 1000,
  maxPixels: 1e13
});
print('Area by land-cover class (km²) - raw groups:', areaGroups);

// 9) Legend (codes → names)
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
print('WorldCover legend (codes → names):', legend);

// 10) Build a clean “table” FeatureCollection: code, class_name, area_km2, share_percent
var groupsList = ee.List(areaGroups.get('groups'));

var tableFC = ee.FeatureCollection(
  groupsList.map(function(g) {
    g = ee.Dictionary(g);
    var code = ee.Number(g.get('lc')).toInt();
    var area_km2 = ee.Number(g.get('sum')); // already km² because we used pixelArea/1e6
    return ee.Feature(null, {
      code: code,
      class_name: legend.get(code),
      area_km2: area_km2
    });
  })
);

// Total area (sum of classes)
var totalArea_km2 = ee.Number(tableFC.aggregate_sum('area_km2'));
tableFC = tableFC.map(function(f) {
  var share = ee.Number(f.get('area_km2')).divide(totalArea_km2).multiply(100);
  return f.set('share_percent', share);
});

print('Clean land-cover table (km² and %):', tableFC);
print('Total Nigeria km² (sum of classes):', totalArea_km2);

// 11) SHOW AS A REAL TABLE (UI)
var chartTable = ui.Chart.feature.byFeature(tableFC, 'class_name', ['area_km2', 'share_percent'])
  .setChartType('Table')
  .setOptions({
    title: 'Nigeria land cover (1km majority) - km² and %'
  });

print(chartTable);
Export.table.toDrive({
  collection: tableFC,
  description: 'Nigeria_WorldCover_1km_summary',
  fileFormat: 'CSV'
});
