'use strict';
const assert=require('node:assert/strict');
const {coopYukiPose,coopYukiWisps}=require('../src/game/coop-yuki-visual.ts');
const idle=coopYukiPose(0);assert.equal(idle.kind,'idle');assert.equal(idle.weight,0);
const b={actor:1,hero:1,step:1,phase:'charge',progress:.65,angle:.5,serial:3,origin:{x:1,y:3,z:20},center:{x:0,y:4,z:17}};
assert.deepEqual(coopYukiPose(0,[b]),idle);assert.deepEqual(coopYukiPose(1,[{...b,hero:0}]),idle);
const a=coopYukiPose(1,[b]);assert.equal(a.kind,'basic1');assert(a.weight>.6&&a.weight<1);assert.equal(a.angle,.5);assert.equal(a.lead,1);
const alt=coopYukiPose(1,[{...b,step:2}]);assert.equal(alt.lead,-1);assert.notDeepEqual(alt.right,a.right);
const charge=coopYukiPose(1,[{...b,progress:0}]);assert.equal(charge.weight,0);
const impact=coopYukiPose(1,[{...b,phase:'impact',progress:0}]);assert.equal(impact.weight,1);
assert.equal(coopYukiPose(1,[{...b,phase:'impact',progress:1}]).weight,0);
const c={hero:1,actor:1,serial:1,kind:'ray',phase:'charge',progress:.8,angle:1.4,origin:b.origin,center:b.center};
assert.deepEqual(coopYukiPose(0,[],[c]),idle);
assert.deepEqual(coopYukiPose(1,[],[{...c,actor:undefined}]),idle);
const poses=['ray','feather','field','prayer','domain','ripple','purity','chaos','oath'].map(kind=>coopYukiPose(1,[],[{...c,kind,phase:kind==='ripple'||kind==='purity'||kind==='chaos'||kind==='oath'?'impact':'charge'}]));
for(const p of poses){
 assert(p.weight>=0&&p.weight<=1);assert(p.staffElevation>.5&&p.staffElevation<=Math.PI*.5);assert(p.angle===1.4);
 const wisps=coopYukiWisps(1.2,p);assert.equal(wisps.length,2);
 assert(wisps[0].x<-.60&&wisps[1].x>.60&&wisps.every(v=>Object.values(v).every(Number.isFinite)));
}
assert(poses[2].left.z<poses[0].left.z);assert(poses[2].staffElevation>poses[0].staffElevation);
assert.equal(coopYukiPose(1,[],[{...c,kind:'domain'},{...c,kind:'ripple',phase:'impact',progress:.6},{...c,kind:'oath',phase:'impact',progress:.1}]).kind,'oath');
assert.equal(coopYukiPose(1,[],[{...c,kind:'domain'}]).kind,'domain');
assert.equal(coopYukiPose(1,[b],[{...c,kind:'ray',phase:'impact'}]).kind,'basic1');
assert.deepEqual(coopYukiWisps(0,idle),coopYukiWisps(0,idle));
assert.notDeepEqual(coopYukiWisps(0,idle),coopYukiWisps(1,idle));
assert(coopYukiWisps(NaN,idle).every(v=>Object.values(v).every(Number.isFinite)));
console.log('PASS co-op actor-isolated presentation cues, current windups/newest domain ripple, distinct arm/staff gestures, finite symmetric hovering wisps and bounded fades; no Game/Rite logic');
