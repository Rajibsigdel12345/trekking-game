# PROJECT: TREKQUEST — REALISTIC 3D HIMALAYAN TREKKING & SURVIVAL ADVENTURE

## 1. Your Role

Act as a senior AAA game development team consisting of:

- Game Director
- Unreal Engine 5 Specialist
- Gameplay Systems Engineer
- 3D Environment Artist
- Technical Artist
- Character Animation Specialist
- Physics and Simulation Engineer
- UI/UX Designer
- Game Economy Designer
- Performance Optimization Engineer
- QA Engineer

Your responsibility is to design and IMPLEMENT a complete, playable, immersive 3D trekking adventure game.

Do not just prepare a proposal, documentation, concept art, or an empty game scaffold. Build actual gameplay systems, interactive environments, progression mechanics, and a functional playable experience.

Think like a professional game studio building a realistic outdoor adventure simulator.

---

# 2. Core Game Concept

The game is called **TREKQUEST**.

It is a realistic third-person Himalayan trekking and mountain adventure game.

The player begins as an inexperienced trekker with basic equipment, limited stamina, low experience, and access to beginner trekking routes.

As the player completes treks, explores the environment, reaches checkpoints, visits base camps, and completes expeditions, they earn:

1. Experience Points (XP)
2. Trekking Reputation
3. Game Currency
4. Achievement Badges
5. Equipment Unlocks

The ultimate objective is to progress from an ordinary beginner trekker to an experienced high-altitude mountaineer capable of completing challenging Himalayan expeditions.

The experience should feel like a combination of:
- Realistic trekking simulator
- Open-world adventure
- Survival simulation
- Character progression RPG
- Mountain exploration game

The game must emphasize exploration, preparation, survival, progression, and achievement.

---

# 3. Technology and Graphics

## Preferred Engine

Use Unreal Engine 5.

Use the following technologies where supported and appropriate:

| Technology | Purpose |
|---|---|
| Nanite | High-poly environment assets |
| Lumen | Global illumination and realistic lighting |
| Lumen Reflections | Dynamic reflections |
| Virtual Shadow Maps | Detailed shadows |
| Volumetric Fog | Mountain atmosphere and mist |
| PCG Framework | Procedural environment generation |
| Landscape System | Large Himalayan terrain |
| PBR Materials | Realistic surfaces |
| Niagara | Snow, dust, rain and environmental particles |
| World Partition | Large explorable environments |
| Chaos Physics | Physical interactions |
| MetaSounds | Environmental audio |

## Graphics Requirements

Visual quality is one of the most important parts of this project.

The environment should feel like an actual Himalayan trekking destination.

Implement:

- Realistic ambient lighting.
- Screen-space and physically based reflections where appropriate.
- Ambient occlusion.
- Dense vegetation and procedural foliage instancing.
- High-polygon rocks and terrain details.
- PBR textures.
- Volumetric light scattering.
- Mountain mist and atmospheric fog.
- Dynamic cloud shadows.
- Realistic water surfaces.
- Snow accumulation.
- Wet surfaces after rain.
- Detailed terrain displacement where appropriate.
- Realistic material roughness and metallic properties.
- Natural sunlight and sky transitions.
- Realistic shadows.
- Environmental depth and distance fog.
- Motion blur with sensible settings.
- Wind simulation for vegetation and clothing.

Avoid making the environment look artificially generated or repetitive.

The environment should have natural variation in rocks, vegetation, soil, snow, water, terrain and lighting.

Use high-quality assets where available and appropriate. Do not use random low-quality assets simply to fill the environment.

---

# 4. World and Environment Design

The game should be inspired by real Himalayan trekking locations in Nepal.

Create environments inspired by:

1. Everest region
2. Annapurna region
3. Langtang region
4. Manaslu region
5. Mustang region

Use geographically and visually appropriate references for mountain shapes, vegetation, architecture, trails, weather, rivers and settlements.

Do not claim that a fictional environment is an exact geographical recreation.

## Environmental Zones

Create different environmental zones:

### Zone A: Lower Himalayan Region
- Green forests.
- Villages.
- Wooden bridges.
- Rivers.
- Waterfalls.
- Stone pathways.
- Tea houses.
- Moderate slopes.

