const assert=require('node:assert/strict');
const {attackCue,attackDuration,CombatAnimator}=require(process.argv[2]+'/animation.js');
const channels=['lean','leftRoll','rightRoll','leftKnee','rightKnee','armX','armY','armZ','armElbow','freeX','freeY','freeZ','freeElbow'];
for(const combo of [1,2]){
  const d=attackDuration(combo),release=attackCue(combo,d*.55);
  assert(Math.abs(release.leftKnee-release.rightKnee)>.45);
  const follow=attackCue(combo,d*.77);
  assert(Math.abs(follow.lean)<.09&&Math.abs(follow.leftRoll)<.08&&Math.abs(follow.rightRoll)<.08);
  const collect=attackCue(combo,d*.9);
  assert(Math.abs(collect.leftKnee-collect.rightKnee)<.07);
  let prev=attackCue(combo,0);
  for(let i=1;i<=240;i++){
    const pose=attackCue(combo,d*i/240);
    for(const k of channels)assert(Number.isFinite(pose[k])&&Math.abs(pose[k]-prev[k])<.15,k);
    prev=pose;
  }
  assert.equal(attackCue(combo,d+.6).weight,0);
}
const secondAt=u=>attackCue(2,attackDuration(2)*u);
assert(secondAt(.73).armX<-1.95&&secondAt(.73).armElbow>-.4);
assert(secondAt(.9).armX>-.85);
const animator=new CombatAnimator();let prev=animator.sample(0,0,1,false);
for(let i=1;i<=190;i++){
  const t=i/120,second=t>=.55;
  const pose=animator.sample(t,second?.55:0,second?2:1,t>1.3);
  for(const k of channels)assert(Number.isFinite(pose[k])&&Math.abs(pose[k]-prev[k])<.26,k);
  prev=pose;
}
console.log('PASS: light pair retains asymmetric release, collects feet into upright follow-through; second raised arm releases smoothly through chain and cancellation');
