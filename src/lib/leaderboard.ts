import type { Gang } from '@/data/mock';

// อันดับ XP รายสัปดาห์ (หน้าแรงก์) จากแก๊งใน store — ฟังก์ชันล้วน ทดสอบด้วย jest ได้
// แถว "คุณ" ใช้ชื่อ/เลเวล/xp_week จริงของผู้ใช้ · เพื่อนใช้ข้อมูลจากแก๊ง (ยังเป็นตัวอย่างจนถึง M4)

export type BoardEntry = {
  id: string;
  name: string;
  initial: string;
  photoColor: string;
  level: number;
  xpWeek: number;
  isMe?: boolean;
};

export type BoardTab = { id: string; label: string; entries: BoardEntry[] };

export type BoardMe = { displayName: string; initial: string; photoColor: string; level: number; xpWeek: number };

const ME_ID = '__me__';

function meEntry(me: BoardMe): BoardEntry {
  return {
    id: ME_ID,
    name: me.displayName ? `คุณ (${me.displayName})` : 'คุณ',
    initial: me.initial,
    photoColor: me.photoColor,
    level: me.level,
    xpWeek: me.xpWeek,
    isMe: true,
  };
}

/** XP สัปดาห์นี้มากไปน้อย (เท่ากัน = ให้ "คุณ" ขึ้นก่อน) */
function sortBoard(entries: BoardEntry[]): BoardEntry[] {
  return [...entries].sort((a, b) => b.xpWeek - a.xpWeek || Number(!!b.isMe) - Number(!!a.isMe));
}

/** 1 แท็บต่อแก๊ง + "เพื่อนทั้งหมด" (เมื่อมีมากกว่า 1 แก๊ง) · ไม่มีแก๊ง = [] */
export function buildBoards(gangs: Gang[], me: BoardMe): BoardTab[] {
  if (gangs.length === 0) return [];
  // ตัวเองในรายชื่อสมาชิก (ตามชื่อ) ไม่นับเป็นเพื่อน — ใช้แถว "คุณ" จาก store แทน
  const friendsOf = (g: Gang) => g.members.filter((m) => m.name !== me.displayName);
  const toEntry = (m: Gang['members'][number]): BoardEntry => ({
    id: m.id,
    name: m.name,
    initial: m.initial,
    photoColor: m.photoColor,
    level: m.level,
    xpWeek: m.xpWeek ?? 0,
  });

  const tabs: BoardTab[] = gangs.map((g) => ({
    id: g.id,
    label: g.name,
    entries: sortBoard([meEntry(me), ...friendsOf(g).map(toEntry)]),
  }));

  if (gangs.length > 1) {
    const all = new Map<string, BoardEntry>();
    for (const g of gangs) for (const m of friendsOf(g)) if (!all.has(m.id)) all.set(m.id, toEntry(m));
    tabs.push({ id: 'all', label: 'เพื่อนทั้งหมด', entries: sortBoard([meEntry(me), ...all.values()]) });
  }
  return tabs;
}

/** อันดับของ "คุณ" ในแท็บ (1 = ที่หนึ่ง) */
export function myPosition(tab: BoardTab): number {
  return tab.entries.findIndex((e) => e.isMe) + 1;
}
