import { Tabs } from 'expo-router/tabs';

import { TabBar } from '@/components/tab-bar';

export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="gang" />
      <Tabs.Screen name="rank" />
      <Tabs.Screen name="profile" />
      {/* หน้าย่อยของโปรไฟล์: มี tab bar แต่ TabBar ไม่วาดปุ่มให้ (ไฮไลต์ "โปรไฟล์" แทน)
          ห้ามใส่ href: null — ใน SDK 58 จะ redirect ออกจากหน้านี้ทันที */}
      <Tabs.Screen name="streak" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}
