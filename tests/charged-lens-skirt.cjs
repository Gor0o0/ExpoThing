const assert=require('node:assert/strict');
const {chargedLensSkirt,chargedLens,chargedLensBeat}=require(process.argv[2]+'/effects.js');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {height}=require(process.argv[2]+'/island.js');
const a=chargedLensSkirt(0,0),b=chargedLensSkirt(1,0),c=chargedLensSkirt(1,1);
assert.equal(a.inner,1);assert.equal(a.outer,1);assert(b.outer>b.inner&&b.outer>=1.9);assert.equal(b.fold,-c.fold);assert.notEqual(a.outerTint,b.outerTint);
for(let i=-20;i<=120;i++)for(let k=0;k<2;k++){const p=chargedLensSkirt(i/100,k);assert(Object.values(p).every(Number.isFinite));assert(p.inner>=1&&p.inner<=1.28&&p.outer>=1&&p.outer<=1.94&&Math.abs(p.fold)<=.24);}
for(const balanced of [false,true])for(const angle of [0,.61,Math.PI,4.7])for(const elevation of [0,6])for(let i=0;i<60;i++){
 const t=i/100,x=-2,z=-30,m=new Mesh(),ev={id:20,kind:'heavystrike',time:0,x,z,y:height(x,z)+elevation,angle,combo:0};chargedLens(m,ev,t,balanced);const v=m.finish();assert(v.every(Number.isFinite)&&v.length/7<=1680);
 if(chargedLensBeat(t).power<.003||t>=.48)assert.equal(v.length,0);
 for(let k=0;k<v.length;k+=7){assert(v[k+1]>(elevation?ev.y:height(v[k],v[k+2]))+.3);assert(Math.hypot(v[k]-ev.x,v[k+2]-ev.z)<5.4);}
 const n=new Mesh();chargedLens(n,{...ev,kind:'counterstrike'},t,balanced);assert.equal(n.finish().length,0);
}
console.log('PASS charged lens skirts unfurl asymmetrically into violet pressure waves, anchored and finite at original budget/lifetime; counter excluded');
