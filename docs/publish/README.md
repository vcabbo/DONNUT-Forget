# 📦 Publishing DONNUT FORGET

Everything needed to put the app on the **Apple App Store** and **Google Play**.

**Start here → [GUIDE.md](GUIDE.md)** (step by step, from zero to published)

| File | What it is |
|---|---|
| [GUIDE.md](GUIDE.md) | The full how-to: accounts, costs, builds, Apple, Google, updates, rejections |
| [CHECKLIST.md](CHECKLIST.md) | What's already done ✅ and what you still do ☐ |
| [TEST-REPORT.md](TEST-REPORT.md) | The hard test before submitting, and what it fixed |
| [store-listing.md](store-listing.md) | Name, subtitle, descriptions, keywords, release notes (copy-paste) |
| [privacy-policy.md](privacy-policy.md) / [.html](privacy-policy.html) | The privacy policy (put your email in, then host the .html) |
| [app-privacy-answers.md](app-privacy-answers.md) | Apple "App Privacy" form answers |
| [data-safety-answers.md](data-safety-answers.md) | Google "Data safety" form answers |
| [content-rating-answers.md](content-rating-answers.md) | Age rating answers (Apple + Google) |
| [review-notes.md](review-notes.md) | Notes for the review team |
| [background-location-declaration.md](background-location-declaration.md) | Google's background location form + video script |
| `store-assets/` | Screenshots (iOS + Android), Play icon, Play feature graphic |

The code side lives in the project root: [`app.json`](../../app.json) (app config, permissions, privacy manifest),
[`eas.json`](../../eas.json) (build profiles) and [`plugins/`](../../plugins) (removes unused iOS background modes).
