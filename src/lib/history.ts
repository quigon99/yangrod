import { freeCategories, type GangCategory } from '@/data/content';
import { daysInMonth, toISODate, type CalendarDay } from '@/utils/thai-date';

// ประวัติการกดรอด + สรุปรายเดือน (ใช้กับหน้า Streak มุมมองเดือน)
// M2-1/M2-2 จะเก็บ CheckInHistory จริงใน store (zustand + AsyncStorage) แล้วส่งเข้า buildMonth ได้เลย

/** วันที่กดรอด แยกตามหมวด: { alive: ['2026-11-01', ...], run: [...] } — มีเฉพาะหมวดที่ผู้ใช้ใช้อยู่ */
export type CheckInHistory = Partial<Record<GangCategory, string[]>>;

/**
 * สถานะของ 1 ช่องในตาราง
 * - done / missed: วันที่ผ่านมาแล้ว ทำแล้ว / ไม่ได้ตอบ
 * - tui: ตอบ "ตุย" (ยอมรับเองว่าไม่ได้ทำ — นับเป็นพลาด แต่แยกสีจากไม่ตอบ)
 * - frozen: ใช้บัตรตุยฟรี (streak ไม่ขาด — ไม่นับเป็นพลาด และไม่นับในอัตรารอด)
 * - today / todayDone: วันนี้ ยังไม่กด / กดแล้ว
 * - future: ยังไม่ถึง · beforeJoin: ก่อนสมัคร (ไม่นับ) · outOfMonth: เกินจำนวนวันของเดือน (ช่องว่าง)
 */
export type DayStatus = 'done' | 'missed' | 'tui' | 'frozen' | 'today' | 'todayDone' | 'future' | 'beforeJoin' | 'outOfMonth';

export type MonthRow = {
  category: GangCategory;
  cells: DayStatus[]; // 31 ช่องเสมอ (วันที่ 1–31)
  done: number; // จำนวนวันที่กด (รวมวันนี้ถ้ากดแล้ว)
  total: number; // วันที่ผ่านมาแล้วที่นับได้ (+ วันนี้ถ้ากดแล้ว)
};

export type MonthSummary = {
  rows: MonthRow[];
  done: number; // ครั้งที่กด (ทุกหมวดรวมกัน)
  missed: number; // ครั้งที่พลาด
  ratePercent: number | null; // อัตรารอด % (null = ยังไม่มีวันให้นับ)
};

export const GRID_COLUMNS = 31;

/** สร้างข้อมูลตารางของเดือนหนึ่ง (month เริ่มที่ 1) */
export function buildMonth({
  history,
  year,
  month,
  today,
  joined,
  tui = {},
  frozenDays = [],
}: {
  history: CheckInHistory;
  year: number;
  month: number;
  today: CalendarDay;
  joined: CalendarDay;
  /** วันที่ตอบ "ตุย" แยกตามหมวด */
  tui?: CheckInHistory;
  /** วันที่ใช้บัตรตุยฟรี (ทุกหมวดที่ไม่ได้ทำวันนั้นไม่ขาด) */
  frozenDays?: string[];
}): MonthSummary {
  const lastDay = daysInMonth(year, month);
  const todayIso = toISODate(today);
  const joinedIso = toISODate(joined);
  const frozen = new Set(frozenDays);

  // เรียงหมวดตามลำดับใน content.ts และแสดงเฉพาะหมวดที่ผู้ใช้มี
  const categories = freeCategories.map((c) => c.id).filter((id) => history[id] !== undefined);

  const rows = categories.map((category): MonthRow => {
    const doneDays = new Set(history[category]);
    const tuiDays = new Set(tui[category]);
    let done = 0;
    let total = 0;
    const cells = Array.from({ length: GRID_COLUMNS }, (_, i): DayStatus => {
      const day = i + 1;
      if (day > lastDay) return 'outOfMonth';
      // เทียบสตริง YYYY-MM-DD ได้ตรง ๆ เพราะเรียงตามเวลาอยู่แล้ว
      const iso = toISODate({ year, month, day });
      if (iso > todayIso) return 'future';
      if (iso < joinedIso) return 'beforeJoin';
      const hit = doneDays.has(iso);
      if (iso === todayIso) {
        if (hit) {
          done++;
          total++;
          return 'todayDone';
        }
        if (tuiDays.has(iso)) {
          total++;
          return 'tui'; // ตอบตุยวันนี้แล้ว
        }
        return 'today'; // วันนี้ยังไม่จบ — ยังไม่นับว่าพลาด
      }
      if (hit) {
        done++;
        total++;
        return 'done';
      }
      if (frozen.has(iso)) return 'frozen'; // บัตรตุยฟรี: ไม่นับเป็นพลาด
      total++;
      return tuiDays.has(iso) ? 'tui' : 'missed';
    });
    return { category, cells, done, total };
  });

  const done = rows.reduce((sum, r) => sum + r.done, 0);
  const missed = rows.reduce((sum, r) => sum + (r.total - r.done), 0);
  const attempts = done + missed;
  return { rows, done, missed, ratePercent: attempts > 0 ? Math.round((done / attempts) * 100) : null };
}
