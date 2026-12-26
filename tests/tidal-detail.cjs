const assert=require('node:assert/strict');
const dir=process.argv[2],A=require(dir+'/island.js'),S=require(dir+'/scenery.js'),R=require(dir+'/world-regions.js'),{Game}=require(dir+'/play.js');
const road=[[0,23],[0,26],[1.3,28.5],[4.5,30],[7,30],[12,28],[16,26.8],[20,27],[24.6,24],[28.5,20],[31.5,20],[34.0,19],[35.1,18.3]],north=[...A.tidalNorthTrail.slice(1,5),[43,18.75]];
const bypass=[[43,18.75],[42.4,17.85],[41.45,17.9],[39.5,18.6],[37.4,18.9],[38.7,20.2],[39.1,21.8],[40.2,23.2],[42.05,23.65],[42.5,23.5]];
let min=Infinity,gradeMax=0,clear=Infinity;
for(let i=1;i<bypass.length;i++)for(let j=0;j<=32;j++){
 const p=bypass[i-1],q=bypass[i],t=j/32,x=p[0]+(q[0]-p[0])*t,z=p[1]+(q[1]-p[1])*t;
 min=Math.min(min,A.height(x,z));assert(A.height(x,z)>2.25&&A.radius(x,z)<48.8);
 for(const [a,b,r] of A.obstacles){clear=Math.min(clear,Math.hypot(x-a,z-b)-r);assert(Math.hypot(x-a,z-b)>r+.32);}
 if(j>0){const t0=(j-1)/32,x0=p[0]+(q[0]-p[0])*t0,z0=p[1]+(q[1]-p[1])*t0;gradeMax=Math.max(gradeMax,Math.abs(A.height(x,z)-A.height(x0,z0))/Math.hypot(x-x0,z-z0));}
}
assert(gradeMax<1.15,'walkable dry bypass');
assert.deepEqual(S.tidalCoveNorthMarker,{x:42,z:18.75});assert.deepEqual(S.tidalCoveSouthMarker,{x:41.8,z:24.3});
const actual=(x,z)=>{let ix=Math.floor((x+55)/.625),iz=Math.floor((z+55)/.625),a=ix*.625-55,b=iz*.625-55,u=(x-a)/.625,v=(z-b)/.625;const h00=A.height(a,b),h10=A.height(a+.625,b),h01=A.height(a,b+.625),h11=A.height(a+.625,b+.625);return u>=v?h00*(1-u)+h10*(u-v)+h11*v:h00*(1-v)+h01*(v-u)+h11*u;};
const mesh=S.tidalCoveShoreDetails().finish();assert(mesh.length/7===2718&&mesh.length%21===0&&mesh.every(Number.isFinite));
let minWidth=Infinity,maxH=-Infinity,minH=Infinity;for(let i=0;i<mesh.length;i+=7){
 const x=mesh[i],y=mesh[i+1],z=mesh[i+2],h=y-actual(x,z);minWidth=Math.min(minWidth,Math.hypot(x-43,z-21.1));maxH=Math.max(maxH,h);minH=Math.min(minH,h);
 assert(x>39.8&&x<47&&z>18.20&&z<24.65);assert(Math.hypot(x-43,z-21.1)>1.35,'temporary stepping stone and its rim clear');
 assert(Math.hypot(x-43,z-18.75)>.50&&Math.hypot(x-42.5,z-23.5)>.50,'activation and landing positions clear');
}
assert(maxH<.37&&minH>-.12,'all low details are grounded');
for(let i=0;i<mesh.length;i+=21){
 const a=[mesh[i+7]-mesh[i],mesh[i+8]-mesh[i+1],mesh[i+9]-mesh[i+2]],b=[mesh[i+14]-mesh[i],mesh[i+15]-mesh[i+1],mesh[i+16]-mesh[i+2]];
 assert(Math.hypot(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])>1e-8,'finite nondegenerate detail');
}
let count=0,minHp=5;
for(const cleared of [false,true])for(const hero of [0,1])for(const hz of [20,30,60,120])for(const sprint of [false,true]){
 const g=new Game();g.hero=hero;if(cleared)g.enemies=[];
 const route=[...road,...north,...bypass.slice(1),...bypass.slice(0,-1).reverse(),...north.slice().reverse(),...road.slice().reverse(),[0,20]];
 for(const [x,z] of route){g.run=sprint;let ok=false;for(let i=0;i<40*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.40){g.stickX=g.stickY=0;g.run=false;if(!g.air){ok=true;break;}}else{g.stickX=dx/d;g.stickY=dz/d;}g.update(1/hz);}assert(ok,'blocked route '+[g.x,g.z,x,z]);minHp=Math.min(minHp,g.hp);assert((cleared?g.hp===5:g.hp>0)&&!g.shoreRecoveryCount);}
 assert(Math.hypot(g.x,g.z-20)<.45&&g.travelCount===0&&g.travelZone==='mainland');count++;
}
if(process.argv[3]){
 const O=require(process.argv[3]+'/island.js'),OS=require(process.argv[3]+'/scenery.js'),OR=require(process.argv[3]+'/world-regions.js');
 for(const k of ['trees','obstacles','crystalPositions','enemySpawns','platforms','trialCheckpoints','tidalNorthTrail','tidalSouthTrail'])assert.deepEqual(A[k],O[k],k);
 assert.deepEqual(R.WORLD_MAP,OR.WORLD_MAP);assert.deepEqual(require(dir+'/currency.js').coinPositions,require(process.argv[3]+'/currency.js').coinPositions);
 for(let z=-75;z<=75;z+=.5)for(let x=-92;x<=75;x+=.5)assert.equal(A.height(x,z),O.height(x,z),'no terrain height changes');
 const m=S.meadow(),om=OS.meadow();for(let i=0;i<m.length;i++)assert.deepEqual(m[i].mesh.finish(),om[i].mesh.finish(),'grass geometry exactly preserved');
 const a=S.terrain().finish(),b=OS.terrain().finish();assert.equal(a.length,b.length);let altered=0,maxd=0;
 for(let i=0;i<a.length;i+=7){assert.equal(a[i],b[i]);assert.equal(a[i+1],b[i+1]);assert.equal(a[i+2],b[i+2]);assert.equal(a[i+6],b[i+6]);if(a.subarray(i,i+7).some((v,j)=>v!==b[i+j])){const d=Math.hypot(a[i]-A.tidalCove.x,a[i+2]-A.tidalCove.z);altered++;maxd=Math.max(d,maxd);assert(A.tidalCoveProfile(a[i],a[i+2]).cut>0&&d<4.8);}}
 assert(altered>0&&altered<=290);console.log('changed local terrain color refs '+altered+' radius '+maxd.toFixed(3));
}
console.log('PASS tidal details '+count+' actual hero/rate/pace dry bypass trips, min HP '+minHp+', slope '+gradeMax.toFixed(3)+', min height '+min.toFixed(3)+', clearance '+clear.toFixed(3)+'; old terrain, collision, saves unchanged; '+mesh.length/7+' low grounded static refs, min stepping stone clearance '+minWidth.toFixed(3));
