import type { GangCategory } from '@/data/content';
import { applyXp, streakBonus, XP_RULES } from '@/lib/game';
import type { CheckInHistory } from '@/lib/history';
import { addDaysISO, bangkokToday, toISODate, weekStartISO } from '@/utils/thai-date';

// การกดรอด (เช็กอิน) — ฟังก์ชันล้วน ไม่แตะ store/AsyncStorage จึงทดสอบด้วย jest ได้ตรง ๆ
// กติกา (CLAUDE.md "กติกาเกม"):
// - กดได้วันละ 1 ครั้งต่อหมวด นับวันตามเวลาไทย (Asia/Bangkok)
// - ได้ +10 XP ต่อครั้ง · การกดครั้งแรกของวันได้โบนัส streak (+2 ต่อวันที่รอดติดกันก่อนหน้า สูงสุด +20)
// - streak = จำนวนวันติดต่อกันที่กดอย่างน้อย 1 หมวด · พลาด 1 วัน → เริ่มนับ 1 ใหม่ · สถิติสูงสุดอัปเดตเสมอ
// - XP ถึง xpToNextLevel(level) → ขึ้นเลเวล (ขึ้นหลายเลเวลในครั้งเดียวได้)
// - xp_week รีเซ็ตเป็น 0 ทุกวันจันทร์ 00:00 เวลาไทย

export type StreakState = {
  current: number;
  best: number;
  lastCheckIn: string | null; // YYYY-MM-DD
};

export type ProgressState = {
  level: number;
  xp: number; // XP ในเลเวลปัจจุบัน
  xpWeek: number;
  xpWeekOf: string | null; // วันจันทร์ของสัปดาห์ที่ xpWeek นับอยู่
};

export type CheckInState = {
  progress: ProgressState;
  streak: StreakState;
  checkIns: CheckInHistory;
};

export type CheckInResult =
  | { status: 'already'; date: string }
  | {
      status: 'ok';
      date: string; // วันที่ (เวลาไทย) ที่นับ
      xpGained: number; // รวมโบนัส
      bonus: number; // โบนัส streak ที่ได้
      levelsGained: number; // ขึ้นกี่เลเวล (0 = ไม่ขึ้น)
      streak: number; // streak หลังกด
    };

/** วันนี้ตามเวลาไทยแบบ 'YYYY-MM-DD' */
export function todayISO(now: Date = new Date()): string {
  return toISODate(bangkokToday(now));
}

/** กดรอดหมวดนี้ไปแล้ววันนี้หรือยัง */
export function hasCheckedIn(checkIns: CheckInHistory, category: GangCategory, date: string): boolean {
  return checkIns[category]?.includes(date) ?? false;
}

/** วันนี้กดหมวดไหนไปแล้วบ้างหรือยัง (อย่างน้อย 1 หมวด) */
export function hasAnyCheckIn(checkIns: CheckInHistory, date: string): boolean {
  return Object.values(checkIns).some((days) => days?.includes(date));
}

/**
 * streak ที่ควรแสดงตอนนี้ — ถ้าครั้งล่าสุดเก่ากว่าเมื่อวาน (พลาดไปแล้วอย่างน้อย 1 วัน) = 0
 * (ค่าที่เก็บไว้จะถูกตั้งใหม่ตอนกดรอดครั้งถัดไป)
 */
export function effectiveStreak(streak: StreakState, today: string): number {
  if (!streak.lastCheckIn) return 0;
  if (streak.lastCheckIn === today || streak.lastCheckIn === addDaysISO(today, -1)) return streak.current;
  return 0;
}

/** XP สัปดาห์นี้ที่ควรแสดง — ถ้าข้ามวันจันทร์มาแล้ว = 0 */
export function effectiveXpWeek(progress: ProgressState, today: string): number {
  return progress.xpWeekOf === weekStartISO(today) ? progress.xpWeek : 0;
}

/** กดรอด 1 ครั้ง → state ใหม่ + ผลลัพธ์ (กดซ้ำวันเดียวกันหมวดเดิม = 'already' state เดิม) */
export function applyCheckIn(
  state: CheckInState,
  category: GangCategory,
  now: Date = new Date(),
): { state: CheckInState; result: CheckInResult } {
  const date = todayISO(now);
  if (hasCheckedIn(state.checkIns, category, date)) {
    return { state, result: { status: 'already', date } };
  }

  // streak นับ "วัน" ไม่ใช่หมวด → เปลี่ยนเฉพาะการกดครั้งแรกของวัน
  const firstOfDay = !hasAnyCheckIn(state.checkIns, date);
  let streak = state.streak;
  let bonus = 0;
  if (firstOfDay) {
    const continued = state.streak.lastCheckIn === addDaysISO(date, -1);
    const current = continued ? state.streak.current + 1 : 1;
    streak = { current, best: Math.max(state.streak.best, current), lastCheckIn: date };
    bonus = streakBonus(current);
  }

  const xpGained = XP_RULES.checkIn + bonus;
  const leveled = applyXp(state.progress.level, state.progress.xp, xpGained);
  const weekOf = weekStartISO(date);
  const xpWeekBase = state.progress.xpWeekOf === weekOf ? state.progress.xpWeek : 0;

  return {
    state: {
      progress: { level: leveled.level, xp: leveled.xp, xpWeek: xpWeekBase + xpGained, xpWeekOf: weekOf },
      streak,
      checkIns: { ...state.checkIns, [category]: [...(state.checkIns[category] ?? []), date] },
    },
    result: { status: 'ok', date, xpGained, bonus, levelsGained: leveled.levelsGained, streak: streak.current },
  };
}
