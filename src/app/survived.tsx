import * as Haptics from 'expo-haptics';
import { Redirect, router } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { AppText } from '@/components/app-text';
import { EASE_IN_OUT, EASE_OUT, Pop, Rise, useMotionOk } from '@/components/motion';
import { recentWeek, todayISO, type WeekDayState } from '@/lib/checkin';
import { xpToNextLevel } from '@/lib/game';
import { useAppStore, type CheckInSuccess } from '@/store/app-store';
import { colors, radius } from '@/theme';
import { recentThaiDayShortNames } from '@/utils/thai-date';

// หน้า "รอดแล้ววันนี้" ตาม design/Survived.dc.html (full-screen modal ไม่มี tab bar)
// เปิดหลังกด "ยังไม่ตาย" สำเร็จ — ตัวเลขทั้งหมดมาจากผล checkIn ล่าสุดใน store (lastCheckIn)
// animation: ไฟเด้งเข้า + กระพริบ + เรือง, ประกายกระจาย, ตัวเลข streak พลิกจากเก่า → ใหม่ (สั่นตอนพลิก),
// จุด 7 วัน, ชิป XP เด้ง, แถบ XP เติมจากค่าเดิม → ค่าใหม่ — เปิด Reduce Motion = แสดงค่าสุดท้ายทันที

const CORAL = colors.coral;
const NUMBER_HEIGHT = 104;
const FLIP_DELAY = 750;
const FLIP_DURATION = 450;

const FLAME_OUTER =
  'M12 2.5c1.2 4.2 5.5 5.8 5.5 10.6a5.5 5.5 0 0 1-11 0c0-2.8 1.6-4.3 2.7-5.4.3 2.1 1.6 3.2 2.7 3.2 0-3.2-1.1-5.3.1-8.4z';
const FLAME_INNER =
  'M12 13.5c.5 1.6 2.2 2.2 2.2 4a2.2 2.2 0 0 1-4.4 0c0-1 .6-1.6 1.1-2 .1.8.6 1.2 1.1 1.2 0-1.2-.4-2 0-3.2z';

// ประกาย 10 จุดรอบไฟ (ตำแหน่งเดียวกับ design)
const SPARK_COLORS = [CORAL, colors.lime, '#FFD3C4', colors.text];
const SPARKS = Array.from({ length: 10 }, (_, k) => {
  const a = (k / 10) * Math.PI * 2;
  const r = 70 + (k % 3) * 12;
  return { color: SPARK_COLORS[k % 4], dx: Math.round(Math.cos(a) * r), dy: Math.round(Math.sin(a) * r) };
});

const DOT_STYLE: Record<WeekDayState, { backgroundColor?: string; borderWidth?: number; borderColor?: string }> = {
  done: { backgroundColor: colors.lime },
  today: { backgroundColor: CORAL },
  missed: { backgroundColor: '#5A2A1E' },
  before: { borderWidth: 1.5, borderColor: '#2A2A31' },
};

// ─── ไฟ + ประกาย ─────────────────────────────────────

function Spark({ color, dx, dy }: { color: string; dx: number; dy: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.set(withDelay(700, withTiming(1, { duration: 900, easing: EASE_OUT })));
    return () => cancelAnimation(p);
  }, [p]);
  const animated = useAnimatedStyle(() => {
    const v = p.get();
    return {
      // 0–20% จางเข้า แล้วค่อย ๆ หายไปจนจบ
      opacity: v < 0.2 ? v / 0.2 : 1 - (v - 0.2) / 0.8,
      transform: [{ translateX: dx * v }, { translateY: dy * v }, { scale: 0.4 + 0.6 * v }],
    };
  });
  return <Animated.View style={[styles.spark, { backgroundColor: color }, animated]} />;
}

function Flame() {
  const motionOk = useMotionOk();
  const flick = useSharedValue(0);

  useEffect(() => {
    if (!motionOk) {
      flick.set(0);
      return;
    }
    const half = { duration: 900, easing: EASE_IN_OUT };
    flick.set(withDelay(900, withRepeat(withSequence(withTiming(1, half), withTiming(0, half)), -1)));
    return () => cancelAnimation(flick);
  }, [motionOk, flick]);

  // กระพริบ (ขยาย 1.07 + เอียง -4°) และแสงเรืองด้านหลังเข้ม-จางตามจังหวะเดียวกัน
  const flameStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + 0.07 * flick.get() }, { rotate: `${-4 * flick.get()}deg` }],
  }));
  const glowStyle = useAnimatedStyle(() => ({
    opacity: 0.35 + 0.35 * flick.get(),
    transform: [{ scale: 0.9 + 0.2 * flick.get() }],
  }));

  return (
    <View style={styles.flameArea}>
      <Animated.View style={[styles.glow, glowStyle]} />
      {motionOk && SPARKS.map((s, i) => <Spark key={i} {...s} />)}
      <Pop delay={100} duration={700} from={0.3}>
        <Animated.View style={[{ transformOrigin: '50% 85%' }, flameStyle]}>
          <Svg width={150} height={150} viewBox="0 0 24 24" fill={CORAL} stroke={CORAL} strokeWidth={1} strokeLinejoin="round">
            <Path d={FLAME_OUTER} />
            <Path d={FLAME_INNER} fill="#FFD3C4" stroke="#FFD3C4" />
          </Svg>
        </Animated.View>
      </Pop>
    </View>
  );
}

