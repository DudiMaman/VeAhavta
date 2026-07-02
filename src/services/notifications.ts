/**
 * Notifications service — local push notifications via expo-notifications.
 * Schedules reminders derived from the user's reminder settings + real zmanim.
 *
 * Note: remote push (FCM/APNs) needs a dev build + push credentials; the
 * local-notification pipeline here is production-ready as-is.
 */
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import i18n from '../i18n';
import { getZmanimForDate, getCandleLighting } from './zmanim';
import { getShabbatInfo, getDailyTehillimPortion } from './hebcal';
import { hebrewChapterName } from '../content/tehillim';
import type { CityLocation } from '../stores/userStore';
import type { ReminderConfig, ReminderId } from '../stores/settingsStore';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'ואהבת — תזכורות',
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default',
    });
  }
  const settings = await Notifications.getPermissionsAsync();
  if (settings.granted) return true;
  const req = await Notifications.requestPermissionsAsync();
  return req.granted;
}

interface PlannedNotification {
  id: ReminderId;
  title: string;
  body: string;
  fireAt: Date;
}

/**
 * Build the next ~3 days of reminder notifications from settings + zmanim.
 */
export function planNotifications(
  location: CityLocation,
  reminders: Record<ReminderId, ReminderConfig>,
  masterEnabled: boolean,
  now: Date = new Date()
): PlannedNotification[] {
  if (!masterEnabled) return [];
  const t = i18n.t.bind(i18n);
  const planned: PlannedNotification[] = [];

  for (let dayOffset = 0; dayOffset < 3; dayOffset++) {
    const date = new Date(now);
    date.setDate(now.getDate() + dayOffset);
    const zmanim = getZmanimForDate(location, date);
    const get = (k: string) => zmanim.find((z) => z.key === k)?.date ?? null;

    /**
     * Schedules id at (zman - its configured offset). Config is read here,
     * after the enabled guard, so a persisted store missing a newer reminder
     * id can never crash the planner.
     */
    const push = (id: ReminderId, fireAtRaw: Date | null, title: string, body: string) => {
      const config = reminders[id];
      if (!config?.enabled || !fireAtRaw) return;
      const fireAt = new Date(fireAtRaw.getTime() - (config.offsetMinutes ?? 0) * 60000);
      if (fireAt.getTime() <= now.getTime()) return;
      planned.push({ id, title, body, fireAt });
    };

    push('shacharit', get('sunrise'), t('notifications.shacharitTitle'), t('notifications.shacharitBody'));
    push('mincha', get('sunset'), t('notifications.minchaTitle'), t('notifications.minchaBody'));
    push('arvit', get('tzeit'), t('notifications.arvitTitle'), t('notifications.arvitBody'));

    // Daily Tehillim at 08:00 local
    const tehilimAt = new Date(date);
    tehilimAt.setHours(8, 0, 0, 0);
    const portion = getDailyTehillimPortion(date);
    push(
      'tehilim_daily',
      tehilimAt,
      t('notifications.tehilimTitle'),
      // Gematria chapter labels, matching the in-app convention (פ״ג–פ״ז)
      t('notifications.tehilimBody', {
        from: hebrewChapterName(portion.chapters[0]),
        to: hebrewChapterName(portion.chapters[1]),
      })
    );

    // Daily halacha at 09:30 local
    const halachaAt = new Date(date);
    halachaAt.setHours(9, 30, 0, 0);
    push('daily_halacha', halachaAt, t('notifications.halachaTitle'), t('notifications.halachaBody'));

    // Bedtime Shema at 22:30
    const shemaAt = new Date(date);
    shemaAt.setHours(22, 30, 0, 0);
    push('shema_bedtime', shemaAt, t('notifications.shemaTitle'), t('notifications.shemaBody'));

    // Candle lighting — only on Fridays (erev chag handled by hebcal in a fuller build)
    if (date.getDay() === 5) {
      const candles = getCandleLighting(location, date);
      push('candles', candles, t('notifications.candlesTitle'), t('notifications.candlesBody', { city: location.name }));
    }

    // Havdalah on Saturday night
    if (date.getDay() === 6) {
      const shabbat = getShabbatInfo(location, date);
      push('havdala', shabbat.havdalah, t('notifications.havdalaTitle'), t('notifications.havdalaBody'));
    }
  }

  // Parasha reminder — Thursday 18:00
  const parashaDay = new Date(now);
  for (let i = 0; i < 7; i++) {
    if (parashaDay.getDay() === 4) break;
    parashaDay.setDate(parashaDay.getDate() + 1);
  }
  parashaDay.setHours(18, 0, 0, 0);
  if (parashaDay.getTime() > now.getTime() && reminders.parasha?.enabled) {
    const shabbat = getShabbatInfo(location, now);
    planned.push({
      id: 'parasha',
      title: i18n.t('notifications.parashaTitle'),
      body: i18n.t('notifications.parashaBody', { parasha: shabbat.parshaHe }),
      fireAt: parashaDay,
    });
  }

  return planned.sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime());
}

/**
 * Silent refresh on app launch: the schedule window is only ~3 days, so it
 * must be re-extended whenever the app opens. Never prompts — skips unless
 * notification permission is already granted.
 */
export async function refreshScheduledNotifications(
  location: CityLocation,
  reminders: Record<ReminderId, ReminderConfig>,
  masterEnabled: boolean
): Promise<void> {
  try {
    const settings = await Notifications.getPermissionsAsync();
    if (!settings.granted) return;
    await rescheduleAllNotifications(location, reminders, masterEnabled);
  } catch {
    // Non-fatal: reminders refresh again on the next launch / settings change.
  }
}

/** Cancel everything and reschedule from current settings. Call on settings change / app start. */
export async function rescheduleAllNotifications(
  location: CityLocation,
  reminders: Record<ReminderId, ReminderConfig>,
  masterEnabled: boolean
): Promise<number> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  const planned = planNotifications(location, reminders, masterEnabled);
  for (const n of planned) {
    await Notifications.scheduleNotificationAsync({
      content: { title: n.title, body: n.body, sound: 'default' },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: n.fireAt },
    });
  }
  return planned.length;
}
