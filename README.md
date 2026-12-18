<div align="center">

<img src="docs/img/hero.png" alt="Survival Guide Offline" width="100%">

# 🏕️ Survival Guide Offline

**The survival guide that works with no internet.** First aid, water, shelter, navigation, 133 scenarios, 591 guides, 40+ games and 15 tools. Free, no ads, no account, no tracking.

[![Android APK](https://img.shields.io/badge/⬇_Download-Android_APK-b6e24b?style=for-the-badge&labelColor=0b130e)](https://github.com/md4401/Survival-Guide-offline-/releases/download/latest/survival-guide.apk)
[![Web app](https://img.shields.io/badge/▶_Open-Web_app-1f6b3a?style=for-the-badge&labelColor=0b130e)](https://md4401.github.io/Survival-Guide-offline-/app/)

[![CI](https://github.com/md4401/Survival-Guide-offline-/actions/workflows/ci.yml/badge.svg)](https://github.com/md4401/Survival-Guide-offline-/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/code-MIT-green)](LICENSE)
[![Content: CC BY-SA 4.0](https://img.shields.io/badge/content-CC_BY--SA_4.0-blue)](CONTENT-LICENSE.md)
![Offline](https://img.shields.io/badge/works-100%25_offline-b6e24b)
![No tracking](https://img.shields.io/badge/ads_%26_tracking-none-brightgreen)

🇬🇧 English · [🇧🇷 Português](README.pt-BR.md)

</div>

---

## ⬇️ Get the app

### 📱 On your phone

| | |
|---|---|
| **Android** (best experience) | **[⬇ Download the APK](https://github.com/md4401/Survival-Guide-offline-/releases/download/latest/survival-guide.apk)** → open the file → allow *"install unknown apps"* once → install. Android 8+. Updates arrive by themselves inside the app, and your data is kept. |
| **iPhone / iPad** | Open **[the web app](https://md4401.github.io/Survival-Guide-offline-/app/)** in **Safari** → *Share* → **Add to Home Screen**. |
| **Any other phone** | Open **[the web app](https://md4401.github.io/Survival-Guide-offline-/app/)** in Chrome/Edge → menu → **Install app**. |

### 💻 On your computer

| | |
|---|---|
| **Windows / Mac / Linux / ChromeOS** | Open **[the web app](https://md4401.github.io/Survival-Guide-offline-/app/)** in Chrome or Edge → click the **install icon** in the address bar. Open it once online; afterwards it works offline, in its own window. |
| **Want it on your phone?** | Scan a QR code below with the phone camera. |

<div align="center">
<table><tr>
<td align="center"><img src="docs/img/qr-apk.svg" width="170" alt="QR: Android APK"><br><b>Android APK</b></td>
<td align="center"><img src="docs/img/qr-web.svg" width="170" alt="QR: web app"><br><b>Web app (iPhone, PC)</b></td>
</tr></table>
</div>

> 🔗 Direct links: APK `https://github.com/md4401/Survival-Guide-offline-/releases/download/latest/survival-guide.apk` · Web app `https://md4401.github.io/Survival-Guide-offline-/app/` · Website `https://md4401.github.io/Survival-Guide-offline-/`

> ⚠️ **Important:** the guides are general information and have **not been professionally reviewed yet**. They never replace emergency services: call your local emergency number first. Help us review them (see [Contributing](#-contribute)).

---

## ✨ What is inside

| | |
|---|---|
| 🆘 **Crisis mode** | One tap → ask what is happening → step-by-step instructions in plain language. Flashlight, strobe, SOS light, whistle, emergency numbers, your GPS coordinates. |
| 📚 **591 guides · 133 scenarios** | First aid, water, food, shelter, fire, navigation, weather, disasters, family, mental health, myths. ≤ 12 words per step. |
| 🧰 **15+ tools** | Compass, level, calculator, QR reader/generator, audio recorder, sound meter, metal detector, agenda, notes, converters, Morse, star map, contraction timer, trip checklist, supply log. |
| 🎮 **41 games** | Sudoku, chess, checkers, FreeCell, Spider, Ludo, 2048, Wordle-style, darts, snake and more. Play **vs bot (easy/medium/hard)**, **with a friend on the same phone**, or **on another phone** (nearby with no internet, or online). |
| 🎒 **Prepare** | 72-hour plan, family plan and circles, kits, stock and energy calculators, inventory with expiry reminders, encrypted document vault. |
| 💬 **Offline messaging** | Signed, encrypted messages passed between phones (QR, text, WebRTC link), no server. |
| 🤖 **Optional on-device AI** | Download a small model once; it answers from the guides on your phone. Always labelled, can be wrong. |
| 🌍 **7 languages** | Whole interface in English, Portuguese, Spanish, French, Arabic (RTL), Hindi and Chinese. Guide texts: English and Portuguese in full; the other languages have titles and summaries and fall back to English for the long sections. |
| 🎨 **7 palettes** | Forest (default), Amber, Ocean, Orange, Sand (light), Violet, Night-red. |

<div align="center">
<img src="docs/screens/s-home.png" width="19%"> <img src="docs/screens/s-explore.png" width="19%"> <img src="docs/screens/s-prepare.png" width="19%"> <img src="docs/screens/games/win-confetti.png" width="19%"> <img src="docs/screens/s-tools-light.png" width="19%">
</div>

## 🔒 Private by design
- No backend. **Your data never leaves the device**: no analytics, no ads, no account, no tracking.
- Everything works in **airplane mode**. The internet is only used if *you* choose: model download, forecast, online game link, app updates.
- Free and open source. **Everything is free**; vital content will never be locked.

## 🤝 Contribute
You do **not** need to code. The most valuable help:
1. **Review safety content** if you are a first-aid instructor, paramedic, rescuer or civil-defense professional → [Content correction](https://github.com/md4401/Survival-Guide-offline-/issues/new?template=content-correction.yml).
2. **Translate** Spanish, French, Arabic, Hindi, Chinese → edit `src/i18n/locales/<lang>.json` on GitHub.
3. **Suggest** guides, tools, games → [Feature request](https://github.com/md4401/Survival-Guide-offline-/issues/new?template=feature.yml).
4. **Code**: open in **[Codespaces](https://github.com/md4401/Survival-Guide-offline-/codespaces)** (everything preinstalled) or `git clone` + `npm install` + `npm run dev`. See [CONTRIBUTING.md](CONTRIBUTING.md).

## 🛠️ Build it yourself
```bash
git clone https://github.com/md4401/Survival-Guide-offline-.git && cd Survival-Guide-offline-
npm install
npm run dev        # web app at http://localhost:5173
npm run verify     # validate + build + tests + offline E2E
```
Android APK: built by GitHub Actions on every merge to `main`, or locally with `npx cap sync android && cd android && ./gradlew assembleDebug` (see [docs/ANDROID.md](docs/ANDROID.md)).

**Stack:** TypeScript · Vite · Preact · Dexie (IndexedDB) · MiniSearch · Workbox · Capacitor 8.

## 📖 More docs
[Development guide](docs/DEVELOPMENT.md) · [Android](docs/ANDROID.md) · [Google Play checklist](store/PLAY.md) · [Decisions](DECISIONS.md) · [What is pending](PENDING.md) · [Privacy](docs/PRIVACY.md) · [Terms](docs/TERMS.md)

## 📄 License
Code: [MIT](LICENSE). Guide text and translations: [CC BY-SA 4.0](CONTENT-LICENSE.md). Third-party data keeps its own licenses (About → Credits in the app).
