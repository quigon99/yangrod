import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { G, Path } from 'react-native-svg';

import { AppText } from '@/components/app-text';
import { EASE_IN_OUT, Rise, useMotionOk } from '@/components/motion';
import { levelUpRewards, rankLine } from '@/lib/level-up';
import { useAppStore } from '@/store/app-store';
import { colors, radius } from '@/theme';

// หน้าเลเวลอัป (full-screen modal ไม่มี tab bar) ตาม design/LevelUp.dc.html
// เลเวลมาจาก params (from, to) ที่หน้าสะสมโหมดฉลองส่งมาจากผล checkIn จริง
// animation: แสงรัศมีหมุนช้า ๆ, confetti ร่วง, โล่กระแทกเข้า (สั่นตอนกระแทก), เลขเลเวลเด้ง, LEVEL UP! เรืองแสงวน
// เปิด Reduce Motion = แสดงสภาพสุดท้ายทันที ไม่มี confetti · ห้ามใช้ .value

const SHIELD_PATH = 'M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z';
const RAY_ANGLES = Array.from({ length: 12 }, (_, i) => i * 30);
const RAYS_SIZE = 760;
const SLAM_DELAY = 200;
const SLAM_DURATION = 800;

const CONFETTI_COLORS = [colors.lime, colors.coral, colors.text, '#7CC4FF'];
const CONFETTI = Array.from({ length: 20 }, (_, i) => ({
  left: ((i * 37) % 100) / 100,
  color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
  delay: Math.round(((i * 0.23) % 2.6) * 1000),
  duration: Math.round((2.6 + (i % 5) * 0.35) * 1000),
}));

// ─── แสงรัศมีหมุน 1 รอบ / 24 วินาที ─────────────────────────

