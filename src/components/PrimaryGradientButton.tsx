import {ActivityIndicator, Text} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

import {ScalePressable} from './ScalePressable';
import {colors} from '../theme/colors';

type Props = {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
};

export function PrimaryGradientButton({title, onPress, disabled, loading}: Props) {
  const inactive = Boolean(disabled && !loading);
  return (
    <ScalePressable
      disabled={disabled || loading}
      onPress={onPress}
      containerStyle={{
        borderRadius: 16,
        overflow: 'hidden',
        opacity: inactive ? 0.55 : 1,
        shadowColor: colors.authPrimary,
        shadowOffset: {width: 0, height: 10},
        shadowOpacity: 0.32,
        shadowRadius: 18,
        elevation: 10,
      }}>
      <LinearGradient
        colors={[colors.authPrimaryLight, colors.authPrimaryDeep]}
        start={{x: 0, y: 0}}
        end={{x: 0, y: 1}}
        style={{
          paddingVertical: 16,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={{color: '#FFFFFF', fontWeight: '700', fontSize: 17}}>{title}</Text>
        )}
      </LinearGradient>
    </ScalePressable>
  );
}
