const DAYS = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
const MONTHS = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
];

const DAYS_SHORT = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];
const DAY_MS = 24 * 60 * 60 * 1000;

/** ชื่อวันย่อของ n วันล่าสุด เรียงเก่า → ใหม่ (ตัวสุดท้าย = วันนี้) ตามเวลาไทย เช่น ['พ', ..., 'อ'] */
export function recentThaiDayShortNames(n: number, date: Date = new Date()): string[] {
  const bangkokToday = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(bangkokToday.getTime() - (n - 1 - i) * DAY_MS);
    return DAYS_SHORT[d.getUTCDay()];
  });
}

/** เช่น "วันจันทร์ 1 ธันวาคม" ตามเวลาไทย (Asia/Bangkok, UTC+7) */
export function formatThaiDay(date: Date = new Date()): string {
  const bangkok = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  return `วัน${DAYS[bangkok.getUTCDay()]} ${bangkok.getUTCDate()} ${MONTHS[bangkok.getUTCMonth()]}`;
}
