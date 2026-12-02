// ชื่อจาก Sign in with Apple — ฟังก์ชันล้วน ทดสอบด้วย jest ได้

type AppleName = { givenName?: string | null; familyName?: string | null; nickname?: string | null } | null | undefined;

const NAME_MAX = 30; // เท่ากับช่องชื่อในหน้ายืนยันโปรไฟล์

/** ชื่อที่จะโชว์ในแก๊ง: ชื่อเล่น → ชื่อจริง → นามสกุล (Apple ส่งมาเฉพาะล็อกอินครั้งแรก ไม่มี = '') */
export function appleDisplayName(name: AppleName): string {
  const pick = [name?.nickname, name?.givenName, name?.familyName].map((s) => s?.trim()).find((s) => s);
  return Array.from(pick ?? '').slice(0, NAME_MAX).join('');
}
