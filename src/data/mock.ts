// ข้อมูลจำลองสำหรับ Milestone 1 — จะเปลี่ยนเป็นข้อมูลจริงใน M2/M3

import type { CheckInHistory } from '@/lib/history';
import { addMonths, bangkokToday, daysInMonth, toISODate, type CalendarDay } from '@/utils/thai-date';

import type { GangCategory, RoastLevel } from './content';

export type { GangCategory, RoastLevel };

export type MemberStatus = 'done' | 'waiting' | 'missing';
export type PhotoSource = 'line' | 'facebook';

export type Member = {
  id: string;
  name: string;
  initial: string;
  photoColor: string; // สีพื้นรูปจำลอง (ยังไม่มีรูปจริง)
  photoSource: PhotoSource;
  level: number;
  levelUp: boolean; // เพิ่งเลเวลอัป → โชว์ป้าย LEVEL UP!
  status: MemberStatus;
  statusText: string;
  streakDays: number;
};

export type Gang = {
  id: string;
  name: string;
  category: GangCategory;
  roastLevel: RoastLevel;
  progressLabel: string; // เช่น "วิ่งแล้ววันนี้"
  roast: { targetName: string; text: string }; // มุกล่าสุดของบอทในแก๊ง
  homeAlert: string; // ข้อความสั้นในการ์ดแก๊งหน้าวันนี้
  members: Member[];
};

export const me = {
  displayName: 'บอส',
  handle: 'tossapon', // โชว์เป็น @tossapon บนการ์ด
  initial: 'บ',
  avatarColor: '#3E6B8C',
  level: 23,
  streak: 47,
  hasLevelUp: true, // โชว์ป้าย "UP" บนแท็บโปรไฟล์
  hoursLeftToCheckIn: 14,
  bio: 'รอดจากรถติดสาทรมา 47 วันติด',
  bestStreak: 63, // สถิติ streak สูงสุด
  cardsCount: 52, // จำนวนการ์ดทั้งหมดที่เคยทำ
  xpInLevel: 640, // XP ที่สะสมในเลเวลปัจจุบัน (ต้องใช้ทั้งหมดดูที่ xpToNextLevel ใน lib/game.ts)
};

export const gangs: Gang[] = [
  {
    id: 'run',
    name: 'แก๊งวิ่ง',
    category: 'run',
    roastLevel: 'funny',
    progressLabel: 'วิ่งแล้ววันนี้',
    roast: { targetName: 'ต้น', text: 'ต้นโดนหมากัดหรือเปล่า ไม่มาวิ่ง 2 วันแล้ว' },
    homeAlert: 'ต้น ไม่ได้วิ่งมา 2 วันแล้ว — ไปแซวหน่อย',
    members: [
      { id: 'mint', name: 'มิ้นท์', initial: 'ม', photoColor: '#6B4E8C', photoSource: 'line', level: 32, levelUp: true, status: 'done', statusText: 'วิ่งแล้ว 5.2 กม.', streakDays: 38 },
      { id: 'boss', name: 'บอส', initial: 'บ', photoColor: '#3E6B8C', photoSource: 'facebook', level: 23, levelUp: false, status: 'done', statusText: 'วิ่งแล้ว 3.0 กม.', streakDays: 21 },
      { id: 'ploy', name: 'พลอย', initial: 'พ', photoColor: '#8C4E62', photoSource: 'line', level: 18, levelUp: false, status: 'done', statusText: 'วิ่งแล้ว 7.5 กม.', streakDays: 15 },
      { id: 'golf', name: 'กอล์ฟ', initial: 'ก', photoColor: '#4E8C6B', photoSource: 'line', level: 9, levelUp: false, status: 'done', statusText: 'วิ่งแล้ว 2.4 กม.', streakDays: 6 },
      { id: 'jay', name: 'เจ', initial: 'จ', photoColor: '#8C7A4E', photoSource: 'facebook', level: 14, levelUp: false, status: 'waiting', statusText: 'ยังไม่ได้วิ่งวันนี้', streakDays: 12 },
      { id: 'ton', name: 'ต้น', initial: 'ต', photoColor: '#5A5A66', photoSource: 'line', level: 12, levelUp: false, status: 'missing', statusText: 'หายไป 2 วัน', streakDays: 0 },
    ],
  },
  {
    id: 'office',
    name: 'แก๊งออฟฟิศ',
    category: 'alive',
    roastLevel: 'polite', // หมวด "ยังไม่ตาย" ต้องสุภาพเสมอ
    progressLabel: 'รอดแล้ววันนี้',
    roast: { targetName: 'ต้น', text: 'ต้นเงียบไป 2 วันแล้ว ทักไปถามไถ่หน่อยไหม' },
    homeAlert: 'ต้น ไม่ได้กดมา 2 วันแล้ว — ไปทักหน่อย',
    members: [
      { id: 'mint', name: 'มิ้นท์', initial: 'ม', photoColor: '#6B4E8C', photoSource: 'line', level: 32, levelUp: true, status: 'done', statusText: 'รอดแล้ว 07:42', streakDays: 38 },
      { id: 'boss', name: 'บอส', initial: 'บ', photoColor: '#3E6B8C', photoSource: 'facebook', level: 23, levelUp: false, status: 'done', statusText: 'รอดแล้ว 08:15', streakDays: 47 },
      { id: 'ploy', name: 'พลอย', initial: 'พ', photoColor: '#8C4E62', photoSource: 'line', level: 18, levelUp: false, status: 'done', statusText: 'รอดแล้ว 09:03', streakDays: 15 },
      { id: 'golf', name: 'กอล์ฟ', initial: 'ก', photoColor: '#4E8C6B', photoSource: 'line', level: 9, levelUp: false, status: 'done', statusText: 'รอดแล้ว 10:20', streakDays: 6 },
      { id: 'jay', name: 'เจ', initial: 'จ', photoColor: '#8C7A4E', photoSource: 'facebook', level: 14, levelUp: false, status: 'waiting', statusText: 'ยังไม่ได้กดวันนี้', streakDays: 12 },
      { id: 'ton', name: 'ต้น', initial: 'ต', photoColor: '#5A5A66', photoSource: 'line', level: 12, levelUp: false, status: 'missing', statusText: 'หายไป 2 วัน', streakDays: 0 },
    ],
  },
];

