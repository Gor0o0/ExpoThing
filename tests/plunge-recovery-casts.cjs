const assert=require('node:assert/strict');
const {Game}=require(process.argv[2]+'/play.js');
const {height}=require(process.argv[2]+'/island.js');
const count=(g,k)=>g.fxEvents.filter(e=>e.kind===k).length;
const cases=[['jump','jump'],['heavyAttack','heavy'],['skill','skill'],['ultimate','ultimate']];
for(const dt of [1/120,1/60,1/30,.05]){
 const update=(g,n)=>{for(let i=0;i<Math.ceil(n/dt);i++)g.update(dt);};
 const land=()=>{const g=new Game();g.enemies=[];g.x=-2;g.z=-30;g.y=height(g.x,g.z);g.supportY=g.y;g.charge=3;g.jump();update(g,.27);g.attack();assert(g.plungeActive);for(let n=0;n<200&&g.plungeActive;n++)g.update(dt);assert(!g.plungeActive&&!g.air&&count(g,'plunge')===1);return g;};
 const ready=(g,a)=>a==='jump'?g.air:g[a+'Left']>0;
 for(const [cmd,a] of cases){
  for(const time of [0,.10,.19]){
   const g=land(),base=g.plungeLandAt,x=g.x,z=g.z,y=g.y;
   update(g,time);assert(g.time-base<.25);
   g[cmd]();g[cmd]();assert.equal(g.queuedAction,a);assert(!ready(g,a));assert.equal(g.charge,3);assert.equal(count(g,a),0);
   while(g.time-base<.25){g.update(dt);if(g.time-base<.25){assert(!ready(g,a));assert.equal(g.x,x);assert.equal(g.z,z);assert.equal(g.y,y);}}
   assert(ready(g,a));assert.equal(g.queuedAction,null);assert(g.time-base<=.25+dt+1e-8);
   assert.equal(g.charge,a==='ultimate'?0:3);
   if(a!=='jump'){assert.equal(count(g,a),1);update(g,.8);assert.equal(count(g,a),1);}
   else {assert.equal(g.jumpAt,g.time);g.stickY=-1;update(g,.15);assert(g.y>y+.5&&Math.hypot(g.x-x,g.z-z)>.3);}
   assert.equal(count(g,'plunge'),1);
  }
  for(const cancel of ['clear','respawn']){
   const g=land();g[cmd]();assert.equal(g.queuedAction,a);g[cancel]();update(g,.7);assert(!ready(g,a));assert.equal(g.queuedAction,null);assert.equal(count(g,a),0);
  }
  const g=land();g[cmd]();g.attack();assert.equal(g.queuedAction,'normal');update(g,.9);assert.equal(count(g,a),0);assert.equal(count(g,'slash'),1);
 }
 for(const [cmd,a] of cases.slice(1)){
  const g=land();g.attack();
  if(a==='ultimate')g.charge=2;else g[a+'Cooldown']=.3;
  g[cmd]();assert.equal(g.queuedAction,'normal');update(g,.9);assert.equal(count(g,a),0);
 }
 // The most recent valid press replaces an earlier landing intent.
 const g=land();g.skill();g.jump();g.dash();g.ultimate();assert.equal(g.queuedAction,'ultimate');update(g,.32);
 assert.equal(count(g,'ultimate'),1);assert.equal(count(g,'dash'),0);assert.equal(count(g,'skill'),0);assert.equal(g.charge,0);
}
console.log('PASS: real plunge landing preserves pose and buffers jump, charged, Seal, ultimate once at the original 250ms boundary; cooldown, last valid input, clear/reset and 20/30/60/120Hz');
