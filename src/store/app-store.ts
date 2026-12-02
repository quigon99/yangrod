import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMemo, useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { GangCategory } from '@/data/content';
import { checkInHistory, defaultSettings, gangs, me, myCards, type Gang, type MyCard } from '@/data/mock';
import { upsertTodayCard, type CardInput } from '@/lib/cards';
import { answerCategory, answerOf, todayISO, type AnswerOrNone, type CheckInResult, type CheckInState } from '@/lib/checkin';
import type { CheckInHistory } from '@/lib/history';
import { computeStreaks, type StreakSummary } from '@/lib/streaks';
import { weekStartISO } from '@/utils/thai-date';

// store กลางของแอป — เก็บในเครื่องด้วย AsyncStorage ข้อมูลอยู่ครบหลังปิด-เปิดแอป
// - ผู้ใช้ใหม่เริ่มจาก "ว่างจริง" (Lv.1, 0 XP, streak 0, ไม่มีประวัติ/การ์ด/แก๊ง) — ห้าม seed mock อัตโนมัติ
// - ข้อมูลตัวอย่างจาก data/mock.ts ใส่ได้เฉพาะตอนพัฒนา (__DEV__) ผ่านปุ่มในหน้าตั้งค่า → seedSampleData()
// - การคำนวณตอบรายหมวด/XP อยู่ใน lib/checkin.ts และ streak/บัตรตุยฟรีใน lib/streaks.ts (ฟังก์ชันล้วน มี unit test)
//   store แค่เรียกใช้แล้วบันทึก · streak ไม่ได้เก็บแยก — คำนวณจากประวัติ (useStreaks)
// M3 จะ sync กับ Supabase (profiles, checkins, cards, gangs ...)

// ─── types ──────────────────────────────────────────

export type Profile = {
  displayName: string;
  handle: string; // @handle บนการ์ด (ว่าง = ใช้ชื่อแทน)
  avatarColor: string; // สีพื้นรูปโปรไฟล์ (ยังไม่มีรูปจริง)
  bio: string;
  level: number;
  xp: number; // XP ที่สะสมในเลเวลปัจจุบัน (ต้องใช้ทั้งหมด = xpToNextLevel(level))
  xpWeek: number; // XP สัปดาห์นี้ (รีเซ็ตวันจันทร์ 00:00 เวลาไทย)
  xpWeekOf: string | null; // วันจันทร์ของสัปดาห์ที่ xpWeek นับอยู่ (YYYY-MM-DD)
  cardsTotal: number; // จำนวนการ์ดที่เคยทำทั้งหมด
  joinedAt: string; // YYYY-MM-DD วันที่เริ่มใช้แอป
  consentAt: string | null; // ISO เวลาที่กดยินยอม PDPA (null = ยังไม่ยินยอม → เข้าแอปไม่ได้)
  hasLevelUp: boolean; // โชว์ป้าย "UP" ที่แท็บโปรไฟล์จนกว่าจะเปิดดู (M2-5)
};

export type Settings = {
  remindTime: string; // 'HH:MM' เวลาเตือนให้กดรอด (M2-6)
  remindEnabled: boolean;
  notifyFriendMissing: boolean; // แจ้งเมื่อเพื่อนในแก๊งหายไป
  allowRoast: boolean; // ยอมให้เพื่อนแซวฉันได้
  shareStatus: boolean; // ให้เพื่อนในแก๊งเห็นสถานะของฉัน
  sosEnabled: boolean; // หายไป 3 วัน → แจ้งผู้ติดต่อฉุกเฉิน (หมวด "ยังรอด")
  linkedAccount: string;
  statusVisibility: string;
  emergencyContacts: number;
};

/** ข้อมูลที่บันทึกลงเครื่อง — เปลี่ยนรูปแบบเมื่อไร ต้องเพิ่ม STORE_VERSION + เขียน migrate (ดูด้านล่าง) */
type PersistedData = {
  profile: Profile;
  checkIns: CheckInHistory; // วันที่ "ทำแล้ว" แยกตามหมวด (YYYY-MM-DD)
  tuiDays: CheckInHistory; // วันที่ตอบ "ตุย" แยกตามหมวด
  cards: MyCard[]; // การ์ดที่เคยทำ ใหม่ → เก่า
  gangs: Gang[]; // แก๊ง (M4 จะเป็นข้อมูลจริงจาก Supabase)
  settings: Settings;
  seenLevelUps: string[]; // แจ้ง "เพื่อนเลเวลอัป" ไปแล้ว (id:level) — แจ้งครั้งเดียวต่อเลเวล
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
  /** กดรอดหมวดนี้ (วันละครั้งต่อหมวด ตามเวลาไทย) → XP / streak / level อัปเดตและบันทึก */
  checkIn: (category: GangCategory) => CheckInResult;
  /** ตอบหมวดของวันนี้: ทำแล้ว / ตุย / null = เปลี่ยนใจกลับเป็นยังไม่ตอบ (แก้ได้ภายในวันเดียวกัน) */
  answer: (category: GangCategory, answer: AnswerOrNone) => CheckInResult;
  /** แชร์/เซฟการ์ดสำเร็จ → บันทึกเป็นการ์ดของวันนี้ (1 ใบต่อวัน) ให้ขึ้นในโปรไฟล์ */
  saveTodayCard: (input: CardInput) => void;
  /** แจ้ง "เพื่อนเลเวลอัป" คนนี้แล้ว (ไม่แจ้งซ้ำ) */
  markLevelUpSeen: (key: string) => void;
  /** เปิดหน้าโปรไฟล์แล้ว → เอาป้าย UP ที่แท็บโปรไฟล์ออก */
  clearLevelUpBadge: () => void;
  /**
   * ล้างข้อมูลผู้ใช้ทั้งหมด: AsyncStorage ทั้งหมด + store กลับเป็นค่าว่าง
   * ใช้ตอนออกจากระบบ และ M3-4 "ลบบัญชี" จะเรียกใช้ซ้ำ (หลังลบข้อมูลฝั่ง server)
   */
  resetAll: () => Promise<void>;
  /** เฉพาะตอนพัฒนา: ใส่ข้อมูลตัวอย่างจาก data/mock.ts (คงชื่อและการยินยอมเดิมไว้) */
  seedSampleData: () => void;
};

