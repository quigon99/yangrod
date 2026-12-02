import type { GangCategory } from '@/data/content';
import { applyXpDelta, streakBonus, XP_RULES } from '@/lib/game';
import type { CheckInHistory } from '@/lib/history';
import { computeStreaks } from '@/lib/streaks';
import { addDaysISO, bangkokToday, toISODate, weekStartISO } from '@/utils/thai-date';

// การตอบรายหมวดรายวัน (เช็กอิน) — ฟังก์ชันล้วน ไม่แตะ store/AsyncStorage จึงทดสอบด้วย jest ได้ตรง ๆ
// กติกา v2 (docs/V2-DECISIONS.md ข้อ 2–3, CLAUDE.md "กติกาเกม"):
// - ตอบได้ครั้งเดียวต่อหมวดต่อวัน (เวลาไทย) = "ทำแล้ว" (done) หรือ "ตุย" (tui) นับให้ทุกแก๊งในหมวดนั้น
//   เปลี่ยนใจได้ภายในวันเดียวกัน (done ↔ tui ↔ ยังไม่ตอบ)
// - XP ของวัน: "ยังรอด" (alive) ทำแล้ว +10 + โบนัส streak · หมวดอื่นทำแล้ว +5/หมวด รวมไม่เกิน +10 · ตุย = 0
//   คำนวณ XP ของทั้งวันใหม่ทุกครั้ง แล้วบวก/ลบเฉพาะส่วนต่าง → เปลี่ยนใจกี่รอบก็ไม่เกินเพดาน ไม่ได้ซ้ำ
// - streak หลัก/รายหมวด + บัตรตุยฟรี: lib/streaks.ts (คำนวณจากประวัติ "ทำแล้ว")
// - XP ถึง xpToNextLevel(level) → ขึ้นเลเวล (ขึ้นหลายเลเวลได้) · เลเวลห้ามลด: หัก XP ได้ถึงจุดเริ่มเลเวลปัจจุบันเท่านั้น
// - xp_week รีเซ็ตเป็น 0 ทุกวันจันทร์ 00:00 เวลาไทย

export type Answer = 'done' | 'tui';
/** null = ยังไม่ตอบ (หรือเปลี่ยนใจกลับเป็นยังไม่ตอบ) */
export type AnswerOrNone = Answer | null;

export type ProgressState = {
  level: number;
  xp: number; // XP ในเลเวลปัจจุบัน
  xpWeek: number;
  xpWeekOf: string | null; // วันจันทร์ของสัปดาห์ที่ xpWeek นับอยู่
};

export type CheckInState = {
  progress: ProgressState;
  checkIns: CheckInHistory; // วันที่ "ทำแล้ว" แยกตามหมวด
  tuiDays: CheckInHistory; // วันที่ตอบ "ตุย" แยกตามหมวด
  joinedAt: string;
};

export type CheckInResult =
  | { status: 'already'; date: string }
  | {
      status: 'ok';
      date: string; // วันที่ (เวลาไทย) ที่นับ
      answer: AnswerOrNone; // คำตอบใหม่ของหมวดนี้
      xpGained: number; // XP ที่เปลี่ยนจริงครั้งนี้ (ติดลบได้ถ้าเปลี่ยนใจจากทำแล้ว แต่ไม่ต่ำกว่าจุดเริ่มเลเวล)
      baseXp: number; // ส่วนที่ไม่ใช่โบนัส (ยังรอด 10, หมวดอื่น 5 หรือ 0 เมื่อเต็มเพดาน)
      bonus: number; // โบนัส streak ที่ได้เพิ่มครั้งนี้
      levelsGained: number; // ขึ้นกี่เลเวล (0 = ไม่ขึ้น, ไม่ติดลบ)
      // ก่อน → หลัง สำหรับหน้าสะสมโหมดฉลอง (ตัวเลข streak พลิก, แถบ XP เติม, LevelUp)
      fromStreak: number; // streak หลักที่แสดงก่อนตอบ
      streak: number; // streak หลักหลังตอบ
      bestStreak: number; // สถิติ streak หลักสูงสุดหลังตอบ
      categoryStreak: number; // streak ของหมวดนี้หลังตอบ
      fromLevel: number;
      fromXp: number;
      level: number;
      xp: number;
    };

