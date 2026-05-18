import {useEffect, useMemo, useState, type ReactNode} from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {
  IconBriefcase,
  IconCalendar,
  IconChevronDown,
  IconDollar,
  IconMapPin,
  IconUser,
} from '../components/AppIcons';
import {FadeIn} from '../components/FadeIn';
import {IconTextField} from '../components/IconTextField';
import {PrimaryGradientButton} from '../components/PrimaryGradientButton';
import {ScreenBackButton} from '../components/ScreenBackButton';
import {useAppDispatch, useAppSelector} from '../redux/hooks';
import {saveJobAndQueue} from '../redux/slices/jobsSlice';
import type {JobWorkflowStatus} from '../types/models';
import type {RootStackParamList} from '../navigation/types';
import {requestSync} from '../services/syncService';
import {store} from '../redux/store';
import {colors, spacing} from '../theme/colors';

type Props = NativeStackScreenProps<RootStackParamList, 'JobForm'>;

const statuses: JobWorkflowStatus[] = ['active', 'pending', 'completed'];

const statusLabel: Record<JobWorkflowStatus, string> = {
  active: 'Active',
  pending: 'Pending',
  completed: 'Completed',
};

function SectionCard({children}: {children: ReactNode}) {
  return <View style={styles.sectionCard}>{children}</View>;
}

function SectionHeader({
  title,
  icon,
  tintBg,
}: {
  title: string;
  icon: ReactNode;
  tintBg: string;
}) {
  return (
    <View style={styles.sectionHeaderRow}>
      <View style={[styles.sectionIconWrap, {backgroundColor: tintBg}]}>{icon}</View>
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
  );
}

function LabelRequired({children}: {children: string}) {
  const star = ' *';
  const idx = children.indexOf(star);
  if (idx === -1) {
    return <Text style={styles.fieldLabel}>{children}</Text>;
  }
  const main = children.slice(0, idx);
  return (
    <Text style={styles.fieldLabel}>
      {main}
      <Text style={{color: colors.danger}}> *</Text>
    </Text>
  );
}