/** แก๊งที่โชว์ในหน้า "วันนี้" (หมวดยังไม่ตาย) */
export const todayGang = gangs.find((g) => g.id === 'office')!;

// ─── การ์ดของฉัน (grid ในหน้าโปรไฟล์) ──────────────────

export type MyCard = { id: string; day: number; text: string; withPhoto: boolean };

/** การ์ดล่าสุด เรียงใหม่ → เก่า (การ์ดแบบรูปใช้สีพื้นแทนรูปจริงไปก่อน) */
export const myCards: MyCard[] = [
  { id: 'c47', day: 47, text: 'รอดจากประชุมที่ควรเป็นแค่อีเมล', withPhoto: false },
  { id: 'c46', day: 46, text: 'วิ่งหนีหมาได้ 5 กม.', withPhoto: true },
  { id: 'c45', day: 45, text: 'รอดจากวันจันทร์แบบหวุดหวิด', withPhoto: false },
  { id: 'c44', day: 44, text: 'รอดเพราะกาแฟแก้วที่ 3', withPhoto: true },
  { id: 'c43', day: 43, text: 'รอดจากแชตกลุ่มตอนตีหนึ่ง', withPhoto: false },
  { id: 'c42', day: 42, text: 'ตื่นทันรถตู้ครั้งแรก', withPhoto: true },
];

// ─── Badge (M5-2 จะคำนวณจริง) ──────────────────────────

export type Badge = { id: string; mark: string; name: string; earned: boolean };

export const badges: Badge[] = [
  { id: 'monday10', mark: 'x10', name: 'รอดวันจันทร์ 10 ครั้ง', earned: true },
  { id: 'days30', mark: '30', name: 'รอดครบ 30 วัน', earned: true },
  { id: 'exam', mark: 'สอบ', name: 'รอดช่วงสอบ', earned: true },
  { id: 'days100', mark: '100', name: 'รอดครบ 100 วัน', earned: false },
  { id: 'songkran', mark: 'น้ำ', name: 'รอดสงกรานต์', earned: false },
  { id: 'broke', mark: '฿0', name: 'รอดเงินเดือนหมด', earned: false },
];

// ─── ค่าตั้งค่า (M2-1 จะย้ายไปเก็บใน store) ────────────

export const defaultSettings = {
  remindTime: '08:00', // เวลาเตือนให้กดรอด (M2-6)
  notifyFriendMissing: true, // แจ้งเมื่อเพื่อนในแก๊งหายไป
  allowRoast: true, // ยอมให้เพื่อนแซวฉันได้
  linkedAccount: 'LINE',
  statusVisibility: 'เฉพาะแก๊ง',
  emergencyContacts: 1,
};

// ─── เลเวลอัป (M2-5 จะเปิดหน้านี้อัตโนมัติเมื่อ XP ถึง) ──

export const levelUpMock = {
  fromLevel: 23,
  toLevel: 24,
  rewards: [
    { id: 'frame', kind: 'frame' as const, label: 'กรอบโปรไฟล์ "นักเอาตัวรอด"' },
    { id: 'theme', kind: 'theme' as const, label: 'ธีมการ์ดใหม่ "ส้มอิฐ"', color: '#FF7A59' },
  ],
};

// ─── ของขาย (M6) ───────────────────────────────────────

export const featuredPack = { title: 'ธีมการ์ด "ออฟฟิศซินโดรม"', subtitle: 'ข้อความใหม่ 30 แบบ', price: '฿29' };

