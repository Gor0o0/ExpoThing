const A=require(process.argv[2]+'/island.js'),{Game}=require(process.argv[2]+'/play.js'),{windstonePassScenery}=require(process.argv[2]+'/scenery.js'),assert=require('node:assert/strict');
const data=windstonePassScenery().finish();assert(data.length%21===0&&data.length/7===780&&data.every(Number.isFinite));
const road=[[-2,22],[-7,20],[-12,19],[-18,16],[-23,13],[-28,10],[-29,7]];
for(let i=1;i<A.windstoneTrail.length;i++)for(let j=0;j<=16;j++){
 const p=A.windstoneTrail[i-1],q=A.windstoneTrail[i],t=j/16,x=p[0]+(q[0]-p[0])*t,z=p[1]+(q[1]-p[1])*t;
 assert(A.height(x,z)>2.35&&A.radius(x,z)<46);
 for(const [a,b,r] of A.obstacles)assert(Math.hypot(x-a,z-b)>r+.32);
}
for(const hz of [20,30,60,120])for(const hero of [0,1])for(const sprint of [false,true]){
 const g=new Game();g.hero=hero;
 const route=[...road,...A.windstoneTrail,...A.windstoneTrail.slice(0,-1).reverse(),...road.slice().reverse(),[0,20]];
 for(const [x,z] of route){g.run=sprint;let ok=false;for(let i=0;i<30*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.4){g.stickX=g.stickY=0;g.run=false;if(!g.air){ok=true;break;}}else{g.stickX=dx/d;g.stickY=dz/d;}g.update(1/hz);}assert(ok,'blocked route '+[g.x,g.z,x,z]);assert(g.hp===5&&!g.shoreRecoveryCount,[g.hp,g.x,g.z,x,z,hero,hz,sprint].join());}
 assert(Math.hypot(g.x,g.z-20)<.45);
}
console.log('PASS natural windstone pass: bounded 780-vertex actual rock aperture, dry corridor, 16 full hero/rate/pace trips without damage or recovery');
