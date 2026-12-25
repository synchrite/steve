# Roadmap

Plain list of where the game is going, in order. Update it when an item finishes or the plan changes.

## Target (set 2026-11-20)
- Platform: PC, landscape, 1920x1080 is the reference screen. Landscape phones get the same layout scaled down.
- One look: CLASSIC pixel style everywhere (house, TV overhead view, phone, HUD). Other themes are optional extras, not the default.
- Characters at realistic height: adults 54 units in a 96-unit room (assets/classic/, 2 px per unit).
- Screen: top bar (title, ticker, tips, full screen, menu), TV and the two-floor house in the middle, side panels when there is room, phone as an overlay from the phone icon beside the TV.
- Readability: one font (Press Start 2P), phone text at least 11 to 12 px at 1080p, canvas text at least 8 units.
- Pace: one new system per match through the tutorial; one urgent house event at a time.

## Now (2026-12-24)

- Couch Royale add-ons, each in its own script that the game can run without: `music.js` (soundtrack and beat clock), `events.js` (match events and bosses), `pass.js` (Couch Pass, trophies, rivals league), `chores.js` (house minigames), `controls.js` (gamepad, touch, take-control upgrades), `app.js` with `sw.js` and `manifest.webmanifest` (install, offline, save codes).
- Playtest pass by hand on a PC and on a real phone. Everything so far was tested with scripts and screenshots.
- Codex is out of usage until 2026-12-27. Animation frames in `assets/classic/anim/` were made by script (`tools/art/classic_anim.py`) and can be redrawn by Codex later.

Done since the last update: wide-screen side panels, live close-up camera, night time, animated characters in every theme, theme preview pictures, saving (cash, upgrades, unlocks, King meter), the match director that keeps fights coming, retuned win rates.

## What is missing for a complete game (2026-12-25)

Built today: shoulder view by default, an island about 2.5 times the area with 18 places, supply crates, vehicles, a train, perks, hired help, the fridge vault, aimed shots, Big TV during matches, a people menu, naps and sleep.

Still missing, most important first:

1. **A human playtest.** Balance comes from scripts. Three people playing 20 minutes each will find more than any more features will.
2. **A reason to come back tomorrow.** A story with an end: a tournament ladder (living room, neighbourhood, regional, King of the Couch final) that ties the TV game to the house, with an ending scene.
3. **People with memory.** The talk menu has 4 or 5 conversations each. They need about 20, callbacks to what happened, and wants that change by day. Neighbours, clients and Mom should be visitable, not only on the phone.
4. **Days with a shape.** Morning, work, evening, night, with a short summary at bedtime (money, wins, love, what changed) and one choice for tomorrow.
5. **Money that matters.** Late in the game bux pile up with little to buy. House upgrades you can see (bigger TV, new couch, better garage) are the natural sink.
6. **Fewer things on the TV.** Combo, event, feed, perk and quest text can still overlap in a busy fight. One slot each, and only one big message at a time.
7. **Animation and sound.** Hits, reloads and falls in 3D are simple. The music has not been judged by ear.
8. **Devices.** Not tested on a real phone, a real controller, or offline after install.

## Decisions (from Dan)

- TV game control: the match autoplays; the player can take over any time (WASD + mouse, arrows, or the on-screen joystick on touch) and hand it back with AUTOPLAY. Quests count in both.
- Quests: daily challenges, NPC quest givers in the lobby, collectibles (golden lambs), and real-life tie-ins (win without getting up, care for Simba mid-match, eat cookies, sell a car). First version is in.
- Halloween theme: always available, unlocked like the others.
- Lobby mouse: left-click shoots, right-click toggles the 3D view, middle-click emotes.
- Default graphics theme: CLASSIC (changed 2026-11-20). Island is always green with a sand beach in every theme.
- The TV view only changes with the VIEW button. It starts on the 2D map.
- Win rate: about 25% when Steve is left alone, and relatively easy to win when the player is clicking. Tune with `startRun(true)` state, not a bare `newRun()`: the easy mode PLAY uses changes the damage.
- The original joke text stays (a softer rewrite was tried and rolled back on 2026-11-26).

## Next: themes as "DLC"

All themes are free. The menu presents them like paid DLC as a joke, then asks for a donation instead of a payment.

- A **THEMES** screen styled like a game-store DLC page: each theme gets a card with a preview, a description and a price tag that is crossed out and stamped FREE (for example "~~$4.99~~ FREE!" or "~~1,200 Gems~~ FREE").
- Nothing costs money, but each theme is unlocked by play, two ways:
  - **Minigames:** beat a theme's minigame challenge (for example a cookie-plate high score, a fast oil change, a perfect signature) to unlock it.
  - **The GIVE ME button:** press it enough times (around 50 to 100 presses). The label changes as you go and eggs you on with jokes ("Are you sure?", "Still free, by the way", "My lawyer says keep pressing", "Almost... just kidding, keep going", "Your thumb is a legend"). Progress is saved, with a bar that sometimes jumps backwards a little for comedy, but never by much.
  - **The unlock:** a hyper game-show reward. Flashing lights, confetti, spinning theme card, a "YOU WON!" banner, a fanfare and prize jingle (made with the existing Web Audio synth), and a one-tap "Equip now".
- Each card and the screen footer have a "Tip the developer" button with playful copy ("This DLC cost $0. Your support costs whatever you like.").
- Themes planned: CLASSIC (base game), 16-BIT, RPG, GRITTY, MODERN, HALLOWEEN, then more seasonal or style packs later (each one is a new folder under `assets/<theme>/`).
- Track which themes exist and what each one replaces in `ASSETS.md`.

## Next: Google Play release

- Package the web game as an Android app. Two options to compare: a Trusted Web Activity (wraps the GitHub Pages site, needs Digital Asset Links on the domain) or Capacitor (bundles the files in the app, works offline). Capacitor is the likely pick since the game is one HTML file plus assets.
- Landscape lock, full screen, safe-area insets, back button opens the menu, pause on app switch.
- Save data: move the localStorage saves (locker, UI settings, volume) so they survive app updates; add a reset option.
- Performance pass on low-end phones: canvas size caps, image decode sizes, battery use.
- Store listing: icon, feature graphic, screenshots per theme, short and long description, content rating questionnaire, privacy policy page (the game collects no personal data; say so).
- Donations on Android: Google Play's payments policy generally requires Play Billing for payments made inside an app, including tips to the developer. Plan a "tip" in-app product (consumable, several sizes) through Play Billing in the Android build, and keep any external donation link (Ko-fi or similar) to the web build only. Check the current Play policy before release.
- Closed testing track first, then open testing, then production.

## Later

- Blender-made 3D models for the TV game close-ups (Blender MCP once installed), replacing the box people.
- REAL theme (realistic 32-bit concepts kept in `tools/art/rooms_src_real/`).
- More minigames, more family events, more lobby characters.
