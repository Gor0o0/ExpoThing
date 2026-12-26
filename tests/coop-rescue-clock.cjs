'use strict';
const assert=require('node:assert/strict');
const {createCoopRoom,trainingGround,RESCUE_MS,RESCUE_HP}=require('../src/game/coopRoom.ts');
let now=1000,tk=0;const logs=[[],[]],progress=[];
const room=createCoopRoom({code:'724851',now:()=>now,token:()=>String(++tk).repeat(48),onProgress:p=>progress.push(p)});
const conn=logs.map(log=>({send:raw=>log.push(JSON.parse(raw)),close(){}}));
const seq=[0,0],actions=[0,0],p=[{x:0,z:17},{x:0,z:25}];
const send=(i,m)=>room.receive(conn[i],JSON.stringify(m));
const latest=()=>logs[1].filter(m=>m.type==='state').at(-1);
const own=i=>latest().players.find(v=>v.id===i);
const pose=(i,extra={})=>send(i,{type:'pose',seq:++seq[i],...p[i],y:trainingGround(p[i].x,p[i].z),face:Math.PI,pace:0,menu:false,blocked:false,...extra});
const action=(i,type,extra={})=>send(i,{type,seq:++actions[i],...extra});
const steps=(n,active=[0,1])=>{for(let k=0;k<n;k++){now+=100;for(const i of active)pose(i);room.tick();}};
for(let i=0;i<2;i++){room.open(conn[i]);send(i,{type:'join',version:12,code:'724851'});}
pose(0);pose(1);
for(let i=0;i<200&&own(0).hp>0;i++)steps(1);
assert.equal(own(0).hp,0);assert.equal(own(1).hp,5);const down={x:own(0).x,y:own(0).y,z:own(0).z};
action(0,'rescue');assert.equal(logs[0].at(-1).reason,'rescue unavailable');
action(1,'rescue',{target:0,hp:5});assert.equal(logs[1].at(-1).reason,'invalid rescue intent');
action(1,'rescue');assert.equal(logs[1].at(-1).reason,'rescue unavailable');
// Enemy is still active; aider can try in combat but a real attack cancels.
p[1]={x:.3,z:17};steps(1);
for(let i=0;i<40&&latest().enemy.windup<=.2;i++)steps(1);
assert(latest().enemy.windup>.2);const hp=own(1).hp;
action(1,'rescue');assert(latest().rescue);for(let i=0;i<8&&own(1).hp===hp;i++)steps(1);
assert(own(1).hp<hp);assert.equal(latest().rescue,null);assert.equal(own(0).hp,0);
// Defeat the real enemy at medium range; progress is changed only by combat.
p[1]={x:0,z:25};steps(2);
for(const kind of ['cast','castAlt','castField']){action(1,kind,{target:0,...p[1],y:trainingGround(0,25)});steps(9);}
assert.equal(latest().enemy.hp,0);const saved=structuredClone(progress);
p[1]={x:.3,z:17};steps(24);action(1,'rescue');assert(latest().rescue);
steps(5);assert(latest().rescue.remainingMs<=700&&own(0).hp===0);
// Movement inside the reach is still a cancellation.
p[1]={x:.7,z:17};steps(1);assert.equal(latest().rescue,null);
p[1]={x:.3,z:17};steps(1);action(1,'rescue');assert(latest().rescue);steps(2);now+=100;pose(1,{menu:true});assert.equal(latest().rescue,null);
now+=100;pose(1,{menu:false});action(1,'rescue');assert(latest().rescue);now+=800;room.tick();assert.equal(latest().rescue,null);assert.equal(own(0).hp,0);
steps(1);action(1,'rescue');assert(latest().rescue);steps(3);
const downToken=logs[0].find(m=>m.type==='welcome').token;room.closed(conn[0]);assert.equal(latest().rescue,null);
room.open(conn[0]);send(0,{type:'join',version:12,code:'724851',token:downToken});assert.equal(own(0).hp,0);
steps(1);action(1,'rescue');assert.equal(latest().rescue.remainingMs,RESCUE_MS);steps(11);assert.equal(own(0).hp,0);assert(latest().rescue);
steps(1);assert.equal(latest().rescue,null);assert.equal(own(0).hp,RESCUE_HP);assert.deepEqual({x:own(0).x,y:own(0).y,z:own(0).z},down);
assert.deepEqual(progress,saved);action(1,'rescue');assert.equal(logs[1].at(-1).reason,'rescue unavailable');
room.stop();
console.log('PASS real AI downed slot, aid hit/move/menu/stale/disconnect cancellation, 1.2s uninterrupted host revive to 2HP, same position, no additional checkpoint, replay and healthy/self/forged target rejected');
