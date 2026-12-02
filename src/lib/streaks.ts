import type { GangCategory } from '@/data/content';
import type { CheckInHistory } from '@/lib/history';
import { addDaysISO, weekStartISO } from '@/utils/thai-date';

// Streak หลัก + streak รายหมวด + บัตรตุยฟรี — คำนวณจากประวัติ "ทำแล้ว" ทั้งหมด (ฟังก์ชันล้วน ทดสอบด้วย jest ได้)
// กติกา (docs/V2-DECISIONS.md ข้อ 3):
// - streak หลัก = วันติดกันที่ "ทำแล้ว" อย่างน้อย 1 หมวด (ตุยไม่นับ) · streak รายหมวด = วันติดกันของหมวดนั้น
// - วันนี้ยังไม่ทำ = ยังแสดงเลขถึงเมื่อวาน · วันที่ผ่านไปแล้วไม่ได้ทำ (ตุย/ไม่ตอบ) = ขาด → 0
// - บัตรตุยฟรี: สัปดาห์ละ 1 ใบ (จันทร์–อาทิตย์ เวลาไทย สะสมไม่ได้) ใช้อัตโนมัติกับ "วันแรกของสัปดาห์ที่ streak จะขาด"
//   (หลักหรือรายหมวดก็ได้) → วันนั้นไม่ทำให้ streak ไหนขาดเลย (ไม่บวกเพิ่ม และไม่ได้ XP)
// คำนวณใหม่จากประวัติทุกครั้ง: วันในอดีตแก้ไม่ได้ → ผลคงที่เสมอ และการเปลี่ยนใจภายในวันไม่ทำให้เลขเพี้ยน

export type StreakCount = { current: number; best: number };

export type StreakSummary = {
  main: StreakCount;
  byCategory: Partial<Record<GangCategory, StreakCount>>;
  /** วันที่ใช้บัตรตุยฟรีไปแล้ว (เก่า → ใหม่) */
  frozenDays: string[];
  /** วันที่ใช้บัตรของสัปดาห์นี้ (null = ยังเหลือ 1 ใบ) */
  freezeUsedThisWeek: string | null;
};

type Input = {
  done: CheckInHistory; // วันที่ "ทำแล้ว" แยกตามหมวด
  joinedAt: string; // วันที่เริ่มใช้ (ก่อนหน้านี้ไม่นับ)
  today: string; // วันนี้ตามเวลาไทย
};

export function computeStreaks({ done, joinedAt, today }: Input): StreakSummary {
  const categories = Object.keys(done) as GangCategory[];
  const doneSets = new Map(categories.map((c) => [c, new Set(done[c] ?? [])]));

  // เริ่มนับจากวันแรกที่มีข้อมูล (วันสมัคร หรือวันที่ทำครั้งแรก ถ้าเก่ากว่า — เช่น ข้อมูลตัวอย่าง)
  let start = joinedAt;
  for (const set of doneSets.values()) for (const d of set) if (d < start) start = d;
  if (start > today) start = today;

  let mainCur = 0;
  let mainBest = 0;
  const catCur = new Map<GangCategory, number>(categories.map((c) => [c, 0]));
  const catBest = new Map<GangCategory, number>(categories.map((c) => [c, 0]));
  const frozenDays: string[] = [];
  const weeksUsed = new Set<string>();

  for (let d = start; d <= today; d = addDaysISO(d, 1)) {
    const doneCats = categories.filter((c) => doneSets.get(c)!.has(d));
    const isPast = d < today;

    if (isPast) {
      // จะมี streak ไหนขาดวันนี้ไหม → ใช้บัตรตุยฟรี (ถ้าสัปดาห์นี้ยังไม่ใช้)
      const mainBreaks = doneCats.length === 0 && mainCur > 0;
      const catBreaks = categories.some((c) => !doneCats.includes(c) && catCur.get(c)! > 0);
      const week = weekStartISO(d);
      if ((mainBreaks || catBreaks) && !weeksUsed.has(week)) {
        weeksUsed.add(week);
        frozenDays.push(d);
        // วันที่ใช้บัตร: ไม่มีอะไรขาด แต่หมวดที่ทำจริงยังบวกตามปกติ
        if (doneCats.length > 0) mainCur += 1;
        for (const c of doneCats) catCur.set(c, catCur.get(c)! + 1);
      } else {
        mainCur = doneCats.length > 0 ? mainCur + 1 : 0;
        for (const c of categories) catCur.set(c, doneCats.includes(c) ? catCur.get(c)! + 1 : 0);
      }
    } else {
      // วันนี้: ทำแล้วค่อยบวก · ยังไม่ทำ = คงเลขถึงเมื่อวาน (ยังไม่ขาด)
      if (doneCats.length > 0) mainCur += 1;
      for (const c of doneCats) catCur.set(c, catCur.get(c)! + 1);
    }

    mainBest = Math.max(mainBest, mainCur);
    for (const c of categories) catBest.set(c, Math.max(catBest.get(c)!, catCur.get(c)!));
  }

  const byCategory: Partial<Record<GangCategory, StreakCount>> = {};
  for (const c of categories) byCategory[c] = { current: catCur.get(c)!, best: catBest.get(c)! };
  const thisWeek = weekStartISO(today);

  return {
    main: { current: mainCur, best: mainBest },
    byCategory,
    frozenDays,
    freezeUsedThisWeek: frozenDays.find((d) => weekStartISO(d) === thisWeek) ?? null,
  };
}
