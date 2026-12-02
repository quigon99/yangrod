// กติกาเกม (จาก CLAUDE.md): แรงก์, XP ต่อเลเวล, วิธีได้ XP
// การกดรอดทั้งหมด (streak, xp_week, วันละครั้ง) อยู่ใน lib/checkin.ts · unit test ใน lib/__tests__/

// ─── แรงก์ ─────────────────────────────────────────────

export type Division = 'III' | 'II' | 'I';

type TierDef = {
  name: string;
  min: number; // เลเวลแรกของขั้นนี้
  max: number | null; // เลเวลสุดท้าย (null = ไม่มีเพดาน)
  /** เลเวลที่เริ่มแต่ละขั้นย่อย — III ต่ำสุด, I สูงสุด (แบ่งเป็น 3 ส่วนเท่า ๆ กัน แก้ได้ที่นี่) */
  divisionStarts: Record<Division, number>;
};

export const RANK_TIERS: TierDef[] = [
  { name: 'มือใหม่หัดรอด', min: 1, max: 9, divisionStarts: { III: 1, II: 4, I: 7 } },
  { name: 'ผู้รอดชีวิต', min: 10, max: 19, divisionStarts: { III: 10, II: 14, I: 17 } },
  { name: 'นักเอาตัวรอด', min: 20, max: 34, divisionStarts: { III: 20, II: 25, I: 30 } },
  { name: 'เซียนรอด', min: 35, max: 49, divisionStarts: { III: 35, II: 40, I: 45 } },
  { name: 'ตำนานผู้ไม่ตุย', min: 50, max: null, divisionStarts: { III: 50, II: 60, I: 70 } },
];

export type Rank = {
  tierIndex: number; // 0–4 ตามลำดับใน RANK_TIERS
  tierName: string; // เช่น "นักเอาตัวรอด"
  division: Division; // เช่น "II"
  label: string; // เช่น "นักเอาตัวรอด II"
  rangeLabel: string; // เช่น "Lv.20–34"
};

/** ช่วงเลเวลของขั้น เช่น "Lv.20–34" หรือ "Lv.50+" */
export function tierRangeLabel(tier: TierDef): string {
  return tier.max === null ? `Lv.${tier.min}+` : `Lv.${tier.min}–${tier.max}`;
}

/** แรงก์จากเลเวล ตามตารางใน CLAUDE.md (เลเวลต่ำกว่า 1 นับเป็น 1) */
export function getRank(level: number): Rank {
  const lv = Math.max(1, Math.floor(level));
  let tierIndex = 0;
  RANK_TIERS.forEach((t, i) => {
    if (lv >= t.min) tierIndex = i;
  });
  const tier = RANK_TIERS[tierIndex];
  const division: Division =
    lv >= tier.divisionStarts.I ? 'I' : lv >= tier.divisionStarts.II ? 'II' : 'III';
  return {
    tierIndex,
    tierName: tier.name,
    division,
    label: `${tier.name} ${division}`,
    rangeLabel: tierRangeLabel(tier),
  };
}

// ─── XP / เลเวล ────────────────────────────────────────

/** XP ที่ต้องใช้จากเลเวลนี้ไปเลเวลถัดไป = 100 + (level × 35) */
export function xpToNextLevel(level: number): number {
  return 100 + level * 35;
}

/**
 * บวก XP แล้วคำนวณเลเวลใหม่ — ขึ้นได้หลายเลเวลในครั้งเดียว (XP ที่เหลือยกไปเลเวลถัดไป)
 * @param xp XP ที่สะสมในเลเวลปัจจุบัน
 */
export function applyXp(level: number, xp: number, gain: number): { level: number; xp: number; levelsGained: number } {
  let lv = level;
  let rest = xp + Math.max(0, gain);
  while (rest >= xpToNextLevel(lv)) {
    rest -= xpToNextLevel(lv);
    lv += 1;
  }
  return { level: lv, xp: rest, levelsGained: lv - level };
}

/**
 * บวกหรือลบ XP (ลบได้เมื่อเปลี่ยนใจภายในวัน เช่น ทำแล้ว → ตุย)
 * - บวก: ขึ้นได้หลายเลเวล
 * - ลบ: **เลเวลห้ามลดเด็ดขาด** — XP ต่ำสุดได้แค่จุดเริ่มต้นของเลเวลปัจจุบัน (0) · applied = ที่หักได้จริง
 *   (เลเวลไม่มีวันลด → หน้า LevelUp / ป้าย UP / แจ้งเพื่อนเลเวลอัป เกิดได้ครั้งเดียวต่อเลเวล)
 */
export function applyXpDelta(
  level: number,
  xp: number,
  delta: number,
): { level: number; xp: number; levelsGained: number; applied: number } {
  if (delta >= 0) return { ...applyXp(level, xp, delta), applied: delta };
  const next = Math.max(0, xp + delta);
  return { level, xp: next, levelsGained: 0, applied: next - xp };
}

/**
 * โบนัส streak ของการกดรอดครั้งแรกของวัน: +2 ต่อวันที่รอดติดต่อกัน "ก่อนหน้า" วันนี้ สูงสุด +20
 * วันแรก (streak 1) = 0, วันที่ 2 = +2, ..., วันที่ 11 ขึ้นไป = +20
 */
export function streakBonus(streakDays: number): number {
  return Math.min(XP_RULES.streakBonusMax, Math.max(0, streakDays - 1) * XP_RULES.streakBonusPerDay);
}

/** วิธีได้ XP — ใช้ทั้งในกติกาและป้ายหน้าแรงก์ */
export const XP_RULES = {
  checkIn: 10, // กด "ยังรอด" (+ โบนัส streak)
  extraCategory: 5, // หมวดอื่นที่ "ทำแล้ว" ต่อหมวด (ตุย = 0)
  extraCategoryDailyMax: 10, // XP จากหมวดอื่นรวมไม่เกินนี้ต่อวัน (Pro กดได้หลายหมวดแต่ XP ไม่ได้เปรียบ — ห้ามขาย XP)
  streakBonusPerDay: 2, // โบนัส streak ต่อวัน
  streakBonusMax: 20, // โบนัส streak สูงสุด
  helpFriendBack: 30, // ช่วยเพื่อนกลับมา (ทั้งคู่)
  inviteFriend: 50, // ชวนเพื่อนเข้าแอป
} as const;
