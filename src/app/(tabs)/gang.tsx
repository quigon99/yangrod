import { Link } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { CATEGORY_ICON, roastLevelName } from '@/components/category-icon';
import { PlusIcon, FlameIcon } from '@/components/icons';
import { TabScreenScroll } from '@/components/tab-screen-scroll';
import { categoryMeta } from '@/data/content';
import type { Member, MemberStatus, PhotoSource } from '@/data/mock';
import { useAppStore, useStreaks } from '@/store/app-store';
import { colors, radius } from '@/theme';

// หน้าแก๊ง ตาม design/Gang.dc.html (ยังไม่มี animation — ทำใน M2)


const STATUS_COLOR: Record<MemberStatus, { ring: string; text: string }> = {
  done: { ring: colors.lime, text: colors.lime },
  waiting: { ring: colors.borderStrong, text: colors.textMuted },
  missing: { ring: colors.coral, text: colors.coral },
};

const SOURCE_BADGE: Record<PhotoSource, { letter: string; bg: string; label: string }> = {
  line: { letter: 'L', bg: colors.line, label: 'รูปจาก LINE' },
  facebook: { letter: 'f', bg: colors.facebook, label: 'รูปจาก Facebook' },
};

/** ยังไม่มีแก๊ง → ชวนสร้างแก๊งแรก (M4 จะมีชวนเพื่อน/เข้าร่วมด้วยลิงก์) */
function EmptyGangs() {
  return (
    <TabScreenScroll contentContainerStyle={styles.content}>
      <View style={{ gap: 2 }}>
        <AppText size={26} weight="extrabold">แก๊งยังรอด</AppText>
        <AppText size={14} color={colors.textMuted}>เช็กว่าเพื่อนยังรอดจาก... อยู่ไหม</AppText>
      </View>
      <View style={styles.empty}>
        <AppText size={17} weight="semibold">ยังไม่มีแก๊ง</AppText>
        <AppText size={14} color={colors.textMuted} style={{ textAlign: 'center' }}>
          {'สร้างแก๊งแล้วชวนเพื่อนมากดรอดด้วยกัน\nใครหายไป ทั้งแก๊งจะรู้'}
        </AppText>
        <Link href="/gang/create" asChild>
          <Pressable style={styles.emptyButton} accessibilityRole="button">
            <PlusIcon size={18} color={colors.bg} strokeWidth={2.4} />
            <AppText size={15} weight="semibold" color={colors.bg}>สร้างแก๊งแรก</AppText>
          </Pressable>
        </Link>
      </View>
    </TabScreenScroll>
  );
}

