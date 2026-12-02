import { applyXp, applyXpDelta, getRank, streakBonus, xpToNextLevel } from '@/lib/game';
import { addDaysISO, weekStartISO } from '@/utils/thai-date';

describe('xpToNextLevel', () => {
  it('ใช้สูตร 100 + level × 35', () => {
    expect(xpToNextLevel(1)).toBe(135);
    expect(xpToNextLevel(23)).toBe(905);
  });
});

describe('applyXpDelta', () => {
  it('ลบ XP ไม่ทำให้เลเวลลด — หยุดที่จุดเริ่มเลเวล และบอกว่าหักได้จริงเท่าไร', () => {
    expect(applyXpDelta(5, 40, -100)).toEqual({ level: 5, xp: 0, levelsGained: 0, applied: -40 });
    expect(applyXpDelta(5, 40, -10)).toEqual({ level: 5, xp: 30, levelsGained: 0, applied: -10 });
    expect(applyXpDelta(1, 130, 10)).toEqual({ level: 2, xp: 5, levelsGained: 1, applied: 10 });
  });
});

describe('applyXp', () => {
  it('ยังไม่ถึงเกณฑ์ → เลเวลเดิม', () => {
    expect(applyXp(1, 0, 10)).toEqual({ level: 1, xp: 10, levelsGained: 0 });
  });

  it('ถึงเกณฑ์พอดี → ขึ้น 1 เลเวล XP เหลือ 0', () => {
    expect(applyXp(1, 125, 10)).toEqual({ level: 2, xp: 0, levelsGained: 1 });
  });

  it('XP มากพอ → ขึ้นข้าม 2 เลเวลในครั้งเดียว', () => {
    // Lv.1 ต้องใช้ 135 → เหลือ 195 · Lv.2 ต้องใช้ 170 → เหลือ 25 ที่ Lv.3
    expect(applyXp(1, 130, 200)).toEqual({ level: 3, xp: 25, levelsGained: 2 });
  });

  it('XP ติดลบไม่ทำให้เลเวลลด', () => {
    expect(applyXp(5, 40, -100)).toEqual({ level: 5, xp: 40, levelsGained: 0 });
  });
});

describe('streakBonus', () => {
  it('+2 ต่อวันที่ติดกันก่อนหน้า สูงสุด +20', () => {
    expect(streakBonus(1)).toBe(0);
    expect(streakBonus(2)).toBe(2);
    expect(streakBonus(11)).toBe(20);
    expect(streakBonus(30)).toBe(20);
  });
});

describe('getRank (ตาราง RANK_TIERS ใน CLAUDE.md)', () => {
  it('แบ่ง III/II/I เท่า ๆ กัน', () => {
    expect(getRank(1).label).toBe('มือใหม่หัดรอด III');
    expect(getRank(23).label).toBe('นักเอาตัวรอด III');
    expect(getRank(32).label).toBe('นักเอาตัวรอด I');
    expect(getRank(70).label).toBe('ตำนานผู้ไม่ตุย I');
  });
});

describe('วันที่ (thai-date)', () => {
  it('addDaysISO ข้ามเดือน/ปีได้', () => {
    expect(addDaysISO('2026-12-01', -1)).toBe('2026-11-30');
    expect(addDaysISO('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('weekStartISO = วันจันทร์ของสัปดาห์', () => {
    expect(weekStartISO('2026-12-01')).toBe('2026-11-30'); // อังคาร → จันทร์
    expect(weekStartISO('2026-12-06')).toBe('2026-11-30'); // อาทิตย์ → จันทร์ก่อนหน้า
    expect(weekStartISO('2026-12-07')).toBe('2026-12-07'); // จันทร์ → ตัวเอง
  });
});
