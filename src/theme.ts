// Design tokens ของ "ยังรอด" (ดู CLAUDE.md) — โหมดมืดอย่างเดียว

export const colors = {
  bg: '#0E0E10',
  surface: '#1C1C21',
  surface2: '#16161A',
  border: '#2A2A31',
  borderStrong: '#33333B',
  text: '#F4F4F0',
  textMuted: '#A1A1A6',
  textDim: '#8E8E96',
  lime: '#C6F432', // สีหลัก / ปุ่มหลัก / สถานะรอดแล้ว
  limeDeep: '#1C2410',
  coral: '#FF7A59', // เตือน / เพื่อนหาย / มุกแซว
  coralDeep: '#2B1812',
  line: '#06C755',
  facebook: '#1565D8',
} as const;

export const radius = { sm: 12, md: 16, lg: 20, xl: 24, pill: 999 } as const;

// ฟอนต์ Prompt แต่ละน้ำหนักเป็นคนละ family ใน React Native
export const fonts = {
  regular: 'Prompt_400Regular',
  medium: 'Prompt_500Medium',
  semibold: 'Prompt_600SemiBold',
  bold: 'Prompt_700Bold',
  extrabold: 'Prompt_800ExtraBold',
} as const;

export type FontWeight = keyof typeof fonts;
