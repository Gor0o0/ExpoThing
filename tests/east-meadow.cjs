const A=require(process.argv[2]+'/island.js'),{Game}=require(process.argv[2]+'/play.js'),{Mesh}=require(process.argv[2]+'/mesh.js'),{prismGroundPatch}=require(process.argv[2]+'/duel.js'),{eastMeadowScenery}=require(process.argv[2]+'/scenery.js'),{coinPositions}=require(process.argv[2]+'/currency.js'),assert=require('node:assert/strict');
const data=eastMeadowScenery().finish();assert(data.length%21===0&&data.length/7<1000&&data.every(Number.isFinite));
const road=[[0,23],[0,26],[1.3,28.5],[4.5,30],[7,30],[12,28],[16,26.8],[20,27],[24.6,24],[28.5,20],[28.5,15.2],[29.8,12.6],[27.9,11.9]];
for(const p of [...A.crystalPositions,...coinPositions,A.mainShrine,A.sentryArena,A.combatTrialSite,A.lookoutApproach,A.ruinLanding,A.ridgeApproach,A.wayfarerShelter,A.ruinWallLaunch,...A.trialCheckpoints])assert.equal(A.eastMeadowLift(p.x,p.z),0,'old marks unchanged');
for(const [x,z] of [...A.enemySpawns,...A.obstacles])assert.equal(A.eastMeadowLift(x,z),0,'old obstacle/enemy height unchanged');
let min=Infinity,gradeMax=0;
for(const path of [A.eastMeadowTrail,A.eastMeadowCrossing])for(let i=1;i<path.length;i++)for(let j=0;j<=32;j++){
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
 const route=[...road,...A.eastMeadowTrail.slice(1),A.eastMeadowTrail[1],...A.eastMeadowCrossing.slice(1),...A.eastMeadowTrail.slice(7),...road.slice(0,-1).reverse(),[0,20]];
 for(const [x,z] of route){g.run=sprint;let ok=false;for(let i=0;i<30*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.40){g.stickX=g.stickY=0;g.run=false;if(!g.air){ok=true;break;}}else{g.stickX=dx/d;g.stickY=dz/d;}g.update(1/hz);}assert(ok,'blocked route '+[g.x,g.z,x,z]);if(!cleared)activeMinHp=Math.min(activeMinHp,g.hp);assert((cleared?g.hp===5:g.hp>0)&&!g.shoreRecoveryCount,[g.hp,g.x,g.z,x,z,hero,hz,sprint].join());}
 assert(Math.hypot(g.x,g.z-20)<.45);
}
const surface=(x,z)=>{let ix=Math.floor((x+55)/.625),iz=Math.floor((z+55)/.625),a=ix*.625-55,b=iz*.625-55,u=(x-a)/.625,v=(z-b)/.625;const h00=A.height(a,b),h10=A.height(a+.625,b),h01=A.height(a,b+.625),h11=A.height(a+.625,b+.625);return u>=v?h00*(1-u)+h10*(u-v)+h11*v:h00*(1-v)+h01*(v-u)+h11*u;};
let minClearance=Infinity,minNewClearance=Infinity,legacyLow=0;
const positions=[...A.eastMeadowTrail,...A.eastMeadowCrossing];
for(let x=26;x<=35;x+=1.5)for(let z=7.5;z<=16;z+=1.25)if(A.radius(x,z)<45.5)positions.push([x,z]);
for(const [x,z] of positions)for(const angle of [0,.61,1.57,2.4]){
 const e={id:1,kind:'slash',combo:4,x,z,y:A.height(x,z),angle,time:.33};
 const m=new Mesh();prismGroundPatch(m,e,3.54,.9);const d=m.finish();assert.equal(d.length,5376);
 for(let i=0;i<d.length;i+=21)for(const [u,v] of [[.33,.33],[.15,.42],[.5,.5],[.1,.1]]){
  const coords=[0,1,2].map(n=>d[i+n]*(1-u-v)+d[i+7+n]*u+d[i+14+n]*v),clear=coords[1]-surface(coords[0],coords[2]);
  minClearance=Math.min(minClearance,clear);
  const affected=[coords,...[0,7,14].map(k=>[d[i+k],d[i+k+1],d[i+k+2]])].some(p=>A.eastMeadowLift(p[0],p[2])>0);
  if(affected){minNewClearance=Math.min(minNewClearance,clear);assert(clear>.015,'new terrain-fitted triangle clipping '+[x,z,angle,clear].join());}
  else {assert(clear>.005,'old nearby terrain patch must not clip '+[x,z,angle,clear].join());if(clear<=.015)legacyLow++;}

 }
}
console.log('PASS eastern terraced meadow: all old marks intact; gentle grassy shelves, 32 full both hero/rate/pace trips (16 active enemies, minimum HP '+activeMinHp+'; 16 cleared HP5), slope '+gradeMax.toFixed(3)+', min height '+min.toFixed(3)+', actual prism clearance new '+minNewClearance.toFixed(4)+' (overall '+minClearance.toFixed(4)+', old low-positive samples '+legacyLow+') across '+positions.length+' sites ×4 headings, '+data.length/7+' decor vertices');
