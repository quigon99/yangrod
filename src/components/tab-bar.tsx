import { BlurView } from 'expo-blur';
import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { GangIcon, PlusIcon, PulseIcon, ShieldIcon } from '@/components/icons';
import { Beat, EASE_OUT } from '@/components/motion';
import { me } from '@/data/mock';
import { colors } from '@/theme';

// แถบเมนูล่างแบบลอย (แคปซูลกระจกฝ้า แบบ iOS 26) — 5 ปุ่มไอคอนล้วน
// ลำดับ: วันนี้ · แก๊ง · [+ ไปหน้าการ์ด] · แรงก์ · โปรไฟล์
// ทำเองแทน Native Tabs เพราะ Native Tabs ทำปุ่ม + สีเขียว, รูปโปรไฟล์มีวงขอบ และป้าย UP สีตาม design ไม่ได้

const ON = colors.lime;
const OFF = colors.textDim;

// ขนาด/ตำแหน่งของแคปซูล
const BAR_HEIGHT = 64;
const SIDE_MARGIN = 16; // ห่างขอบจอซ้าย-ขวา
const ABOVE_HOME_INDICATOR = 8; // ห่างเหนือ home indicator
const MIN_BOTTOM = 16; // เครื่องที่ไม่มี home indicator
const PILL_WIDTH = 56; // พื้นแคปซูลหลังแท็บที่เลือก
const PILL_HEIGHT = 44;

// ลำดับช่อง (ช่องที่ 2 คือปุ่ม +)
const SLOTS = ['index', 'gang', 'plus', 'rank', 'profile'] as const;
const TAB_LABELS: Record<string, string> = { index: 'วันนี้', gang: 'แก๊ง', rank: 'แรงก์', profile: 'โปรไฟล์' };

/** ไอคอนเด้งตอนแท็บนี้ถูกเลือก: 0.6 → 1.18 → 1 (keyframe "pop" ของ TabBar.dc.html) */
function ActivePop({ active, children }: { active: boolean; children: React.ReactNode }) {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);

  useEffect(() => {
    if (!active || reduceMotion) return;
    scale.set(
      withSequence(
        withTiming(0.6, { duration: 0 }),
        withTiming(1.18, { duration: 315, easing: EASE_OUT }),
        withTiming(1, { duration: 135, easing: EASE_OUT }),
      ),
    );
  }, [active, reduceMotion, scale]);

  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

/** ระยะจากขอบล่างจอถึงใต้แคปซูล */
function barBottom(insetBottom: number) {
  return insetBottom > 0 ? insetBottom + ABOVE_HOME_INDICATOR : MIN_BOTTOM;
}

/**
 * ความสูงที่หน้าจอต้องเว้นด้านล่าง เพื่อให้เลื่อนสุดแล้วของชิ้นสุดท้ายไม่โดนแถบบัง
 * (= ระยะจากขอบล่างจอถึงขอบบนของแคปซูล) — หน้าที่มีแถบต้องใช้ค่านี้ (หรือใช้ TabScreenScroll)
 */
export function useTabBarSpace() {
  const insets = useSafeAreaInsets();
  return barBottom(insets.bottom) + BAR_HEIGHT;
}

