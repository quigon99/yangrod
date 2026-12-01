import { Asset, requestPermissionsAsync } from 'expo-media-library';
import * as Sharing from 'expo-sharing';

// แชร์/เซฟภาพการ์ด (ภาพมาจาก ShareCanvas.renderShareImage)
// ยังไม่ใช้ TikTok SDK (ต้องรอแอปขึ้นสโตร์ — ดู CLAUDE.md "ค้างไว้ทำทีหลัง") → ใช้ share sheet ของระบบให้ผู้ใช้เลือกแอปเอง

/** เปิด share sheet ของระบบ · false = เครื่องนี้แชร์ไฟล์ไม่ได้ (เช่น เว็บบางเบราว์เซอร์) */
export async function openShareSheet(uri: string, dialogTitle: string): Promise<boolean> {
  if (!(await Sharing.isAvailableAsync())) return false;
  await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle });
  return true;
}

/**
 * เซฟลงอัลบั้มรูป — ขอสิทธิ์ "เพิ่มรูปอย่างเดียว" ตอนกดเท่านั้น
 * 'denied' = ผู้ใช้ไม่ให้สิทธิ์
 */
export async function saveToAlbum(uri: string): Promise<'saved' | 'denied'> {
  const permission = await requestPermissionsAsync(true);
  if (!permission.granted) return 'denied';
  await Asset.create(uri);
  return 'saved';
}
