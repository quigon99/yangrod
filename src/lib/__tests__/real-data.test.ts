import type { Gang } from '@/data/mock';
import { computeBadges, countMondays } from '@/lib/badges';
import { buildBoards, myPosition } from '@/lib/leaderboard';
import { addDaysISO } from '@/utils/thai-date';

describe('badges จากประวัติจริง', () => {
  it('ผู้ใช้ใหม่ (streak 1, กดวันเดียว) ล็อกทั้ง 6', () => {
    const badges = computeBadges({ checkIns: { alive: ['2026-12-01'] }, bestStreak: 1 });
    expect(badges).toHaveLength(6);
    expect(badges.filter((b) => b.earned)).toHaveLength(0);
  });

  it('รอดครบ 30/100 วันดูจาก streak สูงสุด', () => {
    const earned = (best: number) =>
      computeBadges({ checkIns: {}, bestStreak: best }).filter((b) => b.earned).map((b) => b.id);
    expect(earned(29)).toEqual([]);
    expect(earned(30)).toEqual(['days30']);
    expect(earned(100)).toEqual(['days30', 'days100']);
  });

  it('วันจันทร์นับวันละครั้ง แม้กดหลายหมวด · ครบ 10 ได้ badge', () => {
    // 2026-11-30 เป็นวันจันทร์
    const mondays = Array.from({ length: 10 }, (_, i) => addDaysISO('2026-11-30', -7 * i));
    expect(countMondays({ alive: mondays, run: [mondays[0], '2026-12-01'] })).toBe(10);
    const badges = computeBadges({ checkIns: { alive: mondays }, bestStreak: 1 });
    expect(badges.find((b) => b.id === 'monday10')?.earned).toBe(true);
    expect(countMondays({ alive: mondays.slice(0, 9).concat(['2026-12-01']) })).toBe(9);
  });

  it('สอบ / สงกรานต์ / เงินเดือนหมด ยังล็อกเสมอ (รอ M5-2)', () => {
    const badges = computeBadges({ checkIns: {}, bestStreak: 500 });
    for (const id of ['exam', 'songkran', 'broke']) expect(badges.find((b) => b.id === id)?.earned).toBe(false);
  });
});

const member = (id: string, name: string, xpWeek: number) => ({
  id,
  name,
  initial: name[0],
  photoColor: '#333',
  photoSource: 'line' as const,
  level: 5,
  levelUp: false,
  status: 'done' as const,
  statusText: '',
  streakDays: 1,
  xpWeek,
});
const gang = (id: string, members: ReturnType<typeof member>[]): Gang => ({
  id,
  name: `แก๊ง${id}`,
  category: 'alive',
  roastLevel: 'polite',
  progressLabel: '',
  roast: { targetName: '', text: '' },
  homeAlert: '',
  members,
});
const me = { displayName: 'Toh', initial: 'T', photoColor: '#111', level: 1, xpWeek: 10 };

describe('ตารางอันดับจากแก๊งใน store', () => {
  it('ยังไม่มีแก๊ง → ไม่มีตาราง', () => {
    expect(buildBoards([], me)).toEqual([]);
  });

  it('แถว "คุณ" ใช้ชื่อ/Lv/xp_week จริง และเรียงตาม XP สัปดาห์', () => {
    const [tab] = buildBoards([gang('a', [member('m1', 'มิ้นท์', 30), member('m2', 'พลอย', 5)])], me);
    expect(tab.entries.map((e) => e.name)).toEqual(['มิ้นท์', 'คุณ (Toh)', 'พลอย']);
    const mine = tab.entries.find((e) => e.isMe)!;
    expect(mine).toMatchObject({ level: 1, xpWeek: 10, initial: 'T' });
    expect(myPosition(tab)).toBe(2);
  });

  it('สมาชิกที่ชื่อเดียวกับฉันไม่ซ้ำเป็นเพื่อน · หลายแก๊งมีแท็บ "เพื่อนทั้งหมด" ไม่ซ้ำคน', () => {
    const tabs = buildBoards(
      [gang('a', [member('m1', 'มิ้นท์', 30), member('me', 'Toh', 999)]), gang('b', [member('m1', 'มิ้นท์', 30)])],
      me,
    );
    expect(tabs.map((t) => t.id)).toEqual(['a', 'b', 'all']);
    expect(tabs[0].entries).toHaveLength(2);
    expect(tabs[2].entries).toHaveLength(2);
  });
});
