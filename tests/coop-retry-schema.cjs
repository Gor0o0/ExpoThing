'use strict';
const assert=require('node:assert/strict');
const {parseCoopMessage}=require(process.argv[2]+'/coop.js');
const {createCoopRoom}=require('../src/game/coopRoom.ts');
const logs=[[],[]],cs=logs.map(log=>({send:raw=>log.push(JSON.parse(raw)),close(){}}));let tk=0;
const room=createCoopRoom({code:'724851',token:()=>String(++tk).repeat(48),trainingAi:false});
for(const c of cs){room.open(c);room.receive(c,JSON.stringify({type:'join',version:12,code:'724851'}));}
const state=logs[0].filter(m=>m.type==='state').at(-1),parse=m=>parseCoopMessage(JSON.stringify(m));
assert(parse(state));const legacy={...state};delete legacy.retry;assert(parse(legacy));
const down={...state,players:state.players.map(p=>({...p,hp:0}))};assert(parse({...down,retry:{ready:[false,false]}}));assert(parse({...down,retry:{ready:[true,false]}}));assert(parse({...down,retry:{ready:[false,true]}}));
for(const r of [{ready:[true,true]},{ready:[true]},{ready:[false,false,false]},{ready:[0,false]},{ready:[false,false],x:1},'retry',[],{}])assert.equal(parse({...down,retry:r}),null);
assert.equal(parse({...state,retry:{ready:[false,false]}}),null);
assert.equal(parse({...down,players:down.players.map(p=>p.id===0?{...p,connected:false}:p),retry:{ready:[false,false]}}),null);
assert(parse({...down,players:down.players.slice(1),retry:{ready:[false,false]}}));assert.equal(parse({...down,players:down.players.slice(1),retry:{ready:[true,false]}}),null);
for(const actors of [[0],[1],[0,1]])assert(parse({type:'retreated',actors}));
for(const actors of [[],[0,0],[0,1,1],[2],null,'0'])assert.equal(parse({type:'retreated',actors}),null);
assert.equal(parse({type:'retreated',actors:[0],hp:5}),null);room.stop();console.log('PASS backwards-compatible retry optional state, connected all KO vote only, invalid lengths/duplicates/forged target rejected, strict retreated event');
