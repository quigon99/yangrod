import { Link, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { BadgeGrid } from '@/components/badge-grid';
import { SettingsIcon } from '@/components/icons';
import { TabScreenScroll } from '@/components/tab-screen-scroll';
import type { MyCard } from '@/data/mock';
import { computeBadges } from '@/lib/badges';
import { getRank } from '@/lib/game';
import { initialOf, useAppStore, useStreakToday } from '@/store/app-store';
import { colors, radius } from '@/theme';

// หน้าโปรไฟล์ ตาม design/Profile.dc.html (ยังไม่มี animation)

const SCREEN_PADDING = 24;
const CARD_GAP = 4;
const PHOTO_CARD_BG = '#2F4A5E'; // สีแทนรูปจริงในการ์ดแบบรูป (จนกว่าจะเก็บรูปได้ใน M2-3)

const TABS = ['การ์ดของฉัน', 'Badge'] as const;

function comingSoon(what: string, milestone: string) {
  Alert.alert('เร็ว ๆ นี้', `${what}จะใช้ได้ใน ${milestone}`);
}

export default function ProfileScreen() {
  const [tab, setTab] = useState<(typeof TABS)[number]>('การ์ดของฉัน');
  const profile = useAppStore((s) => s.profile);
  const streakDays = useStreakToday();
  const cards = useAppStore((s) => s.cards);
  const gangCount = useAppStore((s) => s.gangs.length);
  const clearLevelUpBadge = useAppStore((s) => s.clearLevelUpBadge);
  // เปิดหน้าโปรไฟล์แล้ว → ป้าย UP ที่แท็บโปรไฟล์หายไป
  useFocusEffect(
    useCallback(() => {
      clearLevelUpBadge(); // (set ของ persist คืน Promise — ห้าม return ออกไปจาก effect)
    }, [clearLevelUpBadge]),
  );
  const checkIns = useAppStore((s) => s.checkIns);
  const bestStreak = useAppStore((s) => s.streak.best);
  // Badge จากประวัติจริง (ผู้ใช้ใหม่ = ล็อกทั้งหมด)
  const badges = computeBadges({ checkIns, bestStreak });
  const rank = getRank(profile.level);

  return (
    <TabScreenScroll contentContainerStyle={styles.content}>
      {/* หัว: @handle + ปุ่มตั้งค่า */}
      <View style={styles.rowBetween}>
        <AppText size={20} weight="bold">@{profile.handle || profile.displayName || 'ฉัน'}</AppText>
        <Link href="/profile/settings" asChild>
          <Pressable style={styles.iconButton} accessibilityRole="button" accessibilityLabel="ตั้งค่า">
            <SettingsIcon size={26} color={colors.text} strokeWidth={1.8} />
          </Pressable>
        </Link>
      </View>

      {/* รูป + ตัวเลข 3 ช่อง */}
      <View style={styles.statsRow}>
        <View style={styles.avatarWrap}>
          <View style={[styles.avatar, { backgroundColor: profile.avatarColor }]}>
            <AppText size={30} weight="bold">{initialOf(profile.displayName)}</AppText>
          </View>
          <View style={styles.levelPill}>
            <AppText size={11} weight="extrabold" color={colors.bg}>Lv.{profile.level}</AppText>
          </View>
        </View>
        <View style={styles.stats}>
          <Link href="/profile/streak" asChild>
            <Pressable style={styles.stat} accessibilityLabel={`รอดมาแล้ว ${streakDays} วัน ดู Streak`}>
              <AppText size={20} weight="bold">{streakDays}</AppText>
              <AppText size={12} color={colors.textMuted}>วันที่รอด</AppText>
            </Pressable>
          </Link>
          <View style={styles.stat}>
            <AppText size={20} weight="bold">{profile.cardsTotal}</AppText>
            <AppText size={12} color={colors.textMuted}>การ์ด</AppText>
          </View>
          <Link href="/gang" asChild>
            <Pressable style={styles.stat}>
              <AppText size={20} weight="bold">{gangCount}</AppText>
              <AppText size={12} color={colors.textMuted}>แก๊ง</AppText>
            </Pressable>
          </Link>
        </View>
      </View>

      {/* ชื่อ แรงก์ คำอธิบาย */}
      <View style={{ gap: 2 }}>
        <AppText weight="semibold">{profile.displayName}</AppText>
        <AppText size={14} color={colors.lime}>{rank.label}</AppText>
        {profile.bio ? <AppText size={14} color="#D4D4D0">{profile.bio}</AppText> : null}
      </View>

      {/* ปุ่มแก้ไข / แชร์ */}
      <View style={styles.actions}>
        <Pressable style={styles.actionButton} onPress={() => comingSoon('การแก้ไขโปรไฟล์', 'Milestone 3')}>
          <AppText size={14} weight="semibold">แก้ไขโปรไฟล์</AppText>
        </Pressable>
        <Pressable style={styles.actionButton} onPress={() => comingSoon('การแชร์โปรไฟล์', 'Milestone 4')}>
          <AppText size={14} weight="semibold">แชร์โปรไฟล์</AppText>
        </Pressable>
      </View>

      {/* แท็บ การ์ดของฉัน / Badge (เต็มความกว้างจอ) */}
      <View style={styles.tabs}>
        {TABS.map((t) => {
          const selected = t === tab;
          return (
            <Pressable
              key={t}
              onPress={() => setTab(t)}
              style={[styles.tab, { borderBottomColor: selected ? colors.lime : 'transparent' }]}
              accessibilityRole="tab"
              accessibilityState={{ selected }}>
              <AppText size={14} weight="semibold" color={selected ? colors.text : colors.textDim}>
                {t}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      {tab === 'การ์ดของฉัน' ? <CardGrid cards={cards} /> : <BadgeGrid items={badges} size="sm" />}
    </TabScreenScroll>
  );
}

/** grid การ์ด 3 คอลัมน์ ชิดขอบจอแบบ IG (การ์ดย่อสัดส่วน 3:4 ตาม design) */
function CardGrid({ cards }: { cards: MyCard[] }) {
  const { width } = useWindowDimensions();
  const tileWidth = Math.floor((width - CARD_GAP * 2) / 3);
  const tileHeight = Math.round((tileWidth * 4) / 3);

  if (cards.length === 0) {
    return (
      <View style={styles.emptyCards}>
        <AppText size={15} weight="semibold">ยังไม่มีการ์ด</AppText>
        <AppText size={14} color={colors.textMuted} style={{ textAlign: 'center' }}>
          {'กด "ยังไม่ตาย" ในหน้าวันนี้\nแล้วการ์ดใบแรกจะมาอยู่ตรงนี้'}
        </AppText>
      </View>
    );
  }

  return (
    <View style={styles.cardGrid}>
      {cards.map((c) => {
        const bg = c.withPhoto ? PHOTO_CARD_BG : colors.lime;
        const fg = c.withPhoto ? colors.text : colors.bg;
        return (
          <View
            key={c.id}
            style={[styles.cardTile, { width: tileWidth, height: tileHeight, backgroundColor: bg }]}
            accessibilityLabel={`การ์ดวันที่ ${c.day}: ${c.text}`}>
            <View style={styles.dayTag}>
              <AppText size={10} weight="bold" color={colors.lime}>วันที่ {c.day}</AppText>
            </View>
            <AppText size={12} weight="bold" color={fg} style={{ lineHeight: 16 }}>
              {c.text}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 20, paddingHorizontal: SCREEN_PADDING, gap: 16 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  iconButton: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },

  statsRow: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  avatarWrap: { width: 84, height: 84, alignItems: 'center' },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 3,
    borderColor: colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelPill: {
    position: 'absolute',
    bottom: -8,
    backgroundColor: colors.lime,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  stats: { flex: 1, flexDirection: 'row' },
  stat: { flex: 1, alignItems: 'center' },

  actions: { flexDirection: 'row', gap: 8 },
  actionButton: {
    flex: 1,
    minHeight: 40,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },

  tabs: {
    flexDirection: 'row',
    marginHorizontal: -SCREEN_PADDING,
    borderBottomWidth: 1,
    borderBottomColor: '#222228',
  },
  tab: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2 },

  // ชิดใต้แท็บ (ห่าง 4 แทน 16) และชิดขอบจอ
  cardGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: CARD_GAP,
    marginTop: -12,
    marginHorizontal: -SCREEN_PADDING,
  },
  cardTile: { padding: 8, justifyContent: 'space-between' },
  emptyCards: { alignItems: 'center', gap: 6, paddingVertical: 32, paddingHorizontal: SCREEN_PADDING },
  dayTag: {
    alignSelf: 'flex-start',
    backgroundColor: colors.bg,
    borderRadius: radius.pill,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
});
