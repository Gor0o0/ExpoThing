import {Platform} from 'react-native';
import {File,Paths} from 'expo-file-system';
import {DEFAULT_TOUCH_STICK_ORIGIN,validateTouchStickOrigin,type TouchStickOrigin} from './touch-stick-origin';
const key='expothing-touch-stick-origin-v1';
const preferenceFile=()=>new File(Paths.document,key+'.txt');
export function readTouchStickOrigin():TouchStickOrigin{
  try{return validateTouchStickOrigin(Platform.OS==='web'?localStorage.getItem(key):preferenceFile().textSync());}
  catch{return DEFAULT_TOUCH_STICK_ORIGIN;}
}
export function saveTouchStickOrigin(mode:TouchStickOrigin){
  const value=validateTouchStickOrigin(mode);
  try{
    if(Platform.OS==='web')localStorage.setItem(key,value);
    else{const file=preferenceFile();if(!file.exists)file.create();file.writeSync(value);}
  }catch{/* Current session retains the selected joystick mode. */}
}