export function JobFormScreen({navigation, route}: Props) {
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const existingJob = useAppSelector(state =>
    route.params.clientJobId ? state.jobs.jobsById[route.params.clientJobId] : undefined,
  );

  const [title, setTitle] = useState(existingJob?.title ?? '');
  const [description, setDescription] = useState(existingJob?.description ?? '');
  const [clientName, setClientName] = useState(existingJob?.clientName ?? '');
  const [city, setCity] = useState(existingJob?.location ?? '');
  const [budget, setBudget] = useState(existingJob ? String(existingJob.budget) : '');
  const [startDate, setStartDate] = useState(existingJob?.startDate ?? '');
  const [workflowStatus, setWorkflowStatus] = useState<JobWorkflowStatus>(
    existingJob?.workflowStatus ?? 'active',
  );
  const [statusOpen, setStatusOpen] = useState(false);

  useEffect(() => {
    const id = route.params.clientJobId;
    if (!id) {
      setTitle('');
      setDescription('');
      setClientName('');
      setCity('');
      setBudget('');
      setStartDate('');
      setWorkflowStatus('active');
      return;
    }
    if (existingJob && existingJob.clientJobId === id) {
      setTitle(existingJob.title);
      setDescription(existingJob.description);
      setClientName(existingJob.clientName);
      setCity(existingJob.location);
      setBudget(String(existingJob.budget));
      setStartDate(existingJob.startDate);
      setWorkflowStatus(existingJob.workflowStatus);
    }
  }, [route.params.clientJobId, existingJob]);

  const screenTitle = useMemo(
    () => (existingJob ? 'Edit Job' : 'Create New Job'),
    [existingJob],
  );

  const ctaLabel = existingJob ? 'Update Job' : 'Create Job';

  const parsedBudget = Number(budget.replace(/[^0-9.]/g, ''));
  const canSave =
    Boolean(title.trim()) &&
    Boolean(city.trim()) &&
    Boolean(clientName.trim()) &&
    !Number.isNaN(parsedBudget) &&
    parsedBudget > 0;

  const handleSave = () => {
    if (!title.trim() || !city.trim() || !clientName.trim() || Number.isNaN(parsedBudget) || parsedBudget <= 0) {
      Alert.alert('Missing information', 'Please fill in all required fields (title, client, city, and budget).');
      return;
    }

    const clientJobId = dispatch(
      saveJobAndQueue({
        clientJobId: route.params.clientJobId,
        title: title.trim(),
        location: city.trim(),
        description: description.trim(),
        budget: parsedBudget,
        clientName: clientName.trim(),
        startDate: startDate.trim(),
        workflowStatus,
      }),
    );

    requestSync(dispatch, store.getState);
    navigation.replace('JobDetail', {clientJobId, initialTab: 'overview'});
  };

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingTop: insets.top + spacing.sm,
          paddingBottom: insets.bottom + 120,
        }}
        showsVerticalScrollIndicator={false}>
        <FadeIn>
          <ScreenBackButton variant="floating" onPress={() => navigation.goBack()} />

          <Text style={styles.pageTitle}>{screenTitle}</Text>
          <Text style={styles.pageSubtitle}>Fill in the details below</Text>

          <SectionCard>
            <SectionHeader
              title="Job Details"
              tintBg={colors.jobsSectionBlueTint}
              icon={<IconBriefcase color={colors.jobsSectionBlue} size={20} strokeWidth={2} />}
            />
            <LabelRequired>Job Title *</LabelRequired>
            <TextInput
              style={styles.inputPill}
              value={title}
              onChangeText={setTitle}
              placeholder="e.g., Kitchen Renovation"
              placeholderTextColor={colors.authMuted}
            />
            <Text style={styles.fieldLabel}>Description</Text>
            <TextInput
              multiline
              style={[styles.inputPill, styles.inputMultiline]}
              value={description}
              onChangeText={setDescription}
              placeholder="Add job description..."
              placeholderTextColor={colors.authMuted}
            />
          </SectionCard>

          <SectionCard>
            <SectionHeader
              title="Client Info"
              tintBg={colors.jobsSectionGreenTint}
              icon={<IconUser color={colors.jobsSectionGreen} size={20} strokeWidth={2} />}
            />
            <LabelRequired>Client Name *</LabelRequired>
            <IconTextField
              variant="job"
              icon={<IconUser color={colors.authIconMuted} size={20} />}
              value={clientName}
              onChangeText={setClientName}
              placeholder="e.g., John Smith"
              accessibilityLabel="Client Name"
            />
            <LabelRequired>City *</LabelRequired>
            <IconTextField
              variant="job"
              icon={<IconMapPin color={colors.authIconMuted} size={20} />}
              value={city}
              onChangeText={setCity}
              placeholder="e.g., San Francisco"
              accessibilityLabel="City"
            />
          </SectionCard>

          <SectionCard>
            <SectionHeader
              title="Budget & Timeline"
              tintBg={colors.jobsSectionAmberTint}
              icon={<IconDollar color={colors.jobsSectionAmber} size={20} strokeWidth={2} />}
            />
            <LabelRequired>Budget (USD) *</LabelRequired>
            <View style={[styles.inputPill, styles.budgetRow]}>
              <Text style={styles.budgetPrefix}>$</Text>
              <TextInput
                style={styles.budgetInput}
                keyboardType="numeric"
                value={budget}
                onChangeText={setBudget}
                placeholder="0"
                placeholderTextColor={colors.authMuted}
              />
            </View>
            <Text style={styles.fieldLabel}>Start Date</Text>
            <IconTextField
              variant="job"
              icon={<IconCalendar color={colors.authIconMuted} size={20} />}
              value={startDate}
              onChangeText={setStartDate}
              placeholder="YYYY-MM-DD"
              accessibilityLabel="Start Date"
            />
            <Text style={styles.fieldLabel}>Status</Text>
            <Pressable
              onPress={() => setStatusOpen(true)}
              style={[styles.inputPill, styles.statusRow]}>
              <View style={{width: 28, alignItems: 'center'}}>
                <IconChevronDown color={colors.authIconMuted} size={20} />
              </View>
              <Text style={styles.statusText}>{statusLabel[workflowStatus]}</Text>
            </Pressable>
          </SectionCard>
        </FadeIn>
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            paddingBottom: Math.max(insets.bottom, spacing.md),
          },
        ]}>
        <PrimaryGradientButton
          title={ctaLabel}
          onPress={handleSave}
          disabled={!canSave}
        />
      </View>

      <Modal transparent visible={statusOpen} animationType="fade" onRequestClose={() => setStatusOpen(false)}>
        <View style={{flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(15,23,42,0.35)'}}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setStatusOpen(false)} />
          <View
            style={{
              backgroundColor: colors.card,
              borderTopLeftRadius: 16,
              borderTopRightRadius: 16,
              paddingBottom: Math.max(insets.bottom, spacing.md),
              paddingHorizontal: spacing.lg,
              paddingTop: spacing.md,
            }}>
            <Text style={{fontSize: 16, fontWeight: '800', color: colors.text, marginBottom: spacing.md}}>
              Job status
            </Text>
            {statuses.map(s => (
              <Pressable
                key={s}
                onPress={() => {
                  setWorkflowStatus(s);
                  setStatusOpen(false);
                }}
                style={{
                  paddingVertical: spacing.md,
                  borderBottomWidth: 1,
                  borderBottomColor: colors.border,
                }}>
                <Text style={{fontSize: 16, fontWeight: workflowStatus === s ? '800' : '500', color: colors.text}}>
                  {statusLabel[s]}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.formScreenBg,
  },
  sectionCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: spacing.md,
    marginBottom: spacing.lg,
    shadowColor: '#0F172A',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
    gap: 10,
  },
  sectionIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.authTitle,
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.authTitle,
    marginBottom: spacing.xs,
  },
  pageSubtitle: {
    fontSize: 15,
    color: colors.authMuted,
    marginBottom: spacing.lg,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.authTitle,
    marginBottom: spacing.xs,
  },
  inputPill: {
    backgroundColor: colors.jobsFormInputBg,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: spacing.md,
    fontSize: 16,
    color: colors.authTitle,
    marginBottom: spacing.md,
  },
  inputMultiline: {
    minHeight: 120,
    textAlignVertical: 'top',
  },
  budgetRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  budgetPrefix: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.authMuted,
    marginRight: 4,
  },
  budgetInput: {
    flex: 1,
    padding: 0,
    fontSize: 16,
    color: colors.authTitle,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 0,
  },
  statusText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: colors.authMuted,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: 'transparent',
  },
});
