import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Glow } from '@/components/motion';
import type { Gang, Member } from '@/data/mock';
import { colors, radius } from '@/theme';

// การ์ด "เพื่อนหาย" ในหน้าแรก ตาม design/HomeV2.dc.html: "ต้นหายจากแก๊งวิ่ง 2 วันแล้ว" + "แซวเลย" → แท็บแก๊ง
// หมวด "ยังรอด" ใช้คำว่า "ทัก" แทน "แซว" ให้สุภาพ · ไม่มีใครหาย = ไม่โชว์ · ข้อมูลแก๊งยังเป็นตัวอย่างจนถึง M4

type Missing = { member: Member; gang: Gang; days: number };

/** เพื่อนที่หายไป (ไม่นับตัวเอง ไม่ซ้ำคน) — หายนานสุดขึ้นก่อน */
export function missingFriends(gangs: Gang[], myName: string): Missing[] {
  const seen = new Set<string>();
  const out: Missing[] = [];
  for (const gang of gangs) {
    for (const member of gang.members) {
      if (member.status !== 'missing' || member.name === myName || seen.has(member.id)) continue;
      seen.add(member.id);
      const days = Number(/(\d+)/.exec(member.statusText)?.[1] ?? 0);
      out.push({ member, gang, days });
    }
  }
  return out.sort((a, b) => b.days - a.days);
}

export function MissingCard({ missing }: { missing: Missing[] }) {
  const [first, ...rest] = missing;
  if (!first) return null;
  const verb = first.gang.category === 'alive' ? 'ทักเลย' : 'แซวเลย';
  const title = `${first.member.name}หายจาก${first.gang.name}${first.days > 0 ? ` ${first.days} วันแล้ว` : ''}`;
  const others = rest.length > 0 ? `และอีก ${rest.length} คนใน${[...new Set(rest.map((m) => m.gang.name))].join(' · ')}` : null;

  return (
    <Pressable
      onPress={() => router.navigate('/gang')}
      style={styles.card}
      accessibilityRole="button"
      accessibilityLabel={`${title}${others ? ` ${others}` : ''} ${verb} ไปแท็บแก๊ง`}>
      <Glow color={colors.coral} size={40}>
        <View style={[styles.avatar, { backgroundColor: first.member.photoColor }]}>
          <AppText size={15} weight="bold">{first.member.initial}</AppText>
        </View>
      </Glow>
      <View style={{ flex: 1 }}>
        <AppText size={14} weight="semibold" color="#FF9B80">{title}</AppText>
        {others && <AppText size={12} color="#D9A595">{others}</AppText>}
      </View>
      <View style={styles.button}>
        <AppText size={13} weight="bold" color={colors.bg}>{verb}</AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.coralDeep,
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: colors.coral,
    alignItems: 'center',
    justifyContent: 'center',
  },
  button: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    backgroundColor: colors.coral,
    justifyContent: 'center',
  },
});
