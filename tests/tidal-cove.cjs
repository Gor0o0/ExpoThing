const A=require(process.argv[2]+'/island.js'),S=require(process.argv[2]+'/scenery.js'),{Game}=require(process.argv[2]+'/play.js'),{coinPositions}=require(process.argv[2]+'/currency.js'),assert=require('node:assert/strict');
const road=[[0,23],[0,26],[1.3,28.5],[4.5,30],[7,30],[12,28],[16,26.8],[20,27],[24.6,24],[28.5,20],[31.5,20],[34.0,19],[35.1,18.3]];
let min=Infinity,gradeMax=0,clear=Infinity;
for(const path of [A.tidalNorthTrail,A.tidalSouthTrail])for(let i=1;i<path.length;i++)for(let j=0;j<=32;j++){
 const p=path[i-1],q=path[i],t=j/32,x=p[0]+(q[0]-p[0])*t,z=p[1]+(q[1]-p[1])*t;
 min=Math.min(min,A.height(x,z));
 assert(A.height(x,z)>2.35&&A.radius(x,z)<48.8);
 for(const [a,b,r] of A.obstacles){clear=Math.min(clear,Math.hypot(x-a,z-b)-r);assert(Math.hypot(x-a,z-b)>r+.32);}
 if(j>0){const t0=(j-1)/32,x0=p[0]+(q[0]-p[0])*t0,z0=p[1]+(q[1]-p[1])*t0;gradeMax=Math.max(gradeMax,Math.abs(A.height(x,z)-A.height(x0,z0))/Math.hypot(x-x0,z-z0));}
}
assert(gradeMax<.85,'manageable slope '+gradeMax);
// Genuine water connected to the existing ocean, shallow inner bed,
// no interior water trap below the shore recovery threshold.
for(let x=42.6;x<=49.3;x+=.1){const z=A.tidalCove.z-.26*Math.sin((x-A.tidalCove.x)*.69);assert(A.height(x,z)<0&&A.radius(x,z)>46.12,'ocean connection');if(x<45)assert(A.height(x,z)>-.55,'shoal must remain shallow');}
for(let z=15.6;z<25.4;z+=.2)for(let x=36.2;x<49.65;x+=.2)if(A.radius(x,z)<=46.12)assert(A.height(x,z)>.12,'dry interior');
for(const [x,z] of [...A.enemySpawns,...A.obstacles])assert.deepEqual(A.tidalCoveProfile(x,z),{cut:0,dune:0});
for(const p of [...coinPositions,...A.crystalPositions,A.lookoutApproach,...A.platforms,...A.trialCheckpoints])assert.deepEqual(A.tidalCoveProfile(p.x,p.z),{cut:0,dune:0});
let activeMinHp=5;
for(const cleared of [false,true])for(const hz of [20,30,60,120])for(const hero of [0,1])for(const sprint of [false,true]){
 const g=new Game();g.hero=hero;
 if(cleared)g.enemies=[];
 const route=[...road,...A.tidalNorthTrail.slice(1),...A.tidalNorthTrail.slice(1,-1).reverse(),...A.tidalSouthTrail.slice(1),...A.tidalSouthTrail.slice(0,-1).reverse(),A.tidalNorthTrail[0],...road.slice(0,-1).reverse(),[0,20]];
 for(const [x,z] of route){g.run=sprint;let ok=false;for(let i=0;i<30*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.40){g.stickX=g.stickY=0;g.run=false;if(!g.air){ok=true;break;}}else{g.stickX=dx/d;g.stickY=dz/d;}g.update(1/hz);}assert(ok,'blocked route '+[g.x,g.z,x,z]);if(!cleared)activeMinHp=Math.min(activeMinHp,g.hp);assert((cleared?g.hp===5:g.hp>0)&&!g.shoreRecoveryCount,[g.hp,g.x,g.z,x,z,hero,hz,sprint].join());}
 assert(Math.hypot(g.x,g.z-20)<.45);
}
if(process.argv[3]){
 const old=require(process.argv[3]+'/island.js'),OS=require(process.argv[3]+'/scenery.js');
 for(const k of ['obstacles','trees','crystalPositions','enemySpawns','platforms','trialCheckpoints'])assert.deepEqual(A[k],old[k],k);
 assert.deepEqual(coinPositions,require(process.argv[3]+'/currency.js').coinPositions);
 let changed=0,water=0,maxCut=0;for(let z=-70;z<=70;z+=.5)for(let x=-70;x<=70;x+=.5){const h=A.height(x,z),o=old.height(x,z);if(h!==o){assert(x>36.2&&x<49.65&&z>15.6&&z<25.4);changed++;maxCut=Math.max(maxCut,o-h);if(o>.12&&h<0)water++;}}
 assert(changed>100&&water>20&&maxCut>1.8);
 const m=S.meadow(),om=OS.meadow();let delta=0;for(let i=0;i<m.length;i++){const v=m[i].mesh.finish(),o=om[i].mesh.finish();if(m[i].x!==40||m[i].z!==8&&m[i].z!==24)assert.deepEqual(v,o);delta+=(v.length-o.length)/7;}
 const t=S.terrain().finish(),ot=OS.terrain().finish();assert(t.every(Number.isFinite)&&t.length%21===0&&(t.length-ot.length)/7<350);
 console.log('height fields changed '+changed+', newly flooded half-metre points '+water+', pocket cut '+maxCut.toFixed(3)+', delta terrain vertices '+(t.length-ot.length)/7+', meadow net vertices '+delta);
}
console.log('PASS tidal cove: real shallow ocean inlet, 32 full hero/rate/pace trips (16 active enemies min HP '+activeMinHp+'; 16 cleared HP5), slope '+gradeMax.toFixed(3)+', min height '+min.toFixed(3)+', clearance '+clear.toFixed(3));
