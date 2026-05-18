import * as Keychain from 'react-native-keychain';

const SERVICE_NAME = 'contractor-job-app-token';

export async function saveAuthToken(token: string): Promise<void> {
  await Keychain.setGenericPassword('auth', token, {service: SERVICE_NAME});
}

export async function getAuthToken(): Promise<string | null> {
  const credentials = await Keychain.getGenericPassword({service: SERVICE_NAME});
  if (!credentials) {
    return null;
  }

  return credentials.password;
}

export async function clearAuthToken(): Promise<void> {
  await Keychain.resetGenericPassword({service: SERVICE_NAME});
}
