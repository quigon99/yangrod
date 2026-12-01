import {
  Prompt_400Regular,
  Prompt_500Medium,
  Prompt_600SemiBold,
  Prompt_700Bold,
  Prompt_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/prompt';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { useStoreHydrated } from '@/store/app-store';
import { colors } from '@/theme';

// ซ่อน splash ไว้จนกว่าฟอนต์ Prompt และข้อมูลในเครื่อง (store) จะโหลดเสร็จ
SplashScreen.preventAutoHideAsync();

const navTheme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: colors.bg, card: colors.bg, text: colors.text, primary: colors.lime },
};

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Prompt_400Regular,
    Prompt_500Medium,
    Prompt_600SemiBold,
    Prompt_700Bold,
    Prompt_800ExtraBold,
  });

  const storeReady = useStoreHydrated();
  const fontsReady = fontsLoaded || !!fontError;

  useEffect(() => {
    if (fontsReady && storeReady) SplashScreen.hide();
  }, [fontsReady, storeReady]);

  if (!fontsReady || !storeReady) return null;

  return (
    <ThemeProvider value={navTheme}>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
        <Stack.Screen name="(tabs)" />
        {/* สมัคร/ล็อกอิน: ปิดการปัดย้อนกลับ เพื่อไม่ให้ปัดกลับเข้าแอปหลังออกจากระบบ */}
        <Stack.Screen name="(auth)" options={{ gestureEnabled: false }} />
        <Stack.Screen name="card" options={{ presentation: 'modal' }} />
        <Stack.Screen name="gang/create" options={{ presentation: 'modal' }} />
        <Stack.Screen name="survived" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
        <Stack.Screen name="level-up" options={{ presentation: 'fullScreenModal' }} />
      </Stack>
    </ThemeProvider>
  );
}
