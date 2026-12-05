# 🍩 DONNUT FORGET

A friendly little donut that makes sure you never forget the milk again.

DONNUT FORGET is a phone app for shopping lists and to-do lists that feels like real paper:
every list is a page torn off a yellow legal pad, written by hand, lying on a wooden desk.
Everything is saved on your phone, so it opens and works even without internet.

## 🏀 The best part: crumple it & throw it

1. Cross things off: every line is drawn by hand, wobbly and different every time.
2. Cross off the last item, and the page **crumples into a paper ball** (with crunch sounds and vibration).
3. Throw it into the bin, in a little **3D room** drawn in pencil.
   **Drag down** (anywhere on the screen) for power and **sideways** to aim, then let go.
   Only **3 dots** show where the ball starts to go; the rest is up to you.
   - In without touching anything → **SWISH!** 🏀. Off a shelf, wall or cushion → **Trick shot!** ✨ Then confetti.
   - Every hit adds 1 to your **🔥 streak** and takes you to the next of **10 levels**:

     | # | Room | What's new |
     |---|---|---|
     | 1 | Warm-up | big bin, straight ahead |
     | 2 | Over there | far away and to the side |
     | 3 | The box | a box in the way: lob over it |
     | 4 | Fan on | a fan blows the ball sideways |
     | 5 | Rolling bin | the bin rides a skateboard left and right |
     | 6 | Bookshelf | bin hidden behind books: roll it off the slanted shelf |
     | 7 | Bouncy cushion | a springy cushion bounces the ball over a wall of boxes |
     | 8 | Bank shot | bin behind a cupboard: bounce it off the back wall |
     | 9 | Swinging sign | a sign swings in front of the bin + gusty fan |
     | 10 | The boss | small bin sliding on a cabinet, a moving shelf and wind |

     After level 10 the rooms come back faster, windier and with smaller bins.
     Each level was tuned with a solver that tried thousands of throws, so every one can be beaten.

     ![The 10 levels](docs/levels.png)
   - **Missed?** Watch videos to throw again: 1st retry = 1 video, 2nd = 1 video, last = 3 videos.
     Miss the last one (or give up) and your streak is gone.
     *(Videos are placeholders for now; Google rewarded ads come later, see `src/lib/ads.ts`.)*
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
| The desk with your list pages, streak and + | Legal-pad page, tap to cross out, hold for deadline/erase | Crumple & throw | Old lists, crumpled | Store reminders, sounds | Name, streak, best, swishes |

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
src/app/                 screens (Expo Router)
  (tabs)/index.tsx       home: mascot, + button, list cards
  (tabs)/settings.tsx    store reminders & pinned stores
  (tabs)/profile.tsx     name, stats, roles
  list/[id].tsx          one list
  toss/[id].tsx          the crumple & throw game
  (tabs)/trash.tsx       trash page; trash/[id].tsx one crumpled list
src/game/physics.ts      3D ball physics + camera projection (pure, testable)
src/game/levels.ts       the 10 rooms (+ harder remixes after level 10)
src/game/scene.tsx       draws the room, boxes, shelves, fans and bin in 3D
src/game/crumple.ts      paper mesh: crumple animation, creases, opened-ball look
src/game/art.tsx         page texture, confetti (Skia)
src/components/          Donut mascot, paper pieces, hand-drawn strike lines
src/lib/handdrawn.ts     generators for wobbly pen lines / boxes / circles
src/lib/sfx.ts           sounds + vibration (sounds made by scripts/make-sounds.py)
src/lib/store.tsx        app state + all actions (saved to the phone)
src/lib/storeReminders.ts  geofencing + "near a grocery store" logic
src/lib/notifications.ts   deadline notifications
```

## Roadmap

- [ ] Invite people to a list (link/code). The list is downloaded to their phone,
      and changes sync whenever someone edits. The data model already has members,
      roles and a version counter per list.
- [ ] App icon & splash screen with the donut
- [ ] Recurring lists (e.g. weekly groceries)
