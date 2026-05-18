import {useEffect, useRef} from 'react';
import {ActivityIndicator, Animated, Easing, StatusBar, View} from 'react-native';
import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';

import {useAppDispatch, useAppSelector} from '../redux/hooks';
import {bootstrapAuth} from '../redux/slices/authSlice';
import {hydrateJobsState} from '../redux/slices/jobsSlice';
import {ForgotPasswordScreen} from '../screens/ForgotPasswordScreen';
import {JobDetailScreen} from '../screens/JobDetailScreen';
import {JobFormScreen} from '../screens/JobFormScreen';
import {JobListScreen} from '../screens/JobListScreen';
import {LandingScreen} from '../screens/LandingScreen';
import {LoginScreen} from '../screens/LoginScreen';
import {SignupScreen} from '../screens/SignupScreen';
import {startSyncEngine} from '../services/syncService';
import {store} from '../redux/store';
import type {RootStackParamList} from './types';
import {colors} from '../theme/colors';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  const dispatch = useAppDispatch();
  const {token, isBootstrapping} = useAppSelector(state => state.auth);
  const contentOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    dispatch(bootstrapAuth());
    dispatch(hydrateJobsState());
    const stopSync = startSyncEngine(dispatch, store.getState);
    return stopSync;
  }, [dispatch]);

  useEffect(() => {
    if (!isBootstrapping) {
      contentOpacity.setValue(0);
      Animated.timing(contentOpacity, {
        toValue: 1,
        duration: 320,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    }
  }, [contentOpacity, isBootstrapping]);

  if (isBootstrapping) {
    return (
      <View style={{flex: 1, alignItems: 'center', justifyContent: 'center'}}>
        <StatusBar barStyle="dark-content" />
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <Animated.View style={{flex: 1, opacity: contentOpacity}}>
      <NavigationContainer>
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
            animation: 'slide_from_right',
            contentStyle: {backgroundColor: colors.jobsScreenBg},
          }}>
          {token ? (
            <>
              <Stack.Screen name="Jobs" component={JobListScreen} />
              <Stack.Screen name="JobForm" component={JobFormScreen} />
              <Stack.Screen name="JobDetail" component={JobDetailScreen} />
            </>
          ) : (
            <Stack.Group>
              <Stack.Screen
                name="Landing"
                component={LandingScreen}
                options={{animation: 'fade'}}
              />
              <Stack.Screen
                name="Login"
                component={LoginScreen}
                options={{animation: 'slide_from_right'}}
              />
              <Stack.Screen
                name="Signup"
                component={SignupScreen}
                options={{animation: 'slide_from_right'}}
              />
              <Stack.Screen
                name="ForgotPassword"
                component={ForgotPasswordScreen}
                options={{animation: 'slide_from_right'}}
              />
            </Stack.Group>
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </Animated.View>
  );
}
