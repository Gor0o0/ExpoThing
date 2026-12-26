const assert=require('node:assert/strict');
const A=require(process.argv[2]+'/island.js'),S=require(process.argv[2]+'/scenery.js'),{Game}=require(process.argv[2]+'/play.js'),{coinPositions}=require(process.argv[2]+'/currency.js');
const road=[[0,16],[0,8],[0,0],[0,-5],[0,-10],[2,-11],[4.5,-12],[7.4,-12.8]];
const walk=A.glenWalk,route=[...road,...walk.slice(1),...walk.slice(0,-1).reverse(),...road.slice(0,-1).reverse(),[0,20]];
assert.equal(A.glenMushroomObstacles.length,4);assert(A.glenMushroomObstacles.every(o=>A.obstacles.includes(o)));
let clear=Infinity,slope=0,low=Infinity;
for(let i=1;i<walk.length;i++)for(let j=0;j<=32;j++){
 const t=j/32,[a,b]=walk[i-1],[c,d]=walk[i],x=a+(c-a)*t,z=b+(d-b)*t;
 low=Math.min(low,A.height(x,z));assert(A.height(x,z)>2.0);
 for(const [X,Z,r] of A.obstacles){clear=Math.min(clear,Math.hypot(X-x,Z-z)-r);assert(Math.hypot(X-x,Z-z)>r+.32);}
 if(j>0){const u=(j-1)/32,x0=a+(c-a)*u,z0=b+(d-b)*u;slope=Math.max(slope,Math.abs(A.height(x,z)-A.height(x0,z0))/Math.hypot(x-x0,z-z0));}
}
assert(slope<.9);
const protectedMarks=[...coinPositions,...A.crystalPositions,...A.platforms,...A.trialCheckpoints,A.windStation,A.mainShrine,A.windPuzzle,A.lookoutApproach].map(p=>[p.x,p.z]);
for(const p of A.glenMushrooms){assert(!protectedMarks.some(([x,z])=>Math.hypot(x-p.x,z-p.z)<p.w+1.6));assert(!A.enemySpawns.some(([x,z])=>Math.hypot(x-p.x,z-p.z)<p.w+3));}
// All major geometry finite and no hidden colliders outside the root's radius.
const deco=S.mushroomGlenMesh().finish();assert(deco.length%21===0&&deco.every(Number.isFinite)&&deco.length/7<=3700&&deco.length/7>1500);
const ground=(x,z)=>{const a=Math.floor((x+55)/.625)*.625-55,b=Math.floor((z+55)/.625)*.625-55,u=(x-a)/.625,v=(z-b)/.625,y=A.height(a,b),d=A.height(a+.625,b+.625);return u>=v?y*(1-u)+A.height(a+.625,b)*(u-v)+d*v:y*(1-v)+A.height(a,b+.625)*(v-u)+d*u;};
let rooted=0;for(let i=0;i<deco.length;i+=7){assert(deco[i]>6.8&&deco[i]<14.5&&deco[i+2]>-13.6&&deco[i+2]<-5.8);if(Math.abs(deco[i+1]-ground(deco[i],deco[i+2])+.045)<1e-4)rooted++;}
assert(rooted>160);
for(let i=0;i<deco.length;i+=21){const A0=deco.subarray(i,i+3),B=deco.subarray(i+7,i+10),C=deco.subarray(i+14,i+17),[a,b,c]=B.map((v,k)=>v-A0[k]),[x,y,z]=C.map((v,k)=>v-A0[k]);assert(Math.hypot(b*z-c*y,c*x-a*z,a*y-b*x)>1e-6,'degenerate mushroom triangle '+i);}
for(const p of A.glenMushrooms.filter(p=>p.r>0))for(const hero of [0,1]){
  const g=new Game();g.hero=hero;g.enemies=[];g.x=p.x-1.6;g.z=p.z;g.y=A.height(g.x,g.z);for(let i=0;i<30;i++)g.move(Math.PI*.5,1.0,.10);assert(Math.hypot(g.x-p.x,g.z-p.z)>=p.r+.3199,'solid stalk permits tunneling');assert(g.x<p.x-.30);
}
let minHp=5,count=0;
function run(G,clear,hero,hz,sprint){const g=new G();g.hero=hero;if(clear)g.enemies=[];const rows=[];
 for(const [x,z] of route){g.run=sprint;let ok=false;for(let i=0;i<30*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.40){g.stickX=g.stickY=0;g.run=false;if(!g.air){ok=true;break;}}else{g.stickX=dx/d;g.stickY=dz/d;}g.update(1/hz);}assert(ok,'blocked route '+[g.x,g.z,x,z]);assert(g.hp>0&&!g.shoreRecoveryCount);rows.push([g.x,g.z,g.y,g.hp,g.charge,g.time,g.coins,g.defeated]);minHp=Math.min(g.hp,minHp);}
 assert(Math.hypot(g.x,g.z-20)<.45);return rows;}
