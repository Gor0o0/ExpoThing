const A=require(process.argv[2]+'/island.js'),S=require(process.argv[2]+'/scenery.js'),{Game}=require(process.argv[2]+'/play.js'),{coinPositions}=require(process.argv[2]+'/currency.js'),assert=require('node:assert/strict');
for(const p of [...A.crystalPositions,...coinPositions,A.mainShrine,A.sentryArena,A.combatTrialSite])for(const [x,z,r] of A.forestObstacles)assert(Math.hypot(p.x-x,p.z-z)>r+1);
for(let i=1;i<A.forestTrail.length;i++)for(let j=0;j<=16;j++){
 const p=A.forestTrail[i-1],q=A.forestTrail[i],t=j/16,x=p[0]+(q[0]-p[0])*t,z=p[1]+(q[1]-p[1])*t;
 assert(A.height(x,z)>.75&&A.radius(x,z)<44);
 for(const [a,b,r] of A.obstacles)assert(Math.hypot(x-a,z-b)>r+.32,'trail obstruction '+[x,z,a,b,r]);
}
const forest=S.forestParts(),mesh=forest.parts.flatMap(p=>[p.trunk.finish(),p.crown.finish()]).concat([forest.undergrowth.finish()]);
const vertices=mesh.reduce((n,m)=>n+m.length/7,0);
assert(vertices<14000&&forest.parts.length===A.forestTrees.length&&mesh.every(m=>m.length%21===0&&m.every(Number.isFinite)));
const {trunks,crowns}=S.village();for(const [i,p] of forest.parts.entries()){
 const t=trunks[trunks.length-A.westValleyObstacles.length-A.coastalPineObstacles.length-forest.parts.length+i],c=crowns[crowns.length-A.westValleyObstacles.length-A.coastalPineObstacles.length-forest.parts.length+i];
 assert.equal(t.x,p.x);assert.equal(c.z,p.z);assert.equal(t.s,c.s);
}
for(const [x,z,r] of A.forestObstacles){const g=new Game();g.enemies=[];g.x=x-r-.75;g.z=z;g.y=A.height(g.x,g.z);for(let i=0;i<20;i++)g.move(Math.PI/2,4.2,.05);assert(Math.hypot(g.x-x,g.z-z)>r+.319);}
for(const hz of [20,30,60,120])for(const hero of [0,1])for(const sprint of [false,true]){
 const g=new Game();g.hero=hero;
 const road=[[0,16],[0,8],[0,0],[0,-5],[0,-15],[-5,-16],[-8,-19],[-13,-22],...A.elderGroveTrail.slice(1,4)];
 const route=[...road,...A.forestTrail.slice(1),...A.elderGroveTrail.slice(5),...road.slice(0,7).reverse(),[0,20]];
 for(const [x,z] of route){g.run=sprint;let ok=false;for(let i=0;i<30*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.255&&!g.air){ok=true;break;}g.stickX=dx/d;g.stickY=dz/d;g.update(1/hz);}assert(ok,'blocked route '+[g.x,g.z,x,z]);assert(g.hp===5&&!g.shoreRecoveryCount,[g.hp,g.x,g.z,x,z,hero,hz,sprint].join());}
 assert(Math.hypot(g.x,g.z-20)<.3);
}
console.log('PASS deep woodland: new trunk collision, old objectives clear, open loop, 16 full hero/rate/pace trips; added vertices '+vertices+'');
