// Offline asset cooker. Run in the Godot source directory using Node + TypeScript.
const fs=require('fs'),path=require('path').posix,zlib=require('zlib'),vm=require('vm');
const ts=require(require.resolve('typescript',{paths:[__dirname,process.cwd()+'/baseline']}));
const root='game',lines=fs.readFileSync(root+'/render.ts','utf8').split('\n'),L=(a,b=a)=>lines.slice(a-1,b).join('\n');
const used=new Set();
function bundle(s,ids){
 const regs={};
 function include(id){
  if(id in regs)return;
  regs[id]='';
  if(id==='gl-matrix'){regs[id]=fs.readFileSync('tools/gl-matrix/gl-matrix-min.js','utf8');return;}
  if(!id.startsWith('@'))used.add(id);
  let tsin=id==='@main'?s:id==='@pose'?ids:fs.readFileSync(root+'/'+id+'.ts','utf8');
// Costly coast sampling runs only while baking. Marker visibility stays live.
if(id==='exploration-map' && ids)tsin=tsin.slice(0,tsin.indexOf('type MapSection'))+tsin.slice(tsin.indexOf('export function crystalPublic'));
  regs[id]=ts.transpileModule(tsin,{compilerOptions:{target:ts.ScriptTarget.ES2021,module:ts.ModuleKind.CommonJS,removeComments:true}}).outputText.replace(/require\("([^"]+)"\)/g,(_,dep)=>{
   const key=dep[0]==='.'?path.join(path.dirname(id),dep):dep;include(key);return 'req('+JSON.stringify(key)+')';
  });
 }
 include('@main');
 return '(function(){const C={},M={'+Object.entries(regs).map(([k,v])=>JSON.stringify(k)+':function(module,exports,req){\n'+v+'\n}').join(',\n')+'};function req(k){if(C[k])return C[k].exports;const m=C[k]={exports:{}};M[k](m,m.exports,req);return m.exports;}return req("@main");})()';
}
eval(fs.readFileSync('tools/shader.cjs','utf8'));
if(!process.argv.includes('--fast')){
 const cart=vm.runInThisContext(bundle("export * from './world-regions';export * from './exploration-map';"));
 const {minX,minZ,extent}=cart.WORLD_MAP,maxX=minX+extent,maxZ=minZ+extent;
 function points(d){return d.split(/(?=M)/).map(seg=>[...seg.matchAll(/[ML]([0-9.e+-]+),([0-9.e+-]+)/g)].map(m=>[Math.round((+m[1]+minX)*100)/100,Math.round((+m[2]+minZ)*100)/100])).filter(s=>s.length);}
 const regions=cart.regionMapGeometry.map(({region:r,coast,trail})=>[r.name,[r.label.x,r.label.z],points(coast)[0],points(trail)]);
 fs.writeFileSync('project/coast.wind',JSON.stringify({bounds:[minX,minZ,maxX,maxZ],regions,paths:[cart.mainTrailPath,cart.windTrailPath,cart.trialPath].flatMap(points)}));
}
eval(fs.readFileSync('tools/post.cjs','utf8'));
const names='mill,nativeMill,gem,spark,mechanic,observer,amberCamper,amberSatchel,travelRim,travelFlow,pathLights,vaneStand,vaneArrows,cacheMarker,cacheRing,keeper,questOffer,questReturn,coin,stationWheel,puzzleWheel,nativePuzzleWheel,puzzleRing,puzzleChannels,trialRings,trialBeacons,shrineReady,shrineComplete,streak,routeWindMarkers,foe,sentryFoe,danger,shock,blade,bladeLight,riteStaff,riteWisp,riteGlow,ritePalm,tideStoneDraw,players';
let handles;
if(process.argv.includes('--fast')) handles=JSON.parse(fs.readFileSync('tools/handles.json'));
else{
const builder=[L(1,149),'export function bake(upload,world){',L(216,222),
"world('terrain',terrain().finish());world('horizon',archipelago([]).finish());world('water',springWaterMesh().finish());world('water',cascadeWaterMesh().finish());const vd=village();world('town',vd.mesh.finish());for(const tree of vd.crowns)world('crown',tree.mesh.finish());for(const tile of meadow())world('grass',tile.mesh.finish());world('town',windPlatforms().finish());",
'const '+L(275,289),L(291,292),L(294,295),L(301),L(310,320),'return {'+names+',streakRadius};}'].join('\n');
const index=[],chunks=[],tiles=new Map();let off=0;
function pack(k,x,z,data,size=0){
 // Exact float32 reuse within each streamable page. Include RGB and wind
 // in the key so hard edges and moving leaves keep their discontinuities.
 const refs=data.length/7;
 if(refs%3||refs<=0)throw Error('bad mesh '+[k,refs]);
 const source=Float32Array.from(data),bits=new Uint32Array(source.buffer);
 const ids=new Map(),unique=[],order=Buffer.allocUnsafe(8+refs*4);
 order.writeUInt32LE(30,0);order.writeUInt32LE(refs,4);
 for(let i=0;i<source.length;i+=7){
  const key=String.fromCharCode(...new Uint16Array(bits.buffer,i*4,14));
  let index=ids.get(key);
  if(index===undefined){index=ids.size;ids.set(key,index);for(let j=i;j<i+7;j++)unique.push(source[j]);}
  order.writeUInt32LE(index,8+4*(i/7));
 }
 data=unique;
 const n=data.length/7;
 const raw=Buffer.allocUnsafe(n*28+16),p=new Float32Array(raw.buffer,raw.byteOffset,raw.length/4);
 raw.writeUInt32LE(36,0);raw.writeUInt32LE(n,4);raw.writeUInt32LE(37,8+n*12);raw.writeUInt32LE(n,12+n*12);
 let a=2,b=4+3*n;
 for(let i=0;i<data.length;){p[a++]=data[i++];p[a++]=data[i++];p[a++]=data[i++];p[b++]=data[i++];p[b++]=data[i++];p[b++]=data[i++];p[b++]=data[i++];}
 const weights=Buffer.alloc(8+n*8);
 weights.writeUInt32LE(35,0);weights.writeUInt32LE(n,4);
 for(let j=0;j<n;j++)weights.writeFloatLE(data[j*7+6],8+j*8);
 const chunk=zlib.deflateSync(Buffer.concat([raw,weights,order]),{level:5});
 index.push([k,x,z,off,chunk.length,raw.length+weights.length+order.length,size,refs/3,n]);chunks.push(chunk);off+=chunk.length;return index.length-1;
}
function world(k,d){
 const s=k==='grass'?12:k==='horizon'?60:k==='terrain'?26:k==='water'?52:21;
 for(let i=0;i<d.length;i+=21){
  const x=(Math.floor((d[i]+d[i+7]+d[i+14])/(3*s))+.5)*s,z=(Math.floor((d[i+2]+d[i+9]+d[i+16])/(3*s))+.5)*s,key=[k,x,z].join(':');
  if(!tiles.has(key))tiles.set(key,{k,x,z,s,parts:[]});
  let tile=tiles.get(key),p=tile.parts.at(-1);
  if(!p||p.length>=210000){p=[];tile.parts.push(p);}
  for(let j=0;j<21;j++)p.push(d[i+j]);
 }
}
handles=vm.runInThisContext(bundle(builder)).bake(m=>pack('actor',0,0,m.finish?.()??m),world);
fs.writeFileSync('tools/handles.json',JSON.stringify(handles));
for(const {k,x,z,s,parts} of tiles.values())for(const d of parts)pack(k,x,z,d,s);
require('./sun.cjs')(tiles);
const header=Buffer.from(JSON.stringify(index)),len=Buffer.alloc(4);len.writeUInt32LE(header.length);
fs.writeFileSync('project/atlas.wind',Buffer.concat([len,header,...chunks]));
console.log('Chunks',index.length,'triangles',index.reduce((s,i)=>s+i[7],0),'vertices',index.reduce((s,i)=>s+i[8],0),'bytes',off);
}
const radius=handles.streakRadius;delete handles.streakRadius;
const pose=[L(1,52),L(129,149),'export function renderer(stream){',
'function bind(o){if(typeof o==="number"){const f=(m=identity,k=0,a=1)=>{if(a>.001||k===14)stream.models.push([o,k,a,...m])}; f.visible=()=>true;return f;}return Array.isArray(o)?o.map(bind):Object.fromEntries(Object.entries(o).map(([k,v])=>[k,bind(v)]))}',
'const {'+names+'}=bind('+JSON.stringify(handles)+'),streakRadius='+radius+';',
'const sky=()=>{},usingPost=true,worldFxBuffer=0,sentryBuffer=1,flowerBuffer=2,geodeBuffer=3,sailBuffer=4,sentryFxMesh=new Mesh(),flowerMesh=new Mesh(),sailMesh=new Mesh();function dynamic(data,buffer,kind,opacity){if(data.length)stream.geo.push([kind,opacity,data]);}',
L(293),L(297,298),L(322,331),L(339,367),L(369),'const w=logicalSize.width,h=logicalSize.height;',L(372,633),L(644,649),L(658,843),L(845),L(849,850),L(852,857),L(893,899),L(913),L(925,2107),
'for(const q of softSpirits)(q.sentry?sentryFoe:foe)(q.matrix,16,q.opacity);stream.meta={eye:[cx,cy,cz],look:[lookX,lookY,lookZ],up:[Math.cos(heading)*Math.sin(roll),Math.cos(roll),-Math.sin(heading)*Math.sin(roll)],lens,roll,storm,stage,dim,fx,rift,axis:axis?[axis.x,axis.z,Math.sin(axis.angle),Math.cos(axis.angle)]:[0,0,0,1],light:[lightX,lightY,lightZ,lightStrength],sky:[domainSkyYaw,riteBeat.strength,riteBeat.red,riteCast?.rite?.type==="oath",domainSkyScale]};}return {draw};}'
].join('\n').replace(/\b(?:gl\.\w+|sceneBlend)\([^;]*?\);/g,'');
fs.writeFileSync('tools/pose.generated.ts',pose);
const out=bundle(fs.readFileSync('tools/step.ts','utf8'),pose)+';\n"ready";';
fs.writeFileSync('project/runtime.wind',out);
if(!process.argv.includes('--fast'))fs.writeFileSync('tools/modules.json',JSON.stringify([...used].sort()));
console.log('Kernel',out.length);
vm.runInThisContext(out,{filename:'runtime.wind'});const frame=JSON.parse(windStep('{"dt":0.016}'));console.log(frame.models.length,frame.geo,frame.meta);
