import {createAsyncThunk, createSlice, PayloadAction} from '@reduxjs/toolkit';

import {
  loadPersistedJobsState,
  saveJobsSnapshot,
  saveNotesSnapshot,
  saveVideosSnapshot,
} from '../../services/localPersistence';
import {fetchJobDetails, fetchJobs} from '../../services/jobApi';
import {logout} from './authSlice';
import type {
  JobRecord,
  JobWorkflowStatus,
  NoteRecord,
  ServerJob,
  ServerJobDetails,
  ServerNote,
  SyncStatus,
  VideoRecord,
} from '../../types/models';
import {hydrateJobRecord} from '../../types/models';
import {makeClientId} from '../../utils/ids';
import {nowIso} from '../../utils/time';
import type {AppDispatch, RootState} from '../store';
import {enqueueSync} from './syncSlice';

type JobsState = {
  jobsById: Record<string, JobRecord>;
  jobIds: string[];
  notesById: Record<string, NoteRecord>;
  notesByJobId: Record<string, string[]>;
  videosByJobId: Record<string, VideoRecord>;
  isLoading: boolean;
  error: string | null;
};

const initialState: JobsState = {
  jobsById: {},
  jobIds: [],
  notesById: {},
  notesByJobId: {},
  videosByJobId: {},
  isLoading: false,
  error: null,
};

function sortJobIds(jobsById: Record<string, JobRecord>): string[] {
  return Object.values(jobsById)
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
    .map(job => job.clientJobId);
}

function persistJobs(jobsById: Record<string, JobRecord>) {
  void saveJobsSnapshot(jobsById);
}

function persistNotes(notesById: Record<string, NoteRecord>) {
  void saveNotesSnapshot(notesById);
}

function persistVideos(videosByJobId: Record<string, VideoRecord>) {
  void saveVideosSnapshot(videosByJobId);
}

function upsertServerJob(state: JobsState, serverJob: ServerJob) {
  const existing = state.jobsById[serverJob.clientJobId];
  const nextJob: JobRecord = {
    clientJobId: serverJob.clientJobId,
    serverJobId: serverJob._id,
    title: serverJob.title,
    location: serverJob.location,
    description: serverJob.description,
    budget: serverJob.budget,
    clientName: existing?.clientName ?? '',
    startDate: existing?.startDate ?? '',
    workflowStatus: existing?.workflowStatus ?? 'active',
    syncStatus: existing?.syncStatus === 'pending' ? existing.syncStatus : 'synced',
    updatedAt: serverJob.updatedAt,
  };

  if (existing?.syncStatus === 'pending') {
    nextJob.title = existing.title;
    nextJob.location = existing.location;
    nextJob.description = existing.description;
    nextJob.budget = existing.budget;
    nextJob.clientName = existing.clientName ?? '';
    nextJob.startDate = existing.startDate ?? '';
    nextJob.workflowStatus = existing.workflowStatus ?? 'active';
    nextJob.updatedAt = existing.updatedAt;
  }

  state.jobsById[serverJob.clientJobId] = nextJob;
}

function upsertServerNote(state: JobsState, note: ServerNote, jobClientJobId: string) {
  const existing = state.notesById[note.clientNoteId];
  const nextNote: NoteRecord = {
    clientNoteId: note.clientNoteId,
    serverNoteId: note._id,
    jobClientJobId,
    text: note.text,
    syncStatus: existing?.syncStatus === 'pending' ? existing.syncStatus : 'synced',
    updatedAt: note.updatedAt,
  };

  if (existing?.syncStatus === 'pending') {
    nextNote.text = existing.text;
    nextNote.updatedAt = existing.updatedAt;
  }

  state.notesById[note.clientNoteId] = nextNote;
  if (!state.notesByJobId[jobClientJobId]) {
    state.notesByJobId[jobClientJobId] = [];
  }
  if (!state.notesByJobId[jobClientJobId].includes(note.clientNoteId)) {
    state.notesByJobId[jobClientJobId].push(note.clientNoteId);
  }
}

export const hydrateJobsState = createAsyncThunk(
  'jobs/hydrate',
  async () => loadPersistedJobsState(),
);

export const refreshJobsFromServer = createAsyncThunk(
  'jobs/refresh',
  async (_, {rejectWithValue}) => {
    try {
      const response = await fetchJobs();
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Unable to refresh jobs.',
      );
    }
  },
);

