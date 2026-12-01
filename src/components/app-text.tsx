import { Text, type TextProps } from 'react-native';

import { colors, fonts, type FontWeight } from '@/theme';

type Props = TextProps & {
  size?: number;
  weight?: FontWeight;
  color?: string;
};

/** ข้อความที่ใช้ฟอนต์ Prompt เสมอ — ใช้แทน <Text> ทุกที่ */
export function AppText({ size = 16, weight = 'regular', color = colors.text, style, ...rest }: Props) {
  return (
    <Text
      style={[{ fontFamily: fonts[weight], fontSize: size, color }, style]}
      {...rest}
    />
  );
}
