const assert=require('node:assert/strict');
const path=process.argv[2],{Game}=require(path+'/play.js'),{height}=require(path+'/island.js'),{wallFaceZ,WALL_DROP,WALL_DRAIN}=require(path+'/wall-run.js');
const {DEFAULT_WALL_RUN_CONTROL,validateWallRunControl,nextWallRunControl,authoredOathShotActive}=require(path+'/wall-run-control.js');
const {restartWorld}=require(path+'/restart-world.js');
assert.equal(DEFAULT_WALL_RUN_CONTROL,'auto');
for(const raw of [undefined,null,'','Auto','Directional',{},1,true,'directional '])assert.equal(validateWallRunControl(raw),'auto');
assert.equal(validateWallRunControl('directional'),'directional');
assert.equal(nextWallRunControl('auto'),'directional');
assert.equal(nextWallRunControl('directional'),'auto');
let tested=0;
for(const dt of [.05,1/30,1/60,1/120])for(const hero of [0,1])for(const yaw of [0,.5,Math.PI/2,Math.PI,-Math.PI/2]){
 const fresh=(mode,x=17.8,z=37.05)=>{
  const g=new Game();g.enemies=[];g.hero=hero;g.x=x;g.z=z;g.y=height(g.x,g.z);g.yaw=yaw;
  const before=JSON.stringify([g.x,g.y,g.z,g.hp,g.stamina,g.currency,g.formationParty,g.collected,g.gliderControl]);
  g.setWallRunControl(mode);assert.equal(g.wallRunControl,mode);
  assert.equal(JSON.stringify([g.x,g.y,g.z,g.hp,g.stamina,g.currency,g.formationParty,g.collected,g.gliderControl]),before);
  const set=a=>{g.stickX=Math.sin(a+yaw);g.stickY=Math.cos(a+yaw)};
  const tick=n=>{for(let i=0;i<n;i++)g.update(dt)};
  return {g,set,tick};
 };
 for(const startZ of [wallFaceZ,37.05]){
  const a=fresh('auto',17.8,startZ);a.set(Math.PI);a.g.jump();
  for(let i=0;i<Math.ceil(.9/dt)&&!a.g.wallRunning;i++)a.tick(1);
  assert(a.g.wallRunning&&a.g.wallJumpReady&&a.g.stamina<100&&a.g.vy===-WALL_DROP);
  const d=fresh('directional',17.8,startZ);d.set(Math.PI);d.g.jump();
  for(let i=0;i<Math.ceil(.9/dt);i++){d.tick(1);assert(!d.g.wallRunning&&d.g.stamina===100);}
  assert(d.g.wallJumpAt<0&&!d.g.wallJumpUsed);
  // A normal jump toward the wall no longer auto-latches, including
  // near its apex. A deliberate tangent command at contact still does.
  for(const sign of [-1,1]){
   const {g,set,tick}=fresh('directional',17.8,startZ);
   set(Math.PI);g.jump();for(let i=0;i<Math.ceil(.55/dt)&&(!g.wallJumpReady||g.vy>1);i++)tick(1);
   assert(g.wallJumpReady&&!g.wallRunning&&g.stamina===100);
   const fromX=g.x;set(sign*Math.PI/2);tick(1);
   assert(g.wallRunning&&g.wallDirection===sign&&g.stamina<100&&g.vy===-WALL_DROP);
   const stamina=g.stamina;tick(1);
   assert(Math.sign(g.x-fromX)===sign&&Math.abs(stamina-g.stamina-WALL_DRAIN*dt)<1e-6);
   // Once running, either mode permits existing toward sustain, neutral
   // release and brief re-grip instead of requiring perfect steering.
   set(Math.PI);tick(1);assert(g.wallRunning);
   g.stickX=g.stickY=0;tick(1);assert(!g.wallRunning);
   set(-sign*Math.PI/2);tick(1);assert(g.wallRunning&&g.wallDirection===-sign);
   const t=g.time;g.jump();assert(g.wallJumpUsed&&g.wallJumpAt===t&&!g.wallRunning);
   g.jump();assert.equal(g.wallJumpAt,t);tick(1);assert(!g.wallRunning);
   tested++;
  }
 }
 const {g}=fresh('directional');g.paused=true;assert(restartWorld(g,true));assert.equal(g.wallRunControl,'directional');
 g.setWallRunControl('bad');assert.equal(g.wallRunControl,'auto');
}
console.log('PASS wall-run optional directional entry, default auto, 160 explicit/regrip/kick runs plus 80 ordinary approach jumps, both heroes/5 yaws/4 frame rates; reset retains control preference',tested);

