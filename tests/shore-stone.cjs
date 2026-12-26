const assert=require('node:assert/strict');
const path=process.argv[2],{Mesh,mix}=require(path+'/mesh.js'),{shoreStone,village}=require(path+'/scenery.js'),{height}=require(path+'/island.js');
const surface=(x,z)=>{
 const ix=Math.floor((x+55)/.625),iz=Math.floor((z+55)/.625),a=ix*.625-55,b=iz*.625-55,u=(x-a)/.625,v=(z-b)/.625;
 const h00=height(a,b),h10=height(a+.625,b),h01=height(a,b+.625),h11=height(a+.625,b+.625);
 return u>=v?h00*(1-u)+h10*(u-v)+h11*v:h00*(1-v)+h01*(v-u)+h11*v;
};
const colors=[.04,.5,1].map(t=>mix(0x616d86,0xc5c9b9,t));
const distinct=new Set;
for(const [x,z] of [[31,-18.74],[32.565,15.468],[-36.25,-7.87],[-2.535,36.47]])for(const w of [.31,.54,.75,1.10])for(const seed of [0,1,2,6,7,8]){
 const m=new Mesh();shoreStone(m,x,z,w,seed);const d=m.finish();assert(d.length%21===0&&d.every(Number.isFinite));
 assert(d.length/7<=147&&d.length/7>=90);
 let below=0,top=-Infinity;
 for(let i=0;i<d.length;i+=7){
   assert(Math.hypot(d[i]-x,d[i+2]-z)<=w+1e-5,'stone exceeds protected clearance envelope');
   assert(d[i+1]<=height(x,z)-.22+.73*w+1e-5);
   if(d[i+1]<surface(d[i],d[i+2])-.115*w)below++;
   top=Math.max(top,d[i+1]);assert.equal(d[i+6],0);
   const c=(Math.round(d[i+3]*255)<<16)|(Math.round(d[i+4]*255)<<8)|Math.round(d[i+5]*255);
   assert(colors.includes(c),'existing mineral shader palette changed');
 }
 assert(below>=6);assert(top>height(x,z)-.22+.4*w);distinct.add(d.length/7);
 for(let i=0;i<d.length;i+=21){
   const u=[d[i+7]-d[i],d[i+8]-d[i+1],d[i+9]-d[i+2]],v=[d[i+14]-d[i],d[i+15]-d[i+1],d[i+16]-d[i+2]];
   assert(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-6);
 }
}
assert(distinct.size>=4,'multiple angular profiles and size-dependent budgets');
if(process.argv[3]){
 const old=require(process.argv[3]+'/scenery.js').village(),fresh=village();
 assert(fresh.mesh.finish().length<old.mesh.finish().length);
 for(let i=0;i<old.crowns.length;i++)assert.deepEqual(old.crowns[i].mesh.finish(),fresh.crowns[i].mesh.finish());
 assert.deepEqual(old.trunks,fresh.trunks);
}
console.log('PASS angular shore stones: three eroded profiles, protected radius, rooted foot, mineral palette and lower geometry budget');
