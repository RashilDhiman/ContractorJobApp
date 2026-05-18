import {useCallback, useMemo, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StatusBar,
  Text,
  TextInput,
  View,
} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {IconClock, IconDollar, IconMapPin, IconSearch} from '../components/AppIcons';
import {FadeIn} from '../components/FadeIn';
import {ScalePressable} from '../components/ScalePressable';
import {SyncBanner} from '../components/SyncBanner';
import {WorkflowStatusPill} from '../components/WorkflowStatusPill';
import {useAppDispatch, useAppSelector} from '../redux/hooks';
import {logout} from '../redux/slices/authSlice';
import {refreshJobsFromServer} from '../redux/slices/jobsSlice';
import type {RootStackParamList} from '../navigation/types';
import {requestSync} from '../services/syncService';
import {store} from '../redux/store';
import {commonStyles} from '../theme/styles';
import {colors, spacing} from '../theme/colors';
import {formatDisplayDate} from '../utils/time';

type Props = NativeStackScreenProps<RootStackParamList, 'Jobs'>;

export function JobListScreen({navigation}: Props) {
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<string>>(null);
  const [query, setQuery] = useState('');
  const {jobIds, jobsById, isLoading, error} = useAppSelector(state => state.jobs);
  const isConnected = useAppSelector(state => state.network.isConnected);
  const user = useAppSelector(state => state.auth.user);
  const syncPending = useAppSelector(state =>
    state.sync.queue.some(item => item.status === 'pending'),
  );
  const isSyncing = useAppSelector(state => state.sync.isRunning);

  const filteredIds = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return jobIds;
    }
    return jobIds.filter(id => {
      const job = jobsById[id];
      if (!job) {
        return false;
      }
      const hay = `${job.title} ${job.clientName} ${job.location} ${job.description}`.toLowerCase();
      return hay.includes(q);
    });
  }, [jobIds, jobsById, query]);

  useFocusEffect(
    useCallback(() => {
      if (isConnected) {
        dispatch(refreshJobsFromServer());
      }
      requestSync(dispatch, store.getState);
    }, [dispatch, isConnected]),
  );

  const firstName = user?.name?.split(' ')[0] ?? 'there';
  const initial = (user?.name?.trim()?.[0] ?? 'C').toUpperCase();
  const syncBusy = isSyncing || syncPending;

  const confirmSignOut = () => {
    Alert.alert('Sign out?', 'You will need to sign in again to view your jobs.', [
      {text: 'Cancel', style: 'cancel'},
      {text: 'Sign out', style: 'destructive', onPress: () => dispatch(logout())},
    ]);
  };

  const onViewAll = () => {
    setQuery('');
    listRef.current?.scrollToOffset({offset: 0, animated: true});
  };

  return (
    <View style={{flex: 1, backgroundColor: colors.jobsScreenBg}}>
      <StatusBar barStyle="dark-content" />
      <View
        style={{
          backgroundColor: colors.jobsHeaderBg,
          paddingTop: insets.top + spacing.sm,
          paddingHorizontal: spacing.lg,
          paddingBottom: spacing.md,
        }}>
        <FadeIn>
          <View style={commonStyles.rowBetween}>
            <View style={{flex: 1, paddingRight: spacing.md}}>
              <Text style={{fontSize: 15, color: colors.muted, fontWeight: '500'}}>Welcome back,</Text>
              <Text style={{fontSize: 26, fontWeight: '800', color: colors.text, marginTop: 2}}>
                {firstName}
              </Text>
            </View>
            <Pressable onPress={confirmSignOut} hitSlop={12}>
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: colors.authPrimary,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Text style={{color: '#FFFFFF', fontWeight: '800', fontSize: 18}}>{initial}</Text>
              </View>
            </Pressable>
          </View>

          <View
            style={{
              marginTop: spacing.md,
              flexDirection: 'row',
              alignItems: 'center',
              borderRadius: 999,
              backgroundColor: colors.jobsFormInputBg,
              paddingHorizontal: spacing.md,
            }}>
            <IconSearch color={colors.authIconMuted} size={20} />
            <TextInput
              placeholder="Search jobs..."
              placeholderTextColor={colors.authMuted}
              value={query}
              onChangeText={setQuery}
              style={{
                flex: 1,
                paddingVertical: 14,
                marginLeft: spacing.sm,
                color: colors.text,
                fontSize: 16,
              }}
            />
          </View>
        </FadeIn>
      </View>

      {error ? (
        <Text style={[commonStyles.errorText, {paddingHorizontal: spacing.lg}]}>{error}</Text>
      ) : null}
      {isLoading ? (
        <ActivityIndicator color={colors.authPrimary} style={{marginTop: spacing.sm}} />
      ) : null}

      <FlatList
        ref={listRef}
        data={filteredIds}
        keyExtractor={item => item}
        style={{flex: 1}}
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.sm,
          paddingBottom: insets.bottom + 140,
        }}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={[commonStyles.rowBetween, {marginBottom: spacing.md}]}>
            <Text style={{fontSize: 17, fontWeight: '700', color: colors.text}}>
              Your Jobs ({jobIds.length})
            </Text>
            <Text style={{color: colors.authPrimary, fontWeight: '700'}} onPress={onViewAll}>
              View All
            </Text>
          </View>
        }
        ListEmptyComponent={
          <FadeIn delay={80}>
            <Text style={[commonStyles.subtitle, {color: colors.authMuted}]}>
              {query.trim()
                ? 'No jobs match your search.'
                : 'No jobs yet. Tap + to create your first job.'}
            </Text>
          </FadeIn>
        }
        renderItem={({item, index}) => {
          const job = jobsById[item];
          if (!job) {
            return null;
          }

          const started = formatDisplayDate(job.startDate);
          const startedLine = started === '—' ? '—' : `Started ${started}`;

          return (
            <FadeIn delay={Math.min(index, 14) * 36}>
              <ScalePressable
                activeScale={0.98}
                containerStyle={{
                  backgroundColor: colors.card,
                  borderRadius: 16,
                  padding: spacing.md,
                  marginBottom: spacing.md,
                  shadowColor: '#0F172A',
                  shadowOffset: {width: 0, height: 4},
                  shadowOpacity: 0.08,
                  shadowRadius: 12,
                  elevation: 3,
                }}
                onPress={() =>
                  navigation.navigate('JobDetail', {clientJobId: job.clientJobId})
                }>
                <View style={commonStyles.rowBetween}>
                  <Text
                    style={{
                      fontSize: 17,
                      fontWeight: '800',
                      color: colors.text,
                      flex: 1,
                      paddingRight: spacing.sm,
                    }}>
                    {job.title}
                  </Text>
                  <WorkflowStatusPill status={job.workflowStatus} />
                </View>

                <Text style={{fontSize: 14, color: colors.authMuted, marginTop: spacing.sm}}>
                  {job.clientName || 'Client'}
                </Text>

                <View
                  style={{
                    flexDirection: 'row',
                    marginTop: spacing.md,
                    alignItems: 'flex-start',
                  }}>
                  <View style={{flex: 1, flexDirection: 'row', alignItems: 'center', minWidth: 0}}>
                    <View
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 18,
                        backgroundColor: colors.jobsSectionBlueTint,
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: spacing.sm,
                      }}>
                      <IconDollar color={colors.authPrimary} size={18} strokeWidth={2} />
                    </View>
                    <Text
                      style={{
                        fontSize: 16,
                        fontWeight: '700',
                        color: colors.authPrimary,
                        flexShrink: 1,
                      }}>
                      ${job.budget.toLocaleString()}
                    </Text>
                  </View>
                  <View style={{flex: 1, flexDirection: 'row', alignItems: 'center', minWidth: 0}}>
                    <View
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 18,
                        backgroundColor: colors.jobsSectionGreenTint,
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: spacing.sm,
                      }}>
                      <IconMapPin color={colors.success} size={18} strokeWidth={2} />
                    </View>
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: '600',
                        color: colors.text,
                        flexShrink: 1,
                      }}
                      numberOfLines={2}>
                      {job.location || '—'}
                    </Text>
                  </View>
                </View>

                <View
                  style={{
                    height: 1,
                    backgroundColor: colors.border,
                    marginVertical: spacing.md,
                  }}
                />

                <View style={{flexDirection: 'row', alignItems: 'center'}}>
                  <IconClock color={colors.authIconMuted} size={16} strokeWidth={1.75} />
                  <Text style={{fontSize: 13, color: colors.authMuted, marginLeft: 8}}>
                    {startedLine}
                  </Text>
                </View>
              </ScalePressable>
            </FadeIn>
          );
        }}
      />

      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          alignItems: 'stretch',
        }}>
        <SyncBanner isConnected={isConnected} isBusy={syncBusy} />
      </View>

      <ScalePressable
        onPress={() => navigation.navigate('JobForm', {})}
        containerStyle={{
          position: 'absolute',
          right: spacing.lg,
          bottom: Math.max(insets.bottom, spacing.md) + 96,
          width: 56,
          height: 56,
          borderRadius: 28,
          backgroundColor: colors.authPrimary,
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: colors.authPrimary,
          shadowOpacity: 0.45,
          shadowRadius: 14,
          shadowOffset: {width: 0, height: 8},
          elevation: 10,
        }}>
        <Text style={{color: '#FFFFFF', fontSize: 28, fontWeight: '300', marginTop: -2}}>+</Text>
      </ScalePressable>
    </View>
  );
}
