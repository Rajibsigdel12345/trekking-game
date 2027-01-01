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

Nine treks share the character, rides, survival, shop and XP. Press N or use the pause menu to choose; each keeps its own progress. treks.js lists them. Adding ?trail= and a name to the address opens one directly: classic, south, north, tilicho, ebc (Lukla to Everest Base Camp), mardi (Mardi Himal), manaslu (Jagat to Larke Pass), phoksundo (Dunai to Shey Phoksundo Lake) or langtang (Syabrubesi to Kyanjin Ri). Adding ?play starts on the ground without the opening flight; the tests do this.

The Jhinu (south), Humkhola (north) and Khangsar to Tilicho Lake (tilicho) treks run the trail kit's own code, kept unchanged in kit/ except for the address of its pictures (pictures.js) and one line at the end of kit/terrain.js, addTrail, through which the game adds treks of its own. kit-route.js presents a kit trail as a game route and kit-scene.js supplies its ground, walls and walking limits. On the north trek, stone steps on the right just before the flag bridge lead down to the beach at Phutphute Waterfall. node tests/kit-trails-test.mjs walks all three trails, including those steps in both directions.

The kit's drawn mountains round these three treks are replaced by the real ones: Annapurna South, Machhapuchhre and the sanctuary, the north face of Annapurna I, Tilicho Peak and the Great Barrier (trails/real.js, entries "...-real" in trails/land.json). Path, villages, bridges and the ground beside the path stay the kit's. To see the kit's own mountains again, take the trek out of the list in trails/real.js.

### Treks made for this game

trails/ holds one file for each of the five new treks, on top of trails/common.js. Each file lists villages, bridges, water, plants and walls along the path. A trek of many days is walked in one and a half to two kilometres: round each named place the land is the real land of that place at a scale of 1:5, and between two places one fades into the next. The land comes from open data: build-treks.py cuts it from Copernicus GLO-30 elevation and colours it with Sentinel-2 pictures; paths, rivers and place names come from OpenStreetMap. It writes trails/<name>-heights.js and public/trail/textures/massif_*.jpg; what it cuts is listed in trails/land.json. There "carved" deepens ribs and gullies on the high faces (finer than the 30 m of the data, so these are made up) and "blown" [from, to, how much] takes the snow off the highest rock, as on Everest; "tone" [red, green, blue] colours the bare rock, darker and warmer at Phoksundo. trek-models.js builds what the kit lacks: Namche's houses, the Tengboche monastery, tents of the base camps, mani walls and gates. settle.js lets walls, tents and signs follow the slope they stand on, fallwall.js raises the rock wall behind a high waterfall, cloudsea.js lays cloud in the valley under Mardi Himal, kit-rim.js joins the near ground with the mountains and cuts them into tiles, so that only those in view are drawn.

A hanging bridge stands straight along the z axis, so the path must run straight on to it; test.mjs checks that on every trek. Before its pillars the way narrows to the boards (confine in kit-scene.js, limit in main.js), so that nobody ends up beside the bridge.

