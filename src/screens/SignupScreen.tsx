import {useEffect, useState} from 'react';
import {StatusBar, Text, View} from 'react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {IconEnvelope, IconUser} from '../components/AppIcons';
import {FadeIn} from '../components/FadeIn';
import {IconTextField} from '../components/IconTextField';
import {PasswordField} from '../components/PasswordField';
import {PrimaryGradientButton} from '../components/PrimaryGradientButton';
import {ScreenBackButton} from '../components/ScreenBackButton';
import {useAppDispatch, useAppSelector} from '../redux/hooks';
import {clearAuthError, signup} from '../redux/slices/authSlice';
import type {RootStackParamList} from '../navigation/types';
import {commonStyles} from '../theme/styles';
import {colors, spacing} from '../theme/colors';

type Props = NativeStackScreenProps<RootStackParamList, 'Signup'>;

export function SignupScreen({navigation}: Props) {
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const {isSubmitting, error} = useAppSelector(state => state.auth);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    return () => {
      dispatch(clearAuthError());
    };
  }, [dispatch]);

  const handleSignup = () => {
    if (password.length < 8) {
      return;
    }
    dispatch(
      signup({
        name: name.trim(),
        email: email.trim(),
        password,
      }),
    );
  };

  const passwordTooShort = password.length > 0 && password.length < 8;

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

        <Text style={[commonStyles.title, styles.title]}>Create Account</Text>
        <Text style={[commonStyles.subtitle, styles.subtitle]}>Join CJM today</Text>

        {error ? <Text style={commonStyles.errorText}>{error}</Text> : null}

        <IconTextField
          variant="auth"
          icon={<IconUser color={colors.authIconMuted} size={20} />}
          value={name}
          onChangeText={setName}
          placeholder="Full Name"
          accessibilityLabel="Full Name"
        />

        <IconTextField
          variant="auth"
          icon={<IconEnvelope color={colors.authIconMuted} size={20} />}
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
          placeholder="Email Address"
          accessibilityLabel="Email Address"
        />

        <PasswordField variant="auth" value={password} onChangeText={setPassword} />

        <Text
          style={{
            color: passwordTooShort ? colors.danger : colors.authMuted,
            marginBottom: spacing.md,
            fontSize: 13,
          }}>
          Password must be at least 8 characters
        </Text>

        <PrimaryGradientButton
          title="Create Account"
          onPress={handleSignup}
          disabled={isSubmitting || password.length < 8}
          loading={isSubmitting}
        />

        <Text style={{marginTop: spacing.lg, textAlign: 'center', color: colors.authMuted, fontSize: 15}}>
          Already have an account?{' '}
          <Text
            style={{color: colors.authPrimary, fontWeight: '700'}}
            onPress={() => navigation.navigate('Login')}>
            Sign In
          </Text>
        </Text>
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
