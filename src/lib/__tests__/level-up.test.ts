import type { Gang } from '@/data/mock';
import { levelUpRewards, pendingFriendLevelUps, rankLine } from '@/lib/level-up';

describe('หน้าเลเวลอัป', () => {
  it('ยังอยู่แรงก์เดิม → ไม่มีของปลดล็อก + บอกว่าอีกกี่เลเวลถึงแรงก์ถัดไป', () => {
    expect(levelUpRewards(1, 2)).toEqual([]);
    expect(rankLine(23, 24)).toBe('ยังเป็น "นักเอาตัวรอด" · อีก 11 เลเวลถึง "เซียนรอด"');
  });

  it('ขึ้นแรงก์ใหม่ → ได้กรอบโปรไฟล์ของแรงก์นั้น (ข้ามหลายแรงก์ได้ทุกอัน)', () => {
    expect(levelUpRewards(9, 10).map((r) => r.label)).toEqual(['กรอบโปรไฟล์ "ผู้รอดชีวิต"']);
    expect(levelUpRewards(9, 20)).toHaveLength(2);
    expect(rankLine(9, 10)).toBe('ขึ้นแรงก์ "ผู้รอดชีวิต III" แล้ว!');
  });
});

const m = (id: string, name: string, level: number, levelUp: boolean) => ({
  id,
  name,
  initial: name[0],
  photoColor: '#333',
  photoSource: 'line' as const,
  level,
  levelUp,
  status: 'done' as const,
  statusText: '',
  streakDays: 1,
});
const gang = (id: string, members: ReturnType<typeof m>[]): Gang => ({
  id,
  name: id,
  category: 'run',
  roastLevel: 'funny',
  progressLabel: '',
  roast: { targetName: '', text: '' },
  homeAlert: '',
  members,
});

describe('แจ้งเตือน "เพื่อนเลเวลอัป"', () => {
  const gangs = [
    gang('a', [m('mint', 'มิ้นท์', 32, true), m('me', 'Toh', 5, true), m('ploy', 'พลอย', 18, false)]),
    gang('b', [m('mint', 'มิ้นท์', 32, true)]),
  ];

  it('แจ้งเฉพาะเพื่อนที่เพิ่งเลเวลอัป ไม่นับตัวเอง ไม่ซ้ำข้ามแก๊ง', () => {
    expect(pendingFriendLevelUps(gangs, [], 'Toh').map((x) => x.key)).toEqual(['mint:32']);
  });

  it('แจ้งไปแล้ว → ไม่แจ้งซ้ำ · เลเวลถัดไปค่อยแจ้งใหม่', () => {
    expect(pendingFriendLevelUps(gangs, ['mint:32'], 'Toh')).toEqual([]);
    const next = [gang('a', [m('mint', 'มิ้นท์', 33, true)])];
    expect(pendingFriendLevelUps(next, ['mint:32'], 'Toh').map((x) => x.key)).toEqual(['mint:33']);
  });
});