export default function GangScreen() {
  const gangs = useAppStore((s) => s.gangs);
  const [selectedId, setSelectedId] = useState(gangs[0]?.id ?? '');
  const gang = gangs.find((g) => g.id === selectedId) ?? gangs[0];
  // streak รายหมวดของฉัน (ตอบครั้งเดียวต่อหมวด นับให้ทุกแก๊งในหมวดนั้น)
  const categoryStreaks = useStreaks().byCategory;
  if (!gang) return <EmptyGangs />; // ผู้ใช้ใหม่ยังไม่มีแก๊ง

  const doneCount = gang.members.filter((m) => m.status === 'done').length;
  const total = gang.members.length;
  // หมวด "ยังรอด" ใช้คำว่า "ทัก" แทน "แซว" ให้สุภาพ
  const roastVerb = gang.category === 'alive' ? 'ทัก' : 'แซว';

  return (
    <TabScreenScroll contentContainerStyle={styles.content}>
      {/* หัวข้อ */}
      <View style={{ gap: 2 }}>
        <AppText size={26} weight="extrabold">แก๊งยังรอด</AppText>
        <AppText size={14} color={colors.textMuted}>เช็กว่าเพื่อนยังรอดจาก... อยู่ไหม</AppText>
      </View>

      {/* ชิปเลือกแก๊ง + ปุ่มสร้างแก๊ง */}
      <View style={styles.chips}>
        {gangs.map((g) => {
          const active = g.id === gang.id;
          const Icon = CATEGORY_ICON[g.category];
          const fg = active ? colors.bg : colors.text;
          return (
            <Pressable
              key={g.id}
              onPress={() => setSelectedId(g.id)}
              style={[styles.chip, active ? styles.chipOn : styles.chipOff]}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}>
              <Icon size={16} color={fg} strokeWidth={2.2} />
              <AppText size={14} weight={active ? 'semibold' : 'regular'} color={fg}>
                {g.name}
              </AppText>
            </Pressable>
          );
        })}
        <Link href="/gang/create" asChild>
          <Pressable style={styles.addChip} accessibilityLabel="สร้างแก๊งใหม่">
            <PlusIcon size={18} color={colors.text} />
          </Pressable>
        </Link>
      </View>

      {/* กล่องมุกแซวสีส้ม */}
      <View style={styles.roastBox}>
        <AppText size={17} weight="semibold" style={{ lineHeight: 25 }}>
          {`"${gang.roast.text}"`}
        </AppText>
        <View style={styles.rowBetween}>
          <Pressable
            style={styles.roastButton}
            onPress={() => Alert.alert('เร็ว ๆ นี้', 'ส่งข้อความเข้า LINE จะใช้ได้ใน Milestone 4')}>
            <AppText size={15} weight="semibold" color={colors.bg}>
              {roastVerb}{gang.roast.targetName}ใน LINE
            </AppText>
          </Pressable>
          <AppText size={13} color="#D9A595">โหมดมุก: {roastLevelName(gang.roastLevel)}</AppText>
        </View>
      </View>

      {/* แถบความคืบหน้า */}
      <View style={{ gap: 8 }}>
        <View style={styles.rowBetween}>
          <AppText size={14}>{gang.progressLabel}</AppText>
          <AppText size={14} color={colors.textMuted}>{doneCount} จาก {total} คน</AppText>
        </View>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${(doneCount / total) * 100}%` }]} />
        </View>
        <View style={styles.myStreak}>
          <FlameIcon size={14} color={colors.coral} />
          <AppText size={13} color={colors.textMuted}>
            streak หมวด{categoryMeta[gang.category].name}ของคุณ {categoryStreaks[gang.category]?.current ?? 0} วันติด
          </AppText>
        </View>
      </View>

      {/* รายชื่อสมาชิก */}
      <View>
        {gang.members.map((m) => (
          <MemberRow key={m.id} member={m} />
        ))}
      </View>
    </TabScreenScroll>
  );
}

function MemberRow({ member: m }: { member: Member }) {
  const s = STATUS_COLOR[m.status];
  const src = SOURCE_BADGE[m.photoSource];
  return (
    <View style={styles.row}>
      <View style={styles.avatarWrap}>
        <View style={[styles.avatar, { borderColor: s.ring, backgroundColor: m.photoColor }]}>
          <AppText size={15} weight="semibold">{m.initial}</AppText>
        </View>
        <View style={[styles.sourceBadge, { backgroundColor: src.bg }]} accessibilityLabel={src.label}>
          <AppText size={9} weight="extrabold" color="#FFFFFF" style={{ lineHeight: 11 }}>
            {src.letter}
          </AppText>
        </View>
      </View>

      <View style={{ flex: 1 }}>
        <View style={styles.nameRow}>
          <AppText size={15} weight="medium">{m.name}</AppText>
          <View style={styles.lvBadge}>
            <AppText size={12} weight="semibold" color={colors.lime}>Lv.{m.level}</AppText>
          </View>
          {m.levelUp && (
            <View style={styles.upBadge}>
              <AppText size={11} weight="extrabold" color={colors.bg}>LEVEL UP!</AppText>
            </View>
          )}
        </View>
        <AppText size={13} color={s.text}>{m.statusText}</AppText>
      </View>

      <AppText size={13} color={colors.textMuted}>{m.streakDays} วัน</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  myStreak: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  empty: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 24, gap: 10, alignItems: 'center' },
  emptyButton: {
    marginTop: 6,
    minHeight: 48,
    paddingHorizontal: 20,
    borderRadius: radius.pill,
    backgroundColor: colors.lime,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  content: { paddingTop: 28, paddingHorizontal: 24, gap: 16 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },

  chips: { flexDirection: 'row', gap: 8 },
  chip: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chipOn: { backgroundColor: colors.text },
  chipOff: { borderWidth: 1, borderColor: colors.borderStrong },
  addChip: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },

  roastBox: { backgroundColor: colors.coralDeep, borderRadius: 18, padding: 16, gap: 12 },
  roastButton: {
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: radius.pill,
    backgroundColor: colors.coral,
    justifyContent: 'center',
  },

  track: { height: 8, borderRadius: radius.pill, backgroundColor: '#22222A', overflow: 'hidden' },
  fill: { height: 8, borderRadius: radius.pill, backgroundColor: colors.lime },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#1E1E24',
  },
  avatarWrap: { width: 44, height: 44 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sourceBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  lvBadge: { backgroundColor: colors.limeDeep, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 },
  upBadge: { backgroundColor: colors.lime, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 },
});
