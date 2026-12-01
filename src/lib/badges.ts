import type { CheckInHistory } from '@/lib/history';
import { weekStartISO } from '@/utils/thai-date';

// Badge จากประวัติจริงในเครื่อง — ฟังก์ชันล้วน ทดสอบด้วย jest ได้
// คำนวณได้ตอนนี้: รอดครบ 30/100 วัน (จาก streak สูงสุด) · รอดวันจันทร์ 10 ครั้ง (นับจากประวัติ)
// ที่เหลือ (ช่วงสอบ / สงกรานต์ / เงินเดือนหมด) ล็อกไว้ก่อน รอกติกาใน M5-2

export type Badge = { id: string; mark: string; name: string; earned: boolean };

const BADGE_DEFS: { id: string; mark: string; name: string }[] = [
  { id: 'monday10', mark: 'x10', name: 'รอดวันจันทร์ 10 ครั้ง' },
  { id: 'days30', mark: '30', name: 'รอดครบ 30 วัน' },
  { id: 'exam', mark: 'สอบ', name: 'รอดช่วงสอบ' },
  { id: 'days100', mark: '100', name: 'รอดครบ 100 วัน' },
  { id: 'songkran', mark: 'น้ำ', name: 'รอดสงกรานต์' },
  { id: 'broke', mark: '฿0', name: 'รอดเงินเดือนหมด' },
];

/** จำนวน "วันจันทร์" ที่กดรอดอย่างน้อย 1 หมวด (วันเดียวกันหลายหมวดนับครั้งเดียว) */
export function countMondays(checkIns: CheckInHistory): number {
  const days = new Set<string>();
  for (const list of Object.values(checkIns)) {
    for (const d of list ?? []) if (weekStartISO(d) === d) days.add(d);
  }
  return days.size;
}

export function computeBadges({ checkIns, bestStreak }: { checkIns: CheckInHistory; bestStreak: number }): Badge[] {
  const earned: Record<string, boolean> = {
    monday10: countMondays(checkIns) >= 10,
    days30: bestStreak >= 30,
    days100: bestStreak >= 100,
    // M5-2: exam / songkran / broke
  };
  return BADGE_DEFS.map((b) => ({ ...b, earned: earned[b.id] ?? false }));
}
