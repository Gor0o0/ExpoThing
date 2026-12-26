const assert=require('node:assert/strict');
const {prismHoverPose,attackCue,attackDuration,CombatAnimator}=require(process.argv[2]+'/animation.js');
const start=prismHoverPose(0),prep=prismHoverPose(.34),hit=prismHoverPose(.59),hold=prismHoverPose(.75),end=prismHoverPose(1);
assert.equal(start.gather,0);assert.equal(start.open,0);assert.equal(hit.open,0);assert.equal(end.open,.60);
assert(prep.gather>.98&&prep.leftKnee>.7&&prep.rightKnee<.24&&prep.leftRoll>0&&prep.rightRoll<0);
assert(hold.release>.95&&hold.open>.98&&hold.leftKnee<.26&&hold.rightKnee<.2);
assert(hold.leftAnkle>0&&hold.rightAnkle>0);
let last=start;
for(let i=1;i<=480;i++){
 const p=prismHoverPose(i/480);
 for(const k of Object.keys(p))assert(Number.isFinite(p[k])&&Math.abs(p[k]-last[k])<.055,k);
 last=p;
}
const d=attackDuration(4),a=new CombatAnimator();let prev=a.sample(0,0,4,false);
for(let i=1;i<=200;i++){
 const t=i/120,v=a.sample(t,0,4,i>135),h=prismHoverPose(v.phase);
 assert(Object.values(h).every(Number.isFinite));
 assert(Math.abs(v.lift-prev.lift)<.18);prev=v;
}
assert.equal(attackCue(4,d+.6).weight,0);
console.log('PASS fourth strike hover: asymmetrical gathered knee, pointed feet, post-contact arm opening and bounded follow-through');