// ─── ตัวเลข streak พลิก ───────────────────────────────

function StreakFlip({ from, to }: { from: number; to: number }) {
  const motionOk = useMotionOk();
  const flips = from !== to;
  const p = useSharedValue(motionOk && flips ? 0 : 1);

  useEffect(() => {
    // สั่นแบบ "สำเร็จ" ตอนเลขพลิก (Reduce Motion / เลขไม่เปลี่ยน = สั่นทันทีตอนเปิดหน้า)
    const delay = motionOk && flips ? FLIP_DELAY : 0;
    const timer = setTimeout(() => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }, delay);
    if (motionOk && flips) {
      p.set(withDelay(FLIP_DELAY, withTiming(1, { duration: FLIP_DURATION, easing: EASE_IN_OUT })));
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
    transform: [{ translateY: -NUMBER_HEIGHT * p.get() }],
  }));
  const newStyle = useAnimatedStyle(() => ({
    opacity: p.get(),
    transform: [{ translateY: NUMBER_HEIGHT * (1 - p.get()) }],
  }));

  return (
    <View style={styles.flipBox} accessibilityLabel={`${to} วันติด`}>
      {/* เลขใหม่อยู่ในเลย์เอาต์ (กำหนดความกว้าง) · เลขเก่าวางทับแล้วเลื่อนขึ้นหายไป */}
      <Animated.View style={newStyle}>
        <AppText size={96} weight="extrabold" color={CORAL} style={styles.bigNumber}>{to}</AppText>
      </Animated.View>
      {flips && (
        <Animated.View style={[styles.oldNumber, oldStyle]}>
          <AppText size={96} weight="extrabold" style={styles.bigNumber}>{from}</AppText>
        </Animated.View>
      )}
    </View>
  );
}

// ─── แถบ XP เติมจากค่าเดิม → ค่าใหม่ ──────────────────────

