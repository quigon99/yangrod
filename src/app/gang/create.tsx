import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { CATEGORY_ICON, roastLevelName } from '@/components/category-icon';
import { ChevronLeftIcon, DiceIcon, LockIcon, PulseIcon } from '@/components/icons';
import { Rise } from '@/components/motion';
import {
  effectiveRoastLevel,
  fillRoast,
  freeCategories,
  politeOnlyCategories,
  GANG_NAME_MAX,
  gangNameIdeas,
  proCategoryNames,
  roastLevels,
  roastSamples,
  type GangCategory,
  type RoastLevel,
} from '@/data/content';
import { colors, fonts, radius } from '@/theme';

// หน้าสร้างแก๊ง (modal) ตาม design/CreateGang.dc.html — ยังไม่บันทึกจริง (ทำใน M4-1)
// ชื่อแก๊ง/มุกทั้งหมดอยู่ใน src/data/content.ts

const PREVIEW_FRIEND = 'ต้น'; // ชื่อเพื่อนในบับเบิลตัวอย่าง
const MISSING_DAYS = 2; // ค่าเริ่มต้น: แซวเมื่อหายไป 2 วัน

export default function CreateGangScreen() {
  const [category, setCategory] = useState<GangCategory>('run');
  const [level, setLevel] = useState<RoastLevel>('funny');
  const [name, setName] = useState(gangNameIdeas.run[0]);
  const [nameIndex, setNameIndex] = useState(0);

  // หมวด "ยังไม่ตาย" ล็อกมุกเป็นสุภาพ — `level` ยังจำค่าที่ผู้ใช้เลือกไว้ เปลี่ยนหมวดกลับไปจะได้ค่าเดิม
  const shownLevel = effectiveRoastLevel(category, level);
  const levelLocked = politeOnlyCategories.includes(category);

  const categoryName = freeCategories.find((c) => c.id === category)?.name ?? '';
  const roast = fillRoast(roastSamples[category][shownLevel], PREVIEW_FRIEND);
  const canCreate = name.trim().length > 0;

  const pickCategory = (id: GangCategory) => {
    // เปลี่ยนชื่อให้ตามหมวด เฉพาะตอนที่ชื่อยังว่างหรือยังเป็นชื่อสุ่ม (ไม่ทับชื่อที่ผู้ใช้พิมพ์เอง)
    const isGenerated = name.trim() === '' || gangNameIdeas[category].includes(name);
    setCategory(id);
    setNameIndex(0);
    if (isGenerated) setName(gangNameIdeas[id][0]);
  };

  const randomName = () => {
    const list = gangNameIdeas[category];
    const next = (nameIndex + 1) % list.length;
    setNameIndex(next);
    setName(list[next]);
  };

  const create = () => {
    Alert.alert('สร้างแก๊งแล้ว (จำลอง)', `"${name.trim()}" จะบันทึกจริงและชวนเพื่อนผ่าน LINE ได้ใน Milestone 4`, [
      { text: 'ตกลง', onPress: () => router.back() },
    ]);
  };

  const showPro = () => {
    Alert.alert('ยังรอด Pro ฿99', 'ปลดล็อกทุกหมวด ตั้งหมวดเอง และแก๊งไม่จำกัด — เปิดขายใน Milestone 6');
  };

  return (
    // iOS เปิดเป็น sheet ที่เริ่มใต้แถบสถานะอยู่แล้ว จึงไม่เว้นขอบบนซ้ำ (เหมือนหน้าการ์ด)
    <SafeAreaView style={styles.safe} edges={Platform.OS === 'ios' ? ['bottom'] : ['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        {/* หัว */}
        <Rise index={0} style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton} accessibilityRole="button" accessibilityLabel="กลับ">
            <ChevronLeftIcon size={22} color={colors.text} />
          </Pressable>
          <AppText size={20} weight="bold">สร้างแก๊งใหม่</AppText>
        </Rise>

        {/* การ์ดตัวอย่าง: ชื่อแก๊งแก้ได้ */}
        <Rise index={1} style={styles.previewCard}>
          <View style={styles.rowBetween}>
            <AppText size={12} weight="semibold" color={colors.lime} style={{ letterSpacing: 0.5 }}>
              ชื่อแก๊ง
            </AppText>
            <Pressable onPress={randomName} style={styles.randomButton} accessibilityRole="button">
              <DiceIcon size={16} color={colors.bg} />
              <AppText size={13} weight="semibold" color={colors.bg}>สุ่มชื่อปั่น ๆ</AppText>
            </Pressable>
          </View>
          <TextInput
            value={name}
            onChangeText={setName}
            maxLength={GANG_NAME_MAX}
            placeholder="ตั้งชื่อแก๊ง..."
            placeholderTextColor="#5E6B3A"
            style={styles.nameInput}
            multiline
            scrollEnabled={false}
            submitBehavior="blurAndSubmit"
            returnKeyType="done"
            accessibilityLabel="ชื่อแก๊ง"
          />
          <View style={styles.tags}>
            <Tag text={`หมวด${categoryName}`} />
            <Tag text={`มุกระดับ${roastLevelName(shownLevel)}`} />
            <Tag text={`แซวเมื่อหายไป ${MISSING_DAYS} วัน`} />
          </View>
        </Rise>

        {/* หมวด */}
        <Rise index={2} style={[styles.section, { marginTop: 26 }]}>
          <AppText weight="semibold">ยังรอดจากอะไร?</AppText>
          <View style={styles.categoryRow}>
            {freeCategories.map((c) => {
              const selected = c.id === category;
              const Icon = CATEGORY_ICON[c.id];
              const fg = selected ? colors.bg : colors.text;
              return (
                <Pressable
                  key={c.id}
                  onPress={() => pickCategory(c.id)}
                  style={[styles.categoryButton, selected ? styles.categoryOn : styles.categoryOff]}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}>
                  <Icon size={26} color={fg} />
                  <AppText size={14} weight="semibold" color={fg}>{c.name}</AppText>
                </Pressable>
              );
            })}
          </View>
          <Pressable onPress={showPro} style={styles.proRow} accessibilityRole="button">
            <LockIcon size={20} color={colors.lime} />
            <AppText size={13} color={colors.textMuted} style={styles.proText}>
              อีก {proCategoryNames.length + 1} หมวด: {proCategoryNames.join(' ')} และ
              <AppText size={13} color={colors.text}> ตั้งหมวดเอง</AppText>
            </AppText>
            <View style={styles.proBadge}>
              <AppText size={13} weight="bold" color={colors.bg}>Pro ฿99</AppText>
            </View>
          </Pressable>
        </Rise>

        {/* ระดับมุก */}
        <Rise index={3} style={[styles.section, { marginTop: 26 }]}>
          <AppText weight="semibold">ความแรงของมุกแซว</AppText>
          <View style={styles.segment}>
            {roastLevels.map((l) => {
              const selected = l.id === shownLevel;
              const disabled = levelLocked && l.id !== shownLevel;
              return (
                <Pressable
                  key={l.id}
                  onPress={() => setLevel(l.id)}
                  disabled={disabled}
                  style={[
                    styles.segmentItem,
                    selected && { backgroundColor: colors.coral },
                    disabled && { opacity: 0.35 },
                  ]}
                  accessibilityRole="radio"
                  accessibilityState={{ selected, disabled }}>
                  <AppText size={14} weight="semibold" color={selected ? colors.bg : colors.text}>
                    {l.name}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
          {levelLocked && (
            <AppText size={12} color={colors.textMuted}>
              หมวดนี้ใช้มุกสุภาพเสมอ เพราะเป็นเรื่องความปลอดภัย
            </AppText>
          )}

          {/* บับเบิลตัวอย่างมุก */}
          <View style={styles.bubbleRow}>
            <View style={styles.botAvatar}>
              <PulseIcon size={18} color={colors.bg} strokeWidth={2.4} />
            </View>
            <View style={styles.bubble}>
              <AppText size={11} color={colors.textMuted}>บอทยังรอด · ตัวอย่างในแชตแก๊ง</AppText>
              <AppText size={15} style={{ lineHeight: 22 }}>{roast}</AppText>
            </View>
          </View>
        </Rise>

        {/* ปุ่มหลัก: ชิดล่างเมื่อจอสูง (margin-top: auto ใน design) */}
        <View style={styles.spacer} />
        <Rise index={4}>
        <Pressable
          onPress={create}
          disabled={!canCreate}
          style={[styles.createButton, !canCreate && { opacity: 0.4 }]}
          accessibilityRole="button"
          accessibilityState={{ disabled: !canCreate }}>
          <AppText size={17} weight="bold" color={colors.bg}>สร้างแก๊งแล้วชวนเพื่อน</AppText>
        </Pressable>
        </Rise>
      </ScrollView>
    </SafeAreaView>
  );
}

function Tag({ text }: { text: string }) {
  return (
    <View style={styles.tag}>
      <AppText size={12}>{text}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { flexGrow: 1, paddingTop: 18, paddingHorizontal: 24, paddingBottom: 24 },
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

  previewCard: {
    marginTop: 20,
    backgroundColor: colors.limeDeep,
    borderWidth: 1.5,
    borderColor: colors.lime,
    borderRadius: radius.xl,
    padding: 18,
    gap: 12,
  },
  randomButton: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    backgroundColor: colors.lime,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  nameInput: {
    color: colors.text,
    fontFamily: fonts.extrabold,
    fontSize: 26,
    lineHeight: 34,
    padding: 0,
    margin: 0,
  },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { backgroundColor: colors.bg, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },

  section: { gap: 10 },
  categoryRow: { flexDirection: 'row', gap: 10 },
  categoryButton: {
    flex: 1,
    height: 84,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  categoryOn: { backgroundColor: colors.lime },
  categoryOff: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  proRow: {
    minHeight: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#141417',
    paddingHorizontal: 14,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  proText: { flex: 1, lineHeight: 18 },
  proBadge: { backgroundColor: colors.lime, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 6 },

  segment: {
    flexDirection: 'row',
    gap: 4,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    padding: 4,
  },
  segmentItem: { flex: 1, minHeight: 40, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },

  bubbleRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingTop: 4 },
  botAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubble: {
    flexShrink: 1,
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderBottomLeftRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 2,
  },

  spacer: { flexGrow: 1, minHeight: 26 },
  createButton: {
    minHeight: 54,
    borderRadius: radius.pill,
    backgroundColor: colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
