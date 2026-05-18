import {StyleSheet, Text, View} from 'react-native';

import type {SyncStatus} from '../types/models';
import {colors} from '../theme/colors';

type Props = {
  status: SyncStatus;
};

const labels: Record<SyncStatus, string> = {
  pending: 'Pending sync',
  failed: 'Sync failed',
  synced: 'Synced',
};

const background: Record<SyncStatus, string> = {
  pending: '#FFF4E5',
  failed: '#FEE4E2',
  synced: '#E8F5EE',
};

const textColor: Record<SyncStatus, string> = {
  pending: colors.warning,
  failed: colors.danger,
  synced: colors.success,
};

export function SyncStatusPill({status}: Props) {
  return (
    <View style={[styles.pill, {backgroundColor: background[status]}]}>
      <Text style={[styles.text, {color: textColor[status]}]}>{labels[status]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  text: {
    fontSize: 12,
    fontWeight: '600',
  },
});
