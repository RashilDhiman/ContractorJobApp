import AsyncStorage from '@react-native-async-storage/async-storage';

import type {
  JobRecord,
  NoteRecord,
  SyncQueueItem,
  VideoRecord,
} from '../types/models';

const JOBS_KEY = '@cjm/jobs';
const NOTES_KEY = '@cjm/notes';
const VIDEOS_KEY = '@cjm/videos';
const QUEUE_KEY = '@cjm/sync_queue';

export type PersistedJobsState = {
  jobsById: Record<string, JobRecord>;
  jobIds: string[];
  notesById: Record<string, NoteRecord>;
  notesByJobId: Record<string, string[]>;
  videosByJobId: Record<string, VideoRecord>;
};

export async function loadPersistedJobsState(): Promise<PersistedJobsState> {
  const [jobsRaw, notesRaw, videosRaw] = await Promise.all([
    AsyncStorage.getItem(JOBS_KEY),
    AsyncStorage.getItem(NOTES_KEY),
    AsyncStorage.getItem(VIDEOS_KEY),
  ]);

  const jobsById = jobsRaw ? (JSON.parse(jobsRaw) as Record<string, JobRecord>) : {};
  const notesById = notesRaw
    ? (JSON.parse(notesRaw) as Record<string, NoteRecord>)
    : {};
  const videosByJobId = videosRaw
    ? (JSON.parse(videosRaw) as Record<string, VideoRecord>)
    : {};

  const jobIds = Object.values(jobsById)
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
    .map(job => job.clientJobId);

  const notesByJobId: Record<string, string[]> = {};
  Object.values(notesById).forEach(note => {
    if (!notesByJobId[note.jobClientJobId]) {
      notesByJobId[note.jobClientJobId] = [];
    }
    notesByJobId[note.jobClientJobId].push(note.clientNoteId);
  });

  return {
    jobsById,
    jobIds,
    notesById,
    notesByJobId,
    videosByJobId,
  };
}

export async function saveJobsSnapshot(
  jobsById: Record<string, JobRecord>,
): Promise<void> {
  await AsyncStorage.setItem(JOBS_KEY, JSON.stringify(jobsById));
}

export async function saveNotesSnapshot(
  notesById: Record<string, NoteRecord>,
): Promise<void> {
  await AsyncStorage.setItem(NOTES_KEY, JSON.stringify(notesById));
}

export async function saveVideosSnapshot(
  videosByJobId: Record<string, VideoRecord>,
): Promise<void> {
  await AsyncStorage.setItem(VIDEOS_KEY, JSON.stringify(videosByJobId));
}

export async function loadSyncQueue(): Promise<SyncQueueItem[]> {
  const raw = await AsyncStorage.getItem(QUEUE_KEY);
  return raw ? (JSON.parse(raw) as SyncQueueItem[]) : [];
}

export async function saveSyncQueue(queue: SyncQueueItem[]): Promise<void> {
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
}

export async function clearPersistedData(): Promise<void> {
  await Promise.all([
    AsyncStorage.removeItem(JOBS_KEY),
    AsyncStorage.removeItem(NOTES_KEY),
    AsyncStorage.removeItem(VIDEOS_KEY),
    AsyncStorage.removeItem(QUEUE_KEY),
  ]);
}
