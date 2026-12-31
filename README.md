# TREKQUEST | Browser alpha

Run npm.cmd install after a fresh checkout, then npm.cmd run dev. Open the local address Vite prints in Chrome or Edge with WebGL 2 enabled. Keep the same browser and address to retain local progress. Use npm.cmd run build for a static dist folder served over HTTP.

## Annapurna Base Camp

Start at New Bridge, cross the Jhinu long bridge to Jhinu Danda and climb to Chhomrong. Press M for the north-up route map. Press F and hold W for assistance, or use WASD and the mouse to walk freely. V switches cameras, C toggles jogging and Shift sprints. Rest with R at the flags and manage supplies with I. Visit Jhinu Danda, Chhomrong, Sinuwa, Bamboo, Dovan, Himalaya, Deurali and Machhapuchhre Base Camp in order before the westward approach to Annapurna Base Camp.

The playable world uses 1:4 scale: four mapped metres are one metre to walk, and people and houses are life-size. The scale is set in geography.js. Map distances follow the source polyline. Walked distance reflects the player's own path, which can cut across bends. Camp elevations are approximate. The mountains within 48 km are the real ones, from Copernicus elevation, coloured by a Sentinel-2 picture of 26 October 2026. Trees on the slopes stand where ESA WorldCover maps forest; tree kinds, plants beside the path, structures, terrace details, snow near the path and weather are illustrative. Use the game for entertainment only.

## Map data

The track in data/annapurna.json is derived from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) and available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). It was extracted with Overpass using highway ways in the box 28.405, 83.80, 28.54, 83.94. The shortest connected path between the Chhomrong, Machhapuchhre camp approach and ABC nodes was projected into local meters. The section from New Bridge to Chhomrong was added by extend-trail.py from the wider box 28.36, 83.78, 28.55, 83.95; distances are 0 at Chhomrong and negative below it. Track columns are cumulative meters, east, north from the latitude/longitude origin. Use 97,900 meters per degree longitude and 110,830 per degree latitude.

The [regional build guide](REGION.md) documents Copernicus elevation, mapped sites, glacier outlines, licensing, limitations and regeneration.

The additional waterways, bridge and stair intervals, and Chhomrong building centroids in data/valley.json are derived from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Coordinates use local game units, while intervals use mapped meters along the trail. Water levels, paving, lodge spacing, bridge geometry and stair turns are adapted to the compressed terrain.

## Trail scenery

