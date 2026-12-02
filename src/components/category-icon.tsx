import { PulseIcon, RunIcon, WakeIcon } from '@/components/icons';
import { roastLevels, type GangCategory, type RoastLevel } from '@/data/content';

/** ไอคอนประจำหมวด — ใช้ร่วมกันทุกหน้า (แก๊ง, สร้างแก๊ง, ...) */
export const CATEGORY_ICON: Record<GangCategory, typeof RunIcon> = {
  alive: PulseIcon,
  run: RunIcon,
  wake: WakeIcon,
};

/** สีประจำหมวด (ตารางรายเดือนในหน้า Streak) */
export const CATEGORY_COLOR: Record<GangCategory, string> = {
  alive: '#C6F432',
  run: '#7CC4FF',
  wake: '#FFD166',
};

/** พื้นไอคอนหมวด (กล่องมุมมนในการ์ดหมวดหน้าแรก) */
export const CATEGORY_TINT: Record<GangCategory, string> = {
  alive: '#1C2410',
  run: '#14273A',
  wake: '#3A2F12',
};

/** ชื่อระดับมุกภาษาไทย เช่น 'funny' → 'ฮา' */
export function roastLevelName(level: RoastLevel): string {
  return roastLevels.find((l) => l.id === level)?.name ?? '';
}
