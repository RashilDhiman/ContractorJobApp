import NetInfo from '@react-native-community/netinfo';
import {AppState, AppStateStatus} from 'react-native';

import {
  createJobOnServer,
  createNoteOnServer,
  updateJobOnServer,
  updateNoteOnServer,
  uploadSiteVideo,
} from './jobApi';
import {loadSyncQueue} from './localPersistence';
import {forceLogout} from '../redux/slices/authSlice';
import {
  markJobSyncStatus,
  markNoteSyncStatus,
  markVideoSyncStatus,
} from '../redux/slices/jobsSlice';
import {setNetworkConnected} from '../redux/slices/networkSlice';
import {
  hydrateSyncQueue,
  removeQueueItem,
  requeueFailedSync,
  setSyncRunning,
  updateQueueItemStatus,
} from '../redux/slices/syncSlice';
import type {AppDispatch, RootState} from '../redux/store';
import type {SyncQueueItem} from '../types/models';
import {setUnauthorizedHandler} from './apiClient';
import {clearAuthToken} from './secureStorage';

let syncTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleSync(dispatch: AppDispatch, getState: () => RootState) {
  if (syncTimer) {
    clearTimeout(syncTimer);
  }

  syncTimer = setTimeout(() => {
    void runSyncCycle(dispatch, getState);
  }, 400);
}

async function processJobItem(
  dispatch: AppDispatch,
  getState: () => RootState,
  item: SyncQueueItem,
) {
  const state = getState();
  const job = item.clientJobId ? state.jobs.jobsById[item.clientJobId] : undefined;
  if (!job) {
    dispatch(removeQueueItem(item.id));
    return;
  }

  const payload = {
    clientJobId: job.clientJobId,
    title: job.title,
    location: job.location,
    description: job.description,
    budget: job.budget,
  };

  if (item.action === 'create_job') {
    const response = await createJobOnServer(payload);
    dispatch(
      markJobSyncStatus({
        clientJobId: job.clientJobId,
        status: 'synced',
        serverJobId: response.data._id,
      }),
    );
    dispatch(removeQueueItem(item.id));
    return;
  }

  if (!job.serverJobId) {
    return;
  }

  await updateJobOnServer(job.serverJobId, payload);
  dispatch(
    markJobSyncStatus({
      clientJobId: job.clientJobId,
      status: 'synced',
      serverJobId: job.serverJobId,
    }),
  );
  dispatch(removeQueueItem(item.id));
}

async function processNoteItem(
  dispatch: AppDispatch,
  getState: () => RootState,
  item: SyncQueueItem,
) {
  const state = getState();
  const note = item.clientNoteId ? state.jobs.notesById[item.clientNoteId] : undefined;
  const job = item.clientJobId ? state.jobs.jobsById[item.clientJobId] : undefined;

  if (!note || !job) {
    dispatch(removeQueueItem(item.id));
    return;
  }

  if (!job.serverJobId) {
    return;
  }

  if (item.action === 'create_note') {
    const response = await createNoteOnServer(job.serverJobId, {
      clientNoteId: note.clientNoteId,
      text: note.text,
    });
    dispatch(
      markNoteSyncStatus({
        clientNoteId: note.clientNoteId,
        status: 'synced',
        serverNoteId: response.data._id,
      }),
    );
    dispatch(removeQueueItem(item.id));
    return;
  }

  if (!note.serverNoteId) {
    return;
  }

  await updateNoteOnServer(job.serverJobId, note.serverNoteId, {text: note.text});
  dispatch(
    markNoteSyncStatus({
      clientNoteId: note.clientNoteId,
      status: 'synced',
      serverNoteId: note.serverNoteId,
    }),
  );
  dispatch(removeQueueItem(item.id));
}

async function processVideoItem(
  dispatch: AppDispatch,
  getState: () => RootState,
  item: SyncQueueItem,
) {
  const state = getState();
  const job = item.clientJobId ? state.jobs.jobsById[item.clientJobId] : undefined;
  const video = item.clientJobId
    ? state.jobs.videosByJobId[item.clientJobId]
    : undefined;

  if (!job || !video || video.clientVideoId !== item.clientVideoId) {
    dispatch(removeQueueItem(item.id));
    return;
  }

  if (!job.serverJobId) {
    return;
  }

  const formData = new FormData();
  formData.append('clientVideoId', video.clientVideoId);
  formData.append('image', {
    uri: video.localUri,
    name: video.fileName,
    type: video.mimeType,
  } as unknown as Blob);

  await uploadSiteVideo(job.serverJobId, formData);
  dispatch(
    markVideoSyncStatus({
      jobClientJobId: job.clientJobId,
      status: 'synced',
    }),
  );
  dispatch(removeQueueItem(item.id));
}

