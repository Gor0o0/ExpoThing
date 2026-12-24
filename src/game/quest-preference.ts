import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import { decodeProgress, encodeProgress, type Progress } from './currency';
// Keep the v155 file/key so existing quest-only v1 saves migrate in place.
const key='expothing-keeper-quest-v1';
const saveFile=()=>new File(Paths.document,key+'.json');
export function readProgress():Progress{
  try{return decodeProgress(Platform.OS==='web'?localStorage.getItem(key):saveFile().textSync());}
  catch{return decodeProgress(null);}
}
export function saveProgress(progress:Progress){
  const value=encodeProgress(progress);
  try{
    if(Platform.OS==='web')localStorage.setItem(key,value);
    else{const file=saveFile();if(!file.exists)file.create();file.writeSync(value);}
  }catch{/* Storage unavailable: retain the current session's progress. */}
}
