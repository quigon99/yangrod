import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { AppText } from '@/components/app-text';
import { CATEGORY_COLOR } from '@/components/category-icon';
import { ChevronLeftIcon, ChevronRightIcon } from '@/components/icons';
import { Pop } from '@/components/motion';
import { categoryShortNames, type GangCategory } from '@/data/content';
import { buildMonth, GRID_COLUMNS, type CheckInHistory, type DayStatus } from '@/lib/history';
import { colors } from '@/theme';
import { addMonths, monthsBetween, thaiMonthYear, type CalendarDay } from '@/utils/thai-date';

// มุมมองรายเดือนของหน้า Streak ตาม design/Streak.dc.html
// แต่ละหมวด 1 แถว × 31 ช่อง (วันที่ 1–31) — ช่องเด้งไล่ตามวัน (Pop เคารพ Reduce Motion อยู่แล้ว)

const MISSED_COLOR = '#5A2A1E'; // ไม่ได้ตอบ (ส้มอิฐเข้ม)
const TUI_COLOR = 'rgba(255,122,89,0.35)'; // ตอบตุย (ส้มจาง)
const FROZEN_BG = '#14273A'; // ใช้บัตรตุยฟรี (สีเดียวกับแถว 7 วัน)
const FROZEN_BORDER = '#7CC4FF';
const MUTED_BORDER = colors.border; // #2A2A31
const DISABLED_ICON = '#55555E';
const AXIS_DAYS = [1, 5, 10, 15, 20, 25, 30];
const CELL_HEIGHT = 18;
const CELL_GAP = 2;

/** หน้าตาช่อง 1 ช่องตามสถานะ */
function cellStyle(status: DayStatus, color: string): ViewStyle {
  switch (status) {
    case 'done':
      return { backgroundColor: color };
    case 'missed':
      return { backgroundColor: MISSED_COLOR };
    case 'tui':
      return { backgroundColor: TUI_COLOR };
    case 'frozen':
      return { backgroundColor: FROZEN_BG, borderWidth: 1, borderColor: FROZEN_BORDER };
    case 'today':
      return { borderWidth: 1.5, borderColor: colors.text };
    case 'todayDone':
      return { backgroundColor: color, borderWidth: 1.5, borderColor: colors.text };
    case 'future':
    case 'beforeJoin':
      return { borderWidth: 1, borderColor: MUTED_BORDER };
    case 'outOfMonth':
      return {};
  }
}

type Props = {
  history: CheckInHistory;
  today: CalendarDay;
  /** วันที่สมัคร — ย้อนดูได้ถึงเดือนนี้ */
  joined: CalendarDay;
  /** วันที่ตอบ "ตุย" แยกตามหมวด */
  tui?: CheckInHistory;
  /** วันที่ใช้บัตรตุยฟรี */
  frozenDays?: string[];
  /** โหมดฉลองหลังกดรอด: ช่อง "วันนี้" ของหมวดนี้เริ่มเป็นกรอบว่าง แล้วเด้งเป็นสีหลัง delay (ms) */
  celebrate?: { category: GangCategory; delay: number };
};

