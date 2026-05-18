import {useCallback, useEffect, useMemo, useState} from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  View,
} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {launchImageLibrary} from 'react-native-image-picker';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {
  IconCamera,
  IconCheck,
  IconClock,
  IconDocumentTab,
  IconDollar,
  IconMapPin,
  IconNotesTab,
  IconUpload,
  IconUser,
  IconVideoTab,
} from '../components/AppIcons';
import {FadeIn} from '../components/FadeIn';
import {PrimaryGradientButton} from '../components/PrimaryGradientButton';
import {SyncStatusPill} from '../components/SyncStatusPill';
import {ScalePressable} from '../components/ScalePressable';
import {ScreenBackButton} from '../components/ScreenBackButton';
import {SyncBanner} from '../components/SyncBanner';
import {useAppDispatch, useAppSelector} from '../redux/hooks';
import {
  refreshJobDetailsFromServer,
  saveNoteAndQueue,
  saveVideoAndQueue,
} from '../redux/slices/jobsSlice';
import type {JobWorkflowStatus} from '../types/models';
import type {RootStackParamList} from '../navigation/types';
import {requestSync} from '../services/syncService';
import {store} from '../redux/store';
import {commonStyles} from '../theme/styles';
import {colors, spacing} from '../theme/colors';
import {formatDisplayDate, formatRelativeTime} from '../utils/time';

type Props = NativeStackScreenProps<RootStackParamList, 'JobDetail'>;
type DetailTab = 'overview' | 'notes' | 'video';

const cardShadow = {
  backgroundColor: colors.card,
  borderRadius: 16,
  shadowColor: '#0F172A',
  shadowOffset: {width: 0, height: 4},
  shadowOpacity: 0.08,
  shadowRadius: 12,
  elevation: 3,
};

function BudgetCornerBadge({status}: {status: JobWorkflowStatus}) {
  const wrap = {
    position: 'absolute' as const,
    top: 12,
    left: 12,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.22)',
    gap: 6,
  };

  if (status === 'active') {
    return (
      <View style={wrap}>
        <IconCheck color="#DCFCE7" size={14} strokeWidth={2.5} />
        <Text style={{color: '#FFFFFF', fontWeight: '800', fontSize: 12}}>Active</Text>
      </View>
    );
  }
  if (status === 'pending') {
    return (
      <View style={wrap}>
        <Text style={{color: '#FEF3C7', fontWeight: '800', fontSize: 12}}>Pending</Text>
      </View>
    );
  }
  return (
    <View style={wrap}>
      <Text style={{color: '#DBEAFE', fontWeight: '800', fontSize: 12}}>Completed</Text>
    </View>
  );
}

