import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { AppText } from '@/components/app-text';
import { PlusIcon } from '@/components/icons';
import { GrowBar } from '@/components/motion';
import { TabScreenScroll } from '@/components/tab-screen-scroll';
import { effectiveXpWeek, todayISO } from '@/lib/checkin';
import { getRank, RANK_TIERS, tierRangeLabel, XP_RULES, xpToNextLevel } from '@/lib/game';
import { buildBoards, myPosition, type BoardEntry } from '@/lib/leaderboard';
import { initialOf, useAppStore } from '@/store/app-store';
import { colors, radius } from '@/theme';

// หน้าแรงก์ ตาม design/Rank.dc.html (ยังไม่มี animation — XP bar วิ่งใน M2-4)

const SHIELD_PATH = 'M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z';
const POSITION_COLORS = [colors.lime, colors.text, colors.coral]; // อันดับ 1–3

const XP_CHIPS = [
  `กดรอด +${XP_RULES.checkIn}`,
  `Streak โบนัสสูงสุด +${XP_RULES.streakBonusMax}`,
  `ช่วยเพื่อนกลับมา +${XP_RULES.helpFriendBack}`,
  `ชวนเพื่อน +${XP_RULES.inviteFriend}`,
];

function Shield({ size, fill, stroke, strokeWidth }: { size: number; fill: string; stroke: string; strokeWidth: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round">
      <Path d={SHIELD_PATH} />
    </Svg>
  );
}

