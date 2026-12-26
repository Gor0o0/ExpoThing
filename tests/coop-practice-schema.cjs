'use strict';
const assert=require('node:assert/strict');
const {parseCoopMessage}=require(process.argv[2]+'/coop.js');
const {createCoopRoom,WIND_PADS}=require('../src/game/coopRoom.ts');
const logs=[[],[]],cs=logs.map(log=>({send:raw=>log.push(JSON.parse(raw)),close(){}}));let tk=0;
const room=createCoopRoom({code:'724851',token:()=>String(++tk).repeat(48),trainingAi:false,progress:{foeHp:0,relayCompleted:true,survey:2}});
for(let i=0;i<2;i++){const c=cs[i];room.open(c);room.receive(c,JSON.stringify({type:'join',version:12,code:'724851'}));room.receive(c,JSON.stringify({type:'pose',seq:1,...WIND_PADS[i],face:Math.PI,pace:0,menu:false,blocked:false}));}
const state=logs[0].filter(m=>m.type==='state').at(-1),parse=m=>parseCoopMessage(JSON.stringify(m));
assert(parse(state));const legacy={...state};delete legacy.practice;assert(parse(legacy));assert(parse({...state,practice:null}));assert(parse({...state,practice:{active:false,ready:[true,false]}}));
for(const p of [{active:false,ready:[true,true]},{active:1,ready:[false,false]},{active:false,ready:[0,false]},{active:false,ready:[true]},{active:false,ready:[true,false],x:1},{active:true,ready:[false,false]},'practice',{},[]])assert.equal(parse({...state,practice:p}),null);
assert.equal(parse({...state,players:state.players.map(p=>p.id===0?{...p,hp:0}:p),practice:{active:false,ready:[true,false]}}),null);
for(let i=0;i<2;i++)room.receive(cs[i],JSON.stringify({type:'practice',seq:1}));const active=logs[0].filter(m=>m.type==='state').at(-1);assert(parse(active));assert.equal(active.survey,undefined);const old={...active};delete old.practice;assert(parse(old));
assert.equal(parse({...active,practice:{active:true,ready:[true,false]}}),null);assert.equal(parse({...active,practice:{active:false,ready:[false,false]}}),null);assert.equal(parse({...active,players:active.players.slice(1)}),null);assert.equal(parse({...active,players:active.players.map(p=>({...p,connected:false}))}),null);
room.stop();console.log('PASS practice optional state is strict; legacy omission accepted; active practice does not expose incompatible survey snapshot, both connected only');
