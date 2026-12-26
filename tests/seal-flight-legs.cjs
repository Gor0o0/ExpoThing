const assert=require('node:assert/strict');
const {sealFlightLegCue,sealCastCue}=require(process.argv[2]+'/animation.js');
for(const side of [-1,1]){
 const old=(t)=>{const s=sealCastCue(t),trail=side===1;const knee=.37+.72*s.tuck+(trail?-.72:.28)*s.sweep;
 return {thigh:-.22+side*.24-.32*s.tuck+side*.14*s.release+(trail?.62:-.24)*s.sweep,knee,ankle:-knee*.34+(trail?.01:.12)*s.sweep,roll:side*(.06+(trail?.22:.12)*s.sweep),weight:s.weight,rollWeight:s.sweep*s.weight};};
 for(const t of [0,.12,.17,.87,1.02,1.28]){const n=sealFlightLegCue(t,side);assert.equal(n.flight,0);assert.equal(n.vertical,0);for(const [k,v] of Object.entries(old(t)))assert.equal(n[k],v,k);}
 let prev=sealFlightLegCue(0,side);
 for(let i=1;i<=1280;i++){const t=i/1000,n=sealFlightLegCue(t,side);assert(Object.values(n).every(Number.isFinite));assert(n.knee>=0&&n.knee<1.6&&Math.abs(n.thigh)<1.6&&Math.abs(n.ankle)<.6);assert(n.weight===sealCastCue(t).weight);for(const k of ['thigh','knee','ankle','roll','rollWeight'])assert(Math.abs(n[k]-prev[k])<.025,k);prev=n;}
}
const a=sealFlightLegCue(.38,-1),b=sealFlightLegCue(.38,1),c=sealFlightLegCue(.63,-1),d=sealFlightLegCue(.63,1);
assert(a.flight>.98&&b.flight>.98&&a.knee>.5&&b.knee<.12&&b.ankle>0);
assert(c.vertical>.98&&d.vertical>.98&&c.knee<.25&&d.knee<.14&&c.ankle>0&&d.ankle>0);
console.log('PASS Seal sideways asymmetric flight and narrow pointed release, continuous angles, exact original preparation/recovery endpoints and cast weight');
