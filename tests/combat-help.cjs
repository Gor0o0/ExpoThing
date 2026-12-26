const assert=require('node:assert/strict');
const base=process.argv[2];
const {COMBAT_HELP_HEROES,initialCombatHelpHero,combatHelpRows}=require(base+'/combat-help.js');
const {Game}=require(base+'/play.js');
const {height}=require(base+'/island.js');

assert.deepEqual(COMBAT_HELP_HEROES,[{id:'lissa',label:'Лисса'},{id:'yuki',label:'Юки'}]);
assert.equal(initialCombatHelpHero(false),'lissa');
assert.equal(initialCombatHelpHero(true),'yuki');
const lissa=combatHelpRows('lissa'),yuki=combatHelpRows('yuki');
assert.deepEqual(lissa.map(r=>r.title),['Атака','Рывок и ответ','Печать','Разрез','Смена героя']);
assert.deepEqual(yuki.map(r=>r.title),['Обычная атака Юки','Три активных навыка','Молитва','Область и Клятва','Дальность','Смена героя']);
assert(lissa.every(row=>row.touch&&row.key));
assert(yuki.every(row=>row.touch&&row.key));
const oath=yuki.find(r=>r.title==='Область и Клятва');
assert.match(oath.touch,/от одного до трёх навыков за 8 с/);
assert.match(oath.touch,/После 1-го или 2-го нажми «Клятва»/);
assert.match(oath.touch,/после 3-го или по истечении времени/);
assert.match(oath.touch,/сильнее и шире заключительный удар/);
assert.match(oath.key,/→ R \(после 1-го или 2-го выбора\)/);
const range=yuki.find(r=>r.title==='Дальность');
assert.match(range.touch,/10 м/);
assert.match(range.touch,/6,5 м/);
assert.match(range.touch,/сохраняют выбранную при открытии точку/);
const step=(g,n)=>{for(let i=0;i<Math.ceil(n*60);i++)g.update(1/60)};
const setup=(hero=1)=>{
 const g=new Game();g.riteEnabled=true;g.hero=hero;g.x=10;g.z=-32;g.y=g.supportY=height(g.x,g.z);g.enemies=[];return g;
};
const enemy=(x,z,hp=100)=>({x,z,homeX:x,homeZ:z,hp,stun:20,windup:0,cooldown:10,flash:-5,face:0});
for(const hero of [0,1]){
 const g=setup(hero),snapshot=JSON.stringify(g,(_,v)=>v instanceof Set?[...v]:v);
 for(const id of ['lissa','yuki','yuki','lissa'])combatHelpRows(id);
 assert.equal(JSON.stringify(g,(_,v)=>v instanceof Set?[...v]:v),snapshot);
}
for(const choices of [1,2,3]){
 const g=setup();g.charge=3;g.enemies=[enemy(18,-32)];
 g.ultimate();assert.equal(g.rite.phase,'domain');assert.equal(g.rite.until-g.time,8);
 assert.deepEqual(g.rite.origin,[18,height(18,-32),-32]);
 step(g,.21);
 for(let i=0;i<choices;i++){
  assert(g.riteSkill(i));assert.equal(g.rite.picks.length,i+1);
  // A new commit must not omit the chosen skill's own recovery.
  if(i===choices-1&&choices<3)g.ultimate();
  step(g,.34);
 }
 assert.equal(g.rite.phase,'finish');assert.equal(g.rite.action,'oath');
 const fx=g.fxEvents.find(e=>e.rite?.type==='oath');
 assert.equal(fx.rite.strength,choices);
 assert.equal(g.enemies[0].hp,100-choices-(3+choices));
 assert.equal(fx.x,18);assert.equal(fx.z,-32);
}
console.log('PASS combat help hero selector has distinct factual read-only controls; Yuki 1/2 voluntary early Oath, 3 auto, count and damage, 8 second domain, real medium target; help reads never mutate simulation');
