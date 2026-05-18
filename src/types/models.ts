export type SyncStatus = 'pending' | 'failed' | 'synced';

/** Job lifecycle in the UI (Figma); stored locally — not sent to the sandbox API. */
export type JobWorkflowStatus = 'active' | 'pending' | 'completed';

export type JobRecord = {
  clientJobId: string;
  serverJobId?: string;
  title: string;
  /** Maps to Figma "City" / API `location`. */
  location: string;
  description: string;
  budget: number;
  /** Client display name (local-only; preserved across server refresh). */
  clientName: string;
  /** ISO date `YYYY-MM-DD` for display / filtering (local-only). */
  startDate: string;
  workflowStatus: JobWorkflowStatus;
  syncStatus: SyncStatus;
  updatedAt: string;
};

export function hydrateJobRecord(raw: unknown): JobRecord {
  const j = raw as Partial<JobRecord> & {clientJobId: string};
  const wf = j.workflowStatus;
  const workflowStatus: JobWorkflowStatus =
    wf === 'active' || wf === 'pending' || wf === 'completed' ? wf : 'active';
  const sync =
    j.syncStatus === 'pending' || j.syncStatus === 'failed' || j.syncStatus === 'synced'
      ? j.syncStatus
      : 'synced';

  return {
    clientJobId: j.clientJobId,
    serverJobId: j.serverJobId,
    title: j.title ?? '',
    location: j.location ?? '',
    description: j.description ?? '',
    budget: typeof j.budget === 'number' && !Number.isNaN(j.budget) ? j.budget : 0,
    clientName: j.clientName ?? '',
    startDate: typeof j.startDate === 'string' ? j.startDate : '',
    workflowStatus,
    syncStatus: sync,
    updatedAt: j.updatedAt ?? new Date().toISOString(),
  };
}

export type UserProfile = {
  id: string;
  name: string;
  email: string;
};

export type NoteRecord = {
  clientNoteId: string;
  serverNoteId?: string;
  jobClientJobId: string;
  text: string;
  syncStatus: SyncStatus;
  updatedAt: string;
};

export type VideoRecord = {
  clientVideoId: string;
  jobClientJobId: string;
  serverJobId?: string;
  localUri: string;
  fileName: string;
  mimeType: string;
  syncStatus: SyncStatus;
  updatedAt: string;
};

export type SyncAction =
  | 'create_job'
  | 'update_job'
  | 'create_note'
  | 'update_note'
  | 'upload_video';

export type SyncQueueItem = {
  id: string;
  action: SyncAction;
  clientJobId?: string;
  clientNoteId?: string;
  clientVideoId?: string;
  status: SyncStatus;
  lastError?: string;
  updatedAt: string;
};

export type ApiResponse<T> = {
  success: boolean;
  status: number;
  message: string;
  data: T;
};

export type AuthUserResponse = {
  _id: string;
  name: string;
  email: string;
  token?: string;
};

export type ServerJob = {
  _id: string;
  clientJobId: string;
  title: string;
  location: string;
  description: string;
  budget: number;
  createdAt: string;
  updatedAt: string;
};

export type ServerNote = {
  _id: string;
  clientNoteId: string;
  jobId: string;
  text: string;
  createdAt: string;
  updatedAt: string;
};

export type ServerJobDetails = ServerJob & {
  notes: ServerNote[];
  siteVideo: string | null;
};
