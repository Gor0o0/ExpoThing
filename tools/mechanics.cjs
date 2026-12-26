// Probe the baked module in a test-only VM. Exported game has no fixture commands.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const raw=fs.readFileSync('project/runtime.wind','utf8');
const ctx=vm.createContext({});
vm.runInContext(raw.replace("const q = JSON.parse(s);","globalThis.subject=g;const q = JSON.parse(s);"),ctx);
let effects=[],g,f,peak=0;
function step(keys=[],dt=.05,extras={}){
 f=JSON.parse(ctx.windStep(JSON.stringify({keys,dt,w:844,h:390,...extras})));
 for(const e of f.events)effects.push(e);
 const tris=f.geo.reduce((n,_,i)=>n+new Uint32Array(ctx.windStep('#'+i))[1]/3,0);
 peak=Math.max(peak,tris);
 assert.ok(Number.isFinite(f.meta.lens)&&f.meta.eye.every(Number.isFinite));
 return f;
}
function advance(n){while(n--)step();}
function fresh(hero=1){
 effects=[];peak=0;step([],0,{reset:true,party:{active:hero,members:[0,1]}});
 step([],0);g=ctx.subject;g.enemies=[];assert.equal(g.hero,hero);
}
const distance=p=>Math.hypot(p[0]-g.x,p[2]-g.z);
function charge(){for(let j=0;j<3;j++){step(['attack','-attack']);advance(7);}assert.equal(f.charge,3);}
for(const n of [1,2,3]){
 fresh();charge();step(['ult']);advance(4);
 assert.equal(f.phase,'domain');const o=g.rite.origin.slice();
 assert.ok(Math.abs(distance(o)-6.5)<1e-6);
 step(['ult']);assert.equal(f.phase,'domain');
 for(let j=0;j<n;j++){step(['skill'+j]);advance(7);}
 if(n<3){assert.equal(f.phase,'domain');step(['ult']);}
 advance(3);assert.equal(f.phase,'finish');const oath=effects.find(e=>e[2]==='oath');
 assert.equal(oath[3],n);assert.equal(oath[4],o[0]);assert.equal(oath[5],o[2]);
 advance(48);assert.equal(f.phase,'idle');assert.equal(f.meta.sky[1],0);assert.equal(f.meta.stage,-1);assert.equal(f.meta.storm,false);
 const radius=7+n*1.9,origin=[g.x,g.y,g.z];
 let hit=false;
 for(let k=0;k<36;k++){
  const a=k*Math.PI/18;
  const dummies=[radius-.02,radius+.02].map(r=>({x:g.x+r*Math.sin(a),z:g.z+r*Math.cos(a),hp:20}));
  g.enemies=dummies;g.riteDamage({type:'oath',strength:n},origin,0);
  assert.equal(dummies[1].hp,20);
  if(dummies[0].hp<20){
   assert.equal(dummies[0].hp,20-3-n);
   // Verify the farther dummy also has clear sight and valid height.
   g.riteDamage({type:'oath',strength:n+.1},origin,0);
   if(dummies[1].hp<20){hit=true;break;}
  }
 }
 assert.ok(hit);console.log('PASS Oath',n,'damage',3+n,'boundary',radius,'±.02 m, open target',distance(o),'peak sampled dynamic triangles',peak);
}
fresh();g.enemies=[{x:g.x,z:g.z-10,hp:3}];
assert.ok(Math.abs(distance(g.riteTarget().point)-10)<.001);
g.enemies[0].z-=.01;
assert.ok(Math.abs(distance(g.riteTarget().point)-6.5)<.001);
console.log('PASS targeting 10.00 and 10.01, fallback');
for(const same of [true,false]){
 fresh();for(let j=0;j<4;j++){step(['attack','-attack']);advance(8);}
 assert.equal(f.gauge,4);step(['dash']);advance(8);step(['-dash']);advance(5);
 assert.equal(f.phase,'prayer');step(['skill0']);advance(7);step([same?'skill0':'skill1']);advance(7);
 const name=same?'purity':'chaos';
 assert.ok(effects.some(e=>e[2]===name));console.log('PASS hold dash',name);
}
fresh(0);step(['jump']);let glide=false;
for(let i=0;i<30;i++){step();glide ||= f.glide;}
assert.ok(glide);console.log('PASS held jump glider');
fresh(0);for(let n of [13,15,23,19]){step(['attack','-attack']);advance(n);}
assert.deepEqual(effects.filter(e=>e[0]==='slash').map(e=>e[1]),[1,2,3,4]);
console.log('Lissa chain',effects.map(e=>e.slice(0,2)));
fresh(0);step(['skill0']);advance(27);
assert.ok(effects.find(e=>e[0]==='skillburst'));console.log('PASS Lissa Seal impact');
fresh(0);step(['attack']);advance(22);step(['-attack']);advance(25);
assert.ok(effects.find(e=>e[0]==='heavystrike'));console.log('PASS Lissa held strike');
fresh(0);step(['jump']);advance(10);step(['attack','-attack']);advance(30);
assert.ok(effects.find(e=>e[0]==='plunge'));console.log('PASS Lissa air plunge');
fresh(0);step([],0,{sync:true});const save=JSON.parse(ctx.windStep('{"op":"save"}'));
assert.equal(JSON.parse(save.progress).keeper,'offered');console.log('PASS serialized slot');
