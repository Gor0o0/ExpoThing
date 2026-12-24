import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import { decodeFormation,validateFormation,type Formation } from './party';
const key='expothing-party-v1';
const file=()=>new File(Paths.document,key+'.json');
export function readParty():Formation{
  try{return decodeFormation(Platform.OS==='web'?localStorage.getItem(key):file().textSync());}catch{return decodeFormation(null);}
}
export function saveParty(formation:Formation){
  try{const value=JSON.stringify(validateFormation(formation));
    if(Platform.OS==='web')localStorage.setItem(key,value);
    else{const f=file();if(!f.exists)f.create();f.writeSync(value);}
  }catch{/* Current session retains selection when storage is unavailable. */}
}
