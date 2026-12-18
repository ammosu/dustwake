# Freeride Descent

Build, from scratch, a polished and playable 3D browser game (three.js, WebGL2) that puts the player on a freeride mountain bike at the top of a desert mesa and lets them ride a big-mountain competition line to the finish: knife-edge ridges, steep chutes, cliff drops, canyon gaps, kickers and tricks, seen mostly through a wide action camera with the handlebars in frame.

The scene to capture is described in `reference/NOTES.md`, with 105 stills from real rider point-of-view footage in `reference/frames/`. Start by reading the notes and looking at 20 or more of the frames with your image viewer. The goal is that someone who has watched that kind of footage recognises the place, the camera and the feeling within two seconds of the game starting, and then finds a real game underneath: one that is hard to put down for half an hour.

It must be an original work: a fictional venue, fictional event name, fictional riders and sponsors. No real brand, logo, event, rider or product names anywhere in the game, the code or the docs, and do not model it on any existing video game.

You have a long uninterrupted session: the hard deadline is DEADLINE_PLACEHOLDER (about 6 hours from the start). Use all of it. Do not stop early and do not ask questions; nobody is watching. When one thing is good enough, move to the next most valuable thing. If you believe you are finished before the deadline, you are not: play it again through the render host, look at your screenshots next to the reference frames, and improve what is least convincing or least fun.

## What to build

**The mountain.** One large, hand-authored-by-code venue (deterministic, the same for everyone): a summit start deck, an exposed ridge, a main face several hundred metres high with cliff bands, gullies and spines, and a finish area on the flat. Distant mesas and layered cliffs to the horizon. The riding lines are carved and built into the terrain the way diggers build them: packed darker dirt, shaped lips and landings whose geometry actually works for the speeds the bike reaches, sandbags, wooden ramps and decks, berms. Off the line the ground is loose, rocky and slow, and cliffs are deadly. Rock, scree, dirt and brush should be told apart at a glance, close up and far away.

**Lines.** At least three distinct lines from top to bottom, of rising difficulty, each with 8 to 15 named features and its own character (for example a flowing jump line, a technical ridge-and-chute line, and a line of the biggest drops and a canyon gap), sharing some ground and splitting at visible forks. Every feature must be clearable by a competent player and by your autopilot, and survivable at a range of speeds, not at one magic number.

**The bike and the riding.** A physics model that is fun first and plausible second, simulated at a fixed time step: speed from gravity and pedalling, front and rear braking with skids, steering by lean with speed-dependent turning, grip that depends on surface, suspension that compresses and rebounds, weight shift forward and back, pumping and pre-loading a lip to jump higher, in-air pitch and yaw/roll control, and landings judged by how well the wheels match the slope and how hard the hit is: clean, heavy, sketchy (a wobble you can save) or a crash. Crashes should be readable and a little spectacular, then offer an instant retry from the last checkpoint or the top. The player must feel exposure on the ridge, commitment before a drop, weightlessness in the air and relief on a clean landing.

**Tricks.** Flips and spins from the air controls, plus held grab-style tricks (for example no-hander, one-foot, bar spin, tail whip, a superman-style extension), combinable, each with visible rider and bike animation, risk if not finished before landing, and names shown on screen.

**Scoring and structure.** A competition format: each run is scored out of 100 by a panel on line difficulty, amplitude, tricks and style, and control and fluidity, with a short breakdown at the finish and a comparison against a field of fictional riders, best of two runs. Also a free-ride/practice mode with checkpoints and feature-by-feature retry, a short interactive tutorial at the top, per-line best scores and times saved in localStorage, and medals or unlocks that give a reason to come back.

**Cameras.** Default: a wide action-camera view from the helmet or chest with barrel distortion, handlebars, stem, brake levers, gloved hands, forearms, fork and front wheel in frame and moving with the physics, camera shake from the ground, calm in the air. Also: a pole-cam view from behind and above with the whole bike and rider in frame, a chase camera that is easier to play, and a replay after the run cut between helmet, pole, drone and static trackside cameras, with slow motion on the biggest moment. The rider's long shadow on the ground ahead is essential: it is how the player reads height.

**Rider, bike, people.** A fully modelled long-travel downhill bike and an articulated rider in full-face helmet and riding kit, animated by code (pedalling, absorbing, leaning, tricks, bailing). Spectators, diggers and camera crews on the hillside and a crowd at the finish that reacts; fences, banners with invented names, an inflatable arch, tents, trucks, a helicopter or drone in the sky.

