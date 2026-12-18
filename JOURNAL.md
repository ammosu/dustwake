> Note for the public repository: screenshots named in this journal were saved as PNG during the session and are stored here as JPG with the same names.

# Building Dustwake

18 December 2026 · local time in Taipei

### 09:43 · First look

Read the operating notes and studied 27 of the supplied frames. Frames 21, 24 and 46 are the targets for the crest. The strip of trail occupies remarkably little of the view. The ground disappears on both sides and the rider's long silhouette makes the narrow width legible. In 62 the dark bars are well above the bottom edge and there is still a horizon. In 66 and 95 the trail is distinctly darker than the shoulder. The finish needs a sudden jump in the density of people and equipment, especially close to the fence.

I chose Vesper Mesa as the venue and Dustwake for the event. The bike, event dressing and audio are being built in parallel. The main integration work starts with a height field shared by the wheel simulation and the render meshes. Downhill distance along the map is s, world z is −s. I'll use the speed normal to the landing to judge the hit so that steep landings can accept big drops. The first objective is a moving camera, fixed steps and a reproducible ride through the render host. No game pictures yet.

### 09:47 · First rideable build

The first fixed-step ride works. W rolls off the deck, A/D steer, S brakes, releasing Space hops, C cycles views and R restarts. There are three authored paths with a common summit and final jump. The pilot finished Honeycomb in 83.16 seconds. It crashed on the first drops of Splinter and Gravewind with normal impact velocities of 13.8 and 17.0 m/s. The drop landings are too low immediately after the cliff and too flat where the tyres meet them.

- `out/timeline/0947_first.jpg` shows the first helmet shot, coming off the deck at 34 km/h. The size of the grips and a real projected shadow already work. The crest looks like a wall and the stretched colour triangles down the sides look like melted wax.
- `out/timeline/0946_pole.jpg` is the first production check, in flight at First Light. The 516,004-byte build loads with a clean console. The horizon is made of placeholders. The plain sparkles where depth precision is exhausted, the upper sky is missing and the rider is still a blockout.

Next I'll bring the actual landings up to meet the flight paths, establish reproducible runs and then replace the terrain blockout.

### 09:51 · Through the finish on all three routes

I moved the drop transitions up and set their steepest grade around the expected wheel contact, then let them flatten out. The old shape made the bike fall for much longer than the feature dimensions suggested. I aligned elevations where the routes meet to stop Splinter launching from an invisible step on rejoining. A short preload buffer accepts a release within 0.32 seconds of take-off. The pilot now uses a held pump to make The Mouth.

`node tools/ride.mjs` reports times of 77.46, 77.94 and 78.38 seconds. The three routes give 8.87, 9.34 and 11.47 seconds of flight. The narrowest unboosted departure window found in the first sweep is 16.5–21.5 m/s at The Mouth. With eight noisy trials per setting, Honeycomb failed twice near Split Horn at ±45% steering perturbation. The other two lines passed all eight at that setting. These are initial tuning measurements, not yet assertions in the test suite.

The new contact, film and frame timing commands share the render client's request system. `out/timeline/0951_three_pilots.jpg` is the rebuilt production page sampled at 16 points, now with people and printed timber at the summit and an audio engine wired in. The contact sheet showed more than the single views did. A tall vertical seam beside Dry Creek and unintended walls down the chutes come from abruptly choosing the nearest height profile. Also my first sheet squeezed a 4:3 buffer into 16:9 tiles, so I switched to a square grid of 16:9 views. Next is continuous ground between the routes, asymmetric spines, broad rock shelves and a sky with a useful horizon.

### 09:54 · Bike, event and shared terrain

All three ribbons now cut into the same eroded mass. I used overlapping shoulders, terraces, an outside bank on bends and per-side variation in how quickly the ridge falls away. The first attempt let the uphill side of a distant line continue across the mountain. It made two towering walls next to a low chute. Sampling across the hill showed a 40 m rise just 10 m from the trail. I shortened the contribution of a ridge beyond its own shoulder. All three runs still finish.

The articulated bike and rider are in the build. `out/timeline/0954_start_deck.jpg` shows the new gloved fingers, striped sleeves, bars, fork adjusters and cables. `out/timeline/0954_crowd.jpg` shows the bib and full rider crossing the corral under the arch. The rebuilt page logs no errors. The latter frame submits 114 draws and 1.33 million triangles including shadows. The deck looks convincing at a glance, but the blocks on the horizon, peach haze up to the top of the picture and perfectly straight lens are very distracting. Next is framing, distortion and atmospheric perspective.

### 10:00 · Lens, basin, first measured full run

`out/timeline/0957_lens.jpg` is the production helmet view just over Sun Skip. A radial lens now compensates for cropping as its strength changes. I softened the pitch following and added small ground vibrations, a speed-dependent field of view and peripheral streaks. There are real cliff silhouettes on the horizon now. Compared with reference 21 this is too symmetrical. The valley needs an open side, rough rock and shade. The distant speckling is still visible. It seems to be very long, thin terrain triangles competing for depth.

The initial long probe stopped after 20 s because I used the condition wait for the whole run. Its replacement waited through the ride and then checked completion. I also learned that the host caps each fixed wait at 60 s, so the next probe uses shorter waits. The Gravewind production run at 1920×1080 completed 4,703 intervals in 78.386 seconds for 60.0 fps, median 16.7 ms, p95 18.1, p99 18.4, worst 19.1. Median 105 draws, 1,518,373 triangles with shadows. This is a baseline before detailed ground, dust and UI.

Eight real Node checks now replace the dummy test. All pass, including a continuous unassisted speed interval of at least 4 m/s at every feature, all three full rides, landing grades and terrain across rows and trail edges. Next I'll use a generated tile of grains and chips with world-space rock strata to remove the stretched colours.

### 10:05 · Three shadow scales and ground materials

`out/timeline/1005_sun.jpg` records a half-second sequence in the rebuilt game from stationary on the start deck through 79 m down the crest. Separated the shadows by scale, with two static depth renders for the cliffs and course and a moving map for nearby objects. The shadow stretches and shortens on the first jump. The top of the red ridge on the left now has real recesses. I reduced the height of the eastern scarp to break the symmetry, darkened the blue above the haze line and pushed the outer ground under the basin.

The mesh follows a dense set of samples close to each trail and a much coarser grid in the distance, joined per row to avoid duplicate positions. Generated a wrapping field of grit and chips, plus a material that places tyre imprints in coordinates relative to the centre of the trail. There are still close-up issues. The crest has smooth, rounded edges like poured concrete, there is no brush, and the front tyre barely clears the cables. The ridge now costs 2.3 million triangles with shadows, so I need to budget details by range.

The isolated audio runs also finished. Three 85-second mixes at maximum volume had no clipped frames. The first wind patch masked the hub, so the wind was darkened. The bike pose sweep covered 18,360 samples including held tricks and tumbles. I need to connect those poses to the air controls next.

### 10:10 · Half-hour checkpoint

`out/timeline/1010_gap.jpg` shows Gravewind flying over The Divide in the 615,412-byte standalone page. The shot includes the landing face, the tyre's contact marks, the rider shadow just off to the right and the actual distant finish. The other two paths are visible across the valley. The landing still looks too round and is hard to read where the crown blends into the hillside.

A mesh sampler places broken ledges, small stone chips, sage and straw clumps on the triangles. I discarded rocks on the steepest surfaces and sank their bases after some looked suspended on the chute wall. The near-ground pieces are now visible without stretching all the way across the mountain. Five camera positions compared at the same instant showed how much the front wheel gained by moving the eye ahead of the stem plane. I moved it up and forward and adjusted the angle of view. Grip, wheel and fork are all legible against the dirt. This shot now costs 130 draws and 2.62 million triangles. There is room to reduce the distant mesh.

The initial rideable deadline has passed with three lines playable. The pilot still uses much more precise steering than a person and there is no scoring yet. I will work on air controls, braking and steering before building the competition screens.

### 10:17 · First scored-move candidates

The pilot can now use all five animated moves as well as flips and spins. Angular velocity builds under a held input and the rider can settle near a complete revolution on release. A hand or foot needs time to get back. A barspin and a tailwhip have committed durations. All three pilots landed the planned combinations after the handling changes.

