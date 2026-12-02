import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { BackButton } from '@/components/back-button';
import { Checkbox } from '@/components/checkbox';
import { Rise, Stagger } from '@/components/motion';
import { initialOf, useAppStore } from '@/store/app-store';
import { AUTH_PROVIDERS, isAuthProvider } from '@/lib/auth-providers';
import { colors, fonts, radius } from '@/theme';

// หน้ายืนยันรูป/ชื่อ + PDPA consent ตาม design/SignupProfile.dc.html
// ปุ่ม "เริ่มใช้ยังรอด" กดไม่ได้จนกว่าจะติ๊กยินยอม (ค่าเริ่มต้นต้องไม่ติ๊ก — PDPA ต้องเป็นการกดยินยอมเอง)
// กดเริ่มใช้ → บันทึกชื่อ ตัวเลือก และเวลาที่ยินยอม (profile.consentAt) ลง store — M3-3 ส่งขึ้น profiles.consent_at

const NAME_MAX = 30;

type OptionKey = 'remind' | 'shareStatus' | 'sos';

export default function ProfileSetupScreen() {
  const params = useLocalSearchParams<{ provider?: string }>();
  const provider = isAuthProvider(params.provider) ? params.provider : 'line';
  const info = AUTH_PROVIDERS[provider];

  const profile = useAppStore((s) => s.profile);
  const remindTime = useAppStore((s) => s.settings.remindTime);
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);
  const [name, setName] = useState(profile.displayName);
  const [options, setOptions] = useState<Record<OptionKey, boolean>>({ remind: true, shareStatus: true, sos: false });
  const [consent, setConsent] = useState(false);

  const canStart = consent && name.trim().length > 0;
  const toggle = (k: OptionKey) => setOptions((o) => ({ ...o, [k]: !o[k] }));

  const start = () => {
    // M1: เข้าแอปเลย (ยังไม่มีบัญชีจริง) — dismissTo จะแทนที่หน้าสมัครทั้งหมด จึงย้อนกลับมาหน้าสมัครไม่ได้
    completeOnboarding({
      displayName: name,
      remindEnabled: options.remind,
      shareStatus: options.shareStatus,
      sosEnabled: options.sos,
    });
    router.dismissTo('/');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {/* เนื้อหาเลื่อนขึ้นทีละส่วน (ช่องว่าง spacer อยู่นอก Stagger เพราะต้องยืดได้) */}
        <Stagger>
        {/* หัว */}
        <View style={styles.rowBetween}>
          <BackButton fallback="/signup" />
          <AppText size={14} color={colors.textMuted}>ขั้นที่ 2 จาก 2</AppText>
        </View>

        <AppText size={26} weight="extrabold">นี่คือคุณใช่ไหม?</AppText>

        {/* รูปจากช่องทางที่ล็อกอิน */}
        <View style={styles.avatarRow}>
          <View style={styles.avatarWrap}>
            <View style={[styles.avatar, { backgroundColor: profile.avatarColor }]}>
              <AppText size={32} weight="bold">{initialOf(name || profile.displayName)}</AppText>
            </View>
            {info.badge && (
              <View style={[styles.sourceBadge, { backgroundColor: info.badge.bg }]} accessibilityLabel={`รูปจาก ${info.name}`}>
                <AppText size={11} weight="extrabold" color={info.badge.fg} style={{ lineHeight: 14 }}>
                  {info.badge.letter}
                </AppText>
              </View>
            )}
          </View>
          <View style={{ flex: 1, gap: 6 }}>
            <AppText size={14} color={colors.textMuted}>
              {provider === 'apple' && !profile.displayName
                ? 'Apple ไม่ได้ส่งชื่อมา พิมพ์ชื่อด้านล่างได้เลย'
                : info.hasPhoto
                  ? `ดึงรูปและชื่อจาก ${info.name} แล้ว`
                  : `ดึงชื่อจาก ${info.name} แล้ว · เลือกรูปเองได้`}
            </AppText>
            <Pressable
              style={styles.changePhoto}
              onPress={() => Alert.alert('เร็ว ๆ นี้', 'การเปลี่ยนรูปโปรไฟล์จะใช้ได้ใน Milestone 3')}
              accessibilityRole="button">
              <AppText size={14}>{info.hasPhoto ? 'เปลี่ยนรูป' : 'เลือกรูป'}</AppText>
            </Pressable>
          </View>
        </View>

        {/* ชื่อ */}
        <View style={{ gap: 6 }}>
          <AppText size={14} color={colors.textMuted}>ชื่อที่เพื่อนในแก๊งเห็น</AppText>
          <TextInput
            value={name}
            onChangeText={setName}
            maxLength={NAME_MAX}
            style={styles.input}
            placeholder="ชื่อเล่นของคุณ"
            placeholderTextColor="#6E6E76"
            returnKeyType="done"
            accessibilityLabel="ชื่อที่เพื่อนในแก๊งเห็น"
          />
        </View>

        {/* ตัวเลือกเริ่มต้น */}
        <View style={styles.options}>
          <OptionRow checked={options.remind} onPress={() => toggle('remind')} divider label="เตือนให้กดทุกเช้า">
            <AppText size={14} color={colors.textMuted}>{remindTime}</AppText>
          </OptionRow>
          <OptionRow checked={options.shareStatus} onPress={() => toggle('shareStatus')} divider label="ให้เพื่อนในแก๊งเห็นสถานะของฉัน" />
          <OptionRow
            checked={options.sos}
            onPress={() => toggle('sos')}
            label="ถ้าหายไป 3 วัน ส่ง LINE หาผู้ติดต่อฉุกเฉิน"
            hint='ใช้กับหมวด "ยังรอด"'
          />
        </View>

        {/* PDPA consent */}
        <Pressable
          onPress={() => setConsent((c) => !c)}
          style={styles.consentRow}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: consent }}>
          <View style={{ marginTop: 2 }}>
            <Checkbox checked={consent} />
          </View>
          <AppText size={13} color="#D4D4D0" style={{ flex: 1, lineHeight: 20 }}>
            ยินยอมให้แสดงชื่อและรูปโปรไฟล์กับเพื่อนในแก๊ง ตาม
            <AppText
              size={13}
              style={styles.link}
              onPress={() => Alert.alert('นโยบายความเป็นส่วนตัว', 'หน้านี้จะเพิ่มก่อนส่งแอปขึ้น Store (Milestone 7)')}>
              นโยบายความเป็นส่วนตัว
            </AppText>
          </AppText>
        </Pressable>
        </Stagger>

        {/* ปุ่มหลัก (ชิดล่างเมื่อจอสูง) */}
        <View style={styles.spacer} />
        <Rise index={6} style={{ gap: 10 }}>
          <Pressable
            onPress={start}
            disabled={!canStart}
            style={[styles.startButton, { backgroundColor: canStart ? colors.lime : colors.border }]}
            accessibilityRole="button"
            accessibilityState={{ disabled: !canStart }}
            accessibilityHint={consent ? undefined : 'ติ๊กยินยอมก่อนจึงจะเริ่มได้'}>
            <AppText size={17} weight="bold" color={canStart ? colors.bg : '#6E6E76'}>เริ่มใช้ยังรอด</AppText>
          </Pressable>
          <Pressable
            style={styles.inviteLink}
            onPress={() => Alert.alert('เร็ว ๆ นี้', 'การเข้าแก๊งด้วยโค้ดชวนจะใช้ได้ใน Milestone 4')}
            accessibilityRole="button">
            <AppText size={14} color={colors.lime}>มีโค้ดชวนจากเพื่อน? เข้าแก๊งเลย</AppText>
          </Pressable>
        </Rise>
      </ScrollView>
    </SafeAreaView>
  );
}

