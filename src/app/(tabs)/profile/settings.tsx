import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, Platform, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { BackButton } from '@/components/back-button';
import { ChevronRightIcon } from '@/components/icons';
import { Stagger } from '@/components/motion';
import { useTabBarSpace } from '@/components/tab-bar';
import { TimePickerSheet } from '@/components/time-picker-sheet';
import { signOut } from '@/lib/auth';
import { ensureNotificationPermission } from '@/lib/notifications';
import { useAppStore } from '@/store/app-store';
import { colors, radius } from '@/theme';

// หน้าตั้งค่า ตาม design/Settings.dc.html — หน้าย่อยใน Stack ของแท็บโปรไฟล์ (มี tab bar)
// ค่าตั้งค่าอยู่ใน store (บันทึกในเครื่อง ปิดแอปแล้วยังอยู่) · เมนูอื่นยังเป็น "เร็ว ๆ นี้"

const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';

type SwitchKey = 'remindEnabled' | 'notifyFriendMissing' | 'allowRoast';
const SWITCH_OFF = '#33333B';

type Row =
  | { kind: 'link'; label: string; value?: string; milestone: string }
  | { kind: 'switch'; label: string; key: SwitchKey }
  | { kind: 'time'; label: string; value: string; disabled: boolean; onPress: () => void };

function comingSoon(label: string, milestone: string) {
  Alert.alert('เร็ว ๆ นี้', `"${label}" จะใช้ได้ใน ${milestone}`);
}

