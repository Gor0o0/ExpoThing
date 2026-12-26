import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import type {RenderQuality} from './render-quality';
import {DEFAULT_RENDER_QUALITY,validateQuality} from './quality-setting';

// Independent settings key; no progress schema changes or migration needed.
const key='expothing-render-quality-v1';
const preferenceFile=()=>new File(Paths.document,key+'.txt');
export function readQuality():RenderQuality{
  try{return validateQuality(Platform.OS==='web'?localStorage.getItem(key):preferenceFile().textSync());}
  catch{return DEFAULT_RENDER_QUALITY;}
}
export function saveQuality(quality:RenderQuality):void{
  const value=validateQuality(quality);
  try{
    if(Platform.OS==='web')localStorage.setItem(key,value);
    else{const file=preferenceFile();if(!file.exists)file.create();file.writeSync(value);}
  }catch{/* Current session still retains the selected preset. */}
}
