const assert=require('node:assert/strict');
const {DEFAULT_RENDER_QUALITY,validateQuality}=require(process.argv[2]+'/quality-setting.js');
const {renderTargetSizes}=require(process.argv[2]+'/render-quality.js');
const {Game}=require(process.argv[2]+'/play.js');
const {restartWorld}=require(process.argv[2]+'/restart-world.js');
assert.equal(DEFAULT_RENDER_QUALITY,'high');assert.equal(new Game().quality,DEFAULT_RENDER_QUALITY);
for(const value of [undefined,null,'','high','HIGH','Balanced','low','balanced ','"balanced"',{},1,true,NaN])assert.equal(validateQuality(value),'high');
assert.equal(validateQuality('balanced'),'balanced');
for(const [w,h] of [[844,390],[640,320],[1080,1920],[2560,1440]]){
 const high=renderTargetSizes(w,h,'high'),balanced=renderTargetSizes(w,h,'balanced');
 assert.deepEqual(renderTargetSizes(w,h,validateQuality(null)),high);
 assert.deepEqual(renderTargetSizes(w,h,validateQuality('balanced')),balanced);
 assert(balanced.sceneWidth<high.sceneWidth&&balanced.sceneHeight<high.sceneHeight);
 assert(balanced.bloomWidth<high.bloomWidth&&balanced.bloomHeight<high.bloomHeight);
}
for(const dt of [1/20,1/30,1/60,1/120])for(const hero of [0,1]){
 const g=new Game();g.hero=hero;g.update(dt);
 g.keeperQuest='seeking';g.currency={...g.currency,ground:1};
 const snapshot=()=>JSON.stringify([g.formationParty,g.keeperQuest,g.currency,g.collected,g.hp,g.stamina,g.time]);
 const before=snapshot();g.quality=validateQuality('balanced');assert.equal(snapshot(),before);
 g.paused=true;assert(restartWorld(g,true));assert.equal(g.quality,'balanced');assert.equal(g.hero,hero);
}
console.log('PASS quality default/malformed fallback, exact existing render profiles, preference-only world preservation, restart preserves choice, both heroes four rates');
