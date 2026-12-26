# 🍩 DONNUT FORGET

A friendly little donut that makes sure you never forget the milk again.

DONNUT FORGET is a phone app for shopping lists and to-do lists that feels like real paper:
every list is a page torn off a yellow legal pad, written by hand, lying on a wooden desk.
Everything is saved on your phone, so it opens and works even without internet.

## 🏀 The best part: crumple it & throw it

1. Cross things off: every line is drawn by hand, wobbly and different every time.
2. Cross off the last item, and the page **crumples into a paper ball** (with crunch sounds and vibration).
3. Throw it into the bin. There are **two throw styles** (pick one in ⚙️ Settings → *Throw style*;
   the default **Mix them up** takes turns):

   - 🏠 **3D room**: throw *into* a realistic little 3D room. **Drag down** for power and **sideways** to aim.
     Only **3 dots** show where the ball starts to go. If the bin is hidden behind something, a red
     **"bin ↓"** marker shows where it is.
   - 🎯 **Slingshot**: side view. **Pull back** and let go, like a slingshot. Again only **3 dots** to aim.
     Bounce off walls and springboards, get kicked by bumpers, pushed by fans, and go through portals.

   - In without touching anything → **SWISH!** 🏀. Off a shelf, wall, spring, bumper or portal → **Trick shot!** ✨
   - Every hit adds 1 to your **🔥 streak** and moves you to the next level (10 per style):

     | # | 🏠 3D room | 🎯 Slingshot |
     |---|---|---|
     | 1 | Warm-up: big bin, straight ahead | First fling: bin on the floor |
     | 2 | Over there: far and to the side | Up on the shelf: bin up high |
     | 3 | The box: lob over a box | The wall: lob over a wall |
     | 4 | Fan on: wind pushes sideways | Springboard: bin too high, bounce off the spring |
     | 5 | Rolling bin: bin on a skateboard | Headwind: a fan pushes the ball back |
     | 6 | Bookshelf: roll it off a slanted shelf | Bumpers: they kick the ball away |
     | 7 | Bouncy cushion: bounce over a wall of boxes | Elevator: the bin goes up and down |
     | 8 | Bank shot: off the back wall | Spinner: a bar spins over the bin |
     | 9 | Swinging sign + gusty fan | Portals: the bin is boxed in, use the blue portal |
     | 10 | The boss: everything at once | The boss: moving bin, spinner, bumper, gusts |

     After level 10 the levels come back faster, windier and with smaller bins.
     Each level was tuned with a solver that tried thousands of throws, so every one can be beaten.

     | 🏠 3D room | 🎯 Slingshot |
     |---|---|
     | ![3D room levels](docs/room-levels.png) | ![Slingshot levels](docs/sling-levels.png) |

     One photo per level is in [`docs/levels/`](docs/levels).
   - **Missed?** Take a short break to throw again: 1st retry = 5 s, 2nd = 5 s, last = 15 s.
     Miss the last one (or give up) and your streak is gone.
     *(No ads in version 1. Rewarded ads could replace the breaks later, see `src/lib/ads.ts`.)*
   - **Fair play:** every ball you throw and every retry you pay for is saved on the list at once,
     and a hit or a lost streak is saved the moment it happens. Closing the game, going back or
     reopening it never gives a free retry, and a throw keeps its arena even if you change the style.
     Only finished lists (everything crossed out) can be thrown, and only by people who can edit them.
   - The physics runs in fixed steps (1/120 s), so the same throw lands the same on every phone.
4. Thrown lists go to the **Trash** page, still crumpled, like a paper ball you opened again.
   From there you can **use a list again** or burn it for good.

## What it does

- **Multiple lists**, each on its own colour of paper, taped onto the desk on the home screen.
- **Add, check off and delete items at any time.** Clear all checked items in one tap.
- **Optional deadlines** on a whole list or on single items, with a notification when they're due.
- **Grocery-store reminders**: walk into a supermarket and the donut reminds you about
  grocery lists that are **3 or more days old** and still have unchecked items.
  Stores are found automatically (OpenStreetMap) and/or pinned by you.
  This only runs if you turn it on and allow location.
- **People + roles** (Owner / Editor / Viewer) are already built into every list.
  Inviting others to a list is the next step (see the roadmap).

