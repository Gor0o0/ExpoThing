import {host,network,renderRoom,coopInfo,initRoom,tickRoom} from './godot-room';
import {Game} from './play';
import {renderer} from '@pose';
import {encodeProgress,decodeProgress} from './currency';
import {journalEntries} from './journal';
import {explorationMarkers,defaultMapFilters} from './exploration-map';
import {waypointGuidance,waypointEligible,waypointLabel,decodeSavedWaypoint,encodeSavedWaypoint} from './waypoint';
import {customWaypointAt} from './custom-waypoint';
import {journalWaypoint} from './journal-waypoint';
import {beginCameraCenter,advanceCameraCenter,cameraCenterAllowed} from './camera-input';
import {TRAIL_HINTS} from './trail-hints';
import {regionForPosition} from './world-regions';
let g=new Game(),stream:any={};g.riteEnabled=true;
let lastFx=0,lastMap=-1,center=null;
const actions=[
 ['canTalk','talkKeeper','Аля'],['canTalkMechanic','talkMechanic','Миро'],['canTalkNorth','talkNorth','Северный дозор'],['canTalkObservation','talkObservation','Лея'],['canObservePost','observeWindPost','Осмотреть флаг'],
 ['canAmberAction','amberAction','Янтарный лагерь'],['canLightEastLantern','lightPathLantern','Зажечь фонарь'],['canTurnVane','turnVane','Повернуть флюгер'],
 ['canFinishMain','finishMain','Пробудить святилище'],['canTravel','travel','Перейти врата'],['canStartPuzzle','startPuzzle','Запустить ротор'],
 ['canStartStation','startStation','Запустить станцию'],['canRaiseTideStone','raiseTideStone','Поднять камень'],['canStartFlowerWind','startFlowerWind','Поток лепестков'],
 ['canStartWindCache','startWindCache','Тайник ветра'],['canStartCombatTrial','startCombatTrial','Боевое испытание'],['canStartTrial','startTrial','Кольца ветра'],['canRest','restAtShelter','Отдохнуть'],
];
function available(){
 if(g.coopTraining)return;
 return actions.find(a=>g[a[0]])??(g.trailHintNear>=0?['','toggleTrailHint',g.trailHintOpen?'Закрыть':'Читать знак']:null);
}
function ledger(){
 return encodeProgress({keeper:g.keeperQuest,currency:g.currency,main:{crystals:g.mainCrystals,complete:g.mainComplete},station:g.stationActive,mechanic:g.mechanicQuest,collected:g.collected,puzzle:g.puzzleMask,trial:g.trialCompleted,trialBestTenths:g.trialBestTenths,observation:{stage:g.observationQuest,mask:g.observationMask},combatTrial:g.combatTrialCompleted,northQuest:g.northQuest,windCache:g.windCacheProgress,isletVanes:g.isletVanes,eastLanterns:g.eastLanterns,amberQuest:g.amberQuest});
}
function press(key:string){
 switch(key){
 case 'center':if(cameraCenterAllowed(g.paused,g.partyBlocked,g.direction().len))center=beginCameraCenter(g.yaw,g.pitch,g.face);break;
 case 'attack':g.pressAttack();break;
 case '-attack':g.releaseAttack();break;
 case 'jump':g.jumpHeld=true;g.jump();break;
 case '-jump':g.jumpHeld=false;break;
 case 'dash':g.riteDashPress();break;
 case '-dash':g.riteDashRelease();break;
 case 'swap':g.switchHero();break;
 case 'parkour':g.parkour();break;
 case 'ult':g.ultimate();break;
 case 'skill0':if(g.riteActive)g.riteSkill(0);else g.skill();break;
 case 'skill1':if(g.riteActive)g.riteSkill(1);else g.heavyAttack();break;
 case 'skill2':g.riteSkill(2);break;
 case 'use':{const a=available();if(a)g[a[1]](g.trailHintNear);break;}
 case 'return':if(!g.coopTraining){g.paused=true;g.returnToVillage();g.paused=false;}break;
 case 'cancel':if(g.trialActive)g.cancelTrial();else if(g.combatTrialActive)g.cancelCombatTrial();break;
 case 'clear':g.clear();g.riteDashCancel();break;
 }
}
const view=renderer(stream);
function pack(data:Float32Array){
 if(globalThis.meshPack)return globalThis.meshPack(data);
 const n=data.length/7,b=new ArrayBuffer(n*28+16),p=new Float32Array(b),u=new Uint32Array(b);
 u[0]=36;u[1]=n;u[n*3+2]=37;u[n*3+3]=n;
 let a=2,c=n*3+4;for(let i=0;i<data.length;){p[a++]=data[i++];p[a++]=data[i++];p[a++]=data[i++];p[c++]=data[i++];p[c++]=data[i++];p[c++]=data[i++];p[c++]=data[i++];}
 return b;
}
globalThis.windStep=(s:string)=>{
 if(s[0]==='#')return pack(stream.geo[+s.slice(1)][2]);
 const q=JSON.parse(s);
 if(q.op==='host')return host(q);
 if(q.op==='party'&&!g.coopTraining){
  g.paused=true;
  const ok=q.toggle?g.togglePartyMember(q.id):g.selectPartyLead(q.id);
  g.paused=false;
  return JSON.stringify({ok,party:g.formationParty});
 }
 if(q.op==='point'&&!g.coopTraining){
  let selection=null;
  if(q.quest){const m=journalWaypoint(g,q.quest);if(m)selection={id:m.id};}
  else if(q.id)selection={id:q.id};
  else if(q.point){const point=customWaypointAt(q.point[0],q.point[1],g.mainComplete);if(point)selection={id:'custom-point',point};}
  const guidance=selection&&waypointGuidance(g,selection.id,selection.point);
  return JSON.stringify(guidance?{selection,guidance,encoded:encodeSavedWaypoint(selection)}:{});
 }
 if(q.op==='save'){
  const paused=g.paused;g.paused=true;
  const record={progress:ledger(),party:g.formationParty,blocked:g.villageReturnBlocked};g.paused=paused;
  return JSON.stringify(record);
 }
 if(q.reset){
  center=null;g=new Game(!!q.coop);g.riteEnabled=!q.coop;if(q.coop)initRoom(q);lastMap=-1;lastFx=0;
  if(q.progress&&!q.coop)g.restoreProgress(decodeProgress(q.progress));
  if(q.party)g.restoreParty(q.party);
 }
 g.quality=q.balanced?'balanced':'high';
 if(q.options){g.setWallRunControl(q.options.wall);g.setGliderControl(q.options.glider);}
 g.stickX=q.dx||0;g.stickY=q.dy||0;g.run=!!q.run;
 if(q.look&&g.ultimateLeft<=0){g.yaw+=q.look[0];g.pitch=Math.max(-.12,Math.min(1.02,g.pitch+q.look[1]));}
 if(g.coopTraining)network(q,g);else for(const a of q.keys||[])press(a);
 if(center){
  if(!cameraCenterAllowed(g.paused,g.partyBlocked,g.direction().len)||q.look?.some(x=>x!==0))center=null;
  else{const v=advanceCameraCenter(center,q.dt);g.yaw=v.yaw;g.pitch=v.pitch;center=v.next;}
 }
 for(let dt=Math.min(.12,q.dt||0);dt>1e-8;dt-=1/60){if(g.coopTraining)tickRoom(g,Math.min(1/60,dt));else g.update(Math.min(1/60,dt));}
 stream.models=[];stream.geo=[];
 if(g.coopTraining)renderRoom(g,view,{width:q.w,height:q.h},q.dt);else {
  const wasPaused=g.paused;g.paused=!!q.photo;
  view.draw(g,{width:q.w||960,height:q.h||480,photoZoom:q.photo||undefined});
  g.paused=wasPaused;
 }
 const r=g.rite;
 const events=g.fxEvents.filter(e=>e.id>lastFx).map(e=>[e.kind,e.combo,e.rite?.type,e.rite?.strength,e.x,e.z,e.time]);
 lastFx=Math.max(lastFx,...g.fxEvents.map(e=>e.id));
 const enemies=g.enemies.filter(e=>e.hp>0).map((e,id)=>({id,x:e.x,z:e.z,kind:e.kind||'spirit',hp:e.hp}));
 let extra={};
 if(lastMap<0||g.time-lastMap>.32||q.sync){
  g.enemyMarkers=enemies;
  extra={markers:explorationMarkers(g,defaultMapFilters()),journal:journalEntries(g),progress:ledger(),party:g.formationParty,region:regionForPosition(g.travelZone,g.x,g.z).name};
  if(!g.coopTraining){
   for(const m of extra.markers){m.select=waypointEligible(m);m.title=waypointLabel(m);}
   if(q.savedPin)extra.restored=decodeSavedWaypoint(q.savedPin,g);
   const dest=extra.restored||q.pin;
   if(dest?.id){
    const guide=waypointGuidance(g,dest.id,dest.point);
    const mark=dest.point||extra.markers.find(m=>m.id===dest.id);
    extra.guide=guide&&mark?{...guide,x:mark.x,z:mark.z}:null;
   }
  }
  lastMap=g.time;
 }
 return JSON.stringify({...extra,models:stream.models,geo:stream.geo.map(([k,a])=>[k,a]),meta:stream.meta,x:g.x,y:g.y,z:g.z,t:g.time,yaw:g.yaw,face:g.face,
 counter:g.counterUntil>=g.time,gemStat:g.mainReady,partyLock:g.partyBlocked,gems:g.collected.toString(2).replace(/0/g,'').length,rest:g.restNotice,home:g.villageReturnNotice,hero:g.hero,hp:g.hp,st:g.staminaPercent,coins:g.coins,count:g.mainCount,complete:g.mainComplete,charge:g.charge,combo:g.combo,ult:g.ultimateLeft,air:g.air,glide:g.gliding,wall:g.wallRunning,wallHint:g.wallHint,park:g.parkourMode,travel:g.travelZone,action:available()?.[2]||'',sign:g.trailHintOpen?TRAIL_HINTS[g.trailHintRead]:null,
 trial:g.trialActive?[g.trialNext,g.trialRemaining]:null,battle:g.combatTrialActive?[g.combatTrialStage,g.combatTrialRemaining]:null,cache:g.windCacheActive?g.windCacheRemaining:0,blocked:g.villageReturnBlocked,
 gauge:r.gauge,phase:r.phase,picks:r.picks,until:r.until-g.time,next:r.next-g.time,cool:r.cooldowns.map(c=>Math.max(0,c-g.time)),seal:g.skillCooldown,dash:g.dashCooldown,events,enemies,...(g.coopTraining?coopInfo(g):{})});
};
