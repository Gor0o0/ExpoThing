const assert=require('node:assert/strict');
const {WindGeometry,counterWaveBeat,counterRimBeat}=require(process.argv[2]+'/effects.js');
const {height}=require(process.argv[2]+'/island.js');
for(let i=-1;i<=1130;i++){
 const t=i/1000,b=counterWaveBeat(t),r=counterRimBeat(t);
 assert(Object.values(r).every(Number.isFinite));
 assert(r.start>=b.tail-1e-8&&r.end===b.head&&r.start<=r.end+1e-8&&r.end-r.start<=.231);
 assert(r.power>=0&&r.power<=1);
 if(t<=0||b.head>=1||t>=1.12)assert(r.power<1e-8);
}
assert(counterRimBeat(.11).power>.1);
for(const angle of [0,.83,Math.PI,-1.62])for(const elevation of [0,6]){
 const e={id:183,kind:'counterstrike',time:0,x:0,y:height(0,0)+elevation,z:0,angle,combo:0};
 let peak=0,sum=0;
 for(let i=0;i<=68;i++){
  const t=i/60,d=new WindGeometry().build(t,[e]);assert(d.every(Number.isFinite));
  peak=Math.max(peak,d.length/7);sum+=d.length/7;
  if(t>=1.12)assert.equal(d.length,0);
 }
 assert(peak<=8304&&peak>1000&&sum<=231696);
}
console.log('PASS: counter tip follows the curved wave, fades at arc end; four angles and elevations, reduced mesh budget, unchanged lifetime');
