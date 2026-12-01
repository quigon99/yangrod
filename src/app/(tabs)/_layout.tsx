import { Tabs } from 'expo-router/tabs';

import { TabBar } from '@/components/tab-bar';

export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="gang" />
      <Tabs.Screen name="rank" />
      {/* โปรไฟล์มี Stack ซ้อนข้างใน (profile/_layout.tsx): index, streak, settings — tab bar อยู่ครบทุกหน้า */}
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
