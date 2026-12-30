# TREKQUEST | Browser alpha

Run npm.cmd install after a fresh checkout, then npm.cmd run dev. Open the local address Vite prints in Chrome or Edge with WebGL 2 enabled. Keep the same browser and address to retain local progress. Use npm.cmd run build for a static dist folder served over HTTP.

## Annapurna Base Camp

Start at Chhomrong. Press M for the north-up route map. Press F and hold W for assistance, or use WASD and the mouse to walk freely. V switches cameras, C toggles jogging and Shift sprints. Rest with R at the flags and manage supplies with I. Visit Sinuwa, Bamboo, Dovan, Himalaya, Deurali and Machhapuchhre Base Camp in order before the westward approach to Annapurna Base Camp.

The playable world uses 1:8 scale. Map distances follow the source polyline. Walked distance reflects the player's own path, which can cut across bends. Camp elevations are approximate. The surrounding mountains come from the ABC trail kit and are not survey data; peak labels point to the kit summit nearest the real bearing. Structures, vegetation, terrace details, snow cover and weather are illustrative. Use the game for entertainment only.

## Map data

The track in data/annapurna.json is derived from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) and available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). It was extracted with Overpass using highway ways in the box 28.405, 83.80, 28.54, 83.94. The shortest connected path between the Chhomrong, Machhapuchhre camp approach and ABC nodes was projected into local meters. Track columns are cumulative meters, east, north from the latitude/longitude origin. Use 97,900 meters per degree longitude and 110,830 per degree latitude.

The [regional build guide](REGION.md) documents Copernicus elevation, mapped sites, glacier outlines, licensing, limitations and regeneration.

The additional waterways, bridge and stair intervals, and Chhomrong building centroids in data/valley.json are derived from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Coordinates use local game units, while intervals use mapped meters along the trail. Water levels, paving, lodge spacing, bridge geometry and stair turns are adapted to the compressed terrain.

## Trail scenery

The [vlog preview](https://www.youtube.com/watch?v=Omdf4okU8Ec) and Nepal 8th Wonder?s [Annapurna trek photo journal](https://nepal8thwonder.com/annapurna-base-camp-trek/) informed the green-season scenery. Waymarks, hillside falls, lodge details and prayer flags are generated for the game. Their positions are illustrative.

## Scenery

Four treks share the character, rides, survival, shop and XP. Press N or use the pause menu to choose; each keeps its own progress. Adding ?trail=classic, ?trail=south, ?trail=north or ?trail=tilicho to the address opens one directly.

The Jhinu (south), Humkhola (north) and Khangsar to Tilicho Lake (tilicho) treks run the trail kit's own code, kept unchanged in kit/. kit-route.js presents a kit trail as a game route and kit-scene.js supplies its ground, walls and walking limits. On the north trek, stone steps on the right just before the flag bridge lead down to the beach at Phutphute Waterfall. node tests/kit-trails-test.mjs walks all three trails, including those steps in both directions.

steady.js eases the camera over steps, bumps and walls. node tests/steady-test.mjs walks every trek in both views and fails if the camera jerks more than the kit's own walker does.

The look comes from the ABC trail kit in public/trail (models, textures and mountain heights). kit-models.js loads and instances the models, kit-village.js adds the kit's Chhomrong street, chorten and flag lines, kit-ground.js holds the ground material and mountains, kit-sky.js the sky, sun and haze. Walkable heights within 84 units of the route still come from the game's own elevation data. Low quality also reduces plants, tree distance and texture size, and is the default on touch devices until a preset is chosen.

## Verification

node tests/scenery-test.mjs fails if scenery changes alter walkable heights or obstacles. node tests/features-test.mjs covers menus, camp services, presets, resume, rescue and touch defaults. Both accept TREK_URL when the server is not on port 5173.

Run node tests/terrain-test.mjs with the development server active to capture terrain and mountain previews.

Run npm.cmd test and npm.cmd run build. With Vite running at http://localhost:5173 and Chrome installed, node tests/traverse.mjs captures the map and start and simulates the whole assisted trek with rests at the checkpoints.
