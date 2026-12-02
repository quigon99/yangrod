// วันที่ทั้งหมดในแอปนับตามเวลาไทย (Asia/Bangkok, UTC+7 ไม่มี daylight saving)

const DAYS = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
const MONTHS = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
];

const DAYS_SHORT = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];
const DAY_MS = 24 * 60 * 60 * 1000;
const BANGKOK_OFFSET_MS = 7 * 60 * 60 * 1000;

/** วันในปฏิทินแบบไม่มีเวลา — month เริ่มที่ 1 (มกราคม = 1) */
export type CalendarDay = { year: number; month: number; day: number };

/** วันนี้ตามเวลาไทย */
export function bangkokToday(date: Date = new Date()): CalendarDay {
  const b = new Date(date.getTime() + BANGKOK_OFFSET_MS);
  return { year: b.getUTCFullYear(), month: b.getUTCMonth() + 1, day: b.getUTCDate() };
}

/** 'YYYY-MM-DD' — รูปแบบที่ใช้เก็บประวัติการกดรอด */
export function toISODate({ year, month, day }: CalendarDay): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** 'YYYY-MM-DD' → CalendarDay */
export function fromISODate(iso: string): CalendarDay {
  const [year, month, day] = iso.split('-').map(Number);
  return { year, month, day };
}

/** จำนวนวันของเดือน (month เริ่มที่ 1) */
export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** เลื่อนเดือนไป ±n เดือน → { year, month } */
export function addMonths(year: number, month: number, n: number): { year: number; month: number } {
  const index = year * 12 + (month - 1) + n;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

/** นับจำนวนเดือนจาก a ถึง b (b หลัง a = บวก) */
export function monthsBetween(a: { year: number; month: number }, b: { year: number; month: number }): number {
  return b.year * 12 + b.month - (a.year * 12 + a.month);
}

/** 'YYYY-MM-DD' ± n วัน เช่น addDaysISO('2026-12-01', -1) = '2026-11-30' */
/** ชื่อวันภาษาไทยของวันที่ 'YYYY-MM-DD' เช่น 'อังคาร' */
export function thaiDayName(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
}

export function addDaysISO(iso: string, n: number): string {
  const { year, month, day } = fromISODate(iso);
  const d = new Date(Date.UTC(year, month - 1, day + n));
  return toISODate({ year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() });
}

/** วันจันทร์ของสัปดาห์ที่วันนั้นอยู่ ('YYYY-MM-DD') — ใช้รีเซ็ต XP รายสัปดาห์ (จันทร์ 00:00 เวลาไทย) */
export function weekStartISO(iso: string): string {
  const { year, month, day } = fromISODate(iso);
  const dayOfWeek = new Date(Date.UTC(year, month - 1, day)).getUTCDay(); // 0 = อาทิตย์
  const sinceMonday = (dayOfWeek + 6) % 7;
  return addDaysISO(iso, -sinceMonday);
}

/** เหลือกี่ชั่วโมงก่อนเที่ยงคืนวันนี้ (เวลาไทย) ปัดขึ้น 1–24 — ใช้กับ "ถ้าไม่กดภายใน X ชม." */
export function hoursLeftToday(date: Date = new Date()): number {
  const msIntoDay = (date.getTime() + BANGKOK_OFFSET_MS) % DAY_MS;
  return Math.max(1, Math.ceil((DAY_MS - msIntoDay) / (60 * 60 * 1000)));
}

/** เช่น "พฤศจิกายน 2026" (ปี ค.ศ. ตามดีไซน์) */
export function thaiMonthYear(year: number, month: number): string {
  return `${MONTHS[month - 1]} ${year}`;
}

/** ชื่อวันย่อของ n วันล่าสุด เรียงเก่า → ใหม่ (ตัวสุดท้าย = วันนี้) ตามเวลาไทย เช่น ['พ', ..., 'อ'] */
export function recentThaiDayShortNames(n: number, date: Date = new Date()): string[] {
  const bangkokNow = new Date(date.getTime() + BANGKOK_OFFSET_MS);
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(bangkokNow.getTime() - (n - 1 - i) * DAY_MS);
    return DAYS_SHORT[d.getUTCDay()];
  });
}

/** เช่น "วันจันทร์ 1 ธันวาคม" ตามเวลาไทย */
export function formatThaiDay(date: Date = new Date()): string {
  const bangkok = new Date(date.getTime() + BANGKOK_OFFSET_MS);
  return `วัน${DAYS[bangkok.getUTCDay()]} ${bangkok.getUTCDate()} ${MONTHS[bangkok.getUTCMonth()]}`;
}
