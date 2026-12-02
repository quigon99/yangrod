import * as Haptics from 'expo-haptics';
import { Link, router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { AppText } from '@/components/app-text';
import { Sparks } from '@/components/celebration';
import { HabitCard } from '@/components/habit-card';
import { FlameIcon, PlusIcon } from '@/components/icons';
import { LevelUpToast } from '@/components/level-up-toast';
import { MissingCard, missingFriends } from '@/components/missing-card';
import { Beat, EASE_IN_OUT, EASE_OUT, Flicker, GrowBar, Pop, PulseRing, Rise, useMotionOk } from '@/components/motion';
import { TabScreenScroll } from '@/components/tab-screen-scroll';
import { WeekStrip } from '@/components/week-strip';
import { freeCategories, type GangCategory } from '@/data/content';
import type { Gang, Member } from '@/data/mock';
import { celebrationParams } from '@/lib/celebration';
import { answerOf, categoryXpToday, previewAliveXp, previewCategoryXp, todayISO } from '@/lib/checkin';
import { getRank, xpToNextLevel } from '@/lib/game';
import { initialOf, useAppStore, useCheckedInToday, useStreaks } from '@/store/app-store';
import { colors, radius } from '@/theme';
import { formatThaiDay, hoursLeftToday } from '@/utils/thai-date';

// หน้า "วันนี้" ตาม design/HomeV2.dc.html (v2 — docs/V2-DECISIONS.md ข้อ 1–3)
// - ปุ่มใหญ่ "ยังรอด" (กดได้วันละครั้ง นับให้ทุกแก๊งหมวดยังรอด) → "รอดแล้ว · N วันติด"
// - "หมวดอื่นวันนี้": แถวละหมวดที่มีแก๊ง ปุ่ม [ทำ]แล้ว / ตุย แตะเพื่อเปลี่ยนใจได้ภายในวัน
// - การ์ดเพื่อนหาย "แซวเลย" · ยังไม่มีแก๊ง = การ์ดสร้างแก๊ง
// animation: เนื้อหาเลื่อนขึ้นทีละส่วน (TabScreenScroll), ปุ่มเด้งเข้า + เต้นช้า ๆ + วงแหวนกระจาย,
// เส้นชีพจรวาดวน, ไฟ streak กระพริบ — ปิดทั้งหมดเมื่อเปิด Reduce Motion
// กดรอดสำเร็จ: ปุ่มยุบ-เด้ง + วงแหวนขยายจาง + ประกาย (~650ms) แล้วไปหน้าสะสมโหมดฉลอง

const BUTTON_SIZE = 196;
const HALO = 12; // วงจางรอบปุ่ม (box-shadow 12px ใน design)
const BURST_MS = 650; // เวลา animation ปุ่มตอนกดสำเร็จ ก่อนเปลี่ยนหน้า

// ปุ่ม "รอดแล้ว" จางลงด้วยสี (ไม่ใช้ opacity ทั้งปุ่ม เพื่อให้ไฟ streak ข้างในสว่างเต็ม)
const DONE_LIME = 'rgba(198,244,50,0.7)';

/** เพื่อนในแก๊งชุดนี้ ไม่ซ้ำ ไม่นับตัวเอง — คนที่ทำแล้วขึ้นก่อน */
function friendsIn(gangs: Gang[], myName: string): Member[] {
  const seen = new Map<string, Member>();
  for (const g of gangs) {
    for (const m of g.members) {
      if (m.name !== myName && !seen.has(m.id)) seen.set(m.id, m);
    }
  }
  const all = [...seen.values()];
  return [...all.filter((m) => m.status === 'done'), ...all.filter((m) => m.status !== 'done')];
}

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

// ─── ติ๊ก "รอดแล้ววันนี้" ค่อย ๆ วาดจากซ้ายไปขวา + เด้ง (เล่นทุกครั้งที่กลับมาหน้าวันนี้) ────────
// ใช้กรอบกว้าง 0 → เต็มแบบ overflow hidden แทน strokeDashoffset (animatedProps ของ svg ไม่ทำงานบนเว็บ)

function DrawCheck({ size, color }: { size: number; color: string }) {
  const motionOk = useMotionOk();
  const draw = useSharedValue(motionOk ? 0 : 1);
  const pop = useSharedValue(1);
  // เปลี่ยน key ทุกครั้งที่กลับมาหน้านี้ → ประกายเล่นใหม่
  const [sparkKey, setSparkKey] = useState(0);

  useFocusEffect(
    useCallback(() => {
      if (!motionOk) {
        draw.set(1);
        return;
      }
      setSparkKey((k) => k + 1);
      draw.set(0);
      draw.set(withDelay(200, withTiming(1, { duration: 500, easing: EASE_OUT })));
      pop.set(
        withDelay(
          650,
          withSequence(withTiming(1.18, { duration: 140, easing: EASE_OUT }), withTiming(1, { duration: 220, easing: EASE_IN_OUT })),
        ),
      );
      return () => {
        cancelAnimation(draw);
        cancelAnimation(pop);
      };
    }, [motionOk, draw, pop]),
  );

  const wipeStyle = useAnimatedStyle(() => ({ width: size * draw.get() }));
  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.get() }] }));

  return (
    <View style={{ width: size, height: size }}>
      {/* ประกายเล็ก ๆ กระจายออกตอนติ๊กเด้ง */}
      {sparkKey > 0 && <Sparks key={sparkKey} radius={size * 0.85} from={0.45} size={5} count={8} delay={640} duration={600} />}
      <Animated.View style={[{ width: size, height: size }, popStyle]}>
        <Animated.View style={[{ height: size, overflow: 'hidden' }, wipeStyle]}>
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M5 12.5l4.5 4.5L19 7.5" stroke={color} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

// ─── วงแหวนขยายออกแล้วจางหาย ตอนกดสำเร็จ (ครั้งเดียว) ─────────

function BurstRing() {
  const p = useSharedValue(0);
  useEffect(() => {
    p.set(withTiming(1, { duration: 600, easing: EASE_OUT }));
    return () => cancelAnimation(p);
  }, [p]);
  const animated = useAnimatedStyle(() => ({
    opacity: p.get() === 0 ? 0 : 0.9 * (1 - p.get()),
    transform: [{ scale: 1 + 0.45 * p.get() }],
  }));
  return <Animated.View pointerEvents="none" style={[styles.burstRing, animated]} />;
}

/** re-render ทุกนาที เพื่อให้ "รอบใหม่ในอีก X ชม." และสถานะปุ่มเปลี่ยนเองตอนข้ามเที่ยงคืน */
function useMinuteTick() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 60_000);
    return () => clearInterval(id);
  }, []);
}

