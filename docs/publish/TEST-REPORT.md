# 🧪 Hard test before store submission (December 2026)

## What was tested

| Test | Result |
|---|---|
| TypeScript typecheck | ✅ clean |
| ESLint (Expo config) | ✅ 0 errors (33 warnings, all from React Compiler-only rules; the compiler is not used) |
| Native project generation (`expo prebuild`, iOS + Android) | ✅ builds the native projects; checked icons, splash, permissions, Info.plist, privacy manifest |
| Physics fuzz: 400 random shots × 15 levels × 2 styles, each run 3× (240 Hz, 60 fps, 30 fps) | ✅ 11,950 shots: no NaN, no endless flight, no tunneling through walls/bins, no false hits, no ball escaping |
| Solvability: 6,400 aimed shots per level per style, at 4 moments | ✅ every level can be won; difficulty rises from level to level |
| Browser end-to-end (web build, real taps and drags) | ✅ 35 / 35 |
| One real aimed throw per level, both styles (browser) | ✅ every level without moving parts went in. Moving levels depend on when you let go, as designed |
| Store screenshots captured from the real app | ✅ iPhone 6.9" + Android |

### The 35 end-to-end checks
- **Game rules:** only finished lists you can edit can be thrown; leaving after a miss keeps the miss (no free retry);
  a paid retry survives reopening; retry prices 5 s → 5 s → 15 s → no more tries; giving up and hits are saved at once;
  leaving mid-flight counts the ball; the throw style can't be switched mid-try; "Mix" alternates per list.
- **Shopping list:** add (trimmed, length-limited, empty ignored), fast double tap, cross out, rename list on blur,
  add items when everything is crossed out, un-crossing cancels the auto-throw, all crossed out → throw.
- **Trash:** reuse a list (back once, all unchecked, gone from the trash).
- No page errors.

## Problems found in this round, and fixed

| # | Problem | Risk | Fix |
|---|---|---|---|
| 1 | App icon, splash and Android icons were **Expo's placeholder images** | Apple/Google rejection | New donut icon set, splash screen, Play icon and feature graphic |
| 2 | Retry screen said **"Ad placeholder (Google video goes here)"** | Apple 2.1 rejection (unfinished app) | Honest "catch your breath" break with the donut and a countdown, same timing |
| 3 | **"+ invite"** button and profile text: "coming soon / next version" | Apple 2.1 rejection | Removed from the UI (the data model stays for later) |
| 4 | iOS declared background modes **location, remote-notification, fetch, audio** without using them | Apple 2.5.4 rejection | Geofencing needs none of them; all removed (config + small plugin), verified in the generated Info.plist |
| 5 | Permission texts for **microphone and motion** (never used), generic "Allow … location" texts | Apple 5.1.1 questions | Removed / rewritten to explain why |
| 6 | Android asked for **microphone, media-playback and location foreground services, storage, overlay** | Google policy declarations / rejection | Blocked; only what's used remains |
| 7 | No **prominent disclosure** before the background location prompt | Google Play rejection | In-app explanation before the system prompt |
| 8 | No **privacy manifest** and no export-compliance flag | Apple upload warnings / questions | Added in `app.json` |
| 9 | `expo-splash-screen` / `expo-system-ui` not installed | blank splash; dark background on dark-mode Android phones | Installed with SDK-matching versions |
| 10 | "Missed!" card text started in lowercase after "Want another go?" | cosmetic | Fixed |
| 11 | Duplicate import, stale lint comment, a hook dependency | code quality | Fixed; ESLint set up with `npm run lint` |

## Not testable from here

Real notifications, location prompts and geofencing, sounds and vibration, and the native builds themselves need a real phone.
They're on the checklist for your TestFlight / APK test ([CHECKLIST.md](CHECKLIST.md)).
