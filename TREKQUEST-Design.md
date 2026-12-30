# TREKQUEST
## Game design document · v0.1 · Awaiting approval

[Source brief](docfile.md) | Proposed platform: Windows PC | Single-player | Third-person 3D

The brief defines the full game. The route names, layouts, controls, tuning values, hardware targets and implementation choices below are proposals for review. No game features have been built.

## 1. The experience

A beginner arrives in a mountain village. From the tea house terrace they can see a trail cutting across a distant ridge. On the first day that ridge is their destination. Later, looking back from a high camp, they can pick out the same terrace far below.

The player becomes a mountaineer by learning to read terrain, manage effort and plan a safe return. The final test is to summit a fictional Himalayan peak and get the team back to camp. Completing it opens optional expeditions with different weather windows and exploration goals.

- **Make the landscape useful.** Water sounds lead to crossings. Moving clouds warn of changing visibility. A distinctive roof or skyline helps players orient themselves when they close the map.
- **Give preparation a payoff.** A lighter pack makes an ascent easier. Taking an extra layer gives the player more freedom when the weather turns.
- **Make retreat worthwhile.** A player who turns back keeps discoveries, learns the route and can prepare differently.
- **Protect quiet moments.** At overlooks the HUD recedes. Leave room for footsteps, wind and the view before showing rewards.

## 2. Expedition loop

1. At a settlement, choose a route on the map. Compare distance, ascent, expected duration, forecast, shelter, water and missing requirements.
2. Talk to the guide, pack supplies and check weight. Confirm departure at the trailhead.
3. Follow landmarks between checkpoints. Explore optional paths, adjust pace and decide when to rest, wait out weather or turn back.
4. Meet the route's finish condition. A point-to-point trek ends at its destination. A summit expedition requires a return to the designated camp.
5. Review the trek journal, collect rewards and spend at the settlement. The map highlights the next eligible trek and explains remaining locks.

Each route has a freely explorable corridor with connecting paths. Settlements link regions through the expedition map. Distant peaks can be visible before they are accessible.

## 3. First playable route — Cedar Ridge

**Target** · 8–12 minutes on the direct path, 1.2 km, 1,780–1,930 m, easy, morning, clear. Fictional setting inspired by Nepal's lower Himalayan foothills. Distances are design targets to measure against the finished trail.

| Trail position | What the player sees and does | What the game teaches |
|---|---|---|
| Village terrace · 0 m | A short skippable arrival shot settles behind the trekker. A guide points out the red roof above the river. | Move, look and inspect the objective. |
| Mill bridge · 300 m | Descend past stone houses. Cross the wooden bridge and pass the far-side trail post. | The first checkpoint chimes. The next objective replaces it. |
| Forest fork · 480 m | Follow stone steps directly uphill or take a longer, gentler path beside the stream. | Compare exertion with distance. Both paths reach the same saddle. |
| Saddle shelter · 880 m | Pass the second post. The roof comes back into view between trees. | Rest or continue. A side path leads to an optional waterfall discovery. |
| Ridge tea house · 1,200 m | Reach the terrace after both posts. The valley opens below. | Finish the route, review the journal and see the next destination. |

The starter pack contains basic shoes, clothing, backpack, one full bottle and two snacks. The first route is finishable at walking pace with this kit. Introduce consumption when survival is active. The first build teaches navigation without requiring inventory menus.

**Checkpoint rules.** Register the next expected post once per run. Visiting the finish early points to the missing post. Backtracking never resets a valid post. Falling outside playable terrain restores the last safe post or the village. Restart clears run progress. After completion, offer a working replay option.

**First build boundary.** One continuous 3D trail, two usable branches, a controllable animated trekker, camera collision, ordered posts, objective and elevation HUD, finish summary and replay. Use a trail sign for directions until the guide interaction exists. The optional waterfall, persistent rewards, supply choices and changing conditions arrive with their supporting systems.

## 4. Movement and camera