function Rays({ left }: { left: number }) {
  const motionOk = useMotionOk();
  const turn = useSharedValue(0);
  useEffect(() => {
    if (!motionOk) return;
    turn.set(withRepeat(withTiming(1, { duration: 24000, easing: Easing.linear }), -1, false));
    return () => cancelAnimation(turn);
  }, [motionOk, turn]);
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get() * 360}deg` }] }));
  return (
    <Animated.View pointerEvents="none" style={[styles.rays, { left }, spin]}>
      <Svg width={RAYS_SIZE} height={RAYS_SIZE} viewBox="-100 -100 200 200">
        <G fill={colors.lime} opacity={0.07}>
          {RAY_ANGLES.map((a) => (
            <Path key={a} d="M0 0 L-8 -100 L8 -100 Z" transform={`rotate(${a})`} />
          ))}
        </G>
      </Svg>
    </Animated.View>
  );
}

// ─── confetti ร่วงวนจากบนลงล่าง ──────────────────────────

function ConfettiPiece({ x, color, delay, duration, fall }: { x: number; color: string; delay: number; duration: number; fall: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.set(withDelay(delay, withRepeat(withTiming(1, { duration, easing: Easing.linear }), -1, false)));
    return () => cancelAnimation(p);
  }, [p, delay, duration]);
  const style = useAnimatedStyle(() => ({
    opacity: p.get() === 0 ? 0 : 1,
    transform: [{ translateY: -60 + (fall + 60) * p.get() }, { rotate: `${540 * p.get()}deg` }],
  }));
  return <Animated.View style={[styles.confetti, { left: x, backgroundColor: color }, style]} />;
}

function Confetti({ width, height }: { width: number; height: number }) {
  const motionOk = useMotionOk();
  if (!motionOk) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {CONFETTI.map((c, i) => (
        <ConfettiPiece key={i} x={c.left * (width - 8)} color={c.color} delay={c.delay} duration={c.duration} fall={height} />
      ))}
    </View>
  );
}

// ─── โล่กระแทกเข้า + เลขเลเวลเด้ง ─────────────────────────

function Shield({ level }: { level: number }) {
  const motionOk = useMotionOk();
  const slam = useSharedValue(motionOk ? 0 : 1);
  const count = useSharedValue(motionOk ? 0 : 1);

  useEffect(() => {
    if (!motionOk) {
      slam.set(1);
      count.set(1);
      return;
    }
    slam.set(withDelay(SLAM_DELAY, withTiming(1, { duration: SLAM_DURATION, easing: Easing.linear })));
    count.set(withDelay(1000, withTiming(1, { duration: 450, easing: Easing.bezier(0.2, 0.8, 0.2, 1.4) })));
    return () => {
      cancelAnimation(slam);
      cancelAnimation(count);
    };
  }, [motionOk, slam, count]);

  // keyframe "slam": 0% ×2.4 จาง → 55% ×0.9 ชัด → 75% ×1.06 → 100% ×1
  const slamStyle = useAnimatedStyle(() => {
    const t = slam.get();
    let scale: number;
    if (t < 0.55) scale = 2.4 + (0.9 - 2.4) * (1 - Math.pow(1 - t / 0.55, 3)); // ease-out
    else if (t < 0.75) scale = 0.9 + (1.06 - 0.9) * ((t - 0.55) / 0.2);
    else scale = 1.06 + (1 - 1.06) * ((t - 0.75) / 0.25);
    return { opacity: Math.min(1, t / 0.55), transform: [{ scale }] };
  });
  const countStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, count.get()),
    transform: [{ translateY: 10 * (1 - count.get()) }, { scale: 0.8 + 0.2 * count.get() }],
  }));

  return (
    <Animated.View style={[styles.shield, slamStyle]}>
      <Svg width={168} height={168} viewBox="0 0 24 24" fill={colors.lime} stroke={colors.bg} strokeWidth={0.6} strokeLinejoin="round">
        <Path d={SHIELD_PATH} />
      </Svg>
      <Animated.View style={[styles.shieldLabel, countStyle]}>
        <AppText size={14} weight="bold" color={colors.bg} style={{ lineHeight: 16 }}>Lv.</AppText>
        <AppText size={56} weight="extrabold" color={colors.bg} style={{ lineHeight: 60 }}>{level}</AppText>
      </Animated.View>
    </Animated.View>
  );
}

// ─── LEVEL UP! เรืองแสงวน (ชั้นเรืองแสงซ้อนด้านหลัง แล้วจาง-ชัดวน) ─────────

function LevelUpTitle() {
  const motionOk = useMotionOk();
  const glow = useSharedValue(0);
  useEffect(() => {
    if (!motionOk) return;
    const half = { duration: 1000, easing: EASE_IN_OUT };
    glow.set(withDelay(1300, withRepeat(withSequence(withTiming(1, half), withTiming(0, half)), -1)));
    return () => cancelAnimation(glow);
  }, [motionOk, glow]);
  const glowStyle = useAnimatedStyle(() => ({ opacity: glow.get() }));

  return (
    <Rise delay={700}>
      <View>
        <Animated.View
          style={[StyleSheet.absoluteFill, glowStyle]}
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants">
          <AppText size={44} weight="extrabold" color={colors.lime} style={[styles.levelUp, styles.levelUpGlow]}>
            LEVEL UP!
          </AppText>
        </Animated.View>
        <AppText size={44} weight="extrabold" color={colors.lime} style={styles.levelUp}>
          LEVEL UP!
        </AppText>
      </View>
    </Rise>
  );
}

function goOn() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

// ─── หน้าจอ ───────────────────────────────────────────

export default function LevelUpScreen() {
  const { width, height } = useWindowDimensions();
  const motionOk = useMotionOk();
  const params = useLocalSearchParams<{ from?: string; to?: string }>();
  const level = useAppStore((s) => s.profile.level);
  const avatarColor = useAppStore((s) => s.profile.avatarColor);
  // ไม่มี params (เปิดตรง ๆ) → ใช้เลเวลปัจจุบัน
  const toLevel = Number(params.to) || level;
  const fromLevel = Number(params.from) || Math.max(1, toLevel - 1);
  const rewards = levelUpRewards(fromLevel, toLevel);

  // สั่นแบบ "สำเร็จ" ตอนโล่กระแทก (Reduce Motion = ทันที)
  useEffect(() => {
    const t = setTimeout(
      () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}),
      motionOk ? SLAM_DELAY + SLAM_DURATION * 0.55 : 0,
    );
    return () => clearTimeout(t);
  }, [motionOk]);

  return (
    <View style={styles.root}>
      <Rays left={(width - RAYS_SIZE) / 2} />
      <Confetti width={width} height={height} />

      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.center}>
          <Shield level={toLevel} />
          <LevelUpTitle />
          <Rise delay={850}>
            <AppText size={18} weight="semibold">Lv.{fromLevel} → Lv.{toLevel}</AppText>
          </Rise>
          <Rise delay={950}>
            <AppText size={14} color={colors.textMuted} style={{ textAlign: 'center' }}>
              {rankLine(fromLevel, toLevel)}
            </AppText>
          </Rise>

          {/* ของที่ปลดล็อก (ขึ้นแรงก์ใหม่ = กรอบโปรไฟล์แรงก์นั้น) — ไม่มีของใหม่ = ไม่โชว์กล่อง */}
          {rewards.length > 0 && (
            <Rise delay={1150} style={styles.rewards}>
              <AppText size={13} color={colors.textMuted}>ปลดล็อกแล้ว</AppText>
              {rewards.map((r) => (
                <View key={r.id} style={styles.rewardRow}>
                  <View style={[styles.frameSample, { backgroundColor: avatarColor }]} />
                  <AppText size={15} style={{ flex: 1 }}>{r.label}</AppText>
                </View>
              ))}
            </Rise>
          )}
        </View>

        {/* ปุ่ม */}
        <Rise delay={1300} style={{ gap: 10 }}>
          <Pressable onPress={() => router.replace('/card')} style={styles.primary} accessibilityRole="button">
            <AppText size={17} weight="bold" color={colors.bg}>อวดให้แก๊งรู้</AppText>
          </Pressable>
          <Pressable onPress={goOn} style={styles.secondary} accessibilityRole="button">
            <AppText size={15} color={colors.textMuted}>ไปต่อ</AppText>
          </Pressable>
        </Rise>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, overflow: 'hidden' },
  rays: { position: 'absolute', top: -40, width: RAYS_SIZE, height: RAYS_SIZE },
  confetti: { position: 'absolute', top: 0, width: 8, height: 14, borderRadius: 2 },
  safe: { flex: 1, paddingHorizontal: 24, paddingBottom: 28 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18 },

  shield: { width: 168, height: 168 },
  shieldLabel: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 10,
  },
  levelUp: { letterSpacing: 1, lineHeight: 52, textAlign: 'center' },
  levelUpGlow: { textShadowColor: 'rgba(198,244,50,0.6)', textShadowRadius: 18, textShadowOffset: { width: 0, height: 0 } },

  rewards: {
    alignSelf: 'stretch',
    marginTop: 6,
    backgroundColor: colors.surface,
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 10,
  },
  rewardRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  frameSample: { width: 36, height: 36, borderRadius: 18, borderWidth: 3, borderColor: colors.lime },

  primary: { minHeight: 54, borderRadius: radius.pill, backgroundColor: colors.lime, alignItems: 'center', justifyContent: 'center' },
  secondary: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