export function JobDetailScreen({navigation, route}: Props) {
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const {clientJobId, initialTab} = route.params;
  const job = useAppSelector(state => state.jobs.jobsById[clientJobId]);
  const noteIds = useAppSelector(state => state.jobs.notesByJobId[clientJobId] ?? []);
  const notes = useAppSelector(state => state.jobs.notesById);
  const video = useAppSelector(state => state.jobs.videosByJobId[clientJobId]);
  const isConnected = useAppSelector(state => state.network.isConnected);
  const syncPending = useAppSelector(state =>
    state.sync.queue.some(item => item.status === 'pending'),
  );
  const isSyncing = useAppSelector(state => state.sync.isRunning);

  const [tab, setTab] = useState<DetailTab>(initialTab ?? 'overview');
  const [noteText, setNoteText] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);

  useEffect(() => {
    setTab(initialTab ?? 'overview');
  }, [initialTab, clientJobId]);

  useFocusEffect(
    useCallback(() => {
      if (job?.serverJobId && isConnected) {
        dispatch(refreshJobDetailsFromServer(job.serverJobId));
      }
      requestSync(dispatch, store.getState);
    }, [dispatch, isConnected, job?.serverJobId]),
  );

  const editingNote = useMemo(
    () => (editingNoteId ? notes[editingNoteId] : undefined),
    [editingNoteId, notes],
  );

  const syncBusy = isSyncing || syncPending;
  const scrollBottomPad = Math.max(insets.bottom, spacing.md) + 110;

  if (!job) {
    return (
      <View style={{flex: 1, backgroundColor: colors.jobsScreenBg, padding: spacing.lg}}>
        <StatusBar barStyle="dark-content" />
        <ScreenBackButton variant="floating" onPress={() => navigation.goBack()} />
        <FadeIn>
          <Text style={{fontSize: 22, fontWeight: '800', color: colors.authTitle}}>Job not found</Text>
        </FadeIn>
      </View>
    );
  }

  const handleSaveNote = () => {
    if (!noteText.trim()) {
      return;
    }

    dispatch(
      saveNoteAndQueue({
        clientNoteId: editingNote?.clientNoteId,
        jobClientJobId: clientJobId,
        text: noteText.trim(),
      }),
    );
    setNoteText('');
    setEditingNoteId(null);
    requestSync(dispatch, store.getState);
  };

  const handlePickVideo = async () => {
    const result = await launchImageLibrary({
      mediaType: 'video',
      selectionLimit: 1,
    });

    if (result.didCancel || !result.assets?.[0]?.uri) {
      return;
    }

    const asset = result.assets[0];
    if (!asset.uri) {
      return;
    }

    dispatch(
      saveVideoAndQueue({
        jobClientJobId: clientJobId,
        localUri: asset.uri,
        fileName: asset.fileName ?? `site-video-${Date.now()}.mp4`,
        mimeType: asset.type ?? 'video/mp4',
      }),
    );
    requestSync(dispatch, store.getState);
    Alert.alert('Video queued', 'The site video will upload when the device is online.');
  };

  const tabRow = (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: colors.jobsFormInputBg,
        borderRadius: 14,
        padding: 4,
        marginTop: spacing.md,
      }}>
      {(
        [
          {key: 'overview' as const, label: 'Overview', Icon: IconDocumentTab},
          {key: 'notes' as const, label: 'Notes', Icon: IconNotesTab},
          {key: 'video' as const, label: 'Video', Icon: IconVideoTab},
        ] as const
      ).map(({key, label, Icon}) => {
        const active = tab === key;
        const c = active ? colors.authPrimary : colors.authMuted;
        return (
          <Pressable
            key={key}
            onPress={() => setTab(key)}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: 10,
              borderRadius: 12,
              backgroundColor: active ? '#FFFFFF' : 'transparent',
              shadowColor: active ? '#0F172A' : 'transparent',
              shadowOffset: {width: 0, height: 2},
              shadowOpacity: active ? 0.08 : 0,
              shadowRadius: 6,
              elevation: active ? 2 : 0,
            }}>
            <Icon size={18} color={c} strokeWidth={2} />
            <Text style={{marginLeft: 6, fontWeight: '700', fontSize: 14, color: c}}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );

  return (
    <View style={{flex: 1, backgroundColor: colors.jobsScreenBg}}>
      <StatusBar barStyle="dark-content" />
      <View
        style={{
          backgroundColor: colors.jobsHeaderBg,
          paddingTop: insets.top + spacing.sm,
          paddingHorizontal: spacing.lg,
          paddingBottom: spacing.sm,
        }}>
        <ScreenBackButton variant="floating" onPress={() => navigation.goBack()} />

        <View style={[commonStyles.rowBetween, {alignItems: 'flex-start'}]}>
          <View style={{flex: 1, paddingRight: spacing.sm}}>
            <Text style={{fontSize: 22, fontWeight: '800', color: colors.authTitle}}>{job.title}</Text>
            <Text style={{marginTop: 4, color: colors.authMuted, fontSize: 15}}>
              {job.clientName || 'Client'}
            </Text>
          </View>
          <ScalePressable
            onPress={() => navigation.navigate('JobForm', {clientJobId})}
            containerStyle={{
              backgroundColor: colors.authPrimary,
              borderRadius: 12,
              paddingVertical: spacing.sm,
              paddingHorizontal: spacing.md,
            }}>
            <Text style={{color: '#FFFFFF', fontWeight: '700'}}>Edit</Text>
          </ScalePressable>
        </View>

        {tabRow}
      </View>

      <View style={{flex: 1}}>
        {tab === 'overview' ? (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              paddingHorizontal: spacing.lg,
              paddingTop: spacing.md,
              paddingBottom: scrollBottomPad,
            }}
            showsVerticalScrollIndicator={false}>
            <FadeIn>
              <View
                style={{
                  borderRadius: 16,
                  backgroundColor: colors.authPrimary,
                  padding: spacing.lg,
                  paddingTop: 44,
                  position: 'relative',
                  overflow: 'hidden',
                }}>
                <BudgetCornerBadge status={job.workflowStatus} />
                <View style={{flexDirection: 'row', alignItems: 'center'}}>
                  <IconDollar color="#FFFFFF" size={32} strokeWidth={2.25} />
                  <View style={{marginLeft: spacing.md, flex: 1}}>
                    <Text style={{color: 'rgba(255,255,255,0.9)', fontWeight: '600', fontSize: 13}}>
                      Total Budget
                    </Text>
                    <Text style={{color: '#FFFFFF', fontSize: 28, fontWeight: '800', marginTop: 4}}>
                      ${job.budget.toLocaleString()}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={{flexDirection: 'row', gap: spacing.md, marginTop: spacing.md}}>
                <View style={[{flex: 1, padding: spacing.md}, cardShadow]}>
                  <View
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 18,
                      backgroundColor: colors.jobsSectionGreenTint,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: spacing.sm,
                    }}>
                    <IconMapPin color={colors.success} size={18} strokeWidth={2} />
                  </View>
                  <Text style={{color: colors.authMuted, fontSize: 12, fontWeight: '600'}}>Location</Text>
                  <Text style={{color: colors.authTitle, fontWeight: '800', marginTop: 4}} numberOfLines={2}>
                    {job.location || '—'}
                  </Text>
                </View>
                <View style={[{flex: 1, padding: spacing.md}, cardShadow]}>
                  <View
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 18,
                      backgroundColor: colors.jobsSectionAmberTint,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: spacing.sm,
                    }}>
                    <IconClock color={colors.jobsSectionAmber} size={18} strokeWidth={2} />
                  </View>
                  <Text style={{color: colors.authMuted, fontSize: 12, fontWeight: '600'}}>Started</Text>
                  <Text style={{color: colors.authTitle, fontWeight: '800', marginTop: 4}}>
                    {formatDisplayDate(job.startDate)}
                  </Text>
                </View>
              </View>

              <View style={[{marginTop: spacing.md, padding: spacing.md}, cardShadow]}>
                <View style={{flexDirection: 'row', alignItems: 'flex-start'}}>
                  <View
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      borderWidth: 2,
                      borderColor: colors.authPrimary,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: spacing.md,
                    }}>
                    <IconUser color={colors.authPrimary} size={22} strokeWidth={2} />
                  </View>
                  <View style={{flex: 1}}>
                    <Text style={{fontSize: 16, fontWeight: '800', color: colors.authTitle}}>
                      Client Information
                    </Text>
                    <Text style={{fontSize: 15, color: colors.authMuted, marginTop: 4}}>
                      {job.clientName || '—'}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={[{marginTop: spacing.md, padding: spacing.md}, cardShadow]}>
                <Text style={{fontSize: 16, fontWeight: '800', color: colors.authTitle, marginBottom: spacing.sm}}>
                  Description
                </Text>
                <Text style={{color: colors.authMuted, lineHeight: 22, fontSize: 15}}>
                  {job.description || 'No description yet.'}
                </Text>
              </View>
            </FadeIn>
          </ScrollView>
        ) : null}

        {tab === 'notes' ? (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              paddingHorizontal: spacing.lg,
              paddingTop: spacing.md,
              paddingBottom: scrollBottomPad,
            }}
            showsVerticalScrollIndicator={false}>
            <FadeIn>
              <View style={[{padding: spacing.md, marginBottom: spacing.md}, cardShadow]}>
                <TextInput
                  placeholder="Add a new note..."
                  placeholderTextColor={colors.authMuted}
                  multiline
                  style={{
                    minHeight: 88,
                    textAlignVertical: 'top',
                    backgroundColor: colors.jobsFormInputBg,
                    borderRadius: 14,
                    padding: spacing.md,
                    fontSize: 16,
                    color: colors.authTitle,
                  }}
                  value={noteText}
                  onChangeText={setNoteText}
                />
                <View style={{marginTop: spacing.md}}>
                  <PrimaryGradientButton
                    title={editingNote ? 'Update Note' : '+ Add Note'}
                    onPress={handleSaveNote}
                    disabled={!noteText.trim()}
                  />
                </View>
              </View>

              {noteIds.map((noteId, index) => {
                const note = notes[noteId];
                if (!note) {
                  return null;
                }

                return (
                  <FadeIn key={note.clientNoteId} delay={Math.min(index, 10) * 32}>
                    <Pressable
                      onPress={() => {
                        setEditingNoteId(note.clientNoteId);
                        setNoteText(note.text);
                      }}
                      style={{
                        marginTop: spacing.md,
                        flexDirection: 'row',
                        borderRadius: 16,
                        overflow: 'hidden',
                        backgroundColor: colors.card,
                        shadowColor: '#0F172A',
                        shadowOffset: {width: 0, height: 4},
                        shadowOpacity: 0.08,
                        shadowRadius: 12,
                        elevation: 3,
                      }}>
                      <View style={{width: 4, backgroundColor: colors.authPrimary}} />
                      <View style={{flex: 1, padding: spacing.md}}>
                        <Text style={{color: colors.authTitle, lineHeight: 22, fontSize: 15}}>{note.text}</Text>
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            marginTop: spacing.sm,
                            flexWrap: 'wrap',
                            gap: spacing.sm,
                          }}>
                          <View style={{flexDirection: 'row', alignItems: 'center'}}>
                            <IconClock color={colors.authIconMuted} size={14} strokeWidth={1.75} />
                            <Text style={{color: colors.authMuted, fontSize: 12, marginLeft: 6}}>
                              {formatRelativeTime(note.updatedAt)}
                            </Text>
                          </View>
                          <SyncStatusPill status={note.syncStatus} />
                        </View>
                      </View>
                    </Pressable>
                  </FadeIn>
                );
              })}
            </FadeIn>
          </ScrollView>
        ) : null}

        {tab === 'video' ? (
          <ScrollView
            contentContainerStyle={{
              paddingHorizontal: spacing.lg,
              paddingTop: spacing.md,
              paddingBottom: scrollBottomPad,
            }}
            showsVerticalScrollIndicator={false}>
            <FadeIn>
              <View
                style={[
                  cardShadow,
                  {
                    marginTop: spacing.sm,
                    borderWidth: 1,
                    borderColor: colors.videoDropzoneBorder,
                    padding: spacing.xl,
                    alignItems: 'center',
                  },
                ]}>
                <View
                  style={{
                    width: 72,
                    height: 72,
                    borderRadius: 16,
                    backgroundColor: colors.videoIconTileBg,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <IconUpload color={colors.authPrimary} size={36} strokeWidth={1.75} />
                </View>
                <Text
                  style={{
                    fontWeight: '700',
                    color: colors.authTitle,
                    marginTop: spacing.md,
                    fontSize: 17,
                  }}>
                  Upload Site Video
                </Text>
                <Text
                  style={{
                    color: colors.authMuted,
                    marginTop: spacing.xs,
                    textAlign: 'center',
                    fontSize: 14,
                  }}>
                  Drag and drop or click to browse
                </Text>
                <ScalePressable
                  containerStyle={{
                    marginTop: spacing.md,
                    backgroundColor: colors.authPrimary,
                    borderRadius: 12,
                    paddingVertical: spacing.sm,
                    paddingHorizontal: spacing.lg,
                  }}
                  onPress={handlePickVideo}>
                  <Text style={{color: '#FFFFFF', fontWeight: '700'}}>Browse Files</Text>
                </ScalePressable>
              </View>

              {video ? (
                <View style={[{marginTop: spacing.lg, padding: spacing.md}, cardShadow]}>
                  <Text style={{color: colors.authTitle}}>{video.fileName}</Text>
                  <View style={{marginTop: spacing.sm, alignSelf: 'flex-start'}}>
                    <SyncStatusPill status={video.syncStatus} />
                  </View>
                </View>
              ) : (
                <View
                  style={[
                    cardShadow,
                    {
                      marginTop: spacing.lg,
                      paddingVertical: spacing.xl + spacing.sm,
                      paddingHorizontal: spacing.md,
                      alignItems: 'center',
                    },
                  ]}>
                  <IconCamera color={colors.authMuted} size={48} strokeWidth={1.6} />
                  <Text style={{color: colors.authMuted, marginTop: spacing.sm, fontWeight: '600'}}>
                    No videos uploaded yet
                  </Text>
                </View>
              )}
            </FadeIn>
          </ScrollView>
        ) : null}
      </View>

      <View style={{alignItems: 'stretch'}}>
        <SyncBanner isConnected={isConnected} isBusy={syncBusy} />
      </View>
    </View>
  );
}
