import { ScrollView, StyleSheet, type ScrollViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Stagger } from '@/components/motion';
import { useTabBarSpace } from '@/components/tab-bar';
import { colors } from '@/theme';

/** ระยะห่างระหว่างเนื้อหาชิ้นสุดท้ายกับ tab bar (เท่ากับ margin-top 12px ใน design) */
const GAP_ABOVE_TAB_BAR = 12;

/**
 * กรอบหน้าจอสำหรับหน้าที่มี tab bar: เลื่อนได้, ไม่โชว์ scroll bar,
 * และเว้นที่ด้านล่างเท่ากับความสูง tab bar พอดี เนื้อหาชิ้นสุดท้ายจึงไม่โดนบัง
 */
export function TabScreenScroll({ contentContainerStyle, children, ...rest }: ScrollViewProps) {
  const tabBarSpace = useTabBarSpace();
  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[contentContainerStyle, { paddingBottom: tabBarSpace + GAP_ABOVE_TAB_BAR }]}
        {...rest}>
        {/* เนื้อหาแต่ละชิ้นเลื่อนขึ้นทีละส่วน ห่างกัน 60ms (ปิดเองเมื่อเปิด Reduce Motion) */}
        <Stagger>{children}</Stagger>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
});