/** วันนี้ตามเวลาไทยแบบ 'YYYY-MM-DD' */
export function todayISO(now: Date = new Date()): string {
  return toISODate(bangkokToday(now));
}

/** หมวดนี้ "ทำแล้ว" วันนี้หรือยัง */
export function hasCheckedIn(checkIns: CheckInHistory, category: GangCategory, date: string): boolean {
  return checkIns[category]?.includes(date) ?? false;
}

/** วันนั้น "ทำแล้ว" อย่างน้อย 1 หมวดไหม */
export function hasAnyCheckIn(checkIns: CheckInHistory, date: string): boolean {
  return countCheckIns(checkIns, date) > 0;
}

/** วันนั้น "ทำแล้ว" กี่หมวด */
export function countCheckIns(checkIns: CheckInHistory, date: string): number {
  return Object.values(checkIns).filter((days) => days?.includes(date)).length;
}

/** คำตอบของหมวดนี้ในวันนั้น */
export function answerOf(state: Pick<CheckInState, 'checkIns' | 'tuiDays'>, category: GangCategory, date: string): AnswerOrNone {
  if (hasCheckedIn(state.checkIns, category, date)) return 'done';
  if (state.tuiDays[category]?.includes(date)) return 'tui';
  return null;
}

/** หมวดที่ "ทำแล้ว" ในวันนั้น */
function doneOn(checkIns: CheckInHistory, date: string): GangCategory[] {
  return (Object.keys(checkIns) as GangCategory[]).filter((c) => checkIns[c]?.includes(date));
}

/**
 * XP ทั้งวันจากหมวดที่ "ทำแล้ว" — ยังรอด 10 + โบนัส streak หลัก · หมวดอื่น 5/หมวด รวมไม่เกิน 10
 * (กดกี่หมวดก็ได้ XP เท่ากับ 3 หมวด — ห้ามขาย XP)
 */
export function dayXpFor(doneToday: GangCategory[], mainStreak: number): { base: number; bonus: number; total: number } {
  const alive = doneToday.includes('alive');
  const bonus = alive ? streakBonus(mainStreak) : 0;
  const extras = doneToday.filter((c) => c !== 'alive').length;
  const base = (alive ? XP_RULES.checkIn : 0) + Math.min(extras * XP_RULES.extraCategory, XP_RULES.extraCategoryDailyMax);
  return { base, bonus, total: base + bonus };
}

/** XP ที่จะได้ถ้ากด "ยังรอด" ตอนนี้ (ป้าย "แตะเพื่อยืนยัน · +N XP") */
export function previewAliveXp(state: Pick<CheckInState, 'checkIns' | 'joinedAt'>, now: Date = new Date()): number {
  const date = todayISO(now);
  if (hasCheckedIn(state.checkIns, 'alive', date)) return 0;
  const after = withAnswer(state.checkIns, 'alive', date, true);
  const streak = computeStreaks({ done: after, joinedAt: state.joinedAt, today: date }).main.current;
  const before = dayXpFor(doneOn(state.checkIns, date), streak).total;
  return dayXpFor(doneOn(after, date), streak).total - before;
}

/** XP ที่จะได้ถ้าตอบ "ทำแล้ว" หมวดอื่นตอนนี้ (0 เมื่อเต็มเพดาน) */
export function previewCategoryXp(checkIns: CheckInHistory, category: GangCategory, date: string): number {
  const before = dayXpFor(doneOn(checkIns, date), 0).base;
  return dayXpFor(doneOn(withAnswer(checkIns, category, date, true), date), 0).base - before;
}

/** XP ที่หมวดนี้ทำให้ได้วันนี้ (ตอบทำแล้วไปแล้ว) — ใช้แสดง "วิ่งแล้ว +5 XP" */
export function categoryXpToday(checkIns: CheckInHistory, category: GangCategory, date: string): number {
  if (!hasCheckedIn(checkIns, category, date)) return 0;
  const without = dayXpFor(doneOn(withAnswer(checkIns, category, date, false), date), 0).base;
  return dayXpFor(doneOn(checkIns, date), 0).base - without;
}

