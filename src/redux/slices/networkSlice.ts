import {createSlice, PayloadAction} from '@reduxjs/toolkit';

type NetworkState = {
  isConnected: boolean;
};

const initialState: NetworkState = {
  isConnected: true,
};

const networkSlice = createSlice({
  name: 'network',
  initialState,
  reducers: {
    setNetworkConnected(state, action: PayloadAction<boolean>) {
      state.isConnected = action.payload;
    },
  },
});

export const {setNetworkConnected} = networkSlice.actions;
export default networkSlice.reducer;
