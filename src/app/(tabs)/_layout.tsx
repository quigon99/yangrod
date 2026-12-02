import { Redirect } from 'expo-router';
import { TopTabs } from 'expo-router/js-top-tabs';
import { getFocusedRouteNameFromRoute } from 'expo-router/react-navigation';
import { useEffect } from 'react';
import { Dimensions, Platform, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { TabBar } from '@/components/tab-bar';
import { useReminderSync } from '@/lib/notifications';
import { useAppStore } from '@/store/app-store';
import { colors } from '@/theme';

// แท็บหลัก 4 แท็บ ปัดซ้าย/ขวาเปลี่ยนแท็บได้ (Material Top Tabs ของ expo-router + react-native-tab-view)
// - ใช้ TopTabs ของ expo-router เอง (expo-router SDK 58 รวม react-navigation ไว้ข้างในแล้ว —
//   ห้ามติดตั้ง @react-navigation/* แยก เพราะจะมี navigation context 2 ชุดชนกัน)
// - pager เป็นแบบ JS ทุกแพลตฟอร์ม (metro.config.js บังคับให้ใช้ Pager.js ของ tab-view แทน pager-view native)
//   ทุกหน้าเรียงเป็นแถวเดียวกว้าง layout.width และเลื่อนด้วย translateX = -index × layout.width จากตัวเลขเดียวกัน
//   → หน้าเลื่อนเลย/เบี้ยวไม่ได้ (pager-view 9 บน iOS เบี้ยว ~75pt และแก้ native ใน Expo Go ไม่ได้)
// - แถบอยู่ด้านล่างและเป็นแถบลอยของเราเอง (components/tab-bar.tsx)

/** หน้าว่างสีพื้นระหว่างที่หน้า lazy ยังไม่ render — กันจอขาววาบ */
function LazyPlaceholder() {
  return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
}

/**
 * เว็บเท่านั้น: เบราว์เซอร์ชอบเลื่อนกล่อง overflow:hidden ที่ห่อทุกแท็บ (กว้าง 4 จอ) ไปด้านข้างเอง
 * เวลามี focus ตกที่หน้าอื่น → ทั้งหน้าและแถบล่างเลื่อนเบี้ยว จึงดึงกลับเป็น 0 ทันที (iPhone/Android ไม่มีปัญหานี้)
 */
function useWebPagerScrollFix() {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const onScroll = (e: Event) => {
      const el = e.target;
      if (el instanceof HTMLElement && el.scrollLeft !== 0 && getComputedStyle(el).overflowX === 'hidden') {
        el.scrollLeft = 0;
      }
    };
    document.addEventListener('scroll', onScroll, true);
    return () => document.removeEventListener('scroll', onScroll, true);
  }, []);
}

export default function TabsLayout() {
  const reduceMotion = useReducedMotion();
  useWebPagerScrollFix();
  const consented = useAppStore((s) => s.profile.consentAt !== null);
  // แจ้งเตือน "ยังรอดอยู่ไหม?" ในเครื่อง (M2-6) — ออกจากระบบ/ยังไม่สมัคร = ยกเลิกทั้งหมด
  useReminderSync(consented);

  // ยังไม่ได้สมัคร/ยินยอม PDPA (ผู้ใช้ใหม่ หรือเพิ่งออกจากระบบ) → ไปหน้าสมัครก่อน
  if (!consented) return <Redirect href="/signup" />;

  return (
    <TopTabs
      tabBarPosition="bottom"
      tabBar={(props) => <TabBar {...props} />}
      // ให้ pager รู้ความกว้างจอตั้งแต่ render แรก → วางหน้าเรียงแถวถูกเลย ไม่ต้องรอ onLayout จาก 0
      initialLayout={{ width: Dimensions.get('window').width, height: Dimensions.get('window').height }}
      style={{ backgroundColor: colors.bg }}
      screenOptions={{
        // ไม่ lazy: หน้าแรกขึ้นก่อน แล้ว tab-view render แท็บที่เหลือต่อทันทีเบื้องหลัง (setTimeout 0)
        // → เปิดแท็บครั้งแรกไม่ต้องเห็นจอดำรอ render ~1 วิ (ของเดิม lazy: true)
        // placeholder ยังใช้อยู่ช่วงสั้น ๆ ก่อนแท็บเบื้องหลัง render เสร็จ
        lazy: false,
        lazyPlaceholder: LazyPlaceholder,
        sceneStyle: { backgroundColor: colors.bg },
        // แตะแท็บ = เลื่อนหน้าแบบ animate · เปิด Reduce Motion = สลับทันที (แต่ยังปัดได้)
        animationEnabled: !reduceMotion,
      }}>
      <TopTabs.Screen name="index" />
      <TopTabs.Screen name="gang" />
      <TopTabs.Screen name="rank" />
      {/* โปรไฟล์มี Stack ซ้อนข้างใน (profile/_layout.tsx): index, streak, settings
          อยู่หน้าย่อยเมื่อไร ปิดการปัดเปลี่ยนแท็บ เพื่อไม่ให้ชนกับการปัดขอบซ้ายย้อนกลับของ iOS */}
      <TopTabs.Screen
        name="profile"
        options={({ route }) => ({ swipeEnabled: (getFocusedRouteNameFromRoute(route) ?? 'index') === 'index' })}
      />
    </TopTabs>
  );
}
