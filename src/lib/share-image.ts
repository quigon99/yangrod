// ขนาด/ตำแหน่งของภาพแชร์การ์ด — ฟังก์ชันล้วน (ไม่แตะ native) จึงทดสอบด้วย jest ได้
// ตัวที่ถ่ายภาพจริงอยู่ใน components/share-canvas.tsx (renderShareImage)
//
// - '5:8'  = การ์ดเปล่า 1080×1728 (ใช้กับ IG/LINE/บันทึกรูป และ TikTok Share Kit ใน v1.1)
// - '9:16' = เต็มจอแนวตั้ง 1080×1920 สำหรับ TikTok/Story: การ์ดอยู่กลาง พื้นหลังสีเดียวกับการ์ด
//            + โลโก้ "ยังรอด" เล็ก ๆ ด้านล่าง (กันขอบดำเวลา TikTok ขยายภาพเต็มจอ)

export type ShareFormat = '5:8' | '9:16';

/** ขนาดภาพผลลัพธ์ (พิกเซล) */
export const SHARE_PIXELS: Record<ShareFormat, { width: number; height: number }> = {
  '5:8': { width: 1080, height: 1728 },
  '9:16': { width: 1080, height: 1920 },
};

/** กว้างของผืนวาด (pt) — วาดที่ขนาดนี้แล้วถ่ายภาพขยายเป็นพิกเซลตาม SHARE_PIXELS */
export const CANVAS_WIDTH = 360;

/** ขนาดผืนวาด (pt) ของแต่ละรูปแบบ (สัดส่วนเดียวกับภาพผลลัพธ์) */
export function canvasSize(format: ShareFormat): { width: number; height: number } {
  const px = SHARE_PIXELS[format];
  return { width: CANVAS_WIDTH, height: (CANVAS_WIDTH * px.height) / px.width };
}

/**
 * ตำแหน่งการ์ด 5:8 ในผืน 9:16 — การ์ดกว้าง 80% อยู่กลาง ยกขึ้นเล็กน้อยเพื่อเว้นที่ให้โลโก้ด้านล่าง
 * (ค่าเป็น pt บนผืนวาด)
 */
export function storyLayout(): { cardWidth: number; cardHeight: number; cardTop: number; logoBottom: number } {
  const { width, height } = canvasSize('9:16');
  const cardWidth = Math.round(width * 0.8);
  const cardHeight = (cardWidth * 8) / 5;
  const lift = 16;
  return { cardWidth, cardHeight, cardTop: (height - cardHeight) / 2 - lift, logoBottom: 40 };
}

/**
 * ค่า width/height ที่ส่งให้ captureRef ของ react-native-view-shot เพื่อให้ได้พิกเซลตาม SHARE_PIXELS
 * iOS: ตัวเลขเป็น pt แล้วคูณ scale ของเครื่องเอง → หารด้วย pixelRatio ก่อน · Android: เป็นพิกเซลตรง ๆ
 */
export function captureOptionsSize(format: ShareFormat, os: string, pixelRatio: number): { width: number; height: number } {
  const px = SHARE_PIXELS[format];
  if (os === 'ios') return { width: px.width / pixelRatio, height: px.height / pixelRatio };
  return { ...px };
}
