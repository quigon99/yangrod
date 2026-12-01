import { Link, router } from 'expo-router';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { BadgeGrid } from '@/components/badge-grid';
import { Flicker } from '@/components/motion';
import { ChevronLeftIcon, FlameIcon } from '@/components/icons';
import { TabScreenScroll } from '@/components/tab-screen-scroll';
import { badges, featuredPack, me } from '@/data/mock';
import { colors, radius } from '@/theme';
import { recentThaiDayShortNames } from '@/utils/thai-date';

// หน้า Streak + Badge ตาม design/Streak.dc.html — หน้าย่อยใน Stack ของแท็บโปรไฟล์ (มี tab bar, ปัดขอบซ้ายย้อนกลับได้)
// ยังไม่มี animation — ไฟกระพริบใน M2-4

/** ย้อนกลับ — ถ้าเปิดหน้านี้ตรง ๆ (ไม่มีหน้าก่อนหน้า) ให้ไปหน้าโปรไฟล์แทน */
function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/profile');
}

export default function StreakScreen() {
  // 7 วันล่าสุด: 6 วันก่อนหน้ารอดแล้ว (ข้อมูลจำลอง), วันนี้ยังไม่ได้กด → วงประ
  const week = recentThaiDayShortNames(7).map((label, i, all) => ({ label, isToday: i === all.length - 1 }));
  const earnedCount = badges.filter((b) => b.earned).length;

  return (
    <TabScreenScroll contentContainerStyle={styles.content}>
      {/* หัว: ปุ่มกลับ + ชื่อหน้า + ไปหน้าแรงก์ */}
      <View style={styles.header}>
        <Pressable onPress={goBack} style={styles.backButton} accessibilityRole="button" accessibilityLabel="กลับ">
          <ChevronLeftIcon size={22} color={colors.text} />
        </Pressable>
        <AppText size={26} weight="extrabold" style={{ flex: 1 }}>สะสม</AppText>
        <Link href="/rank" asChild>
          <Pressable style={styles.rankPill}>
            <AppText size={14} weight="semibold" color={colors.lime}>Lv.{me.level} · ดูแรงก์</AppText>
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
            <AppText size={40} weight="extrabold" style={{ lineHeight: 50 }}>{me.streak} วัน</AppText>
            <AppText size={14} color={colors.textMuted}>
              รอดติดต่อกัน · สถิติสูงสุด {me.bestStreak} วัน
            </AppText>
          </View>
        </View>
        <View style={styles.week}>
          {week.map((d, i) => (
            <View key={i} style={styles.day} accessibilityLabel={d.isToday ? `${d.label} วันนี้ ยังไม่ได้กด` : `${d.label} รอดแล้ว`}>
              <View style={[styles.dayDot, d.isToday ? styles.dayToday : styles.dayDone]} />
              <AppText size={12} color={colors.textMuted}>{d.label}</AppText>
            </View>
          ))}
        </View>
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
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankPill: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    justifyContent: 'center',
  },

  streakCard: { backgroundColor: colors.surface, borderRadius: 22, padding: 20, gap: 16 },
  streakHeader: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  week: { flexDirection: 'row', gap: 6 },
  day: { flex: 1, alignItems: 'center', gap: 6 },
  dayDot: { width: 32, height: 32, borderRadius: 16 },
  dayDone: { backgroundColor: colors.lime },
  dayToday: { borderWidth: 2, borderStyle: 'dashed', borderColor: colors.lime },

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
