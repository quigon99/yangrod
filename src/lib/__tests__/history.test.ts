import { buildMonth } from '@/lib/history';

describe('ตารางรายเดือน', () => {
  const base = {
    year: 2026,
    month: 12,
    today: { year: 2026, month: 12, day: 5 },
    joined: { year: 2026, month: 12, day: 1 },
  };

  it('ทำแล้ว / ใช้บัตรตุยฟรี / ตุย / ไม่ตอบ แยกสถานะกัน', () => {
    const s = buildMonth({
      ...base,
      history: { alive: ['2026-12-01', '2026-12-04'] },
      tui: { alive: ['2026-12-03'] },
      frozenDays: ['2026-12-02'],
    });
    expect(s.rows[0].cells.slice(0, 5)).toEqual(['done', 'frozen', 'tui', 'done', 'today']);
  });

  it('บัตรตุยฟรีไม่นับเป็นพลาด · ตุยนับเป็นพลาด', () => {
    const s = buildMonth({
      ...base,
      history: { alive: ['2026-12-01', '2026-12-04'] },
      tui: { alive: ['2026-12-03'] },
      frozenDays: ['2026-12-02'],
    });
    expect(s).toMatchObject({ done: 2, missed: 1, ratePercent: 67 });
  });

  it('ไม่ตอบ = missed (สีส้มอิฐเข้มเดิม) · ตอบตุยวันนี้ = tui', () => {
    const s = buildMonth({ ...base, history: { alive: [] }, tui: { alive: ['2026-12-05'] } });
    expect(s.rows[0].cells.slice(0, 5)).toEqual(['missed', 'missed', 'missed', 'missed', 'tui']);
  });
});
