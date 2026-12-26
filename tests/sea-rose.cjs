const A=require(process.argv[2]+'/island.js'),S=require(process.argv[2]+'/scenery.js'),{Game}=require(process.argv[2]+'/play.js'),assert=require('node:assert/strict');
const deco=S.seaRoseScenery().finish();assert(deco.length>0&&deco.length%21===0&&deco.length/7<=1500&&deco.every(Number.isFinite));
let min=Infinity,gradeMax=0,clear=Infinity;
for(let i=1;i<A.seaRoseApproach.length;i++)for(let j=0;j<=32;j++){
 const p=A.seaRoseApproach[i-1],q=A.seaRoseApproach[i],t=j/32,x=p[0]+(q[0]-p[0])*t,z=p[1]+(q[1]-p[1])*t;
 min=Math.min(min,A.height(x,z));
 assert(A.height(x,z)>1.3&&A.radius(x,z)<44);
 for(const [a,b,r] of A.obstacles){clear=Math.min(clear,Math.hypot(x-a,z-b)-r);assert(Math.hypot(x-a,z-b)>r+.32,'route obstruction '+[x,z,a,b,r]);}
 if(j>0){const t0=(j-1)/32,x0=p[0]+(q[0]-p[0])*t0,z0=p[1]+(q[1]-p[1])*t0;gradeMax=Math.max(gradeMax,Math.abs(A.height(x,z)-A.height(x0,z0))/Math.hypot(x-x0,z-z0));}
}
assert(gradeMax<.85,'manageable slope '+gradeMax);
for(const [x,z,r] of A.seaRoseObstacles){
 assert(A.obstacles.some(p=>p[0]===x&&p[1]===z&&p[2]===r));
 for(const p of [...A.crystalPositions,...require(process.argv[2]+'/currency.js').coinPositions])assert(Math.hypot(p.x-x,p.z-z)>r+.5);
}
const road=[[0,23],[-.4,26],[-2,27.8],[-1.85,30.7],[.4,33.8],[.5,37],[-5,38.2],[-8.75,38],[-12.6,35.9],...A.flowerHollowTrail.slice(2,5),[-20,38.3],[-21.5,37],[-22.4,34.8],[-23.8,34.8]];
for(const hz of [20,30,60,120])for(const hero of [0,1])for(const sprint of [false,true]){
 const g=new Game();g.hero=hero;
 const route=[...road,...A.seaRoseApproach.slice(0,-1).reverse(),...A.seaRoseApproach.slice(1),...road.slice(0,-1).reverse(),[0,20]];
 for(const [x,z] of route){g.run=sprint;let ok=false;for(let i=0;i<30*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.255){g.stickX=g.stickY=0;g.run=false;if(!g.air){ok=true;break;}}else{g.stickX=dx/d;g.stickY=dz/d;}g.update(1/hz);}assert(ok,'blocked route '+[g.x,g.z,x,z]);assert(g.hp===5&&!g.shoreRecoveryCount,[g.hp,g.x,g.z,x,z,hero,hz,sprint].join());}
 assert(Math.hypot(g.x,g.z-20)<.3);
}
if(process.argv[3]){
 const old=require(process.argv[3]+'/island.js'),OS=require(process.argv[3]+'/scenery.js');
 assert.deepEqual(A.obstacles.slice(0,-3),old.obstacles);
 for(const k of ['trees','crystalPositions','enemySpawns','platforms','trialCheckpoints'])assert.deepEqual(A[k],old[k],k);
 assert.deepEqual(require(process.argv[2]+'/currency.js').coinPositions,require(process.argv[3]+'/currency.js').coinPositions);
 for(let z=-70;z<=70;z+=.5)for(let x=-70;x<=70;x+=.5)assert.equal(A.height(x,z),old.height(x,z));
 const t=S.terrain().finish(),ot=OS.terrain().finish();assert.equal(t.length,ot.length);let altered=0;for(let i=0;i<t.length;i+=7){assert(t[i]===ot[i]&&t[i+1]===ot[i+1]&&t[i+2]===ot[i+2]);if(t[i+3]!==ot[i+3]||t[i+4]!==ot[i+4]||t[i+5]!==ot[i+5]||t[i+6]!==ot[i+6]){assert(t[i]>=-28&&t[i]<=-19.8&&t[i+2]>=28.7&&t[i+2]<=39.2);altered++;}}assert(altered>0);
 console.log('terrain recolored/occlusion records '+altered);
}
console.log('PASS sea rose: 16 full hero/rate/pace trips, slope '+gradeMax.toFixed(3)+', min height '+min.toFixed(3)+', clearance '+clear.toFixed(3)+', '+deco.length/7+' landmark vertices');