// Bound the HUD exception exactly to the existing authored Oath cameras.
// It is a read-only predicate, and not a restriction on wall-run input.
const oath=(time,strength=3)=>({kind:'empyrea',time,rite:{type:'oath',strength}});
const view=(age,changes={})=>({riteActive:true,coopTraining:false,time:age,paused:false,air:false,dashLeft:0,ultimateLeft:0,fxEvents:[oath(0)],rite:{phase:'finish'},...changes});
for(const age of [0,.001,.12,.3999,.4,.59,1.58,2.1799])assert(authoredOathShotActive(view(age)));
for(const age of [-.01,2.18,2.19,2.29,2.3,3])assert(!authoredOathShotActive(view(age)));
assert(!authoredOathShotActive(view(.12,{rite:{phase:'idle'}})));
assert(authoredOathShotActive(view(.40,{rite:{phase:'idle'}})));
assert(authoredOathShotActive(view(2.17,{rite:{phase:'idle'}})));
for(const changes of [{riteActive:false},{coopTraining:true},{paused:true},{air:true},{dashLeft:.001},{ultimateLeft:1},{rite:{phase:'domain'}},{fxEvents:[]},{fxEvents:[oath(0,0)]},{fxEvents:[oath(0,3),oath(.2,0)]},{fxEvents:[{time:0,rite:{type:'chaos',strength:2}}]}])assert(!authoredOathShotActive(view(.6,changes)));
let shotSamples=0;
for(const fps of [20,30,60,120])for(const mode of ['auto','directional'])for(const n of [1,2,3]){
 const g=new Game();g.hero=1;g.riteEnabled=true;g.setWallRunControl(mode);g.x=18;g.z=33.65;g.y=g.supportY=height(g.x,g.z);g.air=false;g.face=-Math.PI/2;
 g.enemies=[{x:24,z:33.65,homeX:24,homeZ:33.65,hp:30,stun:30,windup:0,cooldown:10,flash:-5,face:0}];g.charge=3;
 assert(g.wallHint);assert(!authoredOathShotActive(g));
 const tick=s=>{for(let i=0;i<Math.ceil(s*fps);i++)g.update(1/fps);};
 g.ultimate();assert.equal(g.rite.phase,'domain');assert(!authoredOathShotActive(g));
 assert(g.riteSkill(0));tick(.21);assert(!authoredOathShotActive(g));
 for(let i=1;i<n;i++){tick(.31);assert(g.riteSkill(i));}
 if(n<3)g.ultimate();tick(.14);tick(.21);
 const first=g.fxEvents.find(e=>e.rite?.type==='oath');assert(first&&first.rite.strength===n);
 const hp=g.enemies[0].hp;assert.equal(hp,30-n-3-n);
 let sawActive=false,sawRecovery=false;
 while(g.time-first.time<2.40){
  const age=g.time-first.time,active=age<2.18&&(age>=.40||g.rite.phase==='finish');
  const before=JSON.stringify(g);assert.equal(authoredOathShotActive(g),active);
  assert.equal(JSON.stringify(g),before);assert(g.wallHint);assert.equal(g.enemies[0].hp,hp);
  sawActive||=active;sawRecovery||=!active;shotSamples++;g.update(1/fps);
 }
 assert(sawActive&&sawRecovery);assert(!authoredOathShotActive(g));assert(g.wallHint);assert.equal(g.wallRunControl,mode);
}
console.log('PASS contextual approach hint exception: exact Oath authored boundaries, non-Oath/0-strength/air/dash/co-op/paused/Lissa guards, '+shotSamples+' real stationary near-ruin samples, no wall state/input or damage mutation');
