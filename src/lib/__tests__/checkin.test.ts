import type { GangCategory } from '@/data/content';
import {
  answerCategory,
  applyCheckIn,
  categoryXpToday,
  dayXpFor,
  effectiveXpWeek,
  previewAliveXp,
  previewCategoryXp,
  recentWeek,
  todayISO,
  type CheckInState,
} from '@/lib/checkin';

// เวลาไทย = UTC+7 → สร้างเวลาด้วย UTC เพื่อให้ผลเหมือนกันทุกเครื่อง
/** เวลาไทย (ปี, เดือน 1–12, วัน, ชั่วโมง, นาที) → Date */
function bkk(year: number, month: number, day: number, hour = 9, minute = 0): Date {
  return new Date(Date.UTC(year, month - 1, day, hour - 7, minute));
}

function emptyState(joinedAt = '2026-11-01'): CheckInState {
  return { progress: { level: 1, xp: 0, xpWeek: 0, xpWeekOf: null }, checkIns: {}, tuiDays: {}, joinedAt };
}

/** สถานะที่ "ยังรอด" ติดกันมาแล้ว n วันจนถึงเมื่อวาน (วันนี้ = 2026-12-01) */
function withStreak(n: number): CheckInState {
  const days = Array.from({ length: n }, (_, i) => `2026-11-${String(30 - i).padStart(2, '0')}`).sort();
  return { ...emptyState(), checkIns: { alive: days } };
}

describe('todayISO (เวลาไทย)', () => {
  it('ใช้วันที่ตามเวลาไทย ไม่ใช่ UTC', () => {
    expect(todayISO(new Date(Date.UTC(2026, 11, 1, 18, 0)))).toBe('2026-12-02');
    expect(todayISO(new Date(Date.UTC(2026, 11, 1, 16, 59)))).toBe('2026-12-01');
  });
});

