const assert=require('node:assert/strict');
const {Buffer}=require('node:buffer');
const path=process.argv[2],S=require(path+'/scenery.js'),A=require(path+'/island.js'),{Game}=require(path+'/play.js'),V=require(path+'/static-visibility.js');
const O=process.argv[3]?require(process.argv[3]+'/scenery.js'):undefined;
const eq=(a,b)=>a.length===b.length&&Buffer.from(a.buffer,a.byteOffset,a.byteLength).equals(Buffer.from(b.buffer,b.byteOffset,b.byteLength));
const part=S.grottoRockParts(),mesh=S.mossGrottoMesh().finish();assert.equal(mesh.length/7,5220);assert.equal(part.pillars.length,2);assert.equal(part.rear.shell.finish().length/7,1188);assert.equal(part.rear.vines.finish().length/7,270);
const surface=(x,z)=>{let ix=Math.floor((x+55)/.625),iz=Math.floor((z+55)/.625),a=ix*.625-55,b=iz*.625-55,u=(x-a)/.625,v=(z-b)/.625;const h00=A.height(a,b),h10=A.height(a+.625,b),h01=A.height(a,b+.625),h11=A.height(a+.625,b+.625);return u>=v?h00*(1-u)+h10*(u-v)+h11*v:h00*(1-v)+h01*(v-u)+h11*u;};
let samples=0,union=-Infinity,open=Infinity,bottom=0,edgesCount=0,maxY=-Infinity;
for(const [i,p] of [...part.pillars,part.rear].entries()){
 const n=i===2?36:12,d=p.shell.finish(),v=p.vines.finish();assert.equal(d.length/7,n*33);assert.equal(v.length/7,n*7.5);assert(d.every(Number.isFinite)&&v.every(Number.isFinite));
 const rocks=i===2?A.grottoRocks.slice(2):[A.grottoRocks[i]],edges=new Map();
 for(let k=0;k<d.length;k+=21){const pts=[0,7,14].map(j=>[d[k+j],d[k+j+1],d[k+j+2]]),[a,b,c]=pts,u=b.map((v,i)=>v-a[i]),w=c.map((v,i)=>v-a[i]);assert(Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0])>1e-6,'finite nondegenerate rock facets');
  for(const p of pts)maxY=Math.max(maxY,p[1]);
  for(const [a,b] of [[pts[0],pts[1]],[pts[1],pts[2]],[pts[2],pts[0]]]){const k=[a.join(','),b.join(',')].sort().join('|');edges.set(k,(edges.get(k)??0)+1);}
  for(let U=0;U<=16;U++)for(let W=0;W<=16-U;W++){
   const t=U/16,s=W/16,r=1-t-s,x=a[0]*r+b[0]*t+c[0]*s,z=a[2]*r+b[2]*t+c[2]*s;
   const q=Math.min(...rocks.map(p=>Math.hypot(x-p.x,z-p.z)-p.r));union=Math.max(union,q);open=Math.min(open,Math.hypot(x-A.mossGrotto.x,z-A.mossGrotto.z));assert(q<=1e-5,'rock surface inside its own physical collider union');samples++;
  }
 }
 for(const c of edges.values())assert(c===1||c===2,'closed manifold except grounded lower opening');
 const boundary=[...edges.values()].filter(c=>c===1).length;assert.equal(boundary,n);edgesCount+=boundary;
 for(let k=0;k<n*6*7;k+=6*7)for(const j of [k,k+7]){const x=d[j],y=d[j+1],z=d[j+2];assert(y<surface(x,z)-.30,'all bottom ring vertices buried');bottom++;}
}
assert(samples===100980&&union<0&&open>.8&&maxY<9.3&&edgesCount===60&&bottom===120);
const v=S.village();assert.equal(v.mesh.finish().length/7,184500);const packed=V.indexTownPages(v.mesh.finish(),V.orderedStaticRanges(v.mesh.finish(),v.trunks.reduce((n,t)=>n+t.count,0)));assert(packed&&packed.length===2);
let changed=0,oldBytes=0,newBytes=packed.reduce((n,p)=>n+p.packed.data.byteLength+p.packed.indices.byteLength,0);
if(O){const a=O.mossGrottoMesh().finish();assert.equal(a.length,mesh.length);assert(eq(a.subarray(2430*7),mesh.subarray(2430*7)),'all old coastal flowers exact');const old=O.village(),d=v.mesh.finish(),b=old.mesh.finish();assert.equal(d.length,b.length);
 for(let i=0;i<d.length;i+=7)if(!eq(d.subarray(i,i+7),b.subarray(i,i+7))){assert(d[i]>23&&d[i]<29&&d[i+2]>-34&&d[i+2]<-28,'only moss grotto authored rock shell changed');changed++;}
 assert(changed>2000&&changed<=2430);assert(eq(S.terrain().finish(),O.terrain().finish()));const oldMeadow=O.meadow();for(const [i,p] of S.meadow().entries())assert(eq(p.mesh.finish(),oldMeadow[i].mesh.finish()));
 assert.deepEqual(v.trunks,old.trunks);for(const [i,p] of v.crowns.entries())assert(eq(p.mesh.finish(),old.crowns[i].mesh.finish()));const op=V.indexTownPages(old.mesh.finish(),V.orderedStaticRanges(old.mesh.finish(),old.trunks.reduce((n,t)=>n+t.count,0)));oldBytes=op.reduce((n,p)=>n+p.packed.data.byteLength+p.packed.indices.byteLength,0);assert(newBytes<=oldBytes);
}
// Retain the hidden optional crystal's actual jump pickup, not on ground
// or in the main objective; both characters, four dt rates, full route.
const road=[[0,-10],[0,-25],[16,-28],[22,-34],[A.grottoEntrance.x,A.grottoEntrance.z],[A.mossGrotto.x,A.mossGrotto.z]];
let trips=0;
for(const hero of [0,1])for(const fps of [20,30,60,120])for(const sprint of [false,true]){
 const g=new Game();g.hero=hero;
 const walk=([x,z])=>{g.run=sprint;for(let i=0;i<fps*40;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.25&&!g.air){g.stickX=g.stickY=0;g.run=false;return;}g.stickX=d>.15?dx/d:0;g.stickY=d>.15?dz/d:0;g.update(1/fps);}assert.fail('grotto approach blocked '+[g.x,g.z,x,z]);};
 for(const p of road)walk(p);for(let i=0;i<fps;i++)g.update(1/fps);assert(g.hp===5&&!g.air&&!(g.collected&(1<<18))&&g.shoreRecoveryCount===0);
 g.jump();for(let i=0;i<fps*2;i++)g.update(1/fps);assert(g.collected&(1<<18));assert(!(g.mainCrystals&(1<<18)));assert(g.hp===5&&!g.air&&g.shoreRecoveryCount===0);
 for(const p of [...road.slice(0,-1).reverse(),[0,20]])walk(p);assert(g.hp===5&&!g.air&&g.shoreRecoveryCount===0&&Math.hypot(g.x,g.z-20)<.35);trips++;
}
console.log('PASS continuous moss grotto rear shell and two limestone pillars, '+samples+' face samples within old collider union '+union.toFixed(5)+', opening clearance '+open.toFixed(3)+', '+bottom+' buried foundations, exact 5220 grotto/184500 town refs, '+changed+' rock refs changed, indexed town '+oldBytes+'→'+newBytes+' bytes, '+trips+' full both hero/rate/pace genuine jump/pickup/return trips');