Three production shots tell slightly different stories. `out/timeline/1017_air.jpg` shows a rotating tailwhip at Black Bell from the side. `out/timeline/1017_spin.jpg` shows an inverted pole view, with the camera now aimed at the moving centre of mass so the rider stays inside the frame. `out/timeline/1017_nohands.jpg` shows the hands leave the grips and the stretched-out arms in the shadow.

I simulated delayed digital key presses and found that a turn held across a lip could trigger an unwanted spin. Added a release guard, coupled lean to turning, added transition compression, rear skid, front slide and weight transfer, and gave the default steering some heading and drift correction. At 0.9 assistance the fast sampled controller finished 12/12, 12/12 and 11/12 runs. The slower one finished 8/12, 6/12 and 0/12. This only models delay and steering errors, not a human playtest. Waxwing also needed a straighter runout. It now works for a continuously pedalling pilot. Next is judging, run history and feature practice.

### 10:22 · Panel and record keeping

The judging model, two-run field, safe restarts, replay pose capture and local records are in the logic modules. Fourteen Node checks pass. I sampled all 43 named approaches from their own standing checkpoint states and also sent a pilot from each through the finish. All got down. A run from a checkpoint stays ineligible for a personal best. The quicker time and higher score can come from different descents.

The scores from the three exhibition routines are 82.8, 94.7 and 99.9 on the current tuning. The last is higher than I expected. A rider who only rolls through gets 59.3, 62.7 or 67.9. The first visual review of these numbers will be on the actual results screen. No new picture for these logic changes.

I compared a centred cover, a model turntable and a menu on the left of a moving helmet shot. The left-aligned one preserves both the handlebars and the trail. I am using the timing deck colours and cut lettering as the interface family. Next come the title and route survey.

### 10:31 · Cover, survey and control prototypes

The wordmark is made from individual cut paths with seeded ink wear. Over a helmet photo it left a clear view of the ridge on the right. A mask cut off the trailing E at first. The revised letters fit the desktop and both phone orientations. For the route selection I pointed another camera at the actual mountain and projected the surveyed centrelines through the same matrix. Bends and shadows line up well in the browser. The finish tag ran into the navigation hint in the first desktop shot, and picking a nearby practice marker could stack two tags. I moved the footer and culled neighbours around the selected mark. The short landscape view needed extra clearance too. These were development harness shots. I will record the menus in the timeline when they are connected.

The input checks now run under npm test. All 15 checks passed. A host probe also verified key holds, mouse steering and synthetic touch cancellation. There is no physical pad attached. I am joining the screens to the live riding loop next.

### 10:41 · First connected competition build

The 719 kB standalone file opens on a moving helmet demo. The menus, feature selector, two attempts, pause, options, trick HUD, audio, lesson, crash view, standings, replay camera selection and records all share the same ride. Dust follows wheel travel. The first integrated test page caught a missing export for the event wordmark. I fixed that and found the replay transport right under the header instead of along the bottom. Both fixes are in the build.

For this milestone the host pressed Enter, moved down to Splinter, selected it, held W off the deck and hit Escape. See `out/timeline/1041_title.jpg`, `1041_survey.jpg`, `1041_deck.jpg`, `1041_ride.jpg` and `1041_pause.jpg`. The course opens up nicely in front of the player. The little guide symbols read on the narrow dirt. The rock to the left of the ridge still looks too regular and the distant valley has a noticeable soft band. The header on the crash menu wrapped on a smaller trial and got some extra width. No console errors in the production pass.

The reaction model found that the main failure off the easy line was speed at the gaps. Regulating speed just in the last 28 metres and pumping The Mouth took one keyboard sampling model from 0 and 4 finishes out of 40 to 38 and 39. I have added HUD hints and reduced helmet roll. Physical signs are next. The remaining priorities include a real-time lesson test, full runs, mobile menus, replay framing and performance.

### 10:49 · Low sun, approach boards and the first full instrumented pass

The first full production probe on Splinter finished in 77.94 seconds at 1920 × 1080. It measured 60.00 fps, 16.7 ms median, 18.0 at p95, 18.4 at p99 and 27.5 worst. Median draw count was 128 with 2.60 million triangles. This was the 10:41 build, before I increased the high-quality lens buffer. That new pass made the cables and brake clamps considerably clearer but had a few long frames during a 14.5 s trial. I still need to trim what the renderer is sending in the distance.

Compared with frames 26 and 41, the camera had too little separation between shadow and lit ground. I lowered the sun, cooled and reduced the fill, added a restrained sharpening filter and let the valley pick up a dusty haze before fading to the cool horizon. `out/timeline/1049_wheelshadow.jpg` shows both wheel shadows. `1049_gapboard.jpg` shows the physical approach target matching the HUD. These are approach speeds. Bleeding much speed on the ramp itself can still come up short. `1049_wake.jpg` shows dust lit over a shaded track. The front tyre looks a little high there. `1049_replay.jpg` is the slow-motion cut over the cliffs.

The first lesson attempt was still airborne when the script took its final picture. Sampling the rest in Node showed every taught landing graded heavy. Lowering the coaching target to 15.5 m/s gave a clean no-hander, also verified in the browser all the way to the next fork. The menu also used to eat a long first click while switching device. A 180 ms click now selects competition. The starter gives the first few pedal strokes so a short button tap clears the level deck. Pausing a replay and stepping three seconds now updates the rider and time together. Next I want a more weathered canyon and a less empty plain.

### 10:58 · Two scales of terrain and a landmark for the valley

The old plain had a featureless patch between the corral and the horizon. I added silt, dry channels and scrub patches. A large outcrop beyond the finish now gives the camera a recognisable point to come back to. The first eroded walls looked like striped cones. I split up those dark ribs with smaller drainage cuts and varied the height and width of the shelves. There is still some repetition in the skyline.

The draw breakdown showed the mountain spending 1.57 million triangles on the view alone around the summit, with huge bounds keeping almost every patch alive. I made five strip spacings that share the boundary rows, added box culling and switched off the full near-field terrain shadow pass on Low. The first distant strips showed black lines from comparing a coarser surface with the baked full surface. In the revised build I relaxed the depth comparison far from the rider. The host saw 433,248 face triangles at the summit, 1,392,669 total. Low used 891,105 total. Switching from High to Low to High gave the same counts and no browser errors. Compare `out/timeline/1058_valley.jpg` and `1058_low.jpg`.

A touch check caught two overlapping buttons and a short landscape menu hiding its last row. Both layouts now fit the trial sizes. The replay review turned up a larger problem. A static camera can see the landing but lose the approaching rider behind the bank. I will use the recorded path to frame and clear those shots.

### 11:04 · A replay that can see the rider

A sightline test confirmed that an old static camera on Splinter spent more than two seconds looking at the bank. I now cut around actual flights in the recording, test both sides of a cliff and raise the fixed position until it can see the subject throughout the cut. Drone moves follow a smoothed series of control points with terrain clearance. There is a replay shortcut to the best moment. Crash footage now extends 1.5 seconds beyond impact and includes the bail. Normal finishes have a short roll in front of the cheering spectators. In both cases the time on the scorecard stops at the correct instant.

The new camera and crash tests bring npm test to 18 passing checks. A separate sweep across six runs sampled all three automatic and forced external view arrangements at 40 ms intervals. No terrain occluded the centre of the rider. This checks against the heightfield, so props and small rocks can still get in the way. The full ranked and unranked sound cue list triggered once each in that sweep.

The standalone screenshots are `out/timeline/1104_drone.jpg` at the former blind spot, `1104_turn.jpg` from the new fixed lens, `1104_arrival.jpg` showing the growing finish crowd and `1104_standings.jpg` showing a second result after a simulated first-run DNF. The harsh vertical trench on the right of the drone frame stands out. I also noticed that the old HUD reported proposed points even when a panel category was already full. The message now uses the change in marks, including impact penalties. Next I will play longer keyboard runs, review the least readable parts of the course and refine the shape of the ground.

### 11:14 · Making steering count

I added a browser driver that enters a competition and presses keys in response to a delayed view of about three quarters of a second of trail. The first test finished Honeycomb in 73.79 seconds on 57 steering presses. It landed eight jumps cleanly and scored 73.6. The pilot built into the game was off. The frames in `out/keyboard/0/` show a clear long shadow down the chute, and the first scores came in fourth.

