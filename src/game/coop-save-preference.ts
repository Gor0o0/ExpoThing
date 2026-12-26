import {File,Paths} from 'expo-file-system';
import {Platform} from 'react-native';
import type {CoopStorage} from './coop-save';
const fileFor=(key:string)=>new File(Paths.document,key.replace(/:/g,'-')+'.json');
// Web storage supports slot inspection in the desktop-only explanation;
// guests never call writes. Android uses a distinct pair of private files.
export const localCoopStorage:CoopStorage={
  read(key){
    if(Platform.OS==='web')return typeof localStorage==='undefined'?null:localStorage.getItem(key);
    const file=fileFor(key);return file.exists?file.textSync():null;
  },
  write(key,value){
    if(Platform.OS==='web'){localStorage.setItem(key,value);return;}
    const file=fileFor(key);if(!file.exists)file.create();file.writeSync(value);
  }
};
