import {Text, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {IconSignal} from './AppIcons';
import {colors, spacing} from '../theme/colors';

type Props = {
  isConnected: boolean;
  isBusy: boolean;
};

/**
 * Figma: white rounded card, green signal icon, “Back Online” + “All changes synced” on two lines.
 */
export function SyncBanner({isConnected, isBusy}: Props) {
  const insets = useSafeAreaInsets();
  const healthy = isConnected && !isBusy;

  const title = !isConnected ? 'Offline' : isBusy ? 'Syncing' : 'Back Online';
  const subtitle = !isConnected
    ? 'Changes saved on this device'
    : isBusy
      ? 'Your changes will upload shortly'
      : 'All changes synced';

  const ringBg = healthy ? colors.success : !isConnected ? '#FEF3C7' : '#FEF9C7';
  const signalIconColor = healthy ? '#FFFFFF' : colors.warning;

  return (
    <View
      style={{
        marginHorizontal: spacing.lg,
        marginBottom: Math.max(insets.bottom, spacing.sm),
        backgroundColor: colors.card,
        borderRadius: 16,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.md,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        shadowColor: '#0F172A',
        shadowOffset: {width: 0, height: 4},
        shadowOpacity: 0.08,
        shadowRadius: 12,
        elevation: 4,
      }}>
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 20,
          backgroundColor: ringBg,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {healthy ? (
          <IconSignal color={signalIconColor} size={20} strokeWidth={2.25} />
        ) : (
          <View
            style={{
              width: 12,
              height: 12,
              borderRadius: 6,
              backgroundColor: signalIconColor,
            }}
          />
        )}
      </View>
      <View style={{flex: 1}}>
        <Text style={{fontSize: 15, fontWeight: '700', color: colors.text}}>{title}</Text>
        <Text style={{fontSize: 13, color: colors.muted, marginTop: 2}}>{subtitle}</Text>
      </View>
    </View>
  );
}
