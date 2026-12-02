import { computeStreaks } from '@/lib/streaks';
import { addDaysISO } from '@/utils/thai-date';

/** วันติดกัน from..to (รวมทั้งสองวัน) */
function range(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDaysISO(d, 1)) out.push(d);
  return out;
}

// 2026-11-30 = จันทร์ · 2026-12-07 = จันทร์ถัดไป
describe('streak หลัก', () => {
  it('ทำแล้วอย่างน้อย 1 หมวด/วัน = นับ · วันนี้ยังไม่ทำ = ยังแสดงเลขเดิม', () => {
    const s = computeStreaks({ done: { alive: range('2026-11-30', '2026-12-02') }, joinedAt: '2026-11-30', today: '2026-12-03' });
    expect(s.main).toEqual({ current: 3, best: 3 });
  });

  it('คนละหมวดก็นับต่อ (streak หลัก) แต่ streak รายหมวดแยกกัน', () => {
    const s = computeStreaks({
      done: { alive: ['2026-11-30', '2026-12-02'], run: ['2026-12-01'] },
      joinedAt: '2026-11-30',
      today: '2026-12-02',
    });
    expect(s.main.current).toBe(3);
    // 1 ธ.ค. ยังรอดจะขาด → บัตรตุยฟรีของสัปดาห์กันไว้ ยังรอดจึงเป็น 2 (30, บัตร, 2)
    expect(s.frozenDays).toEqual(['2026-12-01']);
    expect(s.byCategory.alive?.current).toBe(2);
    expect(s.byCategory.run?.current).toBe(1); // วันนี้ยังไม่ทำ = ยังคงเลขเมื่อวาน
  });

  it('ตุย/ไม่ตอบในอดีต = ขาด (หลังใช้บัตรของสัปดาห์ไปแล้ว)', () => {
    // จ.30 ทำ · อ.1 ขาด (ใช้บัตร) · พ.2 ทำ · พฤ.3 ขาด (บัตรหมดแล้ว) · ศ.4 ทำ
    const s = computeStreaks({
      done: { alive: ['2026-11-30', '2026-12-02', '2026-12-04'] },
      joinedAt: '2026-11-30',
      today: '2026-12-05',
    });
    expect(s.frozenDays).toEqual(['2026-12-01']);
    expect(s.main).toEqual({ current: 1, best: 2 });
  });
});

describe('บัตรตุยฟรี', () => {
  it('ขาดวันแรกของสัปดาห์ → ใช้บัตรอัตโนมัติ streak ไม่ขาด (และวันนั้นไม่บวก)', () => {
    const s = computeStreaks({
      done: { alive: ['2026-11-29', '2026-11-30', '2026-12-02'] }, // ขาด อ.1
      joinedAt: '2026-11-20',
      today: '2026-12-02',
    });
    expect(s.frozenDays).toEqual(['2026-12-01']);
    expect(s.freezeUsedThisWeek).toBe('2026-12-01');
    expect(s.main.current).toBe(3); // 29, 30, (บัตร), 2
  });

  it('สัปดาห์ละใบเดียว และรีเซ็ตวันจันทร์ (สะสมไม่ได้)', () => {
    // ขาด อ.1 และ พฤ.3 (สัปดาห์เดียวกัน) · ขาด อ.8 (สัปดาห์ใหม่)
    const done = range('2026-11-30', '2026-12-10').filter((d) => !['2026-12-01', '2026-12-03', '2026-12-08'].includes(d));
    const s = computeStreaks({ done: { alive: done }, joinedAt: '2026-11-30', today: '2026-12-10' });
    expect(s.frozenDays).toEqual(['2026-12-01', '2026-12-08']);
    // พฤ.3 ขาดจริง → เริ่มใหม่ ศ.4: 4,5,6,7,(บัตร 8),9,10 = 6
    expect(s.main.current).toBe(6);
  });

  it('สัปดาห์ก่อนไม่ได้ใช้ ก็ไม่ได้ 2 ใบในสัปดาห์นี้', () => {
    const done = ['2026-11-30', '2026-12-02', '2026-12-04'];
    const s = computeStreaks({ done: { alive: done }, joinedAt: '2026-11-16', today: '2026-12-04' });
    expect(s.frozenDays).toEqual(['2026-12-01']); // 3 ธ.ค. ขาดจริง
    expect(s.main.current).toBe(1);
  });

  it('ใช้กับวันแรกที่ streak รายหมวดจะขาดด้วย (แม้ streak หลักไม่ขาด)', () => {
    const s = computeStreaks({
      done: { alive: range('2026-11-30', '2026-12-03'), run: ['2026-11-30', '2026-12-02'] },
      joinedAt: '2026-11-30',
      today: '2026-12-03',
    });
    expect(s.frozenDays).toEqual(['2026-12-01']); // run ขาด อ.1 → ใช้บัตร
    expect(s.byCategory.run?.current).toBe(2);
    expect(s.main.current).toBe(4);
  });

  it('ไม่มี streak ให้กัน → ไม่ใช้บัตร (ยังเหลือ)', () => {
    const s = computeStreaks({ done: { alive: ['2026-12-03'] }, joinedAt: '2026-11-30', today: '2026-12-03' });
    expect(s.frozenDays).toEqual([]);
    expect(s.freezeUsedThisWeek).toBeNull();
  });

  it('วันนี้ยังไม่ทำ ไม่ใช้บัตร (วันยังไม่จบ)', () => {
    const s = computeStreaks({ done: { alive: ['2026-11-30', '2026-12-01'] }, joinedAt: '2026-11-30', today: '2026-12-02' });
    expect(s.frozenDays).toEqual([]);
    expect(s.main.current).toBe(2);
  });
});
