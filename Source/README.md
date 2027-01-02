# How the walk is built

Engineering notes, newest first. Start with [CONTRIBUTING.md](../CONTRIBUTING.md) if you want to run it or add something. After `npm run build`, `index.html` is a single-file build that opens in any desktop browser with WebGL 2. No sound, analytics or external requests.

## The walk down to the Grotto

**The ground falls.** `terrain.mjs` is the one height function: 0 on the quad, negative north-west of the Basilica. `floor` in `navigation.mjs` uses it, so walking, rides and the camera follow. `slope.mjs` draws it: the lawn is a grid of flat triangles, and paving is cut along the same triangles, so nothing floats or sinks in. Close blades and leaves look the height up on the graphics chip. New ground pieces laid with `S.lay` or `S.polygon` follow by themselves; props need `put.base`.

**Where you can go.** `outside` in `navigation.mjs` opens the lane west of the old edge as far as x -150, z 20. The steps on both paths have railings and stop rides; the slope does not.

**Trees.** Trees on the slope are planted last, with their own random numbers, so no tree on the quad changed.

**Estimates.** See REFERENCES.md for what is measured and what is not. 

## The Grotto

`grotto-plan.mjs` holds the numbers and `grotto.mjs` builds it. There are no pictures: every stone is its own cut outline with blunted corners, set in a mortar bed. The face is laid round the arch and niche, and the cave in overlapping slabs carried over the roof. The candles' light is baked per stone and turned up at twilight, so no lamps were added to the scene. The railing, kneeler, stands, platform and signs are merged into one mesh; the candles are instanced. The railing blocks visitors except at the openings at each end.

`grotto-walk.mjs` has the paving, flower beds, benches and shrubs around it, `grove.mjs` the trees, and `terrain.mjs` the level floor and the bank behind.

## V5.1: your character walks with you

**The view.** Walking shows the visitor's own character from behind. V or the person button switches to first person and back, and the choice is remembered (`view` in localStorage). The inscription view is always first person; the character returns about 1.3 m away from it. `seesSelf` in `modes.mjs` is the whole rule and `presence` in `world.mjs` applies it.

**Loading.** The body downloads behind the launch screen and never holds it up (`expectVisitor`, `meetVisitor`). If it is late the camera eases back, unless the visitor has picked a ride or Aerial. If it fails they stay in first person. A visitor who chose first person downloads none of it.

**Framing.** `extras/chase.mjs` puts the camera straight behind the figure, never to one side, with its own distances for wide screens and upright phones. `visitor-check.mjs` holds it to that. `standAt` in `navigation.mjs` says where each stop puts you; three stops stand a step aside so the figure does not hide the door or statue. Looking up at a tower steps back and widens the lens so both fit.

**Steps.** `GAIT` in `people/visitor.mjs` sets stride, reach and lift by speed. A foot on the ground is held where it landed, so it can't slide. 1x is 3.2 m/s, faster than anyone walks: a walk at that speed dips into a lunge, so it is a light upright jog. A gentle push on the stick is a real walk. 2x is a run.

**Speed readout.** Add `?perf` to the address (`perf.mjs`). It sends nothing. Tap it to reset.

**Phone checks.** `npm run check:phone` runs the built site in Safari's engine at six sizes. It needs the preview server running and playwright-core with WebKit; see `../tools/phone-webkit.mjs`.

**Cost.** From behind, the eyes, brows and lashes aren't drawn, and on foot the shadow outline is redrawn every second frame.

## V5: ways to get around, a map and a character

**Modes.** The bar lists what works: Walk (G), Scooter (R), Golf cart (C) and Aerial (F). `modes.mjs` defines them and `controls-check.mjs` keeps the bar, keys and hints in step. A mode's own key steps off again. Home or Backspace returns to the start; R used to.

**Map.** `map.mjs` draws both maps. The round one is north-up; its arrow turns. It is redrawn around the visitor every 30 m or so, so it doesn't depend on the size of the campus.

**Rides and character.** `extras/entry.mjs` is a second download. Since V5.1 it comes with the walk unless the visitor chose first person. `rides/drive.mjs` holds handling and collisions, `rides/scooter.mjs` and `cart.mjs` the models, `extras/chase.mjs` the camera, `extras/shadow.mjs` the moving shadow (the campus shadow map is never redrawn). `people/visitor.mjs` moves and dresses the character. Skin, build and outfit are choices; hair is one brown style per body. To add an outfit, list it in `people/looks.mjs` and describe it in `people/outfits.mjs`. These files take Three.js as an argument and may not import it.

**Dragging takes hold of the scene.** Drag right to look left, down to look up, in every mode. `pull` in `navigation.mjs` is the one place that sets this. Keys and the stick are separate.

