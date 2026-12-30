# TREKQUEST | Browser alpha

Run npm.cmd install after a fresh checkout, then npm.cmd run dev. Open the local address Vite prints in Chrome or Edge with WebGL 2 enabled. Keep the same browser and address to retain local progress. Use npm.cmd run build for a static dist folder served over HTTP.

## Annapurna Base Camp

Start at Chhomrong. Press M for the north-up route map. Press F and hold W for assistance, or use WASD and the mouse to walk freely. V switches cameras, C toggles jogging and Shift sprints. Rest with R at the flags and manage supplies with I. Visit Sinuwa, Bamboo, Dovan, Himalaya, Deurali and Machhapuchhre Base Camp in order before the westward approach to Annapurna Base Camp.

The playable world uses 1:8 scale. Map distances follow the source polyline. Walked distance reflects the player's own path, which can cut across bends. Camp elevations are approximate. The skyline is fixed to the regional elevation grid. Structures, vegetation, terrace details, snow cover and weather are illustrative. Use the game for entertainment only.

## Map data

The track in data/annapurna.json is derived from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) and available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). It was extracted with Overpass using highway ways in the box 28.405, 83.80, 28.54, 83.94. The shortest connected path between the Chhomrong, Machhapuchhre camp approach and ABC nodes was projected into local meters. Track columns are cumulative meters, east, north from the latitude/longitude origin. Use 97,900 meters per degree longitude and 110,830 per degree latitude.

The elevation grid uses [Tilezen Terrarium terrain](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) from USGS / NOAA, zoom 11 tiles x 1500-1501 and y 854-855. Rows go north and columns go east in 64 m intervals with the origin at row 40, column 40. The game smooths the profile and adjusts it to camp heights. The mapped route and grid ship with the game and require no map service at runtime.

The surrounding terrain in public/annapurna-heights.bin uses the same Tilezen source over tiles x 1499?1502 and y 852?856. Samples are signed little-endian 16-bit meters on a 526 by 626 grid at 64 m spacing starting 12,800 m south and west of the origin. The inner mesh keeps the original route elevation grid.

The additional waterways, bridge and stair intervals, and Chhomrong building centroids in data/valley.json are derived from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Coordinates use local game units, while intervals use mapped meters along the trail. Water levels, paving, lodge spacing, bridge geometry and stair turns are adapted to the compressed terrain.

## Trail scenery

The [vlog preview](https://www.youtube.com/watch?v=Omdf4okU8Ec) and Nepal 8th Wonder?s [Annapurna trek photo journal](https://nepal8thwonder.com/annapurna-base-camp-trek/) informed the green-season scenery. Waymarks, hillside falls, lodge details and prayer flags are generated for the game. Their positions are illustrative.

## Verification

Run node terrain-test.mjs with the development server active to capture nine clear-weather terrain previews.

Run npm.cmd test and npm.cmd run build. With Vite running at http://localhost:5173 and Chrome installed, node traverse.mjs captures the map and start and simulates the whole assisted trek with rests at the checkpoints.
