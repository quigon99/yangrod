import { celebrationParams, parseCelebration } from '@/lib/celebration';
import { applyCheckIn } from '@/lib/checkin';

describe('celebration params', () => {
  it('ผลกดรอด → params → อ่านกลับได้ค่าเดิม', () => {
    const { result } = applyCheckIn(
      {
        progress: { level: 3, xp: 380, xpWeek: 0, xpWeekOf: null },
        streak: { current: 4, best: 9, lastCheckIn: '2026-11-30' },
        checkIns: { alive: ['2026-11-30'] },
      },
      'alive',
      new Date('2026-12-01T05:00:00Z'),
    );
    if (result.status !== 'ok') throw new Error('ต้องกดได้');
    const parsed = parseCelebration(celebrationParams(result, 'alive'));
    expect(parsed).toEqual({
      category: 'alive',
      fromStreak: result.fromStreak,
      streak: result.streak,
      baseXp: result.baseXp,
      bonus: result.bonus,
      fromLevel: result.fromLevel,
      level: result.level,
      fromXp: result.fromXp,
      xp: result.xp,
    });
  });

  it('ไม่มี celebrate=1 หรือค่าไม่ครบ → null (หน้าสะสมปกติ)', () => {
    expect(parseCelebration({})).toBeNull();
    expect(parseCelebration({ streak: '5' })).toBeNull();
    expect(parseCelebration({ celebrate: '1', streak: '5' })).toBeNull();
    expect(
      parseCelebration({
        celebrate: '1', category: 'alive', fromStreak: '1', streak: 'x', baseXp: '10', bonus: '0',
        fromLevel: '1', level: '1', fromXp: '0', xp: '10',
      }),
    ).toBeNull();
  });
});
