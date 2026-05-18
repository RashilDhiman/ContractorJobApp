import {useEffect, useState} from 'react';
import {StatusBar, Text, View} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {IconEnvelope} from '../components/AppIcons';
import {FadeIn} from '../components/FadeIn';
import {IconTextField} from '../components/IconTextField';
import {PasswordField} from '../components/PasswordField';
import {PrimaryGradientButton} from '../components/PrimaryGradientButton';
import {ScreenBackButton} from '../components/ScreenBackButton';
import {useAppDispatch, useAppSelector} from '../redux/hooks';
import {clearAuthError, login} from '../redux/slices/authSlice';
import type {RootStackParamList} from '../navigation/types';
import {commonStyles} from '../theme/styles';
import {colors, spacing} from '../theme/colors';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

export function LoginScreen({navigation}: Props) {
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const {isSubmitting, error} = useAppSelector(state => state.auth);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    return () => {
      dispatch(clearAuthError());
    };
  }, [dispatch]);

  const handleLogin = () => {
    dispatch(login({email: email.trim(), password}));
  };

  return (
    <LinearGradient
      colors={[colors.authScreenBg, colors.authScreenBgBottom]}
      start={{x: 0, y: 0}}
      end={{x: 0, y: 1}}
      style={{flex: 1}}>
      <View
        style={{
          flex: 1,
          paddingTop: insets.top + spacing.md,
          paddingHorizontal: spacing.lg,
        }}>
        <StatusBar barStyle="dark-content" />
        <FadeIn>
          <ScreenBackButton variant="floating" onPress={() => navigation.goBack()} />

          <Text style={[commonStyles.title, styles.title]}>Welcome Back</Text>
          <Text style={[commonStyles.subtitle, styles.subtitle]}>Sign in to continue</Text>

          {error ? <Text style={commonStyles.errorText}>{error}</Text> : null}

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

          <View style={{alignItems: 'flex-end', marginBottom: spacing.md}}>
            <Text
              style={{color: colors.authPrimary, fontWeight: '600'}}
              onPress={() => navigation.navigate('ForgotPassword')}>
              Forgot Password?
            </Text>
          </View>

          <PrimaryGradientButton
            title="Sign In"
            onPress={handleLogin}
            disabled={isSubmitting}
            loading={isSubmitting}
          />

          <Text style={{marginTop: spacing.lg, textAlign: 'center', color: colors.authMuted, fontSize: 15}}>
            {"Don't have an account? "}
            <Text
              style={{color: colors.authPrimary, fontWeight: '700'}}
              onPress={() => navigation.navigate('Signup')}>
              Create Account
            </Text>
          </Text>
        </FadeIn>
      </View>
    </LinearGradient>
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
