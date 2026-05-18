import {ScalePressable} from './ScalePressable';
import {IconChevronLeft} from './AppIcons';
import {colors, spacing} from '../theme/colors';

type Props = {
  onPress: () => void;
  tintColor?: string;
  /** Figma: white circular control with soft shadow */
  variant?: 'chevron' | 'floating';
};

export function ScreenBackButton({onPress, tintColor = colors.primary, variant = 'chevron'}: Props) {
  if (variant === 'floating') {
    return (
      <ScalePressable
        hitSlop={12}
        onPress={onPress}
        containerStyle={{
          alignSelf: 'flex-start',
          marginBottom: spacing.md,
          width: 44,
          height: 44,
          borderRadius: 22,
          backgroundColor: '#FFFFFF',
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: '#0F172A',
          shadowOffset: {width: 0, height: 4},
          shadowOpacity: 0.12,
          shadowRadius: 10,
          elevation: 4,
        }}>
        <IconChevronLeft color="#475569" size={20} strokeWidth={2.25} />
      </ScalePressable>
    );
  }

  return (
    <ScalePressable
      hitSlop={14}
      onPress={onPress}
      containerStyle={{
        alignSelf: 'flex-start',
        marginBottom: spacing.md,
        paddingVertical: 4,
        paddingRight: spacing.sm,
      }}>
      <IconChevronLeft color={tintColor} size={26} />
    </ScalePressable>
  );
}
