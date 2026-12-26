const dir=process.argv[2];const A=require(dir+'/island.js'),S=require(dir+'/scenery.js'),{Game}=require(dir+'/play.js'),{coinPositions}=require(dir+'/currency.js'),assert=require('node:assert/strict');
const n=A.eastCoveNorthView,s=A.eastCoveSouthView;
for(const p of [...A.crystalPositions,...coinPositions,A.eastHeadland,A.cottageRidge,A.hubPlaza,A.windPuzzle,A.windRuin,A.lookoutApproach].filter(q=>Number.isFinite(q.x+q.z))){
 assert.equal(A.eastCoveCut(p.x,p.z),0,'old mark outside erosion');
 for(const [x,z,r] of A.eastCoveObstacles)assert(Math.hypot(x-p.x,z-p.z)>r+1);
}
for(const [x,z,r] of A.eastCoveObstacles){
 const g=new Game();g.enemies=[];g.x=x-r-.75;g.z=z;g.y=A.height(g.x,g.z);
 for(let i=0;i<20;i++)g.move(Math.PI/2,4.2,.05);
 assert(Math.hypot(g.x-x,g.z-z)>r+.319,'visible shore erratic has physical collision');
}
const mesh=S.eastCoveScenery().finish();assert(mesh.length>0&&mesh.length<25000&&mesh.every(Number.isFinite));
let min=Infinity,max=0;
for(const trail of [A.eastCoveNorthTrail,A.eastCoveSouthTrail])for(let i=1;i<trail.length;i++){
 const a=trail[i-1],b=trail[i];
 for(let j=0;j<=16;j++){let t=j/16,x=a[0]+t*(b[0]-a[0]),z=a[1]+t*(b[1]-a[1]);min=Math.min(min,A.height(x,z));max=Math.max(max,A.height(x,z));assert(A.height(x,z)>.75&&A.radius(x,z)<46);for(const [X,Z,r] of A.obstacles)assert(Math.hypot(x-X,z-Z)>r+.32);}
}

let water=0;
for(let x=38;x<=51.8;x+=.15)for(let z=-17;z<=-7;z+=.15){
 if(A.eastCoveCut(x,z)<=0)continue;
 if(A.height(x,z)<=.12&&A.radius(x,z)<=46)assert.fail('interior water inaccessible to existing recovery');
 if(A.height(x,z)<0)water++;
}
for(let x=46;x<=51;x+=.15)assert(A.height(x,-12)<0,'inlet connects continuously to open water');

for(const hz of [20,30,60,120])for(const hero of [0,1])for(const sprint of [false,true]){
 const g=new Game();g.hero=hero;
 function steer(x,z){
   g.run=sprint;
   const serial=g.shoreRecoveryCount;for(let i=0;i<30*hz;i++){let dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.3&&!g.air){g.stickX=g.stickY=0;g.run=false;assert.equal(serial,g.shoreRecoveryCount);return;}g.stickX=dx/d;g.stickY=dz/d;g.update(1/hz);}
   throw Error('blocked '+[x,z,g.x,g.z,g.hp,g.air]);
 }
 const road=[[0,16],[0,8],[0,0],[8,-8],[13,-11],[16,-11],[20,-11],[24,-14],[29,-12],[31,-9],...A.eastCoveNorthTrail];
 for(const p of road)steer(...p);assert.equal(g.hp,5);
 for(const p of A.eastCoveNorthTrail.slice(2).reverse())steer(...p);
 for(const p of A.eastCoveSouthTrail)steer(...p);
 assert(Math.hypot(g.x-s.x,g.z-s.z)<.35&&g.hp===5);
 for(const p of A.eastCoveSouthTrail.slice().reverse())steer(...p);
 for(const p of road.slice(0,-2).reverse())steer(...p);steer(0,20);
 assert.equal(g.hp,5);

}

// The two dry rim paths border actual ocean, and existing water recovery
// works on the new lowered coastline without changing gameplay code.
assert(water>100);
for(const hz of [20,30,60,120])for(const hero of [0,1]){
 const g=new Game();g.hero=hero;g.enemies=[];g.x=n.x;g.z=n.z;g.y=A.height(g.x,g.z);
 for(let i=0;i<Math.ceil(.7*hz);i++)g.update(1/hz);
 let reached=false;for(const [x,z] of [[44,-7.5],[45,-9.5],[46,-12]]){
  for(let i=0;i<10*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.2)break;g.stickX=dx/d;g.stickY=dz/d;g.update(1/hz);if(g.shoreRecoveryCount){reached=true;break;}}if(reached)break;
 }
 assert.equal(g.shoreRecoveryCount,1);assert(!g.air&&g.hp===5&&A.height(g.x,g.z)>.75&&A.radius(g.x,g.z)<46);
}
console.log('PASS: real east-coast inlet, ocean-connected submerged contour, dry rim route both heroes four rates walk and sprint, true water-contact recovery and unchanged earlier marks');
