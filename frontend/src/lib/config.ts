import { Platform } from 'react-native';
import Constants from 'expo-constants';

/**
 * Application configuration
 * EXPO_PUBLIC_API_URL is configured via .env or Expo environment variables.
 * Automatically resolves the host machine IP when running in Expo Go (physical device/simulator).
 */
const getDefaultApiUrl = () => {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }

  // Auto-detect host IP when running via Metro / Expo Go
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const ip = hostUri.split(':')[0];
    if (ip && ip !== 'localhost' && ip !== '127.0.0.1') {
      return `http://${ip}:5001/api`;
    }
  }

  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:5001/api';
  }

  return 'http://127.0.0.1:5001/api';
};

export const API_URL = getDefaultApiUrl();

