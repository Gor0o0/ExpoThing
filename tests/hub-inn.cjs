const dir=process.argv[2];const A=require(dir+'/island.js'),S=require(dir+'/scenery.js'),{Game}=require(dir+'/play.js'),{LEIA}=require(dir+'/observation.js'),{coinPositions}=require(dir+'/currency.js'),assert=require('node:assert/strict');
const p=A.hubInnApproach;
for(const q of [...A.crystalPositions,...coinPositions,A.hubPlaza,A.hubApproach,A.hubTravelGate,LEIA,A.traversalTrial,...A.trialCheckpoints,A.wayfarerShelter]){
 for(const [x,z,r] of A.hubInnObstacles)assert(Math.hypot(x-q.x,z-q.z)>r+.65,'old object/interaction remains clear');
}
for(const q of coinPositions)for(const [x,z,r] of A.hubInnObstacles)assert(Math.hypot(x-q.x,z-q.z)>r+1);
for(const [x,z] of A.hubInnTrail)for(const [X,Z,r] of A.obstacles)assert(Math.hypot(x-X,z-Z)>r+.32);
for(const [x,z,r] of [...A.hubInnPosts,...A.hubInnBenchObstacles,...A.hubInnBody]){
 const g=new Game();g.enemies=[];g.x=x-r-.75;g.z=z;g.y=A.height(g.x,g.z);
 for(let i=0;i<20;i++)g.move(Math.PI/2,4.2,.05);
 assert(Math.hypot(g.x-x,g.z-z)>r+.319,'visible furniture/masonry has physical collision');
}
const mesh=S.hubInnMesh().finish(),floor=S.hubInnFloor().finish();
assert(mesh.length>0&&mesh.length<35000&&mesh.every(Number.isFinite));
assert(floor.length>0&&floor.length<5000&&floor.every(Number.isFinite));
let lo=99,hi=0;
for(let i=0;i<floor.length;i+=21)for(let j=0;j<=4;j++)for(let k=0;k<=4-j;k++){
 const u=j/4,v=k/4,w=1-u-v,x=floor[i]*u+floor[i+7]*v+floor[i+14]*w,y=floor[i+1]*u+floor[i+8]*v+floor[i+15]*w,z=floor[i+2]*u+floor[i+9]*v+floor[i+16]*w;
 lo=Math.min(lo,y-A.height(x,z));hi=Math.max(hi,y-A.height(x,z));
}
assert(lo>.035&&hi<.18);
for(const hz of [20,30,60,120])for(const hero of [0,1])for(const sprint of [false,true]){
 const g=new Game();g.hero=hero;
 function steer(x,z){
   g.run=sprint;
   for(let i=0;i<20*hz;i++){let dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.3&&!g.air){g.stickX=g.stickY=0;g.run=false;return;}g.stickX=dx/d;g.stickY=dz/d;g.update(1/hz);}
   throw Error('blocked '+[x,z,g.x,g.z,g.hp,g.air]);
 }
 const road=[...A.hubInnTrail,p.x===A.hubInnTrail[A.hubInnTrail.length-1][0]?[2.70,p.z]:[p.x,p.z],[2.72,p.z]];
 for(const q of road)steer(...q);
 assert(Math.hypot(g.x-2.72,g.z-p.z)<.35&&g.hp===5);
 for(const q of road.slice().reverse())steer(...q);
 steer(0,20);
 assert(g.hp===5);

}

console.log('PASS: actual hub inn open porch access and return both heroes 20–120fps walk/run, old interaction and coin clearance, genuine masonry/furniture collision, finite terrain-conforming paving');