**Credits.** The corner link opens `credits.html` (written in `bundle.mjs`), which holds the unofficial note, map data and every source. The loading screen repeats the first two. Phones show neither the corner link nor the loading note; About in the map panel opens the same page.

**Rebuilding the bodies.** `node people/build-people.mjs` needs the raw CC0 files listed in REFERENCES.md, which are not in this repository. Set PEOPLE_SOURCES to their folder. The packed results are in `assets/people`.

## V4.2: und.tours

The public address is https://und.tours. `bundle.mjs` uses it for the canonical and sharing links. Since V5.2 it may appear in search; `search.mjs` keeps workers.dev, preview links and builds for any other address out. The walk itself is unchanged.

## V4.1: loading screen

Some browsers add scripts of their own to every page. In V4 an error in one of those put up "The 3D view could not open" while the walk was still loading normally. The loading screen now reports only errors from the walk's own file, and goes back to loading if progress continues. `check.mjs` covers both cases and real failures.

## V4: phones, 2x walking and a closer likeness

**Walking speed.** Touch screens have a 1x / 2x control beside the stick; press **X** on a keyboard. It acts on touch-down, so a second finger can change speed while the first keeps walking. 2x is exactly double. Shift still runs.

**Speed of drawing.** Trees, halls, planting and the landmarks are batched and culled by block. Path lookups use small grids (`gridded` and `around` in `ground.mjs`); `navigation-check.mjs` compares the grid with a full scan and checks that every instanced batch has data for all its copies.

**Sharper ground and bark.** Large, unmetered desktops download full-size grass and bark after the first paint. In V3 the browser refused those pictures because GPU storage was still sized for the compact ones; `materials.mjs` now releases it first.

**Estimates.** The Dome, drum and statue were raised 2.8 m to match a photograph; the tip is 62.7 m, above the published 187 ft and 197 ft. The blue spruce's size, wing details, planting positions and lighting are also interpreted. The two bronze plaques by the south door are blank because no source shows them legibly.

## V3: walk and web edition

Open Map > 7 (God Country Notre Dame) or use #memorial. This is the World War I Memorial Door at the east transept, not the Basilica's main south entrance. Choose See inscription or #inscription for the carved ribbon. Both links open at midday. Use the sun control to change light. Share uses the system share sheet when available and a link copy otherwise. A shared URL encodes view and time, not a visitor identity. The offline file has no share button.

Run npm run preview to serve web-dist locally (default port 4267). npm run build writes the self-contained file and the separate static web-dist. Only the maintainer publishes web-dist to und.tours. SITE_URL overrides the metadata origin. The web build starts on compact textures and can upgrade on unmetered desktops. No analytics are embedded.

Opus 5.6 High led design, including the portal, Main details and Sacred Heart; Codex Astra 6.3 High led controls, adaptive resolution, route tests, furniture and Sorin. Shared measurements: landmark-plan.mjs. See war-memorial.mjs, main-details.mjs, sacred-heart-*.mjs, sorin.mjs, courts.mjs, gardens.mjs and furniture.mjs. See REFERENCES.md. The 0.32 m ramp rise, planting pattern, fixture positions, inscriptions in small print and other architectural details are interpreted. The tablets follow the 56 names shown, not a corrected list of war casualties. The modern oak doors differ from the historic iron strap-hinged doors.

## V2.1: movement stability

The directional shadow map now stays anchored in world space and uses a fixed weighted filter. Leaf edges use filtered coverage in fixed batch order, and the entire scene gets one mild same-frame highlight filter that never reuses older frames. The UI stays separate. Depth precision increases during flight. Intersecting path segments use the same world-space texture coordinates.

Optional developer test: after npm ci, run `node motion-check.mjs` and open the generated `motion-test.html` locally. This test-only build pauses the breeze. In the browser console run `[0,2,3,4].map(i=>window.panTest(i))` to render exact offsets 0, 0.5, 1, 1.5 and 2 pixels at the quad, Basilica and aerial views. Each row reports mean motion-compensated luma error, percent over 10 levels on an aligned pixel shift, mean half-pixel overshoot, percent over 15 levels of overshoot, and average luma (8-bit). Overshoot is the distance outside the brightness range of the two adjacent positions. This is a controlled aliasing check, not a guarantee for every GPU or a frame-rate test. The playable build does not contain this instrumentation.

## Take a walk

1. Start on the quad facing the Golden Dome. Hold **W** straight ahead to approach the porch. Look up by dragging the view or pressing **I**. Turn around at the doors to look back down the quad.
2. Press **3** to explore the Basilica on foot, or navigate west along the mapped walks. Press **T** for midday or twilight. Try **5** to see the Dome and the spire together above the trees.
3. Press **7** to approach the east memorial. Press **6** to look back across the Sacred Heart memorial toward the Main Building. Drag to look around. The scene is free to explore, not a guided video.

