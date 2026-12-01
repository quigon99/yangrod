import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { colors, radius } from '@/theme';

/** หน้าชั่วคราว — จะทำตาม design ในงานถัดไปของ Milestone 1 */
export function PlaceholderScreen({ title, closable = false }: { title: string; closable?: boolean }) {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.center}>
        <AppText size={24} weight="extrabold">{title}</AppText>
        <AppText color={colors.textMuted}>กำลังสร้าง…</AppText>
      </View>
      {closable && (
        <Pressable onPress={() => router.back()} style={styles.close} accessibilityRole="button">
          <AppText weight="semibold">ปิด</AppText>
        </Pressable>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, padding: 24 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  close: {
    minHeight: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
