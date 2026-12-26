import {Platform} from 'react-native';
import {File,Paths} from 'expo-file-system';
import {DEFAULT_WALL_RUN_CONTROL,validateWallRunControl,type WallRunControl} from './wall-run-control';

const key='expothing-wall-run-control-v1';
const preferenceFile=()=>new File(Paths.document,key+'.txt');
export function readWallRunControl():WallRunControl{
  try{return validateWallRunControl(Platform.OS==='web'?localStorage.getItem(key):preferenceFile().textSync());}
  catch{return DEFAULT_WALL_RUN_CONTROL;}
}
export function saveWallRunControl(mode:WallRunControl){
  const value=validateWallRunControl(mode);
  try{
    if(Platform.OS==='web')localStorage.setItem(key,value);
    else{const file=preferenceFile();if(!file.exists)file.create();file.writeSync(value);}
  }catch{/* Current session retains the selected input mode. */}
}
