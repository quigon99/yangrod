import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { GangIcon, PlusIcon, PulseIcon, ShieldIcon } from '@/components/icons';
import { me } from '@/data/mock';
import { colors } from '@/theme';

// แถบเมนูล่าง 5 ปุ่มแบบไอคอนล้วน ตาม design/TabBar.dc.html
// ลำดับ: วันนี้ · แก๊ง · [+ ไปหน้าการ์ด] · แรงก์ · โปรไฟล์

const ON = colors.lime;
const OFF = colors.textDim;

const TAB_LABELS: Record<string, string> = {
  index: 'วันนี้',
  gang: 'แก๊ง',
  rank: 'แรงก์',
  profile: 'โปรไฟล์',
};

// ขนาดของแถบ: เส้นขอบ 1 + padding บน 8 + ปุ่ม 52 + padding ล่าง (อย่างน้อย 22 หรือเท่า home indicator)
const BAR_BORDER = 1;
const BAR_PAD_TOP = 8;
const ITEM_HEIGHT = 52;
const MIN_PAD_BOTTOM = 22;

function bottomPadding(insetBottom: number) {
  return Math.max(insetBottom, MIN_PAD_BOTTOM);
}

/** ความสูงจริงของ tab bar บนเครื่องนี้ — ใช้เว้นที่ด้านล่างของหน้าที่เลื่อนได้ */
export function useTabBarHeight() {
  const insets = useSafeAreaInsets();
  return BAR_BORDER + BAR_PAD_TOP + ITEM_HEIGHT + bottomPadding(insets.bottom);
}

export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const activeName = state.routes[state.index]?.name;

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
        style={styles.item}
        accessibilityRole="tab"
        accessibilityLabel={TAB_LABELS[name]}
        accessibilityState={{ selected: active }}>
        <Icon size={26} color={active ? ON : OFF} strokeWidth={active ? 2.4 : 1.8} />
        <View style={[styles.dot, active && styles.dotOn]} />
      </Pressable>
    );
  };

  // Streak และตั้งค่าอยู่ใน Stack ของแท็บโปรไฟล์ → activeName เป็น 'profile' อยู่แล้ว
  const meActive = activeName === 'profile';

  return (
    <View style={[styles.bar, { paddingBottom: bottomPadding(insets.bottom) }]}>
      {iconTab('index', PulseIcon)}
      {iconTab('gang', GangIcon)}

      <Pressable
        onPress={() => router.push('/card')}
        style={styles.item}
        accessibilityRole="button"
        accessibilityLabel="กดรอดและทำการ์ด">
        <View style={styles.plus}>
          <PlusIcon size={22} color={colors.bg} strokeWidth={2.6} />
        </View>
      </Pressable>

      {iconTab('rank', ShieldIcon)}

      <Pressable
        onPress={() => goTo('profile')}
        style={styles.item}
        accessibilityRole="tab"
        accessibilityLabel={TAB_LABELS.profile}
        accessibilityState={{ selected: meActive }}>
        <View>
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
        </View>
        <View style={[styles.dot, meActive && styles.dotOn]} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  // ลอยทับด้านล่างเสมอ (ทุกแพลตฟอร์มเหมือนกัน) หน้าจอต้องเว้นที่ด้วย useTabBarHeight()
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    backgroundColor: colors.bg,
    borderTopWidth: BAR_BORDER,
    borderTopColor: '#222228',
    paddingTop: BAR_PAD_TOP,
    paddingHorizontal: 8,
  },
  item: {
    flex: 1,
    height: ITEM_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: 'transparent' },
  dotOn: { backgroundColor: ON },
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
