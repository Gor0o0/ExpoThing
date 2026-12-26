const dir=process.argv[2];const A=require(dir+'/island.js'),S=require(dir+'/scenery.js'),T=require(dir+'/travel.js'),{MAIN_CRYSTALS}=require(dir+'/objective.js'),{Game}=require(dir+'/play.js'),assert=require('node:assert/strict');
const [c0,c1,c3]=MAIN_CRYSTALS.map(i=>A.crystalPositions[i]),gate=A.hubTravelGate,exit=A.isletTravelGate;
for(const [x,z,r] of A.travelHamletObstacles){
 assert(A.travelObstacles.includes(A.travelHamletObstacles.find(p=>p[0]===x&&p[1]===z))&&A.obstacles.some(p=>p[0]===x&&p[1]===z&&p[2]===r));
 assert(Math.abs(x)-r>2.32,'central reserved apron untouched');
 for(const p of [exit,A.travelCrystal,{x:-2,z:61.8},{x:2,z:61.8},T.travelArrival('islet')])assert(Math.hypot(p.x-x,p.z-z)>r+.55);
 const g=new Game();g.enemies=[];g.travelZone='islet';g.x=x-Math.sign(x)*(r+.65);g.z=z;g.y=A.height(g.x,g.z);
 for(let i=0;i<20;i++)g.move(Math.sign(x)*Math.PI/2,4.2,.05);
 assert(Math.hypot(g.x-x,g.z-z)>r+.319,'visible cottage has physical collision');
}
const mesh=S.travelHamletScenery().finish();assert(mesh.length>0&&mesh.length<14000&&mesh.every(Number.isFinite));
for(let x=-2;x<=2;x+=.25)for(let z=60;z<=63;z+=.25){
 assert(A.travelIsletDry(x,z));assert(A.travelHamletObstacles.every(([X,Z,r])=>Math.hypot(x-X,z-Z)>r+.32));
}
for(const hz of [20,30,60,120])for(const hero of [0,1]){
 const g=new Game();g.hero=hero;
 function steer(x,z,run=true){
  g.run=run;const serial=g.shoreRecoveryCount;for(let i=0;i<25*hz;i++){let dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.3&&!g.air){g.stickX=g.stickY=0;g.run=false;assert.equal(g.shoreRecoveryCount,serial);return;}g.stickX=dx/d;g.stickY=dz/d;g.update(1/hz);}
  throw Error('blocked '+[x,z,g.x,g.z,g.hp,g.air]);
 }
 const wait=n=>{for(let i=0;i<Math.ceil(n*hz);i++)g.update(1/hz)};
 for(const [x,z] of [[c0.x,17],[c0.x,c0.z],[6,10],[0,10],[c1.x,c1.z],[0,7],[7,7],[13,8],[c3.x,c3.z],[12,6],[8,0],[0,-5],[0,-15],[0,-18.5]])steer(x,z);
 assert(g.mainCount===3&&g.hp===5&&g.finishMain());
 for(const [x,z] of [[0,-15],[0,-5],[8,0],[8,12],[5,18],[0,22],[-2.6,25.6],[gate.x,gate.z]])steer(x,z);
 assert(g.travel()&&g.travelZone==='islet');
 // Shared inward approaches remain usable when actual vane fixtures
 // occupy ±2,61.8. Do not walk through their reserved physical centers.
 for(const [x,z] of [[0,60.7],[-1.25,61.8],[0,61.8],[1.25,61.8],[0,61.8],[A.travelCrystal.x,A.travelCrystal.z],[0,61.0],[exit.x,exit.z]])steer(x,z,false);
 wait(.9);assert(g.travel()&&g.travelZone==='mainland'&&g.collected&T.travelCrystalBit&&g.hp===5);

}

console.log('PASS: existing portal, genuine hamlet collision, unobstructed central apron and both vane approaches, full main unlock to islet crystal and return with both heroes at four rates');
