# Research: real map data for a complete Annapurna Base Camp trek

Checked 2026-12-31. "Measured" means computed from live data that day; "read" means taken from the provider's page. Step 1 of the plan is built: the trek runs from New Bridge, at 1:4 scale. "Now" below means before that change.

## 1. What the game has now

| | South trail (`kit/trails/south.js`) | Chhomrong trek (`geography.js`, "classic") |
|---|---|---|
| Path | Hand-written curve along one axis, about 1.5 km walkable | Real OSM track, 20.9 km, played at 1:8 |
| Ground near the path | Invented slope, gorge and river curves; the mountain grid takes over 48 to 135 m out | Copernicus 30 m elevation, smoothed at the path |
| Villages, forest, river | Placed by hand from photographs | OSM buildings and streams; vegetation illustrative |
| Missing | Real bends, climbs and distances; Sinuwa, Dovan, Himalaya and Deurali are only place labels | Everything below Chhomrong: New Bridge, Samrung, Jhinu Danda, the big staircase |

So neither trek is complete. One has the start without real geography, the other has real geography without the start.

## 2. The complete route already exists as open data

Measured from OSM (Overpass, bbox 28.36,83.78,28.55,83.95) and the game's own `public/corridor.bin`:

- New Bridge to ABC is one connected path: **24.7 km, 1,699 points**. Jhinu Danda to ABC is 22.8 km.
- **All 990 samples (every 25 m) fall inside the elevation grid the game already ships.** New Bridge is only about 350 m from its south edge, so the grid needs a few more rows for the view south.
- Smoothed climb is about 3,200 m up and 630 m down (approximate: 30 m surface data).
- Within 200 m of the path: 369 buildings, 78 lodges (54 named), 18 bridges, 11 stair sections, 45 watercourses.
- Relation 17548991, "Annapurna Base Camp Trek", is a cross-check for the route.

Elevation check against OSM place heights:

| Place | OSM m | Game grid m |
|---|---|---|
| New Bridge | 1480 | 1483 |
| Jhinu Danda | 1720 | 1724 |
| Chhomrong | 2160 | 2198 |
| Bamboo | 2310 | 2306 |
| Dovan | 2505 | 2496 |
| Deurali | 3200 | 3177 |

## 3. Data sources by layer

| Layer | Use | Resolution, access | Licence | Notes |
|---|---|---|---|---|
| Elevation | **Copernicus GLO-30** (already used) | 30 m, no login, AWS; E083 tile 42 MB | Free, attribution | Surface model: includes trees and roofs |
| Finer elevation | HMA 8 m mosaic, tile 641 (NSIDC) | 8 m, free Earthdata login, 272 MB | Open; citation terms to confirm | Its box covers ABC, but it is focused on glacier and snow areas. Expect holes in the lower valley; not opened yet |
| Trail, bridges, steps, lodges, streams | **OpenStreetMap** via Overpass | Vector, no login | ODbL: credit, share-alike on the derived data | |
| Vegetation type | **ESA WorldCover 2021**, tile N27E081 | 10 m, no login, 105 MB | CC BY 4.0 | Tree, shrub, grass, crop, built, bare, snow, water, moss |
| Tree height and density | **Meta/WRI canopy height**, tile 123130313 | About 1 m, no login, 334 MB | CC BY 4.0 | Model estimate; good for where trees stand and how tall |
| Ground colour, snow line | **Sentinel-2 L2A** (Earth Search STAC) | 10 m, no login | Free, attribution | 114 scenes under 3 % cloud. Best autumn one: S2B_44RQS_20261026_0_L2A, 0.04 % |
| Land cover, second opinion | ICIMOD/FRTC annual Nepal 2000 to 2022 | Landsat based | CC BY 4.0 | May need registration; only if WorldCover looks wrong |
| Close-up ground, rock, bark | Poly Haven (already used) + our reference photos | | CC0 / check each photo | Satellite pixels are 10 m: they set colour, not close-up detail |

### Heatmap

- **Strava: do not use.** Its terms prohibit automated collection, and OSM's permission covers tracing into OSM only.
- **Use public OSM GPS traces.** Measured: at least 205,000 points in the area (download stopped at 41 pages). Every route sample has a trace within 30 m, and 99.9 % have five or more. That is enough to build our own density map, check the OSM line and set path width and wear. Confirm the reuse terms for traces before shipping anything derived from them; checking our line against them ships nothing.

### Also ruled out for shipping

- Tiles from tile.openstreetmap.org: bulk download and offline packaging are prohibited.
- EOX Sentinel-2 cloudless: recent years are non-commercial without a paid licence. Raw Sentinel-2 avoids this.
- Google Earth or Maps imagery: terms not reviewed; assume no. Fine to look at, not to extract.