| Input | Action |
|---|---|
| WASD / mouse / wheel | Move relative to camera / orbit / change follow distance |
| C / Shift | Toggle jog / hold to sprint |
| Space / Ctrl | Step-jump or mantle at a valid ledge / crouch |
| E / R | Interact or attach to a marked climbing line / rest where permitted |
| I / M / L / Esc | Pack / map / headlamp / pause and settings |

Start at a walk around 1.6 m/s. Grade, surface, load and condition modify speed. Steep ascents shorten stride. Wet stone and snow reduce grip, with a visible foot adjustment before a stumble. Walking remains available at zero stamina on ordinary trails. Technical pitches require a kit, a marked anchor and enough stamina to reach the next secure stance. Show the cost before commitment and allow descent.

The camera follows slightly above the pack, retracts near obstacles and eases back out. Keep the next foothold visible on slopes. Blend uphill lean, foot placement, pole contact, backpack sway, shallow-water steps and cold reactions. Provide sensitivity, invert Y, field of view, reduced motion, remapping and optional first-person view during polish.

## 5. World and route progression

All trails are fictional. Establish a regional reference set before producing final terrain, architecture, plant life and settlement details. Review names and cultural details for local accuracy.

| Zone | Regional inspiration | Signature decision | Visual and sound cues |
|---|---|---|---|
| Lower | Annapurna foothills | Choose direct steps or a gentler riverside path | Terraces, wet stone, timber bridges, birds and mills |
| Middle | Langtang and Manaslu | Cross an exposed suspension bridge or wait at a lodge | Pine shade, ravines, cable creak and gusts |
| High | Mustang rain shadow and Everest valleys | Balance exposed travel with shelter and acclimatization stops | Separate dry ochre valleys and glacial basins, sparse vegetation, wind and ice |
| Extreme | High Himalayan ridgelines | Check the return window before committing to a pitch | Cornices, rope anchors, wind-driven snow and muffled breathing |

### Proposed campaign balance

Each row gives the cumulative XP and prerequisite for entering a rank. The final column is the guaranteed first-clear XP for **all** core activities in that row combined, including mandatory posts and destinations. Optional discoveries are extra. A player following the main path can reach every rank without repeating a route.

| Rank | XP | Prior milestone | New objective | Core XP |
|---|---:|---|---|---:|
| 1 Beginner | 0 | Arrival | Cedar Ridge | 700 |
| 2 Explorer | 700 | Cedar Ridge | Traverse Pine Gorge before dusk | 800 |
| 3 Trekker | 1,500 | Pine Gorge | Reach Juniper Base Camp | 1,800 |
| 4 Experienced Trekker | 3,300 | Juniper badge | Navigate the mist at Stone Pass | 1,000 |
| 5 Mountain Explorer | 4,300 | Stone Pass | Complete Glacier Base Camp and its acclimatization stage | 1,800 |
| 6 Expedition Member | 6,100 | Glacier badge | Complete three non-summit expeditions across the dry valley, moraine and high camp | 8,900 |
| 7 Mountaineer | 15,000 | All three expedition badges | Climb Lantern Peak and return | 3,500 |
| 8 Advanced Mountaineer | 18,500 | Lantern return | Traverse Twin Col and return | 4,000 |
| 9 Expert | 22,500 | Twin Col return | Summit White Horizon and return with the team | 5,000 |
| 10 Himalayan Legend | 27,500 | White Horizon return | Seasonal challenges and hidden viewpoints | Variable |

**Mountain access.** Use one eligibility check at map selection, departure, physical approach and save restoration. Lantern Peak needs rank 7, 15,000 XP, Glacier Base Camp, all three expedition badges, a serviceable advanced climbing kit, required clothing and a completed preparation check at camp. Display current and required values with directions to the missing step. A locked approach leads back to the staging area. Always permit descent.

## 6. Rewards, gear and economy