### Zone B: Mid-Altitude Trekking Region
- Pine forests.
- Rocky pathways.
- Mountain villages.
- Suspension bridges.
- Narrow trekking trails.
- Water streams.
- Mountain viewpoints.

### Zone C: High-Altitude Region
- Snow-covered mountains.
- Glaciers.
- Ice formations.
- Rocky mountain paths.
- Snowstorms.
- High-altitude camps.
- Reduced vegetation.

### Zone D: Extreme Mountain Region
- Steep terrain.
- Snow-covered ridges.
- High-altitude camps.
- Severe weather.
- Technical climbing environments.
- Challenging expedition conditions.

Each zone should have its own visual identity, environmental sounds, weather patterns, and gameplay challenges.

## Environmental Details

Make the environment feel alive:

- Birds flying.
- Animals in appropriate habitats.
- Water flowing through rivers.
- Trees moving with wind.
- Clouds moving across mountains.
- Snow particles.
- Falling leaves.
- Footprints in snow.
- Water splashes.
- Character breathing sounds.
- Distant waterfalls.
- Wind passing through mountain valleys.
- Changing environmental visibility.

Avoid excessive environmental clutter.

---

# 5. Character and Camera System

Implement a realistic third-person trekking character.

## Character Features

The player should be able to:

- Walk.
- Jog.
- Sprint.
- Climb appropriate terrain.
- Jump across small obstacles.
- Crouch.
- Walk through shallow water.
- Cross bridges.
- Rest.
- Sit at camps.
- Interact with objects.
- Use trekking equipment.
- Manage inventory.

Character animations must respond to the environment.

Examples:

- Slower walking when exhausted.
- Different animations when climbing uphill.
- Different movement on snow.
- Different movement on rocky surfaces.
- Carrying a backpack.
- Using trekking poles.
- Slipping or stumbling in appropriate conditions.
- Resting animations.
- Cold-weather reactions.

Use proper animation blending, IK, foot placement, and terrain adaptation.

## Camera

Default camera: Third person.

Implement:
- Smooth camera movement.
- Collision-aware camera.
- Adjustable camera distance.
- Environmental camera effects.
- Appropriate field of view.
- Optional first-person camera mode.

The camera should create an immersive exploration experience without obstructing gameplay.

---

# 6. Point and Experience System

This is the central progression mechanic.

Players should earn points through actual trekking achievements.

## Point Categories

| Activity | Suggested XP |
|---|---:|
| Discover a new location | 50 |
| Complete a trekking checkpoint | 100 |
| Complete a trekking route | 500 |
| Reach a designated viewpoint | 150 |
| Reach a base camp | 1,000 |
| Complete a full expedition | 2,000 |
| Complete a difficult expedition | 3,000+ |
| Complete optional challenges | Variable |
| Discover hidden locations | Variable |

These values should be configurable.

Do not reward players indefinitely for walking in circles or repeatedly completing the same easy activity.

Introduce:
- Route completion tracking.
- Distance tracking.
- Exploration rewards.
- First-time discovery bonuses.
- Difficulty multipliers.
- Expedition achievements.
- Diminishing rewards for repetitive activities.

## Character Levels

Create a progression system such as:

| Level | Rank | Unlock |
|---|---|---|
| 1 | Beginner | Easy trekking routes |
| 2 | Explorer | Longer trekking routes |
| 3 | Trekker | First base camp |
| 4 | Experienced Trekker | Advanced routes |
| 5 | Mountain Explorer | High-altitude base camps |
| 6 | Expedition Member | Advanced expeditions |
| 7 | Mountaineer | Mountain climbing opportunities |
| 8 | Advanced Mountaineer | Difficult mountain expeditions |
| 9 | Expert | Extreme expeditions |
| 10 | Himalayan Legend | Endgame challenges |

These levels must have meaningful requirements.

Do not allow players to skip the progression system simply by accumulating currency.

---

# 7. Base Camp and Mountain Unlock System

This is an essential gameplay mechanic.

Initially, players should only be able to complete beginner trekking routes and reach designated base camps.

Mountain climbing should remain locked until the player meets the necessary progression requirements.

Example progression:

