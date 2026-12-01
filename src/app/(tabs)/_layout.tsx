import { TopTabs } from 'expo-router/js-top-tabs';
import { getFocusedRouteNameFromRoute } from 'expo-router/react-navigation';
import { useEffect } from 'react';
import { Dimensions, Platform, View, type ViewStyle } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { TabBar } from '@/components/tab-bar';
import { colors } from '@/theme';

// แท็บหลัก 4 แท็บ ปัดซ้าย/ขวาเปลี่ยนแท็บได้ (Material Top Tabs ของ expo-router + react-native-pager-view)
// ใช้ TopTabs ของ expo-router เอง (expo-router SDK 58 รวม react-navigation ไว้ข้างในแล้ว —
// ห้ามติดตั้ง @react-navigation/* แยก เพราะจะมี navigation context 2 ชุดชนกัน)
// แถบอยู่ด้านล่างและเป็นแถบลอยของเราเอง (components/tab-bar.tsx)

/**
 * ความกว้างของแต่ละหน้า (page) ต้องมาจากแหล่งเดียวกับระยะเลื่อนของ pager
 * - pager-view 9 บน iOS (SwiftUI) วางหน้าและ snap ตามความกว้าง native ของ pager เอง
 * - react-native-tab-view ใส่ `width: layout.width` ที่วัดจาก JS onLayout แยกต่างหาก (เริ่มที่ 0)
 *   ถ้าสองค่านี้ไม่ตรงกัน หน้าจะเลื่อนเลยแล้วค้าง (หน้าแก๊งเบี้ยวซ้าย ~75pt บน iPhone 16 Pro Max)
 * → บนมือถือให้หน้ากว้าง 100% ของกล่อง absoluteFill ที่ pager-view ห่อไว้ (= ขนาด native ของ pager พอดี)
 *   เว็บไม่ใช้ เพราะ pager บนเว็บวางทุกหน้าเรียงแถวในกล่องเดียว 100% จะกลายเป็นกว้างทั้งแถว
 */
const NATIVE_PAGE_WIDTH: ViewStyle = Platform.OS === 'web' ? {} : { width: '100%' };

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

  return (
    <TopTabs
      tabBarPosition="bottom"
      tabBar={(props) => <TabBar {...props} />}
      // ให้หน้ามีความกว้างที่ถูกตั้งแต่ render แรก (ไม่ต้องรอ onLayout จาก 0)
      initialLayout={{ width: Dimensions.get('window').width, height: Dimensions.get('window').height }}
      style={{ backgroundColor: colors.bg }}
      screenOptions={{
        lazy: true,
        lazyPlaceholder: LazyPlaceholder,
        sceneStyle: [{ backgroundColor: colors.bg }, NATIVE_PAGE_WIDTH],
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
