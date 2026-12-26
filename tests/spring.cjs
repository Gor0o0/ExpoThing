const A=require(process.argv[2]+'/island.js'),{Game}=require(process.argv[2]+'/play.js'),{Mesh}=require(process.argv[2]+'/mesh.js'),{prismGroundPatch}=require(process.argv[2]+'/duel.js'),{springWaterMesh,springReeds}=require(process.argv[2]+'/scenery.js'),{coinPositions}=require(process.argv[2]+'/currency.js'),assert=require('node:assert/strict');
const data=springWaterMesh().finish(),reeds=springReeds().finish();assert(data.length%21===0&&data.length/7<2400&&data.every(Number.isFinite));assert(reeds.length/7<700&&reeds.every(Number.isFinite));
const road=[[0,23],[-1,24],[-8,23],[-17,26],[-25,17],[-25.8,14.4]];
for(const p of [...A.crystalPositions,...coinPositions,A.mainShrine,A.sentryArena,A.combatTrialSite,A.lookoutApproach,A.ruinLanding,A.ridgeApproach,A.wayfarerShelter,A.ruinWallLaunch,...A.trialCheckpoints])assert.equal(A.springProfile(p.x,p.z).weight,0,'old marks unchanged');
for(const [x,z] of [...A.enemySpawns,...A.obstacles])assert.equal(A.springProfile(x,z).weight,0,'old obstacle/enemy height unchanged');
let min=Infinity,gradeMax=0;
for(const path of [A.springBankTrail,A.springCrossing])for(let i=1;i<path.length;i++)for(let j=0;j<=32;j++){
 const p=path[i-1],q=path[i],t=j/32,x=p[0]+(q[0]-p[0])*t,z=p[1]+(q[1]-p[1])*t;
 min=Math.min(min,A.height(x,z));
 assert(A.height(x,z)>.75&&A.radius(x,z)<46);
 for(const [a,b,r] of A.obstacles)assert(Math.hypot(x-a,z-b)>r+.32);
 if(j>0){const t0=(j-1)/32,x0=p[0]+(q[0]-p[0])*t0,z0=p[1]+(q[1]-p[1])*t0;gradeMax=Math.max(gradeMax,Math.abs(A.height(x,z)-A.height(x0,z0))/Math.hypot(x-x0,z-z0));}
}
assert(gradeMax<.85,'manageable walkable slope '+gradeMax);
// Verify the full route with ordinary live world enemies, then repeat
// movement in a cleared encounter to isolate terrain and collision.
let activeMinHp=5;
for(const cleared of [false,true])for(const hz of [20,30,60,120])for(const hero of [0,1])for(const sprint of [false,true]){
 const g=new Game();g.hero=hero;
 if(cleared)g.enemies=[];
 const route=[...road,...A.springBankTrail.slice(1),...A.springBankTrail.slice(2,-1).reverse(),...A.springCrossing.slice(1),...A.springCrossing.slice(0,-1).reverse(),...A.springBankTrail.slice(0,2).reverse(),...road.slice(0,-1).reverse(),[0,20]];
 for(const [x,z] of route){g.run=sprint;let ok=false;for(let i=0;i<30*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.40){g.stickX=g.stickY=0;g.run=false;if(!g.air){ok=true;break;}}else{g.stickX=dx/d;g.stickY=dz/d;}g.update(1/hz);}assert(ok,'blocked route '+[g.x,g.z,x,z]);if(!cleared)activeMinHp=Math.min(activeMinHp,g.hp);assert((cleared?g.hp===5:g.hp>0)&&!g.shoreRecoveryCount,[g.hp,g.x,g.z,x,z,hero,hz,sprint].join());}
 assert(Math.hypot(g.x,g.z-20)<.45);
}
const surface=(x,z)=>{let ix=Math.floor((x+55)/.625),iz=Math.floor((z+55)/.625),a=ix*.625-55,b=iz*.625-55,u=(x-a)/.625,v=(z-b)/.625;const h00=A.height(a,b),h10=A.height(a+.625,b),h01=A.height(a,b+.625),h11=A.height(a+.625,b+.625);return u>=v?h00*(1-u)+h10*(u-v)+h11*v:h00*(1-v)+h01*(v-u)+h11*u;};
// The actual water sheet must have no floating cutoff/shoreline.
let maxWet=0,wetSamples=0,edgeHigh=-Infinity;const edges=new Map();
for(let i=0;i<data.length;i+=21){
 const p=[...data.slice(i,i+3)],q=[...data.slice(i+7,i+10)],r=[...data.slice(i+14,i+17)];
 if(Math.abs((q[0]-p[0])*(r[2]-p[2])-(r[0]-p[0])*(q[2]-p[2]))<1e-8)continue;
 for(const [a,b] of [[p,q],[q,r],[r,p]]){
  const key=[a.join(','),b.join(',')].sort().join('|'),v=edges.get(key);
  if(v)v.n++;else edges.set(key,{a,b,n:1});
 }
 for(const [u,v] of [[.33,.33],[.15,.42],[.5,.5],[.1,.1]]){
  const x=p[0]*(1-u-v)+q[0]*u+r[0]*v,y=p[1]*(1-u-v)+q[1]*u+r[1]*v,z=p[2]*(1-u-v)+q[2]*u+r[2]*v;
  const depth=y-surface(x,z);
  if(depth>0){wetSamples++;maxWet=Math.max(maxWet,depth);assert(A.springProfile(x,z).weight>0,'visible water outside authored bed');}
 }
}
for(const v of edges.values())if(v.n===1)for(let j=0;j<=4;j++){
 const t=j/4,x=v.a[0]*(1-t)+v.b[0]*t,y=v.a[1]*(1-t)+v.b[1]*t,z=v.a[2]*(1-t)+v.b[2]*t;
 edgeHigh=Math.max(edgeHigh,y-surface(x,z));
}
assert(wetSamples>100&&maxWet>.12&&maxWet<.25,'shallow and visibly wet');
assert(edgeHigh<-.045,'outer water edge must remain buried');
let minClearance=Infinity,minNewClearance=Infinity,legacyLow=0,legacyCompared=0;
const baseline=process.argv[3]?require(process.argv[3]+'/island.js'):undefined;
const oldPrism=process.argv[3]?require(process.argv[3]+'/duel.js').prismGroundPatch:undefined;
const OldMesh=process.argv[3]?require(process.argv[3]+'/mesh.js').Mesh:undefined;
const touched=(x,z)=>{let ix=Math.floor((x+55)/.625),iz=Math.floor((z+55)/.625),a=ix*.625-55,b=iz*.625-55;return A.springProfile(x,z).weight>0||[[a,b],[a+.625,b],[a,b+.625],[a+.625,b+.625]].some(([x,z])=>A.springProfile(x,z).weight>0);};
const positions=[...A.springBankTrail,...A.springCrossing];
for(let x=-33.5;x<=-26.5;x+=1)for(let z=9.5;z<=15.5;z+=1)if(A.radius(x,z)<45.5)positions.push([x,z]);
for(const [x,z] of positions)for(const angle of [0,.61,1.57,2.4]){
 const e={id:1,kind:'slash',combo:4,x,z,y:A.height(x,z),angle,time:.33};
 const m=new Mesh();prismGroundPatch(m,e,3.54,.9);const d=m.finish();assert.equal(d.length,5376);
 let before;if(baseline){const old=new OldMesh();oldPrism(old,{...e,y:baseline.height(x,z)},3.54,.9);before=old.finish();assert.equal(before.length,d.length);}
 for(let i=0;i<d.length;i+=21)for(const [u,v] of [[.33,.33],[.15,.42],[.5,.5],[.1,.1]]){
  const coords=[0,1,2].map(n=>d[i+n]*(1-u-v)+d[i+7+n]*u+d[i+14+n]*v),clear=coords[1]-surface(coords[0],coords[2]);
  minClearance=Math.min(minClearance,clear);
  const affected=[coords,...[0,7,14].map(k=>[d[i+k],d[i+k+1],d[i+k+2]])].some(p=>touched(p[0],p[2]));
  if(affected){minNewClearance=Math.min(minNewClearance,clear);assert(clear>.015,'new terrain-fitted triangle clipping '+[x,z,angle,clear].join());}
  else {
    // All unmodified surrounding triangles remain exactly the same
    // as baseline when supplied. A legacy low margin on the distant
    // western ravine does not belong to this new spring bed.
    if(clear<=.015)legacyLow++;
    if(before){for(let k=0;k<21;k++)assert.equal(d[i+k],before[i+k]);legacyCompared++;}
  }

 }
}
console.log('PASS freshwater spring: all old marks intact; shallow walkable bed, 32 full both hero/rate/pace trips (16 active enemies, minimum HP '+activeMinHp+'; 16 cleared HP5), slope '+gradeMax.toFixed(3)+', min height '+min.toFixed(3)+', actual prism clearance new '+minNewClearance.toFixed(4)+' (overall '+minClearance.toFixed(4)+', unaffected legacy low samples '+legacyLow+', exact baseline comparisons '+legacyCompared+') across '+positions.length+' sites ×4 headings, '+data.length/7+' water vertices, max visible depth '+maxWet.toFixed(3)+', edge clearance '+edgeHigh.toFixed(3));
