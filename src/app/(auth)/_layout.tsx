import { Stack } from 'expo-router';

import { colors } from '@/theme';

// กลุ่มหน้าสมัคร/ล็อกอิน (ไม่มี tab bar): signup → profile-setup → เข้าแอป
export default function AuthLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Screen name="signup" />
      <Stack.Screen name="profile-setup" />
    </Stack>
  );
}
