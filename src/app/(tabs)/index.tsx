import * as Haptics from 'expo-haptics';
import { Link, router } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedProps,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { AppText } from '@/components/app-text';
import { FlameIcon, PlusIcon, ShieldIcon } from '@/components/icons';
import { Beat, EASE_IN_OUT, Flicker, Pop, PulseRing, Rise, useMotionOk } from '@/components/motion';
import { TabScreenScroll } from '@/components/tab-screen-scroll';
import type { MemberStatus } from '@/data/mock';
import { useAppStore, useCheckedInToday, useStreakToday } from '@/store/app-store';
import { colors, radius } from '@/theme';
import { formatThaiDay, hoursLeftToday } from '@/utils/thai-date';

// หน้า "วันนี้" ตาม design/Main.dc.html
// animation: เนื้อหาเลื่อนขึ้นทีละส่วน (TabScreenScroll), ปุ่มเด้งเข้า + เต้นช้า ๆ + วงแหวนกระจาย,
// เส้นชีพจรวาดวน, ไฟ streak กระพริบ, รูปเพื่อนเด้งเข้าทีละคน — ปิดทั้งหมดเมื่อเปิด Reduce Motion

const BUTTON_SIZE = 232;
const HALO = 14; // วงจางรอบปุ่ม (box-shadow 14px ใน design)

const MEMBER_STYLE: Record<MemberStatus, { bg: string; fg: string }> = {
  done: { bg: colors.lime, fg: colors.bg },
  waiting: { bg: colors.border, fg: colors.textMuted },
  missing: { bg: '#3A201A', fg: colors.coral },
};

// ─── เส้นชีพจรที่วาดวน (keyframe "ecg") ────────────────────

const PULSE_PATH = 'M3 12h4l2-5 4 10 2-5h6';
const PULSE_DASH = 34; // ยาวพอ ๆ กับเส้น — offset 34 = ซ่อน, 0 = เห็นเต็ม, -34 = ซ่อนอีกด้าน
const AnimatedPath = Animated.createAnimatedComponent(Path);

function AnimatedPulse({ size, color }: { size: number; color: string }) {
  const motionOk = useMotionOk();
  const offset = useSharedValue(0);

  useEffect(() => {
    if (!motionOk) {
      offset.set(0);
      return;
    }
    // รอบละ 2.4s: วาดเข้า (55%) แล้ววาดออก (45%) เริ่มหลังปุ่มเด้งเสร็จ 1.1s
    offset.set(
      withDelay(
        1100,
        withRepeat(
          withSequence(
            withTiming(PULSE_DASH, { duration: 0 }),
            withTiming(0, { duration: 1320, easing: EASE_IN_OUT }),
            withTiming(-PULSE_DASH, { duration: 1080, easing: EASE_IN_OUT }),
          ),
          -1,
        ),
      ),
    );
    return () => cancelAnimation(offset);
  }, [motionOk, offset]);

  const animatedProps = useAnimatedProps(() => ({ strokeDashoffset: offset.get() }));

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <AnimatedPath
        d={PULSE_PATH}
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={motionOk ? PULSE_DASH : undefined}
        animatedProps={animatedProps}
      />
    </Svg>
  );
}

// ─── หน้าจอ ───────────────────────────────────────────

