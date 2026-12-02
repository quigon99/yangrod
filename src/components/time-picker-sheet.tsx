import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { formatTime, parseTime } from '@/lib/reminders';
import { colors, radius } from '@/theme';

// เลือกเวลา 'HH:MM' — iOS: แผ่นล่างมีวงล้อเวลา + บันทึก/ยกเลิก · Android: กล่องเลือกเวลาของระบบ
// (เวลาที่เลือก = เวลาไทยตามเครื่อง ผู้ใช้อยู่ไทยเป็นหลัก)

type Props = {
  visible: boolean;
  value: string; // 'HH:MM'
  title: string;
  onCancel: () => void;
  onSave: (time: string) => void;
};

function toDate(time: string): Date {
  const { hour, minute } = parseTime(time);
  const d = new Date();
  d.setHours(hour, minute, 0, 0);
  return d;
}

export function TimePickerSheet({ visible, value, title, onCancel, onSave }: Props) {
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState(() => toDate(value));
  const [lastValue, setLastValue] = useState(value);
  // เปิดใหม่ด้วยค่าใหม่ → เริ่มวงล้อที่ค่านั้น
  if (value !== lastValue) {
    setLastValue(value);
    setDraft(toDate(value));
  }

  if (!visible) return null;

  if (Platform.OS === 'android') {
    return (
      <DateTimePicker
        value={toDate(value)}
        mode="time"
        is24Hour
        onChange={(e: DateTimePickerEvent, d?: Date) => {
          if (e.type === 'set' && d) onSave(formatTime(d.getHours(), d.getMinutes()));
          else onCancel();
        }}
      />
    );
  }

  return (
    <Modal transparent animationType="slide" visible onRequestClose={onCancel}>
      <Pressable style={styles.backdrop} onPress={onCancel} accessibilityLabel="ปิด" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
        <View style={styles.header}>
          <Pressable onPress={onCancel} style={styles.headerButton} accessibilityRole="button">
            <AppText size={16} color={colors.textMuted}>ยกเลิก</AppText>
          </Pressable>
          <AppText size={16} weight="semibold">{title}</AppText>
          <Pressable
            onPress={() => onSave(formatTime(draft.getHours(), draft.getMinutes()))}
            style={styles.headerButton}
            accessibilityRole="button">
            <AppText size={16} weight="bold" color={colors.lime}>บันทึก</AppText>
          </Pressable>
        </View>
        <DateTimePicker
          value={draft}
          mode="time"
          display="spinner"
          is24Hour
          locale="th-TH"
          themeVariant="dark"
          textColor={colors.text}
          onChange={(_e: DateTimePickerEvent, d?: Date) => d && setDraft(d)}
          style={{ alignSelf: 'center' }}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, paddingTop: 6 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8 },
  headerButton: { minHeight: 44, minWidth: 64, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
});
