# TREKQUEST | Browser alpha

Run npm.cmd install after a fresh checkout, then npm.cmd run dev. Open the local address Vite prints in Chrome or Edge with WebGL 2 enabled. Keep the same browser and address to retain local progress. Use npm.cmd run build for a static dist folder served over HTTP.

## First trek

Press E near the starting guide and choose a trail. Hold W for assisted navigation or use F to toggle assistance. WASD moves relative to the camera. Move the mouse to look. Click the scene for continuous mouse capture and press Esc to release it. V toggles first and third person. Scroll in third person to zoom, C toggles jogging and Shift sprints. Cross both flag gates and reach the tea house. Use R near a gate to rest and I to eat, drink, purchase and repair. Esc opens settings, restart and journal. M lists the routes. Scroll down to start an available trek. Changing routes discards the active attempt.

Before Lantern Peak, upgrade both jacket and kit twice to Advanced. On summit routes, return to the village flag after the summit to finish. Monitor exposure and rest at flags. The survival system is fictional.

## Verification

- npm.cmd test runs logic tests.
- With Vite at http://127.0.0.1:5173 and Chrome installed, node smoke.mjs exercises the controls and captures preview.jpg.
- node traverse.mjs instruments the development module in a temporary browser session. It steers along the path, advances time in simulation steps, rests and consumes supplies as needed. It checks progression through every destination, including the return legs. This does not measure real-time performance or replace manual playtesting.


## Arrow keys and selfies

Move with WASD or the arrow keys. Press P to pause the trek and pose. Drag to rotate the scene, scroll to zoom or use arrows to adjust framing. Press Space or click Take selfie to download the scene as a PNG without the interface. Esc or P restores the previous view. The photo uses the current rendering resolution. Select High or Epic for dynamic tree shadows.

## Riding

Press B or choose Rides from the pause menu. Pick Horse, Bicycle or Dirt bike, then use WASD or arrows to travel. Shift increases speed. Bridge approaches limit riding speed. B > On foot dismounts. All three options are available from the start. Selfie mode temporarily hides the ride and restores it on exit.

Run node ride-test.mjs with the dev server running to check ride selection, the first bridge checkpoint and visual previews.
