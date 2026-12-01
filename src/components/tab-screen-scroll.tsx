import { ScrollView, StyleSheet, type ScrollViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTabBarHeight } from '@/components/tab-bar';
import { colors } from '@/theme';

/** ระยะห่างระหว่างเนื้อหาชิ้นสุดท้ายกับ tab bar (เท่ากับ margin-top 12px ใน design) */
const GAP_ABOVE_TAB_BAR = 12;

/**
 * กรอบหน้าจอสำหรับหน้าที่มี tab bar: เลื่อนได้, ไม่โชว์ scroll bar,
 * และเว้นที่ด้านล่างเท่ากับความสูง tab bar พอดี เนื้อหาชิ้นสุดท้ายจึงไม่โดนบัง
 */
export function TabScreenScroll({ contentContainerStyle, children, ...rest }: ScrollViewProps) {
  const tabBarHeight = useTabBarHeight();
  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[contentContainerStyle, { paddingBottom: tabBarHeight + GAP_ABOVE_TAB_BAR }]}
        {...rest}>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
});
