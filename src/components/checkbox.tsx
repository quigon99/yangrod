import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colors } from '@/theme';

/** กล่องติ๊ก 22pt (แค่หน้าตา — ให้ Pressable ของแถวเป็นตัวรับการกดและบอก accessibility) */
export function Checkbox({ checked }: { checked: boolean }) {
  return (
    <View style={[styles.box, checked ? styles.on : styles.off]}>
      {checked && (
        <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.bg} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M5 12.5l4.5 4.5L19 7.5" />
        </Svg>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: 22, height: 22, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  on: { backgroundColor: colors.lime },
  off: { borderWidth: 1.5, borderColor: '#6E6E76' },
});
