import { canvasSize, captureOptionsSize, SHARE_PIXELS, storyLayout } from '@/lib/share-image';

describe('share image sizes', () => {
  it('ผืนวาดคงสัดส่วนเดียวกับภาพผลลัพธ์', () => {
    expect(canvasSize('5:8')).toEqual({ width: 360, height: 576 });
    expect(canvasSize('9:16')).toEqual({ width: 360, height: 640 });
  });

  it('การ์ด 5:8 อยู่กลางผืน 9:16 ไม่ล้นขอบ และไม่ทับโลโก้ด้านล่าง', () => {
    const { width, height } = canvasSize('9:16');
    const l = storyLayout();
    expect(l.cardHeight / l.cardWidth).toBeCloseTo(8 / 5);
    expect(l.cardWidth).toBeLessThan(width);
    expect(l.cardTop).toBeGreaterThan(0);
    const logoTop = height - l.logoBottom - 24; // โลโก้สูงราว 24pt
    expect(l.cardTop + l.cardHeight).toBeLessThan(logoTop);
  });

  it('iOS หารด้วย pixel ratio · Android ใช้พิกเซลตรง ๆ → ได้ 1080×1920 พอดี', () => {
    const ios = captureOptionsSize('9:16', 'ios', 3);
    expect(ios.width * 3).toBe(SHARE_PIXELS['9:16'].width);
    expect(ios.height * 3).toBe(SHARE_PIXELS['9:16'].height);
    expect(captureOptionsSize('9:16', 'android', 2.75)).toEqual({ width: 1080, height: 1920 });
    expect(captureOptionsSize('5:8', 'android', 3)).toEqual({ width: 1080, height: 1728 });
  });
});
