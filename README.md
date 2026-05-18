# Contractor Job App

Offline-first React Native CLI app for contractor job management: authentication, job CRUD, job notes, and optional site video upload against the sandbox API at `https://sandbox-job-app.bosselt.com`.

---

## Documentation (architecture, storage, sync, and operations)

The following sections summarize how the app is built and how data moves between the device, local storage, and the server.

### 1. App architecture

**High-level shape**

- **Presentation:** React Native screens under `src/screens` (landing, auth, job list, job form, job detail with Overview / Notes / Video tabs). Shared UI lives in `src/components`.
- **State:** Redux Toolkit in `src/redux/store.ts` with four slices:
  - `auth` — user profile, JWT in memory during the session, bootstrap and login flows (`src/redux/slices/authSlice.ts`).
  - `jobs` — jobs, notes, videos, list ordering, server refresh thunks (`src/redux/slices/jobsSlice.ts`).
  - `network` — connectivity flag from NetInfo (`src/redux/slices/networkSlice.ts`).
  - `sync` — outbound sync queue and “sync running” flag (`src/redux/slices/syncSlice.ts`).
- **Services:** HTTP and auth wiring (`src/services/apiClient.ts`, `src/services/jobApi.ts`), secure token storage (`src/services/secureStorage.ts`), AsyncStorage persistence (`src/services/localPersistence.ts`), and the sync scheduler (`src/services/syncService.ts`).
- **Bootstrap:** `App.tsx` wraps the tree with `Provider` and `SafeAreaProvider`. `RootNavigator` dispatches `bootstrapAuth`, `hydrateJobsState`, and starts the sync engine once on mount (`src/navigation/RootNavigator.tsx`).

**Navigation**

- **Unauthenticated stack:** `Landing` → `Login` / `Signup` / `ForgotPassword`.
- **Authenticated stack:** `Jobs` (list) → `JobDetail` (tabs) or `JobForm` (create/edit). Types are in `src/navigation/types.ts`.

**Data flow (conceptual)**

1. User actions dispatch Redux reducers/thunks (e.g. `saveJobAndQueue` updates local job state and enqueues a sync item).
2. Reducers persist jobs, notes, and videos snapshots to AsyncStorage; the sync slice persists the queue.
3. The sync engine runs short cycles when online: flush pending jobs, then notes, then video uploads, talking to the API via `jobApi.ts`.

---

### 2. Local storage strategy

| Concern | Mechanism | Notes |
| --- | --- | --- |
| **Session token** | `react-native-keychain` (`secureStorage.ts`) | Read on each API call; cleared on logout / global `401` handling. |
| **Jobs** | AsyncStorage key `@cjm/jobs` | JSON object keyed by `clientJobId`. |
| **Notes** | AsyncStorage key `@cjm/notes` | JSON object keyed by `clientNoteId`; grouping per job is rebuilt in memory (`notesByJobId`). |
| **Videos** | AsyncStorage key `@cjm/videos` | JSON map keyed by **job** `clientJobId` (one video slot per job in local state). |
| **Sync queue** | AsyncStorage key `@cjm/sync_queue` | Ordered list of `SyncQueueItem` (action, ids, `pending` \| `failed` \| `synced`, `lastError`). |
| **Logout** | `clearPersistedData()` | Removes the four AsyncStorage keys above; keychain token cleared separately. |

**Ordering and hydration**

- On load, `loadPersistedJobsState` parses jobs, notes, and videos and derives `jobIds` sorted by `updatedAt` descending.
- Redux is hydrated via `hydrateJobsState` thunk; the sync queue is loaded in `startSyncEngine` and dispatched as `hydrateSyncQueue`.

**Identifiers**

- **Client-side IDs** (`clientJobId`, `clientNoteId`, `clientVideoId`) are generated for offline creates and sent to the API where supported.
- **Server IDs** (`serverJobId`, `serverNoteId`) are written back after successful sync for subsequent updates.

**Write path**

- Local mutations update Redux first, then call `saveJobsSnapshot` / `saveNotesSnapshot` / `saveVideosSnapshot` (fire-and-forget `void` promises from reducers).

---

### 3. Sync approach (jobs, notes, video)

**Outbound queue (`syncSlice` + `syncService`)**

- `enqueueSync` adds or **replaces** an existing queue row for the same logical entity (same job + create/update, same note, or same video id) and sets status to **`pending`**, so re-saving after a failure re-queues work without duplicating rows.
- A sync cycle (`runSyncCycle`) runs only when: user has a token, `network.isConnected` is true, and no cycle is already running (`sync.isRunning`).

