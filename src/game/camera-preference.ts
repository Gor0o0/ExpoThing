import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import { DEFAULT_CAMERA_INVERTED } from './camera-input';

const key = 'expothing-camera-inverted-v1';
const preferenceFile = () => new File(Paths.document, key + '.txt');

export function readCameraInversion(): boolean {
  try {
    const value = Platform.OS === 'web' ? localStorage.getItem(key) : preferenceFile().textSync();
    if (value === 'true') return true;
    if (value === 'false') return false;
  } catch { /* Missing/unavailable storage: use the default. */ }
  return DEFAULT_CAMERA_INVERTED;
}

export function saveCameraInversion(inverted: boolean): void {
  try {
    const value = String(inverted);
    if (Platform.OS === 'web') localStorage.setItem(key, value);
    else {
      const file = preferenceFile();
      if (!file.exists) file.create();
      file.writeSync(value);
    }
  } catch { /* Still keep the setting for the current session. */ }
}
