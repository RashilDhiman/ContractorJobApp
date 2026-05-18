import {useRef, type ReactNode} from 'react';
import {
  Animated,
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

type Props = PressableProps & {
  children: ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
  /** Press scale; slightly subtler for large cards */
  activeScale?: number;
};

export function ScalePressable({
  children,
  containerStyle,
  activeScale = 0.97,
  disabled,
  onPressIn,
  onPressOut,
  ...rest
}: Props) {
  const scale = useRef(new Animated.Value(1)).current;

  const animateTo = (value: number) => {
    Animated.spring(scale, {
      toValue: value,
      friction: 6,
      tension: 140,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Pressable
      disabled={disabled}
      onPressIn={e => {
        if (!disabled) {
          animateTo(activeScale);
        }
        onPressIn?.(e);
      }}
      onPressOut={e => {
        animateTo(1);
        onPressOut?.(e);
      }}
      {...rest}>
      <Animated.View style={[containerStyle, {transform: [{scale}]}]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}