**Phase order inside one cycle**

1. **Jobs** — all pending `create_job` / `update_job` items. Creates call `POST /api/v1/jobs` and store returned `_id` on the job. Updates require `serverJobId` and call `PUT /api/v1/jobs/{jobId}`.
2. **Notes** — pending `create_note` / `update_note`. Processing **no-ops** (skips without removing the item) if the parent job has no `serverJobId` yet, so notes wait until the job exists on the server. Creates receive `serverNoteId`; updates require an existing `serverNoteId`.
3. **Video** — pending `upload_video`. Skips until `serverJobId` is present. Upload uses `FormData` with the file URI from the image picker (`uploadSiteVideo`).

**Debouncing and scheduling**

- `requestSync` / internal `scheduleSync` debounce work with a **400 ms** timer to batch rapid saves.
- After a cycle finishes, if anything is still **`pending`**, another run is scheduled the same way.

**Inbound refresh (not the same as the queue)**

- **Job list:** On focus, when connected, `JobListScreen` dispatches `refreshJobsFromServer` (`GET /api/v1/jobs`) to merge server jobs into Redux (`upsertServerJob`). Pending local edits are preserved per field logic in `jobsSlice`.
- **Job detail:** Can refresh a single job’s details (`fetchJobDetails`) for richer server state + notes list when online.
- The sync engine itself does **not** pull the full job list; it **pushes** queued mutations.

---

### 4. How offline scenarios are handled

- **Connectivity:** `@react-native-community/netinfo` updates `network.isConnected` (treats `isInternetReachable === false` as disconnected). The UI uses this for banners and to **skip** `refreshJobsFromServer` when offline.
- **Mutations offline:** Jobs, notes, and video selection still write to Redux + AsyncStorage and enqueue sync items. The user keeps working; data survives app restarts.
- **Video file:** The app stores the **local URI** from the picker; upload runs when connectivity returns and the job has a `serverJobId`.
- **No dedicated “Sync now” control:** Sync is triggered by NetInfo, app returning to foreground (`AppState` → `active`), initial engine start, and `requestSync` after local writes / certain screen focuses.
- **Auth offline:** A stored token is still loaded from keychain on bootstrap; profile validation may fail until the network is back; `401` still forces logout when the server rejects the token.

---

### 5. Failure and retry handling

| Situation | Behavior |
| --- | --- |
| **API error during push** | The queue item is set to **`failed`** with `lastError`; job / note / video entities get `syncStatus: 'failed'` where applicable. |
| **Reconnect** | NetInfo listener calls **`requeueFailedSync`**, which flips **all** `failed` queue rows back to **`pending`**, clears `lastError`, and persists. A new cycle is scheduled. |
| **App resume** | Foreground transition schedules a sync cycle (if online and authenticated). |
| **User edits after failure** | `enqueueSync` replaces the row for that entity with a fresh **`pending`** entry. |
| **`401` Unauthorized** | Global handler clears the keychain token and dispatches `forceLogout`; user returns to the unauthenticated stack. |
| **Logout** | Best-effort `POST /api/v1/auth/logout` then clears local Redux persisted data so a failure on that call still completes local sign-out. |
| **Stale queue rows** | If a referenced job/note/video no longer exists in state, processors may **`removeQueueItem`** to avoid an infinite stuck queue. |
| **Ordering guard** | Notes/videos that run before their job has `serverJobId` remain queued and are retried in a later cycle after jobs succeed. |

There is **no exponential backoff** and **no per-attempt cap** beyond the debounce and reconnect triggers; retries are “try again on next cycle when online.”

---

### 6. Known limitations

- **Conflict resolution:** Server refreshes merge with a **local-wins** bias for any job/note still marked `pending` in sync status; there is no three-way merge or operational transform.
- **Single video slot:** `videosByJobId` is keyed by job ID — only **one** pending/synced video record per job in local state; picking again overwrites the prior local entry for that job.
- **Fields not on sandbox jobs API:** `clientName`, `startDate`, and `workflowStatus` are **UI / local-only**; they are preserved across `refreshJobsFromServer` but are not sent to the server job payload in `jobApi` (server schema is title, location, description, budget).
- **Pagination:** Job list assumes a single `GET /jobs` page; very large accounts are not paged client-side.
- **Video UX:** No upload progress, resumable multipart, or background transfer service.
- **Security / multi-user on one device:** AsyncStorage keys are **not** namespaced per user id; switching accounts on the same device clears data on logout, but the model is not built for encrypted at-rest DB or shared-device profiles.
- **Queue item `synced` status:** Some paths update queue rows to `synced` while successful work also **`removeQueueItem`**; the queue tends to hold **pending** and **failed** only in practice, but the type allows `synced`.
- **iOS:** Full native build requires macOS and CocoaPods.

