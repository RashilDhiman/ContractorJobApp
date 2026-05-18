export const API_BASE_URL = 'https://sandbox-job-app.bosselt.com';

export const API_PATHS = {
  register: '/api/v1/auth/register',
  login: '/api/v1/auth/login',
  profile: '/api/v1/auth/myProfile',
  logout: '/api/v1/auth/logout',
  jobs: '/api/v1/jobs',
  jobDetails: (jobId: string) => `/api/v1/job-details/${jobId}`,
  updateJob: (jobId: string) => `/api/v1/jobs/${jobId}`,
  jobNotes: (jobId: string) => `/api/v1/jobs/${jobId}/notes`,
  updateNote: (jobId: string, noteId: string) =>
    `/api/v1/jobs/${jobId}/notes/${noteId}`,
  siteVideo: (jobId: string) => `/api/v1/jobs/${jobId}/site-video`,
} as const;