describe('ยังรอด + XP', () => {
  it('กด "ยังรอด" ครั้งแรก: +10 XP, streak 1, ไม่มีโบนัส', () => {
    const { state, result } = applyCheckIn(emptyState('2026-12-01'), 'alive', bkk(2026, 12, 1));
    expect(result).toMatchObject({ status: 'ok', date: '2026-12-01', answer: 'done', xpGained: 10, bonus: 0, streak: 1, levelsGained: 0 });
    expect(state.progress).toMatchObject({ level: 1, xp: 10, xpWeek: 10 });
    expect(state.checkIns.alive).toEqual(['2026-12-01']);
  });

  it('กดซ้ำวันเดียวกันหมวดเดิม → already และ state ไม่เปลี่ยน', () => {
    const first = applyCheckIn(emptyState(), 'alive', bkk(2026, 12, 1, 8)).state;
    const second = applyCheckIn(first, 'alive', bkk(2026, 12, 1, 22));
    expect(second.result).toEqual({ status: 'already', date: '2026-12-01' });
    expect(second.state).toBe(first);
  });

  it('ยังรอด + 2 หมวดอื่น = 10 + โบนัส + 10', () => {
    let s = withStreak(4); // วันนี้ streak 5 → โบนัส +8
    const gains: number[] = [];
    for (const cat of ['alive', 'run', 'wake'] as const) {
      const r = applyCheckIn(s, cat, bkk(2026, 12, 1));
      if (r.result.status === 'ok') gains.push(r.result.xpGained);
      s = r.state;
    }
    expect(gains).toEqual([18, 5, 5]);
    expect(s.progress.xp).toBe(28);
  });

  it('หมวดอื่นทำแล้วโดยไม่กดยังรอด = +5 (ไม่มีโบนัส)', () => {
    const { result } = applyCheckIn(withStreak(4), 'run', bkk(2026, 12, 1));
    expect(result).toMatchObject({ xpGained: 5, baseXp: 5, bonus: 0, streak: 5 });
  });

  it('เพดานหมวดอื่น: 5 หมวด (Pro) ได้ XP เท่ากับ 3 หมวด — ห้ามขาย XP', () => {
    const cats = ['alive', 'run', 'wake', 'pro-office', 'pro-diet'] as unknown as GangCategory[];
    const xpAfter = (n: number) => {
      let s = emptyState('2026-12-01');
      for (const cat of cats.slice(0, n)) s = applyCheckIn(s, cat, bkk(2026, 12, 1)).state;
      return s.progress.xp;
    };
    expect(xpAfter(3)).toBe(20);
    expect(xpAfter(5)).toBe(xpAfter(3));
    expect(dayXpFor(cats, 1).total).toBe(20);
  });

  it('ผลลัพธ์มีค่าก่อน → หลัง สำหรับหน้าสะสมโหมดฉลอง', () => {
    const start: CheckInState = { ...withStreak(2), progress: { level: 1, xp: 130, xpWeek: 0, xpWeekOf: null } };
    const { result } = applyCheckIn(start, 'alive', bkk(2026, 12, 1));
    expect(result).toMatchObject({ fromStreak: 2, streak: 3, bestStreak: 3, fromLevel: 1, fromXp: 130, level: 2, baseXp: 10, bonus: 4 });
  });

  it('ข้ามเที่ยงคืน = คนละวัน: กดได้อีก และ streak ต่อเป็น 2', () => {
    const first = applyCheckIn(emptyState('2026-12-01'), 'alive', bkk(2026, 12, 1, 23, 59)).state;
    const { state, result } = applyCheckIn(first, 'alive', bkk(2026, 12, 2, 0, 1));
    expect(result).toMatchObject({ status: 'ok', date: '2026-12-02', streak: 2, bonus: 2, xpGained: 12 });
    expect(state.checkIns.alive).toEqual(['2026-12-01', '2026-12-02']);
  });

  it('XP ถึงเกณฑ์ → ขึ้นเลเวลและ XP ที่เหลือยกไป', () => {
    const start: CheckInState = { ...emptyState('2026-12-01'), progress: { level: 1, xp: 130, xpWeek: 0, xpWeekOf: null } };
    const { state, result } = applyCheckIn(start, 'alive', bkk(2026, 12, 1));
    expect(result).toMatchObject({ status: 'ok', levelsGained: 1 });
    expect(state.progress).toMatchObject({ level: 2, xp: 5 });
  });

  it('xp_week รีเซ็ตเมื่อข้ามวันจันทร์ (เวลาไทย)', () => {
    const sunday = applyCheckIn(emptyState('2026-12-06'), 'alive', bkk(2026, 12, 6, 23, 30)).state;
    expect(sunday.progress).toMatchObject({ xpWeek: 10, xpWeekOf: '2026-11-30' });
    const { state } = applyCheckIn(sunday, 'alive', bkk(2026, 12, 7, 0, 30));
    expect(state.progress).toMatchObject({ xpWeek: 12, xpWeekOf: '2026-12-07' });
  });

  it('ป้าย +N XP ก่อนกด: ยังรอดรวมโบนัส · หมวดอื่น 5 จนเต็มเพดานแล้วเป็น 0', () => {
    expect(previewAliveXp(withStreak(1), bkk(2026, 12, 1))).toBe(12);
    const done = { run: ['2026-12-01'], wake: ['2026-12-01'] };
    expect(previewCategoryXp({}, 'run', '2026-12-01')).toBe(5);
    expect(previewCategoryXp(done, 'pro-x' as GangCategory, '2026-12-01')).toBe(0);
  });
});

describe('เลเวลห้ามลด', () => {
  const start = (): CheckInState => ({ ...emptyState('2026-12-01'), progress: { level: 1, xp: 132, xpWeek: 132, xpWeekOf: '2026-11-30' } });

  it('ทำแล้ว → เลเวลอัป → เปลี่ยนเป็นตุย → เลเวลยังเท่าเดิม (XP ต่ำสุด = จุดเริ่มเลเวล)', () => {
    const up = answerCategory(start(), 'run', 'done', bkk(2026, 12, 1)); // 132 + 5 = 137 → Lv.2 xp 2
    expect(up.result).toMatchObject({ levelsGained: 1, level: 2, xp: 2 });
    const tui = answerCategory(up.state, 'run', 'tui', bkk(2026, 12, 1));
    expect(tui.state.progress).toMatchObject({ level: 2, xp: 0 });
    expect(tui.result).toMatchObject({ xpGained: -2, levelsGained: 0, level: 2 });
    // xp_week ลดเท่าที่หักได้จริง และไม่ติดลบ
    expect(tui.state.progress.xpWeek).toBe(135);
  });

  it('เปลี่ยนใจกลับไปกลับมา → ขึ้นเลเวลนั้นได้ครั้งเดียว (LevelUp/ป้าย UP ไม่เด้งซ้ำ)', () => {
    let s = start();
    let levelUps = 0;
    for (let i = 0; i < 4; i++) {
      for (const a of ['done', 'tui', null] as const) {
        const r = answerCategory(s, 'run', a, bkk(2026, 12, 1));
        if (r.result.status === 'ok' && r.result.levelsGained > 0) levelUps++;
        s = r.state;
      }
    }
    expect(levelUps).toBe(1);
    expect(s.progress.level).toBe(2);
  });

  it('xp_week ห้ามติดลบ', () => {
    // สัปดาห์ใหม่ (xp_week = 0) แต่ยังมี XP ในเลเวล → ตอบแล้วเปลี่ยนใจ xp_week ไม่ต่ำกว่า 0
    const s0: CheckInState = { ...emptyState('2026-12-07'), progress: { level: 3, xp: 50, xpWeek: 90, xpWeekOf: '2026-11-30' } };
    const done = answerCategory(s0, 'run', 'done', bkk(2026, 12, 7)).state;
    const tui = answerCategory(done, 'run', 'tui', bkk(2026, 12, 7)).state;
    expect(tui.progress.xpWeek).toBe(0);
    expect(tui.progress.xpWeekOf).toBe('2026-12-07');
  });
});

