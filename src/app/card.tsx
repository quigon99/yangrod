import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type LayoutRectangle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { CARD_RATIO, DayCard } from '@/components/day-card';
import { AlbumIcon, CameraIcon, ChevronLeftIcon, DownloadIcon, ShuffleIcon, TikTokIcon } from '@/components/icons';
import { Rise } from '@/components/motion';
import { ShareCanvas, type ShareCanvasHandle } from '@/components/share-canvas';
import { CARD_TEXT_MAX, cardLines } from '@/data/content';
import { useAppStore, useStreakToday } from '@/store/app-store';
import { pickCardPhoto, type PhotoSource } from '@/lib/pick-photo';
import { openShareSheet, saveToAlbum } from '@/lib/share-actions';
import { colors, fonts } from '@/theme';

// หน้าแต่งการ์ด (modal ไม่มี tab bar) ตาม design/Card.dc.html
// ต้องพอดีจอโดยไม่เลื่อน: การ์ดย่อตามพื้นที่ที่เหลือ (สูงสุด 300×480)


// ความสูงของส่วนใต้การ์ดในก้อน editor — ใช้คำนวณว่าการ์ดสูงได้เท่าไร
const EDITOR_GAP = 14;
const SOURCE_ROW_HEIGHT = 44;
const INPUT_HEIGHT = 48;
const CONTROLS_HEIGHT = SOURCE_ROW_HEIGHT + INPUT_HEIGHT + EDITOR_GAP * 2;

function comingSoon() {
  Alert.alert('เร็ว ๆ นี้', 'แชร์ไป IG Story และ LINE กำลังจะมา ตอนนี้กด TikTok หรือเซฟลงอัลบั้มได้ก่อน');
}

function useKeyboardVisible() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const a = Keyboard.addListener(showEvt, () => setVisible(true));
    const b = Keyboard.addListener(hideEvt, () => setVisible(false));
    return () => {
      a.remove();
      b.remove();
    };
  }, []);
  return visible;
}

