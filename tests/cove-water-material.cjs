const assert=require('node:assert/strict');
const {height,radius}=require(process.argv[2]+'/island.js');
const {coveShoreProfile:p,correctedCoveDistance,coveShoreShader}=require(process.argv[2]+'/coast-water.js');
const actual=(x,z)=>{
  const a=(x+55)/.625,b=(z+55)/.625,i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j;
  const X=i*.625-55,Z=j*.625-55,A=height(X,Z),D=height(X+.625,Z+.625);
  return u>=v?A*(1-u)+height(X+.625,Z)*(u-v)+D*v:A*(1-v)+height(X,Z+.625)*(v-u)+D*u;
};
const radial=(x,z)=>Math.max(0,radius(x,z)-50.5);
const corrected=(x,z)=>correctedCoveDistance(x,z,radial(x,z));
assert.equal(p.length,13);
for(const v of p){assert(Math.abs(actual(v.x,v.z))<1e-4,'contour not seated on true terrain triangle');assert(v.normal>0&&v.normal<=1);}
// All profile joins maintain continuous color/foam distance as the
// player crosses the cove; no hard seam at the local branch bounds.
for(const z of p.map(q=>q.z))for(let x=42;x<=55;x+=.5)assert(Math.abs(corrected(x,z-.00001)-corrected(x,z+.00001))<.001);
for(const x of [41.8,43,52.5,55.5])for(let z=-17;z<-7.5;z+=.25)assert(Math.abs(corrected(x-.00001,z)-corrected(x+.00001,z))<.001);
// This deeply submerged old cove interior was painted as the shoreline
// everywhere (distance 0); now the wet sand/foam follows the actual cut.
for(const [x,z] of [[45,-14],[46,-14],[47,-14],[46,-12],[47,-12],[48,-11],[49,-10]]){
  assert(actual(x,z)<-.6);assert.equal(radial(x,z),0);assert(corrected(x,z)>1.0);
}
for(const [x,z] of [[61,5],[0,61],[42,-20],[60,-12],[-45,11],[100,100]])assert.equal(corrected(x,z),radial(x,z));
// Interpolated shoreline error stays much smaller than the old cove
// radius error; measure independently against actual triangle crossings.
let max=0;
for(let z=-16;z<=-8.5;z+=.05){
  let a=40,b=55;for(let i=0;i<20;i++){const m=(a+b)*.5;if(actual(m,z)>0)a=m;else b=m;}
  const x=(a+b)*.5;max=Math.max(max,corrected(x,z));
}
assert(max<.42,'profile misses true shore by too much');
assert(coveShoreShader.includes('correctedCoveShore')&&!coveShoreShader.includes('p.y--'));
console.log(`PASS: 13 true shoreline knots; <${max.toFixed(3)}m positive distance at the interpolated shore, continuous joins, far ocean/islets unchanged`);