Holding just the pedal also got 725 metres down Honeycomb. That took too much of the riding out of the player's hands. I capped the centring torque, softened short taps and added a slide when a cross slope overcomes the grip on a shoulder. That helped the steering but made Sun Skip a trap. In a test with 150 ms delayed input, coarse left and right taps and noisy aim, only 62 out of 100 trials reached 135 metres. I tried shallower bends into the jump and got worse results. Leaving the shape alone and flaring the landing by 84 cm on each side got 89 through. A pedal-only descent still veers off after the fork.

All 18 checks passed. Standalone `out/timeline/1114_sunskip.jpg` shows the larger target. `1114_fork.jpg` shows the direction board in the helmet view. `1114_tiers.jpg` shows new stands, timing tents and the expanded crowd. I want to test the two harder lines on keys, give the rider a fair chance to recognise missed landings and decide how to handle physically taking a different fork.

### 11:22 · Letting Split Horn be a fork

The keyboard drive down Splinter finished in 75.73 seconds with 75.5 points and seven clean landings. It went just outside the packed edge for 0.1 seconds. Looking at the numbers on the harder line I noticed that a rider creeping off a lip could touch the vertical wall almost parallel to the rock. The impact test would accept that as clean. A landing inside a canyon gap or on the face of a drop now fails even if the impact is gentle. I also separated the wheel angles. Braking one wheel no longer slows them both visually. Both angles are in the replay recording.

A real sequence of key events on The Mouth first made the rider come up half a metre short. The crash report now gives the name, speed and recovery advice. R then W and Space carried the same rider across and earned a clean landing. See `out/timeline/1118_casing.jpg`, `1118_tip.jpg` and `1118_retry.jpg`. The gap still has very smooth, tall side walls.

At Split Horn, the bike used to crash even if it went down another built trail. I made the steering assist, score, checkpoints and HUD follow the chosen path on the ground. The first attempt steered too hard against a player crossing to the right branch. Sampling the intended lane five metres ahead solved it. A sweep of the three initial selections through three turns now passes, including checkpoint restore. In the standalone test the rider entered on the gold trail, went right and came out following red, with the correct name and advice. `1121_changing.jpg` and `1121_gravewind.jpg` show the change. There is a distracting cube of rock next to the pennants in the second frame. I want to break up those flat facets and work on the landing walls. All 21 current checks passed.

### 11:32 · Short turns, long frames

The key driver reached the end of Gravewind in 75.41 seconds for 76.2 points. It made 54 steering presses, one preload, eight clean landings and peaked at 105 km/h on the way down a cliff. I added `tools/handling.mjs` to compare control strategies with a delay and noisy aim. The 30 trials per line following the speed boards and using preload finished Honeycomb 30 times, Splinter 28 and Gravewind 29. Taking the entire flow line on the regular pilot with no jump input gave 8.89 seconds of air, holding through all the lips gave 12.83 and releasing two metres before each lip gave 15.28. The simulated experiment measures how much room for error there is, not human difficulty.

I checked the props in `out/timeline/1123_crew.jpg`, `1128_seams.jpg` and `1129_gate.jpg`. The starter carries a radio, the camera operator has his tripod out and the crowd now stretches all around the last few metres. Previously the 6 mm gaps in the timber ramp turned into big black dashes a few bike lengths away. The grain texture now carries those joints, and the ramp looks solid. The narrow tread also sits better on the ground with the fork and rear suspension following the surface.

The 1080p high quality production test with tricks and HUD averaged 59.81 fps over 78.27 seconds, p95 17.9 ms and p99 18.4 ms. It had 31 frames longer than 20 ms and one 69 ms stall at the exact point where the dust first appears. I made the particle shaders load on the opening frame and added CPU timings. A shorter test no longer showed the huge delay there, but looking back downhill after a flip was still expensive. Removing the HUD had no useful effect. I am changing the order of rendering to hide the sky and plain behind the mountain early, testing smaller buffers and inspecting the rock geometry. The first new fragments look less like boxes. The pale ridge still has nearly identical shoulders on both sides.

### 11:33 · Settling the render budget

The new standalone build draws the sky last and uses up to 2.3 million pixels for the high quality scene before the camera pass. At 1080p, the first 18 seconds on Gravewind improved to 59.99 fps with four frames over 20 ms, down from twelve in a slightly longer 22-second test. Keeping multisampling preserves the fine brake lines. A complete run follows. `out/timeline/1133_stones.jpg` shows the new fractured boulders, `1133_contact.jpg` the approach to Waxwing with the fork following the slope and `1133_ledge.jpg` the summit. The last two make the repetition in the dirt very easy to see. I will vary the cuts, erode the edges and age the tyre marks.

### 11:42 · Dirt and landing room

The full Gravewind test from the 11:33 build averaged 60.00 fps on high at 1920×1080 with tricks and the HUD. Of 4,696 frames, 13 took over 20 ms. Median was 16.7 ms, p95 18.0, p99 18.5 and worst 27.1. The median frame used 119 draws and about 1.70 million triangles. I saved the report to `out/bench/1133/probe-2-high.json`.

I broke up the shoulders, tapered the fans of rock between trails and cut into the dirt where people brake and lean. The first pass looked like gravel everywhere. Reducing the strength and keeping packed dirt away from vertical edges helps. In the production shots `out/timeline/1140_talus.jpg` I see talus against a much less regular wall, though some vertical lines in the rock still look stretched. `1140_spine.jpg` shows the rim with tyre impressions, sandbags and the player's shadow. `1140_cutglass.jpg` is the new drop approach to Shale Fan. A small straightening before that lip brought the landing within five centimetres of centre. I widened six landing aprons. All 90 simulated riders using delayed inputs, speed boards and preload finished, up from 87. With late steering and no brake or preload the two harder lines remain very risky. All 21 tests passed. I will compare a few much steeper takeoffs against the low ramps now in the build.

### 11:49 · Four taller takeoffs

I compared reference frames 54, 83 and 98 with the approaches to Sweet Spot and the last timber kicker. The low profiles almost disappeared into the horizon. Four new kickers climb about 2.6 to 3.3 m over 12 m. The first attempt sent a normal flight straight into the wrong side of the landing, with as much as 8.3 m/s normal impact and a sketchy wobble. I moved the crest closer, lowered it and extended the downslope. Sweet Spot now gives 1.57 s in the air with neither pump nor pop, 2.13 s holding and 2.41 s with a release. Taking that last option adds a heavy impact, a fair trade for the extra trick time. All 90 delayed inputs following the speed boards still finished. Noisy steering at ±0.25 caused zero failures on Honeycomb, one on Splinter and five on Gravewind in 30 runs per route.

A half-second filmstrip showed the top of Rift Rider leaving the frame on the way down. Looking toward the transition before the front wheel reaches it solved that. I damped this motion and recorded it with the front skid for playback. The bars fill more of the width. See the new production build in `out/timeline/1149_rift.jpg`, `1149_kicker.jpg` and `1149_barspin.jpg`. The shadow there tracks the bike's height over the final jump.

Input testing exposed a small steering range that could cause an accidental rotation at takeoff. The release and spin thresholds now agree. Assist also treats a fresh turn in the last quarter second as preparation to land. An unfinished full extension is a crash and a barspin can hand off to a different held move. All 23 checks pass. The next issue is making the speed and pump cues readable early enough, especially before The Mouth.

### 11:57 · Seeing the way through

From the valley the map showed the player going left to take the right fork. I turned the survey camera around, so the view is downhill from above the deck. The ready page now names the fork direction. On approach the assist previously aimed at the nearest lane even when steering toward the designated outside branch. In 252 simulated approaches to the right fork the old controller made that branch 121 times. The revised one made 217. All nine combinations of selection and change of line still work. I moved the turn markers nearer to the start of each curve and replaced a name that sounded like a warning with Echo Gate. Left turns now get a left arrow.