export const refreshJobDetailsFromServer = createAsyncThunk(
  'jobs/refreshDetails',
  async (serverJobId: string, {rejectWithValue}) => {
    try {
      const response = await fetchJobDetails(serverJobId);
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Unable to refresh job details.',
      );
    }
  },
);

const jobsSlice = createSlice({
  name: 'jobs',
  initialState,
  reducers: {
    saveJobLocally(
      state,
      action: PayloadAction<{
        clientJobId?: string;
        title: string;
        location: string;
        description: string;
        budget: number;
        clientName?: string;
        startDate?: string;
        workflowStatus?: JobWorkflowStatus;
      }>,
    ) {
      const clientJobId = action.payload.clientJobId ?? makeClientId('job');
      const existing = state.jobsById[clientJobId];
      const nextJob: JobRecord = {
        clientJobId,
        serverJobId: existing?.serverJobId,
        title: action.payload.title,
        location: action.payload.location,
        description: action.payload.description,
        budget: action.payload.budget,
        clientName: action.payload.clientName ?? existing?.clientName ?? '',
        startDate: action.payload.startDate ?? existing?.startDate ?? '',
        workflowStatus: action.payload.workflowStatus ?? existing?.workflowStatus ?? 'active',
        syncStatus: 'pending',
        updatedAt: nowIso(),
      };

      state.jobsById[clientJobId] = nextJob;
      state.jobIds = sortJobIds(state.jobsById);
      persistJobs(state.jobsById);
    },
    saveNoteLocally(
      state,
      action: PayloadAction<{
        clientNoteId?: string;
        jobClientJobId: string;
        text: string;
      }>,
    ) {
      const clientNoteId = action.payload.clientNoteId ?? makeClientId('note');
      const existing = state.notesById[clientNoteId];
      const nextNote: NoteRecord = {
        clientNoteId,
        serverNoteId: existing?.serverNoteId,
        jobClientJobId: action.payload.jobClientJobId,
        text: action.payload.text,
        syncStatus: 'pending',
        updatedAt: nowIso(),
      };

      state.notesById[clientNoteId] = nextNote;
      if (!state.notesByJobId[action.payload.jobClientJobId]) {
        state.notesByJobId[action.payload.jobClientJobId] = [];
      }
      if (!state.notesByJobId[action.payload.jobClientJobId].includes(clientNoteId)) {
        state.notesByJobId[action.payload.jobClientJobId].push(clientNoteId);
      }
      persistNotes(state.notesById);
    },
    saveVideoLocally(
      state,
      action: PayloadAction<{
        clientVideoId: string;
        jobClientJobId: string;
        localUri: string;
        fileName: string;
        mimeType: string;
      }>,
    ) {
      const clientVideoId = action.payload.clientVideoId;
      const job = state.jobsById[action.payload.jobClientJobId];
      const nextVideo: VideoRecord = {
        clientVideoId,
        jobClientJobId: action.payload.jobClientJobId,
        serverJobId: job?.serverJobId,
        localUri: action.payload.localUri,
        fileName: action.payload.fileName,
        mimeType: action.payload.mimeType,
        syncStatus: 'pending',
        updatedAt: nowIso(),
      };

      state.videosByJobId[action.payload.jobClientJobId] = nextVideo;
      persistVideos(state.videosByJobId);
    },
    markJobSyncStatus(
      state,
      action: PayloadAction<{clientJobId: string; status: SyncStatus; serverJobId?: string}>,
    ) {
      const job = state.jobsById[action.payload.clientJobId];
      if (!job) {
        return;
      }

      job.syncStatus = action.payload.status;
      if (action.payload.serverJobId) {
        job.serverJobId = action.payload.serverJobId;
      }
      job.updatedAt = nowIso();
      persistJobs(state.jobsById);
    },
    markNoteSyncStatus(
      state,
      action: PayloadAction<{
        clientNoteId: string;
        status: SyncStatus;
        serverNoteId?: string;
      }>,
    ) {
      const note = state.notesById[action.payload.clientNoteId];
      if (!note) {
        return;
      }

      note.syncStatus = action.payload.status;
      if (action.payload.serverNoteId) {
        note.serverNoteId = action.payload.serverNoteId;
      }
      note.updatedAt = nowIso();
      persistNotes(state.notesById);
    },
    markVideoSyncStatus(
      state,
      action: PayloadAction<{
        jobClientJobId: string;
        status: SyncStatus;
      }>,
    ) {
      const video = state.videosByJobId[action.payload.jobClientJobId];
      if (!video) {
        return;
      }

      video.syncStatus = action.payload.status;
      video.updatedAt = nowIso();
      persistVideos(state.videosByJobId);
    },
    clearJobsState() {
      return initialState;
    },
  },
  extraReducers: builder => {
    builder
      .addCase(hydrateJobsState.fulfilled, (state, action) => {
        const jobsById: Record<string, JobRecord> = {};
        Object.values(action.payload.jobsById).forEach(job => {
          jobsById[job.clientJobId] = hydrateJobRecord(job);
        });
        state.jobsById = jobsById;
        state.jobIds = sortJobIds(jobsById);
        state.notesById = action.payload.notesById;
        state.notesByJobId = action.payload.notesByJobId;
        state.videosByJobId = action.payload.videosByJobId;
      })
      .addCase(refreshJobsFromServer.pending, state => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(refreshJobsFromServer.fulfilled, (state, action) => {
        state.isLoading = false;
        action.payload.forEach(job => upsertServerJob(state, job));
        state.jobIds = sortJobIds(state.jobsById);
        persistJobs(state.jobsById);
      })
      .addCase(refreshJobsFromServer.rejected, (state, action) => {
        state.isLoading = false;
        state.error =
          typeof action.payload === 'string'
            ? action.payload
            : 'Unable to refresh jobs.';
      })
      .addCase(refreshJobDetailsFromServer.fulfilled, (state, action) => {
        const details = action.payload as ServerJobDetails;
        upsertServerJob(state, details);
        details.notes.forEach(note => upsertServerNote(state, note, details.clientJobId));
        state.jobIds = sortJobIds(state.jobsById);
        persistJobs(state.jobsById);
        persistNotes(state.notesById);
      })
      .addCase(logout.fulfilled, () => initialState);
  },
});

export const {
  saveJobLocally,
  saveNoteLocally,
  saveVideoLocally,
  markJobSyncStatus,
  markNoteSyncStatus,
  markVideoSyncStatus,
  clearJobsState,
} = jobsSlice.actions;

export const saveJobAndQueue =
  (input: {
    clientJobId?: string;
    title: string;
    location: string;
    description: string;
    budget: number;
    clientName?: string;
    startDate?: string;
    workflowStatus?: JobWorkflowStatus;
  }) =>
  (dispatch: AppDispatch, getState: () => RootState) => {
    const clientJobId = input.clientJobId ?? makeClientId('job');
    const existing = getState().jobs.jobsById[clientJobId];
    dispatch(
      saveJobLocally({
        ...input,
        clientJobId,
      }),
    );
    dispatch(
      enqueueSync({
        action: existing?.serverJobId ? 'update_job' : 'create_job',
        clientJobId,
      }),
    );
    return clientJobId;
  };

export const saveNoteAndQueue =
  (input: {clientNoteId?: string; jobClientJobId: string; text: string}) =>
  (dispatch: AppDispatch, getState: () => RootState) => {
    const clientNoteId = input.clientNoteId ?? makeClientId('note');
    const existing = getState().jobs.notesById[clientNoteId];
    dispatch(
      saveNoteLocally({
        ...input,
        clientNoteId,
      }),
    );
    dispatch(
      enqueueSync({
        action: existing?.serverNoteId ? 'update_note' : 'create_note',
        clientJobId: input.jobClientJobId,
        clientNoteId,
      }),
    );
    return clientNoteId;
  };

export const saveVideoAndQueue =
  (input: {
    jobClientJobId: string;
    localUri: string;
    fileName: string;
    mimeType: string;
  }) =>
  (dispatch: AppDispatch) => {
    const clientVideoId = makeClientId('video');
    dispatch(
      saveVideoLocally({
        ...input,
        clientVideoId,
      }),
    );
    dispatch(
      enqueueSync({
        action: 'upload_video',
        clientJobId: input.jobClientJobId,
        clientVideoId,
      }),
    );
  };

export default jobsSlice.reducer;
