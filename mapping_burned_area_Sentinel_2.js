
var roi = geometry_roi;

Map.centerObject(roi);

// ============================================================
// 1. LAND-COVER MASK
// ============================================================

var dataset_woco = ee.ImageCollection("ESA/WorldCover/v100").first();

var visualization = {
  bands: ['Map']
};

//Map.addLayer(dataset_woco, visualization, 'Landcover', 0);



// Exclude permanent water (WorldCover class 80)
var land = dataset_woco.neq(80).clip(roi);

Map.addLayer(land, {}, 'Land mask', 0);
/*
// Tree-cover mask (WorldCover class 10)
var treeMask = dataset_woco
    .select('Map')
    .eq(10);
*/
// ============================================================
// 2. SENTINEL-2 SR HARMONIZED
// ============================================================

// Use Surface Reflectance because SCL is required for
// cloud and cloud-shadow masking.

var S2 = ee.ImageCollection(
    'COPERNICUS/S2_SR_HARMONIZED'
);

// ============================================================
// 3. CLOUD MASKING AND NDVI
// ============================================================

function maskS2(image) {

  var scl = image.select('SCL');

  // Remove:
  // 0  = No data
  // 1  = Saturated/defective
  // 3  = Cloud shadow
  // 8  = Medium probability cloud
  // 9  = High probability cloud
  // 10 = Cirrus
  // 11 = Snow/ice

  var mask = scl.neq(0)
      .and(scl.neq(1))
      .and(scl.neq(3))
      .and(scl.neq(8))
      .and(scl.neq(9))
      .and(scl.neq(10))
      .and(scl.neq(11));

  return image
      .updateMask(mask)
      .copyProperties(image, ['system:time_start']);
}

// ============================================================
// 4. PRE-FIRE COLLECTION
// April-June 2026
// ============================================================

var preCollection = S2
    .filterBounds(roi)
    .filterDate('2026-04-01', '2026-06-30')
  //  .filterDate('2025-09-01', '2025-12-01')
    .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 100))
    .map(maskS2);

print('Pre-fire images:', preCollection.size());

// ============================================================
// 5. PRE-FIRE MEDIAN COMPOSITE
// ============================================================

var medianPre = preCollection
    .median()
    .updateMask(land)
    .clip(roi);

// ============================================================
// 6. POST-FIRE COLLECTION
// October-November 2026
// ============================================================

var postCollection = S2
    .filterBounds(roi)
    .filterDate('2026-09-01', '2026-11-15')
   // .filterDate('2026-10-01', '2026-12-01')
    .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 100))
    .map(maskS2);

print('Post-fire images:', postCollection.size());

// ============================================================
// 7. POST-FIRE MEDIAN COMPOSITE
// ============================================================

var medianPost = postCollection
    .median()
    .updateMask(land)
    .clip(roi);

// ============================================================
// 8. ADD NDVI AND NBR
// ============================================================

// Sentinel-2:
// NDVI = (B8 - B4) / (B8 + B4)
// NBR  = (B8 - B12) / (B8 + B12)

// Calculate indices from the median spectral composites.

function addIndices(image) {

  var ndvi = image.normalizedDifference([
      'B8', 'B4'
  ]).rename('NDVI');

  var nbr = image.normalizedDifference([
      'B8', 'B12'
  ]).rename('NBR');

  return image.addBands([ndvi, nbr]);
}

medianPre = addIndices(medianPre);
medianPost = addIndices(medianPost);

// ============================================================
// 9. DISPLAY PRE-FIRE RGB
// ============================================================

Map.addLayer(
  medianPre,
  {
    bands: ['B4', 'B3', 'B2'],
    min: 100,
    max: 3000
  },
  'Median Pre-fire RGB',
  false
);

Map.addLayer(
  medianPre,
  {
    bands: ['B11', 'B8', 'B2'],
    min: 60,
    max: 5500,
    gamma: 1
  },
  'Median Pre-fire B11-B8-B2',
  true
);

// ============================================================
// 10. DISPLAY PRE-FIRE NDVI
// ============================================================

Map.addLayer(
  medianPre.select('NDVI'),
  {
    min: 0,
    max: 0.9,
    palette: ['brown', 'yellow', 'green']
  },
  'Median Pre-fire NDVI',
  false
);

// ============================================================
// 11. DISPLAY POST-FIRE RGB
// ============================================================

Map.addLayer(
  medianPost,
  {
    bands: ['B4', 'B3', 'B2'],
    min: 100,
    max: 3000
  },
  'Median Post-fire RGB',
  false
);

Map.addLayer(
  medianPost,
  {
    bands: ['B11', 'B8', 'B2'],
    min: 60,
    max: 5500,
    gamma: 1
  },
  'Median Post-fire B11-B8-B2',
  true
);

// ============================================================
// 12. DISPLAY POST-FIRE NDVI
// ============================================================

Map.addLayer(
  medianPost.select('NDVI'),
  {
    min: 0,
    max: 0.9,
    palette: ['brown', 'yellow', 'green']
  },
  'Median Post-fire NDVI',
  false
);

// ============================================================
// 13. CALCULATE dNDVI
// ============================================================

var preNDVI = medianPre.select('NDVI');

var postNDVI = medianPost.select('NDVI');

var dNDVI = preNDVI
    .subtract(postNDVI)
    .rename('dNDVI');



print('medianPost',medianPost)

// ============================================================
// 14. CALCULATE dNBR
// ============================================================

var preNBR = medianPre.select('NBR');

var postNBR = medianPost.select('NBR');

var dNBR = preNBR
    .subtract(postNBR)
    .rename('dNBR');



// ============================================================
// 15. DISPLAY NBR PRE-FIRE
// ============================================================