export default function CardScreen() {
  const [lineIndex, setLineIndex] = useState(0);
  const [text, setText] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null); // รูปที่ครอป 5:8 แล้ว (เท่าสัดส่วนการ์ด)
  const [showPhoto, setShowPhoto] = useState(false); // false = การ์ดพื้นสี
  const [picking, setPicking] = useState(false);
  const [area, setArea] = useState<LayoutRectangle | null>(null);
  const keyboardVisible = useKeyboardVisible();
  const profile = useAppStore((s) => s.profile);
  const streakDays = useStreakToday();

  // ภาพแชร์: ถ่ายจากผืนวาดที่ซ่อนไว้ (ShareCanvas) — busy กันกดซ้ำระหว่างถ่าย/เปิด share sheet
  const canvas = useRef<ShareCanvasHandle>(null);
  const [busy, setBusy] = useState(false);

  const typed = text.trim();
  const line = typed || cardLines[lineIndex % cardLines.length];

  // ขนาดการ์ด = ใหญ่สุดที่ใส่ได้ (คงสัดส่วน 5:8) หลังหักที่ของแถวปุ่มเลือกรูปและช่องพิมพ์
  // พื้นที่ที่เหลือ (ถ้ามี) จะไปอยู่เหนือแถวแชร์ เหมือน margin-top: auto ใน design
  const cardMaxHeight = area ? Math.max(0, area.height - CONTROLS_HEIGHT) : 0;
  const cardWidth = area ? Math.floor(Math.min(area.width, cardMaxHeight * CARD_RATIO)) : 0;

  // ยกเลิก/ไม่ให้สิทธิ์ → pickCardPhoto คืน null และการ์ดอยู่แบบเดิม
  const choosePhoto = async (source: PhotoSource) => {
    if (picking) return;
    setPicking(true);
    try {
      const uri = await pickCardPhoto(source);
      if (uri) {
        setPhotoUri(uri);
        setShowPhoto(true);
      }
    } finally {
      setPicking(false);
    }
  };

  // TikTok: ภาพ 9:16 → share sheet ของระบบ ให้ผู้ใช้เลือก TikTok เอง (ยังไม่ใช้ TikTok SDK — v1.1)
  const shareTikTok = async () => {
    if (busy || !canvas.current) return;
    setBusy(true);
    try {
      const uri = await canvas.current.renderShareImage('9:16');
      const opened = await openShareSheet(uri, 'แชร์การ์ดไป TikTok');
      if (!opened) {
        Alert.alert('เปิดหน้าแชร์ไม่ได้', 'กด "เซฟลงอัลบั้ม" แล้วเปิด TikTok เลือกรูปจากอัลบั้มแทนได้เลย');
      }
    } catch {
      Alert.alert('แชร์ไม่สำเร็จ', 'ลองใหม่อีกครั้ง หรือกด "เซฟลงอัลบั้ม" แทน');
    } finally {
      setBusy(false);
    }
  };

  // ปุ่มสำรอง: เซฟภาพ 9:16 ลงอัลบั้ม (ขอสิทธิ์ตอนกดเท่านั้น)
  const saveImage = async () => {
    if (busy || !canvas.current) return;
    setBusy(true);
    try {
      const uri = await canvas.current.renderShareImage('9:16');
      const result = await saveToAlbum(uri);
      if (result === 'saved') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        Alert.alert('เซฟแล้ว', 'เปิด TikTok แล้วเลือกจากอัลบั้มได้เลย');
      } else {
        Alert.alert('ยังเซฟไม่ได้', 'อนุญาตให้ยังรอดเพิ่มรูปลงอัลบั้มได้ที่ การตั้งค่า แล้วลองอีกครั้ง');
      }
    } catch {
      Alert.alert('เซฟไม่สำเร็จ', 'ลองใหม่อีกครั้ง');
    } finally {
      setBusy(false);
    }
  };

  const shuffle = () => {
    setLineIndex((i) => i + 1);
    setText('');
  };

  return (
    // iOS เปิดหน้านี้เป็น sheet ที่เริ่มใต้แถบสถานะอยู่แล้ว ถ้าเว้นขอบบนซ้ำจะมีที่ว่างเกิน
    <SafeAreaView style={styles.safe} edges={Platform.OS === 'ios' ? ['bottom'] : ['top', 'bottom']}>
      <KeyboardAvoidingView style={styles.body} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* หัว: ปุ่มกลับ + ชื่อหน้า */}
        <Rise index={0} style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton} accessibilityRole="button" accessibilityLabel="กลับ">
            <ChevronLeftIcon size={22} color={colors.text} />
          </Pressable>
          <AppText weight="semibold">รอดแล้ว! แต่งการ์ดวันนี้</AppText>
          <View style={{ width: 44 }} />
        </Rise>

        {/* การ์ด + ปุ่มเลือกรูป + ช่องพิมพ์ — วัดพื้นที่ทั้งก้อนเพื่อขยายการ์ดให้เต็มที่ */}
        <View style={styles.editor} onLayout={(e) => setArea(e.nativeEvent.layout)}>
          {cardWidth > 0 && (
            <Rise index={1} style={styles.cardWrap}>
              <DayCard
                width={cardWidth}
                line={line}
                dayNumber={streakDays}
                level={profile.level}
                handle={profile.handle || profile.displayName}
                photoUri={showPhoto ? photoUri : null}
              />
            </Rise>
          )}

          {/* เลือกพื้นหลัง */}
          <Rise index={2} style={styles.sourceRow}>
            <SourceButton
              label="ถ่ายรูป"
              disabled={picking}
              onPress={() => choosePhoto('camera')}
              icon={<CameraIcon size={18} color={colors.text} />}
            />
            <SourceButton
              label="อัลบั้ม"
              disabled={picking}
              onPress={() => choosePhoto('library')}
              icon={<AlbumIcon size={18} color={colors.text} />}
            />
            <SourceButton label="พื้นสี" onPress={() => setShowPhoto(false)} icon={<View style={styles.swatch} />} />
          </Rise>

          {/* พิมพ์ข้อความเอง + สุ่ม */}
          <Rise index={3} style={styles.inputRow}>
            <TextInput
              value={text}
              onChangeText={setText}
              maxLength={CARD_TEXT_MAX}
              placeholder="พิมพ์เอง: วันนี้รอดจากอะไร?"
              placeholderTextColor="#7A7A82"
              style={styles.input}
              returnKeyType="done"
              accessibilityLabel="ข้อความบนการ์ด"
            />
            <Pressable onPress={shuffle} style={styles.shuffleButton} accessibilityRole="button" accessibilityLabel="สุ่มข้อความ">
              <ShuffleIcon size={20} color={colors.lime} />
            </Pressable>
          </Rise>
        </View>

        {/* แชร์ (ซ่อนตอนคีย์บอร์ดเปิด เพื่อให้เห็นการ์ดชัด ๆ) */}
        {!keyboardVisible && (
          <Rise index={4} style={{ gap: 10 }}>
            <AppText size={14} color={colors.textMuted} style={{ textAlign: 'center' }}>
              แชร์ให้โลกรู้ว่ายังรอด
            </AppText>
            <View style={styles.shareRow}>
              <ShareButton label="IG Story" onPress={comingSoon} icon={<AppText size={13} weight="extrabold">IG</AppText>} />
              <ShareButton
                label="TikTok"
                onPress={shareTikTok}
                disabled={busy}
                icon={<TikTokIcon size={24} color={colors.text} strokeWidth={2.2} />}
              />
              <ShareButton label="LINE" onPress={comingSoon} icon={<AppText size={13} weight="extrabold">LINE</AppText>} />
              <ShareButton
                label="เซฟลงอัลบั้ม"
                onPress={saveImage}
                disabled={busy}
                highlight
                icon={<DownloadIcon size={22} color={colors.bg} strokeWidth={2.4} />}
              />
            </View>
          </Rise>
        )}
      </KeyboardAvoidingView>

      {/* ผืนวาดซ่อนนอกจอ สำหรับถ่ายภาพแชร์ (การ์ดเดียวกับที่เห็น) */}
      <ShareCanvas
        ref={canvas}
        line={line}
        dayNumber={streakDays}
        level={profile.level}
        handle={profile.handle || profile.displayName}
        photoUri={showPhoto ? photoUri : null}
      />
    </SafeAreaView>
  );
}

