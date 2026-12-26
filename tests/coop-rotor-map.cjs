'use strict';
const assert=require('node:assert/strict'),dir=process.argv[2];
const {COOP_ROTOR_MAP,COOP_ROTOR_ROUTE,COOP_EAST_MAP,COOP_MAP,coopMapBounds,coopMapPosition,coopMapActorLabel,coopRotorMapMarkers}=require(dir+'/coop-map.js');
const {ROOM_ROTORS,roomRotorAt}=require(dir+'/coopRoom.js'),I=require(dir+'/island.js'),{Game}=require(dir+'/play.js');
assert.equal(coopMapBounds('rotors'),COOP_ROTOR_MAP);assert.equal(coopMapBounds('west'),COOP_MAP);assert.equal(coopMapBounds('east'),COOP_EAST_MAP);
assert.deepEqual(coopRotorMapMarkers(undefined),[]);
const idle=[null,null],running=[{actor:0,ageMs:100},null],finished=[{actor:0,ageMs:200},{actor:1,ageMs:0}];
for(const state of [idle,running,finished]){
 const marks=coopRotorMapMarkers(state);
 assert.equal(marks.length,3); assert.equal(marks[0].name,'Учебная зона');
 for(const i of [0,1]){
  const m=marks[i+1];assert.equal(m.id,'rotor-'+i);assert.equal(m.point,ROOM_ROTORS[i]);assert(!coopMapPosition(m.point,'rotors').outside);
  assert.equal(m.state,state[i]?'Запущен':'Не запущен');
 }
}
assert.deepEqual(coopMapPosition(ROOM_ROTORS[0],'rotors'),{x:22.5,z:2,outside:false});
assert.deepEqual(coopMapPosition(ROOM_ROTORS[1],'rotors'),{x:27.5,z:2,outside:false});
assert.deepEqual(coopMapPosition({x:100,z:-100},'rotors'),{x:31,z:0,outside:true});
assert.equal(coopMapActorLabel({connected:true,hp:5,x:42.8,z:-7},'rotors'),'HP 5/5 · за пределами схемы');
assert.equal(coopMapActorLabel({connected:true,hp:5,x:18.5,z:-3.35},'rotors'),'HP 5/5');
assert(COOP_ROTOR_ROUTE.every(([x,z])=>!coopMapPosition({x,z},'rotors').outside));
for(const hero of [0,1])for(const fps of [20,30,60,120]){
 const g=new Game(true);g.hero=hero;g.x=hero?1.7:-1.7;g.z=20;g.y=g.supportY=I.height(g.x,g.z);g.yaw=0;
 const prior=JSON.stringify([g.puzzleMask,g.puzzleStarted,g.currency,g.collected]);
 for(let i=0;i<COOP_ROTOR_ROUTE.length;i++){
  const [x,z]=COOP_ROTOR_ROUTE[i];let n=0;
  for(;n<fps*20;n++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.24)break;g.stickX=dx/d;g.stickY=dz/d;g.update(1/fps);}
  assert(n<fps*20,`route failed ${hero}/${fps} ${i}`);
  if(i>=4){g.stickX=g.stickY=0;for(let k=0;k<fps;k++)g.update(1/fps);assert.equal(roomRotorAt(g),i-4);}
 }
 assert.equal(g.hp,5);assert.equal(JSON.stringify([g.puzzleMask,g.puzzleStarted,g.currency,g.collected]),prior);
}
console.log('PASS rotor map marks actual room state, hides absent state, preserves exact west/east bounds and real eight walking routes to both mechanisms');