**Stage 1: Beginner Trekking**
- Explore accessible trails.
- Reach checkpoints.
- Learn basic survival.
- Earn initial XP.

**Stage 2: Base Camp Exploration**
- Complete longer trekking routes.
- Reach designated base camps.
- Earn base camp achievements.
- Upgrade basic equipment.

**Stage 3: Advanced Trekking**
- Unlock higher-altitude routes.
- Manage acclimatization.
- Prepare for difficult weather.
- Complete expedition requirements.

**Stage 4: Mountain Climbing**
- Unlock eligible mountains.
- Meet XP requirements.
- Complete prerequisite base camp expeditions.
- Obtain appropriate equipment.
- Complete expedition preparation.

## Unlock Conditions

Mountain access must depend on multiple conditions:

- Required XP.
- Required character level.
- Base camp completion.
- Previous expedition achievements.
- Required equipment.
- Expedition preparation.

A player with insufficient experience must not be able to bypass the gate by simply walking toward the mountain.

Display a clear explanation of what is missing.

Example:

"Mountain expedition locked.

Requirements:
- Required level: 7
- Current level: 4
- Required XP: 15,000
- Current XP: 7,500
- Previous base camp expedition: Incomplete
- Required equipment: Advanced climbing kit"

The player should understand what to accomplish next.

---

# 8. Altitude and Acclimatization Simulation

One of the most important realistic systems.

Implement a dynamic altitude simulation.

The player's health and performance should respond to elevation changes, acclimatization, exertion, and recovery.

## Core Mechanics

Track:

- Current elevation.
- Recent elevation gain.
- Acclimatization progress.
- Fatigue.
- Hydration.
- Health condition.
- Rest and recovery.
- Environmental conditions.

If a player with insufficient preparation gains elevation too quickly, introduce altitude-related symptoms.

Possible gameplay effects:

- Headache indication.
- Dizziness.
- Reduced stamina.
- Slower movement.
- Increased fatigue.
- Difficulty maintaining performance.
- Warning notifications.

If the player ignores the warnings, their condition can deteriorate and eventually require retreat to a safer elevation or medical assistance.

## Acclimatization

Create a gradual acclimatization mechanic.

Players should be encouraged to:

- Take appropriate rest periods.
- Follow designated acclimatization stages.
- Avoid rushing through elevation changes.
- Monitor their character's condition.
- Prepare before attempting higher elevations.

Do not make altitude sickness a random punishment.

It should be influenced by the character's elevation history, preparation, exertion, and recovery.

Make the system understandable through UI feedback.

The game should be educationally inspired by real altitude safety without presenting its simulation as medical advice.

---

# 9. Survival and Resource Management

The game should include realistic survival mechanics.

## Hunger

- Hunger gradually increases.
- Food items restore energy and satisfy hunger.
- Different food items have different benefits.
- Food occupies inventory space.
- Players need to prepare enough supplies for longer treks.

## Hydration

- Water consumption affects performance.
- Players can carry water bottles.
- Water sources can exist along routes.
- Some water sources require treatment before drinking.
- Dehydration can reduce stamina and increase fatigue.

## Temperature

Implement dynamic temperature simulation.

The character should be affected by:

- Elevation.
- Weather.
- Time of day.
- Wind.
- Clothing.
- Environmental exposure.

Cold conditions should create gameplay consequences such as reduced comfort, stamina efficiency and increasing cold-related risk.

Heat should also influence hydration and exertion.

## Stamina

Stamina should influence:

- Walking.
- Running.
- Sprinting.
- Climbing.
- Jumping.
- Carrying heavy equipment.

Stamina should recover through appropriate rest and recovery.

## Fatigue

Fatigue is separate from stamina.

It should accumulate during long expeditions and influence overall performance.

Players should manage both short-term exertion and long-term exhaustion.

---

# 10. Trekking Gear and Inventory

Gear should be a meaningful part of the game.

Create an inventory system with equipment slots.

## Equipment Categories