- Default awards are 50 XP for a new location, 100 per checkpoint, 150 for a viewpoint, 500 for a route finish, 1,000 for a base camp and 2,000 or 3,000+ for an expedition. Configure difficulty and individual bonuses per route. Count only the highest applicable finish type. Record distinct discovery IDs once.
- Cedar Ridge pays 200 checkpoint XP plus 500 finish XP and 120 trail credits. The terrace is the finish, with no separate viewpoint award. Finding the waterfall adds 50 XP. Distance and positive ascent are journal statistics.
- Bank discoveries immediately. Hold checkpoint and finish rewards until success. Award 25% of core XP on the second clear and zero thereafter. Repeat completions pay 40% credits for supplies. Award reputation and badges for first clears and optional feats. Reputation opens guide challenges and cosmetics.
- Each rank after the first reduces ordinary walking stamina cost by 1%, capped at 9%. Altitude, exposure and equipment rules remain in force.
- Equip pack, shoes, jacket, gloves, thermals, poles, lamp, navigation aid and climbing kit. Pack bottles, food, treatment supplies, sleeping bag and tent. Every item has mass. Durable items have condition, attributes, repair cost and rank requirements.
- Basic, Standard, Advanced, Professional and Expedition Grade equipment trade price and weight against grip, insulation, capacity or shelter. Above 80% capacity, exertion increases gradually. Block departure above capacity and identify the excess weight.
- Example first purchase with 120 credits: standard poles cost 90, a snack 10 and a bottle refill 5. Poles reduce uphill effort but add weight. Offer a free basic resupply at the village and a loaner starter kit to prevent dead ends. Show wear and repair prices before departure.

The journal itemizes elapsed time, distance, ascent, posts, camps, condition, wear, achievements, XP, reputation and credits. A unique run ID prevents duplicate payouts on reload.

## 7. Survival and changing conditions

Use normalized 0–100 meters for condition. Tune rates against playable minutes. This fictional model is for gameplay and provides no medical guidance.

| System | Cause and feedback | Player response |
|---|---|---|
| Stamina | Sprinting, jumping, climbing, load and steep grades drain short-term effort. Breathing quickens. | Slow down or stop. At zero, sprint and jump are disabled. |
| Fatigue | Long travel and poor rest lower maximum stamina. | Sit for partial recovery or sleep in shelter for deeper recovery. |
| Hunger and hydration | Time, activity and heat consume reserves. Low reserves slow recovery. | Eat snacks or meals, refill bottles and treat marked raw water before use. |
| Thermal comfort | Elevation, wind, wetness, sunlight, clothing and time affect exposure. | Add layers, seek shelter, dry gear or wait. Heat increases water use. |
| Altitude strain | Compare current height with adapted elevation and recent ascent. Exertion and fatigue increase strain. | Pause ascent, complete staged camp rests or descend. Show the trend and its main cause. |
| Health | Falls and prolonged critical exposure reduce health after warnings. | Return to shelter or request rescue. At zero, evacuate to the last safe settlement. |

Track elevation history over a rolling game-time window. At equal altitude a rapid ascent produces more strain than a staged approach. Sustained rest at designated camps advances adaptation gradually. A brief stop restores stamina faster than it changes adaptation. Escalate from a headache indicator to reduced stamina and then a retreat objective. Rescue ends the attempt and preserves prior progress and discoveries.

**Forecast and time.** Start with one real minute per ten game minutes. Advance time during rest with a preview of arrival light and forecast. Seed weather by region and run, save its state and blend clear, cloud, light or heavy rain, fog, snowfall, snowstorm and strong wind. Warn of gusts with vegetation and cable sounds. Rain darkens stone and reduces grip. Snow obscures tracks. Darkness makes a headlamp valuable. Keep a reachable retreat path when conditions worsen.

## 8. Interface, people and atmosphere

Keep the center clear. Place the current objective and next landmark upper left, elevation and trend upper right, stamina and health lower left. Show hunger, water, temperature and fatigue on change or danger, with persistent display available. Show XP briefly on award. Pair color with icons and text. Support scalable type, captions and reduced camera effects.