export function MonthGrid({ history, today, joined, tui, frozenDays, celebrate }: Props) {
  // 0 = เดือนนี้, -1 = เดือนก่อน, ... (ห้ามเกินเดือนนี้ และห้ามย้อนก่อนเดือนที่สมัคร)
  const [offset, setOffset] = useState(0);
  const minOffset = -Math.max(0, monthsBetween(joined, today));
  const { year, month } = addMonths(today.year, today.month, offset);
  const canPrev = offset > minOffset;
  const canNext = offset < 0;

  const summary = buildMonth({ history, year, month, today, joined, tui, frozenDays });

  const go = (delta: number) => {
    const next = Math.min(0, Math.max(minOffset, offset + delta));
    if (next === offset) return;
    Haptics.selectionAsync().catch(() => {});
    setOffset(next);
  };

  return (
    <View style={styles.container}>
      {/* หัว: ‹ เดือน ปี › */}
      <View style={styles.header}>
        <NavButton direction="prev" enabled={canPrev} onPress={() => go(-1)} />
        <AppText weight="semibold">{thaiMonthYear(year, month)}</AppText>
        <NavButton direction="next" enabled={canNext} onPress={() => go(1)} />
      </View>

      {/* สรุป 3 กล่อง */}
      <View style={styles.summary}>
        <SummaryBox value={String(summary.done)} label="ครั้งที่กด" color={colors.lime} />
        <SummaryBox value={String(summary.missed)} label="ครั้งที่พลาด" color={colors.coral} />
        <SummaryBox value={summary.ratePercent === null ? '-' : `${summary.ratePercent}%`} label="อัตรารอด" />
      </View>

      {/* แกนวันที่ */}
      <View style={styles.gridRow}>
        {Array.from({ length: GRID_COLUMNS }, (_, i) => (
          <View key={i} style={styles.axisCell}>
            {AXIS_DAYS.includes(i + 1) && (
              <AppText size={9} color="#6E6E76" style={styles.axisLabel}>
                {i + 1}
              </AppText>
            )}
          </View>
        ))}
      </View>

      {/* แถวละหมวด — key ตามเดือน เพื่อให้ช่องเด้งใหม่ทุกครั้งที่เปลี่ยนเดือน */}
      {summary.rows.map((row) => {
        const color = CATEGORY_COLOR[row.category];
        return (
          <View key={`${year}-${month}-${row.category}`} style={styles.row}>
            <View style={styles.rowHeader}>
              <View style={styles.rowName}>
                <View style={[styles.swatch, { backgroundColor: color }]} />
                <AppText size={13}>{categoryShortNames[row.category]}</AppText>
              </View>
              <AppText size={13} color={colors.textMuted}>
                {row.done}/{row.total}
              </AppText>
            </View>
            <View
              style={styles.gridRow}
              accessibilityLabel={`${categoryShortNames[row.category]} กดแล้ว ${row.done} จาก ${row.total} วัน`}>
              {row.cells.map((status, i) =>
                status === 'outOfMonth' ? (
                  <View key={i} style={styles.cell} />
                ) : status === 'todayDone' && celebrate?.category === row.category ? (
                  <View key={i} style={[styles.cell, cellStyle('today', color)]}>
                    <Pop delay={celebrate.delay} duration={450} from={0.3} style={[styles.cellFill, cellStyle(status, color)]}>
                      {null}
                    </Pop>
                  </View>
                ) : (
                  <Pop key={i} delay={150 + (i + 1) * 12} duration={450} style={[styles.cell, cellStyle(status, color)]}>
                    {null}
                  </Pop>
                ),
              )}
            </View>
          </View>
        );
      })}

      {/* คำอธิบายสี */}
      <View style={styles.legend}>
        <LegendItem style={{ backgroundColor: colors.lime }} label="ทำแล้ว (สีตามหมวด)" />
        <LegendItem style={{ backgroundColor: FROZEN_BG, borderWidth: 1, borderColor: FROZEN_BORDER }} label="ใช้บัตรตุยฟรี" />
        <LegendItem style={{ backgroundColor: TUI_COLOR }} label="ตุย" />
        <LegendItem style={{ backgroundColor: MISSED_COLOR }} label="ไม่ได้ตอบ" />
        <LegendItem style={{ borderWidth: 1.5, borderColor: colors.text }} label="วันนี้" />
        <LegendItem style={{ borderWidth: 1, borderColor: MUTED_BORDER }} label="ยังไม่ถึง" />
      </View>
    </View>
  );
}

function NavButton({ direction, enabled, onPress }: { direction: 'prev' | 'next'; enabled: boolean; onPress: () => void }) {
  const Icon = direction === 'prev' ? ChevronLeftIcon : ChevronRightIcon;
  return (
    <Pressable
      onPress={onPress}
      disabled={!enabled}
      hitSlop={4} // ปุ่ม 36 + 4 รอบ = พื้นที่แตะ 44
      style={styles.navButton}
      accessibilityRole="button"
      accessibilityLabel={direction === 'prev' ? 'เดือนก่อน' : 'เดือนถัดไป'}
      accessibilityState={{ disabled: !enabled }}>
      <Icon size={18} color={enabled ? colors.text : DISABLED_ICON} strokeWidth={2.2} />
    </Pressable>
  );
}

function SummaryBox({ value, label, color = colors.text }: { value: string; label: string; color?: string }) {
  return (
    <View style={styles.summaryBox}>
      <AppText size={20} weight="extrabold" color={color} style={{ lineHeight: 26 }}>
        {value}
      </AppText>
      <AppText size={12} color={colors.textMuted}>{label}</AppText>
    </View>
  );
}

function LegendItem({ style, label }: { style: ViewStyle; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendSwatch, style]} />
      <AppText size={12} color={colors.textMuted}>{label}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  navButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  summary: { flexDirection: 'row', gap: 8 },
  summaryBox: {
    flex: 1,
    backgroundColor: colors.bg,
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
  },

  gridRow: { flexDirection: 'row', gap: CELL_GAP },
  axisCell: { flex: 1, alignItems: 'center' },
  // ตัวเลขกว้างกว่าช่อง (ช่องละ ~8pt) → ให้ล้นออกสองข้างโดยยังอยู่กึ่งกลาง
  axisLabel: { width: 20, textAlign: 'center', lineHeight: 12 },

  row: { gap: 6 },
  rowHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowName: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: { width: 10, height: 10, borderRadius: 3 },
  cell: { flex: 1, height: CELL_HEIGHT, borderRadius: 3 },
  // ช่องสีที่เด้งทับกรอบ "วันนี้" (โหมดฉลอง) — เลยขอบกรอบ 1.5 ให้ทับพอดี
  cellFill: { position: 'absolute', top: -1.5, left: -1.5, right: -1.5, bottom: -1.5, borderRadius: 3 },

  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendSwatch: { width: 12, height: 12, borderRadius: 3 },
});
