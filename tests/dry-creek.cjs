const A=require(process.argv[2]+'/island.js'),{Game}=require(process.argv[2]+'/play.js'),{dryCreekScenery}=require(process.argv[2]+'/scenery.js'),{coinPositions}=require(process.argv[2]+'/currency.js'),assert=require('node:assert/strict');
const data=dryCreekScenery().finish();assert(data.length%21===0&&data.length/7<4000&&data.every(Number.isFinite));
const road=[[0,23],[0,26],[1.3,28.5],[4.5,30],[8,30],[12,31],[16,31.8],[20,32],[24,32],[27,30],[29,26],[29,19],[29,14],[29,9],[27,5],[25.35,-.65]];
const crossRoad=[[35.0,-.76],[35,-1.7],[30.65,-1.7],...A.dryCreekCrossing.slice(1),[29.4,6.1]];
for(const p of [...A.crystalPositions,...coinPositions,A.mainShrine,A.sentryArena,A.combatTrialSite,A.lookoutApproach,A.ruinLanding,...A.trialCheckpoints])assert.deepEqual(A.dryCreekProfile(p.x,p.z),{bed:0,bank:0},'old marks unchanged');
for(const [x,z] of [...A.enemySpawns,...A.obstacles.filter(o=>!A.dryCreekObstacles.includes(o))])assert.deepEqual(A.dryCreekProfile(x,z),{bed:0,bank:0},'old obstacle/enemy height unchanged');
for(const path of [A.dryCreekTrail,A.dryCreekCrossing])for(let i=1;i<path.length;i++)for(let j=0;j<=16;j++){
 const p=path[i-1],q=path[i],t=j/16,x=p[0]+(q[0]-p[0])*t,z=p[1]+(q[1]-p[1])*t;
 assert(A.height(x,z)>=1.18&&A.radius(x,z)<46);
 for(const [a,b,r] of A.obstacles)assert(Math.hypot(x-a,z-b)>r+.32);
}
for(const hz of [20,30,60,120])for(const hero of [0,1])for(const sprint of [false,true]){
 const g=new Game();g.hero=hero;
 const route=[...road,...A.dryCreekTrail.slice(1),...crossRoad.slice(1),[29,9],...road.slice(0,-3).reverse(),[0,20]];
 for(const [x,z] of route){g.run=sprint;let ok=false;for(let i=0;i<30*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.40){g.stickX=g.stickY=0;g.run=false;if(!g.air){ok=true;break;}}else{g.stickX=dx/d;g.stickY=dz/d;}g.update(1/hz);}assert(ok,'blocked route '+[g.x,g.z,x,z]);assert(g.hp===5&&!g.shoreRecoveryCount,[g.hp,g.x,g.z,x,z,hero,hz,sprint].join());}
 assert(Math.hypot(g.x,g.z-20)<.45);
}
console.log('PASS dry seasonal creek: true winding cut and banks, two dry mouths and transverse crossing, '+data.length/7+' pebble/rock vertices, 16 full hero/rate/pace trips without damage or recovery, old marks unchanged');
