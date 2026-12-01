import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText } from '@/components/app-text';
import type { Badge } from '@/lib/badges';
import { colors } from '@/theme';

// grid Badge 3 คอลัมน์ ใช้ร่วมกันในหน้าโปรไฟล์ (size="sm") และหน้า Streak (size="md")

const COLUMNS = 3;
const GAP = 12;
const SCREEN_PADDING = 24; // padding ซ้าย-ขวาของหน้าที่วาง grid นี้

const SIZES = {
  sm: { circle: 44, mark: 14, radius: 16, padV: 12, padH: 6, gap: 6, lineHeight: 16 },
  md: { circle: 48, mark: 15, radius: 18, padV: 14, padH: 8, gap: 8, lineHeight: 16 },
} as const;

export function BadgeGrid({ items, size = 'md' }: { items: Badge[]; size?: keyof typeof SIZES }) {
  const { width } = useWindowDimensions();
  const s = SIZES[size];
  const itemWidth = Math.floor((width - SCREEN_PADDING * 2 - GAP * (COLUMNS - 1)) / COLUMNS);

  return (
    <View style={styles.grid}>
      {items.map((b) => (
        <View
          key={b.id}
          style={[
            styles.item,
            {
              width: itemWidth,
              borderRadius: s.radius,
              paddingVertical: s.padV,
              paddingHorizontal: s.padH,
              gap: s.gap,
              opacity: b.earned ? 1 : 0.6,
            },
          ]}
          accessibilityLabel={`${b.name}${b.earned ? '' : ' (ยังไม่ได้)'}`}>
          <View
            style={[
              styles.circle,
              {
                width: s.circle,
                height: s.circle,
                borderRadius: s.circle / 2,
                backgroundColor: b.earned ? colors.lime : colors.border,
              },
            ]}>
            <AppText size={s.mark} weight="extrabold" color={b.earned ? colors.bg : '#6E6E76'}>
              {b.mark}
            </AppText>
          </View>
          <AppText size={12} style={{ textAlign: 'center', lineHeight: s.lineHeight }}>
            {b.name}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  item: { backgroundColor: colors.surface, alignItems: 'center' },
  circle: { alignItems: 'center', justifyContent: 'center' },
});
