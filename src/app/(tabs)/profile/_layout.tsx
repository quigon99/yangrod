import { Stack } from 'expo-router';

import { colors } from '@/theme';

// Stack ซ้อนในแท็บโปรไฟล์: หน้าโปรไฟล์ → Streak / ตั้งค่า
// อยู่ในแท็บจึงยังมี tab bar (ไฮไลต์โปรไฟล์) และปัดขอบจอซ้ายเพื่อย้อนกลับได้แบบ iOS
export default function ProfileStackLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="streak" />
      <Stack.Screen name="settings" />
    </Stack>
  );
}
