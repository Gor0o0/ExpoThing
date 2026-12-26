import {Platform} from 'react-native';
import {File,Paths} from 'expo-file-system';
import {decodeMapFilters,encodeMapFilters} from './map-filters';
import type {MapFilters} from './exploration-map';

const key='expothing-map-categories-v1';
const preferenceFile=()=>new File(Paths.document,key+'.txt');
export function readMapFilters():MapFilters{
  try{return decodeMapFilters(Platform.OS==='web'?localStorage.getItem(key):preferenceFile().textSync());}
  catch{return decodeMapFilters(null);}
}
export function saveMapFilters(filters:MapFilters){
  const value=encodeMapFilters(filters);
  try{
    if(Platform.OS==='web')localStorage.setItem(key,value);
    else{const file=preferenceFile();if(!file.exists)file.create();file.writeSync(value);}
  }catch{/* Current map retains the chosen category visibility. */}
}
