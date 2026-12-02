import { Children, useEffect, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

// ชิ้นส่วน animation ที่ใช้ร่วมกันทุกหน้า (ตาม keyframes ใน design/*.dc.html)
// - เคารพ Reduce Motion ของเครื่องทุกตัว: เปิดอยู่ → แสดงสภาพสุดท้ายทันที ไม่มีการเคลื่อนไหว
// - โปรเจกต์เปิด React Compiler → shared value ใช้ .get()/.set() เท่านั้น (ห้าม .value)

/** cubic-bezier(.2,.8,.2,1) — เส้นโค้งหลักของ design (ออกเร็ว เข้าช้า) */
export const EASE_OUT = Easing.bezier(0.2, 0.8, 0.2, 1);
/** ease-in-out สำหรับ animation วนซ้ำ */
export const EASE_IN_OUT = Easing.inOut(Easing.ease);

/** ระยะห่างระหว่างชิ้นที่เลื่อนขึ้นทีละส่วน */
export const STAGGER_MS = 60;

/** true = เล่น animation ได้ (เครื่องไม่ได้เปิด Reduce Motion) */
export function useMotionOk() {
  return !useReducedMotion();
}

// ─── เลื่อนขึ้น + ค่อย ๆ ชัด (rise) ─────────────────────────

type RiseProps = {
  /** ลำดับในหน้า — ดีเลย์ = index × 60ms */
  index?: number;
  /** ดีเลย์เพิ่ม (ms) */
  delay?: number;
  /** ระยะเลื่อนเริ่มต้น (design ใช้ 16–18) */
  distance?: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/** เนื้อหาเลื่อนขึ้นจากด้านล่างพร้อมจางเข้า (keyframe "rise" ใน design) เล่นครั้งเดียวตอนแสดงครั้งแรก */
export function Rise({ index = 0, delay = 0, distance = 16, style, children }: RiseProps) {
  const motionOk = useMotionOk();
  const progress = useSharedValue(motionOk ? 0 : 1);

  useEffect(() => {
    if (!motionOk) {
      progress.set(1);
      return;
    }
    progress.set(withDelay(delay + index * STAGGER_MS, withTiming(1, { duration: 500, easing: EASE_OUT })));
    return () => cancelAnimation(progress);
  }, [motionOk, delay, index, progress]);

  const animated = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [{ translateY: (1 - progress.get()) * distance }],
  }));

  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}

/** ห่อลูกแต่ละชิ้นด้วย Rise เรียงดีเลย์ 0, 60, 120ms … (ข้ามลูกที่เป็น null/false) */
export function Stagger({ children, startIndex = 0, delay = 0 }: { children: ReactNode; startIndex?: number; delay?: number }) {
  return (
    <>
      {Children.toArray(children).map((child, i) => (
        <Rise key={(child as { key?: string }).key ?? i} index={startIndex + i} delay={delay}>
          {child}
        </Rise>
      ))}
    </>
  );
}

// ─── เด้งเข้า (pop) ─────────────────────────────────────

/** ขยายจาก 0.5 → 1.08 → 1 พร้อมจางเข้า (keyframe "pop") */
export function Pop({
  delay = 0,
  duration = 550,
  from = 0.5,
  style,
  children,
}: {
  delay?: number;
  duration?: number;
  from?: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const motionOk = useMotionOk();
  const progress = useSharedValue(motionOk ? 0 : 1);

  useEffect(() => {
    if (!motionOk) {
      progress.set(1);
      return;
    }
    progress.set(withDelay(delay, withTiming(1, { duration, easing: EASE_OUT })));
    return () => cancelAnimation(progress);
  }, [motionOk, delay, duration, progress]);

  const animated = useAnimatedStyle(() => {
    const p = progress.get();
    // 0 → 0.7: from → 1.08, 0.7 → 1: 1.08 → 1
    const scale = p < 0.7 ? from + (1.08 - from) * (p / 0.7) : 1.08 - 0.08 * ((p - 0.7) / 0.3);
    return { opacity: Math.min(1, p / 0.7), transform: [{ scale }] };
  });

  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}

// ─── เต้นช้า ๆ (beat) ───────────────────────────────────

/** ขยาย-หดวนไม่รู้จบ (keyframe "beat") */
export function Beat({
  scale = 1.035,
  period = 2400,
  delay = 0,
  style,
  children,
}: {
  scale?: number;
  period?: number;
  delay?: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const motionOk = useMotionOk();
  const s = useSharedValue(1);

  useEffect(() => {
    if (!motionOk) {
      s.set(1);
      return;
    }
    const half = { duration: period / 2, easing: EASE_IN_OUT };
    s.set(withDelay(delay, withRepeat(withSequence(withTiming(scale, half), withTiming(1, half)), -1)));
    return () => cancelAnimation(s);
  }, [motionOk, scale, period, delay, s]);

  const animated = useAnimatedStyle(() => ({ transform: [{ scale: s.get() }] }));
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}

// ─── วงแหวนกระจาย (ring) ────────────────────────────────

/** วงกลมขยายออกแล้วจางหาย วนซ้ำ (keyframe "ring") — วางแบบ absolute หลังปุ่ม */
export function PulseRing({
  size,
  color,
  delay = 0,
  period = 2400,
  maxScale = 1.32,
  startOpacity = 0.55,
  style,
}: {
  size: number;
  color: string;
  delay?: number;
  period?: number;
  maxScale?: number;
  startOpacity?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const motionOk = useMotionOk();
  const progress = useSharedValue(0);

  useEffect(() => {
    if (!motionOk) return;
    progress.set(
      withDelay(delay, withRepeat(withSequence(withTiming(0, { duration: 0 }), withTiming(1, { duration: period, easing: Easing.out(Easing.ease) })), -1)),
    );
    return () => cancelAnimation(progress);
  }, [motionOk, delay, period, progress]);

  const animated = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      // ยังไม่เริ่ม (p = 0 ก่อนดีเลย์) → มองไม่เห็น
      opacity: p === 0 ? 0 : startOpacity * (1 - p),
      transform: [{ scale: 1 + (maxScale - 1) * p }],
    };
  });

  if (!motionOk) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', width: size, height: size, borderRadius: size / 2, backgroundColor: color }, style, animated]}
    />
  );
}

