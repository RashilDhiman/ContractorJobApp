import type {ReactNode} from 'react';
import {StyleSheet, Text, TextInput, type TextInputProps, View} from 'react-native';

import {colors, spacing} from '../theme/colors';

type Props = TextInputProps & {
  label?: string;
  icon: ReactNode;
  variant?: 'default' | 'auth' | 'job';
};

export function IconTextField({
  label,
  icon,
  style,
  multiline,
  variant = 'default',
  ...inputProps
}: Props) {
  const isAuth = variant === 'auth';
  const isJob = variant === 'job';
  const showLabel = Boolean(label) && !isAuth;

  return (
    <View style={styles.wrap}>
      {showLabel ? <Text style={styles.label}>{label}</Text> : null}
      <View
        style={[
          styles.field,
          isAuth && styles.fieldAuth,
          isJob && styles.fieldJob,
          multiline ? styles.fieldMultiline : null,
        ]}>
        <View style={[styles.iconSlot, multiline ? styles.iconSlotMultiline : null]}>{icon}</View>
        <TextInput
          {...inputProps}
          multiline={multiline}
          placeholderTextColor={isAuth || isJob ? colors.authMuted : colors.muted}
          style={[
            styles.input,
            multiline ? styles.inputMultiline : null,
            isAuth && styles.inputAuth,
            isJob && styles.inputJob,
            style,
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {marginBottom: spacing.md},
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.card,
    paddingHorizontal: spacing.sm,
  },
  fieldAuth: {
    borderWidth: 0,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: spacing.md,
    shadowColor: '#0F172A',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 3,
  },
  fieldJob: {
    borderWidth: 0,
    borderRadius: 14,
    backgroundColor: colors.jobsFormInputBg,
    paddingHorizontal: spacing.md,
  },
  fieldMultiline: {
    alignItems: 'flex-start',
  },
  iconSlot: {
    width: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconSlotMultiline: {
    paddingTop: 14,
  },
  input: {
    flex: 1,
    paddingVertical: 14,
    paddingRight: spacing.sm,
    color: colors.text,
    fontSize: 16,
  },
  inputAuth: {
    color: colors.authTitle,
    fontSize: 16,
  },
  inputJob: {
    color: colors.authTitle,
    fontSize: 16,
  },
  inputMultiline: {
    minHeight: 110,
    textAlignVertical: 'top',
    paddingTop: 14,
  },
});
