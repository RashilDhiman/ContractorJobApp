import {useState} from 'react';
import {Pressable, StyleSheet, Text, TextInput, View} from 'react-native';

import {IconEye, IconEyeOff, IconLock} from './AppIcons';
import {colors, spacing} from '../theme/colors';

type Props = {
  label?: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  variant?: 'default' | 'auth';
};

export function PasswordField({
  label,
  value,
  onChangeText,
  placeholder = 'Password',
  variant = 'default',
}: Props) {
  const [visible, setVisible] = useState(false);
  const isAuth = variant === 'auth';
  const showLabel = Boolean(label) && !isAuth;
  const eyeColor = isAuth ? colors.authIconMuted : colors.primary;

  return (
    <View style={styles.wrap}>
      {showLabel ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.field, isAuth && styles.fieldAuth]}>
        <View style={styles.iconSlot}>
          <IconLock color={isAuth ? colors.authIconMuted : colors.muted} size={20} />
        </View>
        <TextInput
          secureTextEntry={!visible}
          style={[styles.input, isAuth && styles.inputAuth]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={isAuth ? colors.authMuted : colors.muted}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={visible ? 'Hide password' : 'Show password'}
          hitSlop={12}
          onPress={() => setVisible(v => !v)}
          style={styles.eye}>
          {visible ? (
            <IconEyeOff color={eyeColor} size={22} />
          ) : (
            <IconEye color={eyeColor} size={22} />
          )}
        </Pressable>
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
    paddingLeft: spacing.sm,
    paddingRight: spacing.xs,
  },
  fieldAuth: {
    borderWidth: 0,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    paddingLeft: spacing.md,
    paddingRight: spacing.xs,
    shadowColor: '#0F172A',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 3,
  },
  iconSlot: {
    width: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    paddingVertical: 14,
    color: colors.text,
    fontSize: 16,
  },
  inputAuth: {
    color: colors.authTitle,
  },
  eye: {
    padding: spacing.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
