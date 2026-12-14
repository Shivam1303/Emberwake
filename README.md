# Emberwake • The Lost Brood

A single-player browser flight game. Choose a dragon, a realm and a magical weapon. Break the six turquoise prisons, recruit the hatchlings and confront the guardian. Defeating the guardian wins the run. Rescue all six for a complete reunion.

## Play offline

Open `dist/Emberwake.html` directly in a WebGL-enabled browser. The file embeds all artwork, game code, sound synthesis and Three.js. No server or account is required.

| Action | Keyboard | Touch |
| --- | --- | --- |
| Skip realm introduction | Space, Enter or Escape | Skip intro |
| Steer | A / D or left / right | Hold an arrow |
| Dive and recharge | Hold Space | Hold Dive |
| Climb | Release Space | Release Dive |
| Cast when white brackets appear | Hold F | Hold Cast |
| Use a full magic meter | Q | Tap the named skill |
| Choose a bond after three rescues | 1 or 2 | Tap the upgrade |
| Pause or resume | P or Escape | Pause or Resume |

Each realm opens with a short flyover. The timer starts when you take control. Checkpoint retries skip the flyover. Your device’s reduced motion setting also skips it and disables animated previews and extra camera movements. Toggle sound in the loadout or pause menu.

Each realm spans 3.15 km in three sections, followed by a guardian encounter. The timer counts active flight only. Each new section and the guardian are checkpoints. If defeated, choose **Retry checkpoint** to return with full hearts and the score, rescues and upgrades you earned by that point. Checkpoints last until you leave the run. Choose **Next** after a win to take the same dragon and spell into the next realm. Clear three realms in sequence to see the combined score and flight time.

### Reading the river

Follow the turquoise markers and the directional cue. It changes from amber to turquoise when the dragon’s body is clear. A low bridge requires a dive. Release the dive button to climb over a weir. Use the open half of a sluice and pass a swinging bell on either outer edge. Each of the 14 clean passages awards 75 points. A collision costs one heart unless a shield is active. There are six healing arches per realm.

Flight moves forward automatically. Line up horizontally and match the altitude of each prison or cursed eye. Destroy an eye to cancel its curse, or leave the red lane before the countdown ends. Gold arches heal one heart and charge magic. After three rescues, choose Wildfire for faster casting or Aegis to refill hearts and extend protection after each hit. Each hatchling adds support damage. At the guardian, track its core as it moves across the arena and alternates between heights.

### The rival

Each realm has a rival dragon: Ochre the Scavenger, Morrow the Hollow Wing or Kharn the Ash Tyrant. It races you for the cages. If it reaches an unbroken cage first, it carries the hatchling off. Its scales take little damage from your bolts. Steer into it while it flies beside you to shove it. A shoved or crashed rival is exposed for about two seconds and takes seven times the damage, so cast right after a shove. Shove it into a passage it cannot clear for 200 points. Fly in its wake for a slipstream that adds speed and magic. When it glows and matches your height, it is lining up a ram, so dive or climb before it lunges. Breaking the rival earns 400 points, returns every hatchling it stole, and it fights beside you at the guardian. If it escapes, it joins the guardian, which gains 8 health for each hatchling the rival holds.

## Choose your flight

| Dragon | Power | Style |
| --- | --- | --- |
| Vesper | Moonveil | Stops hostile magic for six seconds and clears active curses |
| Pyre | Solar flare | Clears curses and damages nearby enemies and prisons |
| Soryn | Jade bloom | Restores up to two hearts and adds a shield |

Starfire casts quick precise bolts. Arc bloom can reach multiple targets at once. Void orb makes slower, more powerful casts.

- **Sunken Crown** has a gentle route through sandstone temples and waterfalls.
- **Moonfall** has drifting arches, floating observatories and a faster guardian.
- **Cinder Rift** has paired curses during the final battle. Climb when the energy bar fills to avoid overheating.

Each rescue earns 250 points, each defeated eye 100, and each gold arch 150. Defeating a guardian adds 1,000 plus 100 per remaining heart. The browser saves a separate best score for each realm where local storage is available.

## Build and test

Use Node.js 20 or newer with npm. From the project folder run

```sh
npm ci
npm test
npm run build
npm start
```

The local server binds only to http://127.0.0.1:4173. Change PORT to use a different port. Restart after edits. The root index.html is the build template. Open the compiled file in dist to play directly.

- src/flight.js implements the fixed-step simulation. tests/flight.mjs exercises all 27 loadouts, victory, defeat, magic, bonds, rescues, hazards and the rival.
- src/dragon.js generates the articulated 3D models, different horn profiles and dynamic wings.
- src/cinema.js frames the opening shot, dives and guardian encounters. src/score.js synthesizes environmental sounds and the adaptive music.
- src/lighting.js shares the directional shadow map between scenery and water and renders drifting mist and shafts of light.
- src/actors.js contains the hatchlings, prisons, enemies, guardians, spells and effects.
- src/route.js describes the river bends, chapter boundaries, encounters and hazard positions. src/trials.js renders them.
- src/valley.js, src/landscape.js, src/masonry.js and src/water.js build the ruins, landmarks, reflections and animated falls.
- src/art.js loads the menu portraits, skyline panoramas and four material tiles from assets.
- src/main.js handles the camera, controls, UI, audio, records and transitions.

## Visual scope

The selection portraits, horizon panoramas and texture atlas are original generated artwork. The live flight scene uses procedural 3D geometry with simpler silhouettes and surface detail than the portraits. The three maps use fixed river routes and a shared flight system. Scored obstacles check the dragon’s centre at the crossing. Wing tips can pass through decorative scenery. Test frame rates on target hardware before publishing. The compiled file includes the Three.js MIT license.

