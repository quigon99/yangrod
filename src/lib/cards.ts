import type { MyCard } from '@/data/mock';

// การ์ดที่โชว์ในโปรไฟล์ — ฟังก์ชันล้วน ทดสอบด้วย jest ได้
// แชร์/เซฟการ์ดสำเร็จ → บันทึกเป็น "การ์ดของวันนี้" 1 ใบต่อวัน (แชร์ซ้ำวันเดียวกัน = แทนที่ใบเดิม ไม่นับเพิ่ม)

export type CardInput = { day: number; text: string; withPhoto: boolean };

export function upsertTodayCard(
  cards: MyCard[],
  cardsTotal: number,
  input: CardInput,
  today: string,
): { cards: MyCard[]; cardsTotal: number } {
  const card: MyCard = { id: `card-${today}`, date: today, ...input };
  const existing = cards.findIndex((c) => c.date === today);
  if (existing >= 0) {
    const next = [...cards];
    next[existing] = card;
    return { cards: next, cardsTotal };
  }
  return { cards: [card, ...cards], cardsTotal: cardsTotal + 1 };
}
