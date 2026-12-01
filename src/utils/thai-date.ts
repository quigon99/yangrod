const DAYS = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
const MONTHS = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
];

/** เช่น "วันจันทร์ 1 ธันวาคม" ตามเวลาไทย (Asia/Bangkok, UTC+7) */
export function formatThaiDay(date: Date = new Date()): string {
  const bangkok = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  return `วัน${DAYS[bangkok.getUTCDay()]} ${bangkok.getUTCDate()} ${MONTHS[bangkok.getUTCMonth()]}`;
}
