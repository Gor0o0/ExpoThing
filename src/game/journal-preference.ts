import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import { validateTrack, type SideTrack } from './journal';
// Tracking is an interface preference, never a quest reward or save migration.
const key='expothing-journal-tracking-v1';
const file=()=>new File(Paths.document,key+'.txt');
export function readTracking():SideTrack{
  try{return validateTrack(Platform.OS==='web'?localStorage.getItem(key):file().textSync());}catch{return 'auto';}
}
export function saveTracking(track:SideTrack){
  try{
    if(Platform.OS==='web')localStorage.setItem(key,track);
    else{const f=file();if(!f.exists)f.create();f.writeSync(track);}
  }catch{/* Current session still retains the preference. */}
}
