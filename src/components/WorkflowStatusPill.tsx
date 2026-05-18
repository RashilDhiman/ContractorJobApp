import {StyleSheet, Text, View} from 'react-native';

import type {JobWorkflowStatus} from '../types/models';
import {colors} from '../theme/colors';

type Props = {
  status: JobWorkflowStatus;
};

const labels: Record<JobWorkflowStatus, string> = {
  active: 'Active',
  pending: 'Pending',
  completed: 'Completed',
};

const background: Record<JobWorkflowStatus, string> = {
  active: '#E8F5EE',
  pending: '#FFF4E5',
  completed: '#E8F1FF',
};

const textColor: Record<JobWorkflowStatus, string> = {
  active: colors.success,
  pending: colors.warning,
  completed: colors.info,
};

export function WorkflowStatusPill({status}: Props) {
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