function XpBar({ result }: { result: CheckInSuccess }) {
  const motionOk = useMotionOk();
  const need = xpToNextLevel(result.level);
  const toFraction = Math.min(1, result.xp / need);
  // ขึ้นเลเวล → เริ่มเติมจาก 0 ของเลเวลใหม่ · ไม่ขึ้น → เริ่มจาก XP เดิม
  const fromFraction = result.levelsGained > 0 ? 0 : Math.min(1, result.fromXp / need);
  const p = useSharedValue(motionOk ? 0 : 1);

  useEffect(() => {
    if (!motionOk) {
      p.set(1);
      return;
    }
    p.set(withDelay(1500, withTiming(1, { duration: 1000, easing: EASE_OUT })));
    return () => cancelAnimation(p);
  }, [motionOk, p]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${(fromFraction + (toFraction - fromFraction) * p.get()) * 100}%`,
  }));

  return (
    <View style={{ gap: 6 }}>
      <View style={styles.barTrack}>
        <Animated.View style={[styles.barFill, fillStyle]} />
      </View>
      <View style={styles.rowBetween}>
        <AppText size={13} color={colors.textMuted}>Lv.{result.level} · {result.xp} / {need} XP</AppText>
        <AppText size={13} color={colors.textMuted}>อีก {need - result.xp} XP ถึง Lv.{result.level + 1}</AppText>
      </View>
    </View>
  );
}

// ─── หน้าจอ ───────────────────────────────────────────

export default function SurvivedScreen() {
  const result = useAppStore((s) => s.lastCheckIn);
  const checkIns = useAppStore((s) => s.checkIns);
  const joinedAt = useAppStore((s) => s.profile.joinedAt);
  const displayName = useAppStore((s) => s.profile.displayName);
  const gangs = useAppStore((s) => s.gangs);

  // เปิดตรง ๆ โดยไม่ได้กดรอด (เช่น รีเฟรชบนเว็บ) → กลับหน้าวันนี้
  if (!result) return <Redirect href="/" />;

  const labels = recentThaiDayShortNames(7);
  const week = recentWeek(checkIns, todayISO(), joinedAt).map((d, i) => ({ ...d, label: labels[i], isToday: i === 6 }));

  // แก๊งหมวดเดียวกัน: เป็นคนที่เท่าไรที่รอดวันนี้ (ข้อมูลแก๊งยังเป็นตัวอย่างจนถึง M4)
  const gang = gangs.find((g) => g.category === result.category);
  const othersDone = gang ? gang.members.filter((m) => m.status === 'done' && m.name !== displayName) : [];

  const finish = () => {
    if (result.levelsGained > 0) {
      router.replace({
        pathname: '/level-up',
        params: { from: String(result.fromLevel), to: String(result.level) },
      });
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.center}>
        <Flame />

        <View style={styles.streakRow}>
          <StreakFlip from={result.fromStreak} to={result.streak} />
          <Rise delay={900}>
            <AppText size={28} weight="extrabold">วันติด!</AppText>
          </Rise>
        </View>
        <Rise delay={1000}>
          <AppText size={16} color="#D4D4D0" style={{ textAlign: 'center' }}>
            รอดมาอีกวันแล้ว · สถิติสูงสุดของคุณ {result.bestStreak} วัน
          </AppText>
        </Rise>

        {/* 7 วันล่าสุด (วันนี้ = วงส้มมีเครื่องหมายถูก) */}
        <Rise delay={1050} style={styles.week}>
          {week.map((d) => (
            <View key={d.date} style={styles.day}>
              {d.isToday ? (
                <Pop delay={1150} style={[styles.dot, DOT_STYLE[d.status]]}>
                  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={colors.bg} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                    <Path d="M5 12.5l4.5 4.5L19 7.5" />
                  </Svg>
                </Pop>
              ) : (
                <View style={[styles.dot, DOT_STYLE[d.status]]} />
              )}
              <AppText
                size={12}
                weight={d.isToday ? 'bold' : 'regular'}
                color={d.isToday ? CORAL : colors.textMuted}>
                {d.label}
              </AppText>
            </View>
          ))}
        </Rise>

        {/* XP ที่ได้ + แถบ XP */}
        <View style={styles.xpBlock}>
          <View style={styles.chips}>
            {result.baseXp > 0 && (
              <Pop delay={1250} style={[styles.chip, { backgroundColor: colors.lime }]}>
                <AppText size={15} weight="bold" color={colors.bg}>+{result.baseXp} XP</AppText>
              </Pop>
            )}
            {result.bonus > 0 && (
              <Pop delay={1400} style={[styles.chip, { backgroundColor: colors.limeDeep }]}>
                <AppText size={15} weight="bold" color={colors.lime}>+{result.bonus} โบนัส streak</AppText>
              </Pop>
            )}
          </View>
          <Rise delay={1450}>
            <XpBar result={result} />
          </Rise>
        </View>

        {/* แก๊ง (มีแก๊งหมวดนี้เท่านั้น) */}
        {gang && (
          <Rise delay={1600} style={styles.gangRow}>
            <View style={{ flexDirection: 'row' }}>
              {othersDone.slice(0, 5).map((m, i) => (
                <View key={m.id} style={[styles.gangAvatar, { backgroundColor: m.photoColor, marginLeft: i === 0 ? 0 : -8 }]}>
                  <AppText size={11} weight="bold">{m.initial}</AppText>
                </View>
              ))}
            </View>
            <AppText size={14} style={{ flex: 1, lineHeight: 20 }}>
              คุณเป็นคนที่ <AppText size={14} weight="bold" color={colors.lime}>{othersDone.length + 1}</AppText> ของ{gang.name}ที่รอดวันนี้
            </AppText>
          </Rise>
        )}
      </View>

      {/* ปุ่ม */}
      <Rise delay={1750} style={{ gap: 10 }}>
        <Pressable onPress={() => router.replace('/card')} style={styles.primary} accessibilityRole="button">
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={colors.bg} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M12 15V3M7 8l5-5 5 5" />
            <Path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
          </Svg>
          <AppText size={17} weight="bold" color={colors.bg}>แต่งการ์ดอวดเพื่อน</AppText>
        </Pressable>
        <Pressable onPress={finish} style={styles.secondary} accessibilityRole="button">
          <AppText size={15} color={colors.textMuted}>เสร็จ</AppText>
        </Pressable>
      </Rise>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 24, paddingBottom: 28 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },

  flameArea: { width: 170, height: 170, alignItems: 'center', justifyContent: 'center' },
  glow: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    top: 40,
    backgroundColor: 'rgba(255,122,89,0.22)',
  },
  spark: { position: 'absolute', left: 81, top: 89, width: 8, height: 8, borderRadius: 4 },

  streakRow: { flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  flipBox: { height: NUMBER_HEIGHT, overflow: 'hidden' },
  oldNumber: { position: 'absolute', top: 0, right: 0 },
  bigNumber: { lineHeight: NUMBER_HEIGHT, letterSpacing: -3 },

  week: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 12,
    marginTop: 6,
  },
  day: { flex: 1, alignItems: 'center', gap: 6 },
  dot: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },

  xpBlock: { alignSelf: 'stretch', gap: 10, marginTop: 4 },
  chips: { flexDirection: 'row', gap: 8, justifyContent: 'center' },
  chip: { borderRadius: radius.pill, paddingVertical: 6, paddingHorizontal: 14 },
  barTrack: { height: 10, borderRadius: radius.pill, backgroundColor: '#2A2A31', overflow: 'hidden' },
  barFill: { height: 10, borderRadius: radius.pill, backgroundColor: colors.lime },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between' },

  gangRow: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: '#2A2A31',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  gangAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },

  primary: {
    minHeight: 54,
    borderRadius: radius.pill,
    backgroundColor: colors.lime,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondary: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
