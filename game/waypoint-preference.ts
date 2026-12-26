import {Platform} from 'react-native';
import {File,Paths} from 'expo-file-system';
import {decodeSavedWaypoint,encodeSavedWaypoint,type WaypointSelection,type WaypointWorld} from './waypoint';

// Separate from quest progress and portable across the existing web/native
// storage backends. It changes only on a deliberate selection/clear.
const key='expothing-map-waypoint-v1';
const preferenceFile=()=>new File(Paths.document,key+'.json');
export function readWaypoint(world:WaypointWorld):WaypointSelection|null{
  try{
    return decodeSavedWaypoint(Platform.OS==='web'?localStorage.getItem(key):preferenceFile().textSync(),world);
  }catch{return null;}
}
export function saveWaypoint(selection:WaypointSelection|null):void{
  const value=encodeSavedWaypoint(selection);
  try{
    if(Platform.OS==='web'){
      if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);
    }else{
      const file=preferenceFile();
      if(value===null&&!file.exists)return;
      if(!file.exists)file.create();
      file.writeSync(value??'null');
    }
  }catch{/* Navigation remains available in the current session. */}
}