**Look.** Low desert sun, long sharp shadows that hold up from a tyre's width to the horizon, sky with a real horizon haze, aerial perspective on the far mesas, dust kicked up by tyres and by landings that hangs in the light, speed feel from shake, field of view and subtle motion blur or streaking, colour graded like action-camera footage. A stable 60 fps at 1920x1080 on a Radeon RX 9070 XT is required, with a quality setting that also makes it playable on an ordinary laptop; do not chase effects that break that.

**Sound.** All synthesised with WebAudio: wind that rises with speed, tyre noise that changes with surface, the buzz of a freehub when coasting, brake squeal, suspension and landing thumps, the silence of big air, crowd, a commentator-free finish horn, and a music bed that can be switched off.

**Interface.** Title screen, line select with a map of the face, HUD (speed, feature name coming up, trick names, score ticker, a minimal line guide that can be switched off), pause and settings (quality, camera, sound, controls, invert, distortion strength for people who get motion sick), results screen. Keyboard and mouse, gamepad through the Gamepad API with analogue steering and triggers, and touch controls so it can be tried on a phone. Everything remappable is a bonus; sensible defaults are required. English interface text with a Traditional Chinese (繁體中文) option.

Everything is generated by code: geometry, textures, patterns, sky, people, props, text and sound. No downloaded or pre-made models, textures, fonts, images or audio, and no AI-generated assets. System fonts are fine.

## How to work

- Work only inside this directory. Do not modify anything outside it. Do not run git; an outside process commits a snapshot of the directory every 10 minutes.
- Read `AGENTS.md` first: it describes what works and what does not in this sandbox (Node cannot spawn processes; how to build; how to get screenshots and scripted play sessions from a real browser through the render host).
- Get something rideable on screen within the first 30 minutes: a grey-box slope, a bike that rolls, steers and jumps, the action camera. Then one complete line end to end, then the others, then deepen everything. Keep the game loading without errors at all times; never leave it broken for more than a few minutes.
- You cannot see or play the game directly, so build your instruments early and use them constantly:
  - debug hooks and URL parameters that put the game in any state for a photograph (any point on any line, any camera, mid-air, mid-trick, crash, results screen, each menu);
  - an autopilot that can ride every line, used three ways: in Node at a fixed time step to prove every feature is clearable across a range of speeds and to tune the course geometry; in the browser to drive scripted runs for filmstrips (a screenshot every half second down a line, assembled or viewed in sequence); and as the ghost or demo run behind the title screen;
  - a contact-sheet command that photographs a fixed set of views into `out/shots/`, and a performance probe that reports frame time percentiles, draw calls and triangles for a full autopilot run at 1920x1080.
  Looking at your screenshots critically, next to the reference frames, is the most important habit in this task; do it after every significant change. Feel cannot be photographed, so also reason about it from numbers: air time, landing speeds, steering response curves, time between features, how often the autopilot with noisy inputs crashes on each feature.
- Keep automated checks in `npm test` (plain Node): terrain is continuous and finite, every line is completed by the autopilot, each feature has a clearable speed window of sensible width, landings classify correctly, scoring is monotonic in the obvious ways, saved data round-trips.
- Rebuild `dist/index.html` with `npm run build` at every milestone and check it through the render host with `--url "/dist/index.html"`.
- Check the clock regularly (`Get-Date`). Reserve the last 20 minutes for a final build, a final contact sheet and filmstrip, the performance probe, and the write-up.

## Recording the process (required)

- `JOURNAL.md`: append an entry at least every 15 minutes and at every milestone, with the wall-clock time, what you built or changed, what you saw in your screenshots, what was wrong, what you decided and why, and what comes next. Write it for a reader who wants to understand how the work unfolded over six hours. Plain, specific, honest; include failed attempts.
- At each milestone save dated screenshots to `out/timeline/` named `HHMM_<what>.png` (keep them, never overwrite) and mention them in the journal, so the visual progress can be replayed later.
- `README.md` at the end: what the game is, how to run it (`dist/index.html` directly, or `npm run serve`), controls for keyboard, gamepad and touch, the lines and their features, how scoring works, the architecture of the code, what was verified and how, known shortcomings, and a table of the timeline of the session.
