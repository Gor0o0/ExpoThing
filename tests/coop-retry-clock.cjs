'use strict';
const assert=require('node:assert/strict');
const {createCoopRoom,trainingGround,coopRetryPoint,RESCUE_HP}=require('../src/game/coopRoom.ts');
let now=1000,tk=0;const logs=[[],[]],progress=[];
const room=createCoopRoom({code:'724851',now:()=>now,token:()=>String(++tk).repeat(48),holdMs:1200,onProgress:p=>progress.push(p)});
const conn=logs.map(log=>({send:raw=>log.push(JSON.parse(raw)),close(){}}));
const seq=[0,0],actions=[0,0],p=[{x:0,z:17},{x:0,z:25}];
const send=(i,m)=>room.receive(conn[i],JSON.stringify(m));
const latest=()=>logs[0].filter(m=>m.type==='state').at(-1);
const own=i=>latest().players.find(v=>v.id===i);
const pose=(i,extra={})=>send(i,{type:'pose',seq:++seq[i],...p[i],y:trainingGround(p[i].x,p[i].z),face:Math.PI,pace:0,menu:false,blocked:false,...extra});
const action=(i,type,extra={})=>send(i,{type,seq:++actions[i],...extra});
const steps=(n,active=[0,1])=>{for(let k=0;k<n;k++){now+=100;for(const i of active)pose(i);room.tick();room.expire();}};
for(let i=0;i<2;i++){room.open(conn[i]);send(i,{type:'join',version:12,code:'724851'});}
pose(0);pose(1);action(0,'retry');assert.equal(logs[0].at(-1).reason,'retry unavailable');
for(let i=0;i<200&&own(0).hp>0;i++)steps(1);
assert.equal(own(0).hp,0);assert.equal(own(1).hp,5);assert.equal(latest().retry,null);action(0,'retry');assert.equal(logs[0].at(-1).reason,'retry unavailable');
// Actual ranged cast damages the enemy, then remaining hero also goes down.
action(1,'cast',{target:0,...p[1],y:trainingGround(0,25)});steps(9);assert.equal(latest().enemy.hp,4);const saved=structuredClone(progress);
p[1]={x:.3,z:17};for(let i=0;i<220&&own(1).hp>0;i++)steps(1);
assert.equal(own(1).hp,0);assert.deepEqual(latest().retry,{ready:[false,false]});
action(0,'retry',{x:1,y:2,z:3});assert.equal(logs[0].at(-1).reason,'invalid retry intent');
action(0,'retry');assert.deepEqual(latest().retry.ready,[true,false]);assert.equal(own(0).hp,0);send(0,{type:'retry',seq:actions[0]});assert.equal(logs[0].at(-1).reason,'invalid retry intent');
action(0,'retry');assert.deepEqual(latest().retry.ready,[false,false]);
action(0,'retry');const token=logs[1].find(m=>m.type==='welcome').token;room.closed(conn[1]);assert.equal(latest().retry,null);
action(0,'retry');assert.equal(logs[0].at(-1).reason,'retry unavailable');
room.open(conn[1]);send(1,{type:'join',version:12,code:'724851',token});seq[1]=0;actions[1]=0;assert.deepEqual(latest().retry.ready,[false,false]);assert.equal(own(1).hp,0);
action(0,'retry');action(1,'retry');const recovered=latest();assert.equal(recovered.retry,null);assert.equal(recovered.enemy.hp,4);assert.deepEqual(progress,saved);
for(let i=0;i<2;i++){const a=own(i);assert.deepEqual({x:a.x,y:a.y,z:a.z},coopRetryPoint(i));assert.equal(a.hp,RESCUE_HP);assert.equal(a.hero,i);assert.equal(a.combat,false);assert.equal(a.prayerGauge,0);assert.equal(a.domainCharge,0);assert.deepEqual(logs[i].filter(m=>m.type==='retreated').at(-1),{type:'retreated',actors:[0,1]});}
// Delayed old position cannot rewrite recovery, even though its seq grows.
steps(1);assert.deepEqual({x:own(0).x,y:own(0).y,z:own(0).z},coopRetryPoint(0));
now+=100;for(let i=0;i<2;i++)pose(i,coopRetryPoint(i));assert.equal(own(0).hp,2);
now+=100;pose(0,{...coopRetryPoint(0),x:coopRetryPoint(0).x-.1});assert.equal(own(0).x,coopRetryPoint(0).x-.1);
// Both get KO again by actual AI; after partner leave, solo retry allowed.
for(let i=0;i<220&&(own(0).hp>0||own(1).hp>0);i++)steps(1);assert.equal(own(0).hp,0);assert.equal(own(1).hp,0);
action(1,'retry');room.closed(conn[1]);assert.equal(latest().retry,null);now+=1300;room.expire();assert.deepEqual(latest().retry.ready,[false,false]);action(0,'retry');assert.equal(own(0).hp,2);assert.equal(latest().players.length,1);assert.equal(latest().enemy.hp,4);assert.deepEqual(progress,saved);
room.stop();console.log('PASS actual AI both KO, live-player denial, forged/replay denial, cancel/disconnect/rejoin, two consents and shelter HP2/positions, delayed pose protection, stranded solo after slot expiry, checkpoint unchanged');