The [vlog preview](https://www.youtube.com/watch?v=Omdf4okU8Ec) and Nepal 8th Wonder?s [Annapurna trek photo journal](https://nepal8thwonder.com/annapurna-base-camp-trek/) informed the green-season scenery. Waymarks, hillside falls, lodge details and prayer flags are generated for the game. Their positions are illustrative.

## Scenery

Four treks share the character, rides, survival, shop and XP. Press N or use the pause menu to choose; each keeps its own progress. Adding ?trail=classic, ?trail=south, ?trail=north or ?trail=tilicho to the address opens one directly.

The Jhinu (south), Humkhola (north) and Khangsar to Tilicho Lake (tilicho) treks run the trail kit's own code, kept unchanged in kit/. kit-route.js presents a kit trail as a game route and kit-scene.js supplies its ground, walls and walking limits. On the north trek, stone steps on the right just before the flag bridge lead down to the beach at Phutphute Waterfall. node tests/kit-trails-test.mjs walks all three trails, including those steps in both directions.

steady.js eases the camera over steps, bumps and walls. node tests/steady-test.mjs walks every trek in both views and fails if the camera jerks more than the kit's own walker does.

The look comes from the ABC trail kit in public/trail (models and textures). kit-models.js loads and instances the models, kit-village.js adds the kit's Chhomrong street, chorten and flag lines, kit-ground.js holds the ground material and mountains, kit-sky.js the sky, sun and haze. Mountain heights, their colour and the land cover are baked into public/land by build-land.py; see [REGION.md](REGION.md). Low quality also reduces plants, tree distance and texture size, and is the default on touch devices until a preset is chosen.

## Moving, resting and company

The guide (guide.js) greets you at the start. X sits down and stands up again; sitting rests the legs. Q drinks from the bottle, standing or sitting. B chooses a ride: horse, bicycle or motorbike. Two mountain dogs, Kalu and Seti, come over by themselves in the first minute and trek with you, also after a jump on the map; Z pets the nearest one or whistles for them. E talks to the guide at the start and to anyone near you on the trail. On phones and tablets a thumb stick and round buttons replace the keys.

Boots, hooves, paws and tyres leave prints in snow, and rain fills puddles on the path. Snow gathers while it falls, stays when the sky clears and thaws only in warm air or rain (materials.js). solids.js stops walkers, riders and dogs at the real shape of walls, houses, posts, rocks and trunks, and lets them slide along it. The bicycle and motorbike have sprung wheels that follow the ground (riding.js, parts.js, bike.js); the horse (horse.js) and the dogs (dog.js, dogs.js, gaits.js, flesh.js) walk, trot and run with feet that stay planted. rig.js places the trekker's hands and feet on bars, reins and bottles. tracks.js draws prints, puddles and snow detail, particles.js rain, snow, dust, spray and breath, feel.js decides when they appear.

graphics.js draws High and Epic at a resolution that follows the computer's speed, then gathers several frames into one sharp picture and adds ambient occlusion, sunlit air, glow, motion blur and colour grading. Low draws the scene plainly with the same colours. On phones crisp.js draws Low and Medium finer, step by step, while frames stay fast. crags.js adds rock and snow detail to the far mountains.

## Weather, voices and people

Weather and time of day change only when the player changes them, and are saved. T goes to the next weather and Y to the next time of day; while the strip shows, keys 1 to 8 or a click choose directly. On a phone, tap the weather box. The pause menu has the same choices (mood.js).

Three pairs of people walk every trail in both directions (people.js draws them, folk.js moves them and decides what they do). They greet the trekker and each other, walk along for a while, make way, and talk about what comes up: bridges, waterfalls, temples, camps, weather, dogs, rides. All lines, Nepali with English, are in stories.js. To add one, append a line list to a topic there.

speech.js shows the subtitle and speaks. It uses the browser's own Nepali voice (Edge has two), or a Hindi voice reading the same letters (Chrome), and otherwise makes the syllables itself. Browser voices marked online send the text of the line, which is always one from stories.js, to the browser's maker to be spoken.

The trekker breathes harder on climbs, grunts on high steps, sighs when sitting down, shivers in the cold and hums on easy ground (feel.js, travel-audio.js).

## Lakes

lake.js draws the still water of the kit trails: Tilicho Lake and its tarn, Panchakunda Lake, the dam pond and the pool at Phutphute. The kit's places and shapes stay. The water mirrors sky, mountains and shore in a small extra picture (only within 140 m of a lake, every second frame), takes its depth from the ground below, ruffles with the chosen wind, shows rings in rain, and grows ice along cold shores when it snows. Colours, clearness and ice per lake are in kinds at the top. The south and Chhomrong treks have only rivers (materials.js).

## Verification

node tests/lake-test.mjs checks depth, mirror image, ice and cost control of every lake.

node tests/folk-test.mjs covers the weather choice, the trekker's sounds, and the people: greetings, stories, making way and subtitles on a phone.

node tests/scenery-test.mjs fails if scenery changes alter walkable heights or obstacles. node tests/life-test.mjs covers sitting, drinking, dogs, prints in snow, snow that stays, and walking and riding into walls, posts and trees. node tests/features-test.mjs covers menus, camp services, presets, resume, rescue and touch defaults. Both accept TREK_URL when the server is not on port 5173.

Run node tests/terrain-test.mjs with the development server active to capture terrain and mountain previews.

Run npm.cmd test and npm.cmd run build. With Vite running at http://localhost:5173 and Chrome installed, node tests/traverse.mjs captures the map and start and simulates the whole assisted trek with rests at the checkpoints.



