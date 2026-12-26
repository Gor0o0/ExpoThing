'use strict';
const assert=require('node:assert/strict');
const {parseCoopMessage}=require(process.argv[2]+'/coop.js');
const {createCoopRoom,COOP_PROTOCOL,RESCUE_MS}=require('../src/game/coopRoom.ts');
const logs=[[],[]],conn=logs.map(log=>({send:raw=>log.push(JSON.parse(raw)),close(){}}));
const room=createCoopRoom({code:'724851',token:()=> 'a'.repeat(48),trainingAi:false});
for(const c of conn){room.open(c);room.receive(c,JSON.stringify({type:'join',version:COOP_PROTOCOL,code:'724851'}));}
const state=logs[0].filter(m=>m.type==='state').at(-1),parse=m=>parseCoopMessage(JSON.stringify(m));
assert(parse(state));const legacy={...state};delete legacy.rescue;assert(parse(legacy));
const players=state.players.map(p=>p.id===0?{...p,hp:0}:p),valid={actor:1,target:0,remainingMs:RESCUE_MS};
const down={...state,players,rescue:valid};assert(parse(down));
for(const bad of [{...valid,actor:0},{...valid,target:1},{...valid,remainingMs:0},{...valid,remainingMs:RESCUE_MS+1},{...valid,remainingMs:0.2},{...valid,hp:5},{...valid,target:2},[]])assert.equal(parse({...down,rescue:bad}),null);
assert.equal(parse({...state,rescue:valid}),null);
assert.equal(parse({...down,players:players.map(p=>p.id===0?{...p,connected:false}:p)}),null);
assert.equal(parse({...down,players:players.map(p=>p.id===1?{...p,hp:0}:p)}),null);
room.stop();
console.log('PASS optional protocol12 rescue state, legacy absence/null, strict actor/target/order/time/health/connection schema');
