// Land cover comparison for Nigeria (1 km vs 5 km)
// ESA WorldCover 2021

// Load Nigeria boundary
var nigeria = ee.FeatureCollection('FAO/GAUL/2015/level0')
  .filter(ee.Filter.eq('ADM0_NAME', 'Nigeria'))
  .geometry();

// Load land cover data (10 m resolution)
var wc10 = ee.Image('ESA/WorldCover/v200/2021').select('Map');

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
  100:'Moss and lichen'
});

// Aggregate land cover using majority rule at a given scale
function majorityLC(scaleMeters) {
  var proj = ee.Projection('EPSG:3857').atScale(scaleMeters);

  var lc = wc10
    .reproject({crs: proj})
    .reduceResolution({
      reducer: ee.Reducer.mode(),
      maxPixels: 60000
    })
    .reproject({crs: proj})
    .clip(nigeria);

  return lc;
}

// Build a table with area (km²) and percentage per class
function statsTable(lcImg, scaleMeters, label) {
  var areaImg = ee.Image.pixelArea().divide(1e6).rename('area_km2');

  var areaGroups = areaImg.addBands(lcImg.rename('lc')).reduceRegion({
    reducer: ee.Reducer.sum().group({
      groupField: 1,
      groupName: 'lc'
    }),
    geometry: nigeria,
    scale: scaleMeters,
    maxPixels: 1e13
  });

  var groupsList = ee.List(areaGroups.get('groups'));

  var fc = ee.FeatureCollection(groupsList.map(function(g) {
    g = ee.Dictionary(g);
    var code = ee.Number(g.get('lc')).toInt();
    var area_km2 = ee.Number(g.get('sum'));
    return ee.Feature(null, {
      code: code,
      class_name: legend.get(code),
      area_km2: area_km2
    });
  }));

  var totalArea = ee.Number(fc.aggregate_sum('area_km2'));

  fc = fc.map(function(f) {
    var share = ee.Number(f.get('area_km2')).divide(totalArea).multiply(100);
    return f.set({
      share_percent: share,
      resolution: label
    });
  });

  return ee.Dictionary({
    fc: fc,
    totalArea_km2: totalArea
  });
}

// Create 1 km and 5 km layers
var lc1km = majorityLC(1000);
var lc5km = majorityLC(5000);

// Show on map
Map.centerObject(nigeria, 6);
Map.addLayer(lc1km, {}, 'Majority LC 1km', false);
Map.addLayer(lc5km, {}, 'Majority LC 5km', true);

// Compute tables
var out1 = statsTable(lc1km, 1000, '1km');
var out5 = statsTable(lc5km, 5000, '5km');

var table1 = ee.FeatureCollection(out1.get('fc'));
var table5 = ee.FeatureCollection(out5.get('fc'));

print('Total Nigeria km² (1km):', ee.Number(out1.get('totalArea_km2')));
print('Total Nigeria km² (5km):', ee.Number(out5.get('totalArea_km2')));

print('Table (1km):', table1);
print('Table (5km):', table5);

// Join both tables by land cover class
var join = ee.Join.inner();
var filter = ee.Filter.equals({leftField: 'code', rightField: 'code'});

var joined = join.apply(table1, table5, filter);

// Build comparison table
var compareFC = ee.FeatureCollection(joined.map(function(f) {
  f = ee.Feature(f);
  var a = ee.Feature(f.get('primary'));
  var b = ee.Feature(f.get('secondary'));

  var share1 = ee.Number(a.get('share_percent'));
  var share5 = ee.Number(b.get('share_percent'));

  return ee.Feature(null, {
    code: a.get('code'),
    class_name: a.get('class_name'),
    share_1km: share1,
    share_5km: share5,
    delta_5km_minus_1km: share5.subtract(share1),
    area_1km_km2: a.get('area_km2'),
    area_5km_km2: b.get('area_km2')
  });
}));

// Sort by change
compareFC = compareFC.sort('delta_5km_minus_1km', false);

print('Comparison table (1km vs 5km):', compareFC);

// Table view
var uiTable = ui.Chart.feature.byFeature(
  compareFC.sort('class_name'),
  'class_name',
  ['share_1km', 'share_5km', 'delta_5km_minus_1km']
).setChartType('Table').setOptions({
  title: 'Nigeria land cover comparison: 1km vs 5km (share % and delta)'
});
print(uiTable);

// Bar chart: shares
var barShares = ui.Chart.feature.byFeature(
  compareFC.sort('class_name'),
  'class_name',
  ['share_1km', 'share_5km']
).setChartType('ColumnChart').setOptions({
  title: 'Land cover share (%) — 1km vs 5km',
  hAxis: {title: 'Class'},
  vAxis: {title: 'Share (%)'},
  legend: {position: 'top'}
});
print(barShares);

// Bar chart: difference
var barDelta = ui.Chart.feature.byFeature(
  compareFC.sort('delta_5km_minus_1km', false),
  'class_name',
  ['delta_5km_minus_1km']
).setChartType('ColumnChart').setOptions({
  title: 'Change in share when aggregating (5km − 1km)',
  hAxis: {title: 'Class'},
  vAxis: {title: 'Δ Share'},
  legend: {position: 'none'}
});
print(barDelta);
