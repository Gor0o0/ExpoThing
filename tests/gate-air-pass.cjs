const assert=require('node:assert/strict');
const path=process.argv[2];
const {gateLegPose,attackCue,attackDuration,CombatAnimator}=require(path+'/animation.js');
const {gateCorridor,gateLinkBeat,gateBeat}=require(path+'/duel.js');
const {Mesh}=require(path+'/mesh.js');
const {height}=require(path+'/island.js');
const l=gateLegPose(.20),r=gateLegPose(.48),fold=gateLegPose(.325);
assert(l.leftKnee<.12&&l.rightKnee>.9&&l.leftAnkle>.15);
assert(r.rightKnee<.12&&r.leftKnee>.9&&r.rightAnkle>.15);
assert(fold.leftKnee>.9&&fold.rightKnee>.6);
assert.deepEqual(gateLegPose(1),gateLegPose(0));
let prior=gateLegPose(0);
for(let i=1;i<=240;i++){
 const v=gateLegPose(i/240);
 for(const k of Object.keys(v))assert(Number.isFinite(v[k])&&Math.abs(v[k]-prior[k])<.17,[i,k,v[k],prior[k]]);
 prior=v;
}
const a=new CombatAnimator();let prev=a.sample(0,0,2,false);
for(let i=1;i<200;i++){
 const t=i/120,combo=i<78?2:i<179?3:4,start=i<78?0:i<179?78/120:179/120;
 const v=a.sample(t,start,combo,i>192);
 for(const k of ['leftThigh','rightThigh','leftKnee','rightKnee','leftRoll','rightRoll'])assert(Math.abs(v[k]-prev[k])<.32,[i,k,v[k],prev[k]]);
 prev=v;
}
assert.equal(attackCue(3,attackDuration(3)+.55).legBlend,0);
for(const angle of [0,.9,2,Math.PI])for(const offset of [0,6]){
 const e={id:9,kind:'slash',combo:3,time:0,x:3,y:height(3,-13)+offset,z:-13,angle};
 for(const age of [.14,.235,.504,.67,.91]){
  const m=new Mesh();gateCorridor(m,e,age);const g=m.finish();
  assert(g.every(Number.isFinite));
  if(gateLinkBeat(age).power<.009)continue;
  const b=gateBeat(age),h=e.y+1.95+.19*b.open+.27*Math.sin(age*5.7),ry=1.93+.24*b.pulse;
  // Rims no longer span flat at constant apex height. Their midpoint is
  // recessed, with soft luminosity. Endpoints remain untouched by the bend.
  let center=false;for(let i=0;i<g.length;i+=7){
   const lateral=-(g[i]-e.x)*Math.cos(angle)+(g[i+2]-e.z)*Math.sin(angle);
   if(Math.abs(lateral)<1e-4&&Math.abs(g[i+1]-h)>ry*.55&&Math.abs(g[i+1]-h)<ry*.80)center=true;
  }
  assert(center,age);
  assert(g.length<=4200);
 }
}
console.log('PASS: authored alternating gate-cross leg extension, folded reversal and chained recovery; curved outer pressure rim stays joined at both heights and four angles');
