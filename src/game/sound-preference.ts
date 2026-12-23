import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
const key='expothing-sound-level-v1';
const preferenceFile=()=>new File(Paths.document,key+'.txt');
export function readSoundLevel():number {
  try {
    const value=Platform.OS==='web'?localStorage.getItem(key):preferenceFile().textSync();
    if(value==='0')return 0;
    if(value==='0.5')return .5;
    if(value==='1')return 1;
  }catch{/* Default to enabled. */}
  return 1;
}
export function saveSoundLevel(level:number){
  try{
    if(Platform.OS==='web')localStorage.setItem(key,String(level));
    else{const file=preferenceFile();if(!file.exists)file.create();file.writeSync(String(level));}
  }catch{/* Keep the setting for this session. */}
}
