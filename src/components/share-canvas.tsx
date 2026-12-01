import { useImperativeHandle, useRef, type ComponentRef, type Ref } from 'react';
import { PixelRatio, Platform, StyleSheet, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { AppText } from '@/components/app-text';
import { DayCard } from '@/components/day-card';
import { canvasSize, captureOptionsSize, storyLayout, type ShareFormat } from '@/lib/share-image';
import { colors } from '@/theme';

// ผืนวาดที่ซ่อนไว้นอกจอ ใช้ถ่ายการ์ดเป็นภาพสำหรับแชร์ (react-native-view-shot)
// วาดไว้ตลอดเวลาที่หน้าการ์ดเปิด เพื่อให้รูปพื้นหลังโหลดเสร็จก่อนกดแชร์ (ถ่ายได้ทันที)
//
// ใช้: const canvas = useRef<ShareCanvasHandle>(null)
//      <ShareCanvas ref={canvas} {...การ์ด} />
//      const uri = await canvas.current?.renderShareImage('9:16')   // file:// ของ PNG

export type ShareCanvasHandle = {
  /** ถ่ายการ์ดเป็น PNG ตามรูปแบบ: '5:8' = การ์ดเปล่า 1080×1728 · '9:16' = 1080×1920 การ์ดอยู่กลาง + โลโก้ */
  renderShareImage: (format: ShareFormat) => Promise<string>;
};

type Props = {
  ref?: Ref<ShareCanvasHandle>;
  line: string;
  dayNumber: number;
  level: number;
  handle: string;
  photoUri?: string | null;
};

export function ShareCanvas({ ref, ...card }: Props) {
  const cardOnly = useRef<ComponentRef<typeof View>>(null);
  const story = useRef<ComponentRef<typeof View>>(null);

  useImperativeHandle(ref, () => ({
    renderShareImage: async (format) => {
      const target = format === '5:8' ? cardOnly.current : story.current;
      if (!target) throw new Error('share canvas not ready');
      return captureRef(target, {
        format: 'png',
        result: 'tmpfile',
        ...captureOptionsSize(format, Platform.OS, PixelRatio.get()),
      });
    },
  }));

  const plain = canvasSize('5:8');
  const tall = canvasSize('9:16');
  const layout = storyLayout();
  // พื้นหลังสีเดียวกับการ์ด: การ์ดพื้นสี = lime · การ์ดรูป = พื้นเข้มเท่าขอบการ์ดรูป
  const storyBg = card.photoUri ? colors.bg : colors.lime;
  const logoColor = card.photoUri ? colors.lime : colors.bg;

  return (
    <View style={styles.offscreen} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {/* 5:8 การ์ดเปล่า */}
      <View ref={cardOnly} collapsable={false} style={{ width: plain.width, height: plain.height }}>
        <DayCard width={plain.width} {...card} />
      </View>

      {/* 9:16 การ์ดอยู่กลาง + โลโก้ด้านล่าง */}
      <View ref={story} collapsable={false} style={{ width: tall.width, height: tall.height, backgroundColor: storyBg }}>
        <View style={{ position: 'absolute', top: layout.cardTop, left: (tall.width - layout.cardWidth) / 2 }}>
          <DayCard width={layout.cardWidth} {...card} />
        </View>
        <View style={[styles.logo, { bottom: layout.logoBottom }]}>
          <AppText size={18} weight="extrabold" color={logoColor} style={{ letterSpacing: -0.3 }}>
            ยังรอด
          </AppText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // อยู่นอกจอ (ไม่ใช้ opacity 0 เพราะภาพที่ถ่ายจะโปร่งใสตามไปด้วย)
  offscreen: { position: 'absolute', top: 0, left: -10000 },
  logo: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
});
