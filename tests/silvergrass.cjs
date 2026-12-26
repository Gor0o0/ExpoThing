const assert=require('node:assert/strict');
const A=require(process.argv[2]+'/island.js'),S=require(process.argv[2]+'/scenery.js'),{Game}=require(process.argv[2]+'/play.js');
const road=[[0,16],[0,8],[0,0],[0,-5],[0,-15],[-5,-16],[-8,-19],[-11.75,-19],[-13.6,-17.35]];
const walk=A.silvergrassWalk;
const route=[...road,...walk.slice(4).reverse(),...walk.slice(1,7),...road.slice(0,-1).reverse(),[0,20]];
let clear=Infinity,slope=0,low=Infinity;
for(let i=1;i<walk.length;i++)for(let j=0;j<=32;j++){
 const t=j/32,[a,b]=walk[i-1],[c,d]=walk[i],x=a+(c-a)*t,z=b+(d-b)*t;
 low=Math.min(low,A.height(x,z));assert(A.height(x,z)>2.6);
 for(const [X,Z,r] of A.obstacles){clear=Math.min(clear,Math.hypot(X-x,Z-z)-r);assert(Math.hypot(X-x,Z-z)>r+.32);}
 if(j>0){const u=(j-1)/32,x0=a+(c-a)*u,z0=b+(d-b)*u;slope=Math.max(slope,Math.abs(A.height(x,z)-A.height(x0,z0))/Math.hypot(x-x0,z-z0));}
}
assert(slope<.9);assert(A.silvergrassWeight(-13,-11)===0&&A.silvergrassWeight(-9,-17)===0&&A.silvergrassWeight(-11.35,-9.6)===0);
const states=[];let minHp=5;
function run(G,clear,hero,hz,sprint){const g=new G();g.hero=hero;if(clear)g.enemies=[];const rows=[];
 for(const [x,z] of route){g.run=sprint;let ok=false;for(let i=0;i<30*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.40){g.stickX=g.stickY=0;g.run=false;if(!g.air){ok=true;break;}}else{g.stickX=dx/d;g.stickY=dz/d;}g.update(1/hz);}assert(ok,'blocked route '+[g.x,g.z,x,z]);assert(g.hp>0&&!g.shoreRecoveryCount);rows.push([g.x,g.z,g.y,g.hp,g.charge,g.time,g.coins,g.defeated]);minHp=Math.min(g.hp,minHp);}
 assert(Math.hypot(g.x,g.z-20)<.45);return rows;}
for(const cleared of [false,true])for(const hero of [0,1])for(const hz of [20,30,60,120])for(const sprint of [false,true]){const rows=run(Game,cleared,hero,hz,sprint);if(process.argv[3])assert.deepEqual(rows,run(require(process.argv[3]+'/play.js').Game,cleared,hero,hz,sprint));states.push(rows);}
let feather=0,verts=0;for(const {mesh} of S.meadow()){const d=mesh.finish();assert(d.length%21===0&&d.every(Number.isFinite));verts+=d.length/7;for(let i=0;i<d.length;i+=7)if(Math.abs(d[i+6]-.20)<1e-5){assert(d[i]>=-20.6&&d[i]<=-7.2&&d[i+2]>=-20.4&&d[i+2]<=-9.0);assert(d[i+1]-A.height(d[i],d[i+2])>.25);feather++;}}
assert(feather>80&&verts<300000);
if(process.argv[3]){
 const O=require(process.argv[3]+'/island.js'),OS=require(process.argv[3]+'/scenery.js');
 for(const k of ['obstacles','trees','crystalPositions','enemySpawns','platforms','trialCheckpoints'])assert.deepEqual(A[k],O[k],k);
 assert.deepEqual(require(process.argv[2]+'/currency.js').coinPositions,require(process.argv[3]+'/currency.js').coinPositions);
 for(let z=-70;z<=70;z+=.5)for(let x=-70;x<=70;x+=.5)assert.equal(A.height(x,z),O.height(x,z));
 const m=S.meadow(),om=OS.meadow();let delta=0,changed=0;
 for(let i=0;i<m.length;i++){const v=m[i].mesh.finish(),o=om[i].mesh.finish();assert.equal(v.length,o.length);if(m[i].x!==-24&&m[i].x!==-8||m[i].z!==-24&&m[i].z!==-8)assert.deepEqual(v,o);else for(let j=0;j<v.length;j++)if(v[j]!==o[j])changed++;delta+=(v.length-o.length)/7;}
 const t=S.terrain().finish(),ot=OS.terrain().finish();assert.equal(t.length,ot.length);let altered=0;for(let i=0;i<t.length;i+=7){assert(t[i]===ot[i]&&t[i+1]===ot[i+1]&&t[i+2]===ot[i+2]&&t[i+6]===ot[i+6]);if(t[i+3]!==ot[i+3]||t[i+4]!==ot[i+4]||t[i+5]!==ot[i+5]){assert(t[i]>-20.5&&t[i]<-7.5&&t[i+2]>-20.25&&t[i+2]<-9.25);altered++;}}
 assert(altered>500&&changed>1000&&delta===0);assert.deepEqual(S.village().mesh.finish(),OS.village().mesh.finish());console.log('meadow vertices delta '+delta+', terrain recolored verts '+altered+', plume field changed floats '+changed);
}
console.log('PASS silvergrass: '+states.length+' full hero/rate/pace trips, min HP '+minHp+', slope '+slope.toFixed(3)+', min height '+low.toFixed(3)+', clearance '+clear.toFixed(3)+', '+feather+' plume vertices, unchanged mesh budget '+verts);