function withAnswer(history: CheckInHistory, category: GangCategory, date: string, present: boolean): CheckInHistory {
  const days = (history[category] ?? []).filter((d) => d !== date);
  if (present) days.push(date);
  // ไม่ลบ key ของหมวดทิ้ง (แถวในตารางรายเดือนยังอยู่) — แค่ไม่มีวันนั้น
  return { ...history, [category]: days.sort() };
}

/** XP สัปดาห์นี้ที่ควรแสดง — ถ้าข้ามวันจันทร์มาแล้ว = 0 */
export function effectiveXpWeek(progress: ProgressState, today: string): number {
  return progress.xpWeekOf === weekStartISO(today) ? progress.xpWeek : 0;
}

/**
 * ตอบหมวดนี้ของวันนี้: 'done' / 'tui' / null (เปลี่ยนใจกลับเป็นยังไม่ตอบ)
 * ตอบซ้ำแบบเดิม = 'already' และ state เดิม
 */
export function answerCategory(
  state: CheckInState,
  category: GangCategory,
  answer: AnswerOrNone,
  now: Date = new Date(),
): { state: CheckInState; result: CheckInResult } {
  const date = todayISO(now);
  if (answerOf(state, category, date) === answer) {
    return { state, result: { status: 'already', date } };
  }

  const checkIns = withAnswer(state.checkIns, category, date, answer === 'done');
  const tuiDays = withAnswer(state.tuiDays, category, date, answer === 'tui');

  const before = computeStreaks({ done: state.checkIns, joinedAt: state.joinedAt, today: date });
  const after = computeStreaks({ done: checkIns, joinedAt: state.joinedAt, today: date });
  const xpBefore = dayXpFor(doneOn(state.checkIns, date), before.main.current);
  const xpAfter = dayXpFor(doneOn(checkIns, date), after.main.current);
  const delta = xpAfter.total - xpBefore.total;

  const leveled = applyXpDelta(state.progress.level, state.progress.xp, delta);
  const weekOf = weekStartISO(date);
  const xpWeekBase = state.progress.xpWeekOf === weekOf ? state.progress.xpWeek : 0;

  return {
    state: {
      ...state,
      // xp_week เปลี่ยนเท่าที่ XP เปลี่ยนจริง (หักได้ไม่เกินจุดเริ่มเลเวล) และห้ามติดลบ
      progress: { level: leveled.level, xp: leveled.xp, xpWeek: Math.max(0, xpWeekBase + leveled.applied), xpWeekOf: weekOf },
      checkIns,
      tuiDays,
    },
    result: {
      status: 'ok',
      date,
      answer,
      xpGained: leveled.applied,
      baseXp: Math.max(0, xpAfter.base - xpBefore.base),
      bonus: Math.max(0, xpAfter.bonus - xpBefore.bonus),
      levelsGained: Math.max(0, leveled.levelsGained),
      fromStreak: before.main.current,
      streak: after.main.current,
      bestStreak: after.main.best,
      categoryStreak: after.byCategory[category]?.current ?? 0,
      fromLevel: state.progress.level,
      fromXp: state.progress.xp,
      level: leveled.level,
      xp: leveled.xp,
    },
  };
}

/** กด "ทำแล้ว" (เช่น ปุ่ม "ยังรอด") — ทางลัดของ answerCategory(..., 'done') */
export function applyCheckIn(state: CheckInState, category: GangCategory, now: Date = new Date()) {
  return answerCategory(state, category, 'done', now);
}

export type WeekDayState = 'done' | 'frozen' | 'today' | 'missed' | 'before';

/**
 * 7 วันล่าสุด (เก่า → วันนี้) จากประวัติจริง: ทำแล้ว / ใช้บัตรตุยฟรี / วันนี้ยังไม่ทำ / พลาด / ก่อนเริ่มใช้
 * ใช้ในหน้าวันนี้และหน้าสะสม (WeekStrip)
 */
export function recentWeek(
  checkIns: CheckInHistory,
  today: string,
  joinedAt: string,
  frozenDays: string[] = [],
): { date: string; status: WeekDayState }[] {
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDaysISO(today, i - 6);
    const status: WeekDayState = hasAnyCheckIn(checkIns, date)
      ? 'done'
      : frozenDays.includes(date)
        ? 'frozen'
        : date === today
          ? 'today'
          : date < joinedAt
            ? 'before'
            : 'missed';
    return { date, status };
  });
}
