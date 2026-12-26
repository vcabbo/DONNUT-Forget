# 🧪 Test reports

# Speed, 26 December 2026

Measured before and after in the web version, on a test computer **without a graphics chip**, so real phones should do better than these numbers. **Not measured on a real phone.**

| | Before | After |
|---|---|---|
| Lists visible (slow connection, 4× slowed processor) | 5.7 s | 2.5 s |
| Downloaded before that | 4.6 MB | 0.7 MB |
| Finished list → crumpled ball (same slowed processor) | 17.7 s | 8.9 s |
| Pictures per second while the ball flies, 3D room 1 / 4 / 10 | 11 / 3 / 3 | 46 / 43 / 39 |
| Pictures per second while the ball flies, slingshot 1 / 5 / 9 / 10 | 11 / 5 / 9 / 4 | 48 / 35 / 46 / 36 |

What changed: soft shadows, glows and wind are drawn once and reused; pictures are opened once; the scenery is no longer rebuilt at every tap;
the ball is shown exactly where it is between two physics steps; the game loads after your lists. In browsers, drawing is limited to 2 dots per point,
which is part of the gain there. The levels, the ball physics and the difficulty are the same files as before.

Found on the way and fixed: when the phone was busy, holding an item could cross it out instead of opening its menu.

All tests again on this version: screens 73 / 73, data 31 / 31, sizes 72 / 72, touch 17 / 17, game 35 / 35, ease of use 32 / 32, store lookup 10 / 10,
phone-only code with pretend phone services 29 / 29, holding an item at 4 widths. Website: all 40 levels open, a throw scores, own lists stay untouched.

# Full app test, 22 December 2026

Every screen and button, with test data, in the web build of the app on 6 screen sizes (320×568 to 768×1024) with real touches.
Phone-only code (reminders, permissions, store alerts) ran with *pretend* phone services. **Nothing here ran on a real phone.**

## Problems found, worst first (all fixed)

| # | Problem | Fix |
|---|---|---|
| 1 | **Lost data:** if the phone failed to read the saved lists even once, the app started empty and the next change overwrote everything | It tries again; if reading still fails, new changes are kept apart and merged at the next start |
| 2 | **Lost data:** damaged saved data was replaced by an empty app | A copy of the original is kept; everything still readable is used |
| 3 | **Lost data:** holding an item in the browser version could press "erase" on letting go (the menu opened under the finger) | The menu only listens after the finger is up |
| 4 | **Crash:** one damaged list, item or trash entry stopped whole screens from opening | Repaired while loading |
| 5 | **Two games at once:** crossing out the last item and quickly tapping "Crumple & throw it!" opened two games on top of each other | Only one opens |
| 6 | Edits were lost when you pressed the phone's Back button, or crossed out another item, while editing | Edits are saved |
| 7 | Android: the keyboard could cover the new-list sheet and the writing line (found by reading the code) | The page moves up |
| 8 | Reminders kept the old name after renaming an item or list | The reminder is updated |
| 9 | "Notifications are off" stayed, and reminders stayed off, after turning them on in the phone settings until the app was restarted | Checked again each time |
| 10 | If saving failed (phone full), nothing told you | One clear message |
| 11 | The game started while you were still writing or editing something in the list | It waits |
| 12 | The phone's Back button during the retry break gave up your streak | It goes back to "Missed!"; only "Give up" gives up |
| 13 | An interrupted drag left the ball and dots stuck; the next tap could throw | The ball goes back, nothing is thrown |
| 14 | The title broke into pieces on small phones, or with a long streak | It shrinks to fit |
| 15 | Long item names ran over their deadline | Shortened with "…" |
| 16 | Typing was slow in very long lists (200 items: about 175 ms per letter on a slowed-down processor) | About 40–55 ms |
| 17 | Trash showed blank pages with many thrown lists (browser version) | All pages are drawn; fewer are kept in memory |
| 18 | Tapping "pin here" / "find stores" repeatedly did the work repeatedly; error texts were technical | One at a time; clear messages |
| 19 | Back buttons did nothing after reloading a page | They go to a safe screen |
| 20 | No length limit on your name, list names cut an emoji in half, blank name field didn't show "Me", the notification message appeared off screen | Fixed |

## Results after the fixes

