# Store listing and Android release

Draft for the Google Play release in `ROADMAP.md`. Nothing here has been submitted.

## Listing text

**Title** (30 characters max): Steve's Day Off

**Short description** (80 max): Win the match, answer the phone, let the dog out. A day off that keeps going.

**Full description:**

Steve has the day off. He wants to play Couch Royale. Life has other plans.

The match on the TV plays itself, and you help: tap to pick Steve's target, build combos, grab loot, or take the controller and play it yourself. Meanwhile the phone buzzes, the doorbell rings, a buyer honks at the gate, and the dog wants out. Then in. Then dinner.

You start with just the couch and the TV. The rest of Steve's day arrives one match at a time.

- Couch Royale: drop from the bus, loot, ride the ziplines and the roller coaster, build cardboard walls, and be the last one standing.
- Play it your way: watch and tap, switch between the 2D map and 3D, or take full control.
- A two-floor house, a garage and a car lot, all on one screen.
- Texts, calls, customers, bills, pizza, burglars, and Simba the dog.
- Short hands-on jobs: tighten bolts, sign for packages, scrub the TV, forge a knife.
- A story that carries over between games, skills, shop upgrades and outfits.
- Six graphics styles. All free, whatever the price tag says.
- No ads, no accounts, no purchases. Works offline after the first visit.

## Content notes for the rating questionnaire

- Cartoon violence: players shoot and use explosives in the TV game. No blood or gore; eliminated players vanish in a puff.
- Slapstick: burglars and a pizza driver trip, slip and get startled by firecrackers.
- Mild crude humour: bathroom breaks, dog drool, a dog accident.
- Relationship story: dating, moving in, marriage. Nothing sexual.
- Pretend money and a joke store. No real purchases, no gambling with real money, no random paid items.
- Characters in the TV game "chat", but the lines are written into the game. There is no contact with other people.

Data safety form: no data collected, no data shared. Recheck this if the Android build still loads the font and 3D library from other sites, or if donations are added.

## Building the Android app

**Option A: Capacitor (likely pick).** Files ship inside the app, so it works offline from the first start.
1. Save local copies of `three.module.js` 0.160.0 and the Press Start 2P font, and point `x3d.js` and `index.html` at them. Include both licences (MIT and OFL).
2. `npm init`, install `@capacitor/core`, `@capacitor/cli` and `@capacitor/android`, then `npx cap init` with `webDir` set to a build folder that holds only the game (not `ref/`, `tools/`, `frozen/` or logs).
3. `npx cap add android`, set landscape and full screen in the Android manifest, add icons from `icons/`.
4. Connect the back button: in a Capacitor app, listen for `backButton` from `@capacitor/app` and call `history.back()`. `app.js` then closes the top panel or opens the menu.
5. Do not register `sw.js` in this build; the files are already local.
6. Build a signed `.aab` in Android Studio.

**Option B: Trusted Web Activity.** A thin app that opens the website full screen. Updates arrive without a new release.
1. Generate the project from `manifest.webmanifest` with Bubblewrap or PWABuilder.
2. Host `/.well-known/assetlinks.json` at the root of the domain with the app's signing fingerprint. The root of a `github.io` address belongs to the account's own `<account>.github.io` repository, not to this one, so it needs that repository or a custom domain.

## Files ready now

- `manifest.webmanifest`, `sw.js`, `app.js`: install, offline, pause, back button, saves.
- `icons/`: 192, 512, maskable 512, 180, and the 1024 x 500 feature graphic. Rebuild with `python icons/make_icons.py`.
- `privacy.html`: privacy page. The contact address is still blank.

## Still needs the owner

- [ ] Contact address in `privacy.html` and in the Play Console.
- [ ] Google Play developer account and identity check.
- [ ] Choose A or B, and an app id. The id cannot be changed after release.
- [ ] Create the signing key and keep a backup outside this repository.
- [ ] Decide on donations. Check the current Play payments policy first; tips inside the app generally have to use Play Billing.
- [ ] Screenshots: at least two, landscape, from the Android build.
- [ ] Rating questionnaire, data safety form and target age group.
- [ ] Test on real phones, including a low-end one: speed, text size, touch controls, back button.
- [ ] Closed test. Newer personal accounts must run one before they can publish; check the current number of testers and days.
