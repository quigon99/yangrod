// ข้อมูลจำลองสำหรับ Milestone 1 — จะเปลี่ยนเป็นข้อมูลจริงใน M2/M3

export type MemberStatus = 'done' | 'waiting' | 'missing';
export type GangCategory = 'alive' | 'run'; // ยังไม่ตาย / วิ่ง-ออกกำลัง (ตื่นเช้าจะเพิ่มทีหลัง)
export type RoastLevel = 'polite' | 'funny' | 'savage';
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
