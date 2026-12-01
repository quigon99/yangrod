import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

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
  withPhoto: boolean; // ตอนนี้ใช้รูปตัวอย่าง — รูปจริงมาใน M2-3
};

export function DayCard({ width, line, dayNumber, level, handle, withPhoto }: Props) {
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

  if (withPhoto) {
    return (
      <View style={[styles.card, { width, height, borderRadius: n(28), backgroundColor: '#2F4A5E' }]}>
        <Svg width={width} height={height} viewBox="0 0 280 380" preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill}>
          <Rect width="280" height="380" fill="#2F4A5E" />
          <Circle cx="206" cy="92" r="34" fill="#E8C76A" />
          <Path d="M0 300 L70 200 L120 255 L180 170 L280 290 L280 380 L0 380 Z" fill="#1F3343" />
          <Path d="M0 330 L90 270 L160 320 L230 260 L280 300 L280 380 L0 380 Z" fill="#16252F" />
        </Svg>
        <View style={{ position: 'absolute', top: n(16), left: n(16) }}>{dayTag}</View>
        <View style={[styles.photoLabel, { top: n(18), right: n(16), paddingHorizontal: n(10), paddingVertical: n(4) }]}>
          <AppText size={n(12)}>รูปของคุณ</AppText>
        </View>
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
      <View style={[styles.footerRow, { alignItems: 'flex-end' }]}>
        <AppText size={n(13)} weight="semibold" color={colors.bg}>@{handle}</AppText>
        <AppText size={n(17)} weight="extrabold" color={colors.bg}>ยังรอด</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { overflow: 'hidden' },
  dayTag: { backgroundColor: colors.bg, borderRadius: 999 },
  photoLabel: { position: 'absolute', backgroundColor: 'rgba(14,14,16,0.55)', borderRadius: 999 },
  footerRow: { alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'space-between' },
  glassPill: { backgroundColor: 'rgba(14,14,16,0.6)', borderRadius: 999 },
});
