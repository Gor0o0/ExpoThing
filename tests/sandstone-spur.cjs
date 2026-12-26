const A=require(process.argv[2]+'/island.js'),{Game}=require(process.argv[2]+'/play.js'),{coinPositions}=require(process.argv[2]+'/currency.js'),assert=require('node:assert/strict');
for(const p of [...A.crystalPositions,...coinPositions,A.mainShrine,A.sentryArena,A.combatTrialSite,A.lookoutApproach,A.ruinLanding,...A.trialCheckpoints])assert.equal(A.sandstoneSpurLift(p.x,p.z),0,'old marks unchanged');
for(const [x,z] of [...A.enemySpawns,...A.obstacles])assert.equal(A.sandstoneSpurLift(x,z),0,'old obstacle/enemy height unchanged');
assert(A.height(A.sandstoneSpurSummit.x,A.sandstoneSpurSummit.z)>6.6);
for(let i=1;i<A.sandstoneSpurTrail.length;i++)for(let j=0;j<=16;j++){
 const p=A.sandstoneSpurTrail[i-1],q=A.sandstoneSpurTrail[i],t=j/16,x=p[0]+(q[0]-p[0])*t,z=p[1]+(q[1]-p[1])*t;
 assert(A.height(x,z)>2.35&&A.radius(x,z)<46);
 for(const [a,b,r] of A.obstacles)assert(Math.hypot(x-a,z-b)>r+.32);
}
for(const hz of [20,30,60,120])for(const hero of [0,1])for(const sprint of [false,true]){
 const g=new Game();g.hero=hero;
 const road=[[0,23],[0,26],[1.3,28.5],[4.5,30],[8,30],[12,31],[16,31.8],[20,32],[24,32]];
 const route=[...road,...A.sandstoneSpurTrail,...A.sandstoneSpurTrail.slice(0,-1).reverse(),...road.slice().reverse(),[0,20]];
 for(const [x,z] of route){g.run=sprint;let ok=false;for(let i=0;i<30*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.4){g.stickX=g.stickY=0;g.run=false;if(!g.air){ok=true;break;}}else{g.stickX=dx/d;g.stickY=dz/d;}g.update(1/hz);}assert(ok,'blocked route '+[g.x,g.z,x,z]);assert(g.hp===5&&!g.shoreRecoveryCount,[g.hp,g.x,g.z,x,z,hero,hz,sprint].join());}
 assert(Math.hypot(g.x,g.z-20)<.45);
}
console.log('PASS southeast sandstone spur: true sandstone shelf height, safe dry shoulder through to summit and return, 16 full hero/rate/pace trips, old marks untouched');
