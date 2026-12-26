const A=require(process.argv[2]+'/island.js'),S=require(process.argv[2]+'/scenery.js'),{Game}=require(process.argv[2]+'/play.js'),{coinPositions}=require(process.argv[2]+'/currency.js'),assert=require('node:assert/strict');
const road=[[0,16],[0,8],[0,0],[8,-8],[13,-11],[16,-11],[20,-11],[22,-14],[21,-17.5],[21,-21.5],[20.6,-25.5]];
let min=Infinity,gradeMax=0,clear=Infinity;
for(const path of [A.northCapeTrail,A.northCapeReturn])for(let i=1;i<path.length;i++)for(let j=0;j<=32;j++){
 const p=path[i-1],q=path[i],t=j/32,x=p[0]+(q[0]-p[0])*t,z=p[1]+(q[1]-p[1])*t;
 min=Math.min(min,A.height(x,z));
 assert(A.height(x,z)>2.35&&A.radius(x,z)<48);
 for(const [a,b,r] of A.obstacles){clear=Math.min(clear,Math.hypot(x-a,z-b)-r);assert(Math.hypot(x-a,z-b)>r+.32);}
 if(j>0){const t0=(j-1)/32,x0=p[0]+(q[0]-p[0])*t0,z0=p[1]+(q[1]-p[1])*t0;gradeMax=Math.max(gradeMax,Math.abs(A.height(x,z)-A.height(x0,z0))/Math.hypot(x-x0,z-z0));}
}
assert(gradeMax<.85,'manageable slope '+gradeMax);
assert(A.height(A.northCapeVista.x,A.northCapeVista.z)>5.8&&A.northCapeLift(A.northCapeVista.x,A.northCapeVista.z)>4.65);
for(const p of [...coinPositions,...A.crystalPositions])assert.equal(A.northCapeLift(p.x,p.z),0,'preserved collectible height');
for(const [x,z] of [...A.enemySpawns,...A.obstacles,...A.northHeathTrail,...A.northHeathReturn])assert.equal(A.northCapeLift(x,z),0,'preserved earlier route/obstacle position');
for(const hz of [20,30,60,120])for(const hero of [0,1])for(const sprint of [false,true]){
 const g=new Game();g.hero=hero;
 const route=[...road,...A.northHeathTrail.slice(1),...A.northCapeTrail.slice(1),...A.northCapeReturn.slice(1),...A.northHeathReturn.slice(1),...road.slice().reverse(),[0,20]];
 for(const [x,z] of route){g.run=sprint;let ok=false;for(let i=0;i<30*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.40){g.stickX=g.stickY=0;g.run=false;if(!g.air){ok=true;break;}}else{g.stickX=dx/d;g.stickY=dz/d;}g.update(1/hz);}assert(ok,'blocked route '+[g.x,g.z,x,z]);assert(g.hp===5&&!g.shoreRecoveryCount,[g.hp,g.x,g.z,x,z,hero,hz,sprint].join());}
 assert(Math.hypot(g.x,g.z-20)<.45);
}
if(process.argv[3]){
 const old=require(process.argv[3]+'/island.js'),OS=require(process.argv[3]+'/scenery.js');
 for(const k of ['obstacles','trees','crystalPositions','enemySpawns','platforms','trialCheckpoints'])assert.deepEqual(A[k],old[k],k);
 assert.deepEqual(coinPositions,require(process.argv[3]+'/currency.js').coinPositions);
 let changed=0,addedDry=0,peak=0;for(let z=-70;z<=70;z+=.5)for(let x=-70;x<=70;x+=.5){const h=A.height(x,z),o=old.height(x,z),n=A.northCapeLift(x,z);assert.equal(h,o+n);if(n>0){assert(x>24.05&&x<33.35&&z< -33.2&&z> -41.15);changed++;peak=Math.max(peak,n);if(o<=.12&&h>.12)addedDry++;}}
 assert(changed>100&&peak>4.65);
 const m=S.meadow(),om=OS.meadow();let delta=0;for(let i=0;i<m.length;i++){const v=m[i].mesh.finish(),o=om[i].mesh.finish();if((m[i].x!==24&&m[i].x!==40)||m[i].z!==-40)assert.deepEqual(v,o);delta+=(v.length-o.length)/7;}
 const t=S.terrain().finish(),ot=OS.terrain().finish();assert(t.every(Number.isFinite)&&t.length%21===0);assert((t.length-ot.length)/7<350);
 console.log('height fields changed '+changed+', new dry sample points '+addedDry+', crest uplift '+peak.toFixed(3)+', delta terrain vertices '+(t.length-ot.length)/7+', meadow net vertices '+delta);
}
console.log('PASS north cape: 16 full hero/rate/pace trips, slope '+gradeMax.toFixed(3)+', min height '+min.toFixed(3)+', clearance '+clear.toFixed(3)+', summit '+A.height(A.northCapeVista.x,A.northCapeVista.z).toFixed(3));
