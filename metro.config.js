// Metro config ของยังรอด — ใช้ค่าเริ่มต้นของ Expo + แก้ 1 จุด
const fs = require('fs');
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

/**
 * ให้ react-native-tab-view ใช้ pager แบบ JS (PanResponderAdapter, ไฟล์ Pager.js) ทุกแพลตฟอร์ม
 * แทน Pager.ios.js / Pager.android.js ที่ใช้ react-native-pager-view (native)
 *
 * เหตุผล: pager-view 9 บน iOS (SwiftUI) วาง/เลื่อนหน้าตามความกว้าง native ของตัวเอง ส่วนเนื้อหาหน้า
 * วางโดย React Native แยกกัน → บน iPhone 16 Pro Max หน้าเลื่อนเลยแล้วค้าง (~75pt) แก้จากฝั่ง JS ไม่หาย
 * และเปลี่ยน native code ใน Expo Go ไม่ได้ — pager แบบ JS วางทุกหน้าเรียงแถวและเลื่อนด้วย
 * translateX = -index × ความกว้างหน้า จากตัวเลขเดียวกัน จึงเบี้ยวไม่ได้
 */
const defaultResolveRequest = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === './Pager' && context.originModulePath.includes('react-native-tab-view')) {
    const dir = path.dirname(context.originModulePath);
    for (const file of ['Pager.js', 'Pager.tsx']) {
      const filePath = path.join(dir, file);
      if (fs.existsSync(filePath)) return { type: 'sourceFile', filePath };
    }
  }
  return defaultResolveRequest
    ? defaultResolveRequest(context, moduleName, platform)
    : context.resolveRequest(context, moduleName, platform);
};

/**
 * Windows: Metro ล้มบ่อยด้วย EMFILE (เปิดไฟล์พร้อมกันเกินที่ระบบยอม) ตอน bundle หลายหน้าพร้อมกัน
 * (เว็บ + iPhone) — จำกัด worker ให้น้อยลงเพื่อลดไฟล์ที่เปิดพร้อมกัน (เครื่องนี้มี 10 คอร์ ค่าเริ่มต้นใช้เกือบหมด)
 */
config.maxWorkers = 4;

module.exports = config;
