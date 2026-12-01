import type { GangCategory } from '@/data/content';
import { applyCheckIn, effectiveStreak, effectiveXpWeek, todayISO, type CheckInState } from '@/lib/checkin';

// เวลาไทย = UTC+7 → สร้างเวลาด้วย UTC เพื่อให้ผลเหมือนกันทุกเครื่อง
/** เวลาไทย (ปี, เดือน 1–12, วัน, ชั่วโมง, นาที) → Date */
function bkk(year: number, month: number, day: number, hour = 9, minute = 0): Date {
  return new Date(Date.UTC(year, month - 1, day, hour - 7, minute));
}

function emptyState(): CheckInState {
  return {
    progress: { level: 1, xp: 0, xpWeek: 0, xpWeekOf: null },
    streak: { current: 0, best: 0, lastCheckIn: null },
    checkIns: {},
  };
}

describe('todayISO (เวลาไทย)', () => {
  it('ใช้วันที่ตามเวลาไทย ไม่ใช่ UTC', () => {
    // 2026-12-01 18:00 UTC = 2026-12-02 01:00 เวลาไทย
    expect(todayISO(new Date(Date.UTC(2026, 11, 1, 18, 0)))).toBe('2026-12-02');
    // 2026-12-01 16:59 UTC = 2026-12-01 23:59 เวลาไทย
    expect(todayISO(new Date(Date.UTC(2026, 11, 1, 16, 59)))).toBe('2026-12-01');
  });
});