I moved the guide from the interface onto the terrain. The depth buffer now hides the backward pointing arrows that used to show through a rise, and the bike can obscure them too. The production screenshot `out/timeline/1157_blind.jpg` shows the result with two physical boards on the darker side of Blind Elbow. `1157_downhill.jpg` is the new map. In `1157_mouth.jpg` the board and HUD agree on approach speed and the Chinese cue tells the rider to keep holding Space through takeoff. The HUD now gives up to 52 metres of notice. All 270 scripted gap approaches in the posted bands cleared. In 150 complete delayed-input runs at the new midpoints 149 finished, with one short landing at The Divide. None of 50 Gravewind attempts at similar speeds without loading the last lip made it across. The test suite now has 25 checks.

Audio now accounts for the camera and front lock, with a longer evolving music pattern. Five offline audio passes covering 20 runs in 30 simulated minutes at default volume gave a peak of −4.11 dBFS and no clipping. Mute went to zero in a live browser test. This checks levels, not fatigue or actual phone speakers. Next I will balance the panel. A couple of big early combinations can exhaust the style score before the best jumps.

### 12:03 · A whole run of tricks

Two big four-move chords on Gravewind and no more tricks had earned 99.3. I tried the idea of just discounting points after a fixed total, but that still rewarded doing everything early. The style judge now gives diminishing returns on each flight and discounts repetitions across flights. A non-feature hop contributes a small amount to the run, limited to one point of amplitude and 1.5 of style altogether. The two-combo test now gives about 78. A varied routine can score 100. The comparison and a hold-time sweep are in `tools/routines.mjs`. With input starting 120 ms after takeoff and with the two short tables preloaded, a 0.8 s backflip works at every jump. A backflip followed by a frontflip also counts as two instead of one.

All 27 checks pass. I added preload at the four tall kickers to the exhibition routine, which now finishes with 82.2, 89.8 and 100 points. The last jump has scoring room on all three. `out/timeline/1203_double.jpg` catches the second rotation on Rift Rider and `1203_table.jpg` shows a tabletop from the helmet with the landing, front wheel and helicopter all visible. The caption had shown up only after straightening the bike, so it now appears as soon as the table hold qualifies. `1203_panel.jpg` shows Splinter taking the event on a second ride. I want to revisit this layout on small screens and improve access to settings with the pad. First I am looking at the stretched rock strata on the vertical cuts.

### 12:14 · Stone and sage

Projecting the dirt texture from above produced streaks along the vertical cuts. I generated a second tile of broken rock plates and joints at three scales. The cuts sample that tile along the steeper axis. On the path the shader skips those extra lookups. A 22-second 1080p High ride went from 10 frames over 20 ms to seven, with a 99th percentile of 18.5 ms in the second pass. This is within the variation of the host, but both held about 60 fps.

The first slabs looked like boxes hanging out of the bank. They now follow the slope and check the ground under their edges before choosing a size. The smallest plants appeared nearly black. The back faces of the branch cards were lit from below. The foliage now keeps a soft outward normal and contributes to the baked sun map. The production build shows the cut in `out/timeline/1214_sandstone.jpg` and the brush in `1214_sage.jpg`. The distant cliffs look too alike to me, especially the flat tops in `1214_fork.jpg`. Next I want to break up those shapes and work on depth.

The larger fork sign is cropped in that last shot. In the actual approach, `1214_split.jpg`, all three coloured arrows read cleanly. The checkpoint for The Mouth also starts at 61 km/h to match its board. Before, 4 of 60 approaches from that gate landed heavy. All 60 now land clean. 27 checks pass. I have a list of phone and pad layout findings to tackle with the upcoming menus.

### 12:22 · A broader valley

The old skyline had about a dozen versions of the same mesa. I moved the larger, darker benches to the right and opened a much longer plain on the left. A first try at eroding the smaller towers gave them long pointed folds. A long-lens view made that worse. I rebuilt the steps relative to the width of each peak, broke the ribs across softer strata and gave the highest beds a common tilt. A second try at haze cleared too much distance, so I split the difference. The low blue band and the shadows around the nearer walls are closer to the photographs now.

`out/timeline/1221_saddle.jpg` and `1221_eastern.jpg` are the 1080p production views. The first channels on the valley floor are visible in this build too. A 26-second probe of Gravewind returned 1,558 frames, 59.92 fps and 18.6 ms at the 99th percentile. Twelve frames took over 20 ms, the worst 36.3 ms. The main issue in `1221_western.jpg` is lighting. The bike is still bright red in the shadow of the western wall. I will check how the baked shadows reach the moving rider before making the kit selection screen.

### 12:26 · In the shade and off the edge

The first diagnostic frame was early. At 20.23 seconds the tyres were in the shadow and the rider's shoulders were still in the sun. By 20.8 the shadow extends over four metres above the trail. I now give the moving rider the same canyon shadow textures as the course, while keeping it out of the static shadow bake. Dust and chips sample the smaller of those two areas as they drift. See `out/timeline/1226_shade.jpg`.

The crash view used to put the camera behind the opposite wall or aim at the toes of the crowd. It now follows the separated bike and rider against the actual terrain triangles and checks for a clear view. A sweep of 1,097 crashes found no major terrain obstruction in 34,007 poses. A few large decorative boulders can still get in front of the camera. The production shots `1226_gap.jpg` and `1226_grab.jpg` are physical misses from new debug presets. The first shows the bike spinning away after coming up short at The Mouth. The other shows how to recover from a late release. Next I want to make the medals useful for unlocking different clothes and paint.

### 12:36 · Earn the kit

Five sets of matching paint, gloves, jersey and helmet now appear in a new Rider kit screen. I tried a side view at the start gate and the wooden post filled half the frame. At 11.75 metres down the timber deck the camera can make a full turn. Dragging or pressing left and right turns it. The three line kits require Bronze on Honeycomb, Silver on Splinter and Gold on Gravewind respectively. Collect all three and hit 93 on any line for Fire Opal. Unlocks come directly from saved marks, so existing scores count and the player can earn two sets at once. A partial ride no longer shows a medal. The 28th automated check covers unlocks and invalid kit IDs.

The production results in `out/timeline/1235_medal.jpg` lead directly into `1235_kit.jpg`. I equipped Gravewind in `1235_worn.jpg` and checked that the replay still used the original red jersey. The Chinese phone preview is `1235_opal.jpg`. The first 568 by 320 results test cut off Fluidity and two rivals. With smaller gaps the whole table fits in `1235_tiny.jpg`.

The new device driver in `tools/devices.mjs` took the previous build through six complete rides at three times presentation speed. All 9,360 live touch and pad input readings matched. There were 45 clean landings and one heavy on Talon. The scores ranged from 70.7 to 78.7. See `out/devices/` for both control schemes. These are simulated devices. I want to fix a different set of issues in the menus now, especially the risk of losing the first score while choosing a line for the second run.

### 12:41 · Both runs count

I found that Back at the second gate took you to the line map and then started a new event, discarding the first score. The competition now retains both attempts, including the full recorded poses and the reward each earned. In `out/timeline/1241_First.jpg` through `1241_Second.jpg`, `1241_Two.jpg`, `1241_Done.jpg` and `1241_Back.jpg`, an 82.2 on Honeycomb survives switching lines and a 62.9 on Splinter. It still ranks second. I selected run one again and verified that its replay ended on line zero. There is now a repeatable Node test for the transition, taking the suite to 29 checks.

The pad can reach the top row on the title and start deck (`1240_settingspad.jpg`, `1240_ready.jpg`) and scroll to a hidden leaderboard row on a phone. Volume no longer wraps to full on a downward press from zero. Settings preserve keyboard focus and report their value. `1240_volume.jpg` and `1240_binding.jpg` show these pages at 1088 by 612, where the last actions still require scrolling. Fourteen browser checks now pass for the menu issues including disconnected controller hints, replay focus, held highlights and an accessible steering label. I will make the map easier to use in small landscape windows and then work on remapping.

### 12:47 · A map that fits

The first 640 by 360 map put The Orchard over the route buttons and cut off The Divide. The 320 by 568 header pushed Settings outside the window. The map now measures the system font and tries both sides of each stop, giving the selected feature priority. Empty space within 16 pixels of a dot goes to the nearest feature. The practice selector still works if a label needs to disappear. A browser sweep through every feature in 23 window sizes found no collisions. In both languages the only remaining vertical scroll in the results is on the three smallest portrait devices. There is a summary of your rank above the table. The rebuilt file passes all 29 checks and loads on the host. See `out/timeline/1247_split.jpg`.