| Test | Result |
|---|---|
| Every screen, button, wrong/empty input, reopening | 73 / 73 |
| Old, damaged and unreadable saved data; full storage; double games | 31 / 31 |
| Screen sizes | 72 / 72 |
| Touch: taps, tiny drags, interrupted drags, two fingers, Back while things run | 17 / 17 |
| Holding an item at every position, 4 widths | 4 / 4 |
| Store lookup answers, missing fonts | 10 / 10 |
| Reminders, permissions, store alerts (pretend phone) | 29 / 29 |
| Earlier game and list checks | 35 / 35 |
| Random throws through the game physics | 11,950, no problems |
| iPhone and Android code bundles | build without errors (not installed on a phone) |

## Easier to use (22 December 2026)

A design review of 15 screens at iPhone size led to these changes:

- **Hints:** the first throw in each style says how to throw; the "hold it for more" tip stays until you have held an item once.
- **Nothing typed gets lost:** an item still being written is added when you leave the list. If you tap "Crumple & throw it!" first, it goes on the list and nothing is thrown.
- **Are you sure?** "burn it" and "Give up" ask first.
- **Easier to read and tap:** darker grey hints, white behind "burn it", and the item menu has its own line with bigger buttons.
- **Screen readers:** tabs, checkboxes, paper colours and crossed-out items have names and states.
- **Clearer words:** "find stores for me", "empty trash", no "(owner)" when you are alone, and new lists say when store reminders are off.

Tested in a browser: 32 new checks and all earlier ones pass. Not tested: VoiceOver and the phone's own "are you sure?" box on a real iPhone.
Item lines are still 39 points high (Apple advises 44), to stay on the ruled lines of the page.

## Levels re-tuned (22 December 2026)

Measured with a simulated decent player: a good aim, but a little off in direction (about 6 px) and timing (about 0.1 s).

| Level | 3D room, chance per throw | Slingshot, before → now |
|---|---|---|
| 1 / 2 / 3 | 96 / 79 / 75 % | 72 / 60 / 50 % (not changed) |
| 4 | 70 % | 38 → 49 % |
| 5 | 69 % | 66 → 63 % |
| 6 | 47 → 55 % | 32 → 50 % |
| 7 | 55 % | 29 → 60 % (could not be won about half the time; now always possible) |
| 8 | 56 % | 28 → 57 % |
| 9 | 58 % | 62 → 53 % |
| 10 (boss) | 41 → 48 % | 54 → 45 % |
| 11–15 (repeats) | 31–58 → 40–60 % | 4–69 → 40–59 % (level 13 was 4 %) |

Every changed level up to 15 was won in the browser with a real drag, and 15,938 random throws over levels 1–20 found no problems.

---

# Before store submission (December 2026)

## What was tested

| Test | Result |
|---|---|
| TypeScript typecheck | ✅ clean |
| ESLint (Expo config) | ✅ 0 errors (33 warnings, all from React Compiler-only rules; the compiler is not used) |
| Native project generation (`expo prebuild`, iOS + Android) | ✅ builds the native projects; checked icons, splash, permissions, Info.plist, privacy manifest |
| Physics fuzz: 400 random shots × 15 levels × 2 styles, each run 3× (240 Hz, 60 fps, 30 fps) | ✅ 11,950 shots: no NaN, no endless flight, no tunneling through walls/bins, no false hits, no ball escaping |
| Solvability: 6,400 aimed shots per level per style, at 4 moments | ✅ every level can be won (difficulty was re-tuned later, see above) |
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

## Realistic paper and levels (22 December 2026)

The paper, the ball, the Trash pages and all 20 levels are now rendered 3D pictures instead of drawings.
The level numbers and the ball physics did not change, so the difficulty is the same.

Found and fixed while checking: letters cut off at the end of handwritten words, the level label covering its neighbours on
very small phones, and rubber bands that did not show while pulling.

Tested in a browser: all earlier checks again (app 73, saved data 31, sizes 72, touch 17, holding, stores 10, pretend phone 29,
game 35, ease of use 32), real throws that scored in 11 levels and repeat levels, and thousands of random throws. iPhone and Android code builds without errors.
**Not tested on a real phone:** how smooth the crumple is, and how the pictures look on its screen.
