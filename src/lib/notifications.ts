import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

let asking: Promise<boolean> | null = null;

/** Ask for permission if needed; returns whether we may notify. Looks again each time: it can be changed in the phone's settings. */
export function ensureNotifications(): Promise<boolean> {
  if (!asking) {
    asking = (async () => {
      if (Platform.OS === 'web') return false;
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'Reminders',
          importance: Notifications.AndroidImportance.HIGH,
        });
      }
      const current = await Notifications.getPermissionsAsync();
      if (current.granted) return true;
      const asked = await Notifications.requestPermissionsAsync();
      return asked.granted;
    })()
      .catch(() => false)
      .finally(() => (asking = null));
  }
  return asking;
}

export async function scheduleAt(date: number, title: string, body: string) {
  if (date <= Date.now()) return undefined;
  if (!(await ensureNotifications())) return undefined;
  return Notifications.scheduleNotificationAsync({
    content: { title, body },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: 'default' },
  });
}

export async function notifyNow(title: string, body: string) {
  return Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: null });
}

export async function cancel(id?: string) {
  if (id) await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
}
