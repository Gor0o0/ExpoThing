'use strict';
const assert=require('node:assert/strict');
const {parseCoopMessage}=require(process.argv[2]+'/coop.js');
const {createCoopRoom,COOP_PROTOCOL,COOP_PING_MS}=require('../src/game/coopRoom.ts');
const logs=[[],[]],conn=logs.map(log=>({send:raw=>log.push(JSON.parse(raw)),close(){}}));
const room=createCoopRoom({code:'724851',progress:{foeHp:0,relayCompleted:true,survey:1},token:()=> 'a'.repeat(48),trainingAi:false});
for(const c of conn){room.open(c);room.receive(c,JSON.stringify({type:'join',version:COOP_PROTOCOL,code:'724851'}));}
const state=logs[0].filter(m=>m.type==='state').at(-1),parse=m=>parseCoopMessage(JSON.stringify(m));
assert(parse(state));const legacy={...state};delete legacy.pings;assert(parse(legacy));
const marker={actor:0,x:-15,y:3.25,z:29,remainingMs:COOP_PING_MS};assert(parse({...state,pings:[marker]}));
assert(parse({...state,pings:[marker,{...marker,actor:1,x:-25}]}));
for(const bad of [[{...marker,actor:2}],[{...marker,x:101}],[{...marker,y:NaN}],[{...marker,remainingMs:0}],[{...marker,remainingMs:COOP_PING_MS+1}],[{...marker,remainingMs:17.2}],[{...marker,hero:1}],[marker,marker],[marker,{...marker,actor:1},marker],null,'marker',{}])assert.equal(parse({...state,pings:bad}),null);
for(const players of [state.players.slice(1),state.players.map(p=>p.id===0?{...p,hp:0}:p),state.players.map(p=>p.id===1?{...p,connected:false}:p)])assert.equal(parse({...state,players,pings:[marker]}),null);
assert.equal(parse({...state,enemy:{...state.enemy,hp:6},pings:[marker]}),null);
room.stop();
console.log('PASS optional protocol12 pings snapshot rejects invalid coords/owners/TTL/duplicates, unconnected/dead owner, active foe; legacy absence accepted');
