import {StatusBar, Text, View} from 'react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {FadeIn} from '../components/FadeIn';
import {PrimaryGradientButton} from '../components/PrimaryGradientButton';
import {ScreenBackButton} from '../components/ScreenBackButton';
import type {RootStackParamList} from '../navigation/types';
import {commonStyles} from '../theme/styles';
import {colors, spacing} from '../theme/colors';

type Props = NativeStackScreenProps<RootStackParamList, 'ForgotPassword'>;

export function ForgotPasswordScreen({navigation}: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.authScreenBg,
        paddingTop: insets.top + spacing.md,
        paddingHorizontal: spacing.lg,
      }}>
      <StatusBar barStyle="dark-content" />
      <FadeIn>
        <ScreenBackButton variant="floating" onPress={() => navigation.goBack()} />

        <Text style={[commonStyles.title, styles.title]}>Forgot Password?</Text>
        <Text style={[commonStyles.subtitle, styles.subtitle]}>
          Password reset is not available in the sandbox API for this build. Please contact your
          administrator or create a new account if you still have access to a second email.
        </Text>

        <PrimaryGradientButton
          title="Back to Sign In"
          onPress={() => navigation.navigate('Login')}
        />
      </FadeIn>
    </View>
  );
}

const styles = {
  title: {
    fontSize: 28,
    fontWeight: '800' as const,
    color: colors.authTitle,
  },
  subtitle: {
    color: colors.authMuted,
    marginBottom: spacing.lg,
  },
};