export default function TodayScreen() {
  const level = useAppStore((s) => s.profile.level);
  const streakDays = useStreakToday(); // พลาดเกิน 1 วัน = 0
  const checkedIn = useCheckedInToday('alive');
  const doCheckIn = useAppStore((s) => s.checkIn);
  const gangs = useAppStore((s) => s.gangs);
  // แก๊งที่โชว์ในหน้านี้ = แก๊งหมวด "ยังไม่ตาย" (ถ้าไม่มี ใช้แก๊งแรก)
  const todayGang = gangs.find((g) => g.category === 'alive') ?? gangs[0];
  const doneCount = todayGang ? todayGang.members.filter((m) => m.status === 'done').length : 0;

  // กดรอดหมวด "ยังไม่ตาย" (วันละครั้ง ตามเวลาไทย) → บันทึก XP/streak แล้วไปหน้าการ์ด
  // กดไปแล้ววันนี้ → ปุ่มเป็น "รอดแล้ววันนี้" แตะแล้วไปดูการ์ดเฉย ๆ ไม่ได้ XP ซ้ำ
  const checkIn = () => {
    const result = doCheckIn('alive');
    if (result.status === 'ok') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } else {
      Haptics.selectionAsync().catch(() => {});
    }
    router.push('/card');
  };

  return (
    <TabScreenScroll contentContainerStyle={styles.content}>
      {/* หัว: ชื่อแอป + เลเวล + streak */}
      <View style={styles.header}>
        <AppText size={24} weight="extrabold" style={{ letterSpacing: -0.5 }}>
          ยังรอด
        </AppText>
        <View style={styles.pills}>
          <Link href="/rank" asChild>
            <Pressable style={styles.pill} accessibilityLabel={`เลเวล ${level}`}>
              <ShieldIcon size={18} color={colors.lime} />
              <AppText weight="semibold">Lv.{level}</AppText>
            </Pressable>
          </Link>
          <Link href="/profile/streak" asChild>
            <Pressable style={styles.pill} accessibilityLabel={`Streak ${streakDays} วัน`}>
              <Flicker>
                <FlameIcon size={18} color={colors.coral} />
              </Flicker>
              <AppText weight="semibold">{streakDays}</AppText>
            </Pressable>
          </Link>
        </View>
      </View>

      {/* วันที่ + คำถาม */}
      <View style={{ gap: 4 }}>
        <AppText size={14} color={colors.textMuted}>{formatThaiDay()}</AppText>
        <AppText size={30} weight="semibold" style={{ lineHeight: 40 }}>
          วันนี้ยังรอดอยู่ไหม?
        </AppText>
      </View>

      {/* ปุ่มใหญ่ "ยังไม่ตาย": เด้งเข้า → เต้นช้า ๆ + วงแหวนกระจาย 2 วง */}
      <View style={styles.buttonArea}>
        <Pop delay={250} duration={700} style={styles.buttonWrap}>
          {!checkedIn && (
            <>
              <PulseRing size={BUTTON_SIZE} color={colors.lime} delay={1000} style={styles.ring} />
              <PulseRing size={BUTTON_SIZE} color={colors.lime} delay={2200} style={styles.ring} />
            </>
          )}
          <Beat key={checkedIn ? 'done' : 'todo'} delay={1100} style={[styles.halo, checkedIn && styles.haloDone]}>
            <Pressable
              onPress={checkIn}
              style={({ pressed }) => [
                styles.bigButton,
                checkedIn && styles.bigButtonDone,
                pressed && { transform: [{ scale: 0.93 }] },
              ]}
              accessibilityRole="button"
              accessibilityLabel={checkedIn ? 'รอดแล้ววันนี้ แตะเพื่อดูการ์ดวันนี้' : 'ยังไม่ตาย แตะเพื่อยืนยัน รับ 10 XP'}>
              {checkedIn ? (
                <>
                  <ShieldIcon size={36} color={colors.lime} />
                  <AppText size={28} weight="extrabold" color={colors.lime} style={{ lineHeight: 40 }}>
                    รอดแล้ววันนี้
                  </AppText>
                  <AppText size={14} weight="medium" color={colors.textMuted}>
                    แตะเพื่อดูการ์ดวันนี้
                  </AppText>
                </>
              ) : (
                <>
                  <AnimatedPulse size={40} color={colors.bg} />
                  <AppText size={34} weight="extrabold" color={colors.bg} style={{ lineHeight: 44 }}>
                    ยังไม่ตาย
                  </AppText>
                  <AppText size={14} weight="medium" color={colors.bg}>
                    แตะเพื่อยืนยัน · +10 XP
                  </AppText>
                </>
              )}
            </Pressable>
          </Beat>
        </Pop>
        <Rise delay={430}>
          <AppText size={14} color={colors.textMuted} style={styles.hint}>
            {checkedIn
              ? 'เจอกันพรุ่งนี้ อย่าลืมกลับมากดต่อ streak'
              : `ถ้าไม่กดภายใน ${hoursLeftToday()} ชม. แก๊งจะเริ่มตามหาคุณ`}
          </AppText>
        </Rise>
      </View>

      {/* การ์ดแก๊ง (ยังไม่มีแก๊ง = ไม่โชว์) */}
      {todayGang && (
      <Link href="/gang" asChild>
        <Pressable style={styles.gangCard}>
          <View style={styles.rowBetween}>
            <AppText weight="semibold">{todayGang.name}</AppText>
            <AppText size={14} color={colors.textMuted}>
              {doneCount}/{todayGang.members.length} คนรอดแล้ว
            </AppText>
          </View>
          <View style={styles.members}>
            {todayGang.members.map((m, i) => {
              const s = MEMBER_STYLE[m.status];
              return (
                <Pop key={m.id} delay={600 + i * 70} style={[styles.member, { backgroundColor: s.bg }]}>
                  <AppText size={14} weight="semibold" color={s.fg}>{m.initial}</AppText>
                </Pop>
              );
            })}
          </View>
          <AppText size={14} color={colors.coral}>{todayGang.homeAlert}</AppText>
        </Pressable>
      </Link>
      )}

      {/* สร้างแก๊งใหม่ */}
      <Link href="/gang/create" asChild>
        <Pressable style={styles.createGang}>
          <View style={styles.createIcon}>
            <PlusIcon size={18} color={colors.lime} strokeWidth={2.4} />
          </View>
          <View style={{ flexShrink: 1 }}>
            <AppText size={15} weight="semibold">สร้างแก๊งใหม่</AppText>
            <AppText size={13} color={colors.textMuted}>
              {'เช่น "แก๊งแม่ไม่ด่า" หรือสุ่มชื่อปั่น ๆ'}
            </AppText>
          </View>
        </Pressable>
      </Link>
    </TabScreenScroll>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 28, paddingHorizontal: 24, gap: 24 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pills: { flexDirection: 'row', gap: 8 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingVertical: 8,
    paddingHorizontal: 14,
    minHeight: 44,
  },
  // วง halo กินที่ 14px รอบปุ่มแล้ว จึงลด padding/ระยะห่างลงให้เท่ากับ design
  buttonArea: { alignItems: 'center', gap: 18, paddingBottom: 12 },
  buttonWrap: {
    marginTop: -2, // วงจางยื่นเกินปุ่ม 14 แต่ใน design ไม่กินที่ → ปุ่มอยู่ห่างขอบบน 12 พอดี
    width: BUTTON_SIZE + HALO * 2,
    height: BUTTON_SIZE + HALO * 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // วงแหวนกระจายอยู่หลังปุ่ม ขนาดเท่าปุ่ม
  ring: { top: HALO, left: HALO },
  // วงจาง ๆ รอบปุ่ม (box-shadow 14px ใน design) — เต้นไปพร้อมปุ่ม
  halo: {
    width: BUTTON_SIZE + HALO * 2,
    height: BUTTON_SIZE + HALO * 2,
    borderRadius: (BUTTON_SIZE + HALO * 2) / 2,
    backgroundColor: 'rgba(198,244,50,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigButton: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    backgroundColor: colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  haloDone: { backgroundColor: 'rgba(198,244,50,0.06)' },
  bigButtonDone: { backgroundColor: colors.limeDeep, borderWidth: 2, borderColor: colors.lime },
  hint: { textAlign: 'center' },
  gangCard: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 16, gap: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  members: { flexDirection: 'row', gap: 8 },
  member: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  createGang: {
    minHeight: 56,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#44444C',
    borderRadius: radius.lg,
    paddingVertical: 10,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  createIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.limeDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
