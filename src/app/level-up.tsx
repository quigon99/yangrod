import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { G, Path } from 'react-native-svg';

import { AppText } from '@/components/app-text';
import { levelUpMock } from '@/data/mock';
import { getRank, RANK_TIERS } from '@/lib/game';
import { useAppStore } from '@/store/app-store';
import { colors, radius } from '@/theme';

// หน้าเลเวลอัป (full-screen modal ไม่มี tab bar) ตาม design/LevelUp.dc.html
// เลเวลมาจาก params (from, to) ที่หน้าสะสมโหมดฉลองส่งมาจากผล checkIn จริง · ของที่ปลดล็อกยังเป็นตัวอย่าง (M2-5)
// ยังไม่มี animation — แสงหมุน, confetti, โล่กระแทกเข้า, LEVEL UP! เรืองแสง ทำใน M2-5

const SHIELD_PATH = 'M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z';
const RAY_ANGLES = Array.from({ length: 12 }, (_, i) => i * 30);
const RAYS_SIZE = 760;

/** ข้อความใต้ "Lv.23 → Lv.24" เช่น ยังเป็น "นักเอาตัวรอด" · อีก 11 เลเวลถึง "เซียนรอด" */
function rankLine(fromLevel: number, toLevel: number): string {
  const before = getRank(fromLevel);
  const after = getRank(toLevel);
  if (after.tierIndex !== before.tierIndex) return `ขึ้นแรงก์ "${after.label}" แล้ว!`;
  const next = RANK_TIERS[after.tierIndex + 1];
  if (!next) return `"${after.tierName}" แรงก์สูงสุดแล้ว`;
  return `ยังเป็น "${after.tierName}" · อีก ${next.min - toLevel} เลเวลถึง "${next.name}"`;
}

function goOn() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export default function LevelUpScreen() {
  const { width } = useWindowDimensions();
  const params = useLocalSearchParams<{ from?: string; to?: string }>();
  const level = useAppStore((s) => s.profile.level);
  const avatarColor = useAppStore((s) => s.profile.avatarColor);
  // ไม่มี params (เปิดตรง ๆ) → ใช้เลเวลปัจจุบัน
  const toLevel = Number(params.to) || level;
  const fromLevel = Number(params.from) || Math.max(1, toLevel - 1);
  const { rewards } = levelUpMock;

  // สั่นแบบ "สำเร็จ" ครั้งเดียวตอนเปิดหน้าเลเวลอัป (animation ของหน้านี้ทำใน M2-5)
  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }, []);

  return (
    <View style={styles.root}>
      {/* แสงรัศมีจาง ๆ ด้านหลัง (หมุนใน M2-5) */}
      <Svg
        width={RAYS_SIZE}
        height={RAYS_SIZE}
        viewBox="-100 -100 200 200"
        style={[styles.rays, { left: (width - RAYS_SIZE) / 2 }]}
        pointerEvents="none">
        <G fill={colors.lime} opacity={0.07}>
          {RAY_ANGLES.map((a) => (
            <Path key={a} d="M0 0 L-8 -100 L8 -100 Z" transform={`rotate(${a})`} />
          ))}
        </G>
      </Svg>

      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.center}>
          {/* โล่ + เลเวลใหม่ */}
          <View style={styles.shield}>
            <Svg width={168} height={168} viewBox="0 0 24 24" fill={colors.lime} stroke={colors.bg} strokeWidth={0.6} strokeLinejoin="round">
              <Path d={SHIELD_PATH} />
            </Svg>
            <View style={styles.shieldLabel}>
              <AppText size={14} weight="bold" color={colors.bg} style={{ lineHeight: 16 }}>Lv.</AppText>
              <AppText size={56} weight="extrabold" color={colors.bg} style={{ lineHeight: 60 }}>{toLevel}</AppText>
            </View>
          </View>

          <AppText size={44} weight="extrabold" color={colors.lime} style={styles.levelUp}>LEVEL UP!</AppText>
          <AppText size={18} weight="semibold">Lv.{fromLevel} → Lv.{toLevel}</AppText>
          <AppText size={14} color={colors.textMuted} style={{ textAlign: 'center' }}>
            {rankLine(fromLevel, toLevel)}
          </AppText>

          {/* ของที่ปลดล็อก */}
          <View style={styles.rewards}>
            <AppText size={13} color={colors.textMuted}>ปลดล็อกแล้ว</AppText>
            {rewards.map((r) => (
              <View key={r.id} style={styles.rewardRow}>
                {r.kind === 'frame' ? (
                  <View style={[styles.frameSample, { backgroundColor: avatarColor }]} />
                ) : (
                  <View style={[styles.themeSample, { backgroundColor: r.color }]} />
                )}
                <AppText size={15} style={{ flex: 1 }}>{r.label}</AppText>
              </View>
            ))}
          </View>
        </View>

        {/* ปุ่ม */}
        <View style={{ gap: 10 }}>
          <Pressable onPress={() => router.replace('/card')} style={styles.primary} accessibilityRole="button">
            <AppText size={17} weight="bold" color={colors.bg}>อวดให้แก๊งรู้</AppText>
          </Pressable>
          <Pressable onPress={goOn} style={styles.secondary} accessibilityRole="button">
            <AppText size={15} color={colors.textMuted}>ไปต่อ</AppText>
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, overflow: 'hidden' },
  rays: { position: 'absolute', top: -40 },
  safe: { flex: 1, paddingHorizontal: 24, paddingBottom: 28 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18 },

  shield: { width: 168, height: 168 },
  shieldLabel: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 10,
  },
  levelUp: { letterSpacing: 1, lineHeight: 52 },

  rewards: {
    alignSelf: 'stretch',
    marginTop: 6,
    backgroundColor: colors.surface,
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 10,
  },
  rewardRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  frameSample: { width: 36, height: 36, borderRadius: 18, borderWidth: 3, borderColor: colors.lime },
  themeSample: { width: 36, height: 36, borderRadius: 10 },

  primary: { minHeight: 54, borderRadius: radius.pill, backgroundColor: colors.lime, alignItems: 'center', justifyContent: 'center' },
  secondary: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
