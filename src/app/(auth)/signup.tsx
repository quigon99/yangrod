import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { AppText } from '@/components/app-text';
import { PulseIcon } from '@/components/icons';
import { Pop, Rise } from '@/components/motion';
import { signInWithApple } from '@/lib/auth';
import { AUTH_PROVIDERS, type AuthProvider } from '@/lib/auth-providers';
import { useAppStore } from '@/store/app-store';
import { colors, radius } from '@/theme';

// หน้าเลือกช่องทางสมัคร ตาม design/Signup.dc.html (ยังไม่มี animation)
// M3-2: Apple ล็อกอินจริงผ่าน Supabase (lib/auth.ts) · Google รอ development build · LINE/Facebook ทีหลัง
// เฉพาะ __DEV__ มีลิงก์ข้ามล็อกอิน ไว้ทดสอบบนเว็บ (แอปจริงไม่มี)
// เลื่อนได้เมื่อจอเตี้ย (เช่น iPhone SE) เพื่อไม่ให้โลโก้/ข้อความโดนปุ่มทับ

const APPLE_LOGO =
  'M16.4 12.6c0-2.4 2-3.5 2-3.6-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9s-1.8-.8-3-.8C7 7.3 5.6 8.2 4.8 9.6c-1.6 2.8-.4 6.9 1.2 9.1.8 1.1 1.7 2.3 2.8 2.3 1.1 0 1.6-.7 2.9-.7s1.7.7 2.9.7c1.2 0 2-1.1 2.7-2.2.9-1.3 1.2-2.5 1.3-2.6-.1 0-2.2-.9-2.2-3.6zM14.2 5.6c.6-.8 1.1-1.8 1-2.8-.9 0-2 .6-2.6 1.4-.6.7-1.1 1.7-1 2.7 1 .1 2-.5 2.6-1.3z';

const LOGO_SIZE = 148;
const HALO_INNER = 14; // วงแหวนชั้นใน (box-shadow 14px ใน design)
const HALO_OUTER = 30; // วงแหวนชั้นนอก (box-shadow 30px ใน design)

function comingSoon(provider: AuthProvider) {
  Alert.alert('เร็ว ๆ นี้', `ล็อกอินด้วย ${AUTH_PROVIDERS[provider].name} กำลังจะมา ตอนนี้ใช้ Apple ได้ก่อน`);
}

function showLegal(what: string) {
  Alert.alert(what, 'หน้านี้จะเพิ่มก่อนส่งแอปขึ้น Store (Milestone 7)');
}

