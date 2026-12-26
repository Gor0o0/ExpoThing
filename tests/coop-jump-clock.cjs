'use strict';
const assert=require('node:assert/strict');
const {jumpLift,jumpPoint,JUMP_MS,JUMP_HEIGHT,JUMP_MAX_PACE,trainingGround,trainingGrounded,jumpGround,jumpGrounded}=require('../src/game/coopRoom.ts');
const {height,obstacles}=require(process.argv[2]+'/island.js');
for(const [x,z,r] of obstacles)assert(Math.hypot(Math.max(-3.65-x,0,x-3.65),Math.max(15.2-z,0,z-21.8))>r+.4);
let paths=0,steps=0,maxError=0;
for(const x of [-3.65,-2,0,2,3.65])for(const z of [15.2,17,20,21.8])for(let i=0;i<32;i++)for(const pace of [0,2,8]){
 const o={x,y:trainingGround(x,z),z},a=i*Math.PI/16;assert(trainingGrounded(o));
 for(let k=0;k<=20;k++){const ms=JUMP_MS*k/20,p=jumpPoint(o,a,pace,ms);
  assert(jumpGrounded({x:p.x,y:p.y-jumpLift(ms),z:p.z}));
  if(p.z>21.8)assert(p.x>=-3.4&&p.x<=-1.8);
  assert(Math.hypot(p.x-x,p.z-z)<=Math.min(pace,JUMP_MAX_PACE)*ms/1000+1e-8);
  assert(Math.abs(p.y-jumpGround(p.x,p.z)-jumpLift(ms))<1e-8);
  maxError=Math.max(maxError,Math.abs(height(p.x,p.z)-jumpGround(p.x,p.z)));steps++;
 }
 paths++;
}
assert(maxError<.035);assert.equal(jumpLift(0),0);assert.equal(jumpLift(JUMP_MS),0);assert.equal(jumpLift(JUMP_MS/2),JUMP_HEIGHT);
assert(!trainingGrounded({x:0,y:8,z:20}));assert(!trainingGrounded({x:4,y:trainingGround(4,20),z:20}));
console.log('PASS '+paths+' jump paths, '+steps+' elapsed samples, ground error '+maxError.toFixed(5)+'m, apex '+JUMP_HEIGHT+'m, standing and clipped/capped running jumps');
const {createCoopRoom,COOP_PROTOCOL}=require('../src/game/coopRoom.ts');
let now=1000,tk=0;const messages=[[],[]],room=createCoopRoom({code:'724851',now:()=>now,token:()=>String(++tk).repeat(48),trainingAi:false});
const conn=messages.map(log=>({send:raw=>log.push(JSON.parse(raw)),close(){}}));
const seq=[0,0],act=[0,0];
const send=(i,m)=>room.receive(conn[i],JSON.stringify(m));
const latest=()=>messages[0].filter(m=>m.type==='state').at(-1);
const origins=[{x:-1.7,y:trainingGround(-1.7,20),z:20},{x:1.7,y:trainingGround(1.7,20),z:20}];
const pose=(i,extra={})=>send(i,{type:'pose',seq:++seq[i],...origins[i],face:Math.PI,pace:0,menu:false,blocked:false,...extra});
const jump=(i)=>send(i,{type:'jumpStart',seq:++act[i]});
for(let i=0;i<2;i++){room.open(conn[i]);send(i,{type:'join',version:COOP_PROTOCOL,code:'724851'});pose(i);jump(i);}
const serials=latest().players.map(p=>p.jump.serial);assert.notEqual(serials[0],serials[1]);
for(let k=1;k<=5;k++){now+=100;pose(0);pose(1);room.tick();}
for(const p of latest().players)assert(Math.abs(p.y-origins[p.id].y-jumpLift(500))<1e-8);
pose(0,{menu:true});assert.equal(messages[0].at(-1).reason,'in combat');
send(0,{type:'select',hero:1});assert.equal(messages[0].at(-1).reason,'select only own hero in safe menu');
for(let k=6;k<=10;k++){now+=100;pose(0);room.tick();}
assert(latest().players.every(p=>p.jump.done&&p.jump.elapsedMs===JUMP_MS));assert.equal(latest().enemy.hp,6);
for(let i=0;i<2;i++){now+=35;pose(i,{jumpAck:serials[i]});assert.equal(latest().players[i].jump,null);}
now+=100;pose(0);jump(0);now+=200;pose(0);room.tick();
assert(latest().players[0].y>origins[0].y);
now+=10000;room.tick();
const stale=latest().players[0];assert(stale.jump.done&&stale.jump.elapsedMs<JUMP_MS);assert.equal(stale.y,origins[0].y);assert(!stale.blocked);
now+=100;pose(0,{jumpAck:stale.jump.serial});assert.equal(latest().players[0].jump,null);
room.stop();
console.log('PASS fake clock simultaneous independent jumps, selection/menu lock, stale heartbeat safe grounded cancellation and canonical ACK');
