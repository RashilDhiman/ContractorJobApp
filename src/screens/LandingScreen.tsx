import {StatusBar, Text, View} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {IconBriefcase, IconSparkle} from '../components/AppIcons';
import {FadeIn} from '../components/FadeIn';
import {PrimaryGradientButton} from '../components/PrimaryGradientButton';
import {ScalePressable} from '../components/ScalePressable';
import type {RootStackParamList} from '../navigation/types';
import {colors, spacing} from '../theme/colors';

type Props = NativeStackScreenProps<RootStackParamList, 'Landing'>;

export function LandingScreen({navigation}: Props) {
  const insets = useSafeAreaInsets();

  return (
    <LinearGradient
      colors={['#060912', '#1a2d4a', '#0B1220']}
      locations={[0, 0.38, 1]}
      style={{
        flex: 1,
        paddingTop: insets.top + spacing.xl,
        paddingBottom: insets.bottom + spacing.lg,
        paddingHorizontal: spacing.lg,
        justifyContent: 'space-between',
      }}>
      <StatusBar barStyle="light-content" />
      <FadeIn>
        <View style={{alignItems: 'center', marginTop: spacing.xl * 2}}>
        <View
          style={{
            width: 88,
            alignSelf: 'center',
            position: 'relative',
            marginBottom: spacing.lg,
          }}>
            <View
              style={{
                shadowColor: colors.logoMarkBlue,
                shadowOffset: {width: 0, height: 0},
                shadowOpacity: 0.55,
                shadowRadius: 22,
                elevation: 16,
              }}>
              <LinearGradient
                colors={[colors.logoMarkBlue, colors.logoMarkGreen]}
                start={{x: 0, y: 0}}
                end={{x: 0, y: 1}}
                style={{
                  width: 88,
                  height: 88,
                  borderRadius: 22,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <IconBriefcase color="#FFFFFF" size={40} strokeWidth={1.85} />
              </LinearGradient>
            </View>
            <View style={{position: 'absolute', top: -8, right: -4}}>
              <IconSparkle size={26} color={colors.sparkOrange} />
            </View>
          </View>
          <Text style={{fontSize: 34, fontWeight: '800', color: '#FFFFFF', letterSpacing: 0.5}}>
            CJM
          </Text>
          <Text
            style={{
              marginTop: spacing.sm,
              fontSize: 16,
              color: colors.overlayMuted,
              textAlign: 'center',
            }}>
            Contractor Job Management
          </Text>
        </View>
      </FadeIn>

      <View>
        <View style={{marginBottom: spacing.md}}>
          <PrimaryGradientButton
            title="Create Account"
            onPress={() => navigation.navigate('Signup')}
          />
        </View>

        <ScalePressable
          containerStyle={{
            borderRadius: 16,
            paddingVertical: 16,
            alignItems: 'center',
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.42)',
            backgroundColor: 'rgba(15,23,42,0.45)',
          }}
          onPress={() => navigation.navigate('Login')}>
          <Text style={{color: '#FFFFFF', fontWeight: '700', fontSize: 17}}>Sign In</Text>
        </ScalePressable>

        <Text
          style={{
            marginTop: spacing.lg,
            textAlign: 'center',
            color: 'rgba(255,255,255,0.42)',
            fontSize: 12,
            lineHeight: 18,
          }}>
          By continuing, you agree to CJM's Terms of Service and Privacy Policy.
        </Text>
      </View>
    </LinearGradient>
  );
}
