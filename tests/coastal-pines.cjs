const A=require(process.argv[2]+'/island.js'),S=require(process.argv[2]+'/scenery.js'),{Game}=require(process.argv[2]+'/play.js'),{coinPositions}=require(process.argv[2]+'/currency.js'),assert=require('node:assert/strict');
for(const p of [...A.crystalPositions,...coinPositions,A.mainShrine,A.sentryArena,A.combatTrialSite])for(const [x,z,r] of A.coastalPineObstacles)assert(Math.hypot(p.x-x,p.z-z)>r+1);
let min=Infinity,grade=0,clear=Infinity;
for(const path of [A.coastalPineTrail,A.coastalPineReturn])for(let i=1;i<path.length;i++)for(let j=0;j<=32;j++){
 const p=path[i-1],q=path[i],t=j/32,x=p[0]+(q[0]-p[0])*t,z=p[1]+(q[1]-p[1])*t;
 min=Math.min(min,A.height(x,z));assert(A.height(x,z)>.75&&A.radius(x,z)<46);
 for(const [a,b,r] of A.obstacles){clear=Math.min(clear,Math.hypot(x-a,z-b)-r);assert(Math.hypot(x-a,z-b)>r+.32,'trail obstruction '+[x,z,a,b,r]);}
 if(j){const u=(j-1)/32,X=p[0]+(q[0]-p[0])*u,Z=p[1]+(q[1]-p[1])*u;grade=Math.max(grade,Math.abs(A.height(x,z)-A.height(X,Z))/Math.hypot(x-X,z-Z));}
}
assert(grade<.85);
const forest=S.coastalPineParts(),mesh=forest.parts.flatMap(p=>[p.trunk.finish(),p.crown.finish()]).concat([forest.scrub.finish()]);
const vertices=mesh.reduce((n,m)=>n+m.length/7,0);
assert(vertices<8500&&forest.parts.length===A.coastalPines.length&&mesh.every(m=>m.length%21===0&&m.every(Number.isFinite)));
const {trunks,crowns}=S.village();for(const [i,p] of forest.parts.entries()){
 const t=trunks[trunks.length-A.westValleyObstacles.length-forest.parts.length+i],c=crowns[crowns.length-A.westValleyObstacles.length-forest.parts.length+i];
 assert.equal(t.x,p.x);assert.equal(c.z,p.z);assert.equal(t.s,c.s);
}
for(const [x,z,r] of A.coastalPineObstacles){const g=new Game();g.enemies=[];g.x=x-r-.75;g.z=z;g.y=A.height(g.x,g.z);for(let i=0;i<20;i++)g.move(Math.PI/2,4.2,.05);assert(Math.hypot(g.x-x,g.z-z)>r+.319);}
for(const hz of [20,30,60,120])for(const hero of [0,1])for(const sprint of [false,true]){
 const g=new Game();g.hero=hero;
 const road=[[-2,22],[-7,20],[-12,19],[-18,16],[-23,13],[-28,10],[-29,7],[-28.8,2],[-28,-.5],[-28.5,-3.8],[-27.2,-6.05],[-26,-6.15],[-24.8,-6.1],...A.saddleSouthRoad.slice(1),...A.saddleNorthRoad.slice(1),A.coastalPineTrail[0]];
 const route=[...road,...A.coastalPineTrail.slice(1),...A.coastalPineReturn.slice(1),...A.coastalPineTrail.slice(0,3).reverse(),...road.slice(0,-1).reverse(),[0,20]];
 for(const [x,z] of route){g.run=sprint;let ok=false;for(let i=0;i<30*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.40){g.stickX=g.stickY=0;g.run=false;if(!g.air){ok=true;break;}}else{g.stickX=dx/d;g.stickY=dz/d;}g.update(1/hz);}assert(ok,'blocked route '+[g.x,g.z,x,z]);assert(g.hp===5&&!g.shoreRecoveryCount,[g.hp,g.x,g.z,x,z,hero,hz,sprint].join());}
 assert(Math.hypot(g.x,g.z-20)<.45);
}
console.log('PASS coastal pine woodland: new trunk collision, old objectives clear, open loop, 16 full hero/rate/pace trips; added vertices '+vertices+', min height '+min.toFixed(3)+', slope '+grade.toFixed(3)+', route clearance '+clear.toFixed(3));
