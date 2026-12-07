# 🍩 How to put DONNUT FORGET on the App Store and Google Play

This guide takes you from zero to "my app is in the stores", step by step.
You **don't need a Mac**: the apps are built in the cloud with **EAS** (Expo's build service).

> Everything the stores ask you to fill in is already written for you in this folder.
> When a step says *"copy from …"*, open that file and copy-paste.

---

## 0. What it costs and how long it takes

| | Apple App Store | Google Play |
|---|---|---|
| Developer account | **99 USD / year** | **25 USD once** |
| Identity check | 1–2 days (sometimes more for organisations) | 1–3 days (ID + sometimes a phone/address check) |
| First review | usually 1–3 days | a few hours to 7 days |
| Extra rule for new accounts | – | **closed test: at least 12 testers for 14 days** before you can publish to everyone (personal accounts made after Nov 2023) |
| Builds (EAS) | free plan is enough (a few builds per month, slower queue) | same |

Realistic total: **about 1 week for Apple, about 3 weeks for Google** (because of the 14-day test).

> Prices and rules change. If something on a store website looks different from this guide, the website wins.

---

## 1. Things you need first (do these today)

1. **An email address just for the app** (for example `donnutforget.app@gmail.com`).
   It will be shown in the stores as the support contact, so don't use a private one.
2. **The privacy policy online** (both stores require a link). See section 2.
3. **Accounts:**
   - Expo: <https://expo.dev/signup> (free)
   - Apple Developer Program: <https://developer.apple.com/programs/enroll/> (needs an Apple ID with two-factor authentication)
   - Google Play Console: <https://play.google.com/console/signup>
