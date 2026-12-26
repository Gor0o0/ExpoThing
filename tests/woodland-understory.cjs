const assert=require('node:assert/strict');
const path=process.argv[2],{forestParts,woodlandPlant}=require(path+'/scenery.js'),{Mesh}=require(path+'/mesh.js'),{height}=require(path+'/island.js');
const surface=(x,z)=>{
  const ix=Math.floor((x+55)/.625),iz=Math.floor((z+55)/.625);
  const a=ix*.625-55,b=iz*.625-55,u=(x-a)/.625,v=(z-b)/.625;
  const h00=height(a,b),h10=height(a+.625,b),h01=height(a,b+.625),h11=height(a+.625,b+.625);
  return u>=v?h00*(1-u)+h10*(u-v)+h11*v:h00*(1-v)+h01*(v-u)+h11*u;
};
for(const [x,z] of [[-15,-24.4],[-14,-32],[-7,-28]])for(const scale of [.85,1.25])for(const fern of [false,true])for(const phase of [0,.83,2.4]){
  const m=new Mesh();woodlandPlant(m,x,z,scale,phase,fern);
  const d=m.finish();assert.equal(d.length/7,fern?120:60);
  assert(d.every(Number.isFinite));
  let roots=0;
  for(let i=0;i<d.length;i+=7){
    const X=d[i],Y=d[i+1],Z=d[i+2];
    assert(Math.hypot(X-x,Z-z)<.88*scale);
    assert(Y>surface(X,Z)-.0251&&Y<surface(X,Z)+.92*scale);
    assert.equal(d[i+6],0);
    if(Math.hypot(X-x,Z-z)<.001){
      assert(Math.abs(Y-surface(X,Z)+.024)<1e-4);
      roots++;
    }
  }
  assert.equal(roots,fern?4:10,'every frond joins the buried plant root');
  for(let i=0;i<d.length;i+=21){
    const p=[d[i+7]-d[i],d[i+8]-d[i+1],d[i+9]-d[i+2]],q=[d[i+14]-d[i],d[i+15]-d[i+1],d[i+16]-d[i+2]];
    assert(Math.hypot(p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0])>1e-6);
  }
}
const actual=forestParts(),data=actual.undergrowth.finish();
assert.equal(data.length/7,2760);
assert(actual.parts.reduce((n,p)=>n+(p.trunk.finish().length+p.crown.finish().length)/7,0)+data.length/7<14000);
if(process.argv[3]){
 const old=require(process.argv[3]+'/scenery.js').forestParts();
 assert.equal(old.parts.length,actual.parts.length);
 for(let i=0;i<old.parts.length;i++){
   for(const name of ['trunk','crown'])assert.deepEqual(actual.parts[i][name].finish(),old.parts[i][name].finish());
   for(const name of ['x','y','z','s','crownY'])assert.equal(actual.parts[i][name],old.parts[i][name]);
 }
}
console.log('PASS woodland understory: two rooted species, 28 actual clusters, local bounds, finite nondegenerate leaves, original forest vertex ceiling');
