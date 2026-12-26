const assert=require('node:assert/strict');
const path=process.argv[2],A=require(path+'/island.js'),S=require(path+'/scenery.js'),T=require(path+'/travel.js'),R=require(path+'/world-regions.js'),M=require(path+'/exploration-map.js'),{Game}=require(path+'/play.js');
const road=[[-2,22],[-7,20],[-12,19],[-18,16],[-23,13],[-28,10],[-29,7],[-28.8,2],[-28,-.5],[-28.5,-3.8],[-27.2,-6.05],[-26,-6.15],[-24.8,-6.1],...A.saddleSouthRoad.slice(1),...A.saddleNorthRoad.slice(1),...A.coastalPineTrail,...A.westValleyTrail.slice(1,11)];
const npc=[-68.6,-13.5],satchel=[-75,-25.1];
const spur=A.amberCampTrail.slice(1);
let min=Infinity,clear=Infinity,grade=0;
for(const trail of [A.westValleyTrail,A.westValleyLoop,A.amberCampTrail])for(let i=1;i<trail.length;i++)for(let j=0;j<=32;j++){
 const [a,b]=trail[i-1],[c,d]=trail[i],t=j/32,x=a+(c-a)*t,z=b+(d-b)*t,y=A.height(x,z);min=Math.min(min,y);assert(y>.75&&T.travelBounds('mainland',x,z));
 for(const [X,Z,r] of A.obstacles){const d=Math.hypot(X-x,Z-z)-r;clear=Math.min(clear,d);assert(d>.32);}
 if(j){let q=(j-1)/32,X=a+(c-a)*q,Z=b+(d-b)*q;grade=Math.max(grade,Math.abs(y-A.height(X,Z))/Math.hypot(x-X,z-Z));}
}
assert(clear>.5&&grade<.75);
for(const [x,z] of [npc,satchel]){assert(R.regionForPosition('mainland',x,z).id==='west-valley');assert(A.height(x,z)>3);assert(Math.min(...A.obstacles.map(([X,Z,r])=>Math.hypot(X-x,Z-z)-r))>.55);}
const camp=S.amberCampMesh().finish(),floor=S.amberCampFloor().finish();
assert(camp.length%21===0&&camp.length/7<5000&&camp.every(Number.isFinite));
assert(floor.length%21===0&&floor.length/7<400&&floor.every(Number.isFinite));
assert(M.westValleyTrailPath.includes('M'+M.mapX(A.amberCampTrail[0][0])+','+M.mapY(A.amberCampTrail[0][1])));
const triGround=(x,z)=>{const a=Math.floor((x+55)/.625)*.625-55,b=Math.floor((z+55)/.625)*.625-55,u=(x-a)/.625,v=(z-b)/.625;const h00=A.height(a,b),h10=A.height(a+.625,b),h01=A.height(a,b+.625),h11=A.height(a+.625,b+.625);return u>=v?h00*(1-u)+h10*(u-v)+h11*v:h00*(1-v)+h01*(v-u)+h11*u;};
for(let i=0;i<floor.length;i+=7)assert(Math.abs(floor[i+1]-triGround(floor[i],floor[i+2])-.042)<1e-5);
for(const [x,z,r] of A.amberCampObstacles){
 assert(A.westValleyDry(x,z));let probes=0;
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,X=x-Math.sin(a)*1.6,Z=z-Math.cos(a)*1.6;
  // Isolate a visible face of this compound group rather than
  // starting in the neighbouring expanded collision circles.
  let isolated=true;
  for(let j=0;j<=16;j++){const d=1.6+(r+.325-1.6)*j/16,px=x-Math.sin(a)*d,pz=z-Math.cos(a)*d;
   if(A.obstacles.some(([ox,oz,R])=>!(ox===x&&oz===z&&R===r)&&Math.hypot(px-ox,pz-oz)<R+.325))isolated=false;
  }
  if(!isolated)continue;
  const g=new Game();g.enemies=[];g.x=X;g.z=Z;g.y=A.height(X,Z);
  for(let k=0;k<30;k++)g.move(a,1,.10);
  assert(Math.hypot(g.x-x,g.z-z)>r+.319,'physical camp circle '+[x,z,r,i,g.x,g.z]);probes++;
 }
 assert(probes>=1,"isolated approach "+[x,z,r]);
}
function steer(g,x,z,hz,sprint){g.run=sprint;for(let i=0;i<40*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.40){g.stickX=g.stickY=0;g.run=false;if(!g.air)return;}else{g.stickX=dx/d;g.stickY=dz/d;}g.update(1/hz);}assert.fail('blocked route '+[g.x,g.z,x,z,g.hp,g.air]);}
const route=[...road,...spur,...spur.slice(0,-1).reverse(),A.amberCampTrail[0],...A.westValleyTrail.slice(11),...A.westValleyLoop.slice(1,4),satchel,...A.westValleyLoop.slice(4),...A.westValleyTrail.slice(0,-1).reverse(),...road.slice(0,road.length-11).reverse(),[0,20]];
let count=0,minHp=5;
for(const cleared of [false,true])for(const hero of [0,1])for(const hz of [20,30,60,120])for(const sprint of [false,true]){
 const g=new Game();g.hero=hero;if(cleared)g.enemies=[];
 for(const p of route){steer(g,...p,hz,sprint);minHp=Math.min(minHp,g.hp);assert(g.hp>0&&!g.shoreRecoveryCount&&g.travelCount===0);}
 assert(Math.hypot(g.x,g.z-20)<.45);count++;
}
if(process.argv[3]){
 const O=require(process.argv[3]+'/island.js'),OS=require(process.argv[3]+'/scenery.js');
 for(const k of ['trees','crystalPositions','enemySpawns','platforms','trialCheckpoints','eastRangeTrail','eastRangeLoop','northTerraceTrail','northTerraceLoop','westValleyTrail','westValleyLoop','westValleyTrees'])assert.deepEqual(A[k],O[k],k);
 // New obstacles appended, all old height samples and spawn/route
 // positions remain bit-identical.
 assert.deepEqual(A.obstacles,[...O.obstacles,...A.amberCampObstacles]);
 for(let z=-75;z<=75;z+=.5)for(let x=-92;x<=75;x+=.5)assert.equal(A.height(x,z),O.height(x,z));
 const oldMesh=OS.westValleyTerrain().finish(),newMesh=S.westValleyTerrain().finish();assert.equal(newMesh.length,oldMesh.length);
 let colors=0;for(let i=0;i<oldMesh.length;i+=7){
  assert.deepEqual(newMesh.subarray(i,i+3),oldMesh.subarray(i,i+3));
  if(newMesh[i+3]!==oldMesh[i+3]||newMesh[i+4]!==oldMesh[i+4]||newMesh[i+5]!==oldMesh[i+5]){assert(S.amberCampWeight(newMesh[i],newMesh[i+2])>0);colors++;}
 }
 assert(colors>10&&colors<450);
 const oldParts=OS.westValleyParts(),parts=S.westValleyParts();
 for(const [i,p] of parts.parts.entries()){assert.deepEqual(p.trunk.finish(),oldParts.parts[i].trunk.finish());assert.deepEqual(p.crown.finish(),oldParts.parts[i].crown.finish());}
 const meadow=S.meadow(),oldMeadow=OS.meadow();for(let i=0;i<meadow.length;i++)assert.deepEqual(meadow[i].mesh.finish(),oldMeadow[i].mesh.finish());
 console.log('exact heights, old tree and meadow geometry; '+colors+' local camp terrain colour vertices');
}
console.log('PASS Amber camp '+count+' actual hero/rate/pace trips, min HP '+minHp+', trail clearance '+clear.toFixed(3)+', slope '+grade.toFixed(3)+'; genuine collision and floor support; '+camp.length/7+' camp + '+floor.length/7+' floor verts');
