# Annapurna environment build

Three.js / Vite uses the existing Chhomrong to ABC game, not a general GIS viewer. The 24.8 km route runs from New Bridge. Chainage is 0 at Chhomrong and negative below it, so older places, intervals and saves keep their numbers. It retains the original checkpoint order after Chhomrong, assist, IK, player GLB, ride modes, survival, rewards, map visits and save format. Ghandruk lies outside the playable route.

## Rebuild

Run from the repository root. Keep raw files outside public. Install Python 3, numpy and rasterio in a build environment. No Python or GIS service is needed at runtime.

1. Download the [Copernicus GLO-30 COGs](https://registry.opendata.aws/copernicus-dem/) from https://copernicus-dem-30m.s3.amazonaws.com/ using keys Copernicus_DSM_COG_10_N28_00_E083_00_DEM/Copernicus_DSM_COG_10_N28_00_E083_00_DEM.tif and the same key with both E083 replaced by E084. Save as abc83.tif and abc84.tif.
2. Export Overpass JSON from https://overpass.kumi.systems/api/interpreter with the following query. The build reads only the selected features. The earlier OSM path and valley extracts remain inputs. Save raw responses for repeatability as live mapping changes.

~~~overpass
[out:json][timeout:65][bbox:28.405,83.80,28.55,83.95];
(nwr[building];nwr[tourism];nwr[amenity];nwr[natural];nwr[place];nwr[historic];nwr[man_made];way[bridge];way[highway];way[waterway];);
out geom;
~~~

3. Run python build-region.py abc-osm.json abc83.tif abc84.tif. This overwrites processed data. Rebuild the illustrative memorial with sculta eval --scene -o public/chorten.glb assets/chorten.sculta. Sculta 0.6 CLI and MCP support GLB geometry and material colors. The runtime loads the CLI export on approach. No external service, UV photographs or Blender needed. The [MIT engine](https://github.com/wrong-nebula/sculta) permits commercial use. Other assets retain their own licences.
4. Run npm test and npm run build, then npm run dev. With Chrome and localhost:5173 active run node tests/traverse.mjs and node tests/terrain-test.mjs. Review screenshots, network errors, route completion and renderer counters. The five render submissions measure CPU submission time, not sustained FPS or GPU memory.

## Geography and limits

[Data credits](public/credits.txt) apply. GLO-30 is a one arcsecond surface model with WGS84 coordinates and EGM2008 heights. Global vertical accuracy specifications cannot guarantee a particular cliff, forest floor or summit. Bilinear resampling to signed little endian metre heights uses the existing local linear projection described in README. Origin is column and row 400 of the 1051 by 1251 lattice, increasing east and north at 32 m. One scene unit is four metres on all axes (scale in geography.js). The place and line files still hold metres / 8; mapped.js converts them. The 459 by 651 corridor starts at column 320 and row 240. Outer strips share boundaries, with 64 m southern detail and fallback. The inner surface connects coarse triangles to a finer walking mesh. Trail heights are locally smoothed and anchored to existing approximate camp values. Terraces, stream beds, camp pads and path cuts modify local relief. Peak labels give nominal elevations, not raster maxima.

OSM derived JSON and glacier mask are available under ODbL 1.0. The extract yielded 462 candidate building centres and 55 closed glacier outlines, with incomplete coverage beyond the query bounds. Complex relations and holes need separate review. Buildings are thinned for slope, spacing and walking clearance. Landmark offsets in sites.json measure distance to the nearest track vertex in game units. Gumba and cave geometry are set back for clearance. Temple and memorial use mapped centres. Bridge decks, suspension hardware, mountain lodges, signs, fields, waterfall, vegetation and snow are interpretations. No verified locations for additional mani walls or tent camps were identified. [Nepal National Geoportal](https://nationalgeoportal.gov.np/) and [OSGeo Nepal](https://osgeonepal.org/Projects/databank/) were reviewed as catalogues. No additional layer with confirmed route coverage and redistribution terms was imported.

JPEG textures use the existing Poly Haven cache. No GPU compressed textures yet. Terrain chunks share normals and positions. Instanced scenery uses 128 unit cells. Terrain strips load sequentially and remain resident. Core corridor and path meshes still build at startup. Modern browsers with top level await are required.

## Other regions

Work in a separate copy of the region inputs and output paths. Extract connected OSM highway ways and route through ordered verified stop nodes as in README. Supply origin, track and stops in the same format, reproject valley lines and intervals, update the local metres per degree for latitude in both Python and geography.js. Update site IDs, bounds, camp names, camera targets, altitude bands and any route-specific placements in landmarks, valley, wayside and world. Keep within the documented lattice or change dimensions in both builder and runtime. Rebuild with all intersecting tiles, check for voids and compare track samples with mapped control points before registering a new route in campaign.js. The current UI and progression still assume one route.
