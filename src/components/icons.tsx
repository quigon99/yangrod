import Svg, { Circle, Path } from 'react-native-svg';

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

/** เครื่องหมายบวก */
export function PlusIcon(p: IconProps) {
  return (
    <Base {...p}>
      <Path d="M12 5v14M5 12h14" />
    </Base>
  );
}
