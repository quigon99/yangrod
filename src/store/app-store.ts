import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { checkInHistory, defaultSettings, gangs, joinedAt, me, myCards, type Gang, type MyCard } from '@/data/mock';
import type { CheckInHistory } from '@/lib/history';
import { toISODate } from '@/utils/thai-date';

// store กลางของแอป (M2-1) — เก็บในเครื่องด้วย AsyncStorage ข้อมูลอยู่ครบหลังปิด-เปิดแอป
// เปิดแอปครั้งแรก: ใช้ค่าจาก data/mock.ts เป็นค่าเริ่มต้น
// M3 จะ sync กับ Supabase (profiles, checkins, cards, gangs ...)

// ─── types ──────────────────────────────────────────

export type Profile = {
  displayName: string;
  handle: string; // @handle บนการ์ด
  avatarColor: string; // สีพื้นรูปโปรไฟล์ (ยังไม่มีรูปจริง)
  bio: string;
  level: number;
  xp: number; // XP ที่สะสมในเลเวลปัจจุบัน (ต้องใช้ทั้งหมด = xpToNextLevel(level))
  xpWeek: number; // XP สัปดาห์นี้ (รีเซ็ตวันจันทร์ — M5)
  cardsTotal: number; // จำนวนการ์ดที่เคยทำทั้งหมด
  joinedAt: string; // YYYY-MM-DD วันที่เริ่มใช้แอป
  consentAt: string | null; // ISO เวลาที่กดยินยอม PDPA (M3 บันทึกลง profiles.consent_at)
  hasLevelUp: boolean; // โชว์ป้าย "UP" ที่แท็บโปรไฟล์จนกว่าจะเปิดดู (M2-5)
};

export type Streak = {
  current: number; // รอดติดต่อกันกี่วัน
  best: number; // สถิติสูงสุด
  lastCheckIn: string | null; // YYYY-MM-DD ครั้งล่าสุดที่กดรอด (M2-2 ใช้คำนวณ)
};

export type Settings = {
  remindTime: string; // 'HH:MM' เวลาเตือนให้กดรอด (M2-6)
  remindEnabled: boolean;
  notifyFriendMissing: boolean; // แจ้งเมื่อเพื่อนในแก๊งหายไป
  allowRoast: boolean; // ยอมให้เพื่อนแซวฉันได้
  shareStatus: boolean; // ให้เพื่อนในแก๊งเห็นสถานะของฉัน
  sosEnabled: boolean; // หายไป 3 วัน → แจ้งผู้ติดต่อฉุกเฉิน (หมวด "ยังไม่ตาย")
  linkedAccount: string;
  statusVisibility: string;
  emergencyContacts: number;
};

/** ข้อมูลที่บันทึกลงเครื่อง */
type PersistedData = {
  profile: Profile;
  streak: Streak;
  checkIns: CheckInHistory; // วันที่กดรอดแยกตามหมวด (YYYY-MM-DD)
  cards: MyCard[]; // การ์ดที่เคยทำ ใหม่ → เก่า
  gangs: Gang[]; // แก๊ง (ยังเป็นข้อมูลจำลองจนถึง M4)
  settings: Settings;
};

type Actions = {
  updateProfile: (patch: Partial<Profile>) => void;
  setSetting: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  /** หน้ายืนยันโปรไฟล์ → เริ่มใช้: บันทึกชื่อ ตัวเลือก และเวลาที่ยินยอม PDPA */
  completeOnboarding: (input: {
    displayName: string;
    remindEnabled: boolean;
    shareStatus: boolean;
    sosEnabled: boolean;
  }) => void;
  /** ล้างข้อมูลทั้งหมดกลับเป็นค่าเริ่มต้น (ใช้ทดสอบ / ลบบัญชีใน M3-4) */
  resetAll: () => void;
};

export type AppState = PersistedData & Actions;

// ─── ค่าเริ่มต้น (จาก mock.ts) ─────────────────────────────

function initialData(): PersistedData {
  return {
    profile: {
      displayName: me.displayName,
      handle: me.handle,
      avatarColor: me.avatarColor,
      bio: me.bio,
      level: me.level,
      xp: me.xpInLevel,
      xpWeek: 385,
      cardsTotal: me.cardsCount,
      joinedAt: toISODate(joinedAt),
      consentAt: null,
      hasLevelUp: me.hasLevelUp,
    },
    streak: { current: me.streak, best: me.bestStreak, lastCheckIn: null },
    checkIns: checkInHistory,
    cards: myCards,
    gangs,
    settings: {
      remindTime: defaultSettings.remindTime,
      remindEnabled: true,
      notifyFriendMissing: defaultSettings.notifyFriendMissing,
      allowRoast: defaultSettings.allowRoast,
      shareStatus: true,
      sosEnabled: false,
      linkedAccount: defaultSettings.linkedAccount,
      statusVisibility: defaultSettings.statusVisibility,
      emergencyContacts: defaultSettings.emergencyContacts,
    },
  };
}

// ─── store ───────────────────────────────────────────

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      ...initialData(),

      updateProfile: (patch) => set((s) => ({ profile: { ...s.profile, ...patch } })),

      setSetting: (key, value) => set((s) => ({ settings: { ...s.settings, [key]: value } })),

      completeOnboarding: ({ displayName, remindEnabled, shareStatus, sosEnabled }) =>
        set((s) => ({
          profile: { ...s.profile, displayName: displayName.trim(), consentAt: new Date().toISOString() },
          settings: { ...s.settings, remindEnabled, shareStatus, sosEnabled },
        })),

      resetAll: () => set(initialData()),
    }),
    {
      name: 'yangrod-store',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      // บันทึกเฉพาะข้อมูล ไม่บันทึกฟังก์ชัน
      partialize: (s): PersistedData => ({
        profile: s.profile,
        streak: s.streak,
        checkIns: s.checkIns,
        cards: s.cards,
        gangs: s.gangs,
        settings: s.settings,
      }),
      // ข้อมูลเก่าในเครื่องที่ไม่มี field ใหม่ → เติมจากค่าเริ่มต้น (ไม่ทำให้แอปพังเวลาเพิ่ม field)
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<PersistedData>;
        return {
          ...current,
          ...saved,
          profile: { ...current.profile, ...saved.profile },
          streak: { ...current.streak, ...saved.streak },
          settings: { ...current.settings, ...saved.settings },
        };
      },
    },
  ),
);

/** true เมื่อโหลดข้อมูลจากเครื่องเสร็จแล้ว (ใช้รอก่อนซ่อน splash จะได้ไม่เห็นค่าเริ่มต้นแวบ) */
export function useStoreHydrated(): boolean {
  return useSyncExternalStore(
    (onChange) => useAppStore.persist.onFinishHydration(onChange),
    () => useAppStore.persist.hasHydrated(),
    () => false, // ตอน render ฝั่งเซิร์ฟเวอร์ (เว็บ) ยังไม่มีข้อมูลในเครื่อง
  );
}

/** อักษรแรกของชื่อ สำหรับรูปโปรไฟล์ที่ยังไม่มีรูป */
export function initialOf(name: string): string {
  return name.trim().charAt(0) || '?';
}
