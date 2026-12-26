const assert=require('node:assert/strict');
const dir=process.argv[2];
const A=require(dir+'/island.js'),S=require(dir+'/scenery.js'),{Game}=require(dir+'/play.js'),{coinPositions}=require(dir+'/currency.js');
for(const p of [...A.crystalPositions,...coinPositions])assert.equal(A.flowerHollowWeight(p.x,p.z),0,'preserved collectible height');
for(const [x,z] of [...A.enemySpawns,...A.obstacles,...A.observationReturnTrail])assert.equal(A.flowerHollowWeight(x,z),0,'preserved earlier route/obstacle position');
assert(A.flowerHollowWeight(A.flowerHollowCenter.x,A.flowerHollowCenter.z)>.98);
assert(S.flowerHollowScenery().finish().length/7>300&&S.flowerHollowScenery().finish().length/7<2000);
for(let i=1;i<A.flowerHollowTrail.length;i++)for(let j=0;j<=16;j++){
 const p=A.flowerHollowTrail[i-1],q=A.flowerHollowTrail[i],t=j/16,x=p[0]+(q[0]-p[0])*t,z=p[1]+(q[1]-p[1])*t;
 assert(A.height(x,z)>3.6&&A.radius(x,z)<44);
 for(const [a,b,r] of A.obstacles)assert(Math.hypot(x-a,z-b)>r+.32);
}
for(const hz of [20,30,60,120])for(const hero of [0,1])for(const sprint of [false,true]){
 const g=new Game();g.hero=hero;
 const road=[[0,23],[-.4,26],[-2,27.8],[-1.85,30.7],[.4,33.8],[.5,37],[-5,38.2],[-8.75,38.0],[-12.6,35.9]];
 const route=[...road,...A.flowerHollowTrail.slice(2,-1),...A.flowerHollowTrail.slice(1,-2).reverse(),...road.slice(0,-1).reverse(),[0,20]];
 for(const [x,z] of route){g.run=sprint;let ok=false;for(let i=0;i<30*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.255&&!g.air){ok=true;break;}g.stickX=dx/d;g.stickY=dz/d;g.update(1/hz);}assert(ok,'blocked route '+[g.x,g.z,x,z]);assert(g.hp===5&&!g.shoreRecoveryCount, [g.hp,g.shoreRecoveryCount,g.x,g.z,x,z,hz,hero,sprint].join());}
 assert(Math.hypot(g.x,g.z-20)<.3);
}
console.log('PASS natural flower hollow: true terrain depression, old landmarks unchanged, dry trail and 16 full hero/rate/pace trips without damage or sea recovery');
