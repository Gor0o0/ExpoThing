const assert=require('node:assert/strict');
const {Buffer}=require('node:buffer');
const path=process.argv[2], A=require(path+'/island.js'),S=require(path+'/scenery.js'),R=require(path+'/world-regions.js'),M=require(path+'/exploration-map.js'),{Game}=require(path+'/play.js'),{indexStaticTriangles}=require(path+'/static-visibility.js');
const oldPath=process.argv[3],O=oldPath?require(oldPath+'/island.js'):undefined,OS=oldPath?require(oldPath+'/scenery.js'):undefined;
const eq=(a,b)=>a.length===b.length&&Buffer.from(a.buffer,a.byteOffset,a.byteLength).equals(Buffer.from(b.buffer,b.byteOffset,b.byteLength));
const surface=(x,z)=>{let ix=Math.floor((x+55)/.625),iz=Math.floor((z+55)/.625),a=ix*.625-55,b=iz*.625-55,u=(x-a)/.625,v=(z-b)/.625;const h00=A.height(a,b),h10=A.height(a+.625,b),h01=A.height(a,b+.625),h11=A.height(a+.625,b+.625);return u>=v?h00*(1-u)+h10*(u-v)+h11*v:h00*(1-v)+h01*(v-u)+h11*u;};
let length=0,min=Infinity,clear=Infinity,grade=0,changed=0,maxDelta=0;
for(let i=1;i<A.amberRidgeTrail.length;i++){
 const [a,b]=A.amberRidgeTrail[i-1],[x,z]=A.amberRidgeTrail[i],d=Math.hypot(x-a,z-b);length+=d;let prev;
 for(let j=0;j<=96;j++){
 const t=j/96,X=a+(x-a)*t,Z=b+(z-b)*t,y=A.height(X,Z);
 min=Math.min(min,y);clear=Math.min(clear,...A.obstacles.map(([u,v,r])=>Math.hypot(X-u,Z-v)-r));
 for(const angle of [0,Math.PI*.5,Math.PI,Math.PI*1.5])assert(A.westValleyDry(X+.36*Math.cos(angle),Z+.36*Math.sin(angle)),'dry body disk');
 if(j)grade=Math.max(grade,Math.abs(y-prev)/(d/96));prev=y;
 assert(R.regionForPosition('mainland',X,Z).id==='west-valley');
 }
}
assert(length>9.7&&min>3.1&&clear>1&&grade<.60);
for(const road of [A.westValleyTrail,A.westValleyLoop,A.amberCampTrail,A.amberCrestTrail,A.amberCrestReturn])for(let i=1;i<road.length;i++)for(let j=0;j<=48;j++){
 const [a,b]=road[i-1],[x,z]=road[i],X=a+(x-a)*j/48,Z=b+(z-b)*j/48;
 if(O)assert.equal(A.height(X,Z),O.height(X,Z),'old paths exact');
}
if(O){assert.deepEqual(A.obstacles,O.obstacles);for(let z=-68;z<=68;z+=.5)for(let x=-90;x<=70;x+=.5){const h=A.height(x,z),old=O.height(x,z);if(h!==old){assert(A.amberRidgeProfile(x,z));assert(h>.75&&old>.75);changed++;maxDelta=Math.max(maxDelta,Math.abs(h-old));}}
 assert(changed>40&&maxDelta<.7);}