// ─── ไฟกระพริบ (flick) ──────────────────────────────────

/** ขยาย 1.15 + เอียง -8° วนซ้ำ จุดหมุนที่ 50% 80% (keyframe "flick" ของไอคอนไฟ streak) */
export function Flicker({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const motionOk = useMotionOk();
  const p = useSharedValue(0);

  useEffect(() => {
    if (!motionOk) {
      p.set(0);
      return;
    }
    const half = { duration: 800, easing: EASE_IN_OUT };
    p.set(withRepeat(withSequence(withTiming(1, half), withTiming(0, half)), -1));
    return () => cancelAnimation(p);
  }, [motionOk, p]);

  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + 0.15 * p.get() }, { rotate: `${-8 * p.get()}deg` }],
  }));

  return <Animated.View style={[{ transformOrigin: '50% 80%' }, style, animated]}>{children}</Animated.View>;
}

// ─── แถบวิ่งจาก 0 (grow) ────────────────────────────────

/** ความกว้างแถบเพิ่มจาก 0 ถึงค่าจริง (keyframe "grow") — ใช้กับ XP bar */
export function GrowBar({
  fraction,
  delay = 350,
  duration = 900,
  style,
}: {
  /** 0–1 */
  fraction: number;
  delay?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const motionOk = useMotionOk();
  const scaleX = useSharedValue(motionOk ? 0 : 1);

  useEffect(() => {
    if (!motionOk) {
      scaleX.set(1);
      return;
    }
    scaleX.set(withDelay(delay, withTiming(1, { duration, easing: EASE_OUT })));
    return () => cancelAnimation(scaleX);
  }, [motionOk, delay, duration, scaleX]);

  const animated = useAnimatedStyle(() => ({ transform: [{ scaleX: scaleX.get() }] }));

  return (
    <Animated.View
      style={[{ width: `${Math.max(0, Math.min(1, fraction)) * 100}%`, transformOrigin: 'left' }, style, animated]}
    />
  );
}

// ─── วงเรืองกระพริบรอบรูป (glow / warn) ───────────────────

/** วงสีจาง ๆ ขยาย-หดรอบลูก (keyframe "warn"/"glow" ใน design — รูปเพื่อนที่หายไป) วางทับขนาดเท่าลูก */
export function Glow({ color, size, children }: { color: string; size: number; children: ReactNode }) {
  const motionOk = useMotionOk();
  const p = useSharedValue(0);

  useEffect(() => {
    if (!motionOk) {
      p.set(0);
      return;
    }
    const half = { duration: 800, easing: EASE_IN_OUT };
    p.set(withRepeat(withSequence(withTiming(1, half), withTiming(0, half)), -1));
    return () => cancelAnimation(p);
  }, [motionOk, p]);

  const ring = useAnimatedStyle(() => ({
    opacity: 0.4 * p.get(),
    transform: [{ scale: 1 + (12 / size) * p.get() }],
  }));

  return (
    <Animated.View style={{ width: size, height: size }}>
      <Animated.View
        pointerEvents="none"
        style={[{ position: 'absolute', width: size, height: size, borderRadius: size / 2, backgroundColor: color }, ring]}
      />
      {children}
    </Animated.View>
  );
}
