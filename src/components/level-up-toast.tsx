import * as Haptics from 'expo-haptics';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { EASE_OUT, useMotionOk } from '@/components/motion';
import { pendingFriendLevelUps, type FriendLevelUp } from '@/lib/level-up';
import { useAppStore } from '@/store/app-store';
import { colors, radius } from '@/theme';

// กล่องแจ้งเตือนในแอป (หน้าวันนี้): "มิ้นท์ เลเวลอัปเป็น Lv.32!" เลื่อนลงจากด้านบน หายเองใน 4 วินาที
// แจ้งครั้งเดียวต่อเพื่อนต่อเลเวล (จำไว้ใน store: seenLevelUps) · ทีละอัน มีหลายอันก็ต่อคิว
// แตะ → แท็บแก๊ง · ข้อมูลเพื่อนยังเป็นตัวอย่างจนถึง M4 · Reduce Motion = โผล่/หายทันที

const SHOW_MS = 4000;
const SLIDE_MS = 320;

function ToastCard({ item, onDone }: { item: FriendLevelUp; onDone: () => void }) {
  const motionOk = useMotionOk();
  const insets = useSafeAreaInsets();
  const p = useSharedValue(motionOk ? 0 : 1);

  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    p.set(withTiming(1, { duration: motionOk ? SLIDE_MS : 0, easing: EASE_OUT }));
    const hide = setTimeout(() => p.set(withTiming(0, { duration: motionOk ? SLIDE_MS : 0 })), SHOW_MS);
    const done = setTimeout(onDone, SHOW_MS + (motionOk ? SLIDE_MS : 0));
    return () => {
      clearTimeout(hide);
      clearTimeout(done);
      cancelAnimation(p);
    };
  }, [p, motionOk, onDone]);

  const style = useAnimatedStyle(() => ({
    opacity: p.get(),
    transform: [{ translateY: -90 * (1 - p.get()) }],
  }));

  return (
    <Animated.View style={[styles.wrap, { top: insets.top + 8 }, style]}>
      <Pressable
        onPress={() => {
          onDone();
          router.navigate('/gang');
        }}
        style={styles.toast}
        accessibilityRole="button"
        accessibilityLiveRegion="polite"
        accessibilityLabel={`${item.name} เลเวลอัปเป็น Lv.${item.level} แตะเพื่อไปแท็บแก๊ง`}>
        <View style={[styles.avatar, { backgroundColor: item.photoColor }]}>
          <AppText size={14} weight="semibold">{item.initial}</AppText>
        </View>
        <AppText size={15} style={{ flex: 1 }} numberOfLines={1}>
          <AppText size={15} weight="bold">{item.name}</AppText> เลเวลอัปเป็น{' '}
          <AppText size={15} weight="bold" color={colors.lime}>Lv.{item.level}!</AppText>
        </AppText>
      </Pressable>
    </Animated.View>
  );
}

export function LevelUpToast() {
  const [showing, setShowing] = useState<FriendLevelUp | null>(null);
  const focused = useRef(false);

  // หยิบเพื่อนที่ยังไม่เคยแจ้งคนถัดไป แล้วจำว่าแจ้งแล้วทันที (ออกจากหน้ากลางทางก็ไม่แจ้งซ้ำ)
  const showNext = useCallback(() => {
    const { gangs, seenLevelUps, profile, markLevelUpSeen } = useAppStore.getState();
    const next = pendingFriendLevelUps(gangs, seenLevelUps, profile.displayName)[0] ?? null;
    if (next) markLevelUpSeen(next.key);
    setShowing(next);
  }, []);

  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      showNext();
      return () => {
        focused.current = false;
        setShowing(null);
      };
    }, [showNext]),
  );

  const onDone = useCallback(() => {
    setShowing(null);
    if (focused.current) setTimeout(showNext, 400);
  }, [showNext]);

  if (!showing) return null;
  return <ToastCard key={showing.key} item={showing} onDone={onDone} />;
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16 },
  toast: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(198,244,50,0.35)',
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
