const assert=require('node:assert/strict');
const {createCoopRoom,COOP_SIGNAL_COOLDOWN_MS,trainingGround}=require('../src/game/coopRoom.ts');
let now=1000,k=0;const logs=[[],[]],progress=[];
const room=createCoopRoom({code:'724851',now:()=>now,token:()=>String(++k).repeat(48),onProgress:p=>progress.push(p)});
const conn=logs.map(log=>({send:raw=>log.push(JSON.parse(raw)),close(){}})),seq=[0,0],act=[0,0];
const send=(i,m)=>room.receive(conn[i],JSON.stringify(m));
const latest=()=>logs[0].filter(m=>m.type==='state').at(-1),own=i=>latest().players.find(p=>p.id===i);
const action=(i,signal,extra={})=>send(i,{type:'signal',seq:++act[i],signal,...extra});
const events=i=>logs[i].filter(m=>m.type==='partnerSignal');
const pose=(i)=>send(i,{type:'pose',seq:++seq[i],x:0,y:trainingGround(0,i===0?17:25),z:i===0?17:25,face:Math.PI,pace:0,menu:false,blocked:false});
room.open(conn[0]);send(0,{type:'join',version:12,code:'724851'});action(0,0);assert.equal(logs[0].at(-1).reason,'signal unavailable');
room.open(conn[1]);send(1,{type:'join',version:12,code:'724851'});pose(0);pose(1);
for(const invalid of [-1,4,NaN,null,'0',{},[]]){action(0,invalid);assert.equal(logs[0].at(-1).reason,'invalid signal intent');}
action(0,0,{actor:1});assert.equal(logs[0].at(-1).reason,'invalid signal intent');action(0,0,{text:'arbitrary'});assert.equal(logs[0].at(-1).reason,'invalid signal intent');
const before=structuredClone(latest());action(0,1);assert.deepEqual(events(0).at(-1),{type:'partnerSignal',actor:0,signal:1});assert.deepEqual(events(1).at(-1),events(0).at(-1));assert.deepEqual(latest(),before);assert.equal(progress.length,0);
send(0,{type:'signal',seq:act[0],signal:2});assert.equal(logs[0].at(-1).reason,'invalid signal intent');action(0,2);assert.equal(logs[0].at(-1).reason,'signal cooling down');assert.equal(events(0).length,1);
action(1,0);assert.deepEqual(events(0).at(-1),{type:'partnerSignal',actor:1,signal:0});
now+=COOP_SIGNAL_COOLDOWN_MS;action(0,3);assert.deepEqual(events(1).at(-1),{type:'partnerSignal',actor:0,signal:3});
for(let i=0;i<220&&own(0).hp>0;i++){now+=100;pose(0);pose(1);room.tick();}
assert.equal(own(0).hp,0);assert.equal(own(1).hp,5);
const down=structuredClone(latest()),writes=structuredClone(progress);action(0,2);assert.deepEqual(events(1).at(-1),{type:'partnerSignal',actor:0,signal:2});assert.deepEqual(latest(),down);assert.deepEqual(progress,writes);
const token=logs[0].find(m=>m.type==='welcome').token;room.closed(conn[0]);room.open(conn[0]);send(0,{type:'join',version:12,code:'724851',token});act[0]=0;
action(0,2);assert.equal(logs[0].at(-1).reason,'signal cooling down');now+=COOP_SIGNAL_COOLDOWN_MS;action(0,2);assert.deepEqual(events(1).at(-1),{type:'partnerSignal',actor:0,signal:2});assert.equal(own(0).hp,0);
room.closed(conn[1]);now+=COOP_SIGNAL_COOLDOWN_MS;action(0,2);assert.equal(logs[0].at(-1).reason,'signal unavailable');assert.deepEqual(progress,writes);room.stop();
console.log('PASS strict fixed signal intents, forged/replay/rate denial, independent sender limits, real AI KO help, reconnect rate fence, absent partner denial, no gameplay/save mutation');
