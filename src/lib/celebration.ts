import type { GangCategory } from '@/data/content';
import type { CheckInResult } from '@/lib/checkin';

// ข้อมูล "โหมดฉลอง" ของหน้าสะสม (/profile/streak?celebrate=1&...) — ส่งผล checkIn จริงผ่าน URL params
// หน้าวันนี้สร้างด้วย celebrationParams() · หน้าสะสมอ่านกลับด้วย parseCelebration()

export type Celebration = {
  category: GangCategory;
  fromStreak: number;
  streak: number;
  baseXp: number;
  bonus: number;
  fromLevel: number;
  level: number;
  fromXp: number;
  xp: number;
};

const KEYS = ['fromStreak', 'streak', 'baseXp', 'bonus', 'fromLevel', 'level', 'fromXp', 'xp'] as const;

export type CelebrationParams = { celebrate: '1'; category: string } & Record<(typeof KEYS)[number], string>;

/** ผลกดรอดสำเร็จ → params สำหรับเปิดหน้าสะสมโหมดฉลอง */
export function celebrationParams(
  result: Extract<CheckInResult, { status: 'ok' }>,
  category: GangCategory,
): CelebrationParams {
  const params = { celebrate: '1', category } as CelebrationParams;
  for (const key of KEYS) params[key] = String(result[key]);
  return params;
}

/** อ่าน params กลับ — ไม่ใช่โหมดฉลอง หรือค่าไม่ครบ/ไม่ใช่ตัวเลข → null (แสดงหน้าสะสมแบบปกติ) */
export function parseCelebration(params: Record<string, string | string[] | undefined>): Celebration | null {
  if (params.celebrate !== '1') return null;
  if (typeof params.category !== 'string' || params.category === '') return null;
  const out = { category: params.category as GangCategory } as Celebration;
  for (const key of KEYS) {
    const raw = params[key];
    const n = typeof raw === 'string' && raw !== '' ? Number(raw) : NaN;
    if (!Number.isFinite(n) || n < 0) return null;
    out[key] = n;
  }
  return out;
}
