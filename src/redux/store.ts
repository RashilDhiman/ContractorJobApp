import {configureStore} from '@reduxjs/toolkit';

import authReducer from './slices/authSlice';
import jobsReducer from './slices/jobsSlice';
import networkReducer from './slices/networkSlice';
import syncReducer from './slices/syncSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    jobs: jobsReducer,
    network: networkReducer,
    sync: syncReducer,
  },
  middleware: getDefaultMiddleware =>
    getDefaultMiddleware({
      serializableCheck: false,
    }),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
