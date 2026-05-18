import {createSlice, PayloadAction} from '@reduxjs/toolkit';

import {saveSyncQueue} from '../../services/localPersistence';
import type {SyncAction, SyncQueueItem, SyncStatus} from '../../types/models';
import {logout} from './authSlice';
import {makeClientId} from '../../utils/ids';
import {nowIso} from '../../utils/time';

type SyncState = {
  queue: SyncQueueItem[];
  isRunning: boolean;
};

const initialState: SyncState = {
  queue: [],
  isRunning: false,
};

function persistQueue(queue: SyncQueueItem[]) {
  void saveSyncQueue(queue);
}

const syncSlice = createSlice({
  name: 'sync',
  initialState,
  reducers: {
    hydrateSyncQueue(state, action: PayloadAction<SyncQueueItem[]>) {
      state.queue = action.payload;
    },
    setSyncRunning(state, action: PayloadAction<boolean>) {
      state.isRunning = action.payload;
    },
    enqueueSync(
      state,
      action: PayloadAction<{
        action: SyncAction;
        clientJobId?: string;
        clientNoteId?: string;
        clientVideoId?: string;
      }>,
    ) {
      const existingIndex = state.queue.findIndex(item => {
        if (action.payload.action === 'create_job' || action.payload.action === 'update_job') {
          return (
            item.clientJobId === action.payload.clientJobId &&
            (item.action === 'create_job' || item.action === 'update_job')
          );
        }

        if (action.payload.action === 'create_note' || action.payload.action === 'update_note') {
          return item.clientNoteId === action.payload.clientNoteId;
        }

        return item.clientVideoId === action.payload.clientVideoId;
      });

      const nextItem: SyncQueueItem = {
        id: existingIndex >= 0 ? state.queue[existingIndex].id : makeClientId('sync'),
        action: action.payload.action,
        clientJobId: action.payload.clientJobId,
        clientNoteId: action.payload.clientNoteId,
        clientVideoId: action.payload.clientVideoId,
        status: 'pending',
        updatedAt: nowIso(),
      };

      if (existingIndex >= 0) {
        state.queue[existingIndex] = nextItem;
      } else {
        state.queue.push(nextItem);
      }

      persistQueue(state.queue);
    },
    updateQueueItemStatus(
      state,
      action: PayloadAction<{
        id: string;
        status: SyncStatus;
        lastError?: string;
      }>,
    ) {
      const item = state.queue.find(entry => entry.id === action.payload.id);
      if (!item) {
        return;
      }

      item.status = action.payload.status;
      item.lastError = action.payload.lastError;
      item.updatedAt = nowIso();
      persistQueue(state.queue);
    },
    removeQueueItem(state, action: PayloadAction<string>) {
      state.queue = state.queue.filter(item => item.id !== action.payload);
      persistQueue(state.queue);
    },
    requeueFailedSync(state) {
      state.queue.forEach(item => {
        if (item.status === 'failed') {
          item.status = 'pending';
          item.lastError = undefined;
          item.updatedAt = nowIso();
        }
      });
      persistQueue(state.queue);
    },
    clearSyncState() {
      return initialState;
    },
  },
  extraReducers: builder => {
    builder.addCase(logout.fulfilled, () => initialState);
  },
});

export const {
  hydrateSyncQueue,
  setSyncRunning,
  enqueueSync,
  updateQueueItemStatus,
  removeQueueItem,
  clearSyncState,
  requeueFailedSync,
} = syncSlice.actions;

export default syncSlice.reducer;