// ─── ประวัติการกดรอด (หน้า Streak มุมมองเดือน) ─────────────
// สร้างจากวันนี้ทุกครั้ง: เดือนก่อน + เดือนนี้ (ถึงวันนี้) ใช้วันที่พลาดแบบเดียวกับ design/Streak.dc.html
// M2-1/M2-2 จะเปลี่ยนเป็นประวัติจริงจาก store — type เดียวกัน (CheckInHistory)

const mockToday = bangkokToday();
const mockPrevMonth = addMonths(mockToday.year, mockToday.month, -1);

/** วันที่เริ่มใช้แอป — มุมมองเดือนย้อนได้ถึงเดือนนี้ */
export const joinedAt: CalendarDay = { year: mockPrevMonth.year, month: mockPrevMonth.month, day: 1 };

const MOCK_MISSED_DAYS: Record<GangCategory, number[]> = {
  alive: [],
  run: [3, 9, 10, 17, 24],
  wake: [1, 2, 8, 14, 15, 21, 22, 28, 29],
};
const MOCK_DONE_TODAY: Record<GangCategory, boolean> = { alive: true, run: false, wake: true };

function makeMockHistory(): CheckInHistory {
  const history: CheckInHistory = {};
  const months = [mockPrevMonth, { year: mockToday.year, month: mockToday.month }];
  for (const category of ['alive', 'run', 'wake'] as GangCategory[]) {
    const days: string[] = [];
    for (const m of months) {
      const isThisMonth = m.year === mockToday.year && m.month === mockToday.month;
      const lastDay = isThisMonth ? mockToday.day : daysInMonth(m.year, m.month);
      for (let day = 1; day <= lastDay; day++) {
        const isToday = isThisMonth && day === mockToday.day;
        const hit = isToday ? MOCK_DONE_TODAY[category] : !MOCK_MISSED_DAYS[category].includes(day);
        if (hit) days.push(toISODate({ year: m.year, month: m.month, day }));
      }
    }
    history[category] = days;
  }
  return history;
}

/** วันที่กดรอดแยกตามหมวด (ข้อมูลจำลอง) */
export const checkInHistory: CheckInHistory = makeMockHistory();

// ─── อันดับรายสัปดาห์ (หน้าแรงก์) ──────────────────────

export type BoardEntry = {
  id: string;
  name: string;
  initial: string;
  photoColor: string;
  level: number;
  xpWeek: number;
  isMe?: boolean;
};

export type BoardTab = { id: string; label: string; entries: BoardEntry[] };

const boardMe: BoardEntry = { id: 'boss', name: 'คุณ (บอส)', initial: 'บ', photoColor: '#3E6B8C', level: 23, xpWeek: 385, isMe: true };
const boardMint: BoardEntry = { id: 'mint', name: 'มิ้นท์', initial: 'ม', photoColor: '#6B4E8C', level: 32, xpWeek: 420 };

/** เรียงจาก XP สัปดาห์นี้มากไปน้อยแล้ว (ตามดีไซน์) */
export const weeklyBoards: BoardTab[] = [
  {
    id: 'run',
    label: 'แก๊งวิ่ง',
    entries: [
      boardMint,
      boardMe,
      { id: 'ploy', name: 'พลอย', initial: 'พ', photoColor: '#8C4E62', level: 18, xpWeek: 340 },
      { id: 'jay', name: 'เจ', initial: 'จ', photoColor: '#8C7A4E', level: 14, xpWeek: 210 },
      { id: 'golf', name: 'กอล์ฟ', initial: 'ก', photoColor: '#4E8C6B', level: 9, xpWeek: 190 },
    ],
  },
  {
    id: 'office',
    label: 'แก๊งออฟฟิศ',
    entries: [
      boardMe,
      { id: 'noon', name: 'นุ่น', initial: 'น', photoColor: '#8C5A4E', level: 27, xpWeek: 350 },
      { id: 'ton', name: 'ต้น', initial: 'ต', photoColor: '#5A5A66', level: 12, xpWeek: 260 },
      { id: 'bank', name: 'แบงก์', initial: 'แ', photoColor: '#4E6B8C', level: 16, xpWeek: 240 },
      { id: 'fon', name: 'ฝน', initial: 'ฝ', photoColor: '#7A4E8C', level: 11, xpWeek: 200 },
    ],
  },
  {
    id: 'all',
    label: 'เพื่อนทั้งหมด',
    entries: [
      boardMint,
      boardMe,
      { id: 'noon', name: 'นุ่น', initial: 'น', photoColor: '#8C5A4E', level: 27, xpWeek: 350 },
      { id: 'ploy', name: 'พลอย', initial: 'พ', photoColor: '#8C4E62', level: 18, xpWeek: 340 },
      { id: 'ton', name: 'ต้น', initial: 'ต', photoColor: '#5A5A66', level: 12, xpWeek: 260 },
    ],
  },
];