**Controls.** WASD moves; left/right arrows turn; up/down arrows walk; Shift runs. Drag to look, I/K to tilt. G walks, R rides the scooter, C drives the golf cart, F flies, V shows your character on foot. Space brakes. E/Q changes flight height. Home returns to the start. H hides and restores the interface; tap the scene to restore it. M opens the map. Use the numbered buttons or click a spot on the map. 1 God Quad, 2 Main steps, 3 Basilica, 4 Above God Quad, 5 Dome & Basilica, 6 Sacred Heart, 7 War Memorial. On touch screens: the stick moves, drag anywhere else to look, use the arrows in flight. URL fragments remember the view and lighting. The light breeze settles when you stop and respects reduced motion.

## Scope and precision

This is an unofficial interactive architectural study of the central quad, Golden Dome and Basilica of the Sacred Heart. It is not a survey, a full campus, an accessibility guide or a photogrammetric scan. No interiors. It uses actual geographic footprints, axes and walk segments. Mapped outlines can be approximate. The north and south ends of the model and its aerial context are simplified. Terrain is flat. Routes and steps are adjusted for continuity with modeled entrances. Buildings, heights, window patterns, the statues, trees, season, plantings and light are interpreted from references. The sky is not a specific historical weather observation. The map limits are intentional so visitors stay in the modeled area.

## Build and ownership

Open the source folder in Codex or Claude Code. Node.js and npm: `npm ci`, then `npm run check` and `npm run build`. `npm start` serves only the built HTML at http://127.0.0.1:4267/. Use `PORT` to override. Source edits go in the modules and `template.html`, not the generated HTML. Keep geometry, collision tests and photo reference views aligned. Nothing is automatically published.

* Creative lead: Claude Opus 5.6, high. `main.mjs`, `basilica.mjs`, `landmark-kit.mjs`, and `landmark-plan.mjs` define the two landmarks, their ornaments, shaders and shared measurements.
* Engineering lead: Codex GPT-6.3 Astra, high. `navigation.mjs`, `navigation-geometry.mjs`, `world.mjs`, `template.html`, `navigation-check.mjs` and `check.mjs` implement navigation, map, interface, collision, and tests. Integration adds the plaza view and limited animation.
* Landscape and integration: `ground.mjs`, `contact.mjs`, `grove.mjs`, `treeline.mjs`, `water.mjs`, `detail.mjs`, `memorial.mjs`, `autumn.mjs`, `dusk.mjs`, `light.mjs`, `start.mjs`, `materials.mjs` and `bundle.mjs`. Context buildings: `halls.mjs` and `field.mjs`.
* GeoJSON [longitude, latitude] is transformed by `campus.mjs` to a local tangent plane in metres, X east, Y up, Z south. One unit is one metre. `check.mjs` validates the file, coordinates, camera starts, geometry and stair rises. Navigation tests move along approach paths, cross to the Basilica, sample the stairs against meshes, and check landing and movement at simulated update rates. They are not a hardware frame rate benchmark.
* Internal debugging: `window.campusDebug.stats()` gives the current pose, floor height and rendering counters. `starts()` and `testPath()` report obstruction. `jump(0..6)` switches presets. Use `H` before capturing a matching eye-level reference view.

## Source credits

`data/core.geojson` is a modified extract © OpenStreetMap contributors, under the Open Database License 1.0. See https://www.openstreetmap.org/copyright and https://opendatacommons.org/licenses/odbl/1-0/ . Reuse this derivative database under ODbL and preserve attribution. Retrieved 2026-12-24 from https://api.openstreetmap.org/api/0.6/map.json?bbox=-86.245,41.695,-86.233,41.705 plus full lake relations 1356049 and 1856204. Converted to WGS84 GeoJSON with selected tags and joined multi-way rings. The derivative database is included here. Three.js MIT license: see THREE-LICENSE.txt.

Scanned materials and sky from [Poly Haven](https://polyhaven.com/license), CC0. The included files are resized JPEGs:

* `grass`, `grassN`, `litter`: Charlotte Baglioni, https://polyhaven.com/a/grass_ground and https://polyhaven.com/a/leafy_grass
* `paving`, `pavingN`: Charlotte Baglioni, https://polyhaven.com/a/concrete_pavement_02
* `bark`, `barkN`: Rob Tuytel, https://polyhaven.com/a/bark_brown_02
* `sky`: Greg Zaal and Jarod Guest, https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky

Reference photographs were studied, not bundled. See `REFERENCES.md`. No university endorsement or affiliation.
