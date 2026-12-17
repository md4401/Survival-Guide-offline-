# Contributing

Thanks for helping! The most valuable help is **content review by qualified people** (first aid, wilderness, emergency management) and **translations**. Code help is welcome too.

## 3 ways to help without installing anything
1. **Report a wrong or unsafe step** → [Content correction](../../issues/new?template=content-correction.yml).
2. **Suggest a guide, tool or game** → [Feature request](../../issues/new?template=feature.yml).
3. **Fix a typo or translate** directly on GitHub: open a file in `content/<lang>/…` or `src/i18n/locales/<lang>.json` and press the pencil icon.

## Set up (2 minutes)
**In the browser:** click *Code → Codespaces → Create* (everything is preinstalled).
**On your machine** (Node 22):
```bash
git clone https://github.com/md4401/Survival-Guide-offline-.git
cd Survival-Guide-offline-
npm install
npm run dev          # http://localhost:5173
```

## Before you open a pull request
```bash
npm run validate && npm run check:i18n && npm run check:css && npx tsc --noEmit && npx vitest run
```
(`npm run verify` runs everything, including offline E2E.)

## Rules that keep the app trustworthy
- **Offline first, private by default:** no analytics, ads, trackers or required network calls. User data stays on the device.
- **No invented medical facts.** No doses, diagnoses or numbers without a public source. Say "call the emergency number" where appropriate. Never mark a guide as "reviewed" unless a qualified person did it and the source is recorded.
- **Vital content is always free** and never behind a gate.
- **UI text goes through i18n keys** (`src/i18n/locales/en.json` and `pt.json` must stay complete; other languages fall back to English). No hard-coded text in components.
- **Guides:** ≤ 10 steps, ≤ 12 words per step, with a source. `npm run validate` checks this.
- **CSS:** logical properties only (`margin-inline-start`, not `margin-left`) so right-to-left languages work.
- **Accessibility:** touch targets ≥ 48 px, good contrast.

More detail: [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md), [DECISIONS.md](DECISIONS.md) (why things are the way they are) and [PENDING.md](PENDING.md) (what is still missing).

## License
By contributing you agree that code is under [MIT](LICENSE) and guide text is under [CC BY-SA 4.0](CONTENT-LICENSE.md).
