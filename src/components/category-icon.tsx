import { PulseIcon, RunIcon, WakeIcon } from '@/components/icons';
import { roastLevels, type GangCategory, type RoastLevel } from '@/data/content';

/** ไอคอนประจำหมวด — ใช้ร่วมกันทุกหน้า (แก๊ง, สร้างแก๊ง, ...) */
export const CATEGORY_ICON: Record<GangCategory, typeof RunIcon> = {
  alive: PulseIcon,
  run: RunIcon,
  wake: WakeIcon,
};

/** ชื่อระดับมุกภาษาไทย เช่น 'funny' → 'ฮา' */
export function roastLevelName(level: RoastLevel): string {
  return roastLevels.find((l) => l.id === level)?.name ?? '';
}
