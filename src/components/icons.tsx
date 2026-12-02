import Svg, { Circle, Path, Rect } from 'react-native-svg';

// ไอคอนเส้น (stroke) จากไฟล์ design — ห้ามใช้ emoji แทนไอคอน
type IconProps = { size?: number; color: string; strokeWidth?: number };

function Base({ size = 24, color, strokeWidth = 2, children }: IconProps & { children: React.ReactNode }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round">
      {children}
    </Svg>
  );
}

/** เส้นชีพจร (ECG) — แท็บวันนี้ / ปุ่มยังไม่ตาย */
export function PulseIcon(p: IconProps) {
  return (
    <Base {...p}>
      <Path d="M3 12h4l2-5 4 10 2-5h6" />
    </Base>
  );
}

/** คนสองคน — แท็บแก๊ง */
export function GangIcon(p: IconProps) {
  return (
    <Base {...p}>
      <Circle cx="9" cy="8" r="3.5" />
      <Path d="M2.5 20c.5-3.5 3.2-5.5 6.5-5.5s6 2 6.5 5.5" />
      <Circle cx="17" cy="9" r="2.5" />
      <Path d="M16.5 14.6c2.6.3 4.4 2 5 5.4" />
    </Base>
  );
}

/** โล่ — แรงก์ / เลเวล */
export function ShieldIcon(p: IconProps) {
  return (
    <Base {...p}>
      <Path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z" />
    </Base>
  );
}

/** ไฟ — streak */
export function FlameIcon(p: IconProps) {
  return (
    <Base {...p}>
      <Path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 .3 2 1.5 3 2.5 3 0-3-1-5 0-8z" />
    </Base>
  );
}

/** คนวิ่ง — หมวดวิ่ง/ออกกำลัง */
export function RunIcon(p: IconProps) {
  return (
    <Base {...p}>
      <Circle cx="14" cy="4.5" r="2" />
      <Path d="M8 21l3-6 3 2v5M6 12l3-4 4 1 3 4 3 1" />
    </Base>
  );
}

/** พระอาทิตย์ขึ้น — หมวดตื่นเช้า */
export function WakeIcon(p: IconProps) {
  return (
    <Base {...p}>
      <Path d="M12 3v2M5.6 5.6l1.4 1.4M3 12h2M19 12h2M17 7l1.4-1.4M7 16a5 5 0 0 1 10 0M3 20h18" />
    </Base>
  );
}

/** ลูกเต๋า — สุ่มชื่อ */
export function DiceIcon(p: IconProps) {
  return (
    <Base {...p}>
      <Rect x="3" y="3" width="18" height="18" rx="4" />
      <Circle cx="8" cy="8" r="1.3" fill={p.color} />
      <Circle cx="16" cy="8" r="1.3" fill={p.color} />
      <Circle cx="12" cy="12" r="1.3" fill={p.color} />
      <Circle cx="8" cy="16" r="1.3" fill={p.color} />
      <Circle cx="16" cy="16" r="1.3" fill={p.color} />
    </Base>
  );
}

/** แม่กุญแจ — ฟีเจอร์ Pro */
export function LockIcon(p: IconProps) {
  return (
    <Base {...p}>
      <Rect x="5" y="11" width="14" height="9" rx="2" />
      <Path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </Base>
  );
}

/** แถบเลื่อน — ปุ่มตั้งค่า */
export function SettingsIcon(p: IconProps) {
  return (
    <Base {...p}>
      <Path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
      <Circle cx="16" cy="7" r="2" />
      <Circle cx="10" cy="17" r="2" />
    </Base>
  );
}

/** ลูกศรไปต่อ — แถวเมนูที่กดเข้าไปได้ */
export function ChevronRightIcon(p: IconProps) {
  return (
    <Base {...p}>
      <Path d="M9 5l7 7-7 7" />
    </Base>
  );
}

/** ลูกศรย้อนกลับ */
export function ChevronLeftIcon(p: IconProps) {
  return (
    <Base {...p}>
      <Path d="M15 5l-7 7 7 7" />
    </Base>
  );
}

/** กล้อง — ถ่ายรูป */
export function CameraIcon(p: IconProps) {
  return (
    <Base {...p}>
      <Path d="M4 8h3l2-3h6l2 3h3v11H4z" />
      <Circle cx="12" cy="13" r="3.5" />
    </Base>
  );
}

/** รูปภาพ — อัลบั้ม */
export function AlbumIcon(p: IconProps) {
  return (
    <Base {...p}>
      <Rect x="3" y="4" width="18" height="16" rx="2" />
      <Circle cx="9" cy="10" r="2" />
      <Path d="M21 16l-5-5-9 9" />
    </Base>
  );
}

/** ลูกศรไขว้ — สุ่ม */
export function ShuffleIcon(p: IconProps) {
  return (
    <Base {...p}>
      <Path d="M16 3h5v5" />
      <Path d="M4 20 21 3" />
      <Path d="M21 16v5h-5" />
      <Path d="M15 15l6 6" />
      <Path d="M4 4l5 5" />
    </Base>
  );
}

/** ลูกศรลง — บันทึกรูป */
export function DownloadIcon(p: IconProps) {
  return (
    <Base {...p}>
      <Path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
    </Base>
  );
}

/** โน้ตดนตรีแบบ TikTok — ปุ่มแชร์ไป TikTok */
export function TikTokIcon(p: IconProps) {
  return (
    <Base {...p}>
      <Path d="M14 3v11.5a4 4 0 1 1-4-4" />
      <Path d="M14 3c.4 2.6 2.4 4.6 5 5" />
    </Base>
  );
}

/** กล้องมุมมน (แบบ Instagram) — ปุ่มแชร์ IG Story */
export function InstagramIcon(p: IconProps) {
  return (
    <Base {...p}>
      <Rect x={3.5} y={3.5} width={17} height={17} rx={5} />
      <Circle cx={12} cy={12} r={4} />
      <Circle cx={17.2} cy={6.8} r={0.6} />
    </Base>
  );
}

/** กรอบแชท (แบบ LINE) — ปุ่มแชร์ LINE */
export function ChatBubbleIcon(p: IconProps) {
  return (
    <Base {...p}>
      <Path d="M12 4c-5 0-9 3.1-9 7 0 3.4 3 6.2 7 6.9V21l3.6-3.1c4.6-.4 8.4-3.4 8.4-6.9 0-3.9-4-7-9-7z" />
    </Base>
  );
}

/** เครื่องหมายบวก */
export function PlusIcon(p: IconProps) {
  return (
    <Base {...p}>
      <Path d="M12 5v14M5 12h14" />
    </Base>
  );
}
