const A=require(process.argv[2]+'/island.js'),{Game}=require(process.argv[2]+'/play.js'),{limestoneNeedleScenery}=require(process.argv[2]+'/scenery.js'),{coinPositions}=require(process.argv[2]+'/currency.js'),assert=require('node:assert/strict');
const data=limestoneNeedleScenery().finish();assert(data.length%21===0&&data.length/7<2300&&data.every(Number.isFinite));
const road=[[0,16],[0,8],[0,0],[8,-8],[13,-11],[16,-11],[20,-11],[24,-14]];
for(const p of [...A.crystalPositions,...coinPositions,A.mainShrine,A.sentryArena,A.combatTrialSite,A.lookoutApproach,A.ruinLanding,A.ridgeApproach,A.eastHeadland,A.eastCoveNorthView,A.eastCoveSouthView,...A.trialCheckpoints])for(const [x,z,r] of A.limestoneNeedleObstacles)assert(Math.hypot(p.x-x,p.z-z)>r+1);
for(const [x,z,r] of A.limestoneNeedleObstacles){
 const g=new Game();g.enemies=[];g.x=x-r-.75;g.z=z;g.y=A.height(g.x,g.z);
 for(let i=0;i<20;i++)g.move(Math.PI/2,4.2,.05);
 assert(Math.hypot(g.x-x,g.z-z)>r+.319,'visible needles have matching collision');
}
let min=Infinity,gradeMax=0,clear=Infinity;
for(const path of [A.limestoneNeedleTrail,A.limestoneNeedleReturn])for(let i=1;i<path.length;i++)for(let j=0;j<=32;j++){
 const p=path[i-1],q=path[i],t=j/32,x=p[0]+(q[0]-p[0])*t,z=p[1]+(q[1]-p[1])*t;
 min=Math.min(min,A.height(x,z));
 assert(A.height(x,z)>1.0&&A.radius(x,z)<49);
 for(const [a,b,r] of A.obstacles){clear=Math.min(clear,Math.hypot(x-a,z-b)-r);assert(Math.hypot(x-a,z-b)>r+.32);}
 if(j>0){const t0=(j-1)/32,x0=p[0]+(q[0]-p[0])*t0,z0=p[1]+(q[1]-p[1])*t0;gradeMax=Math.max(gradeMax,Math.abs(A.height(x,z)-A.height(x0,z0))/Math.hypot(x-x0,z-z0));}
}
assert(gradeMax<.85,'continuous graded route has manageable slope '+gradeMax);
for(const hz of [20,30,60,120])for(const hero of [0,1])for(const sprint of [false,true]){
 const g=new Game();g.hero=hero;
 const route=[...road,...A.cottageTrail,...A.coveLinkTrail.slice(1,4),...A.limestoneNeedleTrail,...A.limestoneNeedleReturn.slice(1),...A.coveLinkTrail.slice(0,-1).reverse(),...A.cottageTrail.slice(0,-1).reverse(),...road.slice().reverse(),[0,20]];
 for(const [x,z] of route){g.run=sprint;let ok=false;for(let i=0;i<30*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.40){g.stickX=g.stickY=0;g.run=false;if(!g.air){ok=true;break;}}else{g.stickX=dx/d;g.stickY=dz/d;}g.update(1/hz);}assert(ok,'blocked route '+[g.x,g.z,x,z]);assert(g.hp===5&&!g.shoreRecoveryCount,[g.hp,g.x,g.z,x,z,hero,hz,sprint].join());}
 assert(Math.hypot(g.x,g.z-20)<.45);
}
console.log('PASS limestone needles: natural coastal contour from old cottage path to cove; slope '+gradeMax.toFixed(3)+', min height '+min.toFixed(3)+', '+data.length/7+' stone/scenery vertices; 16 full hero/rate/pace trips without damage/recovery, clearance '+clear.toFixed(3));
