const assert=require('node:assert/strict');
const {Buffer}=require('node:buffer');
const path=process.argv[2],A=require(path+'/island.js'),S=require(path+'/scenery.js'),R=require(path+'/world-regions.js'),M=require(path+'/exploration-map.js'),{Game}=require(path+'/play.js'),{indexStaticTriangles}=require(path+'/static-visibility.js');
const O=process.argv[3]?require(process.argv[3]+'/island.js'):undefined,OS=process.argv[3]?require(process.argv[3]+'/scenery.js'):undefined;
const eq=(a,b)=>a.length===b.length&&Buffer.from(a.buffer,a.byteOffset,a.byteLength).equals(Buffer.from(b.buffer,b.byteOffset,b.byteLength));
const lengths=[],grades=[],clearances=[],minimums=[];
for(const p of A.eastCoastLinks){let length=0,grade=0,clear=Infinity,min=Infinity;for(let i=1;i<p.length;i++){
 const [a,b]=p[i-1],[x,z]=p[i],d=Math.hypot(x-a,z-b);length+=d;let prev;
 for(let j=0;j<=96;j++){
  const t=j/96,X=a+(x-a)*t,Z=b+(z-b)*t,y=A.height(X,Z);
  min=Math.min(min,y);clear=Math.min(clear,...A.obstacles.map(([u,v,r])=>Math.hypot(X-u,Z-v)-r));
  for(const angle of [0,Math.PI*.5,Math.PI,Math.PI*1.5])assert(A.radius(X+.36*Math.cos(angle),Z+.36*Math.sin(angle))<49&&A.height(X+.36*Math.cos(angle),Z+.36*Math.sin(angle))>.75);
  assert(A.eastCoastLinkDistance(X,Z)<1e-6&&R.regionForPosition('mainland',X,Z).id==='wind-island');
  if(j)grade=Math.max(grade,Math.abs(y-prev)/(d/96));prev=y;
 }
}assert(grade<.60&&min>1.7&&clear>3);lengths.push(length);grades.push(grade);clearances.push(clear);minimums.push(min);}
assert(lengths.reduce((a,b)=>a+b)>21.9);
const reg=R.regionById('wind-island');assert.deepEqual(reg.trails,[A.eastMeadowTrail,A.cascadeViewTrail,A.tidalNorthTrail,...A.eastCoastLinks]);
const geom=M.regionMapGeometry.find(r=>r.region.id==='wind-island');assert.equal(geom.trail,reg.trails.map(p=>p.map(([x,z],i)=>(i?'L':'M')+M.mapX(x)+','+M.mapY(z)).join(' ')).join(' '));
if(O){assert.deepEqual(A.obstacles,O.obstacles);for(let z=-68;z<=68;z+=.5)for(let x=-90;x<=70;x+=.5)assert.equal(A.height(x,z),O.height(x,z),'entire physical terrain unchanged');const oldM=require(process.argv[3]+'/exploration-map.js').regionMapGeometry;for(let i=0;i<oldM.length;i++){assert.equal(oldM[i].coast,M.regionMapGeometry[i].coast);if(i)assert.equal(oldM[i].trail,M.regionMapGeometry[i].trail);}}
const terrain=S.terrain().finish(),village=S.village();assert.equal(terrain.length/7,186654);assert.equal(village.mesh.finish().length/7,184500);const packed=indexStaticTriangles(terrain);assert(packed&&packed.indices.length===186654&&packed.data.length/7===36392);
const surface=(x,z)=>{let ix=Math.floor((x+55)/.625),iz=Math.floor((z+55)/.625),a=ix*.625-55,b=iz*.625-55,u=(x-a)/.625,v=(z-b)/.625;const h00=A.height(a,b),h10=A.height(a+.625,b),h01=A.height(a,b+.625),h11=A.height(a+.625,b+.625);return u>=v?h00*(1-u)+h10*(u-v)+h11*v:h00*(1-v)+h01*(v-u)+h11*u;};
const tiles=S.meadow();assert.equal(tiles.reduce((n,t)=>n+t.mesh.finish().length/7,0),240495);let terrainRGB=0,changedFlora=0,changedTiles=0,maxMove=0,nearCenter=0,oldNearCenter=0,roots=0,tips=0;
if(OS){const t=OS.terrain().finish();assert.equal(t.length,terrain.length);for(let i=0;i<t.length;i+=7){assert(t[i]===terrain[i]&&t[i+1]===terrain[i+1]&&t[i+2]===terrain[i+2]&&t[i+6]===terrain[i+6]);if(!eq(t.subarray(i+3,i+6),terrain.subarray(i+3,i+6))){terrainRGB++;assert(A.eastCoastLinkDistance(t[i],t[i+2])<=1.09,'unaffected terrain palette');}}
 assert(terrainRGB>700&&terrainRGB<1000);const oldVillage=OS.village();assert(eq(village.mesh.finish(),oldVillage.mesh.finish()));for(const [i,p] of village.crowns.entries())assert(eq(p.mesh.finish(),oldVillage.crowns[i].mesh.finish()));assert(eq(S.cascadeWaterMesh().finish(),OS.cascadeWaterMesh().finish()));assert(eq(S.springWaterMesh().finish(),OS.springWaterMesh().finish()));
 const oldTiles=OS.meadow();for(let j=0;j<tiles.length;j++){const a=oldTiles[j].mesh.finish(),b=tiles[j].mesh.finish();assert.equal(a.length,b.length);let local=0;for(let i=0;i<a.length;i+=7){if(A.eastCoastLinkDistance(a[i],a[i+2])<.50)oldNearCenter++;if(!eq(a.subarray(i,i+7),b.subarray(i,i+7))){assert(A.eastCoastLinkDistance(a[i],a[i+2])<1.10||A.eastCoastLinkDistance(b[i],b[i+2])<1.1);maxMove=Math.max(maxMove,Math.hypot(a[i]-b[i],a[i+2]-b[i+2]));local++;}}if(local){changedTiles++;changedFlora+=local;}}
 assert(changedTiles===3&&changedFlora>1400&&maxMove<2.1&&oldNearCenter>700);
}
for(const t of tiles){const d=t.mesh.finish();assert(d.every(Number.isFinite));for(let i=0;i<d.length;i+=7){const x=d[i],y=d[i+1],z=d[i+2],dist=A.eastCoastLinkDistance(x,z);if(dist<.50)nearCenter++;if(dist>2)continue;
 if(d[i+6]===Math.fround(.09)){assert(y>surface(x,z)+.06);tips++;}else if(Math.abs(y-surface(x,z)+.025)<.0001)roots++;}}
