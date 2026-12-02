import { upsertTodayCard } from '@/lib/cards';

describe('การ์ดในโปรไฟล์', () => {
  it('แชร์ครั้งแรกของวัน → การ์ดใหม่อยู่บนสุด และนับรวม +1', () => {
    const old = [{ id: 'card-2026-11-30', date: '2026-11-30', day: 1, text: 'เก่า', withPhoto: false }];
    const r = upsertTodayCard(old, 1, { day: 2, text: 'ใหม่', withPhoto: true }, '2026-12-01');
    expect(r.cards.map((c) => c.text)).toEqual(['ใหม่', 'เก่า']);
    expect(r.cardsTotal).toBe(2);
  });

  it('แชร์ซ้ำวันเดียวกัน → แทนที่ใบเดิม ไม่นับเพิ่ม', () => {
    const first = upsertTodayCard([], 0, { day: 1, text: 'แรก', withPhoto: false }, '2026-12-01');
    const again = upsertTodayCard(first.cards, first.cardsTotal, { day: 1, text: 'แก้แล้ว', withPhoto: true }, '2026-12-01');
    expect(again.cards).toHaveLength(1);
    expect(again.cards[0]).toMatchObject({ text: 'แก้แล้ว', withPhoto: true, date: '2026-12-01' });
    expect(again.cardsTotal).toBe(1);
  });
});