The villages live. fields.js sows barley, potatoes and buckwheat on terraces beside them (fields in a trail's file), hearth.js lets the kitchen fires smoke, most in the morning and evening, on every trek, and homes.js decides what is heard from the houses: a rooster in the morning, somebody splitting wood, horns, drum and bell near a monastery. A log bridge in a trail's file cuts its own gully with a brook under it (trails/common.js).

A big village climbs its slope: town:[[from, to, near, far, rows, style]] in a trail's file sets houses from `near` to `far` metres beside the path (minus is the left side), with style namche, stone or bright. hillside.js draws them all together in a few calls, for the eye only: one cannot walk to them. autumn:t=>k turns that share of the bushes red and yellow.

villagers.js puts three people into the village one is near to: Didi, who keeps a lodge and calls the trekker in for tea (E or Talk; a cup warms and refreshes, once every five minutes), an old man with a prayer wheel and a woman who winnows grain. main.js finds their places by itself: level ground beside the path, before a house (`hamlets`, `locals`). They go indoors at night and in rain, and only while nobody looks. What they say is `home` in stories.js.

A further trek needs a line in treks.js, a box in build-treks.py, a file in trails/ and a picture public/trail/images/<name>.jpg.

## Starting and loading

start.js runs first. It knows only the list of treks and the screen: on the first visit it shows the nine treks, on a phone it asks for one touch (browsers fill the screen only right after one), and then it loads main.js for the one trek that was chosen. kit-needs.js works out which models that trek uses; the others are never loaded. The horse comes when it is needed.

The pictures of stone, ground and leaves are used as AVIF from public/pics: small for phones and Low, full for the others (pictures.js). After changing a picture in public/trail/textures, public/pbr or public/land, or a trek picture in public/trail/images, run python build-pictures.py. Browsers without AVIF get the originals.

graphics.js asks the browser to build the shaders as soon as light and sky are set (draw.early), and hands textures to the graphics card while it waits. public/_headers tells Netlify how long browsers may keep the files.

## Photo mode and a clear view

O, or Photo on a phone, stops the world, takes every panel away and lets the camera move by itself (freecam.js): drag to look, W A S D or the stick to move, Q and E down and up, the wheel or two fingers for the lens. Space or Take photo saves a PNG of about four million points, gathered over several frames. Weather, time and the trekker can be changed or hidden there. P is the selfie. U hides and shows the panels while walking. Selfies and photos are made by darkroom.js: Tall 9:16 gives 1080 x 1920 for reels, Trek name writes the trek and trekkinggame.com on the picture, and Share opens the phone's own share sheet where the browser can share files (only on https addresses).

## Moving the buttons

Move the buttons (on a computer: Move the panels) in the menu, in the settings or behind the three dots unlocks them: drag one to a new place, touch it and press - or +, then Lock. arrange.js keeps the places as shares of the screen, for phones and computers separately, in the saved game. --low in hud.css and phone.css is the room under everything at the bottom edge, where a host may show a line of its own.

## Colours

The grading is one formula for all presets, CustomToneMapping in graphics.js; the light of every time of day is in looks at the top of kit-sky.js.

## Opening flight

opening.js flies over the best places of the trek, shows its name and lands behind the trekker. The points of every flight are in films at the top, as metres along the path, to the side and above the ground. Any key or tap skips it. On a trek already begun only the landing plays. It can be turned off in the settings, and stays off when the system asks for less motion.

## On a phone

screen.js asks for the whole screen and landscape at the first touch; where the browser refuses (Safari on iPhone) the game turns itself on its side. touch.js has one free stick for the left thumb, a few round buttons on the right and a menu behind three dots; phone.css lays them out and keeps the subtitles between them. manifest.webmanifest lets people put the game on their home screen. Chrome makes no click for a touch that follows a swipe, or while another finger is down. screen.js therefore presses the button itself when no click comes within 90 ms, and never twice.

To play on a phone in the same Wi-Fi, run npm run dev -- --port 5174 --host and open the address printed after Network on the phone. Such an address is plain http, so browsers withhold a few functions there (crypto.randomUUID, the wake lock); the game does without them.

## Name, pictures and search engines

index.html supplies the shared SEO metadata and VideoGame structured data. seo.js updates the browser title and descriptions when a trek loads. The canonical URL and sitemap point to the landing page. Set SITE_URL to the production origin when building outside Netlify. On Netlify the build also accepts its URL variable.

pages.js writes a plain page for every trek (/treks/ and /treks/<name>/, names in treks.js): what one walks past, the stops, the real facts and two pictures from the game in public/trail/images/walk. The build writes them together with robots.txt and sitemap.xml; npm run dev serves them on the spot. On Netlify the address of the site comes from its own variable URL, so nothing has to be set. Anywhere else set SITE_URL.

## Real trek facts

facts.js holds distance, days, height, season and permits of the real treks, each with its sources and the day they were read (checked). They show on the start page, in the menu and on the readable pages, always marked as real and apart from the shortened walk in the game. Fees change: read the sources again from time to time and change checked with them.

## First lesson, notes and passport

lesson.js shows walking, looking round and running on the first visit, for keys or for thumbs; each step is done by doing it, and Skip or Enter ends it. Settings has Show me the controls. Links with ?play and players who have already reached a stop do not get it.

hints.js holds eight short notes about real trekking (altitude sickness, cold, water, walking slowly, porters, pack animals, rubbish). Each comes once, when the walk gives the reason: strain, cold, thirst or fatigue on the meters, 2,450 metres of height, porters or mules close by. All can be read again in the Journal under Notes from the trail, with links to their sources, and can be switched off.

passport.js keeps a stamp for every finished trek, with the day of the first time (Journal, Trek passport).

## Counting visitors

measure.js counts which trek is started, how far people get and who finishes, and whether it was a phone. No cookies, no names. It is off until an address is given at build time: VITE_COUNT_URL=https://NAME.goatcounter.com/count. Players can switch it off in the settings, and browsers that ask not to be tracked are not counted.

steady.js eases the camera over steps, bumps and walls. node tests/steady-test.mjs walks every trek in both views and fails if the camera jerks more than the kit's own walker does.

The look comes from the ABC trail kit in public/trail (models and textures). kit-models.js loads and instances the models, kit-village.js adds the kit's Chhomrong street, chorten and flag lines, kit-ground.js holds the ground material and mountains, kit-sky.js the sky, sun and haze. Mountain heights, their colour and the land cover are baked into public/land by build-land.py; see [REGION.md](REGION.md). Low quality also reduces plants, tree distance and texture size, and is the default on touch devices until a preset is chosen.

## Moving, resting and company

The guide (guide.js) greets you at the start. X sits down and stands up again; sitting rests the legs. Q drinks from the bottle, standing or sitting. B chooses a ride: horse, bicycle or motorbike. Two mountain dogs, Kalu and Seti, come over by themselves in the first minute and trek with you, also after a jump on the map; Z pets the nearest one or whistles for them. E talks to the guide at the start and to anyone near you on the trail. On phones and tablets a thumb stick and round buttons replace the keys.

Boots, hooves, paws and tyres leave prints in snow, and rain fills puddles on the path. Snow gathers while it falls, stays when the sky clears and thaws only in warm air or rain (materials.js). solids.js stops walkers, riders and dogs at the real shape of walls, houses, posts, rocks and trunks, and lets them slide along it. The bicycle and motorbike have sprung wheels that follow the ground (riding.js, parts.js, bike.js); the horse (horse.js) and the dogs (dog.js, dogs.js, gaits.js, flesh.js) walk, trot and run with feet that stay planted. rig.js places the trekker's hands and feet on bars, reins and bottles. tracks.js draws prints, puddles and snow detail, particles.js rain, snow, dust, spray and breath, feel.js decides when they appear.

graphics.js draws High and Epic at a resolution that follows the computer's speed, then gathers several frames into one sharp picture and adds ambient occlusion, sunlit air, glow, motion blur and colour grading. Low draws the scene plainly with the same colours. On phones crisp.js draws Low and Medium finer, step by step, while frames stay fast. crags.js adds rock and snow detail to the far mountains, and dark juniper shrubs on warm earth and turf that is too far away for real plants; steep ground close by gets beds, hollows and cracks from the same rock picture in kit-scene.js (wallK).

K switches the headlamp (headlamp.js); at night it comes on by itself. L takes out the binoculars (glass.js), which name peaks, animals and people. cloudscape.js paints heaped clouds into a map of the sky once for each light and weather; kit-sky.js only reads that map, so clouds cost little.

## Weather, voices and people

Weather and time of day change only when the player changes them, and are saved. T goes to the next weather and Y to the next time of day; while the strip shows, keys 1 to 8 or a click choose directly. On a phone, tap the weather box. The pause menu has the same choices (mood.js).

Three pairs of people walk every trail in both directions (people.js draws them, folk.js moves them and decides what they do). They greet the trekker and each other, walk along for a while, make way, and talk about what comes up: bridges, waterfalls, temples, camps, weather, dogs, rides. All lines, Nepali with English, are in stories.js. To add one, append a line list to a topic there.

The trekker, and everybody else who shares the body, is trekker.glb: a light copy of character_new.glb (2 MB instead of 15, and a sixth of the graphics memory). After changing the full model, run python build-trekker.py.

caravan.js brings mule trains in the valleys, loaded yaks above 3350 m and yaks grazing on high pastures. They walk with the gaits of the other animals, keep to the side the trekker leaves free, wait when somebody stands before them and squeeze past after three seconds. Their bells are made in travel-audio.js.

wild.js holds the birds one meets on the ground: danphe (a shining cock and two hens) beside the path where the forest gets high, and yellow-billed choughs around the highest camps. They peck and step about, and fly up with a whistle when somebody comes too near; choughs land again, danphe come back another time. The wild goats are herds of caravan.js without a path: jharal (Himalayan tahr) on the southern treks, naur (blue sheep) behind the range; the list is `goat` in main.js. They run when one comes nearer than 17 metres, so the binoculars are the way to see them. main.js looks for good places little by little while one walks (`scout`), and prepares the shapes while the trek loads (`warm`). The journal lists what was found and where to look for the rest.

speech.js shows the subtitle and speaks. It uses the browser's own Nepali voice (Edge has two), or a Hindi voice reading the same letters (Chrome), and otherwise makes the syllables itself. Browser voices marked online send the text of the line, which is always one from stories.js, to the browser's maker to be spoken.

The trekker breathes harder on climbs, grunts on high steps, sighs when sitting down, shivers in the cold and hums on easy ground (feel.js, travel-audio.js).

nature.js adds recordings from the Himalaya to the wind, rivers and steps the game makes itself: birds in the forest by day, cicadas low down and in the evening, and prayer flags flapping close by. mix() says how loud each is from height, weather, hour and place. The files in public/sound are loops with a quarter of a second to spare at both ends; their makers and licences are in public/credits.txt. J, the menu and the settings switch the sound off, quiet or on; everything goes through the one gain in ambience.js (loudness), and the browser's own voices follow it.

## Lakes

lake.js draws the still water of the kit trails: Tilicho Lake and its tarn, Panchakunda Lake, the dam pond and the pool at Phutphute. The kit's places and shapes stay. The water mirrors sky, mountains and shore in a small extra picture (only within 140 m of a lake, every second frame), takes its depth from the ground below, ruffles with the chosen wind, shows rings in rain, and grows ice along cold shores when it snows. Colours, clearness and ice per lake are in kinds at the top. The south and Chhomrong treks have only running water and the small pond before Annapurna Base Camp. The new treks have Phoksundo Lake and Birendra Lake.

## Running water

stream.js draws every river, stream and fall of all treks as one kind of water. Give streams(scene,lines) lines that run downhill, then call pour(scene) once: it makes the calm stretches, the falls with loose water in front of them, the boil, spray and mist where they land, and lets a line that ends in another one run in under its surface. tumble() turns a steep line into pools and drops first. shore.js adds ledges and boulders. valley.js uses this for the mapped trek; kit-water.js for the kit trails, where it also cuts the river bed into the drawn ground. On High and Epic the water shows the bed through itself and mirrors the picture; on Low and Medium it is blended over the ground. Streams are drawn in fine pieces within 110 m and as plain bands further off.

wade.js is the contact: rings, drops, foam and sound under feet, paws, hooves and wheels, clothes and fur that are wet up to the water line and dry again, the drag of deep water and the limit of how deep one can go. Dogs swim where they cannot stand and shake themselves afterwards.

## Stone

stone.js holds the step stones and what weather and place do to all stone. The steps are single split slabs of gneiss, slate, quartzite or granite, so they no longer look like the house walls. climate({forest,metres,rock}) describes a trek: where its woods are, how high a place lies and which rocks are common at that height. From that, and from the water nearby, every stone gets its rock, moss, damp and lichen. Rain darkens and wets them, snow lies on their tops. The surfaces come from build-stone.py.

## Trees and bushes

grove.js shows trees and bushes as models with real leaves close by and as pictures far off, and lets the two dissolve into each other in the same place. forest.js feeds it on the mapped trek, kit-plants.js on the kit trails. Grass and tussocks within about 15 m are drawn blade by blade on High and Epic.

The ground one sees is a net of points and lies a little higher or lower than the calculated land away from the path. seat.js puts every plant, stone and far tree of the kit trails on that net, and animals use it too (`sod` in main.js), so that nothing floats.

Haze has two parts (scene.fog in main.js, kit-sky.js): that of the air, which hides far mountains, and mist in the woods, which ends where the woods end.

A new trek needs: a height function, lines for its water, a climate for its stones, and lists of its trees and shrubs. Everything else in these four sections is shared.

## Trailer

The vertical trailer promo/trekquest-trailer.mp4 (1080 x 1920, 31.8 s) is filmed in the game. promo/shots.mjs lists the shots, promo/plan.mjs tempo, cuts and words, promo/music.mjs makes the music. With the server running: node build-trailer.mjs shots films (URL= for another address), node promo/cut.mjs puts it together. SIZE=1200x630 films in another format, and node promo/social.mjs makes public/social.jpg and the cover picture from such stills. ffmpeg and Chrome must be installed.

## Verification

These need the server and Chrome; TREK_URL= gives another address. node tests/opening-test.mjs checks the opening flight, node tests/phone-test.mjs the phone layout, node tests/controls-test.mjs the start page, moving the buttons and photo mode (ONLY=wayIn,moving,upright,pictures picks parts), node tests/bridge-test.mjs crosses every bridge on foot and with each ride, and comes to the hanging bridges from two metres beside the path, node tests/home-test.mjs meets the villagers, node tests/wild-test.mjs the wild animals, node tests/caravan-test.mjs meets and overtakes the pack animals, also on bridges, node tests/seo-test.mjs checks the page head, node tests/village-test.mjs the fields, kitchen smoke, home sounds and log bridges.

node tests/share-test.mjs checks the trek facts, the pictures to share and the counting, node tests/sound-test.mjs measures the sound and its switch, and node tests/notes-test.mjs goes through the first lesson with keys and with thumbs, the notes and the passport (ONLY=keys,thumbs,notes,passport for single parts). node tests/seo-test.mjs also opens every readable page and follows its links.

node tests/lake-test.mjs checks depth, mirror image, ice and cost control of every lake.

node tests/water-test.mjs wades into the pool at Phutphute, checks that no stream has a gap between its near and far pieces, that step stones suit their place, and walks up to trees on four treks to see that none vanishes. It also climbs down into streams beside the fords and out again. ONLY=wading,streams,fords,kitStones,trees picks parts of it.

node tests/folk-test.mjs covers the weather choice, the trekker's sounds, and the people: greetings, stories, making way and subtitles on a phone.

node tests/scenery-test.mjs fails if scenery changes alter walkable heights or obstacles. node tests/life-test.mjs covers sitting, drinking, dogs, prints in snow, snow that stays, and walking and riding into walls, posts and trees. node tests/features-test.mjs covers menus, camp services, presets, resume, rescue and touch defaults. Both accept TREK_URL when the server is not on port 5173.

Run node tests/terrain-test.mjs with the development server active to capture terrain and mountain previews.

Run npm.cmd test and npm.cmd run build. With Vite running at http://localhost:5173 and Chrome installed, node tests/traverse.mjs captures the map and start and simulates the whole assisted trek with rests at the checkpoints.




## Google Analytics

Set GA_MEASUREMENT_ID in Netlify's production build environment to the G- ID from the TrekQuest Google Analytics 4 web data stream. Redeploy and open the production site, then check Reports > Realtime in Google Analytics. The tag records page views and is omitted when the ID is absent, in the Vite dev server, and on Netlify previews.
