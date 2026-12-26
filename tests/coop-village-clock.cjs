'use strict';
const assert=require('node:assert/strict');
const {createCoopRoom,trainingGround,coopVillageArrival,coopVillageNear,jumpGround,COOP_VILLAGE_POINTS}=require('../src/game/coopRoom.ts');
let now=1000,k=0;const logs=[[],[]],progress=[];
const room=createCoopRoom({code:'724851',now:()=>now,token:()=>String(++k).repeat(48),onProgress:p=>progress.push(p)});
const conn=logs.map(log=>({send:raw=>log.push(JSON.parse(raw)),close(){}})),seq=[0,0],act=[0,0],pos=[{x:0,z:17},{x:0,z:25}];
const send=(i,m)=>room.receive(conn[i],JSON.stringify(m));
const latest=()=>logs[1].filter(m=>m.type==='state').at(-1);
const own=i=>latest().players.find(p=>p.id===i);
const pose=(i,extra={})=>send(i,{type:'pose',seq:++seq[i],...pos[i],y:trainingGround(pos[i].x,pos[i].z),face:Math.PI,pace:0,menu:false,blocked:false,...extra});
const action=(i,type,extra={})=>send(i,{type,seq:++act[i],...extra});
const steps=(n,active=[0,1])=>{for(let j=0;j<n;j++){now+=100;for(const i of active)pose(i);room.tick();}};
for(let i=0;i<2;i++){room.open(conn[i]);send(i,{type:'join',version:12,code:'724851'});pose(i);}
action(0,'returnVillage');assert.equal(logs[0].at(-1).reason,'village return unavailable');
// Actual enemy damages Lissa; then Yuki legitimately defeats the foe.
for(let i=0;i<100&&own(0).hp===5;i++)steps(1);const hp=own(0).hp;assert(hp>0&&hp<5);
pos[0]={x:-8,z:25};steps(1);for(const kind of ['cast','castAlt','castField']){action(1,kind,{target:0,...pos[1],y:trainingGround(0,25)});steps(9);}
assert.equal(latest().enemy.hp,0);const saved=structuredClone(progress);assert.equal(saved.at(-1).foeHp,0);steps(30);
// Must be the requesting slot's explicit safe menu, never a forged target.
action(0,'returnVillage',{id:1});assert.equal(logs[0].at(-1).reason,'invalid village return intent');action(0,'returnVillage',{x:0,y:0,z:0});assert.equal(logs[0].at(-1).reason,'invalid village return intent');
action(0,'returnVillage');assert.equal(logs[0].at(-1).reason,'village return unavailable');
now+=100;pose(0,{menu:true,blocked:true});action(0,'returnVillage');assert.equal(logs[0].at(-1).reason,'village return unavailable');
now+=100;pose(0,{menu:false});action(0,'ping');assert.equal(latest().pings.length,1);
// Partner is already standing on the preferred arrival, so choose a safe alternative.
const preferred=coopVillageArrival(0,null);pos[1]={x:preferred.x,z:preferred.z};now+=100;pose(1,preferred);now+=100;pose(0,{menu:true});
const partner=own(1),expected=coopVillageArrival(0,partner);assert(expected&&Math.hypot(expected.x-partner.x,expected.z-partner.z)>=.75);
const prior=own(0);assert.equal(prior.hp,hp);action(0,'returnVillage');const done=own(0);
assert.deepEqual({x:done.x,y:done.y,z:done.z},expected);assert.equal(done.hp,hp);assert.equal(done.hero,prior.hero);for(const k of ['abilityCooldown','altAbilityCooldown','fieldCooldown','prayerGauge','domainCharge','basicCooldown'])assert.equal(done[k],prior[k]);
assert.deepEqual(own(1),partner);assert.equal(latest().pings.length,0);assert.deepEqual(progress,saved);assert.equal(done.menu,false);
assert.deepEqual(logs[0].filter(m=>m.type==='returnedToVillage').at(-1),{type:'returnedToVillage',actor:0});
assert.deepEqual(logs[1].filter(m=>m.type==='returnedToVillage').at(-1),{type:'returnedToVillage',actor:0});
// Delayed old menu/pose reports cannot rewind the host-selected arrival.
now+=100;pose(0,{menu:true});assert.equal(own(0).x,expected.x);now+=100;pose(0,{...expected});assert.equal(own(0).hp,hp);
now+=100;pose(0,{...expected,x:expected.x+.1});assert.equal(own(0).x,expected.x+.1);
// No-op return near the plaza is denied even from menu.
now+=100;pose(0,{...expected,x:expected.x+.1,menu:true});action(0,'returnVillage');assert.equal(logs[0].at(-1).reason,'village return unavailable');
// Stale menu outside the plaza is denied, and prior action remains replay-protected.
now+=100;pose(0,{...expected,x:expected.x+.1,menu:false});now+=100;pose(0,{x:-20,z:29,y:jumpGround(-20,29),menu:true});now+=800;room.tick();action(0,'returnVillage');assert.equal(logs[0].at(-1).reason,'village return unavailable');send(0,{type:'returnVillage',seq:act[0]});assert.equal(logs[0].at(-1).reason,'invalid village return intent');
assert(coopVillageNear(expected));assert(COOP_VILLAGE_POINTS.length>=4);room.stop();console.log('PASS actual AI injury, real victory, requester-only menu return, safe alternate partner spacing, HP/hero/cooldown and progress unchanged, malformed/wrong/stale/blocked/near/combat denial, late pose fence and movement');