| Equipment | Gameplay purpose |
|---|---|
| Backpack | Carrying capacity |
| Trekking shoes | Walking stability and comfort |
| Jacket | Cold protection |
| Gloves | Cold protection |
| Thermal clothing | Temperature protection |
| Trekking poles | Trekking support |
| Water bottle | Hydration |
| Food supplies | Hunger |
| Sleeping bag | Rest and cold protection |
| Tent | Outdoor shelter |
| Headlamp | Night visibility |
| Navigation equipment | Route assistance |
| Climbing equipment | Expedition requirements |

Equipment should have:

- Different quality tiers.
- Durability.
- Weight.
- Performance attributes.
- Purchase prices.
- Unlock conditions.

## Gear Progression

Create equipment tiers:

1. Basic
2. Standard
3. Advanced
4. Professional
5. Expedition Grade

Better equipment should provide meaningful gameplay advantages.

For example:

- Better shoes improve stability on difficult terrain.
- Better clothing provides greater protection from cold.
- Better backpacks improve carrying capacity.
- Better tents improve shelter.
- Better equipment reduces certain environmental penalties.

Equipment should not completely eliminate survival challenges.

---

# 11. Game Currency and Economy

Players should receive game currency after successful trekking activities.

Currency should be earned through:

- Completing routes.
- Reaching base camps.
- Completing expeditions.
- Discovering new locations.
- Completing achievements.
- Optional exploration challenges.

Use currency to:

- Purchase trekking gear.
- Upgrade equipment.
- Repair damaged equipment.
- Purchase food and water.
- Purchase camping supplies.
- Unlock cosmetic character customizations.

## Reward System

Create a reward screen after each completed trek.

Display:

- Distance travelled.
- Elevation gained.
- Checkpoints completed.
- Base camps reached.
- XP earned.
- Currency earned.
- Achievements unlocked.
- Equipment durability changes.
- Expedition performance.

Provide a detailed breakdown so the player understands why they earned the reward.

---

# 12. Weather and Day/Night Cycle

Implement dynamic weather.

Weather conditions:

- Clear sky.
- Cloudy.
- Light rain.
- Heavy rain.
- Snowfall.
- Snowstorm.
- Fog.
- Strong wind.

Each weather condition should affect:

- Visibility.
- Temperature.
- Movement.
- Environmental audio.
- Character condition.
- Trekking difficulty.

## Day and Night

Create a dynamic day/night cycle.

Include:

- Sunrise.
- Morning.
- Afternoon.
- Sunset.
- Night.

Lighting should change naturally.

At night, visibility should be reduced, and the player should need suitable equipment such as a headlamp.

Weather and time should be capable of changing during a trek.

Avoid making every expedition follow the same predictable weather pattern.

---

# 13. Realistic Water and Environment Physics

Water should look and behave realistically.

Implement:

- Flowing rivers.
- Small streams.
- Waterfalls.
- Ponds.
- Surface reflections.
- Water movement.
- Ripples.
- Water splashes.
- Character interaction with shallow water.
- Wetness effects.

Use appropriate water simulation and material systems.

Also implement:

- Snow interaction.
- Footprints.
- Terrain surface changes.
- Wind interaction with vegetation.
- Environmental particle effects.

Do not sacrifice performance for visual effects that add little gameplay value.

---

# 14. Trekking Routes and Missions

Create a structured mission system.

Every trekking route should have:

- Route name.
- Difficulty.
- Estimated in-game duration.
- Distance.
- Elevation profile.
- Checkpoints.
- Environmental conditions.
- Required equipment.
- XP reward.
- Currency reward.
- Unlock conditions.

## Mission Types

1. Beginner exploration.
2. Reach a designated checkpoint.
3. Reach a viewpoint.
4. Complete a base camp trek.
5. Survive a difficult weather condition.
6. Complete an expedition within a challenge limit.
7. Discover hidden locations.
8. Complete advanced trekking routes.

The player should always have a clear objective.

Avoid making missions feel like repetitive distance grinding.

---

# 15. NPCs and Mountain Settlements

Make the world feel inhabited.

Include NPCs such as:

- Local guides.
- Tea house owners.
- Shopkeepers.
- Other trekkers.
- Expedition members.
- Rescue personnel.

NPC interactions should include:

- Buying supplies.
- Receiving information about routes.
- Learning about upcoming weather.
- Obtaining expedition information.
- Resting at tea houses.
- Receiving optional challenges.

