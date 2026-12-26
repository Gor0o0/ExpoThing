const assert=require('node:assert/strict');
const {Game}=require(process.argv[2]+'/play.js');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {drawRite,ritePrayerAlpha,ritePrayerCue,RITE_PRAYER_FADE}=require(process.argv[2]+'/empyrea.js');
const {effectLifetime}=require(process.argv[2]+'/effects.js');
for(const rate of [20,30,60,120])for(const picks of [[],[0],[1,1],[0,2]]){
 const g=new Game();g.riteEnabled=true;g.hero=1;g.enemies=[];g.rite.gauge=4;
 const tick=t=>{for(let i=0;i<Math.ceil(t*rate);i++)g.update(1/rate);};
 const prayer=()=>g.fxEvents.filter(e=>e.rite?.type==='prayer');
 g.riteDashPress();tick(.40);g.riteDashRelease();assert.equal(g.rite.phase,'prayer');assert.equal(prayer().length,1);const id=prayer()[0].id,origin=[prayer()[0].x,prayer()[0].y,prayer()[0].z];
 tick(.2);
 for(const c of picks){assert(g.riteSkill(c));tick(.31);}
 if(picks.length<2){while(g.rite.phase==='prayer')g.update(1/rate);}else while(g.rite.phase==='prayer')g.update(1/rate);
 const release=g.fxEvents.findLast(e=>e.rite?.type==='purity'||e.rite?.type==='chaos');
 assert(release);assert.equal(release.rite.strength,picks.length);assert.equal(release.rite.type,picks.length===2&&picks[0]===picks[1]?'purity':'chaos');
 const fading=prayer()[0];assert(fading&&fading.id===id);assert.deepEqual([fading.x,fading.y,fading.z],origin);
 assert(Number.isFinite(fading.rite.fadeAge));assert.equal(effectLifetime(fading),fading.rite.fadeAge+RITE_PRAYER_FADE);
 assert.equal(ritePrayerAlpha(fading.rite.fadeAge,fading.rite.fadeAge),1);
 tick(.31);assert.equal(prayer().length,0);
}
assert.equal(ritePrayerAlpha(4.99),1);
let peak=0;let previous=1;for(let i=0;i<=24;i++){const a=ritePrayerAlpha(2+i/100,2);assert(a<=previous+1e-8);previous=a;}
for(let i=0;i<=100;i++){const e={id:1,x:0,y:0,z:0,angle:0,rite:{type:'prayer',strength:0,fadeAge:2}};const m=new Mesh();drawRite(m,e,i/40);const a=m.finish();assert(a.every(Number.isFinite));peak=Math.max(peak,a.length/7);const cue=ritePrayerCue('prayer','ripple',i/100);assert(cue.weight>=0&&cue.weight<=1&&cue.open>=0&&cue.open<=1);}
assert(peak>0&&peak<14000,peak);
console.log('PASS Prayer visual continuity, 0/1/2 picks, Purity/Chaos same release, exact fixed origin, cleanup and four rates; peak verts',peak);
