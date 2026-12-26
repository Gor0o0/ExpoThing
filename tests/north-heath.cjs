const A=require(process.argv[2]+'/island.js'),{Game}=require(process.argv[2]+'/play.js'),{northHeathScenery,terrain,meadow}=require(process.argv[2]+'/scenery.js'),{coinPositions}=require(process.argv[2]+'/currency.js'),assert=require('node:assert/strict');
const deco=northHeathScenery().finish();assert(deco.length>0&&deco.length%21===0&&deco.length/7<=3180&&deco.every(Number.isFinite));
const road=[[0,16],[0,8],[0,0],[8,-8],[13,-11],[16,-11],[20,-11],[22,-14],[21,-17.5],[21,-21.5],[20.6,-25.5]];
let min=Infinity,gradeMax=0,clear=Infinity;
for(const path of [A.northHeathTrail,A.northHeathReturn])for(let i=1;i<path.length;i++)for(let j=0;j<=32;j++){
 const p=path[i-1],q=path[i],t=j/32,x=p[0]+(q[0]-p[0])*t,z=p[1]+(q[1]-p[1])*t;
 min=Math.min(min,A.height(x,z));
 assert(A.height(x,z)>1.3&&A.radius(x,z)<48);
 for(const [a,b,r] of A.obstacles){clear=Math.min(clear,Math.hypot(x-a,z-b)-r);assert(Math.hypot(x-a,z-b)>r+.32);}
 if(j>0){const t0=(j-1)/32,x0=p[0]+(q[0]-p[0])*t0,z0=p[1]+(q[1]-p[1])*t0;gradeMax=Math.max(gradeMax,Math.abs(A.height(x,z)-A.height(x0,z0))/Math.hypot(x-x0,z-z0));}
}
assert(gradeMax<.85,'manageable slope '+gradeMax);
for(const hz of [20,30,60,120])for(const hero of [0,1])for(const sprint of [false,true]){
 const g=new Game();g.hero=hero;
 const route=[...road,...A.northHeathTrail.slice(1),...A.northHeathReturn.slice(1),...road.slice().reverse(),[0,20]];
 for(const [x,z] of route){g.run=sprint;let ok=false;for(let i=0;i<30*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.40){g.stickX=g.stickY=0;g.run=false;if(!g.air){ok=true;break;}}else{g.stickX=dx/d;g.stickY=dz/d;}g.update(1/hz);}assert(ok,'blocked route '+[g.x,g.z,x,z]);assert(g.hp===5&&!g.shoreRecoveryCount,[g.hp,g.x,g.z,x,z,hero,hz,sprint].join());}
 assert(Math.hypot(g.x,g.z-20)<.45);
}
if(process.argv[3]){
 const old=require(process.argv[3]+'/island.js'),S=require(process.argv[3]+'/scenery.js');
 for(const k of ['obstacles','trees','crystalPositions','enemySpawns','platforms','trialCheckpoints'])assert.deepEqual(A[k],old[k],k);
 assert.deepEqual(coinPositions,require(process.argv[3]+'/currency.js').coinPositions);
 for(let z=-70;z<=70;z+=.5)for(let x=-70;x<=70;x+=.5)assert.equal(A.height(x,z),old.height(x,z));
 const m=meadow(),om=S.meadow();let delta=0;
 for(let i=0;i<m.length;i++){const v=m[i].mesh.finish(),o=om[i].mesh.finish();if(m[i].x!==24||m[i].z!==-40&&m[i].z!==-24)assert.deepEqual(v,o);delta+=(v.length-o.length)/7;}
 console.log('meadow net vertices '+delta);
 const t=terrain(),ot=S.terrain();
 // Underlying terrain is a fixed tiled grid; no altered position.
 const verify=(v,o)=>{assert.equal(v.length,o.length);let altered=0;for(let i=0;i<v.length;i+=7){assert(v[i]===o[i]&&v[i+1]===o[i+1]&&v[i+2]===o[i+2]&&v[i+6]===o[i+6]);if(v[i+3]!==o[i+3]||v[i+4]!==o[i+4]||v[i+5]!==o[i+5]){assert(v[i]>=18.1&&v[i]<=24.2&&v[i+2]>=-37.2&&v[i+2]<=-25.2);altered++;}}return altered;};
 let changed=verify(t.finish(),ot.finish());assert(changed>0);console.log('terrain recolored vertices '+changed);
}
console.log('PASS north heath: open two-path loop; slope '+gradeMax.toFixed(3)+', min height '+min.toFixed(3)+', '+deco.length/7+' heather vertices; 16 full hero/rate/pace trips without damage/recovery, clearance '+clear.toFixed(3));
