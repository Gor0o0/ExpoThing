'use strict';
const assert=require('node:assert/strict');
const root=process.argv[2],old=process.argv[3],{domainEntryFrame,domainEntryGesture,authoredDomainEntryActive,DOMAIN_ENTRY_CUT,DOMAIN_ENTRY_END}=require(root+'/domain-entry.js'),{oathSteadyView}=require(root+'/oath-camera.js'),{cameraClearance,cameraSolids}=require(root+'/camera-clearance.js'),{height}=require(root+'/island.js'),{Game}=require(root+'/play.js');
const wrap=t=>Math.atan2(Math.sin(t),Math.cos(t));
const point=(x,y,z)=>[x,y,z];
const normal={eye:[10,4,-26],look:[10,3,-32],lens:1,roll:0};
const actor=[10,height(10,-32),-32],target=[18,height(18,-32),-32];
const shot=domainEntryFrame(0,actor,target,Math.PI/2,normal,844/390);
assert(shot.portrait&&shot.eye[0]>actor[0]+1.6&&shot.lens<.8);
const reveal=domainEntryFrame(DOMAIN_ENTRY_CUT,actor,target,Math.PI/2,normal,844/390);
assert(!reveal.portrait&&reveal.eye[0]<actor[0]&&reveal.look[0]>actor[0]+3&&reveal.lens>1);
assert.deepEqual(domainEntryFrame(DOMAIN_ENTRY_END,actor,target,Math.PI/2,normal,844/390),{...normal,portrait:false,returnWeight:0});
assert.deepEqual(domainEntryFrame(-.1,actor,target,Math.PI/2,normal,844/390),{...normal,portrait:false,returnWeight:0});
for(let i=-20;i<100;i++){const a=i/100,g=domainEntryGesture(a);assert(g.weight>=0&&g.weight<=1&&Math.abs(g.headX)<=.2&&Math.abs(g.headYaw)<=.23&&Math.abs(g.lean)<=.11);if(a<0||a>=.66)assert.equal(g.weight,0);}
let checked=0;
for(const [x,z,ex,ez] of [[18,33.65,24,33.65],[18,33.65,12,33.65],[16.56,33.8,16.56,27.8],[18,35.9,24,35.9],[13.2,34.8,8,34.8],[10,-32,10,-39],[10,-32,18,-32]])for(const aspect of [844/390,640/320,.72])for(const fps of [20,30,60,120]){
 const y=height(x,z),ey=height(ex,ez),a=point(x,y,z),e=point(ex,ey,ez),bearing=Math.atan2(ex-x,ez-z);
 const norm={eye:[x,y+3,z+6],look:[x+(ex-x)*.3,y+1.66,z+(ez-z)*.3],lens:1.04,roll:0};
 let prev=null,prevPortrait=true;
 for(let i=0;i<Math.ceil(.76*fps);i++){
  const age=i/fps,f=domainEntryFrame(age,a,e,bearing,norm,aspect);
  if(prevPortrait!==f.portrait){prev=null;prevPortrait=f.portrait;}
  const s=oathSteadyView(f.look,f.eye,[x,y+1.5,z],f.portrait?null:[ex,ey+1.4,ez],prev,1/fps,f.returnWeight);
  assert(s,[x,z,ex,ez,aspect,fps,age]);
  assert.equal(cameraClearance([x,y+1.5,z],s.eye,1,0,cameraSolids),1);
  if(!f.portrait)assert.equal(cameraClearance([ex,ey+1.4,ez],s.eye,1,0,cameraSolids),1);
  if(prev)assert(Math.abs(wrap(prev.heading-s.heading))<=5.2/fps+1e-7,[x,z,aspect,fps,age]);
  prev=s;checked++;
 }
}
for(const rate of [20,30,60,120])for(const n of [1,2,3]){
 const make=C=>{const g=new C();g.riteEnabled=true;g.hero=1;g.x=10;g.z=-32;g.y=g.supportY=height(10,-32);g.enemies=[{x:18,z:-32,homeX:18,homeZ:-32,hp:20,stun:20,windup:0,cooldown:10,flash:-5,face:0}];g.rite.gauge=4;g.charge=3;return g;};
 const g=make(Game),b=old?make(require(old+'/play.js').Game):null,all=b?[g,b]:[g];
 for(const a of all)a.ultimate();
 assert(authoredDomainEntryActive(g));assert.equal(g.rite.phase,'domain');
 for(const a of all)assert(a.riteSkill(0)); // buffered before .18; same gate
 const tick=(until)=>{while(g.time<until-1e-8){const dt=Math.min(1/rate,until-g.time);for(const a of all)a.update(dt);if(b)assert.equal(JSON.stringify(g),JSON.stringify(b));}};
 tick(g.rite.next+.01);assert.equal(g.rite.picks.length,1);
 for(let i=1;i<n;i++){tick(g.rite.next+.01);for(const a of all)assert(a.riteSkill(i));}
 if(n<3)for(const a of all)a.ultimate();
 tick(g.rite.next+.02);assert.equal(g.rite.phase,'finish');assert(!authoredDomainEntryActive(g));assert.equal(g.fxEvents.filter(e=>e.rite?.type==='oath').length,1);
 const final=g.fxEvents.find(e=>e.rite?.type==='oath');assert.equal(final.rite.strength,n);assert.equal(final.x,18);assert.equal(final.z,-32);assert.equal(g.enemies[0].hp,20-3-2*n);
 tick(g.time+2.4);assert(!authoredDomainEntryActive(g));assert.equal(g.rite.phase,'idle');
}
const g=new Game();g.riteEnabled=true;g.hero=1;g.charge=3;g.ultimate();assert(authoredDomainEntryActive(g));
for(const [key,value] of [['paused',true],['air',true],['dashLeft',.1],['ultimateLeft',.2],['hero',0]]){const oldValue=g[key];g[key]=value;assert(!authoredDomainEntryActive(g));g[key]=oldValue;}
g.time=DOMAIN_ENTRY_END;assert(!authoredDomainEntryActive(g));
console.log('PASS authored Domain portrait/reveal gates, camera ray & continuity',checked,'actual fixture samples; 1/2/3 choice buffered early/automatic resolution, exact damage and target');