`1247_plain.jpg` shows a dusty run into the last ramp. The basin now has an approach road, vehicles and patches of vegetation beyond the event. The separated crash in `1247_bail.jpg` is much easier to read. A check of 1,395 replay samples on 45 rides matched the live bike, rider, crash camera and dust anchors. That picture also shows a problem. The wall behind the rider looks too much like a squared-off block. I want to give the crags some more variation, make keyboard controls adjustable and improve speed coaching. A ride without brakes has exposed a misleading instruction to ease off in a place where gravity alone will keep accelerating the bike.

### 12:53 · Personal layouts

The Customize page under Controls can change 23 keyboard actions, 15 gamepad buttons and the three mouse buttons. Swapping two assignments leaves both usable, and each device can be reset independently. I kept the keyboard arrows, Enter, Escape, controller menu navigation and analogue sticks available as a fallback. Remapped hints appear on the deck, in the lesson and at the canyon jumps. In the first version the last four rows were hidden at 1088 by 612. The table now fits that size. Very small windows can still scroll.

The production sequence `out/timeline/1253_overview.jpg`, `1253_reserved.jpg`, `1253_personal.jpg`, `1253_triggers.jpg` and `1253_coach.jpg` shows the new pages. I tried to claim an arrow key, assigned F instead and then swapped the pedal and brake triggers. F started a ride. Pulling the virtual left trigger to 70 percent gave 0.7 pedal input and no brake. All 14 browser interface assertions and 31 Node checks passed, including recovery from damaged layouts. Next up is a first-run trap. A rider who obeys the fork prompt too soon can spin sideways while still clear of the ground.

### 12:58 · Testing the advice

At 71 km/h the old instruction said to ease off. Pedal power already drops to zero at 72, and gravity on Splinter takes the bike past 100. I put a brake instruction with a speed band on fast approaches, a low-speed prompt on the gaps, and a separate preload meter. The steering cue at Split Horn now waits until 84 m and both tyres are down. In the old build a half-second press following the prompt at 62 m could leave the rider sideways in the air. Default assist now looks 0.54 s ahead for late turns. Small diagonal stick inputs trim pitch without starting an unwanted flip. I tested all 23 takeoffs with a fresh turn 0.48 s before landing and again with a full 360 and incidental stick pressure. All landed. A speed experiment following the HUD with 120 to 420 ms delay but precise steering finished 30 of 30 rides. It still produced several heavy landings on Rift Rider.

I also discovered a 9.5 m uphill at the bottom of Stepwell. At 474 m every start under 11 m/s stalled against it. I filled in the trough and lowered the rise into a 1.5 m roller. Even a standing start gets over it now. The 77.16 s Honeycomb benchmark is 0.88 s faster. The landing and its measured speed window are intact. The rebuilt 34-check version is in `out/timeline/1258_roller.jpg`, `1258_brake.jpg` and `1258_gap.jpg`. Next I want to look at why a jump feels opaque to a first-time rider, in particular how far to hold a trick and where to let go.

### 13:06 · Learning a rotation

I kept the eight prompts at the summit and added two optional lessons, a backflip at Sweet Spot and a barspin plus a 360 over The Mouth. There is time to find the keys. Once the rider reaches the release point the simulation waits, even at low frame rates. The first test used the pole camera. It hid the turning bars behind the rider's back. A camera now moves out over the unoccupied side of each jump so the player can read the wheel angle. The first landscape touch prompts obscured the helmet. Moving them to the left of the rider made room for both the action and a gold ring around the right control.

I ran the three lessons together with keyboard inputs on the host. The no-hander, backflip and combo landed clean. The same checks passed with synthesized fingers and pad buttons in Chinese, including all 19 prompt stages. The three lessons use the real physics at reduced speed and a steering coach. Following one into free ride counts as a practice section. The build passes 35 tests. See `out/timeline/1306_flight.jpg`, `1306_combo.jpg`, `1306_landed.jpg` and `1306_touch.jpg`. Next I will test how the same timings read at full speed, particularly when holding a pose past the last safe moment to let go.

### 13:15 · A return cue and a recovery test

I added the small gold release cue in free ride with guides on. It predicts contact along the direction of travel and allows for the time to bring limbs and bars home. In a sweep with a 250 ms delay, spins, no-handers, one-footers, extensions and tables worked at all 23 lips. A full flip was too late to count at unpumped Twin Suns, though it landed safely. At 350 ms riders started to lose trick credit. See the practice display on `out/timeline/1315_release.jpg` and `1315_spin.jpg`. `1315_divide.jpg` and `1315_beds.jpg` show ledges on the far wall and a hard case. The broad flat vertical faces are broken into beds now. In 781 successful approaches the tyres cleared the new rim by at least 0.42 m.

Changing quality from Low to High left some baked shadows coarse. Rebuilding their geometry now gives a pixel match with starting fresh in High. Simulating graphics context loss first produced six warnings. Releasing the targets earlier let the game recover while paused and resume at the same 282.93 m mark without warnings. The new loading wordmark painted after 32 ms in the host while the mountain still took about 1.7 s to start. All 36 tests passed before the production photos. Next I will try to steer through the timing equipment and finish fencing.

### 13:18 · Between the posts

I managed to finish 8.80 m to the right of centre by holding steer from 1166 m. From a shorter turn the bike crossed the tape legally but then drifted all the way through the fence during the victory roll. There is now a gentle limit on outward heading beside the summit equipment and inside the final rails, and a crash if an airborne rider misses the chute. The control still has full travel on the exposed mountain. I kept the upward velocity in the recording so a bunny hop over the line completes the arc after the clock stops.

On the rebuilt page I tried the extremes on the left of the starter and the right of the arch. `out/timeline/1318_Deck0.jpg` and `1318_Tape1.jpg` show the clearance. The bike finishes a held turn at 4.15 m to either side. In `1318_Hop.jpg` and `1318_Ground.jpg` the rider comes down from 27 cm to 7 cm in the first 290 ms after the tape. Both cases are now in the 38 automated checks. Next up is the film. It needs to be easier to find any one move again.

### 13:24 · Going straight to a jump

Replay now has a marked rail, direct access to every scored feature and a crash marker. Prev and next play the approach or, while paused, compare midair poses. The gold star returns to the best move. I put airtime, judgement and the actual gain at the bottom left and added four manual speed settings and a clean view. The first diamond outline met the scrub handle on small screens. I moved the marks up and tried 320 by 568 and 640 by 360 as well as desktop sizes. A pointer drag from 11.69 s to 73.35 s held playback. After that a click on the gold diamond returned to Black Bell. The built page passed all 14 interface regression tests, and the Node suite now has 39 checks. See `out/timeline/1324_double.jpg`, `1324_clean.jpg` and `1324_bell.jpg`.

The crew spacing and camera sweep now covers 89 completed runs at different speeds. Across 432,478 automatic replay poses the remaining 72 prop overlaps were on wheels. Head and torso rays were clear. A manual camera override can still put a flag in the way. I made a complete director filmstrip at `out/film/director1323/`. The cut over The Mouth reads well in profile. The helmet shot at 39 seconds shows a rotating sky for a double flip. I want a wider angle on multiple rotations. In parallel a scoring study found that adding a flip in an earlier combo could lose eight tenths overall. I'll fix that and the effect of holding one trick key down the entire mountain.

### 13:28 · Both revolutions and a fair score

I flew the replay camera level with the rider instead of following two revolutions in the helmet. See both passes through upside down in `out/timeline/1328_sweep.jpg` and `1328_flip.jpg`. The change kept all head and torso rays clear in the 89-film test. I put a slow-motion assertion after a seek by mistake. Moving it back to the actual highlight fixed the failing test.

Style had a surprising weakness. On Honeycomb a table, barspin and spin followed by a frontflip earned 71.8. Adding a frontflip to the first combo brought that down to 71.0 because later repeats were worth less. The judge now keeps separate running totals for combo quality and variety. Each can only go up. This pair became 71.7 and 71.9. Another case was a single hold from the summit that gave eight tailwhips. A whip or barspin now needs a fresh press before it can repeat. The changing combinations in the exhibition rides scored 83.0, 90.4 and 99.6. `1328_field.jpg` shows the last of those on the rebuilt game. All 41 tests passed. Next I want a way to turn a judgement into a useful practice attempt, without losing either competition film.