for(const cleared of [false,true])for(const hero of [0,1])for(const hz of [20,30,60,120])for(const sprint of [false,true]){const rows=run(Game,cleared,hero,hz,sprint);if(process.argv[3])assert.deepEqual(rows,run(require(process.argv[3]+'/play.js').Game,cleared,hero,hz,sprint));count++;}
if(process.argv[3]){
 const O=require(process.argv[3]+'/island.js'),OS=require(process.argv[3]+'/scenery.js');
 for(const k of ['trees','crystalPositions','enemySpawns','platforms','trialCheckpoints'])assert.deepEqual(A[k],O[k],k);
 assert.deepEqual(A.obstacles,[...O.obstacles,...A.glenMushroomObstacles]);
 assert.deepEqual(coinPositions,require(process.argv[3]+'/currency.js').coinPositions);
 for(let z=-70;z<=70;z+=.5)for(let x=-70;x<=70;x+=.5)assert.equal(A.height(x,z),O.height(x,z));
 const m=S.meadow(),om=OS.meadow();let delta=0;
 for(let i=0;i<m.length;i++){const v=m[i].mesh.finish(),o=om[i].mesh.finish();if(m[i].x!==8||m[i].z!==-8)assert.deepEqual(v,o);delta+=(v.length-o.length)/7;}
 const t=S.terrain().finish(),ot=OS.terrain().finish();assert.equal(t.length,ot.length);let altered=0;for(let i=0;i<t.length;i+=7){assert(t[i]===ot[i]&&t[i+1]===ot[i+1]&&t[i+2]===ot[i+2]);if(t[i+3]!==ot[i+3]||t[i+4]!==ot[i+4]||t[i+5]!==ot[i+5]||t[i+6]!==ot[i+6]){assert(t[i]>6.0&&t[i]<14.9&&t[i+2]>-13.8&&t[i+2]<-5.6);altered++;}}
 const v=S.village().mesh.finish(),o=OS.village().mesh.finish();assert.equal(v.length-o.length,deco.length);
 let i=0;while(i<o.length&&v[i]===o[i])i++;assert(i>0&&i%21===0);assert.deepEqual(v.subarray(0,i),o.subarray(0,i));assert.deepEqual(v.subarray(i+deco.length),o.subarray(i),'all pre-existing geometry exactly retained');assert.deepEqual(v.subarray(i,i+deco.length),deco,'only authored glen mesh inserted');
 console.log('meadow vertices delta '+delta+', terrain changed verts '+altered+', mushroom vertices '+deco.length/7);
}
console.log('PASS mushroom glen: '+count+' full hero/rate/pace trips, min HP '+minHp+', slope '+slope.toFixed(3)+', min height '+low.toFixed(3)+', clearance '+clear.toFixed(3)+', '+rooted+' buried root vertices, '+deco.length/7+' mushroom vertices and 8 direct stalk collisions');
