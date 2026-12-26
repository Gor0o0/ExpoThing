import {validateEastLanterns,eastLanternCount,EAST_LANTERN_ALL} from './east-lanterns';
import {defaultMapFilters,explorationMarkers,type ExplorationState,type MapMarker} from './exploration-map';
import {journalEntries} from './journal';
import {mainCrystalCount} from './objective';
import {travelCrystalIndex,type TravelZone} from './travel';
import {waypointEligible} from './waypoint';
import {TRIAL_COUNT} from './traversal-trial';

export type KnownCount={done:number;known:number};
export type ExplorationOverview={zone:TravelZone;crystals:KnownCount;quests:KnownCount;activities:KnownCount;livingSpirits:number};
const count=(rows:readonly {done:boolean}[]):KnownCount=>({done:rows.filter(r=>r.done).length,known:rows.length});
export function markerZone(m:MapMarker):TravelZone{
  return m.id==='islet-travel'||m.kind==='islet-vane'||m.id==='crystal-'+travelCrystalIndex?'islet':'mainland';
}
export type KnownActivity={id:'puzzle'|'trial'|'combat-trial'|'wind-cache'|'islet-vane'|'east-lantern';title:string;status:string;done:boolean;target:MapMarker|null};
function activityRows(s:ExplorationState,zone:TravelZone,markers:readonly MapMarker[]):KnownActivity[]{
  const rows:KnownActivity[]=[];
  const target=(candidates:readonly MapMarker[])=>candidates.find(waypointEligible)??null;
  const byId=(id:string)=>markers.filter(m=>m.id===id);
  const completed=(m:MapMarker)=>m.state==='done';
  // A group represents one optional activity, never the transient ring,
  // next flag or individual mechanisms as duplicate activities.
  const group=(kind:'puzzle'|'islet-vane',title:string)=>{
    const candidates=markers.filter(m=>m.kind===kind);
    if(!candidates.length)return;
    const n=candidates.filter(completed).length,done=n===candidates.length;
    rows.push({id:kind,title,status:(done?'Решено · ':'')+n+'/'+candidates.length,done,target:target(candidates)});
  };
  if(zone==='mainland'){
    group('puzzle','Ветряная головоломка');
    const lights=markers.filter(m=>m.kind==='east-lantern');
    if(lights.length){
      const lanterns=validateEastLanterns(s.eastLanterns),done=lanterns.lit===EAST_LANTERN_ALL;
      rows.push({id:'east-lantern',title:'Три путевых огня',status:(done?'Зажжены · ':'')+eastLanternCount(lanterns.lit)+'/3',done,target:target(lights)});
    }
    const trial=byId('trial-start'),combat=byId('combat-trial-start'),cache=byId('wind-cache-start');
    if(trial.length){
      const done=s.trialCompleted===true;
      rows.push({id:'trial',title:'Ветряной забег',status:s.trialActive?(done?'Повтор · ':'В процессе · ')+(s.trialNext??0)+'/'+TRIAL_COUNT:done?'Пройден':'Не пройден',done,target:target([...byId('trial-next'),...trial])});
    }
    if(combat.length){
      const done=s.combatTrialCompleted===true;
      rows.push({id:'combat-trial',title:'Испытание духов',status:s.combatTrialActive?(done?'Повтор':'В процессе'):done?'Пройдено':'Не пройдено',done,target:target(combat)});
    }
    if(cache.length){
      const done=cache.every(completed);
      rows.push({id:'wind-cache',title:'Ветряной тайник',status:done?'Найден':s.windCacheActive?'Поток действует':'Не найден',done,target:target([...byId('wind-cache-target'),...cache])});
    }
  }else group('islet-vane','Парные флюгеры');
  return rows;
}
// Use exactly the public map markers, never hidden content or a separate
// index of all authored destinations. The count and detail list share rows.
export function knownActivities(s:ExplorationState,zone:TravelZone):KnownActivity[]{
  if(zone==='islet'&&!s.mainComplete)return [];
  return activityRows(s,zone,explorationMarkers(s,defaultMapFilters()).filter(m=>markerZone(m)===zone));
}
export function explorationOverview(s:ExplorationState,zone:TravelZone):ExplorationOverview|null{
  if(zone==='islet'&&!s.mainComplete)return null;
  const markers=explorationMarkers(s,defaultMapFilters()).filter(m=>markerZone(m)===zone);
  const completed=(m:MapMarker)=>m.state==='done';
  const crystals=count(markers.filter(m=>m.kind==='crystal').map(m=>({done:completed(m)})));
  const quests=zone==='mainland'?count(journalEntries({...s,mainCount:mainCrystalCount(s.collected)})):count([]);
  return {zone,crystals,quests,activities:count(activityRows(s,zone,markers)),livingSpirits:markers.filter(m=>m.category==='spirits').length};
}
export function visibleExplorationMarkers(markers:readonly MapMarker[],hideCompleted:boolean){
  return hideCompleted?markers.filter(m=>m.state!=='done'):markers;
}