### 13:37 · Practising a missed jump from the film

The replay offers a practice attempt whenever a named jump is showing. Pause anywhere to use the nearest one. R, View or the on-screen button sets up that roll-in with a fresh bike and keeps the original result and recording intact. After the landing the two takeoff speeds, airtimes, horizontal ranges and impacts appear side by side. The 42nd Node check covers all 23 entries, another try and a return to the original frame. The finish has a small fist pump after landing. I moved the numbers higher in pole view to clear the glove and helmet. See `out/timeline/1336_finish.jpg` and `1336_cheer.jpg`.

The first keyboard test timed out. At 1088 by 612 the leaderboard consumed Down to scroll by just three pixels, so the next Enter launched run two. `1334_Film.jpg` shows the wrong screen. I repeated it at 1280 by 720 using Right and got `1335_Film.jpg`, `1335_One.jpg` and `1335_Two.jpg`. Starting from a 38 km/h case at The Mouth, pedalling alone still hit the face. Pedalling plus preload cleared it, 29.4 m at 60 km/h with a 5.2 m/s impact. I corrected the small overflow and allowed navigation at either scroll limit. The same Down sequence in Chinese then passed on the original size (`1336_Film.jpg`, `1336_One.jpg`, `1336_Two.jpg`). The DNF was still there and run two was ready. Next I'll compare the camera and shadow contrast to the rider footage once more.

### 13:42 · Seeing the front wheel in the shadow

Compared with frames 006, 010, 019, 024, 034, 054, 060, 065 and 075, the old grip centres sat near the bottom and the forearms hardly showed on steep sections. I moved the eye back 3.2 cm, widened the vertical field slightly, and weighted the radial bend towards the horizontal on wide screens. I also cooled the top of the sky, deepened the shade and took a little saturation out of the cliffs. On portrait phones the title was sitting on top of the bike. It now uses the empty sky. The real device remains untested. The host shows both grips with distortion off in `out/timeline/1342_phone.jpg` and `1342_flat.jpg`.

The old sun cast the wheel straight through the rider's torso in the title shot. I sampled rays along all three rides at 0.2 s intervals. The first attempt at a more oblique sun left Splinter in shade for 11.4 seconds straight. A slightly higher angle cut that back to 3.4 seconds, while lifting the fraction of samples with a nearby shadow at a distinct angle to the rider from 19% to 45%. `1342_title.jpg`, `1342_shadow.jpg`, `1342_lean.jpg` and `1342_ridge.jpg` show the rebuilt result. The ridge also has its first broken chips. The exposed edges still look very regular, so the next pass will change the crossing tyre lines, damp patches and scree.

### 13:51 · Shoring up the lip

The long run with the revised lens, on the 13:42 build, reached the finish at 59.92 fps. Out of 4,733 frames, 25 took over 20 ms. The 99th percentile was 18.5 ms and the maximum 37.4 ms. The worst group occurred in the air during flips. The report is in `out/bench/1342/`.

I changed the packed dirt so braking grooves cross, spread and fade into pale clay. The sharp little shelf pieces break off into clusters of scree. The square shape at the far end of each gap was still obvious. I skewed the strata off the riding line and carried extra rock out on just one side of the ravine. Three short retaining walls of bags now show the edge of the landing. At first the front row looked too pristine and sat on the surface. I pushed it into the rock and dirtied it. Stones poked through the side bags at The Mouth and a change in the valley moved vegetation hundreds of metres farther down the course, so the placement seeds are now local and avoid the reinforcement. The built page is in `out/timeline/1350_wall.jpg`, `1350_clay.jpg`, `1350_tyres.jpg` and `1350_ledge.jpg`. All 42 checks passed after changing the terrain. Next I want to look at the clarity of a landing at speed and how the rider and dust react.

### 13:57 · Weight on both wheels

I photographed the same landings at intervals of 2–10 frames. The plume on Rift Rider already rose, spread and hung above the downslope. The rider, though, looked rigid on big hits. The simulation now allows a larger suspension stroke on impact. A second, slower response lets the shoulders follow the wheels, then rise after them. At Black Bell the fork used 56% of its working range at 0.1 seconds after touchdown, up from 30%. The optional camera nod follows that motion. The bike check swept 18,411 poses without a bad matrix. `out/timeline/1357_wake.jpg` and `1357_impact.jpg` show the same instant from two angles on the built page.

P on a replay practice result used to throw away the competition. Now P, Escape or the controller Menu button returns to the same film. Leaving the last lesson to choose a line opens Honeycomb first. Continuing the lesson keeps the rider on Gravewind as a practice section. Confirmed both in the build (`1357_back.jpg` and `1357_lesson.jpg`) and added checks, now 43. I also found an abrupt snap back to the bars after a late grab. The replay now carries the pose across touchdown so the rider can recover smoothly. Next is a set of short challenges on the named jumps, with a demonstration and a reward for mastering them.

### 14:06 · A short route into tricks

I counted 19 distinct lips once the common jumps were removed. The new Trick challenges button opens a list by line. A camera travels alongside a slow-motion example. The actual controls light up as the rider uses them. The approach is identical every try, using the existing pilot, and the airborne controls and landing test are the same as in a full run. A clean match earns a permanent star. The nineteenth will unlock a sixth kit, Night Flight. Its artwork is still underway. One old save test quite reasonably failed because it compared the exact fields before the stars list existed. I updated that expected object and tested invalid and duplicated stars. All 44 checks passed including a clean solution to every challenge.

In the 884,947-byte build I went through the title with the arrow keys, pressed Enter, held J after takeoff and released it before landing. See `out/timeline/1405_tricks.jpg`, `1405_release.jpg` and `1405_success.jpg`. Enter continued to First Light. The result currently compares speed and airtime with an identical approach. I want to replace that repetition with useful information about the timing of the player’s hands, feet and rotations. I will also check all the camera sweeps and the small layouts.

Other fixes in this build include the last fraction of a second of late grabs, the inverted-pitch labels, the ready menu when pedal is remapped to A, the bend above the last gully, and a left/right feature hint on the map. The new recovery reduced the biggest single frame step between an outstretched shoe and its next pose from 1.26 m to 6.7 cm. The guide now reserves the fixed up arrow for ready menu navigation, with the pedal key or Enter to start.

### 14:15 · Timing and sightlines

The new browser check, `node tools/challenges.mjs --dist`, pressed real keys through all 19 targets in 86 seconds. Every landing was clean and the last one unlocked the new kit. See `out/timeline/1413_allstars.jpg`. Each report draws two bars per control and a time for each hold, so you can now see if you pressed early, late or only briefly. I also tried all 19 without doing the move, then twice with the move, through the session code. Only the first success on each earned a star. There are 45 passing checks.

The camera crew crossed the foreground of several demonstrations and Black Bell could put a wheel out of frame. I moved ten cameras across the trail, cleared the marker on The Needle and backed up the composition on square screens. The position check covered 8,969 frames. In portrait the same long trick name appeared twice and overlapped. The in-flight checklist now pairs each input with its move, changes colour on the cue and ticks off finished moves. Pause and crash tell you exactly where you will restart. Checked the built page in `1414_blackbell.jpg`, `1414_invert.jpg` and `1414_target.jpg`. Next I want to verify the final kit art, look for awkward control combinations and check the occasional slow frame over the bigger jumps.

### 14:21 · Two thumbs and a new colour

A full diagonal on a round stick only provided 66% spin and 59% pitch. The demonstration on The Mouth asked for both plus a barspin. I gave the outer diagonals full rotation rates in flight, preserving a gradual transition to small corrections and keeping ground control unchanged. The touch equivalent is to press a flip and slide across the button. I got a clean barspin, backflip and 360 in the browser with two synthetic fingers, and also with a circular virtual stick and one face button. `node tools/challenge-devices.mjs` tried 76 pad runs and 304 touch runs, with inversion and different polling speeds. All passed. Real phone and gamepad ergonomics are still unverified.

