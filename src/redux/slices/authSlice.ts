import {createAsyncThunk, createSlice, PayloadAction} from '@reduxjs/toolkit';

import {
  fetchProfile,
  loginUser,
  logoutOnServer,
  registerUser,
  toUserProfile,
} from '../../services/jobApi';
import {
  clearAuthToken,
  getAuthToken,
  saveAuthToken,
} from '../../services/secureStorage';
import {clearPersistedData} from '../../services/localPersistence';
import type {UserProfile} from '../../types/models';

type AuthState = {
  user: UserProfile | null;
  token: string | null;
  isBootstrapping: boolean;
  isSubmitting: boolean;
  error: string | null;
};

const initialState: AuthState = {
  user: null,
  token: null,
  isBootstrapping: true,
  isSubmitting: false,
  error: null,
};

export const bootstrapAuth = createAsyncThunk(
  'auth/bootstrap',
  async (_, {rejectWithValue}) => {
    const token = await getAuthToken();
    if (!token) {
      return {token: null, user: null};
    }

    try {
      const response = await fetchProfile();
      return {
        token,
        user: toUserProfile(response.data),
      };
    } catch (error) {
      await clearAuthToken();
      return rejectWithValue('Session expired. Please sign in again.');
    }
  },
);

export const login = createAsyncThunk(
  'auth/login',
  async (
    input: {email: string; password: string},
    {rejectWithValue},
  ) => {
    try {
      const response = await loginUser(input);
      const token = response.data.token;
      if (!token) {
        return rejectWithValue('Login did not return a token.');
      }

      await saveAuthToken(token);
      return {
        token,
        user: toUserProfile(response.data),
      };
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Login failed.',
      );
    }
  },
);

export const signup = createAsyncThunk(
  'auth/signup',
  async (
    input: {name: string; email: string; password: string},
    {dispatch, rejectWithValue},
  ) => {
    try {
      await registerUser(input);
      const loginResult = await dispatch(
        login({email: input.email, password: input.password}),
      );

      if (login.fulfilled.match(loginResult)) {
        return loginResult.payload;
      }

      return rejectWithValue('Account created, but automatic login failed.');
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Signup failed.',
      );
    }
  },
);

export const logout = createAsyncThunk('auth/logout', async () => {
  // Best-effort: tell the server first so the token is still in the keychain
  // for the authenticated POST. If we are offline, the request is expired,
  // or the network throws, we still proceed with local cleanup so the user
  // is never stuck logged in.
  try {
    await logoutOnServer();
  } catch {
    // Intentionally ignored: local logout must always succeed.
  }

  await clearAuthToken();
  await clearPersistedData();
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearAuthError(state) {
      state.error = null;
    },
    forceLogout(state) {
      state.user = null;
      state.token = null;
      state.error = 'Session expired. Please sign in again.';
    },
  },
  extraReducers: builder => {
    builder
      .addCase(bootstrapAuth.pending, state => {
        state.isBootstrapping = true;
        state.error = null;
      })
      .addCase(bootstrapAuth.fulfilled, (state, action) => {
        state.isBootstrapping = false;
        state.token = action.payload.token;
        state.user = action.payload.user;
      })
      .addCase(bootstrapAuth.rejected, (state, action) => {
        state.isBootstrapping = false;
        state.token = null;
        state.user = null;
        state.error =
          typeof action.payload === 'string'
            ? action.payload
            : 'Unable to restore session.';
      })
      .addCase(login.pending, state => {
        state.isSubmitting = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.isSubmitting = false;
        state.token = action.payload.token;
        state.user = action.payload.user;
      })
      .addCase(login.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error =
          typeof action.payload === 'string'
            ? action.payload
            : 'Login failed.';
      })
      .addCase(signup.pending, state => {
        state.isSubmitting = true;
        state.error = null;
      })
      .addCase(signup.fulfilled, (state, action) => {
        state.isSubmitting = false;
        state.token = action.payload.token;
        state.user = action.payload.user;
      })
      .addCase(signup.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error =
          typeof action.payload === 'string'
            ? action.payload
            : 'Signup failed.';
      })
      .addCase(logout.fulfilled, state => {
        state.user = null;
        state.token = null;
        state.error = null;
      });
  },
});

export const {clearAuthError, forceLogout} = authSlice.actions;
export default authSlice.reducer;
