import { formatTime, parseTime, planReminders, REMINDER_DAYS, REMINDER_MESSAGES, reminderInstant, reminderMessage } from '@/lib/reminders';

describe('แจ้งเตือนในเครื่อง', () => {
  it('เวลาเตือนคิดตามเวลาไทย (08:00 ไทย = 01:00 UTC)', () => {
    expect(reminderInstant('2026-12-02', '08:00').toISOString()).toBe('2026-12-02T01:00:00.000Z');
    expect(reminderInstant('2026-12-02', '06:30').toISOString()).toBe('2026-12-01T23:30:00.000Z');
  });

  it('อ่าน/เขียนเวลา และรูปแบบผิด = 08:00', () => {
    expect(parseTime('7:05')).toEqual({ hour: 7, minute: 5 });
    expect(parseTime('25:00')).toEqual({ hour: 8, minute: 0 });
    expect(parseTime('abc')).toEqual({ hour: 8, minute: 0 });
    expect(formatTime(7, 5)).toBe('07:05');
  });

  // 2026-12-02 06:00 เวลาไทย
  const now = new Date('2026-12-01T23:00:00Z');
  const base = { now, today: '2026-12-02', time: '08:00', enabled: true, checkedInToday: false };

  it('ยังไม่กดรอด ยังไม่ถึงเวลา → เตือนวันนี้ + วันถัด ๆ ไปรวม 14 วัน', () => {
    const plan = planReminders(base);
    expect(plan).toHaveLength(REMINDER_DAYS);
    expect(plan[0].date).toBe('2026-12-02');
    expect(plan[1].date).toBe('2026-12-03');
  });

  it('กดรอดแล้ววันนี้ → ไม่เตือนวันนี้ เริ่มพรุ่งนี้', () => {
    const plan = planReminders({ ...base, checkedInToday: true });
    expect(plan[0].date).toBe('2026-12-03');
    expect(plan).toHaveLength(REMINDER_DAYS - 1);
  });

  it('เลยเวลาเตือนของวันนี้แล้ว → เริ่มพรุ่งนี้', () => {
    const plan = planReminders({ ...base, time: '05:00' });
    expect(plan[0].date).toBe('2026-12-03');
  });

  it('ปิดการเตือน → ไม่ตั้งเลย', () => {
    expect(planReminders({ ...base, enabled: false })).toEqual([]);
  });

  it('ข้อความสุ่มจากชุดแนวสนุก และวันเดิมได้ข้อความเดิม', () => {
    expect(REMINDER_MESSAGES).toContain(reminderMessage('2026-12-02'));
    expect(reminderMessage('2026-12-02')).toBe(reminderMessage('2026-12-02'));
    const bodies = new Set(planReminders(base).map((r) => r.body));
    expect(bodies.size).toBeGreaterThan(1);
  });
});
