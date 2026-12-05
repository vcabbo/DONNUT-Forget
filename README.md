# 🍩 DONNUT FORGET

A friendly little donut that makes sure you never forget the milk again.

DONNUT FORGET is a phone app for shopping lists and to-do lists. Everything is saved
on your phone, so it opens and works even without internet.

## What it does

- **Multiple lists**: each one gets its own colour ("frosting") and appears as a card on the home screen.
- **Add, check off and delete items at any time.** Clear all checked items in one tap.
- **Optional deadlines** on a whole list or on single items, with a notification when they're due.
- **Grocery-store reminders**: walk into a supermarket and the donut reminds you about
  grocery lists that are **3 or more days old** and still have unchecked items.
  Stores are found automatically (OpenStreetMap) and/or pinned by you.
  This only runs if you turn it on and allow location.
- **People + roles** (Owner / Editor / Viewer) are already built into every list.
  Inviting others to a list is the next step (see the roadmap).

## Screens

| Home | List | Settings | Profile |
|---|---|---|---|
| Donut mascot, the + button and your list cards | Donut with a basket, the list name, items, deadlines and members | Store reminders, pinned stores, notifications | Your name, stats, what each role means |

Bottom bar: ⚙️ Settings · 🏠 Home · 👤 Profile.

## Run it on your phone

1. Install [Node.js](https://nodejs.org) (v20+), then in this folder:
   ```bash
   npm install
   npx expo start
   ```
2. Install **Expo Go** on your phone and scan the QR code.

Lists, items, deadlines and settings all work in Expo Go.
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
src/components/          Donut mascot (SVG), cards, sheets, icons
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
