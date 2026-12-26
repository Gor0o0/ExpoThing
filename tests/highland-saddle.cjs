const A=require(process.argv[2]+'/island.js'),{Game}=require(process.argv[2]+'/play.js'),{saddleMeadowScenery}=require(process.argv[2]+'/scenery.js'),{coinPositions}=require(process.argv[2]+'/currency.js'),assert=require('node:assert/strict');
const data=saddleMeadowScenery().finish();assert(data.length%21===0&&data.length/7<600&&data.every(Number.isFinite));
const road=[[-2,22],[-7,20],[-12,19],[-18,16],[-23,13],[-28,10],[-29,7],[-28.8,2],[-28,-.5],[-28.5,-3.8],[-27.2,-6.05],[-26,-6.15],[-24.8,-6.1]];
for(const p of [...A.crystalPositions,...coinPositions,A.mainShrine,A.sentryArena,A.combatTrialSite,A.lookoutApproach,A.ruinLanding,A.ridgeApproach,...A.trialCheckpoints])assert.equal(A.highlandSaddleLift(p.x,p.z),0,'old marks unchanged');
for(const [x,z] of [...A.enemySpawns,...A.obstacles])assert.equal(A.highlandSaddleLift(x,z),0,'old obstacle/enemy height unchanged');
assert(A.highlandSaddleLift(-22.45,-12.6)>1.65&&A.height(-22.45,-12.6)>6.6);
for(const path of [A.saddleSouthRoad,A.saddleNorthRoad,A.saddleEastRoad])for(let i=1;i<path.length;i++)for(let j=0;j<=16;j++){
 const p=path[i-1],q=path[i],t=j/16,x=p[0]+(q[0]-p[0])*t,z=p[1]+(q[1]-p[1])*t;
 assert(A.height(x,z)>=3.1&&A.radius(x,z)<46);
 for(const [a,b,r] of A.obstacles)assert(Math.hypot(x-a,z-b)>r+.32);
}
for(const hz of [20,30,60,120])for(const hero of [0,1])for(const sprint of [false,true]){
 const g=new Game();g.hero=hero;
 const route=[...road,...A.saddleSouthRoad.slice(1),...A.saddleNorthRoad.slice(1),...A.saddleNorthRoad.slice(0,-1).reverse(),...A.saddleEastRoad.slice(1),...A.saddleEastRoad.slice(0,-1).reverse(),...A.saddleSouthRoad.slice(0,-1).reverse(),...road.slice(0,-1).reverse(),[0,20]];
 for(const [x,z] of route){g.run=sprint;let ok=false;for(let i=0;i<30*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.40){g.stickX=g.stickY=0;g.run=false;if(!g.air){ok=true;break;}}else{g.stickX=dx/d;g.stickY=dz/d;}g.update(1/hz);}assert(ok,'blocked route '+[g.x,g.z,x,z]);assert(g.hp===5&&!g.shoreRecoveryCount,[g.hp,g.x,g.z,x,z,hero,hz,sprint].join());}
 assert(Math.hypot(g.x,g.z-20)<.45);
}
console.log('PASS west highland saddle: three linked dry routes between village, mill and windwheel trail; '+data.length/7+' seedhead vertices only; 16 full hero/rate/pace trips without damage or recovery, old marks unchanged');
