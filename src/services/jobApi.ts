import {API_PATHS} from '../config/api';
import type {
  ApiResponse,
  AuthUserResponse,
  ServerJob,
  ServerJobDetails,
  ServerNote,
  UserProfile,
} from '../types/models';
import {apiRequest} from './apiClient';

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
}): Promise<ApiResponse<AuthUserResponse>> {
  return apiRequest<AuthUserResponse>(API_PATHS.register, {
    method: 'POST',
    body: input,
    token: null,
  });
}

export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<ApiResponse<AuthUserResponse>> {
  return apiRequest<AuthUserResponse>(API_PATHS.login, {
    method: 'POST',
    body: input,
    token: null,
  });
}

export async function fetchProfile(): Promise<ApiResponse<AuthUserResponse>> {
  return apiRequest<AuthUserResponse>(API_PATHS.profile);
}

export async function logoutOnServer(): Promise<ApiResponse<unknown>> {
  return apiRequest<unknown>(API_PATHS.logout, {method: 'POST'});
}

export async function fetchJobs(): Promise<ApiResponse<ServerJob[]>> {
  return apiRequest<ServerJob[]>(API_PATHS.jobs);
}

export async function fetchJobDetails(
  jobId: string,
): Promise<ApiResponse<ServerJobDetails>> {
  return apiRequest<ServerJobDetails>(API_PATHS.jobDetails(jobId));
}

export async function createJobOnServer(input: {
  clientJobId: string;
  title: string;
  location: string;
  description: string;
  budget: number;
}): Promise<ApiResponse<ServerJob>> {
  return apiRequest<ServerJob>(API_PATHS.jobs, {
    method: 'POST',
    body: input,
  });
}

export async function updateJobOnServer(
  jobId: string,
  input: {
    clientJobId: string;
    title: string;
    location: string;
    description: string;
    budget: number;
  },
): Promise<ApiResponse<ServerJob>> {
  return apiRequest<ServerJob>(API_PATHS.updateJob(jobId), {
    method: 'PUT',
    body: input,
  });
}

export async function createNoteOnServer(
  jobId: string,
  input: {clientNoteId: string; text: string},
): Promise<ApiResponse<ServerNote>> {
  return apiRequest<ServerNote>(API_PATHS.jobNotes(jobId), {
    method: 'POST',
    body: input,
  });
}

export async function updateNoteOnServer(
  jobId: string,
  noteId: string,
  input: {text: string},
): Promise<ApiResponse<ServerNote>> {
  return apiRequest<ServerNote>(API_PATHS.updateNote(jobId, noteId), {
    method: 'PUT',
    body: input,
  });
}

export async function uploadSiteVideo(
  jobId: string,
  formData: FormData,
): Promise<ApiResponse<unknown>> {
  return apiRequest<unknown>(API_PATHS.siteVideo(jobId), {
    method: 'POST',
    body: formData,
    isFormData: true,
  });
}

export function toUserProfile(user: AuthUserResponse): UserProfile {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
  };
}