function OptionRow({
  checked,
  onPress,
  label,
  hint,
  divider = false,
  children,
}: {
  checked: boolean;
  onPress: () => void;
  label: string;
  hint?: string;
  divider?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.optionRow, { minHeight: hint ? 60 : 52 }, divider && styles.divider]}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}>
      <Checkbox checked={checked} />
      <View style={{ flex: 1 }}>
        <AppText size={15} style={{ lineHeight: 21 }}>{label}</AppText>
        {hint ? <AppText size={12} color={colors.textMuted}>{hint}</AppText> : null}
      </View>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { flexGrow: 1, paddingTop: 20, paddingHorizontal: 24, paddingBottom: 24, gap: 18 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },

  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  avatarWrap: { width: 88, height: 88 },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 3,
    borderColor: colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sourceBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 3,
    borderColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  changePhoto: {
    alignSelf: 'flex-start',
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: '#44444C',
    justifyContent: 'center',
  },

  input: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface2,
    color: colors.text,
    paddingHorizontal: 14,
    fontFamily: fonts.regular,
    fontSize: 16,
  },

  options: { backgroundColor: colors.surface2, borderRadius: 18, paddingVertical: 6, paddingHorizontal: 16, gap: 4 },
  optionRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  divider: { borderBottomWidth: 1, borderBottomColor: '#22222A' },

  consentRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  link: { color: colors.text, textDecorationLine: 'underline' },

  spacer: { flexGrow: 1 },
  startButton: { minHeight: 52, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  inviteLink: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