The main menu links Continue Trekking, New Game, Expedition Map, Character, Inventory, Gear Shop, Achievements and Settings as they become functional. The map shows position, route states, checkpoints, camps, peaks and a selectable elevation profile. Every route card includes duration, distance, difficulty, conditions, required gear, rewards and unlocks. Character history shows rank, badges, completed treks and gear effects.

Guides explain forks and forecasts. Tea house owners provide meals and sleep. Traders sell, upgrade and repair gear. Other trekkers share optional discoveries. Expedition members coordinate camp objectives. Rescue staff explain an evacuation and offer a return to planning.

Use natural light, layered ridgelines and region-specific stonework. Place key landmarks by hand. Vary supporting foliage, wildlife and erosion by slope and habitat. Use ripples, splashes, wet clothing, snow prints and drifting leaves to communicate surface changes. Spatial river and waterfall sounds aid orientation. Blend terrain footsteps, gear movement, breathing, fire, village chatter and storms. Reserve subtle original music for arrivals and milestones.

## 9. Technical plan and feasibility

The workspace contained only the brief during design review. A Windows display entry listed Intel UHD Graphics 620. Standard installation checks did not locate Unreal Editor. Engine version, available plugins, asset licenses, other GPUs and performance remain unverified.

**Preferred build** · Unreal Engine 5 for Windows. Before implementation, verify the editor, C++ toolchain, storage, hardware and usable assets. Start with a small landscape, baked or inexpensive lighting, instanced foliage, conventional LODs and scalable shadows. Measure a packaged route at 720p Low against a provisional 30 fps target. Record frame times at the village, forest fork and overlook. If UE5 cannot run locally, report the blocker and seek agreement before changing engine.

Medium, High and Epic progressively increase foliage range, shadow quality, water reflections and volumetrics. Evaluate Nanite, Lumen and Virtual Shadow Maps only on supported hardware. Use Landscape and PBR materials, PCG for secondary placement, Niagara for weather, Chaos for selected interactions and MetaSounds for responsive ambience where available. Introduce World Partition, HLOD and streaming as regions grow. Preserve trail readability and collision across presets.

| Owner | Responsibility |
|---|---|
| Character, movement component and camera | Input, locomotion, animation state, collision and interaction traces |
| Condition, inventory and equipment components | Survival ticks, altitude history, item effects, load and wear |
| World subsystems | Clock, weather, zone exposure and route actors |
| Expedition and progression services | Ordered objectives, eligibility, rewards, ranks, reputation and wallet |
| Data Assets and Gameplay Tags | Stable IDs, route profiles, camp links, gear, thresholds, weather weights and reward tables |
| Interaction interfaces, UI and audio | NPC services and presentation driven by gameplay events |
| Save service | Versioned profile, active run, safe transform, clock, forecast, conditions and reward ledger |

Save at posts, camp, purchases, completion and clean exit. Write a validated replacement while retaining a previous good slot. Commit rewards and completion together. Recover invalid positions at a safe post. On corrupt data offer backup recovery before starting over.

## 10. Delivery and acceptance

After approval, test each phase before proceeding. Maintain a development log with changed files, implemented behavior, test results, known gaps and blockers. Report each phase separately.

| Phase | Playable proof |
|---|---|
| 1 · Foundation | Launch, traverse both forks on separate runs, check camera against walls, skip a post and recover, finish and replay. Record performance. |
| 2 · Progression | Complete two routes, rank up, verify first and repeat payouts, test locked approaches and reload without duplicating rewards. |
| 3 · Survival | Compare rapid and staged ascents under identical weather. Verify rest, exposure, night travel, descent and rescue. |
| 4 · Gear and economy | Buy, equip, wear, repair and upgrade items. Verify load limits, insufficient funds, starter recovery and kit gates. |
| 5 · Regions | Connect all campaign routes. Verify distinct terrain, water, snow, shelters, expedition staging and summit return. |
| 6 · Polish | Complete a fresh profile through rank 10. Test NPC services, accessibility, audio, backup recovery, presets and packaged performance. |

**Approval requested** · Confirm this design and the Cedar Ridge first build before implementation. Approval starts the UE5 environment check and phased game development.
