import {Platform} from 'react-native';
import {File,Paths} from 'expo-file-system';
import {DEFAULT_TOUCH_SPRINT,validateTouchSprint,type TouchSprintControl} from './touch-sprint';

const key='expothing-touch-sprint-v1';
const preferenceFile=()=>new File(Paths.document,key+'.txt');
export function readTouchSprint():TouchSprintControl{
  try{return validateTouchSprint(Platform.OS==='web'?localStorage.getItem(key):preferenceFile().textSync());}
  catch{return DEFAULT_TOUCH_SPRINT;}
}
export function saveTouchSprint(mode:TouchSprintControl){
  const value=validateTouchSprint(mode);
  try{
    if(Platform.OS==='web')localStorage.setItem(key,value);
    else{const file=preferenceFile();if(!file.exists)file.create();file.writeSync(value);}
  }catch{/* Current session retains the selected joystick mode. */}
}
