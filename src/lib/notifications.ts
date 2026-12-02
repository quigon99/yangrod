import * as Notifications from 'expo-notifications';
import { AndroidImportance, IosAuthorizationStatus } from 'expo-notifications';
import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';

import { planReminders, type PlannedReminder } from '@/lib/reminders';
import { todayISO } from '@/lib/checkin';
import { useAppStore, useCheckedInToday } from '@/store/app-store';

// แจ้งเตือนในเครื่องด้วย expo-notifications (ไม่มี server) — ดูกติกาใน lib/reminders.ts
// ตั้งใหม่ทุกครั้งที่: เปิดแอป/กลับเข้าแอป, กดรอด, เปิด-ปิดการเตือน, เปลี่ยนเวลา, ออกจากระบบ (ยกเลิกทั้งหมด)

const KIND = 'daily-reminder';
const ANDROID_CHANNEL = 'reminders';

// แอปเปิดอยู่ตอนถึงเวลา → ยังโชว์แบนเนอร์ (เงียบ ไม่มีเสียง)
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

/** มีสิทธิ์แจ้งเตือนไหม · ask = ถามผู้ใช้ถ้ายังไม่เคยถาม */
export async function ensureNotificationPermission(ask: boolean): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted || current.ios?.status === IosAuthorizationStatus.PROVISIONAL) return true;
  if (!ask || !current.canAskAgain) return false;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

/** ยกเลิกแจ้งเตือนรายวันที่ตั้งไว้ทั้งหมด แล้วตั้งตาม plan ใหม่ */
async function applyPlan(plan: PlannedReminder[], askPermission: boolean): Promise<void> {
  if (Platform.OS === 'web') return;
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((r) => r.content.data?.kind === KIND)
      .map((r) => Notifications.cancelScheduledNotificationAsync(r.identifier)),
  );
  if (plan.length === 0) return;
  if (!(await ensureNotificationPermission(askPermission))) return;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL, {
      name: 'เตือนให้กดรอด',
      importance: AndroidImportance.DEFAULT,
    });
  }
  for (const r of plan) {
    await Notifications.scheduleNotificationAsync({
      content: { title: 'ยังรอด', body: r.body, data: { kind: KIND, date: r.date } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at, channelId: ANDROID_CHANNEL },
    });
  }
}

// ตั้งทีละรอบ (กันสองรอบซ้อนกันแล้วตั้งซ้ำ)
let queue: Promise<void> = Promise.resolve();
function syncReminders(plan: PlannedReminder[], askPermission: boolean) {
  queue = queue.then(() => applyPlan(plan, askPermission)).catch(() => {});
  return queue;
}

/**
 * ใช้ครั้งเดียวในเลย์เอาต์แท็บหลัก: ตั้งแจ้งเตือนให้ตรงกับค่าปัจจุบันเสมอ
 * active = false (ยังไม่สมัคร/ออกจากระบบ) → ยกเลิกแจ้งเตือนทั้งหมด
 */
export function useReminderSync(active: boolean) {
  const enabled = useAppStore((s) => s.settings.remindEnabled);
  const time = useAppStore((s) => s.settings.remindTime);
  const checkedInToday = useCheckedInToday('alive');
  const [foreground, setForeground] = useState(0);

  // กลับเข้าแอป (เช่น ข้ามวันมาแล้ว) → ตั้งใหม่
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') setForeground((n) => n + 1);
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    const plan = active ? planReminders({ now: new Date(), today: todayISO(), time, enabled, checkedInToday }) : [];
    void syncReminders(plan, active);
  }, [active, enabled, time, checkedInToday, foreground]);
}
