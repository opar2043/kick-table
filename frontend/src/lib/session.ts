import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const TOKEN_KEY = 'kicktable_token';
const USER_KEY = 'kicktable_user';

export interface User {
  id: string;
  name: string;
  email: string;
}

export async function saveSession(token: string, user: User): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } else {
      await SecureStore.setItemAsync(TOKEN_KEY, token);
      await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
    }
  } catch (error) {
    console.error('Failed to save session to secure store:', error);
  }
}

export async function getSession(): Promise<{ token: string | null; user: User | null }> {
  try {
    let token: string | null = null;
    let userStr: string | null = null;

    if (Platform.OS === 'web') {
      token = localStorage.getItem(TOKEN_KEY);
      userStr = localStorage.getItem(USER_KEY);
    } else {
      token = await SecureStore.getItemAsync(TOKEN_KEY);
      userStr = await SecureStore.getItemAsync(USER_KEY);
    }

    const user: User | null = userStr ? JSON.parse(userStr) : null;
    return { token, user };
  } catch (error) {
    console.error('Failed to get session from secure store:', error);
    return { token: null, user: null };
  }
}

export async function clearSession(): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    } else {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
      await SecureStore.deleteItemAsync(USER_KEY);
    }
  } catch (error) {
    console.error('Failed to clear session from secure store:', error);
  }
}
