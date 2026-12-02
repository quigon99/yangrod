import { appleDisplayName } from '@/lib/apple-name';

describe('ชื่อจาก Apple', () => {
  it('ใช้ชื่อเล่นก่อน แล้วชื่อจริง แล้วนามสกุล', () => {
    expect(appleDisplayName({ nickname: 'โต้', givenName: 'Tossapon', familyName: 'S' })).toBe('โต้');
    expect(appleDisplayName({ nickname: ' ', givenName: ' Tossapon ' })).toBe('Tossapon');
    expect(appleDisplayName({ givenName: null, familyName: 'S' })).toBe('S');
  });

  it('ล็อกอินครั้งถัดไป Apple ไม่ส่งชื่อ = ว่าง', () => {
    expect(appleDisplayName(null)).toBe('');
    expect(appleDisplayName({ givenName: null, familyName: null, nickname: null })).toBe('');
  });

  it('ยาวเกิน 30 ตัวถูกตัด', () => {
    expect(appleDisplayName({ givenName: 'a'.repeat(50) })).toHaveLength(30);
  });
});