`out/timeline/1419_dusk.jpg` shows the gold and purple gloves and bar tape. In `1419_midnight.jpg` a debug preview forced a checkmark onto a locked kit. That inconsistency is fixed. I verified the actual award and equip sequence on the built page with the keyboard in `1420_unlocked.jpg` and `1420_equipped.jpg`. The 45 tests pass. I also added a timer query for 18 fixed views. Mean GPU time is 1.32 ms in this test. It excludes most changes between frames and is separate from the real-time measurement. I am testing whether a depth mask around the lens can cut cost while preserving the pixels.

### 14:26 · A second timing pass over Gravewind

There are two sets of pixels we can avoid working on. The warped lens never sees some of its render target, so a border of near depth lets the GPU skip that part. The moving sun camera never draws the lit faces of a fixed opaque rock. I gave it a shorter list of triangles, leaving a margin for silhouettes. Both changes produced identical image hashes on 21 views. Drawing the closest mesas first also helps. This last change can affect parts of the distant skyline where two cliffs tie for depth. At 1280×720, at most 414 pixels out of 921,600 differed by four or more levels in the 16 views I sampled. The terrain shader skips tyre calculations away from the trail.

The rebuilt game completed a 79 s run with the HUD and tricks at 1920×1080 on High. `out/bench/1424/probe-2-high.json` records 60.00 fps, median 16.7 ms, p95 18.0, p99 18.5. Worst interval 28.8, down from 37.4. 20 out of 4,740 frames exceeded 20 ms, mostly at the ends of flips. Median 127 calls and 1,580,994 triangles. `out/timeline/1426_crest.jpg` and `1426_catch.jpg` show the fine rock shadows and the much darker landing at Black Bell. I will use some of that headroom to try a completely optional ghost to follow in free ride.

### 14:32 · Company on the trail

Free ride now has a Ghost button. Guide shows the next turn or trick about three quarters of a second ahead, even if you slow down. Best time races the fastest eligible run on that line and shows the split at equal distance. I left both off by default. The ghost has the same rig and suspension as the player but a cyan edge and no shadow. An early version added 58 calls. The combined geometry now needs two. It fades out as you catch it. The guide pilot computes the next 32 m as you ride so there is no need to simulate a second full run before leaving the start.

The first test guessed the number of frames needed to roll 32 m and failed. I changed it to check actual distance. Now all 47 tests pass, including readback of a compact save per line, damaged records, a fork change, independent wheel angles, time resets and a guide flight over every feature. The browser experiment ran on the built page. `out/timeline/1432_guide.jpg` shows the lead rider, `1432_split.jpg` the saved ghost after a fresh load, 0.44 s ahead, and `1432_faster.jpg` a later finish that improved the time by 3.41 seconds without replacing an 83.0 score. The first attempt saved 133,764 characters. After a retry the original landing grade briefly appeared. I now discard any message from before the restart. Next is a fresh set of keyboard runs and another look at the main face in motion.

### 14:39 · The lower gullies

In a full-speed keyboard test a delayed steering script finished Gravewind in 76.24 s, eight clean landings, 75.8 points, touching 106 km/h on the way down. In 50 noisy trials, simply steering and ignoring brakes was good for 49 finishes on Honeycomb, none on Splinter and one on Gravewind. Braking where indicated and following the boards gave 50, 50 and 49. Missing the preload at The Mouth cost all 50 on the hardest route. The extra challenge there is intentional.

The bottom of the course was a long stretch of much the same colour. I grew patches of sage and dry grass below the bare upper face, steering clear of crews and gap signs. Too many seed heads looked like solid clumps. I cut the number and thinned out the branches. See `out/timeline/1439_sage.jpg`. A slash on the right at 70 s turned out to be a rock side with its grit projected almost edge on. I changed the projection per facet and seated the 103 biggest near-trail offenders a little deeper. I discarded a broader version that shrank too many boulders. The packed edge reads well in `1439_merge.jpg` and another marker is visible in `1439_fork.jpg`. 47 tests passed and all three shots are from the rebuilt page with an empty console. Next I want to fix the title sequence resetting keyboard focus on a loop and improve what the loop shows.

### 14:44 · Keeping the title live without moving the menu

Finishing the old demonstration called the same function as coming back from a results screen, which reset the selection. The new 36 s loop samples four recordings driven by the pilot. The first 12 s are still the view over the handlebars, now interpolated between physics ticks. I tried an extension over Dry Creek but the canyon wall was in deep shadow. Curtain Call lets you see the whole movement and the finish village. I also changed the layout at near-square aspect ratios after seeing the title cover a wheel. `out/timeline/1444_frontflip.jpg`, `1444_extension.jpg` and `1444_return.jpg` are from a test on the build that selected Free ride, advanced the clock across the cuts and let the loop restart. Enter opened the expected mode.

I fixed the Best time ghost failing to appear after a change to a line with a record, and a challenge setting which changed the saved helmet preference instead of the local view. A new test of the double rotation prompt failed at 1.223 s on Rift Rider. There was a brief false cue when the judge registered a full turn before the exact 360° wrap. It now waits for the next rotation. Both doubles land clean with a 240 ms response and all 48 checks pass. Next I am looking at a helmet snap when a spin ends sideways but still within the limit for a save.

### 14:50 · Saving a spin and fighting for position

Three late spins landed at roughly 50° across the line. All three were survivable, but a return to the heading in a single tick made the helmet camera snap. The wheels now realign over 195 ms and the film records the same slide. At The Needle the instant change is down to 2°, with no more than 3.4° per tick in the recovery. I gave the demo keycaps a hold time, changed automatic barspins and tailwhips in the demo to a tap, and added sound when browsing the jumps. `out/timeline/1449_times.jpg` shows the result even when system motion reduction stops the demo. The 380 simulated pad and two-thumb attempts still pass.

The first score worth chasing used to be hidden until the finish. The gate now shows the leader. Below your live score is a provisional position and the next score to reach. `1449_target.jpg` shows fourth place and 76.2 within reach. `1449_lead.jpg` is after landing Curtain Call. On the second attempt a strong first score stays in play. I tried rotating the landing label for emphasis, but the words blurred, so I kept a much smaller pulse. All 50 tests passed, including a comparison with the official ranking at every tenth from 0 to 100. Both 360×640 and 812×375 passed 14 browser checks on the built page. At 375×667 or smaller, the longest results still need to scroll. Next up is a full pass over the challenge menu with actual key events and another critical look at the ride.

### 14:56 · The contact points

All 19 challenges earned stars in 86.96 s of browser input. The last one opened the award and equipped Night Flight, pictured in `out/challenges/earned.jpg`. I then compared the helmet view to frames 18, 44 and 103 again. The front tyre was nearly solid black. Dust on the tops of the tread blocks leaves dark channels, and moving the arch of the fork forward makes it visible above the stem. I gave the nearest gloves and sleeves perforations that fade with distance. The 14:55 build is in `out/timeline/1455_cockpit.jpg` with hands off, `1455_front.jpg` reaching back in a frontflip, and `1455_rift.jpg` showing the crew. I thought one of the operators was partly underground until the overhead view showed the shelf. I lifted the boots a little and improved the camera rig and crew passes.

The 50 tests and pose sweep passed. Repeating fixed camera views showed a strange spread of graphics times. At 58.9 s I got 0.59 to 15.51 ms on identical frames. The retest gave 0.62 to 0.72 ms there and a spike at 69 s instead. That is too inconsistent to attribute to the new detail. I have a full instrumented descent running now.

### 15:02 · A course book on pause

The live 1080p Gravewind run on the 14:55 build finished in 4,740 frames at 60 fps, p95 18.1 ms, p99 18.7 ms, 24 intervals over 20 ms, worst 30.3 ms. The repeated GPU timer sample moved its spike from The Mouth to another frame. I trust the full run more than a single frozen measurement. Saved the report in out/bench/1456.

The pause screen still had an empty right half and a rider headed towards a blind drop had to resume to see what was next. Added a side elevation drawn from the actual spline, the live bike marker, score, clean landings and air, and two upcoming features with distance and advice. The first version printed the line name twice, so the header now holds the clock. Checked all six berm signs against the path. At 740 × 360 the Chinese labels and both notes fit. Small portrait keeps the short menu. Added a regression covering every feature and signed gap, all 51 checks pass. Rebuilt at 921,029 bytes. See out/timeline/1501_profile.jpg and 1501_berm.jpg. The host is now playing the built game with delayed keyboard input.

