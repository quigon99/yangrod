import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

// Supabase client ของแอป (M3) — ใช้ได้เฉพาะ URL + publishable key (`sb_publishable_...`) คู่กับ RLS
// ⚠️ ห้ามใช้ secret key (`sb_secret_...`) ในแอปเด็ดขาด — ข้าม RLS ได้ทั้งหมด (ใช้ได้เฉพาะ Edge Function)
// ค่าอ่านจาก .env (ไม่ commit — ดูชื่อตัวแปรใน .env.example) · ยังไม่มี .env = ยังไม่เชื่อม (แอปยังทำงานในเครื่องได้)

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** ตั้งค่า .env ครบแล้วหรือยัง */
export const isSupabaseConfigured = Boolean(url && publishableKey);

if (publishableKey?.startsWith('sb_secret_')) {
  // กันพลาดใส่ secret key ผิดช่อง — ไม่ยอมสร้าง client เลย
  throw new Error('EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY เป็น secret key — ห้ามใช้ในแอป ให้ใช้ publishable key (sb_publishable_...)');
}

let client: SupabaseClient | null = null;

/** client เดียวทั้งแอป (สร้างครั้งแรกที่เรียก) — ยังไม่ตั้ง .env จะ throw พร้อมบอกวิธีแก้ */
export function getSupabase(): SupabaseClient {
  if (!url || !publishableKey) {
    throw new Error('ยังไม่ได้ตั้ง EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ใน .env');
  }
  if (!client) {
    client = createClient(url, publishableKey, {
      auth: {
        storage: AsyncStorage, // เก็บ session ในเครื่อง ปิดแอปแล้วยังล็อกอินอยู่
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false, // แอปมือถือไม่มี URL callback แบบเว็บ
      },
    });
    // ต่ออายุ token เฉพาะตอนแอปเปิดอยู่ (ตามคำแนะนำของ Supabase สำหรับ React Native)
    if (Platform.OS !== 'web') {
      const auth = client.auth;
      AppState.addEventListener('change', (state) => {
        if (state === 'active') void auth.startAutoRefresh();
        else void auth.stopAutoRefresh();
      });
    }
  }
  return client;
}
