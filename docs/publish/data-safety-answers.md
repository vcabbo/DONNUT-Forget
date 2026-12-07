# Google Play "Data safety" answers (Policy → App content → Data safety)

### Data collection and security

| Question | Answer |
|---|---|
| Does your app collect or share any of the required user data types? | **Yes** (location, only when store reminders are turned on) |
| Is all of the user data collected by your app encrypted in transit? | **Yes** (HTTPS) |
| Do you provide a way for users to request that their data is deleted? | **No** (there's no account and nothing is stored by us; the data on the phone is removed by deleting lists or the app). Google accepts this when no account exists. |

### Data types: tick only these

**Location → Approximate location** and **Location → Precise location**

For each of the two:

| Question | Answer |
|---|---|
| Collected | **Yes** |
| Shared | **No** (it's sent to OpenStreetMap only because the user turned on store reminders; that is a user-initiated action, which Google doesn't count as "sharing") |
| Processed ephemerally? | **No** |
| Required or optional? | **Optional** (users can choose) |
| Why is it collected? | **App functionality** |

Everything else (personal info, financial, health, messages, photos, audio, files, calendar, contacts,
app activity, web browsing, app info and performance, device or other IDs): **not collected**.

### Result shown on Google Play
- *No data shared with third parties*
- *This app may collect location*
- *Data is encrypted in transit*