assert(nearCenter<=3&&roots>1000&&tips>350);
const road=[[0,23],[0,26],[1.3,28.5],[4.5,30],[7,30],[12,28],[16,26.8],[20,27],[24.6,24],[28.5,20],[28.5,15.2],[29.8,12.6],[27.9,11.9]];
const circuit=[...A.eastMeadowTrail.slice(0,5),...A.eastCoastMeadowLink.slice(1),...A.cascadeViewTrail.slice(3),...A.eastCoastCascadeLink.slice(1),A.tidalNorthTrail[5],...A.tidalNorthTrail.slice(0,5).reverse(),...A.eastCoastTideLink.slice(1),...A.eastMeadowTrail.slice(7)];
let count=0;
for(const reverse of [false,true])for(const hero of [0,1])for(const hz of [20,30,60,120])for(const sprint of [false,true]){
 const g=new Game();g.hero=hero;const loop=reverse?[...circuit].reverse():circuit;
 const route=[...road,...loop.slice(1),...road.slice(0,-1).reverse(),[0,20]];
 for(const [x,z] of route){g.run=sprint;let ok=false;for(let i=0;i<40*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.40){g.stickX=g.stickY=0;g.run=false;if(!g.air){ok=true;break;}}else{g.stickX=dx/d;g.stickY=dz/d;}g.update(1/hz);}assert(ok,'blocked route '+[g.x,g.z,x,z]);assert(g.hp===5&&!g.shoreRecoveryCount&&g.travelCount===0);}
 assert(Math.hypot(g.x,g.z-20)<.45);count++;
}
console.log('PASS east coast circuit '+lengths.map(n=>n.toFixed(2)).join('+')+'m, grades '+grades.map(n=>n.toFixed(3)).join('/')+', minimum clear '+Math.min(...clearances).toFixed(3)+'m, dry height '+Math.min(...minimums).toFixed(3)+'m; '+terrainRGB+' local RGB refs, '+changedFlora+' transplanted foliage refs in '+changedTiles+' tiles, path-center refs '+oldNearCenter+'→'+nearCenter+', '+roots+' rooted/'+tips+' clear tips; unchanged budgets and geography, exact SVG path, '+count+' full both-direction hero/rate/pace walks');
