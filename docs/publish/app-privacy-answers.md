# Apple "App Privacy" answers (App Store Connect → App Privacy)

These match the app's privacy manifest (`ios.privacyManifests` in `app.json`) and the privacy policy.
If the two ever disagree, Apple can reject the app, so change both together.

**Privacy Policy URL:** your link (GUIDE section 2).

### "Do you or your third-party partners collect data from this app?"
**Yes**, only because of the optional store reminders: when they are turned on, the phone's position is sent to OpenStreetMap
to find nearby supermarkets. Answering "Yes" here is the honest and safe choice.

### Data types: tick only **Location → Precise Location**

For **Precise Location**:

| Question | Answer |
|---|---|
| Used for | **App Functionality** (only) |
| Linked to the user's identity? | **No** |
| Used for tracking? | **No** |

Everything else (Contact info, Health, Financial, User content, Identifiers, Usage data, Diagnostics, …): **not collected**.
Lists, items and names stay on the device and are never sent anywhere, so they don't count as "collected".

### Result shown on the App Store
- *Data Not Linked to You:* Location
- *Data Used to Track You:* none

---

### Other Apple questions you'll meet

| Question | Answer |
|---|---|
| Export compliance: does your app use encryption? | Already answered in the build (`ITSAppUsesNonExemptEncryption = false`): it only uses standard HTTPS. Apple won't ask again. |
| Content rights: third-party content? | **No** |
| Sign-in required? | **No** |
| Advertising identifier (IDFA)? | **No** |
| Made for kids? | **No** |
