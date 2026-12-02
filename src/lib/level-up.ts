import type { Gang } from '@/data/mock';
import { getRank, RANK_TIERS } from '@/lib/game';

// เลเวลอัป — ฟังก์ชันล้วน ทดสอบด้วย jest ได้

/** ข้อความใต้ "Lv.23 → Lv.24" เช่น ยังเป็น "นักเอาตัวรอด" · อีก 11 เลเวลถึง "เซียนรอด" */
export function rankLine(fromLevel: number, toLevel: number): string {
  const before = getRank(fromLevel);
  const after = getRank(toLevel);
  if (after.tierIndex !== before.tierIndex) return `ขึ้นแรงก์ "${after.label}" แล้ว!`;
  const next = RANK_TIERS[after.tierIndex + 1];
  if (!next) return `"${after.tierName}" แรงก์สูงสุดแล้ว`;
  return `ยังเป็น "${after.tierName}" · อีก ${next.min - toLevel} เลเวลถึง "${next.name}"`;
}

export type LevelUpReward = { id: string; kind: 'frame'; label: string };

/**
 * ของที่ปลดล็อกจากการขึ้นเลเวลครั้งนี้ — ตอนนี้มีอย่างเดียว: ขึ้นแรงก์ใหม่ = กรอบโปรไฟล์ของแรงก์นั้น
 * (ธีมการ์ด/ของอื่น ๆ ยังไม่มีกติกา → ไม่โชว์ของปลอม)
 */
export function levelUpRewards(fromLevel: number, toLevel: number): LevelUpReward[] {
  const before = getRank(fromLevel).tierIndex;
  const after = getRank(toLevel).tierIndex;
  const rewards: LevelUpReward[] = [];
  for (let i = before + 1; i <= after; i++) {
    const tier = RANK_TIERS[i];
    if (tier) rewards.push({ id: `frame-${i}`, kind: 'frame', label: `กรอบโปรไฟล์ "${tier.name}"` });
  }
  return rewards;
}

// ─── แจ้งเตือนในแอป: เพื่อนเลเวลอัป ─────────────────────────

export type FriendLevelUp = { key: string; memberId: string; name: string; initial: string; photoColor: string; level: number };

/**
 * เพื่อนที่เพิ่งเลเวลอัปและยังไม่เคยแจ้ง (key = id:level → แจ้งครั้งเดียวต่อเลเวล)
 * ไม่นับตัวเอง · เพื่อนคนเดียวกันในหลายแก๊งแจ้งครั้งเดียว
 */
export function pendingFriendLevelUps(gangs: Gang[], seen: string[], myName: string): FriendLevelUp[] {
  const out = new Map<string, FriendLevelUp>();
  const seenSet = new Set(seen);
  for (const g of gangs) {
    for (const m of g.members) {
      if (!m.levelUp || m.name === myName) continue;
      const key = `${m.id}:${m.level}`;
      if (seenSet.has(key) || out.has(key)) continue;
      out.set(key, { key, memberId: m.id, name: m.name, initial: m.initial, photoColor: m.photoColor, level: m.level });
    }
  }
  return [...out.values()];
}
