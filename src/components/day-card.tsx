import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { colors } from '@/theme';

// การ์ด "วันนี้ฉัน..." ตาม design/Card.dc.html
// ขนาดตั้งต้น 300×480 — ส่ง width มาแล้วทุกอย่างในการ์ดย่อ/ขยายตามสัดส่วน

export const CARD_BASE_WIDTH = 300;
export const CARD_BASE_HEIGHT = 480;
export const CARD_RATIO = CARD_BASE_WIDTH / CARD_BASE_HEIGHT;

type Props = {
  width: number;
  line: string;
  dayNumber: number;
  level: number;
  handle: string;
  photoUri?: string | null; // มีรูป → การ์ดแบบรูป (รูปครอป 5:8 แล้ว เท่าการ์ดพอดี) · ไม่มี → การ์ดพื้นสีเขียว
};

export function DayCard({ width, line, dayNumber, level, handle, photoUri }: Props) {
  const s = width / CARD_BASE_WIDTH; // ตัวคูณขนาด
  const height = width / CARD_RATIO;
  const n = (v: number) => Math.round(v * s * 10) / 10;

  const dayTag = (
    <View style={[styles.dayTag, { paddingHorizontal: n(12), paddingVertical: n(5) }]}>
      <AppText size={n(13)} weight="semibold" color={colors.lime}>
        วันที่ {dayNumber} · Lv.{level}
      </AppText>
    </View>
  );

  if (photoUri) {
    return (
      <View style={[styles.card, { width, height, borderRadius: n(28), backgroundColor: colors.surface }]}>
        <Image source={{ uri: photoUri }} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityIgnoresInvertColors />
        <View style={{ position: 'absolute', top: n(16), left: n(16) }}>{dayTag}</View>
        <View style={{ position: 'absolute', left: n(16), right: n(16), bottom: n(16), gap: n(8), alignItems: 'flex-start' }}>
          <View style={{ backgroundColor: colors.lime, borderRadius: n(14), paddingHorizontal: n(14), paddingVertical: n(10) }}>
            <AppText size={n(24)} weight="extrabold" color={colors.bg} style={{ lineHeight: n(31) }}>
              {line}
            </AppText>
          </View>
          <View style={styles.footerRow}>
            <View style={[styles.glassPill, { paddingHorizontal: n(10), paddingVertical: n(3) }]}>
              <AppText size={n(13)} weight="semibold">@{handle}</AppText>
            </View>
            <View style={[styles.glassPill, { paddingHorizontal: n(10), paddingVertical: n(3) }]}>
              <AppText size={n(13)} weight="extrabold">ยังรอด</AppText>
            </View>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.card,
        {
          width,
          height,
          borderRadius: n(28),
          backgroundColor: colors.lime,
          paddingHorizontal: n(26),
          paddingVertical: n(28),
          justifyContent: 'space-between',
        },
      ]}>
      <View style={{ alignSelf: 'flex-start' }}>{dayTag}</View>
      <View style={{ gap: n(8) }}>
        <AppText size={n(16)} weight="medium" color={colors.bg}>วันนี้ฉัน...</AppText>
        <AppText size={n(32)} weight="extrabold" color={colors.bg} style={{ lineHeight: n(40) }}>
          {line}
        </AppText>
      </View>
      {/* ตัวอักษรคนละขนาด (13 กับ 17) → จัดตามเส้นฐานตัวอักษร ให้ @handle กับ "ยังรอด" อยู่บรรทัดเดียวกัน */}
      <View style={[styles.footerRow, { alignItems: 'baseline' }]}>
        <AppText size={n(13)} weight="semibold" color={colors.bg}>@{handle}</AppText>
        <AppText size={n(17)} weight="extrabold" color={colors.bg}>ยังรอด</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { overflow: 'hidden' },
  dayTag: { backgroundColor: colors.bg, borderRadius: 999 },
  footerRow: { alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'space-between' },
  glassPill: { backgroundColor: 'rgba(14,14,16,0.6)', borderRadius: 999 },
});
