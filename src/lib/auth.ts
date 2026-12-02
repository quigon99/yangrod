import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';

import { appleDisplayName } from '@/lib/apple-name';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';

// ล็อกอินจริงผ่าน Supabase Auth (M3-2) — ตอนนี้มี Apple แบบ native (ใช้ใน Expo Go บน iPhone ได้)
// Google/LINE/Facebook ยังไม่เปิด: Google รอ development build
//
// nonce: ส่งค่า SHA-256 ให้ Apple และส่งค่าดิบให้ Supabase เทียบ → token ที่ถูกดักไปใช้ซ้ำไม่ได้

export type SignInResult =
  | { status: 'ok'; displayName: string }
  | { status: 'cancelled' }
  | { status: 'error'; message: string };

const NOT_READY = 'ระบบสมาชิกยังไม่พร้อม ลองใหม่ภายหลัง';

export async function signInWithApple(): Promise<SignInResult> {
  if (!isSupabaseConfigured) return { status: 'error', message: NOT_READY };
  if (Platform.OS !== 'ios' || !(await AppleAuthentication.isAvailableAsync())) {
    return { status: 'error', message: 'ล็อกอินด้วย Apple ใช้ได้บน iPhone เท่านั้น' };
  }

  let credential: AppleAuthentication.AppleAuthenticationCredential;
  const rawNonce = Crypto.randomUUID() + Crypto.randomUUID();
  try {
    const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
    credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
      nonce: hashedNonce,
    });
  } catch (e) {
    if ((e as { code?: string }).code === 'ERR_REQUEST_CANCELED') return { status: 'cancelled' };
    return { status: 'error', message: 'เปิดหน้าล็อกอิน Apple ไม่สำเร็จ ลองใหม่อีกครั้ง' };
  }
  if (!credential.identityToken) return { status: 'error', message: 'Apple ไม่ได้ส่งข้อมูลยืนยันตัวตนมา ลองใหม่อีกครั้ง' };

  try {
    const supabase = getSupabase();
    const { data, error } = await supabase.auth.signInWithIdToken({
      provider: 'apple',
      token: credential.identityToken,
      nonce: rawNonce,
    });
    if (error) {
      if (__DEV__) console.warn('[auth] Apple → Supabase:', error.message); // ไม่ log token
      return { status: 'error', message: 'ล็อกอินไม่สำเร็จ เช็กอินเทอร์เน็ตแล้วลองใหม่' };
    }

    // แถว profiles ถูกสร้างอัตโนมัติด้วย trigger — ไม่มีแถว = ฐานข้อมูลยังไม่พร้อม (ยังไม่รัน migration)
    const { data: row, error: rowError } = await supabase
      .from('profiles')
      .select('display_name')
      .eq('id', data.user.id)
      .maybeSingle();
    if (rowError || !row) {
      if (__DEV__) console.warn('[auth] profiles:', rowError?.message ?? 'ไม่มีแถวของผู้ใช้นี้');
      await signOut();
      return { status: 'error', message: NOT_READY };
    }

    // Apple ส่งชื่อมาเฉพาะครั้งแรก → เก็บทันที (ไม่ทับชื่อที่ผู้ใช้ตั้งไว้แล้ว)
    const appleName = appleDisplayName(credential.fullName);
    const savedName = (row as { display_name: string }).display_name;
    if (appleName && !savedName) {
      const { error: saveError } = await supabase.from('profiles').update({ display_name: appleName }).eq('id', data.user.id);
      if (saveError && __DEV__) console.warn('[auth] save name:', saveError.message);
    }
    return { status: 'ok', displayName: savedName || appleName };
  } catch (e) {
    if (__DEV__) console.warn('[auth]', (e as Error).message);
    return { status: 'error', message: 'ล็อกอินไม่สำเร็จ เช็กอินเทอร์เน็ตแล้วลองใหม่' };
  }
}

/** ออกจากระบบเฉพาะเครื่องนี้ — ต่อเน็ตไม่ได้ก็ยังออกได้ (session ในเครื่องถูกล้างด้วย resetAll) */
export async function signOut(): Promise<void> {
  if (!isSupabaseConfigured) return;
  try {
    await getSupabase().auth.signOut({ scope: 'local' });
  } catch {
    // ออฟไลน์: ปล่อยให้ล้างข้อมูลในเครื่องต่อ
  }
}