describe('applyCheckIn', () => {
  it('กดครั้งแรก: +10 XP, streak 1, ไม่มีโบนัส', () => {
    const { state, result } = applyCheckIn(emptyState(), 'alive', bkk(2026, 12, 1));
    expect(result).toMatchObject({ status: 'ok', date: '2026-12-01', xpGained: 10, bonus: 0, streak: 1, levelsGained: 0 });
    expect(state.progress).toMatchObject({ level: 1, xp: 10, xpWeek: 10 });
    expect(state.streak).toEqual({ current: 1, best: 1, lastCheckIn: '2026-12-01' });
    expect(state.checkIns.alive).toEqual(['2026-12-01']);
  });

  it('กดซ้ำวันเดียวกันหมวดเดิม → already และ state ไม่เปลี่ยน', () => {
    const first = applyCheckIn(emptyState(), 'alive', bkk(2026, 12, 1, 8)).state;
    const second = applyCheckIn(first, 'alive', bkk(2026, 12, 1, 22));
    expect(second.result).toEqual({ status: 'already', date: '2026-12-01' });
    expect(second.state).toBe(first);
  });

  it('วันเดียวกันคนละหมวด → หมวดที่ 2 ได้ +5 streak ไม่เพิ่มและไม่มีโบนัส', () => {
    const first = applyCheckIn(emptyState(), 'alive', bkk(2026, 12, 1)).state;
    const { state, result } = applyCheckIn(first, 'run', bkk(2026, 12, 1, 18));
    expect(result).toMatchObject({ status: 'ok', xpGained: 5, baseXp: 5, bonus: 0, streak: 1 });
    expect(state.progress.xp).toBe(15);
    expect(state.streak.current).toBe(1);
  });

  it('กด 3 หมวดในวันเดียว = 10 + โบนัส + 10', () => {
    // เมื่อวานรอดมาแล้ว 4 วัน → วันนี้ streak 5 โบนัส +8
    const start: CheckInState = {
      ...emptyState(),
      streak: { current: 4, best: 4, lastCheckIn: '2026-11-30' },
    };
    let s = start;
    const gains: number[] = [];
    for (const cat of ['alive', 'run', 'wake'] as const) {
      const { state, result } = applyCheckIn(s, cat, bkk(2026, 12, 1));
      if (result.status === 'ok') gains.push(result.xpGained);
      s = state;
    }
    expect(gains).toEqual([18, 5, 5]); // 10+8, +5, +5
    expect(s.progress.xp).toBe(10 + 8 + 10);
    expect(s.streak.current).toBe(5);
  });

  it('กด 5 หมวด (Pro) ได้ XP เท่ากับ 3 หมวด — ห้ามขาย XP', () => {
    // หมวด Pro (ตั้งหมวดเอง) ยังไม่มีใน GangCategory → จำลองด้วยชื่อหมวดสมมติ
    const cats = ['alive', 'run', 'wake', 'pro-office', 'pro-diet'] as unknown as GangCategory[];
    const xpAfter = (n: number) => {
      let s = emptyState();
      for (const cat of cats.slice(0, n)) s = applyCheckIn(s, cat, bkk(2026, 12, 1)).state;
      return s.progress.xp;
    };
    expect(xpAfter(3)).toBe(20);
    expect(xpAfter(5)).toBe(xpAfter(3));
  });

  it('ผลลัพธ์มีค่าก่อน → หลัง สำหรับหน้าสะสมโหมดฉลอง', () => {
    const start: CheckInState = {
      progress: { level: 1, xp: 130, xpWeek: 0, xpWeekOf: null },
      streak: { current: 2, best: 9, lastCheckIn: '2026-11-30' },
      checkIns: { alive: ['2026-11-29', '2026-11-30'] },
    };
    const { result } = applyCheckIn(start, 'alive', bkk(2026, 12, 1));
    expect(result).toMatchObject({ fromStreak: 2, streak: 3, bestStreak: 9, fromLevel: 1, fromXp: 130, level: 2, baseXp: 10, bonus: 4 });
  });

  it('ข้ามเที่ยงคืน (23:59 → 00:01 เวลาไทย) = คนละวัน: กดได้อีก และ streak ต่อเป็น 2', () => {
    const first = applyCheckIn(emptyState(), 'alive', bkk(2026, 12, 1, 23, 59)).state;
    const { state, result } = applyCheckIn(first, 'alive', bkk(2026, 12, 2, 0, 1));
    expect(result).toMatchObject({ status: 'ok', date: '2026-12-02', streak: 2, bonus: 2, xpGained: 12 });
    expect(state.streak).toEqual({ current: 2, best: 2, lastCheckIn: '2026-12-02' });
    expect(state.checkIns.alive).toEqual(['2026-12-01', '2026-12-02']);
  });

  it('ขาด 1 วัน → streak เริ่ม 1 ใหม่ แต่สถิติสูงสุดยังอยู่', () => {
    let s = applyCheckIn(emptyState(), 'alive', bkk(2026, 12, 1)).state;
    s = applyCheckIn(s, 'alive', bkk(2026, 12, 2)).state;
    s = applyCheckIn(s, 'alive', bkk(2026, 12, 3)).state;
    expect(s.streak).toMatchObject({ current: 3, best: 3 });
    // ไม่ได้กดวันที่ 4
    const { state, result } = applyCheckIn(s, 'alive', bkk(2026, 12, 5));
    expect(result).toMatchObject({ status: 'ok', streak: 1, bonus: 0 });
    expect(state.streak).toEqual({ current: 1, best: 3, lastCheckIn: '2026-12-05' });
  });

  it('XP ถึงเกณฑ์ → ขึ้นเลเวลและ XP ที่เหลือยกไป', () => {
    const start: CheckInState = { ...emptyState(), progress: { level: 1, xp: 130, xpWeek: 0, xpWeekOf: null } };
    const { state, result } = applyCheckIn(start, 'alive', bkk(2026, 12, 1));
    // Lv.1 ต้องใช้ 135: 130 + 10 = 140 → Lv.2 เหลือ 5
    expect(result).toMatchObject({ status: 'ok', levelsGained: 1 });
    expect(state.progress).toMatchObject({ level: 2, xp: 5 });
  });

  it('xp_week รีเซ็ตเมื่อข้ามวันจันทร์ (เวลาไทย)', () => {
    // 2026-12-06 = วันอาทิตย์, 2026-12-07 = วันจันทร์
    const sunday = applyCheckIn(emptyState(), 'alive', bkk(2026, 12, 6, 23, 30)).state;
    expect(sunday.progress).toMatchObject({ xpWeek: 10, xpWeekOf: '2026-11-30' });
    const { state } = applyCheckIn(sunday, 'alive', bkk(2026, 12, 7, 0, 30));
    // สัปดาห์ใหม่: เริ่มนับใหม่ = 10 + โบนัส streak วันที่ 2 (+2)
    expect(state.progress).toMatchObject({ xpWeek: 12, xpWeekOf: '2026-12-07' });
  });
});

describe('effectiveStreak / effectiveXpWeek', () => {
  const streak = { current: 5, best: 9, lastCheckIn: '2026-12-01' };

  it('กดล่าสุดเมื่อวาน และวันนี้ยังไม่กด → ยังแสดงเลขเดิม (ไม่ใช่ 0)', () => {
    expect(effectiveStreak(streak, '2026-12-02')).toBe(5);
  });

  it('กดวันนี้หรือเมื่อวาน → streak ยังนับ', () => {
    expect(effectiveStreak(streak, '2026-12-01')).toBe(5);
    expect(effectiveStreak(streak, '2026-12-02')).toBe(5);
  });

  it('ขาดไปแล้ว 1 วันขึ้นไป → แสดง 0', () => {
    expect(effectiveStreak(streak, '2026-12-03')).toBe(0);
    expect(effectiveStreak({ current: 0, best: 0, lastCheckIn: null }, '2026-12-03')).toBe(0);
  });

  it('XP สัปดาห์ที่แล้วไม่นับในสัปดาห์นี้', () => {
    const progress = { level: 1, xp: 0, xpWeek: 80, xpWeekOf: '2026-11-30' };
    expect(effectiveXpWeek(progress, '2026-12-06')).toBe(80); // ยังเป็นสัปดาห์เดิม (อาทิตย์)
    expect(effectiveXpWeek(progress, '2026-12-07')).toBe(0); // จันทร์ใหม่
  });
});
