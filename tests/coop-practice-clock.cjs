'use strict';
const assert=require('node:assert/strict');
const {createCoopRoom,trainingGround,WIND_PADS}=require('../src/game/coopRoom.ts');
function fixture(trainingAi=true,initial={foeHp:0,relayCompleted:true,survey:2}){
 let now=1000,k=0;const logs=[[],[]],progress=[];
 const room=createCoopRoom({code:'724851',now:()=>now,token:()=>String(++k).repeat(48),trainingAi,progress:initial,onProgress:p=>progress.push(p)});
 const conn=logs.map(log=>({send:raw=>log.push(JSON.parse(raw)),close(){}})),seq=[0,0],act=[0,0];
 const pos=WIND_PADS.map(p=>({x:p.x,y:trainingGround(p.x,p.z),z:p.z}));
 const send=(i,m)=>room.receive(conn[i],JSON.stringify(m));
 const join=(i,token)=>{room.open(conn[i]);send(i,{type:'join',version:12,code:'724851',...(token?{token}:{})});seq[i]=0;act[i]=0;};
 const latest=()=>logs[0].filter(m=>m.type==='state').at(-1);
 const own=i=>latest().players.find(p=>p.id===i);
 const pose=(i,extra={})=>send(i,{type:'pose',seq:++seq[i],...pos[i],face:Math.PI,pace:0,menu:false,blocked:false,...extra});
 const action=(i,type,extra={})=>send(i,{type,seq:++act[i],...extra});
 const steps=(n,active=[0,1])=>{for(let j=0;j<n;j++){now+=100;for(const i of active)pose(i);room.tick();}};
 const move=(i,x,z,y=trainingGround(x,z))=>{pos[i]={x,z,y};};
 const resetPad=i=>move(i,WIND_PADS[i].x,WIND_PADS[i].z);
 return {room,logs,progress,conn,send,join,latest,own,pose,action,steps,move,resetPad,pos,act,advance:n=>{now+=n;room.tick();}};
}
{
 const f=fixture(false);const {room,logs,progress,conn,send,join,latest,own,pose,action,steps,move,resetPad,pos,act,advance}=f;
 const outsiderLog=[],outsider={send:v=>outsiderLog.push(JSON.parse(v)),close(){}};room.open(outsider);room.receive(outsider,JSON.stringify({type:'practice',seq:1}));assert.equal(outsiderLog.at(-1).reason,'room code or protocol');
 join(0);pose(0);action(0,'practice');assert.equal(logs[0].at(-1).reason,'practice unavailable');join(1);pose(1);steps(1);
 action(0,'practice',{hp:6});assert.equal(logs[0].at(-1).reason,'invalid practice intent');action(0,'practice',{id:1});assert.equal(logs[0].at(-1).reason,'invalid practice intent');
 advance(40);pose(0,{blocked:true});action(0,'practice');assert.equal(logs[0].at(-1).reason,'practice unavailable');advance(40);pose(0,{menu:true});action(0,'practice');assert.equal(logs[0].at(-1).reason,'practice unavailable');advance(40);pose(0,{pace:2});action(0,'practice');assert.equal(logs[0].at(-1).reason,'practice unavailable');steps(1);
 action(0,'practice');assert.deepEqual(latest().practice,{active:false,ready:[true,false]});assert.equal(latest().enemy.hp,0);assert.equal(latest().survey.stage,2);
 send(0,{type:'practice',seq:act[0]});assert.equal(logs[0].at(-1).reason,'invalid practice intent');
 action(0,'practice');assert.deepEqual(latest().practice.ready,[false,false]);
 action(0,'practice');move(0,-1.7,23);steps(1);assert.deepEqual(latest().practice.ready,[false,false]);resetPad(0);steps(1);
 action(0,'practice');advance(800);assert.deepEqual(latest().practice.ready,[false,false]);steps(1);
 action(0,'practice');action(1,'wind',{pad:1});assert.deepEqual(latest().practice.ready,[false,false]);move(1,1.7,23);steps(1);resetPad(1);steps(1);
 action(0,'ping');assert.equal(latest().pings.length,1);
 action(0,'practice');action(1,'practice');assert.deepEqual(latest().practice,{active:true,ready:[false,false]});assert.equal(latest().enemy.hp,6);assert.equal(latest().survey,undefined);assert.equal(latest().pings.length,0);assert.deepEqual(progress,[]);
 action(1,'cast',{target:0,...pos[1]});steps(9);assert.equal(latest().enemy.hp,4);assert.deepEqual(progress,[]);
 action(0,'practice');assert.equal(latest().enemy.hp,0);assert.equal(latest().practice.active,false);assert.equal(latest().survey.stage,2);assert.equal(latest().survey.unlocked,true);assert.deepEqual(latest().survey.ready,[false,false]);assert.deepEqual(latest().wind,{pads:[null,null],openMs:0});assert.equal(own(0).hp,5);assert.deepEqual(progress,[]);
 steps(30);action(0,'practice');action(1,'practice');assert(latest().practice.active);const oldToken=logs[1].find(m=>m.type==='welcome').token;
 room.closed(conn[1]);assert.equal(latest().practice.active,false);assert.equal(latest().survey.stage,2);assert.equal(latest().enemy.hp,0);join(1,oldToken);steps(40);
 action(0,'practice');action(1,'practice');assert(latest().practice.active);
 // New practice round, actual ranged attacks resolve a temporary enemy;
 // normal victory checkpoint remains exact even after repeated practice.
 for(const kind of ['cast','castAlt','castField']){action(1,kind,{target:0,...pos[1]});steps(9);}
 assert.equal(latest().enemy.hp,0);assert.equal(latest().practice.active,false);assert.equal(latest().survey.stage,2);assert.deepEqual(progress,[]);
 room.stop();
}
{
 const {room,join,pose,steps,action,latest,own,move,progress}=fixture(true);join(0);join(1);pose(0);pose(1);steps(1);action(0,'practice');action(1,'practice');assert(latest().practice.active);
 move(0,-.3,17);move(1,.3,17);for(let n=0;n<200&&latest().practice.active;n++)steps(1);
 assert.equal(own(0).hp,0);assert.equal(own(1).hp,0);assert.equal(latest().enemy.hp,0);assert.equal(latest().practice.active,false);assert(latest().retry);assert.deepEqual(progress,[]);
 action(0,'retry');action(1,'retry');assert.equal(own(0).hp,2);assert.equal(own(1).hp,2);assert.deepEqual(progress,[]);room.stop();
}
{
 const {room,join,pose,steps,action,logs,latest}=fixture(false,{foeHp:6,relayCompleted:false});join(0);join(1);pose(0);pose(1);steps(1);action(0,'practice');assert.equal(logs[0].at(-1).reason,'practice unavailable');assert.equal(latest().practice,null);assert.equal(latest().enemy.hp,6);room.stop();
}
console.log('PASS practice consent/cancel/move/stale/relay occupancy, malformed/replay/unfinished refusal, actual casts and repeat victory, either stop/disconnect, V2 unchanged, real AI both KO auto stop and normal retreat');
