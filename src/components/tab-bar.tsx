import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import type { MaterialTopTabBarProps } from 'expo-router/js-top-tabs';
import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { GangIcon, PlusIcon, PulseIcon, ShieldIcon } from '@/components/icons';
import { Beat } from '@/components/motion';
import { initialOf, useAppStore } from '@/store/app-store';
import { colors } from '@/theme';

// แถบเมนูล่างแบบลอย (แคปซูลกระจกฝ้า แบบ iOS 26) — 5 ปุ่มไอคอนล้วน
// ลำดับ: วันนี้ · แก๊ง · [+ ไปหน้าการ์ด] · แรงก์ · โปรไฟล์
// ใช้กับ TopTabs (ปัดซ้าย/ขวาเปลี่ยนแท็บได้) — พื้นแคปซูลและขนาดไอคอนคำนวณจาก `position`
// (RN Animated จาก react-native-tab-view) จึงเลื่อนตามนิ้วขณะปัด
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
const ACTIVE_SCALE = 1.12;

// ช่องบนแถบ 5 ช่อง (ช่องที่ 2 คือปุ่ม + ซึ่งไม่ใช่แท็บ) → แต่ละแท็บอยู่ช่องไหน
const SLOT_COUNT = 5;
const SLOT_OF: Record<string, number> = { index: 0, gang: 1, rank: 3, profile: 4 };
const TAB_LABELS: Record<string, string> = { index: 'วันนี้', gang: 'แก๊ง', rank: 'แรงก์', profile: 'โปรไฟล์' };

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

export function TabBar({ state, position, emitter, navigateToTab }: MaterialTopTabBarProps) {
  const profile = useAppStore((s) => s.profile);
  const insets = useSafeAreaInsets();
  const activeName = state.routes[state.index]?.name;
  const [barWidth, setBarWidth] = useState(0);
  const slotWidth = barWidth / SLOT_COUNT;

  // สั่นสั้น ๆ แบบ Instagram — สั่น "ตอนที่ตัดสินใจ" ไม่รอ animation จบ
  // - ปัด: สั่นทันทีที่นิ้วลากผ่านกึ่งกลางระหว่างสองแท็บ (position ปัดเศษแล้วเปลี่ยน) เหมือนมีจังหวะคลิกใต้นิ้ว
  // - แตะ: สั่นทันทีตอนแตะ (ใน goTo) และไม่สั่นซ้ำตอนหน้าเลื่อนผ่านแท็บกลางทาง
  const lastTick = useRef(state.index); // แท็บที่ position อยู่ใกล้สุดล่าสุด
  const tapTarget = useRef<number | null>(null); // แท็บที่แตะไป ระหว่างที่หน้ายังเลื่อนไม่ถึง
  useEffect(() => {
    const id = position.addListener(({ value }) => {
      const nearest = Math.round(value);
      if (tapTarget.current !== null) {
        // กำลังเลื่อนเพราะแตะ → ไม่สั่น และเลิกเงียบเมื่อถึงแท็บปลายทาง
        if (Math.abs(value - tapTarget.current) < 0.01) tapTarget.current = null;
        lastTick.current = nearest;
        return;
      }
      if (nearest === lastTick.current) return;
      lastTick.current = nearest;
      Haptics.selectionAsync().catch(() => {});
    });
    return () => position.removeListener(id);
  }, [position]);

  // พื้นแคปซูลเลื่อนตามนิ้ว: index ของแท็บ (0..3) → ตำแหน่ง x ของช่องนั้น
  const tabIndexes = state.routes.map((_, i) => i);
  const pillX =
    barWidth > 0 && state.routes.length > 1
      ? position.interpolate({
          inputRange: tabIndexes,
          outputRange: state.routes.map((r) => (SLOT_OF[r.name] ?? 0) * slotWidth + (slotWidth - PILL_WIDTH) / 2),
          extrapolate: 'clamp',
        })
      : 0;

  /** ไอคอนของแท็บที่ i ขยาย 1 → 1.12 เมื่อเข้าใกล้แท็บนั้น (ตามนิ้วขณะปัด) */
  const scaleFor = (i: number) =>
    position.interpolate({
      inputRange: [i - 1, i, i + 1],
      outputRange: [1, ACTIVE_SCALE, 1],
      extrapolate: 'clamp',
    });

  // เหมือน tab bar มาตรฐาน: ส่ง tabPress ก่อน (Stack ในแท็บจะเด้งกลับหน้าแรกเองถ้ากดแท็บที่เปิดอยู่)
  const goTo = (name: string) => {
    const route = state.routes.find((r) => r.name === name);
    if (!route) return;
    const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (activeName !== name && !event.defaultPrevented) {
      tapTarget.current = state.routes.indexOf(route);
      Haptics.selectionAsync().catch(() => {});
      navigateToTab(route.key);
    }
  };

  const indexOf = (name: string) => state.routes.findIndex((r) => r.name === name);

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
        <Animated.View style={{ transform: [{ scale: scaleFor(indexOf(name)) }] }}>
          <Icon size={26} color={active ? ON : OFF} strokeWidth={active ? 2.4 : 1.8} />
        </Animated.View>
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

        {/* ตัวบอกแท็บปัจจุบัน: แคปซูล lime โปร่ง ๆ เลื่อนตามนิ้ว */}
        {barWidth > 0 && <Animated.View style={[styles.pill, { transform: [{ translateX: pillX }] }]} />}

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
            <Animated.View style={{ transform: [{ scale: scaleFor(indexOf('profile')) }] }}>
              <View style={[styles.avatar, { backgroundColor: profile.avatarColor }]}>
                <AppText size={12} weight="semibold">{initialOf(profile.displayName)}</AppText>
              </View>
              {profile.hasLevelUp && !meActive && (
                <View style={styles.upBadge}>
                  <AppText size={9} weight="extrabold" color={colors.bg} style={styles.upText}>
                    UP
                  </AppText>
                </View>
              )}
            </Animated.View>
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
    backgroundColor: 'rgba(198,244,50,0.16)', // #C6F432 โปร่ง
  },
  row: { flex: 1, flexDirection: 'row' },
  // ปุ่มแตะสูงเต็มแถบ (64) ≥ 44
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
