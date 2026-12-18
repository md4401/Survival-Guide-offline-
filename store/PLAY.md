# Google Play: what is ready and what only you can do

## Already prepared in this repository
| Item | Where |
|---|---|
| Signed **App Bundle (.aab)** workflow (Play build: no self-update, no SMS) | `.github/workflows/play.yml` (Actions > "Google Play bundle" > Run workflow) |
| Play-only code switch (`STORE=play`) | `src/lib/store.ts`, `npm run build:play` |
| Upload-key generator | `scripts/make-upload-key.sh` |
| App icon 512 × 512, feature graphic 1024 × 500, 8 phone screenshots (1080 × 2160) in English and Portuguese | `store/play/` (regenerate with `npm run build && npm run play:assets`) |
| Public privacy policy and terms pages | `.github/workflows/pages.yml` builds `site/` from `docs/PRIVACY.md` and `docs/TERMS.md` |
| Listing texts, data-safety answers, content-rating answers, declarations | this file and `store/LISTING.md` |
| Target SDK 36, minimum Android 8, 64-bit libraries, `allowBackup=false` | `android/variables.gradle`, `android/app/build.gradle` |

## What the Play build leaves out on purpose
- **SMS SOS** (`SEND_SMS` is a restricted permission that needs a special approval). It stays in the APK from GitHub.
- **Live updates from GitHub** (Play only allows updates through Play). The Settings screen says that updates come from Google Play.
- No `REQUEST_INSTALL_PACKAGES`, no background location permission, no ads SDK, no analytics.

## Steps only you can do (about 1 hour, plus Google's review)
1. **Developer account** at play.google.com/console (one-time fee, identity check). If it is a *personal* account created recently, Google requires a **closed test with at least 12 testers for 14 days** before you can ask for production.
2. **Create the app**: name "Survival Guide Offline" (or the Portuguese title), default language, App, Free, accept the declarations. Package name must be `app.survival.offline`.
3. **Upload key**: run `bash scripts/make-upload-key.sh` on your computer, keep the `.jks` file and password safe, and add the four secrets it prints in GitHub: Settings > Secrets and variables > Actions (`ANDROID_KEYSTORE_B64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`). Choose **Play App Signing** when Play asks.
4. **Build**: Actions > "Google Play bundle" > Run workflow. Download the artifact `survival-guide-play-aab`. Upload it in Play Console > Testing > Internal testing > Create release (the first upload of a new app must be manual; later ones can be automatic with the optional secret `PLAY_SERVICE_ACCOUNT_JSON`).
5. **Privacy policy URL**: repository Settings > Pages > Source: **GitHub Actions**, then run "Privacy site (GitHub Pages)". The URL will be `https://md4401.github.io/Survival-Guide-offline-/privacy.html`. Before publishing, **fill in the publisher name, address and contact e-mail** in `docs/PRIVACY.md` and `docs/TERMS.md` (they say "to be completed") and have a lawyer read them.
6. **Store listing**: paste the texts from `store/LISTING.md`, upload the files from `store/play/`, choose category **Tools** (or Health & Fitness).
7. **Forms** (answers below): App access, Ads, Content rating, Target audience, Data safety, Health apps, Foreground service permissions, Government/Finance/News (all "no").
8. **Review the content first.** The guides are still **not professionally reviewed**. Google may reject health or emergency apps that look unreliable, and a wrong first-aid step can hurt someone. At minimum have a qualified first-aid instructor read the vital guides (CPR, bleeding, choking, burns, poisoning) and the emergency numbers before you go public.

## Answers for the Play Console forms
**App access:** all functions are available without login or special access.
**Ads:** the app contains no ads.
**Target audience:** 13+ (choose "13-15, 16-17, 18+"; do **not** choose under 13, so the Families policy does not apply). The games contain no purchases, no ads and no chat with strangers.
**Content rating (IARC questionnaire):** category "Utility, Productivity, Communication or other". Violence: none. Sexual content: none. Language: none. Controlled substances: none (the guides mention medicines only to tell people to ask professionals). Gambling: none (card and dice games have no money). User interaction: **yes**, optional nearby messages and location channels that users can send to other people (public, not moderated by us); location is shared only if the user switches it on. Shares location: yes (opt-in). Expected rating: Everyone/PEGI 3 for content, with the interaction notes.
**Health apps declaration:** the app provides first-aid and emergency **information** only; it is not a medical device, does not diagnose, and does not measure vital signs for clinical use. State that it is for information and that users must call local emergency services.
**Data safety:**
- Collected by the developer: **nothing** (no analytics, no ads, no account, no crash reporting).
- Shared: nothing is shared with the developer. If the user turns on location channels, a coarse area code is posted as a public message to third-party relays; if the user chooses online games, the IP address is visible to Google's public STUN server and to the friend. These are user-initiated, optional features: declare "Location (approximate)" and "Other user-generated content" as *optionally shared, user-initiated*, not collected by us.
- Encryption in transit: yes for circles and private channels (end-to-end); device-to-device.
- Users can request deletion: all data is on the device and is deleted by clearing app data or uninstalling.
**Foreground service permission** (type `location`, `connectedDevice`, `dataSync`): used only while the user has switched on (1) family-circle position sharing, (2) Bluetooth nearby messages, or (3) a downloaded AI model install; one ongoing notification is shown. Record a short screen video of each (turn the feature on, show the notification, turn it off) when Play asks for it.
**Permissions (justification text):** Location: coordinates, sun times, return trail, SOS position, optional family circles. Camera: flashlight and QR scanner. Microphone: audio recorder and sound meter, only when pressed. Bluetooth: optional nearby messages with other phones running the app. Notifications: reminders for expiring supplies and calendar events. Internet: only for features the user turns on. Vibration/wake lock: metronome, light, timers.
**Medical disclaimer** (also in the app, under each guide and in the listing): general information, not a substitute for professional care or emergency services.

## Known risks to check before submitting
- The optional AI model download uses Hugging Face and a public CDN for part of its runtime (WebAssembly files). Google may ask about "downloaded code"; if so, bundle those files in the app (about 21 MB more).
- Emergency numbers, climate data and kit quantities are still marked for verification in `PENDING.md`.
- Translations other than English and Portuguese are machine-assisted: list only English and Portuguese in the store.
- Test the AAB on a real phone (internal testing) for Bluetooth, family circles, background service, Tor and the model download before any public release.