4. **A computer with Node.js** (<https://nodejs.org>, the LTS version) and the project:
   ```bash
   git clone https://github.com/vcabbo/donnut-forget
   cd donnut-forget
   npm install
   npm install -g eas-cli
   eas login
   ```

---

## 2. Put the privacy policy online (10 minutes)

1. Open [`privacy-policy.md`](privacy-policy.md) and [`privacy-policy.html`](privacy-policy.html).
   Replace **every** `[YOUR CONTACT EMAIL]` with the app email from step 1.
2. Easiest free hosting, **GitHub Pages** (the repository must be public):
   - GitHub → the repo → **Settings → Pages** → *Source: Deploy from a branch* → branch `main`, folder `/docs` → **Save**.
   - After about a minute the policy is at (GitHub shows the exact address on the Pages screen):
     `https://vcabbo.github.io/donnut-forget/publish/privacy-policy.html`
   - Open that link on your phone to check it works.
3. If you prefer to keep the repo private: paste the text into a free **Google Sites** or **Notion** page and make it public. Use that link instead.

Write the link down: you'll paste it in both stores.

---

## 3. Choose the app's ID (once, forever)

The app ID is set in `app.json`:

```json
"ios":     { "bundleIdentifier": "com.donnutforget.app" },
"android": { "package": "com.donnutforget.app" }
```

- It must be **unique in the whole world** and **can never change** after the first upload.
- If Apple or Google says it is taken, change both to something like `com.yourname.donnutforget`, then commit.

---

## 4. Build the apps (EAS, in the cloud)

The build settings are ready in [`eas.json`](../../eas.json):

| Profile | What you get | Use it for |
|---|---|---|
| `preview` | Android **APK** + iOS internal build | try it on your own phones |
| `production` | Android **AAB** + iOS **IPA** | upload to the stores |

### 4a. Try it on your Android phone first (APK)
```bash
eas build -p android --profile preview
```
When it's done, open the link on your Android phone and install the APK
(Android asks you to allow "install unknown apps" once).

### 4b. Store builds
```bash
eas build -p ios --profile production       # asks you to log in to Apple; say YES to let EAS create the certificates
eas build -p android --profile production   # say YES to let EAS create the upload key
```
- Version numbers go up by themselves (`autoIncrement`), you never have to touch `buildNumber` / `versionCode`.
- **Never delete** the keys EAS creates. Without the Android upload key you can't update the app.
  (EAS keeps them safe for you on expo.dev.)

---

## 5. 🍎 Apple App Store, step by step

### 5.1 Create the app in App Store Connect
<https://appstoreconnect.apple.com> → **Apps → + → New App**
- Platform: **iOS**
- Name: `DONNUT FORGET` (if taken: `Donnut Forget: Paper Lists`)
- Primary language: English
- Bundle ID: `com.donnutforget.app` (pick it from the list; if it isn't there, run the iOS build first, EAS registers it)
- SKU: `donnutforget1`
- User access: Full access

### 5.2 Upload the build
```bash
eas submit -p ios --latest
```
After 10–30 minutes the build shows up under **TestFlight**.
Install **TestFlight** on your iPhone, add yourself as an internal tester and **try the app for real** (see the checklist, section 8).

### 5.3 Fill in the app page
Copy everything from [`store-listing.md`](store-listing.md) → section *Apple*:
- **App Information:** subtitle, category (*Productivity*, second: *Games › Casual*), content rights: "does not contain third-party content".
- **Pricing and Availability:** Free, all countries.
- **App Privacy:** privacy policy URL, then answer the questions exactly as in [`app-privacy-answers.md`](app-privacy-answers.md).
- **Age Rating:** answers in [`content-rating-answers.md`](content-rating-answers.md) → result **4+**.
- **Version page (1.0):**
  - Screenshots: drag the 6 files from `store-assets/screenshots/ios/` (1320 × 2868, iPhone 6.9").
    Apple scales them down for smaller iPhones by itself.
  - Promotional text, description, keywords, support URL: from `store-listing.md`.
  - Build: pick the one you uploaded.
  - **App Review Information:** no sign-in needed; paste the notes from [`review-notes.md`](review-notes.md); your contact details.
  - Version release: *Manually release this version* (so you choose the day).

### 5.4 Send it
**Add for Review → Submit**. You get an email when it's approved (or why not, see section 9).
Then press **Release**. 🎉

---

## 6. 🤖 Google Play, step by step

### 6.1 Create the app
<https://play.google.com/console> → **Create app**
- App name: `DONNUT FORGET`
- Default language: English (United States)
- App or game: **App**
- Free
- Accept the declarations.

### 6.2 Upload the first build (internal testing)
```bash
eas submit -p android --latest
```
The first time, Google needs a **service account key** so EAS may upload for you. Follow
<https://github.com/expo/fyi/blob/main/creating-google-service-account.md> (about 10 minutes),
or simply download the `.aab` from expo.dev and drag it into **Testing → Internal testing → Create new release**.

### 6.3 "Set up your app" (Dashboard → App content)
All answers are ready:

| Section | Answer |
|---|---|
| Privacy policy | your link from section 2 |
| App access | **All functionality is available without special access** |
| Ads | **No, my app does not contain ads** |
| Content rating | questionnaire → [`content-rating-answers.md`](content-rating-answers.md) (result: Everyone / PEGI 3) |
| Target audience | **13 and over** (13–15, 16–17, 18+). *Not* children: that avoids the stricter Families rules |
| News app | No |
| Data safety | [`data-safety-answers.md`](data-safety-answers.md) |
| Government app | No |
| Financial features | None |
| Health | None |
| **Location permissions** (background) | [`background-location-declaration.md`](background-location-declaration.md), including the short video you record |

### 6.4 Store listing (Grow → Store presence → Main store listing)
From [`store-listing.md`](store-listing.md) → section *Google*:
- App icon: `store-assets/play-icon-512.png`
- Feature graphic: `store-assets/play-feature-graphic-1024x500.png`
- Phone screenshots: the 6 files in `store-assets/screenshots/android/` (1080 × 1920)
- Short + full description, category **Productivity**, tags, email.

### 6.5 The 14-day closed test (new personal accounts only)
1. **Testing → Closed testing → Create track** → upload the same build (or *promote* the internal one).
2. Add **at least 12 testers** (a Google Group or a list of Gmail addresses: friends, family).
3. Each tester opens the opt-in link and installs the app, and **keeps it installed for 14 days**.
4. After 14 days: **Dashboard → Apply for production**, answer the short questions about the test.

### 6.6 Production
**Production → Create new release** → choose the build → release notes ("First version 🍩") →
**Review release → Start rollout**. Choose all countries under *Countries/regions*.

---

## 7. Updating the app later

1. Change the code, test it.
2. In `app.json` raise `"version"` (for example `1.0.0` → `1.0.1`).
3. ```bash
   eas build -p all --profile production
   eas submit -p ios --latest
   eas submit -p android --latest
   ```
4. In each store: new version → "What's new" text → submit.

---

## 8. Before you press "Submit"

Go through [`CHECKLIST.md`](CHECKLIST.md). It lists what is already done in the code (✅)
and what only you can do (☐). The results of the hard test are in [`TEST-REPORT.md`](TEST-REPORT.md).

---

## 9. If a store says no

Don't worry, this is normal for a first app. Read the message, fix, resubmit.

| Message | What it means here | Fix |
|---|---|---|
| Apple **2.1** App Completeness | something looked unfinished or crashed | test on TestFlight again; send a screen recording in the reply |
| Apple **5.1.1** Data Collection | they want to know why the app asks for location | the notes in `review-notes.md` answer this; reply with them |
| Apple **2.5.4** Background modes | – | already handled: the app declares no background modes |
| Apple **4.2** Minimum functionality | "too simple" | reply explaining the lists, deadlines, store reminders and the 20-level game |
| Google **background location** rejected | they don't think it's needed | check the video shows the disclosure + the reminder; or remove the feature on Android (below) |
| Google **Data safety** mismatch | answers don't match the app | use `data-safety-answers.md` exactly |

**Plan B for location:** if Google keeps refusing background location, open `app.json`, remove
`"ACCESS_BACKGROUND_LOCATION"` from `android.permissions` and set `"isAndroidBackgroundLocationEnabled": false`.
Store reminders then just tell Android users that the feature needs "Always" location, and everything else works.

---

## 10. Adding ads later (not in version 1)

Version 1 has **no ads and no tracking**: a missed throw costs a short "catch your breath" break.
If you want rewarded ads later:
1. Create an AdMob account and two "Rewarded" ad units (iOS + Android).
2. `npx expo install react-native-google-mobile-ads expo-tracking-transparency`, add their config plugins with your AdMob app IDs.
3. Show the ad where the break is now (`src/game/shared/AdBreak.tsx`, see `src/lib/ads.ts`).
4. **Update the store forms**: Apple App Privacy (Identifiers, Usage data, Tracking), Google Data safety
   (Device IDs, App interactions), Google "Ads: Yes", and the privacy policy.
5. iOS shows the "Allow tracking?" prompt (App Tracking Transparency) before the first ad.

---

## 11. Useful links

- Expo build docs: <https://docs.expo.dev/build/introduction/>
- Expo submit docs: <https://docs.expo.dev/submit/introduction/>
- Apple App Review Guidelines: <https://developer.apple.com/app-store/review/guidelines/>
- Google Play policy center: <https://play.google.com/about/developer-content-policy/>