describe('ตุย + เปลี่ยนใจภายในวัน', () => {
  it('XP ที่หมวดนี้ทำให้ได้วันนี้ (แสดง "วิ่งแล้ว +5 XP") · ตุย/ยังไม่ทำ = 0', () => {
    const d = '2026-12-01';
    expect(categoryXpToday({ run: [d] }, 'run', d)).toBe(5);
    expect(categoryXpToday({ run: [d], wake: [d], ['pro-x' as GangCategory]: [d] }, 'run', d)).toBe(0);
    expect(categoryXpToday({}, 'run', d)).toBe(0);
  });

  it('ตุย = 0 XP และไม่นับ streak หลัก', () => {
    const { state, result } = answerCategory(withStreak(3), 'run', 'tui', bkk(2026, 12, 1));
    expect(result).toMatchObject({ status: 'ok', answer: 'tui', xpGained: 0, streak: 3 });
    expect(state.tuiDays.run).toEqual(['2026-12-01']);
    expect(state.checkIns.run ?? []).toEqual([]);
  });

  it('ทำแล้ว → ตุย คืน XP · ตุย → ทำแล้ว ได้คืน · ไม่ได้ซ้ำ', () => {
    let s = applyCheckIn(emptyState('2026-12-01'), 'alive', bkk(2026, 12, 1)).state; // 10
    s = answerCategory(s, 'run', 'done', bkk(2026, 12, 1)).state; // +5 = 15
    expect(s.progress.xp).toBe(15);
    const toTui = answerCategory(s, 'run', 'tui', bkk(2026, 12, 1));
    expect(toTui.result).toMatchObject({ xpGained: -5 });
    expect(toTui.state.progress.xp).toBe(10);
    const back = answerCategory(toTui.state, 'run', 'done', bkk(2026, 12, 1));
    expect(back.state.progress.xp).toBe(15);
    const undo = answerCategory(back.state, 'run', null, bkk(2026, 12, 1));
    expect(undo.state.progress.xp).toBe(10);
    expect(undo.state.checkIns.run).toEqual([]);
  });

  it('เปลี่ยนใจหลายรอบก็ไม่เกินเพดานหมวดอื่น', () => {
    let s = emptyState('2026-12-01');
    for (let i = 0; i < 4; i++) {
      for (const c of ['run', 'wake', 'pro-a'] as unknown as GangCategory[]) {
        s = answerCategory(s, c, 'done', bkk(2026, 12, 1)).state;
        s = answerCategory(s, c, 'tui', bkk(2026, 12, 1)).state;
        s = answerCategory(s, c, 'done', bkk(2026, 12, 1)).state;
      }
    }
    expect(s.progress.xp).toBe(10);
  });
});

describe('effectiveXpWeek / recentWeek', () => {
  it('XP สัปดาห์ที่แล้วไม่นับในสัปดาห์นี้', () => {
    const progress = { level: 1, xp: 0, xpWeek: 80, xpWeekOf: '2026-11-30' };
    expect(effectiveXpWeek(progress, '2026-12-06')).toBe(80);
    expect(effectiveXpWeek(progress, '2026-12-07')).toBe(0);
  });

  it('7 วัน: วันที่ใช้บัตรตุยฟรีแสดงเป็น frozen', () => {
    const week = recentWeek({ alive: ['2026-11-27', '2026-11-29'] }, '2026-12-01', '2026-11-01', ['2026-11-28']);
    expect(week.map((d) => d.status)).toEqual(['missed', 'missed', 'done', 'frozen', 'done', 'missed', 'today']);
  });
});
