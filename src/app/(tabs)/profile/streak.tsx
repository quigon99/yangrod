import * as Haptics from 'expo-haptics';
import { Link, router, Stack, useFocusEffect, useLocalSearchParams, useNavigation } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Alert, BackHandler, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { AppText } from '@/components/app-text';
import { BackButton } from '@/components/back-button';
import { BadgeGrid } from '@/components/badge-grid';
import { CELEBRATE, CheckMark, Sparks, StreakFlip, XpBar } from '@/components/celebration';
import { FlameIcon } from '@/components/icons';
import { MonthGrid } from '@/components/month-grid';
import { Flicker, Pop, Rise, useMotionOk } from '@/components/motion';
import { TabScreenScroll } from '@/components/tab-screen-scroll';
import { badges, featuredPack } from '@/data/mock';
import { parseCelebration } from '@/lib/celebration';
import { recentWeek, todayISO, type WeekDayState } from '@/lib/checkin';
import { useAppStore, useStreakToday } from '@/store/app-store';
import { colors, radius } from '@/theme';
import { bangkokToday, fromISODate, recentThaiDayShortNames } from '@/utils/thai-date';

// หน้า Streak + Badge ตาม design/Streak.dc.html — หน้าย่อยใน Stack ของแท็บโปรไฟล์ (มี tab bar, ปัดขอบซ้ายย้อนกลับได้)
// การ์ด streak สลับมุมมอง "สัปดาห์ | เดือน" ได้ (มุมมองเดือนอยู่ใน components/month-grid.tsx)
//
// โหมดฉลอง (?celebrate=1&... จากหน้าวันนี้หลังกดรอดสำเร็จ — ดู lib/celebration.ts):
// ไฟเด้ง + ประกาย → เลข streak พลิก (สั่น Success) → จุด "วันนี้" เด้งเป็นสี (ทั้งสัปดาห์และเดือน)
// → ชิป XP เด้ง → แถบ XP เติม · ปุ่ม "แต่งการ์ดอวดเพื่อน" · ย้อนกลับ = กลับหน้าวันนี้
// ขึ้นเลเวล → animation จบแล้วเปิดหน้า LevelUp · Reduce Motion = แสดงค่าสุดท้ายทันที
// (animation ชุดนี้ย้ายมาจากหน้า /survived เดิม — design/Survived.dc.html เก็บไว้อ้างอิง)

type View_ = 'week' | 'month';
const VIEWS: { id: View_; label: string }[] = [
  { id: 'week', label: 'สัปดาห์' },
  { id: 'month', label: 'เดือน' },
];

const DAY_LABEL: Record<WeekDayState, string> = {
  done: 'รอดแล้ว',
  today: 'วันนี้ ยังไม่ได้กด',
  missed: 'พลาด',
  before: 'ยังไม่ได้เริ่มใช้',
};

/** เวลาที่เหลือ (ms) ก่อนจุด "วันนี้" เด้ง นับจากตอนเปิดหน้า */
function todayPopRemaining(startedAt: number): number {
  return Math.max(0, startedAt + CELEBRATE.todayPop - Date.now());
}