### 15:06 · Wearing in the landing pads

The keyboard rider finished Honeycomb in 73.58 s with eight clean landings and 70.3 points. On Splinter it reached the edge of the trail, made seven clean jumps and crossed in 76.42 s with 72.5. The three routes also completed 50 out of 50 with ±0.10 perturbations to the pilot, then 48, 48 and 45 at ±0.25. At ±0.45 it was 28, 22 and 19, with Black Bell accounting for nine of the last 31 failures. These are repeatable perturbations of a controller that knows the course.

Compared the early frames of the keyboard run with references 6 and 49. Looking down from a jump showed tyre tracks continuing over a table that most riders never touch. Measured the guide's actual landing points and added three channels of wear to the same terrain vertices. Traffic clears the dust from a band around touchdown, and braking leaves short marks going into the turn. I backed off the contrast a little after seeing the approach to Sweet Spot. See the rebuilt page in out/timeline/1506_wear.jpg and 1506_touchdown.jpg. The shader uses the same textures and number of draw calls. Next I am checking touch and controller input on the complete lines and checking the remaining small gameplay details.

### 15:11 · Watching the miss

All three accelerated browser runs finished on simulated touch input and on a simulated standard pad. Touch took 76.07, 78.74 and 79.63 seconds of game time, with one heavy landing at Talon. Pad took 76.02, 78.23 and 79.00 with every landing clean. The desktop host cannot supply real fingers or a physical stick.

I could not study a crash in free ride without losing the checkpoint. Watch crash now plays at half speed from just before the mistake. You can step out of that film, practise the jump and return to the fall, then retry or take a DNF. The pause frame and crash review show speed, pedal, braking and preload. The sign before the canyon and the crash message used to refer to different points on the hill. They now use the same approach location. My first test assumed a speed of at least 60 km/h, but the no-preload pilot actually passed at 59.796 and took off at 55.303. The test compares the recording directly with physics at the sign. All 52 checks pass.

The rebuilt 925,022-byte page showed the brake held down at The Mouth. I went into jump practice, backed out twice and got the original retry at station 851.1. See out/timeline/1510_miss.jpg, 1510_review.jpg and 1510_canyon.jpg. One more keyboard run and a check of the smallest screens before the final verification window.

### 15:15 · A judge points to a particular jump

Gravewind’s keyboard test went wide for 1.33 seconds, recovered and finished in 76.26 seconds with eight clean jumps and 76.6 points. A flat tricks bar did not tell a new player how to earn more points. The judges now pick one particular landing from the scorecard. A note names the feature and suggests a change, or picks out the best moment. Select it to watch that approach at half speed and try it from the replay. I kept the other attempts intact.

The first layout pushed the last two riders out of view on a tall phone. After adjusting the spacing I measured the menus at 23 sizes in both languages. It takes scrolling to see the entire field at 375 × 667 or below. Verified all 53 tests and the 928,752-byte build. In out/timeline/1514_pick.jpg I switched from Gravewind to view the first score on Honeycomb. The note suggested a no-hander in the 1.59 s available on Sweet Spot. In 1514_target.jpg it opened the right camera and jump. I pressed R and checked the return path to the same first score. Next is a final compatibility check before recording the full runs.

### 15:19 · Last compatibility pass

Ran the three lessons in Traditional Chinese by pressing the keys in the browser. Each move landed clean and Enter after the combination opened the line map. See out/training/lessonhands.jpg, c3.jpg and c4.jpg. All 19 challenge stars came through again in 87 seconds. There were also 76 simulated controller and 304 simulated two-thumb clears. The smaller interface and control checks passed 14 assertions at each of 360 × 640, 812 × 375 and 1280 × 720.

I forced graphics context loss over Gravewind, watched the game pause at 868.36 m and restored it. The before and after screenshots have identical hashes, as do High and High again after cycling both cheaper settings. Finally I held hard right off the first ridge twice and tried reviewing those unranked results. The event kept both DNFs, entered the second film and came back to attempt two. See out/timeline/1518_spill.jpg and 1518_standings.jpg. On a scored pair I reached the judge’s replay, the first run and the camera controls with just the keyboard. I am freezing gameplay changes here. The final checks will use the built page, full-resolution views, half-second strips and instrumented real-time runs.

### 15:25 · Final build and the view over the bars

All 53 checks passed. The 15:20 rebuild is 928,752 bytes with the same SHA-256 as the release candidate. Loading /dist/index.html with no parameters made no secondary resource requests. I used Enter from the title to reach the map, the deck and the moving bike. The audio context was running. See out/timeline/1520_title.jpg, 1520_face.jpg, 1520_start.jpg and 1520_drop.jpg.

The fixed 16-view sheet and individual captures are in out/shots. I looked back to frames 21 and 46 for the proportions of the ridge and the way the shadow drops away. I reviewed 470 half-second helmet views on 30 pages in out/film. The shared first seconds give way to broad left turns, much deeper shadows in the middle and two large canyons on the right. Some helmet views in the big rotations are almost entirely sky. I want the final collection to include the outside view of those moves too.

Gravewind on High with tricks and HUD averaged 59.99 fps, 18.1 ms at p95 and 18.6 at p99. Of 4,739 intervals, 19 exceeded 20 ms and one reached 32.0. Honeycomb also measured 59.99, p99 18.7, max 29.6. These measurements include stalls. I am checking Splinter and Low, and writing up how to reproduce everything.

### 15:32 · The remaining timings and a way to view the work

Splinter on High finished at 59.99 fps. So did Gravewind on Balanced. Low averaged 59.98 on the same desktop, with a worst interval of 38.1 ms. Balanced had the steadiest run, one interval over 20 ms in 4,739. These are complete runs with the HUD active. They don’t measure a laptop. The five reports are in out/bench with the input and simulation checks.

I made out/review.html to put the first prototype, all the intermediate pictures and the last ride side by side in one viewer. The first pass was zooming every other ordinary photograph to its upper left quarter. An undefined flag had toggled the filmstrip class. Full sheets also used the empty bars around the image in their hit test and the controls stretched a 390 px phone view to 440 px. After correcting those, the deck shot and early faceted ridge both fit, playback advanced two frames in a second and I could pick the correct frame in a grid. See out/timeline/1532_viewer.jpg. I’m checking the rest of that exterior-camera sequence against the helmet ride and finishing the guide.

### 15:39 · Two full runs, one result

I started the built page at the title and rode a complete event in real time using the trick pilot. Honeycomb took the first round with 83.0 to 82.6. I switched to Gravewind, changed to the pole camera and saw the target move to 86.1. The bike came into The Mouth at 62 km/h, right inside the requested 61–66 range, and landed the combination. The second score was 99.6. Going back to the first ride showed the tailwhip and tabletop over Sweet Spot, and exiting the film preserved both results. See out/timeline/1537_whip.jpg and 1537_event.jpg. The whole 167-second job, its nine pictures and its answer are in out/bench. There were no page errors.

Comparing the new crest shot to frame 21 again, the trail, depth and fall away on the sides are close. The repeated layers in the rock and the uniform edge of the approach still look more regular than the field footage. I reviewed all 162 director frames. The wide shots give a good sense of how the gullies fit together, at the cost of a tiny rider. At 39 and 40 seconds a helmet shot is almost all sky, while the matching outside views make the two turns very clear. I made C switch those films at the same moment and tested it on a 320 px display. The viewer now collects 174 timeline images, 26 highlights and 632 half-second frames. Its Play game button opened the production title with zero extra resources.

The 53 checks passed again. I checked the guide’s 75 local links, the PNG files and the release hash. The build is unchanged since the timing runs. The guide includes the actual scores, input sweeps, timings, limitations and a table linking the stages of the work. The biggest unknowns are physical controller feel, audio on speakers and performance away from the desktop host. I left the timings specific to this machine and kept the cheaper settings available from the title.

One last start on Balanced in Traditional Chinese. I switched to pole view, paused at 15.17 m, checked the profile and both translated hints, then resumed to 18.11 m. No console errors. The journal now has 56 timed entries, with an 11-minute longest interval.