/** ปุ่มแชร์ 1 ช่อง: ไอคอนวง 56 + ชื่อ (ทั้งช่องแตะได้ สูงเกิน 44) */
function ShareButton({
  label,
  icon,
  onPress,
  disabled = false,
  highlight = false,
}: {
  label: string;
  icon: React.ReactNode;
  onPress: () => void;
  disabled?: boolean;
  highlight?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[styles.shareItem, disabled && { opacity: 0.5 }]}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}>
      <View style={[styles.shareIcon, { backgroundColor: highlight ? colors.lime : colors.border }]}>{icon}</View>
      <AppText size={12} numberOfLines={1}>{label}</AppText>
    </Pressable>
  );
}

function SourceButton({
  label,
  icon,
  onPress,
  disabled = false,
}: {
  label: string;
  icon: React.ReactNode;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[styles.sourceButton, disabled && { opacity: 0.5 }]}
      accessibilityRole="button"
      accessibilityState={{ disabled }}>
      {icon}
      <AppText size={13}>{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  // ระยะบน 16 และระยะหัวข้อ→การ์ด 16 (เดิม 20 + พื้นที่ว่างรอบการ์ด)
  body: { flex: 1, paddingTop: 16, paddingHorizontal: 24, paddingBottom: 24, gap: 16 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editor: { flex: 1, minHeight: 0, gap: EDITOR_GAP },
  cardWrap: { alignItems: 'center' },
  sourceRow: { flexDirection: 'row', gap: 8 },
  sourceButton: {
    flex: 1,
    height: SOURCE_ROW_HEIGHT,
    borderRadius: 14,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  swatch: { width: 14, height: 14, borderRadius: 4, backgroundColor: colors.lime },
  inputRow: { flexDirection: 'row', gap: 8 },
  input: {
    flex: 1,
    height: INPUT_HEIGHT,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface2,
    color: colors.text,
    paddingHorizontal: 14,
    fontFamily: fonts.regular,
    fontSize: 15,
  },
  shuffleButton: {
    width: INPUT_HEIGHT,
    height: INPUT_HEIGHT,
    borderRadius: 14,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareRow: { flexDirection: 'row', gap: 12 },
  shareItem: { flex: 1, alignItems: 'center', gap: 6 },
  shareIcon: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
