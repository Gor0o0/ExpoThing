'use strict';
const assert=require('node:assert/strict'),dir=process.argv[2],{createCoopRoom,COOP_LOOKOUT,COOP_SOUTH_LOOKOUT}=require(dir+'/coopRoom.js'),{parseCoopMessage}=require(dir+'/coop.js');
let now=1000,k=0;const logs=[[],[]],writes=[],room=createCoopRoom({code:'724851',now:()=>now,token:()=>String(++k).repeat(48),trainingAi:false,progress:{foeHp:0,relayCompleted:true,survey:2},onProgress:p=>writes.push(p)});const conns=logs.map(log=>({send:raw=>log.push(JSON.parse(raw)),close(){}}));
const send=(i,m)=>room.receive(conns[i],JSON.stringify(m));
const pose=(i,seq,p)=>send(i,{type:'pose',seq,x:p.x,y:p.y,z:p.z,face:0,pace:0,menu:false,blocked:false});
const state=()=>structuredClone(logs[0].filter(m=>m.type==='state').at(-1));const parse=m=>parseCoopMessage(JSON.stringify(m));
for(let i=0;i<2;i++){room.open(conns[i]);send(i,{type:'join',version:12,code:'724851'});pose(i,1,COOP_LOOKOUT);}
const base=state();assert(parse(base));assert.equal(base.lookoutSouth,undefined);assert.equal(parse({...base,lookoutSouth:{visited:false,ready:[false,false]}}),null);
send(0,{type:'lookoutMark',seq:1});send(1,{type:'lookoutMark',seq:1});
let unlocked=state();assert.deepEqual(unlocked.lookoutSouth,{visited:false,ready:[false,false]});assert(parse(unlocked));
const legacy=structuredClone(unlocked);delete legacy.lookoutSouth;assert(parse(legacy),'old protocol12 omits optional new field');
for(const patch of [{visited:true,ready:[true,false]},{visited:false,ready:[true,true]},{visited:false,ready:[1,false]},{visited:false,ready:[false]},{visited:false,ready:[true,false],reward:20},null])assert.equal(parse({...unlocked,lookoutSouth:patch}),null);
for(const lookout of [undefined,{visited:false,ready:[false,false]}])assert.equal(parse({...unlocked,lookout}),null);
now+=100;pose(0,2,COOP_SOUTH_LOOKOUT);pose(1,2,COOP_SOUTH_LOOKOUT);send(0,{type:'lookoutSouthMark',seq:2});const marked=state();assert(parse(marked));assert.deepEqual(marked.lookoutSouth,{visited:false,ready:[true,false]});
const offline=structuredClone(marked);offline.players[1].connected=false;assert.equal(parse(offline),null);
assert.equal(parse({...marked,survey:{...marked.survey,stage:1}}),null);
send(1,{type:'lookoutSouthMark',seq:2});assert.deepEqual(state().lookoutSouth,{visited:true,ready:[false,false]});assert(parse(state()));assert.deepEqual(writes,[]);
room.stop();console.log('PASS strict additive southern state, legacy absence, locked and malformed/forged reward/offline ready rejected, no checkpoint write');
