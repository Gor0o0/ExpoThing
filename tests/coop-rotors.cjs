'use strict';
const assert=require('node:assert/strict');
const dir=process.argv[2];
const {Game}=require(dir+'/play.js');
const {height,obstacles,puzzleMechanisms}=require(dir+'/island.js');
const {parseCoopMessage}=require(dir+'/coop.js');
const {createCoopRoom,WIND_PADS,ROOM_ROTORS,rotorGround,roomRotorAt}=require('../src/game/coopRoom.ts');
let samples=0,maxError=0,margin=Infinity;
for(const i of [0,1]){
  const mech=puzzleMechanisms[i];
  assert.equal(ROOM_ROTORS[i].x,mech.x);assert.equal(ROOM_ROTORS[i].z,mech.z);
  for(let a=-115;a<=115;a++)for(let b=-10;b<=120;b++){
    const x=mech.x+a/50,z=mech.z+b/50,y=height(x,z);
    const expected=Math.abs(x-mech.x)<=2&&z-mech.z>=.65&&Math.hypot(x-mech.x,z-mech.z)>=.9&&Math.hypot(x-mech.x,z-mech.z)<=mech.r;
    assert.equal(roomRotorAt({x,y,z}),expected?i:-1);
    if(!expected)continue;
    samples++;maxError=Math.max(maxError,Math.abs(y-rotorGround(i,x,z)));
    for(const [ox,oz,r] of obstacles)margin=Math.min(margin,Math.hypot(x-ox,z-oz)-r-.32);
    assert.equal(roomRotorAt({x,y:y+.2,z}),-1);
    assert.equal(roomRotorAt({x,y:y-.2,z}),-1);
  }
}
assert(samples>20000&&maxError<.022&&margin>.07,JSON.stringify({samples,maxError,margin}));
assert.equal(roomRotorAt({x:NaN,y:5,z:-3}),-1);
for(const hero of [0,1])for(const fps of [20,30,60,120]){
  const g=new Game(true);g.hero=hero;g.x=hero?1.7:-1.7;g.z=20;g.y=g.supportY=height(g.x,g.z);g.yaw=0;
  const original=JSON.stringify([g.collected,g.currency,g.puzzleMask,g.puzzleStarted]);
  for(const [x,z,rotor] of [[5,18],[13,17],[18.5,14],[18.5,-3.35,0],[23.5,-3.35,1]]){
    let n=0;
    for(;n<fps*12;n++){
      const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.24)break;
      g.stickX=dx/d;g.stickY=dz/d;g.update(1/fps);
    }
    assert(n<fps*12);
    if(rotor!==undefined){
      g.stickX=g.stickY=0;for(let k=0;k<fps;k++)g.update(1/fps);
      assert.equal(roomRotorAt(g),rotor);assert(!g.air&&g.pace<.8);
    }
  }
  assert.equal(JSON.stringify([g.collected,g.currency,g.puzzleMask,g.puzzleStarted]),original);
}
console.log('PASS',samples,'front-side terrain samples, maximum error',maxError,'minimum clearance',margin,'eight walking routes without solo progress');
function setup(foeHp=0){
  let time=2000,key=0;
  const logs=[[],[]],writes=[],seq=[0,0],actions=[0,0];
  const room=createCoopRoom({code:'724851',trainingAi:false,token:()=>String(++key).repeat(48),now:()=>time,
    progress:{foeHp,relayCompleted:!foeHp},onProgress:p=>writes.push(p)});
  const clients=logs.map(l=>({send:m=>l.push(JSON.parse(m)),close(){}}));
  const send=(i,m)=>room.receive(clients[i],JSON.stringify(m));
  const join=(i,token)=>{room.open(clients[i]);send(i,{type:'join',version:12,code:'724851',...(token?{token}:{})});seq[i]=actions[i]=0;};
  const pose=(i,extra={})=>{
    time+=45;const {x}=ROOM_ROTORS[i],z=-3.35;
    send(i,{type:'pose',seq:++seq[i],x,z,y:height(x,z),face:0,pace:0,menu:false,blocked:false,...extra});
  };
  const action=(i,patch={})=>send(i,{type:'rotor',seq:++actions[i],index:i,...patch});
  const state=(i=0)=>logs[i].filter(m=>m.type==='state').at(-1);
  for(const i of [0,1]){join(i);pose(i);}
  return {logs,room,writes,clients,join,pose,action,send,state,actions,advance:dt=>{time+=dt;room.tick();}};
}
const parse=m=>parseCoopMessage(JSON.stringify(m));
{
  const {state,action,room,logs}=setup(6);assert.equal(state().rotors,undefined);
  action(0);assert.equal(logs[0].at(-1).reason,'rotor unavailable');room.stop();
}
{
  const {logs,room,writes,clients,join,pose,action,send,state,actions,advance}=setup();
  const old={...state()};delete old.rotors;assert(parse(old));assert(parse(state()));
  for(const value of [null,[],[null],[null,null,null],{},[0,null],[{actor:2,ageMs:0},null],
    [{actor:1,ageMs:-1},null],[{actor:1,ageMs:1.2},null],[{actor:1,ageMs:0,extra:1},null]])
    assert.equal(parse({...old,rotors:value}),null);
  for(const patch of [{index:1},{index:2},{index:'0'},{actor:1},{ageMs:0},{x:18.5},{puzzleMask:3},{reward:true}]){
    action(0,patch);assert.equal(logs[0].at(-1).type,'error');assert.deepEqual(state().rotors,[null,null]);
  }
  for(const patch of [{z:-4.8},{y:30},{blocked:true},{pace:.8},{menu:true}]){
    pose(0,patch);action(0);assert.equal(logs[0].at(-1).reason,'rotor unavailable');
  }
  pose(0);advance(701);action(0);assert.equal(logs[0].at(-1).reason,'rotor unavailable');
  pose(0);pose(1);action(0);const first=state();
  assert.deepEqual(first.rotors,[{actor:0,ageMs:0},null]);assert(parse(first));assert.deepEqual(first,state(1));
  send(0,{type:'rotor',index:0,seq:actions[0]});assert.equal(logs[0].at(-1).reason,'invalid rotor intent');
  advance(108);action(0);assert.equal(logs[0].at(-1).reason,'rotor unavailable');
  action(1);assert.deepEqual(state().rotors,[{actor:0,ageMs:108},{actor:1,ageMs:0}]);
  const token=logs[1].find(m=>m.type==='welcome').token;room.closed(clients[1]);
  advance(361);join(1,token);pose(1);assert.equal(state().rotors[1].ageMs,406);
  for(const i of [0,1])pose(i,WIND_PADS[i]);
  for(const i of [0,1])send(i,{type:'practice',seq:++actions[i]});
  assert(state().practice.active);assert.equal(state().rotors,undefined);assert(parse(state()));
  assert.equal(parse({...state(),rotors:first.rotors}),null);
  advance(100);room.closed(clients[1]);assert(!state().practice.active);assert(state().rotors[0].ageMs>590);
  assert.deepEqual(writes,[]);room.stop();
}
const fresh=setup();assert.deepEqual(fresh.state().rotors,[null,null]);fresh.room.stop();
console.log('PASS server-only rotor state, independent owners, legacy/strict parsing, replay and practice isolation, reconnect, reset and zero save writes');
