import { Link, router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { FlameIcon, PlusIcon, PulseIcon, ShieldIcon } from '@/components/icons';
import { me, todayGang, type MemberStatus } from '@/data/mock';
import { colors, radius } from '@/theme';
import { formatThaiDay } from '@/utils/thai-date';

// หน้า "วันนี้" ตาม design/Main.dc.html (ยังไม่มี animation — ทำใน M2)

const MEMBER_STYLE: Record<MemberStatus, { bg: string; fg: string }> = {
  done: { bg: colors.lime, fg: colors.bg },
  waiting: { bg: colors.border, fg: colors.textMuted },
  missing: { bg: '#3A201A', fg: colors.coral },
};

export default function TodayScreen() {
  const doneCount = todayGang.members.filter((m) => m.status === 'done').length;

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* หัว: ชื่อแอป + เลเวล + streak */}
        <View style={styles.header}>
          <AppText size={24} weight="extrabold" style={{ letterSpacing: -0.5 }}>
            ยังรอด
          </AppText>
          <View style={styles.pills}>
            <Link href="/rank" asChild>
              <Pressable style={styles.pill} accessibilityLabel={`เลเวล ${me.level}`}>
                <ShieldIcon size={18} color={colors.lime} />
                <AppText weight="semibold">Lv.{me.level}</AppText>
              </Pressable>
            </Link>
            <Link href="/streak" asChild>
              <Pressable style={styles.pill} accessibilityLabel={`Streak ${me.streak} วัน`}>
                <FlameIcon size={18} color={colors.coral} />
                <AppText weight="semibold">{me.streak}</AppText>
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

        {/* ปุ่มใหญ่ "ยังไม่ตาย" */}
        <View style={styles.buttonArea}>
          <View style={styles.halo}>
            <Pressable
              onPress={() => router.push('/card')}
              style={({ pressed }) => [styles.bigButton, pressed && { transform: [{ scale: 0.93 }] }]}
              accessibilityRole="button"
              accessibilityLabel="ยังไม่ตาย แตะเพื่อยืนยัน รับ 10 XP">
              <PulseIcon size={40} color={colors.bg} strokeWidth={2.2} />
              <AppText size={34} weight="extrabold" color={colors.bg} style={{ lineHeight: 44 }}>
                ยังไม่ตาย
              </AppText>
              <AppText size={14} weight="medium" color={colors.bg}>
                แตะเพื่อยืนยัน · +10 XP
              </AppText>
            </Pressable>
          </View>
          <AppText size={14} color={colors.textMuted} style={styles.hint}>
            ถ้าไม่กดภายใน {me.hoursLeftToCheckIn} ชม. แก๊งจะเริ่มตามหาคุณ
          </AppText>
        </View>

        {/* การ์ดแก๊ง */}
        <Link href="/gang" asChild>
          <Pressable style={styles.gangCard}>
            <View style={styles.rowBetween}>
              <AppText weight="semibold">{todayGang.name}</AppText>
              <AppText size={14} color={colors.textMuted}>
                {doneCount}/{todayGang.members.length} คนรอดแล้ว
              </AppText>
            </View>
            <View style={styles.members}>
              {todayGang.members.map((m) => {
                const s = MEMBER_STYLE[m.status];
                return (
                  <View key={m.id} style={[styles.member, { backgroundColor: s.bg }]}>
                    <AppText size={14} weight="semibold" color={s.fg}>{m.initial}</AppText>
                  </View>
                );
              })}
            </View>
            <AppText size={14} color={colors.coral}>{todayGang.homeAlert}</AppText>
          </Pressable>
        </Link>

        {/* สร้างแก๊งใหม่ */}
        <Link href="/gang/create" asChild>
          <Pressable style={styles.createGang}>
            <View style={styles.createIcon}>
              <PlusIcon size={18} color={colors.lime} strokeWidth={2.4} />
            </View>
            <View style={{ flexShrink: 1 }}>
              <AppText size={15} weight="semibold">สร้างแก๊งใหม่</AppText>
              <AppText size={13} color={colors.textMuted}>
                เช่น “แก๊งแม่ไม่ด่า” หรือสุ่มชื่อปั่น ๆ
              </AppText>
            </View>
          </Pressable>
        </Link>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { paddingTop: 28, paddingHorizontal: 24, paddingBottom: 12, gap: 24 },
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
  // วงจาง ๆ รอบปุ่ม (box-shadow 14px ใน design)
  halo: {
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(198,244,50,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigButton: {
    width: 232,
    height: 232,
    borderRadius: 116,
    backgroundColor: colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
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