export default function StreakScreen() {
  const [view, setView] = useState<View_>('week');
  const level = useAppStore((s) => s.profile.level);
  const joinedAt = useAppStore((s) => s.profile.joinedAt);
  const streakDays = useStreakToday();
  const bestStreak = useAppStore((s) => s.streak.best);
  const checkIns = useAppStore((s) => s.checkIns);
  const earnedCount = badges.filter((b) => b.earned).length;

  const navigation = useNavigation();
  const motionOk = useMotionOk();
  const celebration = parseCelebration(useLocalSearchParams());
  // จุด "วันนี้" เด้งหลังเลขพลิก — สลับมุมมองระหว่างฉลองให้เด้งตามเวลาที่เหลือ (ไม่เริ่มนับใหม่)
  const [startedAt] = useState(() => Date.now());
  const [todayDelay, setTodayDelay] = useState<number>(CELEBRATE.todayPop);

  // 7 วันล่าสุดจากประวัติจริง: รอดแล้ว = วงเต็ม · วันนี้ยังไม่กด = วงประ · พลาด = วงแดงเข้ม · ก่อนเริ่มใช้ = วงขอบจาง
  const DAY_STYLE = { done: styles.dayDone, today: styles.dayToday, missed: styles.dayMissed, before: styles.dayBefore };
  const labels = recentThaiDayShortNames(7);
  const week = recentWeek(checkIns, todayISO(), joinedAt).map((d, i) => ({ label: labels[i], status: d.status }));

  const pickView = (next: View_) => {
    if (next === view) return;
    Haptics.selectionAsync().catch(() => {});
    setTodayDelay(todayPopRemaining(startedAt));
    setView(next);
  };

  // ย้อนกลับจากโหมดฉลอง → หน้าวันนี้ และล้าง Stack โปรไฟล์กลับเป็นหน้าโปรไฟล์ (ครั้งหน้าเปิดแท็บโปรไฟล์จะไม่ค้างหน้านี้)
  const leaveCelebration = useCallback(() => {
    router.navigate('/');
    navigation.reset({ index: 0, routes: [{ name: 'index' as never }] });
  }, [navigation]);

  // ขึ้นเลเวล → พอ animation ฉลองจบค่อยเปิดหน้า LevelUp (ครั้งเดียว · ออกจากหน้าก่อนถึงเวลา = ยกเลิก แล้วเปิดตอนกลับมา)
  const levelFrom = celebration?.fromLevel ?? 0;
  const levelTo = celebration?.level ?? 0;
  const levelUpShown = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (levelTo <= levelFrom || levelUpShown.current) return;
      const timer = setTimeout(
        () => {
          levelUpShown.current = true;
          router.push({ pathname: '/level-up', params: { from: String(levelFrom), to: String(levelTo) } });
        },
        motionOk ? CELEBRATE.levelUpAt : CELEBRATE.levelUpAtReduced,
      );
      return () => clearTimeout(timer);
    }, [levelFrom, levelTo, motionOk]),
  );

  // Android: ปุ่มย้อนกลับของเครื่องในโหมดฉลอง → หน้าวันนี้
  const celebrating = celebration !== null;
  useFocusEffect(
    useCallback(() => {
      if (!celebrating) return;
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        leaveCelebration();
        return true;
      });
      return () => sub.remove();
    }, [celebrating, leaveCelebration]),
  );

  return (
    <TabScreenScroll contentContainerStyle={styles.content}>
      {/* โหมดฉลอง: ปิดปัดขอบจอย้อนกลับ (จะพากลับหน้าโปรไฟล์) ให้ใช้ปุ่มกลับที่พาไปหน้าวันนี้แทน */}
      <Stack.Screen options={{ gestureEnabled: !celebration }} />

      {/* หัว: ปุ่มกลับ + ชื่อหน้า + ไปหน้าแรงก์ */}
      <View style={styles.header}>
        <BackButton fallback="/profile" onPress={celebration ? leaveCelebration : undefined} />
        <AppText size={26} weight="extrabold" style={{ flex: 1 }}>สะสม</AppText>
        <Link href="/rank" asChild>
          <Pressable style={styles.rankPill}>
            <AppText size={14} weight="semibold" color={colors.lime}>Lv.{level} · ดูแรงก์</AppText>
          </Pressable>
        </Link>
      </View>

      {/* การ์ด streak */}
      <View style={styles.streakCard}>
        <View style={styles.streakHeader}>
          {celebration ? (
            <View style={styles.flameBox}>
              <Sparks radius={44} size={6} delay={CELEBRATE.sparks} />
              <Pop delay={100} duration={700} from={0.3}>
                <Flicker>
                  <FlameIcon size={52} color={colors.coral} strokeWidth={1.8} />
                </Flicker>
              </Pop>
            </View>
          ) : (
            <Flicker>
              <FlameIcon size={52} color={colors.coral} strokeWidth={1.8} />
            </Flicker>
          )}
          <View style={{ flex: 1 }}>
            <View style={styles.numberRow} accessibilityLabel={`${streakDays} วัน`}>
              {celebration ? (
                <StreakFlip from={celebration.fromStreak} to={celebration.streak} size={40} lineHeight={50} />
              ) : (
                <AppText size={40} weight="extrabold" style={{ lineHeight: 50 }}>{streakDays}</AppText>
              )}
              <AppText size={40} weight="extrabold" style={{ lineHeight: 50 }}> วัน</AppText>
            </View>
            <AppText size={14} color={colors.textMuted}>
              รอดติดต่อกัน · สถิติสูงสุด {bestStreak} วัน
            </AppText>
          </View>
        </View>

        {/* สลับมุมมอง สัปดาห์ | เดือน */}
        <View style={styles.segment} accessibilityRole="tablist">
          {VIEWS.map((v) => {
            const selected = v.id === view;
            return (
              <Pressable
                key={v.id}
                onPress={() => pickView(v.id)}
                style={[styles.segmentItem, selected && { backgroundColor: colors.text }]}
                accessibilityRole="tab"
                accessibilityState={{ selected }}>
                <AppText size={14} weight="semibold" color={selected ? colors.bg : colors.text}>
                  {v.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        {view === 'week' ? (
          <View style={styles.week}>
            {week.map((d, i) => {
              // โหมดฉลอง: วันนี้เริ่มเป็นวงประ แล้วเด้งเป็นวงเต็มมีเครื่องหมายถูกหลังเลขพลิก
              const popToday = celebration && i === 6 && d.status === 'done';
              return (
                <View key={i} style={styles.day} accessibilityLabel={`${d.label} ${DAY_LABEL[d.status]}`}>
                  {popToday ? (
                    <Pop delay={i * 50} style={[styles.dayDot, styles.dayToday]}>
                      <Pop delay={todayDelay} from={0.3} style={[styles.dayFill, styles.dayDone]}>
                        <CheckMark size={16} />
                      </Pop>
                    </Pop>
                  ) : (
                    <Pop delay={i * 50} style={[styles.dayDot, DAY_STYLE[d.status]]}>
                      {null}
                    </Pop>
                  )}
                  <AppText size={12} color={colors.textMuted}>{d.label}</AppText>
                </View>
              );
            })}
          </View>
        ) : (
          <MonthGrid
            history={checkIns}
            today={bangkokToday()}
            joined={fromISODate(joinedAt)}
            celebrate={celebration ? { category: celebration.category, delay: todayDelay } : undefined}
          />
        )}
      </View>

      {/* โหมดฉลอง: XP ที่ได้ + แถบ XP + ปุ่มแต่งการ์ด */}
      {celebration && (
        <View style={{ gap: 14 }}>
          <View style={styles.chips}>
            {celebration.baseXp > 0 && (
              <Pop delay={CELEBRATE.chip1} style={[styles.chip, { backgroundColor: colors.lime }]}>
                <AppText size={15} weight="bold" color={colors.bg}>+{celebration.baseXp} XP</AppText>
              </Pop>
            )}
            {celebration.bonus > 0 && (
              <Pop delay={CELEBRATE.chip2} style={[styles.chip, { backgroundColor: colors.limeDeep }]}>
                <AppText size={15} weight="bold" color={colors.lime}>+{celebration.bonus} โบนัส streak</AppText>
              </Pop>
            )}
          </View>
          <Rise delay={CELEBRATE.chip1}>
            <XpBar
              fromLevel={celebration.fromLevel}
              fromXp={celebration.fromXp}
              level={celebration.level}
              xp={celebration.xp}
            />
          </Rise>
          <Rise delay={CELEBRATE.xpBarDelay}>
            <Pressable onPress={() => router.push('/card')} style={styles.primary} accessibilityRole="button">
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={colors.bg} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M12 15V3M7 8l5-5 5 5" />
                <Path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
              </Svg>
              <AppText size={17} weight="bold" color={colors.bg}>แต่งการ์ดอวดเพื่อน</AppText>
            </Pressable>
          </Rise>
        </View>
      )}

      {/* Badge */}
      <View style={[styles.rowBetween, { alignItems: 'baseline' }]}>
        <AppText size={18} weight="semibold">Badge</AppText>
        <AppText size={14} color={colors.textMuted}>ได้แล้ว {earnedCount} จาก {badges.length}</AppText>
      </View>
      <BadgeGrid items={badges} size="md" />

      {/* ของขาย (M6) */}
      <View style={styles.promo}>
        <View style={{ flex: 1 }}>
          <AppText size={15} weight="semibold" color={colors.bg}>{featuredPack.title}</AppText>
          <AppText size={13} color={colors.bg}>{featuredPack.subtitle}</AppText>
        </View>
        <Pressable
          style={styles.buyButton}
          onPress={() => Alert.alert('เร็ว ๆ นี้', 'ร้านธีมการ์ดและชุดมุกจะเปิดใน Milestone 6')}
          accessibilityRole="button">
          <AppText size={15} weight="semibold" color={colors.lime}>{featuredPack.price}</AppText>
        </Pressable>
      </View>
    </TabScreenScroll>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 28, paddingHorizontal: 24, gap: 20 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rankPill: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    justifyContent: 'center',
  },

  streakCard: { backgroundColor: colors.surface, borderRadius: 22, padding: 18, gap: 16 },
  streakHeader: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  flameBox: { alignItems: 'center', justifyContent: 'center' },
  numberRow: { flexDirection: 'row', alignItems: 'center' },

  // segmented control แบบ pill — ปุ่มสูง 44 เพื่อให้แตะง่าย (design ใช้ 36)
  segment: { flexDirection: 'row', gap: 4, backgroundColor: colors.bg, borderRadius: radius.pill, padding: 4 },
  segmentItem: { flex: 1, minHeight: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },

  week: { flexDirection: 'row', gap: 6 },
  day: { flex: 1, alignItems: 'center', gap: 6 },
  dayDot: { width: 32, height: 32, borderRadius: 16 },
  dayDone: { backgroundColor: colors.lime },
  dayToday: { borderWidth: 2, borderStyle: 'dashed', borderColor: colors.lime },
  dayMissed: { backgroundColor: '#5A2A1E' },
  dayBefore: { borderWidth: 1.5, borderColor: '#2A2A31' },
  // วงเต็มที่เด้งทับวงประ "วันนี้" (โหมดฉลอง) — เลยขอบ 2 ให้ทับพอดี
  dayFill: {
    position: 'absolute',
    top: -2,
    left: -2,
    right: -2,
    bottom: -2,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },

  chips: { flexDirection: 'row', gap: 8, justifyContent: 'center' },
  chip: { borderRadius: radius.pill, paddingVertical: 6, paddingHorizontal: 14 },
  primary: {
    minHeight: 54,
    borderRadius: radius.pill,
    backgroundColor: colors.lime,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  promo: {
    backgroundColor: colors.lime,
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  buyButton: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    backgroundColor: colors.bg,
    justifyContent: 'center',
  },
});
