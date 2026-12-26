const assert=require('node:assert/strict');
const path=process.argv[2];
const {Mesh}=require(path+'/mesh.js');
const {sealFragments,sealFragmentPose}=require(path+'/effects.js');
const {height}=require(path+'/island.js');
let active=0,solidRefs=0,glowRefs=0;
for(const [x,z] of [[3,8],[12,-28],[-12.15,-30.3],[64.4,-29.3],[-26,-58.8],[4,-6]])
for(let index=0;index<4;index++)for(let frame=0;frame<130;frame++){
 const age=frame/100,e={id:882+index,kind:'skill',time:0,x,z,y:height(x,z),angle:.5,combo:0};
 const solid=new Mesh(),glow=new Mesh();sealFragments(solid,glow,e,age);
 const s=solid.finish(),g=glow.finish();
 let expected=0,lightExpected=0;
 if(age<1.25)for(let i=0;i<10;i++){
  const p=sealFragmentPose(e,age,i);
  if(p.r>=.008&&p.length>=.012){expected+=30;if(p.light>.07)lightExpected++;}
 }
 assert.equal(s.length/7,expected);
 assert.equal(g.length===0,lightExpected===0);
 assert(s.every(Number.isFinite)&&g.every(Number.isFinite));
 if(expected)active++;solidRefs+=s.length/7;glowRefs+=g.length/7;
}
assert(active>0);
console.log('PASS Seal rubble preserves fragment count and luminous vein emission gate', {active,solidRefs,glowRefs});
