// ข้อมูลจำลองสำหรับ Milestone 1 — จะเปลี่ยนเป็นข้อมูลจริงใน M2/M3

export type MemberStatus = 'done' | 'waiting' | 'missing';

export const me = {
  displayName: 'บอส',
  initial: 'บ',
  avatarColor: '#3E6B8C',
  level: 23,
  streak: 47,
  hasLevelUp: true, // โชว์ป้าย "UP" บนแท็บโปรไฟล์
  hoursLeftToCheckIn: 14,
};

export const todayGang = {
  name: 'แก๊งออฟฟิศ',
  members: [
    { id: '1', initial: 'ม', status: 'done' },
    { id: '2', initial: 'บ', status: 'done' },
    { id: '3', initial: 'พ', status: 'done' },
    { id: '4', initial: 'ก', status: 'done' },
    { id: '5', initial: 'จ', status: 'waiting' },
    { id: '6', initial: 'ต', status: 'missing' },
  ] as { id: string; initial: string; status: MemberStatus }[],
  alert: 'ต้น ไม่ได้กดมา 2 วันแล้ว — ไปทักหน่อย',
};
