const assert=require('node:assert/strict');
const {diveAirLegCue,diveAirAccent,diveLandingLegCue,divePose}=require(process.argv[2]+'/animation.js');
const a=diveAirLegCue(.115,1),b=diveAirLegCue(.115,-1);
assert(a.knee<.34&&b.knee>1.3&&a.ankle>0&&a.roll<b.roll);
assert.equal(diveAirAccent(0),0);assert.equal(diveAirAccent(.24),0);
for(const side of [-1,1]){
 let last=diveAirLegCue(0,side);
 for(let i=1;i<=360;i++){
  const t=i/1000,p=diveAirLegCue(t,side);assert(Object.values(p).every(Number.isFinite));
  for(const k of Object.keys(p))assert(Math.abs(p[k]-last[k])<.08,k);last=p;
 }
 for(const t of [.09,.14,.24,.28,.32,.50]){
  const p=diveAirLegCue(t,side),land=diveLandingLegCue(t,0,side);
  for(const k of Object.keys(p))assert.equal(p[k],land[k],k);
  if(t>=.24){const d=divePose(true,t,0);assert.equal(p.thigh,-.55+side*.34+.47*d.down-1.10*d.tuck);assert.equal(p.knee,1.06-.77*d.down+.79*d.tuck);}
 }
}
console.log('PASS plunge asymmetrical pointed front foot, tucked rear knee, continuous pose and landing contact at early/normal times');
