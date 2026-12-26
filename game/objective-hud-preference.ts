import {Platform} from 'react-native';
import {File,Paths} from 'expo-file-system';
import {decodeObjectiveHud} from './objective-hud';

const key='expothing-objective-hud-v1';
const preferenceFile=()=>new File(Paths.document,key+'.txt');
export function readObjectiveHud(){
  try{return decodeObjectiveHud(Platform.OS==='web'?localStorage.getItem(key):preferenceFile().textSync());}
  catch{return decodeObjectiveHud(null);}
}
export function saveObjectiveHud(value:boolean){
  try{
    if(Platform.OS==='web')localStorage.setItem(key,String(value));
    else{const file=preferenceFile();if(!file.exists)file.create();file.writeSync(String(value));}
  }catch{/* Current session still retains the preference. */}
}