## 4. How photographs and map data fit together

Map data decides **where and how big**: path, slope, river, forest edge, snow line, village position. Reference photos decide **what it looks like up close**: lodge style, stone steps, signs, rock and plant types. Today photos do both jobs on the south trail, which is why it feels incomplete.

## 5. Recommended plan

Extend the mapped Chhomrong trek down to New Bridge, and let it replace the hand-made south trail. Do not rebuild the kit trail: the mapped trek already uses the kit's models, sky and ground materials, and its pipeline (`build-region.py`) already works.

1. **Complete the trail.** Add New Bridge, Samrung and Jhinu Danda to `data/annapurna.json` (about 3.8 km more), refresh the OSM extract, add southern rows to the grid. Saved progress is measured from Chhomrong, so old saves need shifting.
2. **Fill the villages.** Real lodge names and positions, bridges and stair sections from OSM.
3. **Real vegetation.** (Built, without canopy height.) Bake WorldCover and canopy height into one small mask on the game grid; `forest.js` and the ground weights read it instead of altitude rules.
4. **Real colour.** (Built, together with the real mountains.) Tint ground and far mountains from Sentinel-2, with the snow line from the same scene.
5. **Finer relief (optional).** Blend the 8 m elevation in the upper sanctuary if the tile has data there.
6. **Retire the old south trail** once the new one passes the walk tests, reusing its shrine, overhang and long bridge models at their real places.

Each step is a pull request of its own. Step 1 alone makes the trek complete from start to finish.

## 6. Open questions

- Decided: the start is New Bridge.
- Decided: 1:4 scale, about 6.2 km of walking. Larger would need the ground to load in pieces along the way.
- Does the 8 m tile have data on the route? Needs an Earthdata account to find out.

## Sources

[Copernicus DEM](https://registry.opendata.aws/copernicus-dem/) | [HMA 8 m](https://nsidc.org/data/hma_dem8m_mos/versions/1) | [WorldCover](https://worldcover2021.esa.int/download) | [Canopy height](https://registry.opendata.aws/dataforgood-fb-forests/) | [Earth Search](https://earth-search.aws.element84.com/v1) | [ICIMOD](https://rds.icimod.org/) | [OSM licence](https://www.openstreetmap.org/copyright) | [OSM tile policy](https://operations.osmfoundation.org/policies/tiles/) | [Strava terms](https://www.strava.com/legal/terms) | [OSM wiki on Strava](https://wiki.openstreetmap.org/wiki/Strava) | [EOX licence](https://cloudless.eox.at/documentation/license)

## Repeat the OSM extract

```overpass
[out:json][timeout:90];
(way[highway](28.36,83.78,28.55,83.95);
way[natural](28.36,83.78,28.55,83.95);
way[landuse](28.36,83.78,28.55,83.95);
way[waterway](28.36,83.78,28.55,83.95);
node[tourism](28.36,83.78,28.55,83.95);
node[place](28.36,83.78,28.55,83.95);
way[building](28.36,83.78,28.55,83.95);
relation[route=hiking](28.36,83.78,28.55,83.95););out tags geom;
```

## 7. What the trail looks like, leg by leg

Notes from watching [A Himalayan Sanctuary in spring](https://www.youtube.com/watch?v=Otbu3b7XDe8) (Pilgrim Hearts, filmed April 2025), sampled at about 25 frames per leg. Reference only: nothing from the video is in the game.

| Leg | Video time | Seen | In the game |
|---|---|---|---|
| Chhomrong to Sinuwa | 47:53 | Green terraces, painted lodges, long stair up from the suspension bridge | Lodges and stairs. Terraces above the bridge are not built |
| Sinuwa to Bamboo | 1:00:05 | Mossy twisted broadleaf forest, earth path, a rock overhang, bamboo near the end | Broadleaf forest, earth path. No overhang |
| Bamboo to Dovan | about 1:05 | Bamboo thickets, log bridges over boulder streams, blue roofs | Done |
| Dovan to Deurali | 1:10:08 | Baraha temple with flags, waterfalls, bare trees, Hinku Cave, snow debris in gullies | Done, without the snow debris |
| Deurali to MBC | 1:20:21 | No trees, dry grass, pale boulders, steel plank bridges, milky river beside the path | Done. The river is narrower than in life |
| MBC to ABC | 1:27:15 | Tussock, big boulders, pond, cairns, red roofs, moraine wall | Done, without the moraine wall |

The mapped path was compared with OpenStreetMap on 31 December 2026: all 1,704 track points lie within 8 m of a current way. WorldCover puts the tree line between Himalaya and Hinku Cave, where the video shows it too.