export type AppState = PersistedData & Actions;

// ─── ค่าเริ่มต้นของผู้ใช้ใหม่ (ว่างจริง) ────────────────────────

function emptyData(): PersistedData {
  return {
    profile: {
      displayName: '',
      handle: '',
      avatarColor: '#3E6B8C',
      bio: '',
      level: 1,
      xp: 0,
      xpWeek: 0,
      xpWeekOf: null,
      cardsTotal: 0,
      joinedAt: todayISO(),
      consentAt: null,
      hasLevelUp: false,
    },
    // หมวด "ยังรอด" เป็นหมวดหลักของทุกคน → มีแถวในตารางรายเดือนตั้งแต่แรก
    checkIns: { alive: [] },
    tuiDays: {},
    cards: [],
    gangs: [],
    settings: {
      remindTime: '08:00',
      remindEnabled: true,
      notifyFriendMissing: true,
      allowRoast: true,
      shareStatus: true,
      sosEnabled: false,
      linkedAccount: '',
      statusVisibility: 'เฉพาะแก๊ง',
      emergencyContacts: 0,
    },
    seenLevelUps: [],
  };
}

/**
 * ข้อมูลตัวอย่างสำหรับทดสอบ (จาก mock.ts) — ใช้ผ่าน seedSampleData() เท่านั้น
 * ตัดการกดของ "วันนี้" ออก และเมื่อวานยังทำอยู่ (streak ต่อ) เพื่อให้ทดสอบกดปุ่ม "ยังรอด" ได้ทันที
 */
function sampleData(current: Profile): PersistedData {
  const today = todayISO();
  const history: CheckInHistory = {};
  for (const [category, days] of Object.entries(checkInHistory)) {
    history[category as GangCategory] = (days ?? []).filter((d) => d !== today);
  }
  const joined = Object.values(history)
    .flatMap((days) => days ?? [])
    .sort()[0];
  return {
    profile: {
      displayName: current.displayName || me.displayName,
      handle: me.handle,
      avatarColor: me.avatarColor,
      bio: me.bio,
      level: me.level,
      xp: me.xpInLevel,
      xpWeek: 385,
      xpWeekOf: weekStartISO(today),
      cardsTotal: me.cardsCount,
      joinedAt: joined ?? today,
      consentAt: current.consentAt,
      hasLevelUp: me.hasLevelUp,
    },
    checkIns: history,
    tuiDays: {},
    cards: myCards,
    gangs,
    settings: { ...emptyData().settings, ...defaultSettings },
    seenLevelUps: [],
  };
}

// ─── persist: เวอร์ชันของรูปแบบข้อมูล ───────────────────────
//
// ⚠️ ทุกครั้งที่เปลี่ยน "รูปแบบ" ของ PersistedData (เปลี่ยนชื่อ/ชนิด/ความหมายของ field, ย้ายที่, ลบ field)
//    ต้องเพิ่ม STORE_VERSION ขึ้น 1 และเพิ่มขั้นตอนใน migrate() ให้แปลงข้อมูลเก่าในเครื่องผู้ใช้เป็นรูปแบบใหม่
//    ไม่งั้นแอปของคนที่อัปเดตจะอ่านข้อมูลเก่าผิดหรือพัง
//    (แค่ "เพิ่ม field ใหม่ที่มีค่าเริ่มต้น" ไม่ต้องเพิ่มเวอร์ชันก็ได้ — merge() เติมค่าเริ่มต้นให้แล้ว)
//
// ประวัติเวอร์ชัน
// - 1: รูปแบบแรก (M2-1/M2-2)
// - 2: M2-7 v2 — เลิกเก็บ `streak` (คำนวณจากประวัติแทน), เพิ่ม `tuiDays` (วันที่ตอบตุย)
const STORE_VERSION = 2;

