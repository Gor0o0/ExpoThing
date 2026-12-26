const A=require(process.argv[2]+'/island.js'),S=require(process.argv[2]+'/scenery.js'),{Game}=require(process.argv[2]+'/play.js'),assert=require('node:assert/strict');
const deco=S.forestLinkScenery().finish();assert(deco.length>0&&deco.length%21===0&&deco.length/7<=1386&&deco.every(Number.isFinite));
const road=[[0,16],[0,8],[0,0],[0,-5],[0,-15],[-5,-16],[-8,-19],[-13,-22],...A.elderGroveTrail.slice(1,4)];
let min=Infinity,gradeMax=0,clear=Infinity;
for(const path of [A.forestLinkNorth,A.forestLinkSouth])for(let i=1;i<path.length;i++)for(let j=0;j<=32;j++){
 const p=path[i-1],q=path[i],t=j/32,x=p[0]+(q[0]-p[0])*t,z=p[1]+(q[1]-p[1])*t;
 min=Math.min(min,A.height(x,z));
 assert(A.height(x,z)>1.3&&A.radius(x,z)<44);
 for(const [a,b,r] of A.obstacles){clear=Math.min(clear,Math.hypot(x-a,z-b)-r);assert(Math.hypot(x-a,z-b)>r+.32,'route obstruction '+[x,z,a,b,r]);}
 if(j>0){const t0=(j-1)/32,x0=p[0]+(q[0]-p[0])*t0,z0=p[1]+(q[1]-p[1])*t0;gradeMax=Math.max(gradeMax,Math.abs(A.height(x,z)-A.height(x0,z0))/Math.hypot(x-x0,z-z0));}
}
assert(gradeMax<.85,'manageable slope '+gradeMax);
for(const hz of [20,30,60,120])for(const hero of [0,1])for(const sprint of [false,true]){
 const g=new Game();g.hero=hero;
 const route=[...road,...A.forestTrail.slice(1,2),...A.forestLinkNorth.slice(1),...A.northArchTrail.slice(6),...A.northArchTrail.slice(4,-1).reverse(),...A.forestLinkSouth.slice(0,-1).reverse(),...road.slice().reverse(),[0,20]];
 for(const [x,z] of route){g.run=sprint;let ok=false;for(let i=0;i<30*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.40){g.stickX=g.stickY=0;g.run=false;if(!g.air){ok=true;break;}}else{g.stickX=dx/d;g.stickY=dz/d;}g.update(1/hz);}assert(ok,'blocked route '+[g.x,g.z,x,z]);assert(g.hp===5&&!g.shoreRecoveryCount,[g.hp,g.x,g.z,x,z,hero,hz,sprint].join());}
 assert(Math.hypot(g.x,g.z-20)<.45);
}
if(process.argv[3]){
 const old=require(process.argv[3]+'/island.js'),OS=require(process.argv[3]+'/scenery.js');
 for(const k of ['obstacles','trees','crystalPositions','enemySpawns','platforms','trialCheckpoints'])assert.deepEqual(A[k],old[k],k);
 assert.deepEqual(require(process.argv[2]+'/currency.js').coinPositions,require(process.argv[3]+'/currency.js').coinPositions);
 for(let z=-70;z<=70;z+=.5)for(let x=-70;x<=70;x+=.5)assert.equal(A.height(x,z),old.height(x,z));
 const m=S.meadow(),om=OS.meadow();let delta=0;
 for(let i=0;i<m.length;i++){const v=m[i].mesh.finish(),o=om[i].mesh.finish();if(m[i].x!==-24&&m[i].x!==-8||m[i].z!==-40&&m[i].z!==-24)assert.deepEqual(v,o);delta+=(v.length-o.length)/7;}
 const t=S.terrain().finish(),ot=OS.terrain().finish();assert.equal(t.length,ot.length);let altered=0;for(let i=0;i<t.length;i+=7){assert(t[i]===ot[i]&&t[i+1]===ot[i+1]&&t[i+2]===ot[i+2]&&t[i+6]===ot[i+6]);if(t[i+3]!==ot[i+3]||t[i+4]!==ot[i+4]||t[i+5]!==ot[i+5]){assert(t[i]>=-20.1&&t[i]<=-12.25&&t[i+2]>=-32.1&&t[i+2]<=-26.2);altered++;}}assert(altered>0);
 console.log('meadow vertices '+delta+', terrain recolored vertices '+altered);
}
console.log('PASS forest link: 16 full hero/rate/pace trips to arch and back without damage/recovery, slope '+gradeMax.toFixed(3)+', min height '+min.toFixed(3)+', clearance '+clear.toFixed(3)+', '+deco.length/7+' slate vertices');