Map.addLayer(
  preNBR,
  {
    min: -0.5,
    max: 0.8,
    palette: ['red', 'yellow', 'green']
  },
  'NBR Pre-fire Median',
  false
);

// ============================================================
// 16. DISPLAY NBR POST-FIRE
// ============================================================

Map.addLayer(
  postNBR,
  {
    min: -0.5,
    max: 0.8,
    palette: ['red', 'yellow', 'green']
  },
  'NBR Post-fire Median',
  false
);

// ============================================================
// 17. DISPLAY dNBR
// ============================================================

Map.addLayer(
  dNBR,
  {
    min: -0.3,
    max: 0.8,
    palette: [
      'blue',
      'cyan',
      'white',
      'yellow',
      'orange',
      'red'
    ]
  },
  'dNBR Median',
  true
);

// ============================================================
// 18. DISPLAY dNDVI
// ============================================================

Map.addLayer(
  dNDVI,
  {
    min: -0.5,
    max: 0.8,
    palette: [
      'blue',
      'white',
      'yellow',
      'orange',
      'red'
    ]
  },
  'dNDVI Median',
  false
);

// ============================================================
// 19. OBSERVATION COUNTS
// ============================================================

var preCount = preCollection.select('B8').count();

var postCount = postCollection.select('B8').count();

Map.addLayer(
  preCount,
  {
    min: 0,
    max: 10,
    palette: ['red', 'yellow', 'green']
  },
  'Pre-fire observation count',
  false
);

Map.addLayer(
  postCount,
  {
    min: 0,
    max: 10,
    palette: ['red', 'yellow', 'green']
  },
  'Post-fire observation count',
  false
);

// ============================================================
// 20. BURNED FOREST
// ============================================================

// Require at least one valid observation in both periods.

var validMask = preCount.gte(1)
    .and(postCount.gte(1));

dNBR = dNBR.updateMask(validMask).gte(0.27).selfMask();

Map.addLayer(
  dNBR,
  {
    min: 0,
    max: 1,
    palette: [
      'yellow',
      'orange',
     
    ]
  },
  'dNBR mask',
  true
);

// ============================================================
// 26. PRINT RESULTS
// ============================================================

print('Pre-fire image count:', preCollection.size());

print('Post-fire image count:', postCollection.size());

print('Pre-fire median:', medianPre);

print('Post-fire median:', medianPost);

print('Pre-fire NBR:', preNBR);

print('Post-fire NBR:', postNBR);

print('dNBR:', dNBR);

print('dNDVI:', dNDVI);

// ============================================================
// 27. FIRMS FIRE DETECTION
// ============================================================

var startFire = '2026-07-01';

var endFire = '2026-11-15';

var firms = ee.ImageCollection('FIRMS')
    .filterBounds(roi)
    .filterDate(startFire, endFire);

var t21 = firms.mosaic()
    .clip(roi)
    .select('T21');

var firesVis = {
  min: 325,
  max: 400,
  palette: ['red', 'orange', 'yellow']
};

Map.addLayer(
  t21,
  firesVis,
  'FIRMS Fire Hotspots',
  false
);

// ============================================================
// 28. FIRE VECTORS
// ============================================================

var zones = t21.gt(0).selfMask();

var vectors = zones.addBands(t21).reduceToVectors({
  geometry: roi,
  crs: t21.projection(),
  scale: 500,
  bestEffort: true,
  geometryType: 'polygon',
  eightConnected: false,
  labelProperty: 'zone',
  reducer: ee.Reducer.mean()
});

// Buffer around fire locations
var bufferDistance = 100;

var bufferedFires = vectors.map(function(feature) {
  return feature.buffer(bufferDistance);
});

Map.addLayer(
  vectors,
  {color: 'red'},
  'Original Fire Vectors',
  false
);

Map.addLayer(
  bufferedFires,
  {color: 'orange'},
  'Buffered Fire Zones',
  false
);

// ============================================================
// 29. dNBR WITH FIRMS FIRE BUFFER
// ============================================================

var dNBR_fires = dNBR
    .clipToCollection(bufferedFires);

Map.addLayer(
  dNBR_fires,
  {
    min: 0,
    max: 0.8,
    palette: [
      'yellow',
      'orange',
      'blue'
    ]
  },
  'dNBR FIRMS Burned Forest',
  true
);

// ------------------------------------------------------------
// 5. BURNED MASK + MINIMUM MAPPING UNIT (MMU)
// ------------------------------------------------------------
// dNBR threshold
var burnedRaw = dNBR_fires;//.gte(0.27).selfMask();

// Minimum mapping unit: 6.25 ha
// Sentinel 2 spatial resolution: 20 m
var MMU_HA = 6.25;
var PIXEL_SIZE = 10;//10;//30;

var PIXEL_AREA_HA = (PIXEL_SIZE * PIXEL_SIZE) / 10000;
var MIN_PATCH_PX = Math.ceil(MMU_HA / PIXEL_AREA_HA);

// 8-connected neighbourhood
var patch = burnedRaw.connectedPixelCount(
  MIN_PATCH_PX,
  true
);

// Remove patches smaller than MMU
var burned = burnedRaw
  .updateMask(patch.gte(MIN_PATCH_PX))
  .rename('burned');

print('Minimum patch size (pixels):', MIN_PATCH_PX);
print('Actual minimum patch area (ha):',
      MIN_PATCH_PX * PIXEL_AREA_HA);


Map.addLayer(
  burned,
  {
    min: 0,
    max: 1,
    palette: [
      'yellow',
       'red'
    ]
  },
  'dNBR FIRMS Burned Forest 6.25ha min',
  true
);
