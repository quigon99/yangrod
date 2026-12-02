import { addDaysISO } from '@/utils/thai-date';

// แจ้งเตือนในเครื่อง "ยังรอดอยู่ไหม?" — ฟังก์ชันล้วน ทดสอบด้วย jest ได้ (ตัวตั้งเวลาจริงอยู่ใน lib/notifications.ts)
//
// วิธีทำ "ถ้ากดรอดแล้ววันนั้นไม่ต้องเตือน": แจ้งเตือนแบบรายวันซ้ำ (daily repeat) ข้ามวันไม่ได้
// จึงตั้งเป็นรายครั้งล่วงหน้า REMINDER_DAYS วัน (เวลาตามหน้าตั้งค่า ตามเวลาไทย) แล้วตั้งใหม่ทุกครั้งที่
// เปิดแอป / กดรอด / เปลี่ยนเวลา — วันนี้กดรอดแล้ว (หรือเลยเวลาแล้ว) = ไม่ตั้งของวันนี้

export const REMINDER_DAYS = 14; // iOS ตั้งล่วงหน้าได้สูงสุด 64 อัน — 14 วันพอสำหรับคนที่ไม่ได้เปิดแอปนาน ๆ

const BANGKOK_OFFSET_HOURS = 7;

export const REMINDER_MESSAGES = [
  'ยังรอดอยู่ไหม? กดยืนยันหน่อย',
  'แก๊งรอเช็กชื่ออยู่ กด "ยังรอด" ให้หน่อย',
  'ยังไม่ตุยใช่ไหม? แวะมากดยืนยันหน่อย',
  'วันนี้ยังไม่ได้กดรอดเลยนะ',
  'อย่าให้ streak หลุด แวะมากดรอดก่อน',
  'เช็กชื่อประจำวัน: ยังไหวอยู่ใช่ไหม?',
  'กดรอดวันนี้ รับ +10 XP ไปเลย',
  'เพื่อน ๆ อยากรู้ว่าคุณยังรอดไหม',
];

/** 'HH:MM' → { hour, minute } (รูปแบบผิด → 08:00) */
export function parseTime(time: string): { hour: number; minute: number } {
  const m = /^(\d{1,2}):(\d{2})$/.exec(time);
  if (!m) return { hour: 8, minute: 0 };
  const hour = Number(m[1]);
  const minute = Number(m[2]);
  if (hour > 23 || minute > 59) return { hour: 8, minute: 0 };
  return { hour, minute };
}

/** { hour, minute } → 'HH:MM' */
export function formatTime(hour: number, minute: number): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

/** เวลาเตือนของวันที่ (เวลาไทย 'YYYY-MM-DD') เป็นเวลาจริง (Date) */
export function reminderInstant(dateISO: string, time: string): Date {
  const [y, mo, d] = dateISO.split('-').map(Number);
  const { hour, minute } = parseTime(time);
  return new Date(Date.UTC(y, mo - 1, d, hour - BANGKOK_OFFSET_HOURS, minute));
}

/** ข้อความของวันนั้น — สุ่มแบบคงที่ตามวันที่ (ตั้งใหม่วันเดิมได้ข้อความเดิม ไม่สลับไปมา) */
export function reminderMessage(dateISO: string): string {
  let h = 0;
  for (const ch of dateISO) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return REMINDER_MESSAGES[h % REMINDER_MESSAGES.length];
}

export type PlannedReminder = { date: string; at: Date; body: string };

/** รายการแจ้งเตือนที่ควรตั้ง ณ ตอนนี้ */
export function planReminders(input: {
  now: Date;
  today: string; // วันนี้ตามเวลาไทย
  time: string; // 'HH:MM'
  enabled: boolean;
  checkedInToday: boolean;
  days?: number;
}): PlannedReminder[] {
  if (!input.enabled) return [];
  const out: PlannedReminder[] = [];
  for (let i = 0; i < (input.days ?? REMINDER_DAYS); i++) {
    const date = addDaysISO(input.today, i);
    if (i === 0 && input.checkedInToday) continue; // วันนี้กดรอดแล้ว → ไม่ต้องเตือน
    const at = reminderInstant(date, input.time);
    if (at.getTime() <= input.now.getTime()) continue; // เลยเวลาแล้ว
    out.push({ date, at, body: reminderMessage(date) });
  }
  return out;
}