function migrate(persisted: unknown, fromVersion: number): PersistedData {
  let data = (persisted ?? {}) as Partial<PersistedData> & { streak?: unknown };
  if (fromVersion < 2) {
    // streak เดิมเป็นตัวนับสะสม → ตอนนี้คำนวณจาก checkIns ได้เอง จึงทิ้งไป · ยังไม่เคยมีตุย
    const { streak: _old, ...rest } = data;
    void _old;
    data = { ...rest, tuiDays: {} };
  }
  return data as PersistedData; // merge() จะเติม field ที่ขาดจากค่าเริ่มต้นอีกชั้น
}

// ─── store ───────────────────────────────────────────

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...emptyData(),

      updateProfile: (patch) => set((s) => ({ profile: { ...s.profile, ...patch } })),

      setSetting: (key, value) => set((s) => ({ settings: { ...s.settings, [key]: value } })),

      completeOnboarding: ({ displayName, remindEnabled, shareStatus, sosEnabled }) =>
        set((s) => ({
          profile: { ...s.profile, displayName: displayName.trim(), consentAt: new Date().toISOString() },
          settings: { ...s.settings, remindEnabled, shareStatus, sosEnabled },
        })),

      checkIn: (category) => get().answer(category, 'done'),

      answer: (category, answer) => {
        const s = get();
        const current: CheckInState = {
          progress: { level: s.profile.level, xp: s.profile.xp, xpWeek: s.profile.xpWeek, xpWeekOf: s.profile.xpWeekOf },
          checkIns: s.checkIns,
          tuiDays: s.tuiDays,
          joinedAt: s.profile.joinedAt,
        };
        const { state, result } = answerCategory(current, category, answer);
        if (result.status === 'ok') {
          set({
            profile: { ...s.profile, ...state.progress, hasLevelUp: s.profile.hasLevelUp || result.levelsGained > 0 },
            checkIns: state.checkIns,
            tuiDays: state.tuiDays,
          });
        }
        return result;
      },

      saveTodayCard: (input) =>
        set((s) => {
          const { cards, cardsTotal } = upsertTodayCard(s.cards, s.profile.cardsTotal, input, todayISO());
          return { cards, profile: { ...s.profile, cardsTotal } };
        }),

      markLevelUpSeen: (key) =>
        set((s) => (s.seenLevelUps.includes(key) ? {} : { seenLevelUps: [...s.seenLevelUps, key].slice(-200) })),

      clearLevelUpBadge: () =>
        set((s) => (s.profile.hasLevelUp ? { profile: { ...s.profile, hasLevelUp: false } } : {})),

      resetAll: async () => {
        // ล้างทุก key ใน AsyncStorage ก่อน แล้วค่อยตั้ง store เป็นค่าว่าง (ซึ่งจะถูกบันทึกเป็นข้อมูลว่างใหม่)
        await AsyncStorage.clear();
        set(emptyData());
      },

      seedSampleData: () => set((s) => sampleData(s.profile)),
    }),
    {
      name: 'yangrod-store',
      version: STORE_VERSION,
      migrate,
      storage: createJSONStorage(() => AsyncStorage),
      // บันทึกเฉพาะข้อมูล ไม่บันทึกฟังก์ชัน
      partialize: (s): PersistedData => ({
        profile: s.profile,
        checkIns: s.checkIns,
        tuiDays: s.tuiDays,
        cards: s.cards,
        gangs: s.gangs,
        settings: s.settings,
        seenLevelUps: s.seenLevelUps,
      }),
      // ข้อมูลในเครื่องที่ขาด field ใหม่ → เติมจากค่าเริ่มต้น (ไม่ทำให้แอปพังเวลาเพิ่ม field)
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<PersistedData>;
        return {
          ...current,
          ...saved,
          profile: { ...current.profile, ...saved.profile },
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

/** streak หลัก + รายหมวด + บัตรตุยฟรี คำนวณจากประวัติ (ณ วันนี้ เวลาไทย) */
export function useStreaks(): StreakSummary {
  const checkIns = useAppStore((s) => s.checkIns);
  const joinedAt = useAppStore((s) => s.profile.joinedAt);
  const today = todayISO();
  return useMemo(() => computeStreaks({ done: checkIns, joinedAt, today }), [checkIns, joinedAt, today]);
}

/** streak หลักที่ควรแสดงวันนี้ (ขาดแล้ว = 0 · บัตรตุยฟรีกันได้สัปดาห์ละครั้ง) */
export function useStreakToday(): number {
  return useStreaks().main.current;
}

/** คำตอบของหมวดนี้วันนี้: 'done' / 'tui' / null */
export function useAnswerToday(category: GangCategory): AnswerOrNone {
  return useAppStore((s) => answerOf(s, category, todayISO()));
}

/** วันนี้กดรอดหมวดนี้ไปแล้วหรือยัง */
export function useCheckedInToday(category: GangCategory): boolean {
  const days = useAppStore((s) => s.checkIns[category]);
  return days?.includes(todayISO()) ?? false;
}

/** อักษรแรกของชื่อ สำหรับรูปโปรไฟล์ที่ยังไม่มีรูป */
export function initialOf(name: string): string {
  return name.trim().charAt(0) || '?';
}