// ─── หน้าจอ ───────────────────────────────────────────

export default function TodayScreen() {
  const profile = useAppStore((s) => s.profile);
  const rank = getRank(profile.level);
  const xpNeed = xpToNextLevel(profile.level);
  const streaks = useStreaks();
  const streakDays = streaks.main.current; // ขาดแล้ว = 0 (บัตรตุยฟรีกันได้สัปดาห์ละครั้ง)
  const checkedIn = useCheckedInToday('alive');
  const doCheckIn = useAppStore((s) => s.checkIn);
  const answerToday = useAppStore((s) => s.answer);
  const checkIns = useAppStore((s) => s.checkIns);
  const tuiDays = useAppStore((s) => s.tuiDays);
  const gangs = useAppStore((s) => s.gangs);
  const today = todayISO();
  const aliveXp = previewAliveXp({ checkIns, joinedAt: profile.joinedAt });
  const aliveGangCount = gangs.filter((g) => g.category === 'alive').length;
  // หมวดอื่นที่มีแก๊ง (เรียงตามลำดับหมวดใน content.ts) — ข้อมูลแก๊งยังเป็นตัวอย่างจนถึง M4
  const habits = freeCategories
    .map((c) => c.id)
    .filter((id): id is GangCategory => id !== 'alive' && gangs.some((g) => g.category === id));
  const habitsAnswered = habits.filter((c) => answerOf({ checkIns, tuiDays }, c, today) !== null).length;
  const missing = missingFriends(gangs, profile.displayName);

  const motionOk = useMotionOk();
  useMinuteTick();

  // ปุ่มยุบ/เด้ง (scale) และส่ายซ้ายขวา (translateX)
  const press = useSharedValue(1);
  const shake = useSharedValue(0);
  const pressStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shake.get() }, { scale: press.get() }],
  }));
  // กำลังเล่น animation กดสำเร็จ → ยังโชว์ปุ่ม "ยังรอด" จนกว่าจะเปลี่ยนหน้า
  const [burst, setBurst] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const showDone = checkedIn && !burst;
  const hoursLeft = hoursLeftToday();

  // กด "ยังรอด" ได้วันละครั้ง (เวลาไทย) — นับให้ทุกแก๊งหมวดยังรอด
  // สำเร็จ → สั่นแรง + animation ปุ่ม แล้วไปหน้าสะสมโหมดฉลองพร้อมผล checkIn
  // กดแล้ว → ส่ายเบา ๆ + สั่นเตือน ไม่ได้ XP ไม่เปิดหน้าไหน
  const checkIn = () => {
    if (burst) return;
    const result = doCheckIn('alive');
    if (result.status === 'ok') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
      setBurst(true);
      if (motionOk) {
        press.set(
          withSequence(
            withTiming(0.92, { duration: 110, easing: EASE_OUT }),
            withTiming(1.04, { duration: 170, easing: EASE_OUT }),
            withTiming(1, { duration: 140, easing: EASE_IN_OUT }),
          ),
        );
      }
      const params = celebrationParams(result, 'alive');
      timer.current = setTimeout(
        () => {
          router.push({ pathname: '/profile/streak', params });
          setBurst(false);
        },
        motionOk ? BURST_MS : 0,
      );
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      if (motionOk) {
        shake.set(
          withSequence(
            withTiming(-8, { duration: 50 }),
            withTiming(8, { duration: 80 }),
            withTiming(-6, { duration: 70 }),
            withTiming(4, { duration: 60 }),
            withTiming(0, { duration: 50 }),
          ),
        );
      }
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <TabScreenScroll contentContainerStyle={styles.content}>
        {/* หัว: รูป + ชื่อ + แรงก์/เลเวล + แถบ XP (แตะ → โปรไฟล์) · ชิปไฟ streak */}
        <View style={styles.header}>
          <Pressable
            onPress={() => router.navigate('/profile')}
            style={styles.me}
            accessibilityRole="button"
            accessibilityLabel="ไปหน้าโปรไฟล์">
            <View style={[styles.avatar, { backgroundColor: profile.avatarColor }]}>
              <AppText size={16} weight="semibold">{initialOf(profile.displayName)}</AppText>
            </View>
            <View style={styles.meText}>
              <AppText size={16} weight="bold" numberOfLines={1}>{profile.displayName || 'ฉัน'}</AppText>
              <AppText size={13} color={colors.textMuted} numberOfLines={1}>
                {rank.label} · Lv.{profile.level}
              </AppText>
              <View style={styles.xpRow}>
                <View style={styles.xpTrack}>
                  <GrowBar fraction={profile.xp / xpNeed} style={styles.xpFill} />
                </View>
                <AppText size={11} color={colors.textMuted}>
                  {profile.xp} / {xpNeed} XP
                </AppText>
              </View>
            </View>
          </Pressable>
          <Link href="/profile/streak" asChild>
            <Pressable style={styles.pill} accessibilityLabel={`Streak ${streakDays} วัน`}>
              <Flicker>
                <FlameIcon size={18} color={colors.coral} />
              </Flicker>
              <AppText weight="semibold">{streakDays}</AppText>
            </Pressable>
          </Link>
        </View>

        {/* วันที่ + คำถาม */}
        <View style={{ gap: 4 }}>
          <AppText size={14} color={colors.textMuted}>{formatThaiDay()}</AppText>
          <AppText size={30} weight="semibold" style={{ lineHeight: 40 }}>
            วันนี้ยังรอดอยู่ไหม?
          </AppText>
        </View>

        {/* ปุ่มใหญ่ "ยังรอด": เด้งเข้า → เต้นช้า ๆ + วงแหวนกระจาย 2 วง · กดแล้ว = "รอดแล้ว · N วันติด" (จางลง) */}
        <View style={styles.buttonArea}>
          <Pop delay={250} duration={700} style={styles.buttonWrap}>
            {showDone ? (
              // รอดแล้ว: วงแหวนจาง ๆ ช้า ๆ วงเดียว (สงบกว่าตอนยังไม่กด)
              <PulseRing
                key="done-ring"
                size={BUTTON_SIZE}
                color={colors.lime}
                delay={900}
                period={3600}
                maxScale={1.16}
                startOpacity={0.16}
                style={styles.ring}
              />
            ) : (
              <>
                <PulseRing size={BUTTON_SIZE} color={colors.lime} delay={1000} style={styles.ring} />
                <PulseRing size={BUTTON_SIZE} color={colors.lime} delay={2200} style={styles.ring} />
              </>
            )}
            {burst && motionOk && (
              <>
                <BurstRing />
                <Sparks radius={BUTTON_SIZE / 2 + 26} from={0.7} size={7} delay={60} duration={560} count={12} />
              </>
            )}
            <Animated.View style={pressStyle}>
              <Beat
                key={showDone ? 'done' : 'todo'}
                delay={1100}
                scale={showDone ? 1.015 : 1.035}
                period={showDone ? 3600 : 2400}
                style={[styles.halo, showDone && styles.haloDone]}>
                <Pressable
                  onPress={checkIn}
                  style={[styles.bigButton, showDone && styles.bigButtonDone]}
                  accessibilityRole="button"
                  accessibilityLabel={
                    showDone
                      ? `รอดแล้ว ${streakDays} วันติด รอบใหม่ในอีก ${hoursLeft} ชั่วโมง`
                      : `ยังรอด แตะเพื่อยืนยัน รับ ${aliveXp} XP`
                  }>
                  {showDone ? (
                    <>
                      <DrawCheck size={36} color={DONE_LIME} />
                      <AppText size={28} weight="extrabold" color={DONE_LIME} style={{ lineHeight: 38 }}>
                        รอดแล้ว
                      </AppText>
                      {/* ไฟ streak กระพริบ + จำนวนวันติด */}
                      <View style={styles.doneStreak}>
                        <Flicker>
                          <FlameIcon size={18} color={colors.coral} />
                        </Flicker>
                        <AppText size={15} weight="semibold" color={colors.text}>{streakDays} วันติด</AppText>
                      </View>
                    </>
                  ) : (
                    <>
                      <AnimatedPulse size={34} color={colors.bg} />
                      <AppText size={30} weight="extrabold" color={colors.bg} style={{ lineHeight: 38 }}>
                        ยังรอด
                      </AppText>
                      <AppText size={13} weight="medium" color={colors.bg}>
                        แตะเพื่อยืนยัน · +{aliveXp} XP
                      </AppText>
                    </>
                  )}
                </Pressable>
              </Beat>
            </Animated.View>
          </Pop>
          <Rise delay={430}>
            <AppText size={14} color={colors.textMuted} style={styles.hint}>
              {showDone ? `รอบใหม่ในอีก ${hoursLeft} ชม.` : `ถ้าไม่กดภายใน ${hoursLeft} ชม. แก๊งจะเริ่มตามหาคุณ`}
            </AppText>
            {aliveGangCount > 0 && (
              <AppText size={13} color={colors.textDim} style={styles.hint}>
                นับให้ทุกแก๊งหมวด &quot;ยังรอด&quot; ของคุณ ({aliveGangCount} แก๊ง)
              </AppText>
            )}
          </Rise>
          {/* 7 วันล่าสุด (แตะ → หน้าสะสมแบบปกติ ไม่ฉลอง) */}
          <Rise delay={500} style={{ alignSelf: 'stretch' }}>
            <Pressable
              onPress={() => router.push('/profile/streak')}
              style={styles.weekCard}
              accessibilityRole="button"
              accessibilityLabel="ดู 7 วันล่าสุด ไปหน้าสะสม">
              <WeekStrip size={28} />
            </Pressable>
          </Rise>
        </View>

        {/* หมวดอื่นวันนี้: ตอบครั้งเดียวต่อหมวด นับให้ทุกแก๊งในหมวดนั้น · ไม่บังคับตอบ */}
        {habits.length > 0 && (
          <View style={{ gap: 10 }}>
            <View style={[styles.rowBetween, { alignItems: 'baseline' }]}>
              <AppText size={17} weight="semibold">หมวดอื่นวันนี้</AppText>
              <AppText size={13} color={colors.textMuted}>ตอบแล้ว {habitsAnswered}/{habits.length}</AppText>
            </View>
            {habits.map((c) => {
              const answer = answerOf({ checkIns, tuiDays }, c, today);
              const habitGangs = gangs.filter((g) => g.category === c);
              return (
                <HabitCard
                  key={c}
                  category={c}
                  gangs={habitGangs}
                  friends={friendsIn(habitGangs, profile.displayName)}
                  answer={answer}
                  xp={answer === 'done' ? categoryXpToday(checkIns, c, today) : previewCategoryXp(checkIns, c, today)}
                  categoryStreak={streaks.byCategory[c]?.current ?? 0}
                  onAnswer={(next) => answerToday(c, next)}
                />
              );
            })}
          </View>
        )}

        {gangs.length > 0 ? (
          // เพื่อนหาย → การ์ดแซว (ไม่มีใครหาย = ไม่โชว์)
          <MissingCard missing={missing} />
        ) : (
          // ยังไม่มีแก๊ง: ชวนสร้างแก๊งใหม่ (แบบเดิม)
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
        )}
      </TabScreenScroll>
      {/* แจ้งเตือนในแอป: เพื่อนเลเวลอัป (เลื่อนลงจากด้านบน หายเองใน 4 วิ) */}
      <LevelUpToast />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 28, paddingHorizontal: 24, gap: 24 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  me: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  // รูปโปรไฟล์ 40 วงแหวน lime (แบบเดียวกับ tab bar)
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meText: { flex: 1, gap: 1 },
  xpRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 3 },
  xpTrack: { flex: 1, maxWidth: 140, height: 4, borderRadius: radius.pill, backgroundColor: colors.border, overflow: 'hidden' },
  xpFill: { height: 4, borderRadius: radius.pill, backgroundColor: colors.lime },
  weekCard: { backgroundColor: colors.surface, borderRadius: radius.lg, paddingVertical: 12, paddingHorizontal: 10 },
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
  // ตอนกดสำเร็จ: วงขอบ lime ขนาดเท่าปุ่ม ขยายออกแล้วจาง
  burstRing: {
    position: 'absolute',
    top: HALO,
    left: HALO,
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    borderWidth: 3,
    borderColor: colors.lime,
  },
  doneStreak: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  haloDone: { backgroundColor: 'rgba(198,244,50,0.04)' },
  // กดแล้ววันนี้: สีจางลง
  bigButtonDone: {
    backgroundColor: colors.limeDeep,
    borderWidth: 2,
    borderColor: 'rgba(198,244,50,0.3)',
  },
  hint: { textAlign: 'center' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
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
