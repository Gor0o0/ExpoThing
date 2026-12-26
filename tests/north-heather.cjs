const assert=require('node:assert/strict');
const dir=process.argv[2],A=require(dir+'/island.js'),S=require(dir+'/scenery.js'),R=require(dir+'/world-regions.js');
const ground=(x,z)=>{const a=Math.floor((x+55)/.625)*.625-55,b=Math.floor((z+55)/.625)*.625-55,u=(x-a)/.625,v=(z-b)/.625,h00=A.height(a,b),h10=A.height(a+.625,b),h01=A.height(a,b+.625),h11=A.height(a+.625,b+.625);return u>=v?h00*(1-u)+h10*(u-v)+h11*v:h00*(1-v)+h01*(v-u)+h11*u;};
function pathDistance(x,z){let d=1e9;for(const trail of [A.northMoorTrail,A.northMoorReturn,A.northMoorRiseTrail,A.northMoorRiseReturn])for(let i=1;i<trail.length;i++){const [a,b]=trail[i-1],[X,Z]=trail[i],dx=X-a,dz=Z-b,t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));d=Math.min(d,Math.hypot(x-a-dx*t,z-b-dz*t));}return d;}
assert.equal(S.northHeatherBanks.length,21);
const m=S.northMoorHeatherBanks().finish();assert.equal(m.length/7,4545);assert(m.length%21===0&&m.every(Number.isFinite));
let min=Infinity,max=0,dmin=Infinity,ob=Infinity,cy=Infinity;
for(let i=0;i<m.length;i+=7){const x=m[i],z=m[i+2],h=m[i+1]-ground(x,z);assert(x>-37.0&&x<-19.9&&z<-50&&z>-64.2);min=Math.min(min,h);max=Math.max(max,h);dmin=Math.min(dmin,pathDistance(x,z));ob=Math.min(ob,...A.northMoorObstacles.map(([X,Z,R])=>Math.hypot(x-X,z-Z)-R));cy=Math.min(cy,Math.hypot(x-A.northMoorCircle.x,z-A.northMoorCircle.z));assert(ground(x,z)>.65&&h>-.07&&h<.63);}
assert(dmin>.54&&ob>.46&&cy>A.northMoorCircle.r+.8,'footpaths, circle and standing stones clear');
for(let i=0;i<m.length;i+=21){const a=[m[i+7]-m[i],m[i+8]-m[i+1],m[i+9]-m[i+2]],b=[m[i+14]-m[i],m[i+15]-m[i+1],m[i+16]-m[i+2]];assert(Math.hypot(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])>1e-8,'non-degenerate grounded scenery');}
if(process.argv[3]){
 const O=require(process.argv[3]+'/island.js'),OS=require(process.argv[3]+'/scenery.js'),OR=require(process.argv[3]+'/world-regions.js');
 for(const k of ['trees','obstacles','crystalPositions','enemySpawns','platforms','trialCheckpoints','northMoorTrail','northMoorReturn','northMoorCircle','northMoorStones','northMoorSign'])assert.deepEqual(A[k],O[k],k);
 assert.deepEqual(R.WORLD_MAP,OR.WORLD_MAP);assert.deepEqual(require(dir+'/currency.js').coinPositions,require(process.argv[3]+'/currency.js').coinPositions);
 for(let z=-75;z<=75;z+=.5)for(let x=-92;x<=75;x+=.5)if(x<=-38.2||x>=-25.7||z>=-49.7||z<=-63.7)assert.equal(A.height(x,z),O.height(x,z),'no terrain changes outside windward rise');
 for(const k of ['northMoorStoneCircle','tidalCoveShoreDetails'])assert.deepEqual(S[k]().finish(),OS[k]().finish(),k);
 const a=S.terrain().finish(),b=OS.terrain().finish();assert.equal(a.length,b.length);let altered=0;
 for(let i=0;i<a.length;i+=7){assert.equal(a[i],b[i]);if(a[i+1]!==b[i+1])assert(a[i]>-38.2&&a[i]<-25.7&&a[i+2]>-63.7&&a[i+2]<-49.7);assert.equal(a[i+2],b[i+2]);assert.equal(a[i+6],b[i+6]);if(a.subarray(i+3,i+6).some((v,j)=>v!==b[i+3+j])){altered++;assert(a[i]>-39&&a[i]<-25&&a[i+2]>-64.5&&a[i+2]<-49);}}
 assert(altered>0&&altered<1800);console.log('changed local ground tint refs '+altered);
 const g=S.meadow(),old=OS.meadow();for(let i=0;i<g.length;i++)assert.deepEqual(g[i].mesh.finish(),old[i].mesh.finish());
}
console.log('PASS North Heather '+m.length/7+' low static references, grounded '+min.toFixed(3)+'..'+max.toFixed(3)+', path clearance '+dmin.toFixed(3)+', standing stone clearance '+ob.toFixed(3));
