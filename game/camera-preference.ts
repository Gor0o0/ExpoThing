import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import { DEFAULT_CAMERA_INVERTED, validateCameraSensitivity,DEFAULT_CAMERA_SENSITIVITY,type CameraSensitivity,DEFAULT_CAMERA_VERTICAL,validateCameraVertical,type CameraVerticalMode } from './camera-input';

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

// Separate key from inversion so old saves keep their exact camera behavior.
const sensitivityKey='expothing-camera-sensitivity-v1';
const sensitivityFile=()=>new File(Paths.document,sensitivityKey+'.txt');
export function readCameraSensitivity():CameraSensitivity{
  try{return validateCameraSensitivity(Platform.OS==='web'?localStorage.getItem(sensitivityKey):sensitivityFile().textSync());}
  catch{return DEFAULT_CAMERA_SENSITIVITY;}
}
export function saveCameraSensitivity(sensitivity:CameraSensitivity):void{
  const value=validateCameraSensitivity(sensitivity);
  try{
    if(Platform.OS==='web')localStorage.setItem(sensitivityKey,value);
    else{const file=sensitivityFile();if(!file.exists)file.create();file.writeSync(value);}
  }catch{/* Keep the current session setting if storage is unavailable. */}
}

// Independent, global axis override. Missing/corrupt values preserve the
// existing master inversion exactly, without migrating or editing saves.
const verticalKey='expothing-camera-vertical-v1';
const verticalFile=()=>new File(Paths.document,verticalKey+'.txt');
export function readCameraVertical():CameraVerticalMode{
  try{return validateCameraVertical(Platform.OS==='web'?localStorage.getItem(verticalKey):verticalFile().textSync());}
  catch{return DEFAULT_CAMERA_VERTICAL;}
}
export function saveCameraVertical(mode:CameraVerticalMode):void{
  const value=validateCameraVertical(mode);
  try{
    if(Platform.OS==='web')localStorage.setItem(verticalKey,value);
    else{const file=verticalFile();if(!file.exists)file.create();file.writeSync(value);}
  }catch{/* Keep the current session setting if storage is unavailable. */}
}
