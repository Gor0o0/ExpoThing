import {Platform} from 'react-native';
import {File,Paths} from 'expo-file-system';
import {SoloSlotStore,type SlotIO} from './solo-slots';

const io:SlotIO={
  read(key,ext='json'){
    if(Platform.OS==='web')return localStorage.getItem(key);
    const file=new File(Paths.document,key+'.'+ext);
    return file.exists?file.textSync():null;
  },
  write(key,value){
    if(Platform.OS==='web')localStorage.setItem(key,value);
    else{const file=new File(Paths.document,key+'.json');if(!file.exists)file.create();file.writeSync(value);}
  },
};
export const soloSlots=new SoloSlotStore(io);