async function runSyncCycle(dispatch: AppDispatch, getState: () => RootState) {
  const state = getState();
  if (!state.auth.token || !state.network.isConnected || state.sync.isRunning) {
    return;
  }

  dispatch(setSyncRunning(true));

  try {
    const jobItems = state.sync.queue.filter(
      item =>
        (item.action === 'create_job' || item.action === 'update_job') &&
        item.status === 'pending',
    );

    for (const item of jobItems) {
      try {
        await processJobItem(dispatch, getState, item);
        dispatch(updateQueueItemStatus({id: item.id, status: 'synced'}));
      } catch (error) {
        dispatch(
          updateQueueItemStatus({
            id: item.id,
            status: 'failed',
            lastError: error instanceof Error ? error.message : 'Job sync failed.',
          }),
        );
        dispatch(
          markJobSyncStatus({
            clientJobId: item.clientJobId ?? '',
            status: 'failed',
          }),
        );
      }
    }

    const noteItems = getState().sync.queue.filter(
      item =>
        (item.action === 'create_note' || item.action === 'update_note') &&
        item.status === 'pending',
    );

    for (const item of noteItems) {
      try {
        await processNoteItem(dispatch, getState, item);
        dispatch(updateQueueItemStatus({id: item.id, status: 'synced'}));
      } catch (error) {
        dispatch(
          updateQueueItemStatus({
            id: item.id,
            status: 'failed',
            lastError: error instanceof Error ? error.message : 'Note sync failed.',
          }),
        );
        if (item.clientNoteId) {
          dispatch(
            markNoteSyncStatus({
              clientNoteId: item.clientNoteId,
              status: 'failed',
            }),
          );
        }
      }
    }

    const videoItems = getState().sync.queue.filter(
      item => item.action === 'upload_video' && item.status === 'pending',
    );

    for (const item of videoItems) {
      try {
        await processVideoItem(dispatch, getState, item);
        dispatch(updateQueueItemStatus({id: item.id, status: 'synced'}));
      } catch (error) {
        dispatch(
          updateQueueItemStatus({
            id: item.id,
            status: 'failed',
            lastError: error instanceof Error ? error.message : 'Video upload failed.',
          }),
        );
        if (item.clientJobId) {
          dispatch(
            markVideoSyncStatus({
              jobClientJobId: item.clientJobId,
              status: 'failed',
            }),
          );
        }
      }
    }
  } finally {
    dispatch(setSyncRunning(false));
    if (getState().sync.queue.some(item => item.status === 'pending')) {
      scheduleSync(dispatch, getState);
    }
  }
}

export function startSyncEngine(
  dispatch: AppDispatch,
  getState: () => RootState,
) {
  setUnauthorizedHandler(() => {
    void clearAuthToken();
    dispatch(forceLogout());
  });

  void loadSyncQueue().then(queue => {
    dispatch(hydrateSyncQueue(queue));
    scheduleSync(dispatch, getState);
  });

  const unsubscribeNetInfo = NetInfo.addEventListener(state => {
    const isConnected = Boolean(state.isConnected && state.isInternetReachable !== false);
    dispatch(setNetworkConnected(isConnected));
    if (isConnected) {
      dispatch(requeueFailedSync());
      scheduleSync(dispatch, getState);
    }
  });

  const handleAppState = (nextState: AppStateStatus) => {
    if (nextState === 'active') {
      scheduleSync(dispatch, getState);
    }
  };

  const appStateSubscription = AppState.addEventListener('change', handleAppState);

  return () => {
    unsubscribeNetInfo();
    appStateSubscription.remove();
    if (syncTimer) {
      clearTimeout(syncTimer);
    }
  };
}

export function requestSync(dispatch: AppDispatch, getState: () => RootState) {
  scheduleSync(dispatch, getState);
}
