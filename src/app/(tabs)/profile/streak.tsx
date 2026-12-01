import * as Haptics from 'expo-haptics';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { BackButton } from '@/components/back-button';
import { BadgeGrid } from '@/components/badge-grid';
import { FlameIcon } from '@/components/icons';
import { MonthGrid } from '@/components/month-grid';
import { Flicker, Pop } from '@/components/motion';
import { TabScreenScroll } from '@/components/tab-screen-scroll';
import { badges, featuredPack } from '@/data/mock';
import { hasAnyCheckIn, todayISO } from '@/lib/checkin';
import { useAppStore, useStreakToday } from '@/store/app-store';
import { colors, radius } from '@/theme';
import { addDaysISO, bangkokToday, fromISODate, recentThaiDayShortNames } from '@/utils/thai-date';

// หน้า Streak + Badge ตาม design/Streak.dc.html — หน้าย่อยใน Stack ของแท็บโปรไฟล์ (มี tab bar, ปัดขอบซ้ายย้อนกลับได้)
// การ์ด streak สลับมุมมอง "สัปดาห์ | เดือน" ได้ (มุมมองเดือนอยู่ใน components/month-grid.tsx)

type View_ = 'week' | 'month';
const VIEWS: { id: View_; label: string }[] = [
  { id: 'week', label: 'สัปดาห์' },
  { id: 'month', label: 'เดือน' },
];

type DayState = 'done' | 'today' | 'missed' | 'before';

const DAY_LABEL: Record<DayState, string> = {
  done: 'รอดแล้ว',
  today: 'วันนี้ ยังไม่ได้กด',
  missed: 'พลาด',
  before: 'ยังไม่ได้เริ่มใช้',
};

export default function StreakScreen() {
  const [view, setView] = useState<View_>('week');
  const level = useAppStore((s) => s.profile.level);
  const joinedAt = useAppStore((s) => s.profile.joinedAt);
  const streakDays = useStreakToday();
  const bestStreak = useAppStore((s) => s.streak.best);
  const checkIns = useAppStore((s) => s.checkIns);
  const earnedCount = badges.filter((b) => b.earned).length;

  // 7 วันล่าสุดจากประวัติจริง: รอดแล้ว = วงเต็ม · วันนี้ยังไม่กด = วงประ · พลาด = วงแดงเข้ม · ก่อนเริ่มใช้ = วงขอบจาง
  const DAY_STYLE = { done: styles.dayDone, today: styles.dayToday, missed: styles.dayMissed, before: styles.dayBefore };
  const today = todayISO();
  const week = recentThaiDayShortNames(7).map((label, i) => {
    const date = addDaysISO(today, i - 6);
    const status: DayState = hasAnyCheckIn(checkIns, date)
      ? 'done'
      : date === today
        ? 'today'
        : date < joinedAt
          ? 'before'
          : 'missed';
    return { label, status };
  });

  const pickView = (next: View_) => {
    if (next === view) return;
    Haptics.selectionAsync().catch(() => {});
    setView(next);
  };

  return (
    <TabScreenScroll contentContainerStyle={styles.content}>
      {/* หัว: ปุ่มกลับ + ชื่อหน้า + ไปหน้าแรงก์ */}
      <View style={styles.header}>
        <BackButton fallback="/profile" />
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
          <Flicker>
            <FlameIcon size={52} color={colors.coral} strokeWidth={1.8} />
          </Flicker>
          <View style={{ flex: 1 }}>
            <AppText size={40} weight="extrabold" style={{ lineHeight: 50 }}>{streakDays} วัน</AppText>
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
            {week.map((d, i) => (
              <View key={i} style={styles.day} accessibilityLabel={`${d.label} ${DAY_LABEL[d.status]}`}>
                <Pop delay={i * 50} style={[styles.dayDot, DAY_STYLE[d.status]]}>
                  {null}
                </Pop>
                <AppText size={12} color={colors.textMuted}>{d.label}</AppText>
              </View>
            ))}
          </View>
        ) : (
          <MonthGrid history={checkIns} today={bangkokToday()} joined={fromISODate(joinedAt)} />
        )}
      </View>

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
