import * as Haptics from 'expo-haptics';
import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { AppText } from '@/components/app-text';
import { EASE_IN_OUT, EASE_OUT, useMotionOk } from '@/components/motion';
import { xpToNextLevel } from '@/lib/game';
import { colors, radius } from '@/theme';

// ชิ้นส่วน animation ฉลองหลังกดรอด (ย้ายมาจากหน้า /survived เดิม — design/Survived.dc.html ยังเก็บไว้อ้างอิง)
// ใช้ในหน้าวันนี้ (ประกายรอบปุ่ม) และหน้าสะสมโหมดฉลอง · Reduce Motion = แสดงค่าสุดท้ายทันที · ห้าม .value

/** จังหวะเวลา (ms นับจากเปิดหน้าสะสมโหมดฉลอง) */
export const CELEBRATE = {
  sparks: 300,
  flipDelay: 600,
  flipDuration: 450,
  todayPop: 1100, // จุด "วันนี้" เด้งเป็นสีหลังเลขพลิกเสร็จ
  chip1: 1200,
  chip2: 1320,
  xpBarDelay: 1400,
  xpBarDuration: 800,
  levelUpAt: 2400, // animation จบ → เด้งหน้า LevelUp (ถ้าขึ้นเลเวล)
  levelUpAtReduced: 800,
} as const;

const SPARK_COLORS = [colors.coral, colors.lime, '#FFD3C4', colors.text];

// ─── ประกายกระจายจากจุดกึ่งกลาง ─────────────────────────────

function Spark({ color, dx, dy, from, size, delay, duration }: {
  color: string; dx: number; dy: number; from: number; size: number; delay: number; duration: number;
}) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.set(withDelay(delay, withTiming(1, { duration, easing: EASE_OUT })));
    return () => cancelAnimation(p);
  }, [p, delay, duration]);
  const animated = useAnimatedStyle(() => {
    const v = p.get();
    const d = from + (1 - from) * v; // เริ่มที่ระยะ from (สัดส่วน) ออกไปถึงปลาย
    return {
      opacity: v === 0 ? 0 : v < 0.2 ? v / 0.2 : 1 - (v - 0.2) / 0.8,
      transform: [{ translateX: dx * d }, { translateY: dy * d }, { scale: 0.4 + 0.6 * v }],
    };
  });
  return (
    <Animated.View
      style={[{ position: 'absolute', width: size, height: size, borderRadius: size / 2, backgroundColor: color, marginLeft: -size / 2, marginTop: -size / 2 }, animated]}
    />
  );
}

/**
 * ประกาย `count` จุดกระจายออกเป็นวงจากกึ่งกลางของ View แม่ (วางเป็น absolute ทับ ไม่กินที่)
 * Reduce Motion → ไม่แสดง
 */
export function Sparks({
  radius: r,
  count = 10,
  size = 8,
  from = 0,
  delay = 0,
  duration = 900,
}: {
  radius: number;
  count?: number;
  size?: number;
  /** ระยะเริ่ม (0 = กลาง, 0.7 = เริ่มที่ 70% ของรัศมี) */
  from?: number;
  delay?: number;
  duration?: number;
}) {
  const motionOk = useMotionOk();
  if (!motionOk) return null;
  return (
    <View pointerEvents="none" style={styles.sparksOrigin}>
      {Array.from({ length: count }, (_, k) => {
        const a = (k / count) * Math.PI * 2;
        const dist = r * (1 + (k % 3) * 0.17);
        return (
          <Spark
            key={k}
            color={SPARK_COLORS[k % SPARK_COLORS.length]}
            dx={Math.round(Math.cos(a) * dist)}
            dy={Math.round(Math.sin(a) * dist)}
            from={from}
            size={size}
            delay={delay}
            duration={duration}
          />
        );
      })}
    </View>
  );
}

// ─── ตัวเลข streak พลิก (เก่าเลื่อนขึ้นหาย ใหม่เลื่อนขึ้นแทน) ────────────