export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const activeName = state.routes[state.index]?.name;
  const activeSlot = SLOTS.indexOf(activeName as (typeof SLOTS)[number]);

  // ตำแหน่งพื้นแคปซูลของแท็บที่เลือก (คำนวณจากความกว้างจริงของแถบ)
  const [barWidth, setBarWidth] = useState(0);
  const slotWidth = barWidth / SLOTS.length;
  const pillX = useSharedValue(0);
  const pillPlaced = useRef(false); // ครั้งแรกวางตรงตำแหน่งเลย ไม่ต้องเลื่อนมาจากซ้าย
  const targetX = activeSlot * slotWidth + (slotWidth - PILL_WIDTH) / 2;

  // หมายเหตุ: โปรเจกต์เปิด React Compiler → ต้องใช้ .set()/.get() ของ shared value แทน .value
  useEffect(() => {
    if (barWidth === 0 || activeSlot < 0) return;
    if (!pillPlaced.current || reduceMotion) {
      // ครั้งแรก หรือเปิด Reduce Motion → สลับทันที
      pillX.set(targetX);
      pillPlaced.current = true;
    } else {
      pillX.set(withSpring(targetX, { damping: 22, stiffness: 220, mass: 0.8 }));
    }
  }, [targetX, reduceMotion, barWidth, activeSlot, pillX]);

  const pillStyle = useAnimatedStyle(() => ({ transform: [{ translateX: pillX.get() }] }));

  // เหมือน tab bar มาตรฐาน: ส่ง tabPress ก่อน (Stack ในแท็บจะเด้งกลับหน้าแรกเองถ้ากดแท็บที่เปิดอยู่)
  const goTo = (name: string) => {
    const route = state.routes.find((r) => r.name === name);
    if (!route) return;
    const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (activeName !== name && !event.defaultPrevented) navigateToTab(route.key);
  };

  const iconTab = (name: string, Icon: typeof PulseIcon) => {
    const active = activeName === name;
    return (
      <Pressable
        key={name}
        onPress={() => goTo(name)}
        style={styles.slot}
        accessibilityRole="tab"
        accessibilityLabel={TAB_LABELS[name]}
        accessibilityState={{ selected: active }}>
        <ActivePop active={active}>
          <Icon size={26} color={active ? ON : OFF} strokeWidth={active ? 2.4 : 1.8} />
        </ActivePop>
      </Pressable>
    );
  };

  const meActive = activeName === 'profile';

  return (
    <View style={[styles.shadow, { bottom: barBottom(insets.bottom) }]} pointerEvents="box-none">
      <View style={styles.capsule} onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}>
        {/* กระจกฝ้า + สีทับ */}
        <BlurView tint="dark" intensity={40} style={StyleSheet.absoluteFill} />
        <View style={[StyleSheet.absoluteFill, styles.tint]} />

        {/* พื้นแคปซูลของแท็บที่เลือก (ไม่ขึ้นตอนอยู่หน้าที่ไม่ใช่ 4 แท็บหลัก) */}
        {barWidth > 0 && activeSlot >= 0 && <Animated.View style={[styles.pill, pillStyle]} />}

        <View style={styles.row}>
          {iconTab('index', PulseIcon)}
          {iconTab('gang', GangIcon)}

          <Pressable
            onPress={() => router.push('/card')}
            style={styles.slot}
            accessibilityRole="button"
            accessibilityLabel="กดรอดและทำการ์ด">
            {/* ปุ่ม + เต้นเบา ๆ (keyframe "beat" 1.06) */}
            <Beat scale={1.06} style={styles.plus}>
              <PlusIcon size={22} color={colors.bg} strokeWidth={2.6} />
            </Beat>
          </Pressable>

          {iconTab('rank', ShieldIcon)}

          <Pressable
            onPress={() => goTo('profile')}
            style={styles.slot}
            accessibilityRole="tab"
            accessibilityLabel={TAB_LABELS.profile}
            accessibilityState={{ selected: meActive }}>
            <ActivePop active={meActive}>
              <View style={[styles.avatar, { backgroundColor: me.avatarColor }]}>
                <AppText size={12} weight="semibold">{me.initial}</AppText>
              </View>
              {me.hasLevelUp && !meActive && (
                <View style={styles.upBadge}>
                  <AppText size={9} weight="extrabold" color={colors.bg} style={styles.upText}>
                    UP
                  </AppText>
                </View>
              )}
            </ActivePop>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // ชั้นนอก: ตำแหน่ง + เงา (ห้าม overflow hidden ไม่งั้นเงาหาย)
  shadow: {
    position: 'absolute',
    left: SIDE_MARGIN,
    right: SIDE_MARGIN,
    height: BAR_HEIGHT,
    borderRadius: BAR_HEIGHT / 2,
    shadowColor: '#000',
    shadowOpacity: 0.45,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 14,
  },
  // ชั้นใน: ตัดมุมโค้งให้กระจกฝ้า
  capsule: {
    flex: 1,
    borderRadius: BAR_HEIGHT / 2,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  tint: { backgroundColor: 'rgba(28,28,33,0.55)' }, // #1C1C21 ทึบ 55%
  pill: {
    position: 'absolute',
    left: 0,
    top: (BAR_HEIGHT - 2 - PILL_HEIGHT) / 2, // -2 = ขอบบน/ล่าง
    width: PILL_WIDTH,
    height: PILL_HEIGHT,
    borderRadius: PILL_HEIGHT / 2,
    backgroundColor: colors.limeDeep,
  },
  row: { flex: 1, flexDirection: 'row' },
  slot: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  plus: {
    width: 48,
    height: 40,
    borderRadius: 14,
    backgroundColor: colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  upBadge: {
    position: 'absolute',
    top: -8,
    right: -14,
    backgroundColor: colors.lime,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.bg,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  upText: { lineHeight: 12 },
});