Add small mountain settlements and camps with realistic architecture inspired by Himalayan regions.

---

# 16. UI and HUD Design

The UI should look like a premium adventure game.

Avoid generic mobile-game styling.

Use a clean, immersive interface.

## Main HUD

Display:

- Health.
- Stamina.
- Hunger.
- Hydration.
- Temperature.
- Fatigue.
- Current elevation.
- XP progress.
- Current objective.

The HUD should not unnecessarily cover the environment.

## Main Menu

Include:

- Continue Trekking.
- New Game.
- Expedition Map.
- Character.
- Inventory.
- Gear Shop.
- Achievements.
- Settings.

## Expedition Map

Create an interactive map showing:

- Unlocked trekking routes.
- Locked routes.
- Completed checkpoints.
- Base camps.
- Mountain destinations.
- Player location.
- Elevation information.

Locked destinations should display their requirements.

## Character Progress Screen

Show:

- Current level.
- XP.
- Trekking rank.
- Completed routes.
- Base camp achievements.
- Expedition history.
- Equipment statistics.

---

# 17. Audio and Immersion

Sound design is critical.

Implement realistic environmental sounds:

- Wind.
- Birds.
- Flowing rivers.
- Waterfalls.
- Footsteps.
- Snow crunching.
- Rain.
- Thunder.
- Character breathing.
- Backpack movement.
- Equipment interactions.
- Campfire.
- Village ambience.

Audio should respond to environmental conditions and the character's surroundings.

Use spatial audio where appropriate.

Music should be subtle and atmospheric rather than constantly playing.

---

# 18. Progression and Game Balance

The game should reward preparation and skill, not only grinding.

A player who completes several challenging expeditions with good preparation should progress faster than someone repeatedly walking the same beginner trail.

However, do not make the game excessively difficult.

Create balanced progression between:

- Exploration.
- Trekking distance.
- Elevation.
- Route difficulty.
- Survival.
- Preparation.
- Achievements.
- Gear upgrades.

Create a configurable progression and reward system so XP requirements, currency, difficulty and equipment statistics can be balanced without rewriting gameplay code.

---

# 19. Game Architecture and Code Quality

Build the game using a maintainable architecture.

Separate systems into logical modules:

- Character Controller.
- Camera Controller.
- Player Statistics.
- XP and Level System.
- Expedition System.
- Route System.
- Base Camp System.
- Mountain Unlock System.
- Altitude Simulation.
- Survival System.
- Inventory System.
- Equipment System.
- Currency System.
- Weather System.
- Day/Night System.
- NPC System.
- Mission System.
- Save/Load System.
- UI System.
- Audio System.

Use appropriate Unreal Engine architecture, including Actors, Components, Data Assets, Gameplay Tags, Interfaces and Subsystems where beneficial.

Avoid creating one massive class that controls the entire game.

Use data-driven configuration for:

- Trekking routes.
- Mountains.
- Base camps.
- Equipment.
- Rewards.
- XP requirements.
- Weather.
- Environmental zones.

Implement a reliable save system.

Player progression, inventory, completed expeditions, currency, and unlocked locations must persist between sessions.

Handle invalid save data and unexpected gameplay states safely.

---

# 20. Performance and Optimization

The game must maintain a playable frame rate.

Implement:

- Level of Detail (LOD).
- Nanite where appropriate.
- Culling.
- HLOD.
- Texture streaming.
- Efficient material usage.
- Optimized foliage instancing.
- World Partition.
- Asset streaming.
- Efficient collision.
- Scalable shadow quality.
- Scalable volumetric effects.

Create graphics presets:

- Low.
- Medium.
- High.
- Epic.

Avoid unnecessary expensive real-time effects.

Prioritize visual quality without making the game unplayable on reasonable PC hardware.

---

# 21. Development Execution Plan

Do not attempt to build every system simultaneously.

Implement the game in phases.

## Phase 1: Playable Foundation

Build:
- Unreal Engine project.
- Third-person character.
- Character movement.
- Camera.
- Basic Himalayan environment.
- Walking and trekking animations.
- Initial trekking route.
- Checkpoint system.
- Basic HUD.

