const assert=require('node:assert/strict');
const {drawRite,riteProjectile,riteDrone,riteLife,riteSkyBeat}=require(process.argv[2]+'/empyrea.js');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const kinds=['beam','red','yellow','blue','prayer','ripple','purity','chaos','domain','oath'];
for(const k of kinds){
 let max=0;const ev={x:2,y:1,z:3,angle:.7,id:10,rite:{type:k,strength:3}};
 for(let f=0;f<=120;f++){
  const m=new Mesh();drawRite(m,ev,riteLife(k)*f/120);
  const a=m.finish();assert(a.every(Number.isFinite),k);assert.equal(a.length%21,0,k);max=Math.max(max,a.length/7);
 }
 assert(max>0&&max<14000,k+' geometry budget: '+max);
 console.log('PASS',k,max,'peak verts');
}
for(const side of [-1,1]){
 let prev=0;for(let i=0;i<50;i++){const a=riteProjectile(i/100,side,6);assert(a.head>=prev&&a.tail<=a.head&&a.alpha>=0&&a.alpha<=1);prev=a.head;}
 assert(riteProjectile(.9,side,6).alpha===0);
}
assert(riteDrone().finish().every(Number.isFinite));
console.log('PASS projectile reveal and finite original drone geometry');

for(const kind of ['domain','oath']){for(let i=0;i<200;i++){const b=riteSkyBeat(kind,i/20);assert(b.strength>=0&&b.strength<=1&&b.red>=0&&b.red<=1);}}
assert.deepEqual(riteSkyBeat('domain',0),{strength:0,red:0});assert.deepEqual(riteSkyBeat('oath',0),{strength:1,red:1});assert.equal(riteSkyBeat('oath',2.3).strength,0);assert.equal(riteSkyBeat('oath',1).red,0);console.log('PASS domain onset, red-to-pale transition and exact exit envelope');