const reg=R.regionById('west-valley');assert.deepEqual(reg.trails.at(-1),A.amberRidgeTrail);assert(M.regionMapGeometry.find(r=>r.region.id==='west-valley').trail.length>80);
const terrain=S.terrain().finish(),village=S.village();assert.equal(terrain.length/7,186654);assert.equal(village.mesh.finish().length/7,184500);const packed=indexStaticTriangles(terrain);assert(packed&&packed.indices.length===186654&&packed.data.length/7===36392);
const plants=S.westValleyParts(),d=plants.undergrowth.finish();assert.equal(d.length/7,4311);let moved=0,roots=0,tip=0,terrainY=0,terrainRGB=0;
const orig=OS?.westValleyParts();if(orig){for(let i=0;i<plants.parts.length;i++){assert(eq(plants.parts[i].trunk.finish(),orig.parts[i].trunk.finish()));assert(eq(plants.parts[i].crown.finish(),orig.parts[i].crown.finish()));assert.equal(plants.parts[i].y,orig.parts[i].y);}
 assert.equal(d.length,orig.undergrowth.finish().length);const before=orig.undergrowth.finish();for(let i=0;i<d.length;i+=7){if(d[i]!==before[i]||d[i+2]!==before[i+2]){assert(Math.hypot(d[i]-before[i],d[i+2]-before[i+2])<2.6);assert(A.amberRidgeProfile(before[i],before[i+2])||A.amberRidgeProfile(d[i],d[i+2]));moved++;}}
 assert(moved>30);
 const t=OS.terrain().finish();assert.equal(t.length,terrain.length);for(let i=0;i<t.length;i+=7){assert(t[i]===terrain[i]&&t[i+2]===terrain[i+2]&&t[i+6]===terrain[i+6]);if(t[i+1]!==terrain[i+1]){terrainY++;assert(A.amberRidgeProfile(t[i],t[i+2]));}if(!eq(t.subarray(i+3,i+6),terrain.subarray(i+3,i+6))){terrainRGB++;assert(t[i]>=-75.1&&t[i]<=-65.4&&t[i+2]>=-26.9&&t[i+2]<=-16.35,'local terrain palette');}}
 assert(terrainY>30&&terrainRGB>200&&terrainRGB<500);assert(eq(S.amberCrestTerrain().finish(),OS.amberCrestTerrain().finish()));
}
let blades=0,banks=0;
for(let i=0;i<d.length;){if(d[i+20]>0){blades++;const X=(d[i]+d[i+7])*.5,Z=(d[i+2]+d[i+9])*.5;assert((A.amberRidgeProfile(X,Z)?.distance??2)>=.78);for(const j of [i,i+7]){assert(Math.abs(d[j+1]-surface(d[j],d[j+2])+.025)<.00008);roots++;}assert(d[i+15]>=surface(d[i+14],d[i+16])+.044);tip++;i+=21;}
 else{banks++;for(let k=0;k<5;k++){const j=i+k*12*7;for(const at of [j,j+7]){assert(Math.abs(d[at+1]-surface(d[at],d[at+2])+.023)<.00008);assert((A.amberRidgeProfile(d[at],d[at+2])?.distance??2)>=.77);roots++;}}i+=60*7;}}
assert.equal(blades,837);assert.equal(banks,30);
const road=[[-2,22],[-7,20],[-12,19],[-18,16],[-23,13],[-28,10],[-29,7],[-28.8,2],[-28,-.5],[-28.5,-3.8],[-27.2,-6.05],[-26,-6.15],[-24.8,-6.1],...A.saddleSouthRoad.slice(1),...A.saddleNorthRoad.slice(1),...A.coastalPineTrail,...A.westValleyTrail.slice(1,12)];
assert.deepEqual(road.at(-1),A.amberRidgeTrail[0]);
let count=0;
for(const hero of [0,1])for(const hz of [20,30,60,120])for(const sprint of [false,true]){
 const g=new Game();g.hero=hero;
 const route=[...road,...A.amberRidgeTrail.slice(1),...A.amberRidgeTrail.slice(0,-1).reverse(),...road.slice(0,-1).reverse(),[0,20]];
 for(const [x,z] of route){g.run=sprint;let ok=false;for(let i=0;i<40*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.40){g.stickX=g.stickY=0;g.run=false;if(!g.air){ok=true;break;}}else{g.stickX=dx/d;g.stickY=dz/d;}g.update(1/hz);}assert(ok,'blocked route '+[g.x,g.z,x,z]);assert(g.hp===5&&!g.shoreRecoveryCount&&g.travelCount===0);}
 assert(Math.hypot(g.x,g.z-20)<.45);count++;
}
console.log('PASS amber ridge '+length.toFixed(2)+'m, '+grade.toFixed(3)+' grade, min height '+min.toFixed(3)+', clearance '+clear.toFixed(3)+'; '+changed+' changed local height samples, max '+maxDelta.toFixed(3)+', '+terrainY+' terrain Y / '+terrainRGB+' RGB refs, '+moved+' moved flora refs, '+roots+' rooted and '+tip+' clear tips, 4311 exact flora refs, '+count+' full both hero/rate/pace trips, map and all old roads/trees intact');
