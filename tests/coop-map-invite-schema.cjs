'use strict';
const assert=require('node:assert/strict'),dir=process.argv[2],{createCoopRoom,COOP_LOOKOUT,COOP_SOUTH_LOOKOUT,roomMapInvitePoint}=require(dir+'/coopRoom.js'),{parseCoopMessage}=require(dir+'/coop.js');
let now=1000,k=0;const logs=[[],[]],writes=[],room=createCoopRoom({code:'724851',now:()=>now,token:()=>String(++k).repeat(48),trainingAi:false,progress:{foeHp:0,relayCompleted:true,survey:2},onProgress:p=>writes.push(p)});const conns=logs.map(log=>({send:raw=>log.push(JSON.parse(raw)),close(){}}));
const send=(i,m)=>room.receive(conns[i],JSON.stringify(m));
const pose=(i,seq,p,menu=false)=>send(i,{type:'pose',seq,x:p.x,y:p.y,z:p.z,face:0,pace:0,menu,blocked:false});
const state=()=>structuredClone(logs[0].filter(m=>m.type==='state').at(-1));const parse=m=>parseCoopMessage(JSON.stringify(m));
for(let i=0;i<2;i++){room.open(conns[i]);send(i,{type:'join',version:12,code:'724851'});pose(i,1,COOP_LOOKOUT);}
let base=state();assert.equal(base.mapInvites,true);assert(parse(base));const legacy=structuredClone(base);delete legacy.mapInvites;assert(parse(legacy),'old protocol12 may omit capability');
for(const bad of [false,null,1,'true',{},[]])assert.equal(parse({...base,mapInvites:bad}),null);
assert.equal(parse({...base,practice:{active:true,ready:[false,false]},mapInvites:true}),null);
now+=100;pose(0,2,COOP_LOOKOUT,true);send(0,{type:'pingMarker',seq:1,marker:'east-south'});assert.equal(state().pings.length,0);
pose(0,3,COOP_LOOKOUT,false);send(0,{type:'lookoutMark',seq:2});send(1,{type:'lookoutMark',seq:1});
assert(state().lookout.visited);now+=100;pose(0,4,COOP_LOOKOUT,true);send(0,{type:'pingMarker',seq:3,marker:'east-south'});
let invited=state();assert(parse(invited));assert.deepEqual(invited.pings,[{actor:0,...roomMapInvitePoint('east-south',true,2,true),remainingMs:20000}]);assert.equal(invited.pings[0].y,COOP_SOUTH_LOOKOUT.y);
now+=20001;room.tick();assert.equal(state().pings.length,0);assert.deepEqual(writes,[]);
room.stop();console.log('PASS strict optional map invite capability and legacy absence, locked south until north visited, exact canonical target and 20 s expiry, zero writes');
