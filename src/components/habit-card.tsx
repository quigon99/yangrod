import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { AppText } from '@/components/app-text';
import { CATEGORY_COLOR, CATEGORY_ICON, CATEGORY_TINT } from '@/components/category-icon';
import { CheckMark } from '@/components/celebration';
import { Pop } from '@/components/motion';
import { categoryMeta, type GangCategory } from '@/data/content';
import type { Gang, Member } from '@/data/mock';
import type { AnswerOrNone } from '@/lib/checkin';
import { colors, radius } from '@/theme';

// การ์ด 1 หมวดใน "หมวดอื่นวันนี้" (หน้าแรก) ตาม design/HomeV2.dc.html
// ยังไม่ตอบ: ปุ่ม "[ทำ]แล้ว" (ใหญ่, สีหมวด) + "ตุย" (เล็ก, ขอบ) · ตอบแล้ว: แถบผลลัพธ์ แตะเพื่อเปลี่ยนใจ (ภายในวัน)
// ตอบครั้งเดียวนับให้ทุกแก๊งในหมวดนั้น · ข้อมูลเพื่อนยังเป็นตัวอย่างจนถึง M4

const MAX_FACES = 4;
const TUI_PATH = 'M12 3a8 8 0 0 0-5 14.2V20h10v-2.8A8 8 0 0 0 12 3zM9 12h.01M15 12h.01M10 20v-2M14 20v-2';

/** ไอคอนหัวกะโหลกการ์ตูน (ปุ่ม "ตุย") */
export function TuiIcon({ size = 16, color }: { size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round">
      <Path d={TUI_PATH} />
    </Svg>
  );
}

type Props = {
  category: GangCategory;
  gangs: Gang[]; // แก๊งของฉันในหมวดนี้
  friends: Member[]; // เพื่อนในแก๊งหมวดนี้ (ไม่ซ้ำ ไม่นับตัวเอง)
  answer: AnswerOrNone;
  /** XP ที่ได้/จะได้จากหมวดนี้ (ทำแล้ว = ที่ได้จริง · ยังไม่ตอบ = ถ้ากดทำแล้วตอนนี้) */
  xp: number;
  categoryStreak: number;
  onAnswer: (answer: AnswerOrNone) => void;
};

export function HabitCard({ category, gangs, friends, answer, xp, categoryStreak, onAnswer }: Props) {
  const meta = categoryMeta[category];
  const color = CATEGORY_COLOR[category];
  const Icon = CATEGORY_ICON[category];
  const friendsDone = friends.filter((m) => m.status === 'done').length + (answer === 'done' ? 1 : 0);

  const choose = (next: AnswerOrNone) => {
    if (next === 'done') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    else Haptics.selectionAsync().catch(() => {});
    onAnswer(next);
  };

  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={[styles.iconBox, { backgroundColor: CATEGORY_TINT[category] }]}>
          <Icon size={22} color={color} strokeWidth={2.1} />
        </View>
        <View style={{ flex: 1, gap: 4, minWidth: 0 }}>
          <View style={styles.titleRow}>
            <AppText size={15} weight="semibold">{meta.name}</AppText>
            {categoryStreak > 0 && (
              <AppText size={12} color={colors.textMuted}>· {categoryStreak} วันติด</AppText>
            )}
          </View>
          <AppText size={12} color={colors.textDim} numberOfLines={1}>
            {gangs.map((g) => g.name).join(' · ')}
          </AppText>
          <View style={styles.facesRow}>
            <View style={{ flexDirection: 'row' }}>
              {friends.slice(0, MAX_FACES).map((m, i) => (
                <View
                  key={m.id}
                  style={[
                    styles.face,
                    { backgroundColor: m.photoColor, marginLeft: i === 0 ? 0 : -6, opacity: m.status === 'done' ? 1 : 0.35 },
                  ]}>
                  <AppText size={9} weight="bold">{m.initial}</AppText>
                </View>
              ))}
            </View>
            <AppText size={12} color={colors.textMuted}>
              {friendsDone}/{friends.length + 1} คนแล้ว
            </AppText>
          </View>
        </View>
      </View>

      {answer === null ? (
        <View style={styles.buttons}>
          <Pressable
            onPress={() => choose('done')}
            style={({ pressed }) => [styles.doneButton, { backgroundColor: color }, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={`${meta.verb} รับ ${xp} XP`}>
            <AppText size={15} weight="bold" color={colors.bg}>{meta.verb}</AppText>
          </Pressable>
          <Pressable
            onPress={() => choose('tui')}
            style={({ pressed }) => [styles.tuiButton, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={`ตุย วันนี้ไม่ได้${meta.verb.replace('แล้ว', '')}`}>
            <TuiIcon color={colors.text} />
            <AppText size={15} weight="semibold">ตุย</AppText>
          </Pressable>
        </View>
      ) : (
        <Pop key={answer} duration={450}>
          <Pressable
            onPress={() => choose(null)}
            style={[
              styles.result,
              answer === 'done'
                ? { borderColor: color }
                : { borderColor: '#5A3A2E', backgroundColor: colors.coralDeep },
            ]}
            accessibilityRole="button"
            accessibilityLabel={`${answer === 'done' ? `${meta.verb} ได้ ${xp} XP` : 'ตุยวันนี้'} แตะเพื่อเปลี่ยนใจ`}>
            {answer === 'done' ? (
              <>
                <AppText size={14} weight="semibold" color={color}>{meta.verb}</AppText>
                <CheckMark size={16} color={color} strokeWidth={2.6} />
                <AppText size={14} weight="semibold" color={color}>+{xp} XP</AppText>
              </>
            ) : (
              <>
                <TuiIcon size={15} color="#FF9B80" />
                <AppText size={14} weight="semibold" color="#FF9B80">ตุยวันนี้ · ไม่โดนแซว</AppText>
              </>
            )}
          </Pressable>
        </Pop>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: 18, padding: 14, gap: 12 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  facesRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  face: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttons: { flexDirection: 'row', gap: 8 },
  doneButton: { flex: 2, minHeight: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  tuiButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: '#44444C',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  pressed: { transform: [{ scale: 0.94 }] },
  result: {
    minHeight: 44,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 12,
  },
});
