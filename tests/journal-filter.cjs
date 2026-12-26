const assert=require('node:assert/strict');
const {journalEntries,journalFilterCounts,filterJournal}=require(process.argv[2]+'/journal.js');
const {Game}=require(process.argv[2]+'/play.js');
const ids=entries=>entries.map(e=>e.id);
for(const dt of [1/20,1/30,1/60,1/120])for(const hero of [0,1]){
 const g=new Game();g.hero=hero;g.update(dt);
 const data=()=>({...g,mainCount:g.mainCount,northMask:g.northMask});
 function check(expected,filter,listed){
  const before=JSON.stringify(g),entries=journalEntries(data());
  assert.deepEqual(journalFilterCounts(entries),expected);
  assert.deepEqual(ids(filterJournal(entries,filter)),listed);
  assert.deepEqual(ids(filterJournal(entries,'all')),ids(entries));
  assert.equal(JSON.stringify(g),before);
 }
 check({all:4,current:1,available:3,completed:0},'current',['main']);
 check({all:4,current:1,available:3,completed:0},'available',['keeper','mechanic','observation']);
 check({all:4,current:1,available:3,completed:0},'completed',[]);
 g.keeperQuest='seeking';check({all:4,current:2,available:2,completed:0},'current',['main','keeper']);
 g.keeperQuest='return';check({all:4,current:2,available:2,completed:0},'current',['keeper','main']);
 g.keeperQuest='complete';check({all:4,current:1,available:2,completed:1},'completed',['keeper']);
 g.observationQuest='complete';g.observationMask=3;check({all:5,current:1,available:2,completed:2},'available',['mechanic','north-watch']);
 g.northQuest='return';check({all:5,current:2,available:1,completed:2},'current',['north-watch','main']);
 g.northQuest='complete';g.mainComplete=true;g.mechanicQuest='complete';
 check({all:5,current:0,available:0,completed:5},'current',[]);
 check({all:5,current:0,available:0,completed:5},'completed',['main','keeper','mechanic','observation','north-watch']);
}
console.log('PASS journal filter counts, ready-first current view, authored default ordering, only known entries, empty states, no game mutation, both heroes four rates');
