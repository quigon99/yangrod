import type { GangCategory } from '@/data/content';
import { applyXp, streakBonus, XP_RULES } from '@/lib/game';
import type { CheckInHistory } from '@/lib/history';
import { addDaysISO, bangkokToday, toISODate, weekStartISO } from '@/utils/thai-date';

// การกดรอด (เช็กอิน) — ฟังก์ชันล้วน ไม่แตะ store/AsyncStorage จึงทดสอบด้วย jest ได้ตรง ๆ
// กติกา (CLAUDE.md "กติกาเกม"):
// - กดได้วันละ 1 ครั้งต่อหมวด นับวันตามเวลาไทย (Asia/Bangkok)
// - หมวดแรกของวัน: +10 XP + โบนัส streak (+2 ต่อวันที่รอดติดกันก่อนหน้า สูงสุด +20)
// - หมวดถัด ๆ ไปในวันเดียวกัน: +5 ต่อหมวด รวมไม่เกิน +10 ต่อวัน (กดกี่หมวดก็ได้ XP เท่ากับ 3 หมวด — ห้ามขาย XP)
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
      baseXp: number; // XP พื้นฐานของครั้งนี้ (หมวดแรก 10, หมวดถัดไป 5 หรือ 0 เมื่อเต็มเพดานแล้ว)
      bonus: number; // โบนัส streak ที่ได้
      levelsGained: number; // ขึ้นกี่เลเวล (0 = ไม่ขึ้น)
      streak: number; // streak หลังกด
      // ก่อน → หลัง สำหรับหน้า /survived (ตัวเลข streak พลิก, แถบ XP เติม, LevelUp)
      fromStreak: number; // streak ที่แสดงก่อนกด (พลาดเกิน 1 วัน = 0)
      bestStreak: number; // สถิติสูงสุดหลังกด
      fromLevel: number;
      fromXp: number;
      level: number;
      xp: number;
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
  return countCheckIns(checkIns, date) > 0;
}

/** วันนี้กดไปแล้วกี่หมวด */
export function countCheckIns(checkIns: CheckInHistory, date: string): number {
  return Object.values(checkIns).filter((days) => days?.includes(date)).length;
}

/** XP พื้นฐานของหมวดที่ (n+1) ของวัน — n = จำนวนหมวดที่กดไปแล้ววันนี้ */
export function baseXpFor(alreadyToday: number): number {
  if (alreadyToday === 0) return XP_RULES.checkIn;
  const usedExtra = (alreadyToday - 1) * XP_RULES.extraCategory;
  return Math.max(0, Math.min(XP_RULES.extraCategory, XP_RULES.extraCategoryDailyMax - usedExtra));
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

export type WeekDayState = 'done' | 'today' | 'missed' | 'before';

/**
 * 7 วันล่าสุด (เก่า → วันนี้) จากประวัติจริง: รอดแล้ว / วันนี้ยังไม่กด / พลาด / ก่อนเริ่มใช้
 * ใช้ทั้งหน้า Streak และหน้า /survived
 */
export function recentWeek(checkIns: CheckInHistory, today: string, joinedAt: string): { date: string; status: WeekDayState }[] {
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDaysISO(today, i - 6);
    const status: WeekDayState = hasAnyCheckIn(checkIns, date)
      ? 'done'
      : date === today
        ? 'today'
        : date < joinedAt
          ? 'before'
          : 'missed';
    return { date, status };
  });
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
  const alreadyToday = countCheckIns(state.checkIns, date);
  const firstOfDay = alreadyToday === 0;
  let streak = state.streak;
  let bonus = 0;
  if (firstOfDay) {
    const continued = state.streak.lastCheckIn === addDaysISO(date, -1);
    const current = continued ? state.streak.current + 1 : 1;
    streak = { current, best: Math.max(state.streak.best, current), lastCheckIn: date };
    bonus = streakBonus(current);
  }

  const baseXp = baseXpFor(alreadyToday);
  const xpGained = baseXp + bonus;
  const leveled = applyXp(state.progress.level, state.progress.xp, xpGained);
  const weekOf = weekStartISO(date);
  const xpWeekBase = state.progress.xpWeekOf === weekOf ? state.progress.xpWeek : 0;

  return {
    state: {
      progress: { level: leveled.level, xp: leveled.xp, xpWeek: xpWeekBase + xpGained, xpWeekOf: weekOf },
      streak,
      checkIns: { ...state.checkIns, [category]: [...(state.checkIns[category] ?? []), date] },
    },
    result: {
      status: 'ok',
      date,
      xpGained,
      baseXp,
      bonus,
      levelsGained: leveled.levelsGained,
      streak: streak.current,
      fromStreak: effectiveStreak(state.streak, date),
      bestStreak: streak.best,
      fromLevel: state.progress.level,
      fromXp: state.progress.xp,
      level: leveled.level,
      xp: leveled.xp,
    },
  };
}
