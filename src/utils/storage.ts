import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { File, Paths } from 'expo-file-system';

const TOKEN_KEY = 'mkulima_auth_token';
const SELFIE_WEB_KEY = 'mkulima_local_selfie_uri';
const SELFIE_FILENAME = 'mkulima_selfie.jpg';

export async function saveSecureToken(token: string): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(TOKEN_KEY, token);
    return;
  }
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function getSecureToken(): Promise<string | null> {
  if (Platform.OS === 'web') {
    return AsyncStorage.getItem(TOKEN_KEY);
  }
  return SecureStore.getItemAsync(TOKEN_KEY);
}

export async function deleteSecureToken(): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.removeItem(TOKEN_KEY);
    return;
  }
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

/**
 * Saves the farmer's selfie strictly in local private storage (Expo FileSystem document dir on mobile,
 * AsyncStorage on web). Never sent to Firestore.
 */
export async function saveLocalSelfie(sourceUri: string): Promise<string> {
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(SELFIE_WEB_KEY, sourceUri);
    return sourceUri;
  }

  try {
    const destFile = new File(Paths.document, SELFIE_FILENAME);
    if (destFile.exists) {
      destFile.delete();
    }
    const sourceFile = new File(sourceUri);
    sourceFile.copy(destFile);
    await AsyncStorage.setItem(SELFIE_WEB_KEY, destFile.uri);
    return destFile.uri;
  } catch (err: unknown) {
    console.warn('FileSystem copy fallback to URI:', err);
    await AsyncStorage.setItem(SELFIE_WEB_KEY, sourceUri);
    return sourceUri;
  }
}

export async function getLocalSelfie(): Promise<string | null> {
  const stored = await AsyncStorage.getItem(SELFIE_WEB_KEY);
  if (Platform.OS === 'web') {
    return stored;
  }
  const file = new File(Paths.document, SELFIE_FILENAME);
  if (file.exists) {
    return file.uri;
  }
  return stored;
}

export async function deleteLocalSelfie(): Promise<void> {
  await AsyncStorage.removeItem(SELFIE_WEB_KEY);
  if (Platform.OS !== 'web') {
    try {
      const file = new File(Paths.document, SELFIE_FILENAME);
      if (file.exists) {
        file.delete();
      }
    } catch (err: unknown) {
      console.warn('Error deleting local selfie file:', err);
    }
  }
}