export default function SettingsScreen() {
  const tabBarSpace = useTabBarSpace();
  const settings = useAppStore((s) => s.settings);
  const setSetting = useAppStore((s) => s.setSetting);
  const resetAll = useAppStore((s) => s.resetAll);
  const seedSampleData = useAppStore((s) => s.seedSampleData);
  const [pickingTime, setPickingTime] = useState(false);

  // เปิดการเตือน → ขอสิทธิ์แจ้งเตือน (ถ้าเคยปฏิเสธ ให้ไปเปิดใน การตั้งค่า ของเครื่อง)
  const toggle = async (key: SwitchKey, value: boolean) => {
    setSetting(key, value);
    if (key !== 'remindEnabled' || !value || Platform.OS === 'web') return;
    if (!(await ensureNotificationPermission(true))) {
      Alert.alert('ยังส่งแจ้งเตือนไม่ได้', 'อนุญาตการแจ้งเตือนให้ยังรอดได้ที่ การตั้งค่า ของเครื่อง', [
        { text: 'ไว้ทีหลัง', style: 'cancel' },
        { text: 'เปิดการตั้งค่า', onPress: () => void Linking.openSettings() },
      ]);
    }
  };

  const openTimePicker = () => {
    if (Platform.OS === 'web') {
      Alert.alert('ตั้งเวลาเตือน', 'ตั้งเวลาได้ในแอปบนมือถือ');
      return;
    }
    setPickingTime(true);
  };

  const groups: { title: string; rows: Row[] }[] = [
    {
      title: 'บัญชี',
      rows: [
        { kind: 'link', label: 'แก้ไขโปรไฟล์', milestone: 'Milestone 3' },
        { kind: 'link', label: 'บัญชีที่เชื่อมไว้', value: settings.linkedAccount, milestone: 'Milestone 3' },
      ],
    },
    {
      title: 'การแจ้งเตือน',
      rows: [
        { kind: 'switch', label: 'เตือนให้กดรอดทุกวัน', key: 'remindEnabled' },
        {
          kind: 'time',
          label: 'เวลาเตือน',
          value: settings.remindTime,
          disabled: !settings.remindEnabled,
          onPress: openTimePicker,
        },
        { kind: 'switch', label: 'แจ้งเมื่อเพื่อนในแก๊งหายไป', key: 'notifyFriendMissing' },
        { kind: 'switch', label: 'ยอมให้เพื่อนแซวฉันได้', key: 'allowRoast' },
      ],
    },
    {
      title: 'ความเป็นส่วนตัวและความปลอดภัย',
      rows: [
        { kind: 'link', label: 'ใครเห็นสถานะของฉัน', value: settings.statusVisibility, milestone: 'Milestone 4' },
        { kind: 'link', label: 'ผู้ติดต่อฉุกเฉิน', value: `${settings.emergencyContacts} คน`, milestone: 'Milestone 4' },
        { kind: 'link', label: 'บล็อกและรายงาน', milestone: 'Milestone 4' },
      ],
    },
    {
      title: 'การซื้อและช่วยเหลือ',
      rows: [
        { kind: 'link', label: 'กู้คืนการซื้อ', milestone: 'Milestone 6' },
        { kind: 'link', label: 'ช่วยเหลือและติดต่อเรา', milestone: 'Milestone 7' },
        { kind: 'link', label: 'ข้อกำหนดและนโยบายความเป็นส่วนตัว', milestone: 'Milestone 7' },
      ],
    },
  ];

  // ออกจากระบบ = ล้าง store + AsyncStorage ทั้งหมด (resetAll) แล้วกลับหน้าสมัคร
  // (sign out จาก Supabase เฉพาะเครื่องนี้ก่อน) · ลบบัญชี: ยังเป็นกล่องยืนยันอย่างเดียว — ลบจริงใน M3-4 (ใช้ resetAll ซ้ำ)
  const logout = async () => {
    await signOut();
    await resetAll();
    router.replace('/signup');
  };

  const confirmLogout = () => {
    Alert.alert('ออกจากระบบ?', 'ข้อมูลในเครื่องนี้จะถูกล้างทั้งหมด คุณจะต้องเข้าสู่ระบบใหม่เพื่อกลับมาใช้แก๊งของคุณ', [
      { text: 'ยกเลิก', style: 'cancel' },
      { text: 'ออกจากระบบ', style: 'destructive', onPress: () => void logout() },
    ]);
  };

  // เฉพาะตอนพัฒนา (__DEV__): ใส่/ล้างข้อมูลตัวอย่าง — แอปจริง (production) ไม่มีส่วนนี้
  const seedSample = () => {
    seedSampleData();
    Alert.alert('ใส่ข้อมูลตัวอย่างแล้ว', 'Lv.23 · streak 47 · การ์ด/แก๊ง/ประวัติจาก mock (วันนี้ยังไม่ได้กดรอด)');
  };

  const confirmClear = () => {
    Alert.alert('ล้างข้อมูลทั้งหมด?', 'กลับเป็นผู้ใช้ใหม่ (Lv.1, 0 XP, streak 0) แล้วไปหน้าสมัคร', [
      { text: 'ยกเลิก', style: 'cancel' },
      { text: 'ล้างข้อมูล', style: 'destructive', onPress: () => void logout() },
    ]);
  };

  const confirmDelete = () => {
    Alert.alert(
      'ลบบัญชีและข้อมูลทั้งหมด?',
      'การ์ด XP streak และการเป็นสมาชิกแก๊งทั้งหมดจะถูกลบถาวร กู้คืนไม่ได้',
      [
        { text: 'ยกเลิก', style: 'cancel' },
        { text: 'ลบบัญชี', style: 'destructive' },
      ],
    );
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      {/* หัว (ไม่เลื่อนตาม) */}
      <View style={styles.header}>
        <BackButton fallback="/profile" />
        <AppText size={20} weight="bold">ตั้งค่า</AppText>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: tabBarSpace + 16 }]}>
        {/* แต่ละกลุ่มเลื่อนขึ้นทีละส่วน */}
        <Stagger>
        {/* กล่อง Pro */}
        <View style={styles.proBox}>
          <View style={{ flex: 1 }}>
            <AppText size={15} weight="bold">ยังรอด Pro</AppText>
            <AppText size={13} color="#C9D6A8">ทุกหมวด + ตั้งหมวดเอง + แก๊งไม่จำกัด</AppText>
          </View>
          <Pressable style={styles.proButton} onPress={() => comingSoon('ยังรอด Pro ฿99', 'Milestone 6')} accessibilityRole="button">
            <AppText size={14} weight="bold" color={colors.bg}>฿99</AppText>
          </Pressable>
        </View>

        {/* กลุ่มเมนู 4 กลุ่ม */}
        {groups.map((g) => (
          <View key={g.title} style={{ gap: 6 }}>
            <AppText size={13} weight="semibold" color={colors.textDim} style={{ paddingLeft: 4 }}>
              {g.title}
            </AppText>
            <View style={styles.group}>
              {g.rows.map((r, i) => {
                const divider = i < g.rows.length - 1 && styles.divider;
                if (r.kind === 'switch') {
                  return (
                    <View key={r.label} style={[styles.row, divider]}>
                      <AppText size={15} style={{ flex: 1 }}>{r.label}</AppText>
                      <Switch
                        value={settings[r.key]}
                        onValueChange={(v) => void toggle(r.key, v)}
                        // Switch ของ RN ปกติ: ราง lime/เทาเข้ม ปุ่มขาวนวลเสมอ
                        trackColor={{ false: SWITCH_OFF, true: colors.lime }}
                        thumbColor={colors.text}
                        ios_backgroundColor={SWITCH_OFF}
                        accessibilityLabel={r.label}
                      />
                    </View>
                  );
                }
                if (r.kind === 'time') {
                  return (
                    <Pressable
                      key={r.label}
                      onPress={r.onPress}
                      disabled={r.disabled}
                      style={[styles.row, divider, r.disabled && { opacity: 0.4 }]}
                      accessibilityRole="button"
                      accessibilityLabel={`${r.label} ${r.value}`}
                      accessibilityState={{ disabled: r.disabled }}>
                      <AppText size={15} style={{ flex: 1 }}>{r.label}</AppText>
                      <AppText size={14} color={colors.textDim}>{r.value} น.</AppText>
                      <ChevronRightIcon size={16} color="#6E6E76" />
                    </Pressable>
                  );
                }
                return (
                  <Pressable
                    key={r.label}
                    onPress={() => comingSoon(r.label, r.milestone)}
                    style={[styles.row, divider]}
                    accessibilityRole="button">
                    <AppText size={15} style={{ flex: 1 }}>{r.label}</AppText>
                    {r.value ? <AppText size={14} color={colors.textDim}>{r.value}</AppText> : null}
                    <ChevronRightIcon size={16} color="#6E6E76" />
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}

        {/* เครื่องมือนักพัฒนา — แสดงเฉพาะ __DEV__ (Expo Go / dev build) */}
        {__DEV__ && (
          <View style={{ gap: 6 }}>
            <AppText size={13} weight="semibold" color={colors.textDim} style={{ paddingLeft: 4 }}>
              สำหรับนักพัฒนา
            </AppText>
            <View style={styles.group}>
              <Pressable onPress={seedSample} style={[styles.row, styles.divider]} accessibilityRole="button">
                <AppText size={15} style={{ flex: 1 }}>ใส่ข้อมูลตัวอย่าง</AppText>
              </Pressable>
              <Pressable onPress={confirmClear} style={styles.row} accessibilityRole="button">
                <AppText size={15} color={colors.coral} style={{ flex: 1 }}>ล้างข้อมูล</AppText>
              </Pressable>
            </View>
          </View>
        )}

        {/* ออกจากระบบ / ลบบัญชี / เวอร์ชัน */}
        <View style={styles.footer}>
          <Pressable onPress={confirmLogout} style={styles.footerButton} accessibilityRole="button">
            <AppText size={15} weight="semibold">ออกจากระบบ</AppText>
          </Pressable>
          <Pressable onPress={confirmDelete} style={styles.footerButton} accessibilityRole="button">
            <AppText size={14} color={colors.coral}>ลบบัญชีและข้อมูลทั้งหมด</AppText>
          </Pressable>
          <AppText size={12} color="#6E6E76">ยังรอด เวอร์ชัน {APP_VERSION}</AppText>
        </View>
        </Stagger>
      </ScrollView>

      {/* เลือกเวลาเตือน (ค่าเริ่ม 08:00) — เปลี่ยนแล้วแจ้งเตือนตั้งใหม่เอง (lib/notifications.ts) */}
      <TimePickerSheet
        visible={pickingTime}
        value={settings.remindTime}
        title="เวลาเตือน"
        onCancel={() => setPickingTime(false)}
        onSave={(time) => {
          setPickingTime(false);
          setSetting('remindTime', time);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 20,
    paddingHorizontal: 24,
    paddingBottom: 12,
  },
  content: { paddingHorizontal: 24, gap: 18 },

  proBox: {
    backgroundColor: colors.limeDeep,
    borderWidth: 1,
    borderColor: '#3A4A1C',
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  proButton: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    backgroundColor: colors.lime,
    justifyContent: 'center',
  },

  group: { backgroundColor: colors.surface2, borderRadius: radius.md, paddingHorizontal: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 50 },
  divider: { borderBottomWidth: 1, borderBottomColor: '#22222A' },

  footer: { alignItems: 'center', gap: 4, paddingTop: 4 },
  footerButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
});