export default function RankScreen() {
  const [boardIndex, setBoardIndex] = useState(0);
  const profile = useAppStore((s) => s.profile);
  const gangs = useAppStore((s) => s.gangs);
  const { level, xp } = profile;
  const rank = getRank(level);
  const xpNeeded = xpToNextLevel(level);
  const progress = Math.min(1, xp / xpNeeded);

  // ตารางอันดับจากแก๊งจริงใน store · แถว "คุณ" = ชื่อ/Lv/xp_week จริง (xp_week รีเซ็ตทุกวันจันทร์)
  const boards = buildBoards(gangs, {
    displayName: profile.displayName,
    initial: initialOf(profile.displayName),
    photoColor: profile.avatarColor,
    level,
    xpWeek: effectiveXpWeek(profile, todayISO()),
  });
  const board = boards[Math.min(boardIndex, boards.length - 1)];
  // อันดับของฉันในแก๊งแรก สำหรับบรรทัดใต้ชื่อแรงก์ (ยังไม่มีแก๊ง = ไม่โชว์)
  const homeBoard = boards[0];
  const homePosition = homeBoard ? myPosition(homeBoard) : 0;

  return (
    <TabScreenScroll contentContainerStyle={styles.content}>
      <AppText size={26} weight="extrabold">แรงก์</AppText>

      {/* การ์ดแรงก์ → หน้าเลเวลอัป */}
      <Link href="/level-up" asChild>
        <Pressable style={styles.rankCard} accessibilityLabel={`แรงก์ ${rank.label} เลเวล ${level}`}>
          <View style={styles.rankHeader}>
            <View style={styles.bigShield}>
              <Shield size={64} fill={colors.lime} stroke={colors.lime} strokeWidth={1} />
              <View style={styles.bigShieldLabel}>
                <AppText size={18} weight="extrabold" color={colors.bg}>{rank.division}</AppText>
              </View>
            </View>
            <View style={{ flex: 1 }}>
              <AppText size={22} weight="extrabold" style={{ lineHeight: 30 }}>{rank.label}</AppText>
              <AppText size={14} color={colors.textMuted}>
                Lv.{level}
                {homeBoard && homePosition > 0 ? ` · อันดับ ${homePosition} ใน${homeBoard.label}สัปดาห์นี้` : ''}
              </AppText>
            </View>
          </View>
          <View style={{ gap: 6 }}>
            <View style={styles.xpTrack}>
              {/* XP bar วิ่งจาก 0 (keyframe "grow") */}
              <GrowBar fraction={progress} style={styles.xpFill} />
            </View>
            <View style={styles.rowBetween}>
              <AppText size={13} color={colors.textMuted}>{xp} / {xpNeeded} XP</AppText>
              <AppText size={13} color={colors.textMuted}>
                อีก {xpNeeded - xp} XP ถึง Lv.{level + 1}
              </AppText>
            </View>
          </View>
        </Pressable>
      </Link>

      {/* บันไดแรงก์ 5 ขั้น */}
      <View style={styles.ladder}>
        {RANK_TIERS.map((tier, i) => {
          const current = i === rank.tierIndex;
          const passed = i < rank.tierIndex;
          const ahead = i > rank.tierIndex;
          return (
            <View key={tier.name} style={[styles.ladderStep, ahead && { opacity: 0.6 }]}>
              <Shield
                size={30}
                fill={current ? colors.lime : passed ? '#3A3F2A' : 'none'}
                stroke={ahead ? '#55555E' : colors.lime}
                strokeWidth={1.8}
              />
              <AppText
                size={11}
                weight={current ? 'bold' : 'regular'}
                style={{ textAlign: 'center', lineHeight: 15 }}>
                {tier.name}
              </AppText>
              <AppText size={10} color={colors.textMuted}>{tierRangeLabel(tier)}</AppText>
            </View>
          );
        })}
      </View>

      {/* อันดับรายสัปดาห์ */}
      <View style={{ gap: 8 }}>
        <View style={[styles.rowBetween, { alignItems: 'baseline' }]}>
          <AppText weight="semibold">อันดับสัปดาห์นี้</AppText>
          <AppText size={12} color={colors.textMuted}>รีเซ็ตทุกวันจันทร์</AppText>
        </View>
        {!board ? (
          // ยังไม่มีแก๊ง → ชวนสร้างแก๊ง
          <View style={styles.empty}>
            <AppText size={15} color={colors.textMuted} style={{ textAlign: 'center' }}>
              {'สร้างแก๊งแล้วแข่ง XP\nกับเพื่อนทุกสัปดาห์'}
            </AppText>
            <Link href="/gang/create" asChild>
              <Pressable style={styles.emptyButton} accessibilityRole="button">
                <PlusIcon size={18} color={colors.bg} strokeWidth={2.4} />
                <AppText size={15} weight="semibold" color={colors.bg}>สร้างแก๊ง</AppText>
              </Pressable>
            </Link>
          </View>
        ) : (
        <>
        <View style={styles.segment}>
          {boards.map((b, i) => {
            const selected = b.id === board.id;
            return (
              <Pressable
                key={b.id}
                onPress={() => setBoardIndex(i)}
                style={[styles.segmentItem, selected && { backgroundColor: colors.text }]}
                accessibilityRole="tab"
                accessibilityState={{ selected }}>
                <AppText size={13} weight="semibold" color={selected ? colors.bg : colors.text}>
                  {b.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
        <View>
          {board.entries.map((entry, i) => (
            <BoardRow key={entry.id} entry={entry} position={i + 1} />
          ))}
        </View>
        </>
        )}
      </View>

      {/* วิธีได้ XP */}
      <View style={styles.chips}>
        <AppText size={12} color={colors.textMuted} style={{ width: '100%' }}>วิธีได้ XP</AppText>
        {XP_CHIPS.map((text) => (
          <View key={text} style={styles.chip}>
            <AppText size={12}>{text}</AppText>
          </View>
        ))}
      </View>
    </TabScreenScroll>
  );
}

function BoardRow({ entry, position }: { entry: BoardEntry; position: number }) {
  return (
    <View style={[styles.boardRow, entry.isMe && { backgroundColor: colors.limeDeep }]}>
      <AppText
        size={16}
        weight="extrabold"
        color={POSITION_COLORS[position - 1] ?? colors.textMuted}
        style={styles.position}>
        {position}
      </AppText>
      <View style={[styles.avatar, { backgroundColor: entry.photoColor }]}>
        <AppText size={14} weight="semibold">{entry.initial}</AppText>
      </View>
      <View style={{ flex: 1 }}>
        <AppText size={15} weight="medium">{entry.name}</AppText>
        <AppText size={12} color={colors.textMuted}>
          Lv.{entry.level} · {getRank(entry.level).tierName}
        </AppText>
      </View>
      <AppText size={14} weight="semibold">{entry.xpWeek} XP</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 20, paddingHorizontal: 24, gap: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },

  rankCard: { backgroundColor: colors.surface, borderRadius: 22, padding: 16, gap: 10 },
  rankHeader: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  bigShield: { width: 64, height: 64 },
  bigShieldLabel: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 4,
  },
  xpTrack: { height: 10, borderRadius: radius.pill, backgroundColor: colors.border, overflow: 'hidden' },
  xpFill: { height: 10, borderRadius: radius.pill, backgroundColor: colors.lime },

  ladder: { flexDirection: 'row', gap: 6 },
  ladderStep: { flex: 1, alignItems: 'center', gap: 4 },

  segment: {
    flexDirection: 'row',
    gap: 4,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    padding: 4,
  },
  segmentItem: { flex: 1, minHeight: 36, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },

  boardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 14,
  },
  position: { width: 22, textAlign: 'center' },
  avatar: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },

  empty: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 20, gap: 12, alignItems: 'center' },
  emptyButton: {
    minHeight: 48,
    paddingHorizontal: 20,
    borderRadius: radius.pill,
    backgroundColor: colors.lime,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { backgroundColor: colors.surface, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 5 },
});
