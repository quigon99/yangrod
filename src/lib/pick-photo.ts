import Constants, { ExecutionEnvironment } from 'expo-constants';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Alert, Linking, Platform } from 'react-native';

// เลือกรูปสำหรับการ์ด: เปิดกล้องหรืออัลบั้ม → ครอปเป็นแนวตั้ง 5:8 → คืน uri ของรูปที่ครอปแล้ว
// คืน null ถ้าผู้ใช้กดยกเลิก หรือไม่ได้ให้สิทธิ์ (การ์ดจะอยู่แบบเดิม)

export type PhotoSource = 'camera' | 'library';

// 5:8 = สัดส่วนเดียวกับการ์ด (300×480 ใน day-card.tsx) รูปจึงพอดีการ์ด ไม่ถูกตัดซ้ำตอนแสดง
const ASPECT_W = 5;
const ASPECT_H = 8;
const OUTPUT_WIDTH = 1080; // ได้รูป 1080×1728 พอสำหรับ IG Story โดยไฟล์ไม่ใหญ่เกิน

const pickerOptions: ImagePicker.ImagePickerOptions = {
  mediaTypes: 'images',
  quality: 1,
  // iOS: กรอบครอปของระบบเป็นสี่เหลี่ยมจัตุรัสเสมอ เลยไม่เปิด แล้วครอป 5:8 เองด้านล่าง
  // Android: ให้ผู้ใช้ลากกรอบ 5:8 เองได้
  allowsEditing: Platform.OS === 'android',
  aspect: [ASPECT_W, ASPECT_H],
};

export async function pickCardPhoto(source: PhotoSource): Promise<string | null> {
  let result: ImagePicker.ImagePickerResult;
  try {
    if (source === 'camera') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        showPermissionHelp('camera');
        return null;
      }
    }
    // อัลบั้ม: iOS 11+ ใช้ตัวเลือกรูปของระบบที่ไม่ต้องขอสิทธิ์ก่อน
    result =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync(pickerOptions)
        : await ImagePicker.launchImageLibraryAsync(pickerOptions);
  } catch {
    // บางเครื่องโยน error แทนการคืนค่า "ไม่ได้รับสิทธิ์"
    showPermissionHelp(source);
    return null;
  }

  if (result.canceled || !result.assets?.length) return null; // กดยกเลิก → การ์ดอยู่แบบเดิม ไม่ต้องเตือน

  const asset = result.assets[0];
  try {
    return await cropToPortrait(asset.uri, asset.width, asset.height);
  } catch {
    Alert.alert('ใส่รูปไม่สำเร็จ', 'ลองเลือกรูปใหม่อีกครั้งนะ');
    return null;
  }
}

/** ครอปตรงกลางให้เป็น 5:8 แล้วย่อกว้าง 1080px */
async function cropToPortrait(uri: string, width: number, height: number): Promise<string> {
  const target = ASPECT_W / ASPECT_H;
  let cropW = width;
  let cropH = height;
  if (width / height > target) cropW = Math.round(height * target); // รูปกว้างไป → ตัดซ้ายขวา
  else cropH = Math.round(width / target); // รูปสูงไป → ตัดบนล่าง

  const ctx = ImageManipulator.manipulate(uri).crop({
    originX: Math.round((width - cropW) / 2),
    originY: Math.round((height - cropH) / 2),
    width: cropW,
    height: cropH,
  });
  if (cropW > OUTPUT_WIDTH) ctx.resize({ width: OUTPUT_WIDTH, height: Math.round((OUTPUT_WIDTH * ASPECT_H) / ASPECT_W) });

  const image = await ctx.renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.85 });
  return saved.uri;
}

/** บอกวิธีเปิดสิทธิ์ใน Settings พร้อมปุ่มลัด */
function showPermissionHelp(source: PhotoSource) {
  // ใน Expo Go สิทธิ์อยู่ใต้แอป "Expo Go" ไม่ใช่แอปของเรา
  const appName =
    Constants.executionEnvironment === ExecutionEnvironment.StoreClient
      ? 'Expo Go'
      : (Constants.expoConfig?.name ?? 'ยังรอด');
  const what = source === 'camera' ? 'กล้อง' : 'รูปภาพ';
  const setting = source === 'camera' ? 'เปิดสวิตช์ "กล้อง" (Camera)' : 'เลือก "รูปภาพ" (Photos) แล้วเลือก "รูปภาพทั้งหมด"';

  Alert.alert(
    `ยังใช้${what}ไม่ได้`,
    `แอปยังไม่ได้รับสิทธิ์เข้าถึง${what}\n\nเปิดได้ที่ แอป Settings → ${appName} → ${setting} แล้วกลับมากดใหม่อีกครั้ง`,
    [
      { text: 'ไว้ทีหลัง', style: 'cancel' },
      { text: 'เปิด Settings', onPress: () => Linking.openSettings() },
    ],
  );
}