---

### 7. What we would improve in a production system

- **Storage:** Move from JSON blobs in AsyncStorage to **SQLite / WatermelonDB** (or similar) for queries, migrations, and partial reads/writes.
- **Sync engine:** **Exponential backoff**, jitter, per-operation idempotency keys, and visibility (Sentry / structured logs) for failures.
- **Uploads:** **Background tasks**, chunked or resumable uploads, progress UI, and cleanup of temp files after success.
- **Auth & data isolation:** **User-scoped** storage namespaces, optional **SQLCipher** / file encryption for PII-heavy fields.
- **Multi-device:** Server revision tokens or ETags, explicit conflict UI, and possibly CRDTs for notes.
- **Testing & CI:** Detox / Appium flows for offline/online transitions; contract tests against API fixtures.
- **Product:** Pagination / infinite scroll, manual pull-to-refresh sync, note deletion, video replace/delete, and accessibility audits.

---

## Local development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Android:
   ```bash
   npx react-native run-android
   ```
3. iOS (macOS only):
   ```bash
   cd ios && pod install && cd ..
   npx react-native run-ios
   ```

### Windows: `Filename longer than 260 characters` (CMake / ninja)

React Native’s new-architecture Android build encodes long paths under `node_modules` into native build outputs. If the repo lives under a **long path** (for example `...\OneDrive\Desktop\Contractor Job App\ContractorJobApp`), `.\gradlew.bat assembleRelease` can fail with `ninja: error: Stat(...): Filename longer than 260 characters`.

**Fix A (recommended, no copy — same files):** create a **directory junction** to a short path under your profile, then build only from that path:

```powershell
cd "<full-path-to-this-repo>\ContractorJobApp"
.\scripts\windows-short-path-junction.ps1
cd $env:USERPROFILE\cjm-rn\android
.\gradlew.bat clean assembleRelease
```

The release APK is then at `android\app\build\outputs\apk\release\app-release.apk` relative to `%USERPROFILE%\cjm-rn`.

**Fix B:** move the whole `ContractorJobApp` folder to a short path such as `C:\dev\CJM`, run `npm install`, then `cd android` and `.\gradlew.bat assembleRelease`.

**Fix C:** enable Windows long paths (registry / Group Policy) and reboot. This helps some tools but not all; A or B is still the most reliable for CMake on Windows.

**Note:** `SUBST` to another drive letter can break React Native codegen (`different roots` error). A junction on the same drive does not.

---

## API integration

All endpoints documented in the sandbox Swagger (`https://sandbox-job-app.bosselt.com/docs/`) that are in scope for this assignment are integrated. Every call goes through `src/services/apiClient.ts`, which injects the `authorization` header from the keychain and routes `401` responses to a global handler that clears the session.

| Swagger endpoint | Method | Wrapper in `src/services/jobApi.ts` | Used by |
| --- | --- | --- | --- |
| `/api/v1/auth/register` | POST | `registerUser` | `signup` thunk |
| `/api/v1/auth/login` | POST | `loginUser` | `login` thunk |
| `/api/v1/auth/myProfile` | GET | `fetchProfile` | `bootstrapAuth` (token validation) |
| `/api/v1/auth/logout` | POST | `logoutOnServer` | `logout` thunk (best-effort) |
| `/api/v1/jobs` | GET | `fetchJobs` | Job list refresh |
| `/api/v1/jobs` | POST | `createJobOnServer` | Sync engine push for new jobs |
| `/api/v1/jobs/{jobId}` | PUT | `updateJobOnServer` | Sync engine push for edited jobs |
| `/api/v1/job-details/{jobId}` | GET | `fetchJobDetails` | Job detail screen refresh |
| `/api/v1/jobs/{jobId}/notes` | POST | `createNoteOnServer` | Sync engine push for new notes |
| `/api/v1/jobs/{jobId}/notes/{noteId}` | PUT | `updateNoteOnServer` | Sync engine push for edited notes |
| `/api/v1/jobs/{jobId}/site-video` | POST | `uploadSiteVideo` | Sync engine video task |

`POST /api/v1/auth/delAccount` exists in Swagger but is intentionally not used — account deletion is not a requirement of the assignment.

### Optional: app icon generation

If the repo includes `npm run generate-app-icons`, it regenerates launcher assets from `scripts/app-icon.svg` (see `package.json`).
