import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { ChevronLeftIcon } from '@/components/icons';
import { colors } from '@/theme';

/**
 * ปุ่มกลับวงกลมมุมซ้ายบน (44pt) — ถ้าเปิดหน้านี้ตรง ๆ ไม่มีหน้าก่อนหน้า ให้ไป `fallback` แทน
 * ส่ง `onPress` เพื่อกำหนดปลายทางเอง (เช่น หน้าสะสมโหมดฉลอง → กลับหน้าวันนี้)
 */
export function BackButton({ fallback, onPress }: { fallback: Href; onPress?: () => void }) {
  const goBack = () => {
    if (onPress) onPress();
    else if (router.canGoBack()) router.back();
    else router.replace(fallback);
  };
  return (
    <Pressable onPress={goBack} style={styles.button} accessibilityRole="button" accessibilityLabel="กลับ">
      <ChevronLeftIcon size={22} color={colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
