# ✅ Pre-submit checklist

✅ = already done in the code/project · ☐ = you do it

## Done in the project (checked and tested)

- ✅ **Real app icon** (donut on legal-pad paper), Android adaptive icon (foreground, background, monochrome), splash screen, favicon
- ✅ iOS icon has **no transparency** (Apple rejects icons with an alpha channel)
- ✅ App name, version `1.0.0`, build numbers increase automatically (`eas.json` → `autoIncrement`)
- ✅ `eas.json` with `preview` (Android APK to try) and `production` (store builds) profiles
- ✅ **No unfinished features visible:** the "invite (coming soon)" button and the "fake video ad" screen were removed (Apple 2.1)
- ✅ **No ads, no tracking, no analytics** → simplest privacy answers
- ✅ iOS **privacy manifest** (`PrivacyInfo.xcprivacy`) with required-reason APIs and the one data type (location)
- ✅ Export compliance answered in the build (`ITSAppUsesNonExemptEncryption = false`)
- ✅ **No iOS background modes** (geofencing only needs "Always" permission), checked in the generated `Info.plist` (Apple 2.5.4)
- ✅ Permission texts explain *why* (location when in use, always, precise); no microphone or motion text (not used)
- ✅ Android permissions trimmed to what's used: location (+ background for store reminders), notifications, vibrate, internet, boot (to restore reminders)
  Removed: microphone, media-playback & location foreground services, storage, overlay
- ✅ **Prominent disclosure** before the background location prompt (Google Play requirement)
- ✅ Store reminders are **off by default**, location is only asked for after the user turns them on
- ✅ iPhone only for version 1 (no iPad screenshots or iPad review needed)
- ✅ Android "always light" UI (`expo-system-ui`) and splash screen (`expo-splash-screen`) installed
- ✅ Typecheck clean · lint 0 errors · hard test passed (see `TEST-REPORT.md`)
- ✅ Store texts written and length-checked (`store-listing.md`)
- ✅ Screenshots: iPhone 6.9" (1320 × 2868) and Android (1080 × 1920), 6 each
- ✅ Play icon 512 × 512 and feature graphic 1024 × 500
- ✅ Privacy policy (`privacy-policy.md` + ready-to-host `privacy-policy.html`)
- ✅ All store form answers written (privacy, data safety, rating, review notes, background location)

## You do it (in this order)

- ☐ Make an email address for the app
- ☐ Put your email in `privacy-policy.md` and `privacy-policy.html` (`[YOUR CONTACT EMAIL]`), commit
- ☐ Put the privacy policy online and check the link on your phone (GUIDE §2)
- ☐ Create the accounts: Expo, Apple Developer (99 USD/yr), Google Play (25 USD)
- ☐ `eas build -p android --profile preview` → install the APK on an Android phone and play with it for a day
- ☐ Production builds (GUIDE §4b)
- ☐ **Test on a real iPhone with TestFlight** and on a real Android phone. Especially check:
  - ☐ the first start (fonts, splash, desk)
  - ☐ a deadline notification arrives (set one 2 minutes ahead, close the app)
  - ☐ store reminders: the explanation appears, then the permission prompts; "find stores near me now" finds stores
  - ☐ sounds and vibration
  - ☐ throw a few balls in both styles
- ☐ Apple: create the app, fill in the page, submit (GUIDE §5)
- ☐ Google: create the app, App content forms, record the location video, closed test with 12 testers for 14 days, production (GUIDE §6)

## Things I could not test from here (be extra careful)

- Real notifications, location prompts, geofencing, sounds and vibration: they only exist on a real phone.
  The browser tests covered the lists, the game, the physics and the rules.
- The native builds themselves (EAS does that in the cloud). The native project was generated with
  `expo prebuild` and checked: icons, splash, permissions and privacy manifest are all in place.
