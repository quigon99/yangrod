import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { CheckMark } from '@/components/celebration';
import { Pop } from '@/components/motion';
import { recentWeek, todayISO, type WeekDayState } from '@/lib/checkin';
import { useAppStore, useStreaks } from '@/store/app-store';
import { colors } from '@/theme';
import { recentThaiDayShortNames } from '@/utils/thai-date';

// แถวจุด 7 วันล่าสุด (เก่า → วันนี้) จากประวัติกดรอดจริง — ใช้ในหน้าวันนี้และหน้าสะสม
// รอดแล้ว = วงเต็ม · วันนี้ยังไม่กด = วงประ · พลาด = วงแดงเข้ม · ก่อนเริ่มใช้ = วงขอบจาง

const DAY_LABEL: Record<WeekDayState, string> = {
  done: 'รอดแล้ว',
  frozen: 'ใช้บัตรตุยฟรีแล้ว',
  today: 'วันนี้ ยังไม่ได้กด',
  missed: 'พลาด',
  before: 'ยังไม่ได้เริ่มใช้',
};

type Props = {
  /** ขนาดวง (pt) — หน้าสะสมใช้ 32 */
  size?: number;
  /** โหมดฉลอง: วันนี้เริ่มเป็นวงประ แล้วเด้งเป็นวงเต็มมีเครื่องหมายถูกหลัง delay (ms) */
  celebrateDelay?: number;
};

export function WeekStrip({ size = 32, celebrateDelay }: Props) {
  const checkIns = useAppStore((s) => s.checkIns);
  const joinedAt = useAppStore((s) => s.profile.joinedAt);
  const labels = recentThaiDayShortNames(7);
  const { frozenDays } = useStreaks();
  const week = recentWeek(checkIns, todayISO(), joinedAt, frozenDays).map((d, i) => ({ label: labels[i], status: d.status }));
  const dot = { width: size, height: size, borderRadius: size / 2 };

  return (
    <View style={styles.week}>
      {week.map((d, i) => {
        const popToday = celebrateDelay !== undefined && i === 6 && d.status === 'done';
        return (
          <View key={i} style={styles.day} accessibilityLabel={`${d.label} ${DAY_LABEL[d.status]}`}>
            {popToday ? (
              <Pop delay={i * 50} style={[dot, styles.today]}>
                <Pop delay={celebrateDelay} from={0.3} style={[styles.fill, { borderRadius: size / 2 }, styles.done]}>
                  <CheckMark size={size / 2} />
                </Pop>
              </Pop>
            ) : (
              <Pop delay={i * 50} style={[dot, styles[d.status]]}>
                {null}
              </Pop>
            )}
            <AppText size={12} color={colors.textMuted}>{d.label}</AppText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  week: { flexDirection: 'row', gap: 6 },
  day: { flex: 1, alignItems: 'center', gap: 6 },
  done: { backgroundColor: colors.lime },
  today: { borderWidth: 2, borderStyle: 'dashed', borderColor: colors.lime },
  // ใช้บัตรตุยฟรี: วงฟ้าเข้ม ขอบฟ้า (streak ไม่ขาด)
  frozen: { backgroundColor: '#14273A', borderWidth: 2, borderColor: '#7CC4FF' },
  missed: { backgroundColor: '#5A2A1E' },
  before: { borderWidth: 1.5, borderColor: '#2A2A31' },
  // วงเต็มที่เด้งทับวงประ "วันนี้" (โหมดฉลอง) — เลยขอบ 2 ให้ทับพอดี
  fill: { position: 'absolute', top: -2, left: -2, right: -2, bottom: -2, alignItems: 'center', justifyContent: 'center' },
});