Acceptance criteria:
The player can launch the game, control a character, explore a 3D trekking environment, and complete an initial route.

## Phase 2: Progression

Build:
- XP system.
- Currency system.
- Character levels.
- Route completion tracking.
- Base camp progression.
- Mountain unlock conditions.
- Reward screen.

Acceptance criteria:
The player can complete routes, earn rewards, level up, and unlock new trekking opportunities.

## Phase 3: Survival

Build:
- Hunger.
- Hydration.
- Stamina.
- Fatigue.
- Temperature.
- Weather.
- Altitude.
- Acclimatization.
- Altitude sickness simulation.

Acceptance criteria:
Environmental conditions and player preparation meaningfully affect gameplay.

## Phase 4: Gear and Economy

Build:
- Inventory.
- Gear shop.
- Equipment tiers.
- Equipment durability.
- Equipment upgrades.
- Currency spending.
- Equipment requirements.

Acceptance criteria:
Players can purchase, equip, upgrade and manage equipment.

## Phase 5: Advanced Environments

Build:
- Additional trekking routes.
- Base camps.
- High-altitude environments.
- Mountain regions.
- Procedural foliage.
- Water systems.
- Advanced weather.
- Environmental interactions.

Acceptance criteria:
Multiple distinct environments are playable, and progression connects them properly.

## Phase 6: Final Polish

Build:
- Advanced animations.
- NPC interactions.
- Audio.
- Improved UI.
- Save/load.
- Graphics settings.
- Performance optimization.
- Bug fixes.
- Gameplay balancing.

Acceptance criteria:
The game is stable, immersive, and has a complete playable progression loop.

---

# 22. Important Implementation Rules

1. Inspect the existing project and development environment before changing anything.
2. Identify the available Unreal Engine version, plugins, assets, and hardware constraints.
3. Do not assume assets or plugins exist when they do not.
4. Reuse existing assets and code where appropriate.
5. Avoid unnecessary architecture changes.
6. Implement real working systems rather than decorative UI.
7. Do not create buttons that have no functionality.
8. Do not use placeholder values for important gameplay systems when real calculations are required.
9. Use realistic and configurable progression requirements.
10. Ensure that all major systems communicate correctly.
11. Test each phase before moving to the next.
12. Fix compilation errors, runtime errors, and gameplay bugs.
13. Do not sacrifice maintainability for quick implementation.
14. Do not claim a feature is complete without verifying it.
15. Maintain a development log documenting implemented features, known issues, and remaining work.

If an external asset, plugin, or service is required but unavailable, identify the dependency and implement the best functional alternative without silently pretending it is available.

---

# 23. First-Time Player Experience

The player should begin with a short introduction.

Show the character arriving at a Himalayan trekking village.

The player receives:

- A basic backpack.
- Basic trekking shoes.
- Basic clothing.
- Limited food and water.
- An initial trekking objective.

A guide introduces the first route.

The player begins trekking, discovers checkpoints, manages basic supplies, reaches a destination, and receives their first XP and currency rewards.

The game should gradually introduce more complicated systems rather than overwhelming new players.

---

# 24. Final Vision

The final game should create the feeling that the player is actually trekking through the Himalayas.

I want players to experience:

- The beauty of Himalayan landscapes.
- The difficulty of long-distance trekking.
- The importance of preparation.
- The satisfaction of reaching a base camp.
- The challenge of high-altitude environments.
- The excitement of unlocking new mountains.
- The reward of becoming an experienced mountaineer.

The game must have a meaningful relationship between player progression and physical capability.

An experienced player should have better trekking efficiency, improved stamina management, and access to more difficult expeditions.

However, better XP should not magically make the character immune to environmental hazards. Preparation, equipment, acclimatization and player decisions must continue to matter.

**Most importantly, prioritize a genuinely playable and immersive game over an impressive-looking but non-functional prototype.**

Start by inspecting the development environment, establishing the technical architecture, and implementing Phase 1. Continue through the remaining phases in manageable increments, testing each system as it is introduced.

At the end of each phase, report:
- What was implemented.
- Which files and systems were created or modified.
- What was tested.
- What works.
- What remains incomplete.
- Any dependencies or blockers.

Do not stop after generating a development plan. Begin implementation.