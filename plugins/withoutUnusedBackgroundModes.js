/**
 * App Store review (guideline 2.5.4) rejects background modes an app doesn't use.
 * expo-task-manager always adds "fetch", but DONNUT FORGET only uses geofencing
 * (which needs the "Always" location permission, not a background mode) and local notifications.
 * This removes the unused modes from Info.plist.
 */
const { withInfoPlist } = require('expo/config-plugins');

const UNUSED = ['fetch', 'remote-notification', 'location', 'audio'];

module.exports = function withoutUnusedBackgroundModes(config) {
  return withInfoPlist(config, (c) => {
    const modes = (c.modResults.UIBackgroundModes || []).filter((m) => !UNUSED.includes(m));
    if (modes.length) c.modResults.UIBackgroundModes = modes;
    else delete c.modResults.UIBackgroundModes;
    return c;
  });
};