export default function SignupScreen() {
  const [busy, setBusy] = useState(false);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const setSetting = useAppStore((s) => s.setSetting);

  const continueWithApple = async () => {
    if (busy) return;
    setBusy(true);
    const result = await signInWithApple();
    setBusy(false);
    if (result.status === 'cancelled') return;
    if (result.status === 'error') {
      Alert.alert('ล็อกอินไม่สำเร็จ', result.message);
      return;
    }
    updateProfile({ displayName: result.displayName });
    setSetting('linkedAccount', 'Apple');
    router.push({ pathname: '/profile-setup', params: { provider: 'apple' } });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* โลโก้ + ชื่อแอป */}
        <View style={styles.hero}>
          {/* วงแหวนจางไม่กินพื้นที่ layout (เหมือน box-shadow) → margin ติดลบเท่าความหนาวงแหวน */}
          {/* โลโก้เด้งเข้า (pop) ตาม design */}
          <Pop style={styles.haloOuter}>
            <View style={styles.haloInner}>
              <View style={styles.logo}>
                <PulseIcon size={72} color={colors.bg} strokeWidth={2.2} />
              </View>
            </View>
          </Pop>
          <Rise index={1} style={styles.titleBlock}>
            <AppText size={44} weight="extrabold" style={styles.appName}>ยังรอด</AppText>
            <AppText size={17} color="#D4D4D0" style={styles.tagline}>
              {'แก๊งที่คอยเช็กว่าเพื่อนยังรอด\nจากวิ่ง ตื่นเช้า หรือชีวิตวันจันทร์'}
            </AppText>
          </Rise>
        </View>

        {/* ปุ่มล็อกอิน */}
        <Rise index={2} style={styles.buttons}>
          <Pressable onPress={() => comingSoon('line')} style={[styles.button, { backgroundColor: colors.line }]} accessibilityRole="button">
            <View style={styles.lineMark}>
              <AppText size={9} weight="extrabold" color={colors.line}>LINE</AppText>
            </View>
            <AppText weight="semibold" color={colors.bg}>ต่อด้วย LINE</AppText>
          </Pressable>

          <Pressable
            onPress={() => void continueWithApple()}
            disabled={busy}
            style={[styles.button, { backgroundColor: colors.text }, busy && { opacity: 0.6 }]}
            accessibilityRole="button"
            accessibilityState={{ disabled: busy, busy }}>
            {busy ? (
              <ActivityIndicator color={colors.bg} />
            ) : (
              <Svg width={20} height={20} viewBox="0 0 24 24" fill={colors.bg}>
                <Path d={APPLE_LOGO} />
              </Svg>
            )}
            <AppText weight="semibold" color={colors.bg}>ต่อด้วย Apple</AppText>
          </Pressable>

          <Pressable onPress={() => comingSoon('facebook')} style={[styles.button, { backgroundColor: colors.facebook }]} accessibilityRole="button">
            <View style={[styles.roundMark, { backgroundColor: '#FFFFFF' }]}>
              <AppText size={16} weight="extrabold" color={colors.facebook}>f</AppText>
            </View>
            <AppText weight="semibold" color="#FFFFFF">ต่อด้วย Facebook</AppText>
          </Pressable>

          <Pressable onPress={() => comingSoon('google')} style={[styles.button, styles.outline]} accessibilityRole="button">
            <View style={[styles.roundMark, { backgroundColor: colors.text }]}>
              <AppText size={15} weight="extrabold" color={colors.bg}>G</AppText>
            </View>
            <AppText weight="semibold">ต่อด้วย Google</AppText>
          </Pressable>

          <AppText size={12} color={colors.textMuted} style={styles.legal}>
            การสมัครถือว่ายอมรับ{' '}
            <AppText size={12} style={styles.link} onPress={() => showLegal('ข้อกำหนดการใช้งาน')}>
              ข้อกำหนดการใช้งาน
            </AppText>{' '}
            และ{' '}
            <AppText size={12} style={styles.link} onPress={() => showLegal('นโยบายความเป็นส่วนตัว')}>
              นโยบายความเป็นส่วนตัว
            </AppText>
          </AppText>
          {__DEV__ && (
            <AppText size={12} style={[styles.link, styles.legal]} onPress={() => router.push('/profile-setup')}>
              ข้ามล็อกอิน (เฉพาะตอนพัฒนา)
            </AppText>
          )}
        </Rise>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { flexGrow: 1, paddingTop: 48, paddingHorizontal: 24, paddingBottom: 28, gap: 24 },

  // ยืดเต็มที่ว่างเมื่อจอสูง (ปุ่มชิดล่าง) — จอเตี้ยจะเลื่อนแทน
  hero: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 20 },
  haloOuter: {
    width: LOGO_SIZE + HALO_OUTER * 2,
    height: LOGO_SIZE + HALO_OUTER * 2,
    borderRadius: (LOGO_SIZE + HALO_OUTER * 2) / 2,
    margin: -HALO_OUTER,
    backgroundColor: 'rgba(198,244,50,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  haloInner: {
    width: LOGO_SIZE + HALO_INNER * 2,
    height: LOGO_SIZE + HALO_INNER * 2,
    borderRadius: (LOGO_SIZE + HALO_INNER * 2) / 2,
    backgroundColor: 'rgba(198,244,50,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    borderRadius: LOGO_SIZE / 2,
    backgroundColor: colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // วงแหวนไม่กินที่ → โลโก้ถึงชื่อแอป = gap 20 + paddingTop 16 ตาม design
  titleBlock: { alignItems: 'center', gap: 8, paddingTop: 16 },
  appName: { letterSpacing: -1, lineHeight: 56 },
  tagline: { textAlign: 'center', lineHeight: 26 },

  buttons: { gap: 12 },
  button: {
    minHeight: 52,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  outline: { borderWidth: 1, borderColor: '#44444C' },
  lineMark: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roundMark: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  legal: { textAlign: 'center', lineHeight: 19, paddingTop: 6 },
  link: { color: colors.text, textDecorationLine: 'underline' },
});
