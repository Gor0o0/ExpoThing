const assert=require('node:assert/strict');
const dir=process.argv[2],A=require(dir+'/island.js'),S=require(dir+'/scenery.js'),R=require(dir+'/world-regions.js'),{Game}=require(dir+'/play.js');
const p=A.forestWindFlower,stand=[-13.3,-30.35];
assert.deepEqual(p,{x:-12.15,z:-30.3,r:.52});assert.deepEqual(A.forestWindFlowerObstacles,[[p.x,p.z,p.r]]);
assert(Math.hypot(p.x-stand[0],p.z-stand[1])>p.r+.32&&Math.hypot(p.x-stand[0],p.z-stand[1])<1.65);
assert(R.worldDryGround('mainland',p.x,p.z)&&R.regionForPosition('mainland',p.x,p.z).id==='wind-island');
const paths=[A.forestTrail,A.forestLinkNorth,A.forestLinkSouth,A.elderGroveTrail,A.northArchTrail];
let minPath=Infinity;for(const trail of paths)for(let i=1;i<trail.length;i++)for(let j=0;j<=32;j++){
 const t=j/32,[a,b]=trail[i-1],[X,Z]=trail[i],x=a+(X-a)*t,z=b+(Z-b)*t;
 minPath=Math.min(minPath,Math.hypot(x-p.x,z-p.z)-p.r);
 assert(Math.hypot(x-p.x,z-p.z)>p.r+.32,'old trails remain walkable');
}
const triGround=(x,z)=>{const a=Math.floor((x+55)/.625)*.625-55,b=Math.floor((z+55)/.625)*.625-55,u=(x-a)/.625,v=(z-b)/.625;const h00=A.height(a,b),h10=A.height(a+.625,b),h01=A.height(a,b+.625),h11=A.height(a+.625,b+.625);return u>=v?h00*(1-u)+h10*(u-v)+h11*v:h00*(1-v)+h01*(v-u)+h11*u;};
const bowl=S.forestWindFlowerMesh().finish(),plants=S.forestGladeFlora().finish();
assert.equal(bowl.length/7,738);assert.equal(plants.length/7,1440);
for(const data of [bowl,plants]){
 assert(data.length%21===0&&data.every(Number.isFinite));
 for(let k=0;k<data.length;k+=21){
  const a=[data[k+7]-data[k],data[k+8]-data[k+1],data[k+9]-data[k+2]],b=[data[k+14]-data[k],data[k+15]-data[k+1],data[k+16]-data[k+2]];
  assert(Math.hypot(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])>1e-8,'nondegenerate geometry');
 }
}
// All foundation points buried; maximum petal width stays within the
// physical body's tolerance, and the tallest petals meet wind FX anchor.
for(let i=0;i<60*7;i+=7){if(Math.abs(bowl[i+1]-bowl[1])<1e-5)assert(bowl[i+1]<triGround(bowl[i],bowl[i+2]));}
let maxH=0;for(let i=0;i<bowl.length;i+=7){assert(Math.hypot(bowl[i]-p.x,bowl[i+2]-p.z)<.55);maxH=Math.max(maxH,bowl[i+1]-triGround(p.x,p.z));}assert(maxH>1.08&&maxH<1.15);
for(const q of S.forestGladePlants){assert(A.height(q.x,q.z)>1.3);assert(Math.hypot(q.x-p.x,q.z-p.z)>p.r+.30);}
// Physical pedestal body blocks a deliberate path through it.
for(const hero of [0,1]){const g=new Game();g.hero=hero;g.enemies=[];g.x=p.x-1.6;g.z=p.z;g.y=A.height(g.x,g.z);for(let i=0;i<30;i++)g.move(Math.PI*.5,1.0,.10);assert(Math.hypot(g.x-p.x,g.z-p.z)>p.r+.319);}
const road=[[0,16],[0,8],[0,0],[0,-5],[0,-15],[-5,-16],[-8,-19],[-13,-22],...A.elderGroveTrail.slice(1,4),A.forestTrail[1],stand];
const route=[stand,...A.forestLinkNorth,[-19.9,-33.5],[-22.3,-34.2]];
const back=[...A.northArchTrail.slice(4,7).reverse(),...A.forestLinkSouth.slice().reverse(),...A.elderGroveTrail.slice(0,4).reverse(),...road.slice(0,7).reverse(),[0,20]];
function steer(g,x,z,hz,sprint){g.run=sprint;for(let i=0;i<40*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.40){g.stickX=g.stickY=0;g.run=false;if(!g.air)return;}else{g.stickX=dx/d;g.stickY=dz/d;}g.update(1/hz);}assert.fail('blocked route '+[g.x,g.z,x,z,g.hp,g.air]);}
let count=0;for(const cleared of [false,true])for(const hero of [0,1])for(const hz of [20,30,60,120])for(const sprint of [false,true]){
 const g=new Game();g.hero=hero;if(cleared)g.enemies=[];
 for(const a of road){steer(g,...a,hz,sprint);assert(g.hp===5&&!g.shoreRecoveryCount);}
 assert(Math.hypot(g.x-p.x,g.z-p.z)<1.65&&Math.hypot(g.x-p.x,g.z-p.z)>p.r+.319);
 for(const a of [...route.slice(1),...back]){steer(g,...a,hz,sprint);assert(g.hp===5&&!g.shoreRecoveryCount);}
 assert(Math.hypot(g.x,g.z-20)<.45&&g.travelCount===0&&g.travelZone==='mainland');count++;
}
if(process.argv[3]){
 const O=require(process.argv[3]+'/island.js'),OS=require(process.argv[3]+'/scenery.js'),OR=require(process.argv[3]+'/world-regions.js');
 for(const k of ['trees','crystalPositions','enemySpawns','platforms','trialCheckpoints','forestTrees','forestTrail','forestLinkNorth','forestLinkSouth','elderGroveTrail','northArchTrail'])assert.deepEqual(A[k],O[k],k);
 assert.deepEqual(A.obstacles.filter(q=>!A.forestWindFlowerObstacles.includes(q)),O.obstacles);
 assert.deepEqual(R.WORLD_MAP,OR.WORLD_MAP);
 assert.deepEqual(require(dir+'/currency.js').coinPositions,require(process.argv[3]+'/currency.js').coinPositions);
 for(let z=-75;z<=75;z+=.5)for(let x=-92;x<=75;x+=.5)assert.equal(A.height(x,z),O.height(x,z),'no terrain height changes');
 const f=S.forestParts(),of=OS.forestParts();assert.deepEqual(f.undergrowth.finish(),of.undergrowth.finish());
 for(let i=0;i<f.parts.length;i++){assert.deepEqual(f.parts[i].trunk.finish(),of.parts[i].trunk.finish());assert.deepEqual(f.parts[i].crown.finish(),of.parts[i].crown.finish());}
 const m=S.meadow(),om=OS.meadow();for(let i=0;i<m.length;i++)if(!(m[i].x===-8&&m[i].z===-24))assert.deepEqual(m[i].mesh.finish(),om[i].mesh.finish(),'old meadow outside glade tile');
 const a=S.terrain().finish(),b=OS.terrain().finish();assert.equal(a.length,b.length);let altered=0,maxd=0;
 for(let i=0;i<a.length;i+=7){assert.equal(a[i],b[i]);assert.equal(a[i+1],b[i+1]);assert.equal(a[i+2],b[i+2]);if(a.subarray(i,i+7).some((v,j)=>v!==b[i+j])){const d=Math.hypot(a[i]-p.x,a[i+2]-p.z);altered++;maxd=Math.max(d,maxd);assert(d<2.31);}}
 assert(altered>0&&altered<=230);console.log('changed local terrain vertices '+altered+' radius '+maxd.toFixed(3));
}
console.log('PASS Forest wind flower '+count+' actual hero/rate/pace trips, min path clearance '+minPath.toFixed(3)+', HP5 without recovery, physical pedestal; all old terrain/forest intact, '+bowl.length/7+' bowl + '+plants.length/7+' rooted flora refs');