## Screens

| Home | List | Game | Trash | Settings | Profile |
|---|---|---|---|---|---|
| The desk with your list pages, streak and + | Legal-pad page, tap to cross out, hold to edit/set a deadline/erase | Crumple & throw | Old lists, crumpled | Store reminders, sounds | Name, streak, best, swishes |

Bottom bar: ⚙️ Settings · 🏠 Home · 🗑 Trash · 👤 Profile.

## Run it on your phone

1. Install [Node.js](https://nodejs.org) (v20+), then in this folder:
   ```bash
   npm install
   npx expo start
   ```
2. Install **Expo Go** on your phone and scan the QR code.

Lists, items, deadlines, the game and settings all work in Expo Go.
You can also press **`w`** to open it in your browser (no vibration or notifications there).
**Store reminders need background location, which Expo Go does not support.**
To try them, make a development build:

```bash
npx expo run:android      # or: npx expo run:ios  (needs a Mac with Xcode)
```

## Project layout

```
src/app/                    screens (Expo Router)
  (tabs)/index.tsx          home: mascot, + button, list cards
  (tabs)/settings.tsx       store reminders, throw style, sounds
  (tabs)/profile.tsx        name, stats, roles
  (tabs)/trash.tsx          trash page; trash/[id].tsx one crumpled list
  list/[id].tsx             one list
  toss/[id].tsx             the throw: page → crumple → arena → result / retry break

src/game/                   the throw game
  index.ts                  the two styles + which one to play
  styles.ts                 the throw styles to choose from in Settings
  shared/                   used by both styles
    arena.ts                how a style plugs into the toss screen (+ hit sounds)
    art.tsx                 page texture, confetti
    paper.ts, PaperBall     real paper: the crumple (simulated), the ball, the opened sheets
    Sprite.tsx, gameArt.ts  the rendered pictures and where they go
    Still.tsx, assets.ts    drawn once and reused, so the game stays smooth
    motion.ts               things that move back and forth
    AdBreak.tsx             retry break (catch your breath)
  room/                     🏠 3D room
    levels.ts               the 10 rooms  ← edit levels here
    physics.ts              3D ball physics + camera (pure, testable)
    scene.tsx               places the rendered room, boxes, fans, bin, "bin ↓" marker
    RoomArena.tsx           aiming + flight
  sling/                    🎯 slingshot
    levels.ts               the 10 levels  ← edit levels here
    physics.ts              2D physics: walls, springs, bumpers, fans, portals
    scene.tsx               places the rendered wall and everything that moves
    SlingArena.tsx          aiming + flight

src/screens/                the game and trash screens (loaded only when needed, see lib/lazyScreen.tsx)

assets/game/                rendered pictures of the levels and the paper
scripts/render3d/           makes those pictures (Blender)
scripts/website/            🌍 builds and publishes the website (the app + a page with all levels)

src/components/             Donut mascot, paper pieces, hand-drawn strike lines
src/lib/                    app state (store.tsx), storage, sounds, notifications, store reminders
docs/                       level photos
docs/publish/               🚀 how to publish on the App Store & Google Play (guide, store texts, privacy, screenshots)
plugins/                    small Expo config plugin (removes unused iOS background modes)
eas.json                    cloud build profiles (preview APK, store builds)
```

### Adding a level

Open `src/game/room/levels.ts` or `src/game/sling/levels.ts` and add an entry to the list.
Levels are plain data (positions, sizes, what moves). The level number comes from the streak.
The pictures are rendered from the same numbers: after changing a position, render that level again
(see [`scripts/render3d`](scripts/render3d/README.md)).
Before adding one, make sure it can be won from several moments and isn't easier or harder than its neighbours.

## 🚀 Publish on the App Store & Google Play

Everything is ready in [`docs/publish/`](docs/publish): start with the [step-by-step guide](docs/publish/GUIDE.md).

Checks before every release:

```bash
npm run typecheck
npm run lint
```

## Roadmap

- [ ] Invite people to a list (link/code). The list is downloaded to their phone,
      and changes sync whenever someone edits. The data model already has members,
      roles and a version counter per list.
- [ ] App icon & splash screen with the donut
- [ ] Recurring lists (e.g. weekly groceries)
