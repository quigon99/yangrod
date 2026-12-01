import { colors } from '@/theme';

// ช่องทางล็อกอิน (M1: ยังเป็นปุ่มจำลอง — M3 จะต่อ Supabase Auth จริง)

export type AuthProvider = 'line' | 'apple' | 'facebook' | 'google';

export const AUTH_PROVIDERS: Record<
  AuthProvider,
  { name: string; hasPhoto: boolean; badge?: { letter: string; bg: string; fg: string } }
> = {
  line: { name: 'LINE', hasPhoto: true, badge: { letter: 'L', bg: colors.line, fg: '#FFFFFF' } },
  apple: { name: 'Apple', hasPhoto: false }, // Apple ไม่ส่งรูปโปรไฟล์มาให้
  facebook: { name: 'Facebook', hasPhoto: true, badge: { letter: 'f', bg: colors.facebook, fg: '#FFFFFF' } },
  google: { name: 'Google', hasPhoto: true, badge: { letter: 'G', bg: colors.text, fg: colors.bg } },
};

export function isAuthProvider(value: unknown): value is AuthProvider {
  return typeof value === 'string' && value in AUTH_PROVIDERS;
}