export function StreakFlip({
  from,
  to,
  size,
  lineHeight,
  color = colors.text,
}: {
  from: number;
  to: number;
  size: number;
  lineHeight: number;
  color?: string;
}) {
  const motionOk = useMotionOk();
  const flips = from !== to;
  const p = useSharedValue(motionOk && flips ? 0 : 1);

  useEffect(() => {
    // สั่นแบบ "สำเร็จ" ตอนเลขพลิก (Reduce Motion / เลขไม่เปลี่ยน = สั่นทันที)
    const animate = motionOk && flips;
    const timer = setTimeout(() => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }, animate ? CELEBRATE.flipDelay : 0);
    if (animate) {
      p.set(withDelay(CELEBRATE.flipDelay, withTiming(1, { duration: CELEBRATE.flipDuration, easing: EASE_IN_OUT })));
    } else {
      p.set(1);
    }
    return () => {
      clearTimeout(timer);
      cancelAnimation(p);
    };
  }, [motionOk, flips, p]);

  const oldStyle = useAnimatedStyle(() => ({
    opacity: 1 - p.get(),
    transform: [{ translateY: -lineHeight * p.get() }],
  }));
  const newStyle = useAnimatedStyle(() => ({
    opacity: p.get(),
    transform: [{ translateY: lineHeight * (1 - p.get()) }],
  }));

  return (
    <View style={{ height: lineHeight, overflow: 'hidden' }}>
      {/* เลขใหม่อยู่ในเลย์เอาต์ (กำหนดความกว้าง) · เลขเก่าวางทับแล้วเลื่อนขึ้นหายไป */}
      <Animated.View style={newStyle}>
        <AppText size={size} weight="extrabold" color={color} style={{ lineHeight }}>{to}</AppText>
      </Animated.View>
      {flips && (
        <Animated.View style={[styles.oldNumber, oldStyle]}>
          <AppText size={size} weight="extrabold" style={{ lineHeight }}>{from}</AppText>
        </Animated.View>
      )}
    </View>
  );
}

// ─── แถบ XP เติมจากค่าเดิม → ค่าใหม่ ──────────────────────

export function XpBar({
  fromLevel,
  fromXp,
  level,
  xp,
  delay = CELEBRATE.xpBarDelay,
  duration = CELEBRATE.xpBarDuration,
}: {
  fromLevel: number;
  fromXp: number;
  level: number;
  xp: number;
  delay?: number;
  duration?: number;
}) {
  const motionOk = useMotionOk();
  const need = xpToNextLevel(level);
  const toFraction = Math.min(1, xp / need);
  // ขึ้นเลเวล → เริ่มเติมจาก 0 ของเลเวลใหม่ · ไม่ขึ้น → เริ่มจาก XP เดิม
  const fromFraction = level > fromLevel ? 0 : Math.min(1, fromXp / need);
  const p = useSharedValue(motionOk ? 0 : 1);

  useEffect(() => {
    if (!motionOk) {
      p.set(1);
      return;
    }
    p.set(withDelay(delay, withTiming(1, { duration, easing: EASE_OUT })));
    return () => cancelAnimation(p);
  }, [motionOk, p, delay, duration]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${(fromFraction + (toFraction - fromFraction) * p.get()) * 100}%`,
  }));

  return (
    <View style={{ gap: 6 }}>
      <View style={styles.barTrack}>
        <Animated.View style={[styles.barFill, fillStyle]} />
      </View>
      <View style={styles.rowBetween}>
        <AppText size={13} color={colors.textMuted}>Lv.{level} · {xp} / {need} XP</AppText>
        <AppText size={13} color={colors.textMuted}>อีก {need - xp} XP ถึง Lv.{level + 1}</AppText>
      </View>
    </View>
  );
}

/** เครื่องหมายถูก */
export function CheckMark({ size = 18, color = colors.bg, strokeWidth = 3, style }: {
  size?: number; color?: string; strokeWidth?: number; style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={style}>
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M5 12.5l4.5 4.5L19 7.5" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  // จุดกึ่งกลางของ View แม่ — ประกายแต่ละจุดเลื่อนออกจากตรงนี้
  sparksOrigin: { position: 'absolute', left: '50%', top: '50%', width: 0, height: 0 },
  oldNumber: { position: 'absolute', top: 0, right: 0 },
  barTrack: { height: 10, borderRadius: radius.pill, backgroundColor: '#2A2A31', overflow: 'hidden' },
  barFill: { height: 10, borderRadius: radius.pill, backgroundColor: colors.lime },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between' },
});
