import {Platform} from 'react-native';
import {File,Paths} from 'expo-file-system';
import {DEFAULT_GLIDER_CONTROL,validateGliderControl,type GliderControl} from './glider-control';

const key='expothing-glider-control-v1';
const preferenceFile=()=>new File(Paths.document,key+'.txt');
export function readGliderControl():GliderControl{
  try{return validateGliderControl(Platform.OS==='web'?localStorage.getItem(key):preferenceFile().textSync());}
  catch{return DEFAULT_GLIDER_CONTROL;}
}
export function saveGliderControl(mode:GliderControl){
  const value=validateGliderControl(mode);
  try{
    if(Platform.OS==='web')localStorage.setItem(key,value);
    else{const file=preferenceFile();if(!file.exists)file.create();file.writeSync(value);}
  }catch{/* Current session retains the selected input mode. */}
}
