const assert=require('node:assert/strict');
const {WindGeometry}=require(process.argv[2]+'/effects.js');
const {height}=require(process.argv[2]+'/island.js');
let trig=0,refs=0;
const sin=Math.sin,cos=Math.cos;
Math.sin=x=>{trig++;return sin(x)};Math.cos=x=>{trig++;return cos(x)};
try{
 for(const [x,z,up] of [[12,-28,0],[64.4,-29.3,0],[-26,-58.8,0],[4,-6,6]])for(const angle of [0,.83,Math.PI,-1.62]){
  const e={id:183,kind:'counterstrike',time:5,x,y:height(x,z)+up,z,angle,combo:0};
  for(let i=0;i<70;i++){
   const d=new WindGeometry().build(5+i/60,[e]);assert(d.every(Number.isFinite));refs+=d.length/7;
  }
 }
}finally{Math.sin=sin;Math.cos=cos}
assert.equal(refs,3707136);
assert(trig<1200000,'counter must reuse its active cross-section knots');
console.log('PASS: 1120 counterstrike meshes preserve reference counts; trigonometry stays below the optimized budget');
