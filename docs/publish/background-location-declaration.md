# Google Play: background location declaration

Google asks this because the app uses `ACCESS_BACKGROUND_LOCATION` (for the store reminders).
You find it in **Policy → App content → Location permissions** (it appears after the first upload).

## 1. The form

**Which feature in your app uses location in the background?**
```
Store reminders: when the user walks past a grocery store (one they pinned, or a supermarket found near them),
the app shows a reminder about their unfinished grocery lists. This uses geofences, which must work
when the app is closed or not in use, because the user is walking or driving, not looking at the app.
```

**Why does it need background access?** (choose the closest)
- Purpose: **Reminders / location-based notifications** (if the list has it; otherwise "Other" and paste the text above).

**Prominent disclosure:** the app shows this message *before* the system permission prompt
(Settings → turn on "remind me near a grocery store"):

> **Store reminders use your location**
> DONNUT FORGET uses your location in the background, even when the app is closed or not in use, to notice when you are near a grocery store and remind you about unfinished grocery lists.
> Your location stays on your phone. To find grocery stores near you, your position is sent to OpenStreetMap, without your name or any ID. You can turn store reminders off at any time in Settings.
> [No thanks] [Continue]

## 2. The video (Google requires a short video link, 30 seconds is enough)

Record your Android phone's screen (swipe down → *Screen record*) and upload it to YouTube as **Unlisted**:

1. Open the app → **Settings** tab.
2. Tap **remind me near a grocery store**.
3. The **"Store reminders use your location"** message appears: pause 3 seconds on it, tap **Continue**.
4. Allow location **While using the app**, then (Android asks again or opens settings) **Allow all the time**.
5. Show the list of grocery stores found, or pin a store with "pin here".
6. (Optional but convincing) Show a reminder notification: pin a store where you are, create a grocery list,
   then change the phone's date 3 days ahead or wait, walk out and back in. Or just say in the description
   "the notification appears when the user enters the store area".

Paste the YouTube link in the form.

## 3. If Google still says no

Use **Plan B** from the guide (section 9): remove background location on Android only, rebuild, upload.
Everything else in the app keeps working.
