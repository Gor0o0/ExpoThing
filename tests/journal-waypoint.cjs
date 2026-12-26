const assert=require('node:assert/strict');
const {Game}=require(process.argv[2]+'/play.js');
const {journalWaypoint,journalTargetRows}=require(process.argv[2]+'/journal-waypoint.js');
const {waypointMarkers,waypointGuidance,waypointTargetRows}=require(process.argv[2]+'/waypoint.js');
const {journalEntries,filterJournal}=require(process.argv[2]+'/journal.js');
const {isletTravelGate}=require(process.argv[2]+'/island.js');
const {enemyMarkerSnapshot}=require(process.argv[2]+'/minimap.js');
const {MAIN_MASK}=require(process.argv[2]+'/objective.js');
const {encodeProgress,decodeProgress}=require(process.argv[2]+'/currency.js');
for(const dt of [1/20,1/30,1/60,1/120])for(const hero of [0,1]){
 const g=new Game();g.hero=hero;
 g.update(dt);
 const world=()=>({...g,...enemyMarkerSnapshot(g.enemies),northMask:g.northMask});
 const state=()=>JSON.stringify([g.currency,g.collected,g.keeperQuest,g.mechanicQuest,g.observationQuest,g.northQuest,g.mainComplete,g.hp,g.stamina,g.enemies,g.time]);
 const check=(id,expect)=>{const before=state(),s=world(),m=journalWaypoint(s,id);assert.equal(state(),before);if(expect===null)assert.equal(m,null);else{assert(m);assert(expect.includes(m.id));assert(waypointMarkers(s).some(e=>e.id===m.id));assert(waypointGuidance(s,m.id));}return m};
 check('keeper',['keeper']);check('mechanic',['mechanic']);check('observation',['observer']);check('north-watch',null);
 const main=check('main',['crystal-0','crystal-1','crystal-3']);
 assert.equal(main.id,waypointMarkers(world()).filter(m=>m.kind==='crystal'&&m.category==='objectives').sort((a,b)=>Math.hypot(a.x-g.x,a.z-g.z)-Math.hypot(b.x-g.x,b.z-g.z))[0].id);
 g.keeperQuest='seeking';check('keeper',['crystal-0']);g.collected|=1;g.keeperQuest='return';check('keeper',['keeper']);g.keeperQuest='complete';check('keeper',null);
 g.mechanicQuest='seeking';check('mechanic',['station']);g.stationActive=true;g.mechanicQuest='return';check('mechanic',['mechanic']);g.mechanicQuest='complete';check('mechanic',null);
 g.observationQuest='seeking';check('observation',['observation-0','observation-1']);g.observationMask=1;check('observation',['observation-1']);g.observationMask=3;g.observationQuest='return';check('observation',['observer']);g.observationQuest='complete';check('observation',null);check('north-watch',['observer']);
 g.northQuest='seeking';const sentry=waypointMarkers(world()).find(m=>m.kind==='sentry');assert(sentry);check('north-watch',[sentry.id,'combat-trial-start']);
 g.combatTrialCompleted=true;check('north-watch',[sentry.id]);
 g.enemies[Number(sentry.id.slice(7))].hp=0;assert.equal(journalWaypoint(world(),'north-watch'),null,'no dead or undisclosed target');
 g.northQuest='return';check('north-watch',['observer']);g.northQuest='complete';check('north-watch',null);
 g.collected=MAIN_MASK;check('main',['shrine']);g.mainComplete=true;check('main',null);
 const progress=encodeProgress({keeper:'seeking',currency:g.currency,main:{crystals:0,complete:false},observation:{stage:'seeking',mask:1}});
 const restored=new Game();restored.restoreProgress(decodeProgress(progress));
 const snap={...restored,...enemyMarkerSnapshot(restored.enemies),northMask:restored.northMask};
 assert.equal(journalWaypoint(snap,'keeper').id,'crystal-0');assert.equal(journalWaypoint(snap,'observation').id,'observation-1');
 assert.equal(journalWaypoint({...world(),x:NaN},'main'),null);
}
console.log('PASS: journal manual waypoint selection, revealed eligible map markers only, all quest stages, completed/dead exclusions, unchanged world/save, both heroes four rates');

// Nearby mode is an explicit journal review, not another quest or a new
// waypoint. Check exact default/filtered order and compare the optional
// distances/rank with existing public marker and guidance behavior.
const states=[
 {},
 {keeperQuest:'seeking',mechanicQuest:'return',observationQuest:'seeking',amberQuest:'offered'},
 {keeperQuest:'complete',mechanicQuest:'seeking',observationQuest:'complete',observationMask:3,northQuest:'seeking',amberQuest:'seeking'},
 {keeperQuest:'complete',mechanicQuest:'complete',observationQuest:'complete',observationMask:3,northQuest:'complete',amberQuest:'complete'},
];
let samples=0;
for(const hero of [0,1])for(const zone of ['mainland','islet'])for(const unlocked of [false,true])for(const stage of states)for(const filter of ['all','current','available','completed']){
 const g=new Game();g.hero=hero;g.riteEnabled=true;g.travelZone=zone;g.x=zone==='mainland'?3:0;g.z=zone==='mainland'?17:61;g.mainComplete=unlocked;
 Object.assign(g,stage);
 const s={...g,...enemyMarkerSnapshot(g.enemies),mainCount:g.mainCount,northMask:g.northMask};
 const entries=filterJournal(journalEntries(s),filter),before=JSON.stringify(entries),actor=JSON.stringify(g),raw=JSON.stringify(s);
 const standard=journalTargetRows(s,entries);
 assert.deepEqual(standard.map(row=>row.entry),entries);assert(standard.every(row=>row.distance===null&&!row.throughGate));
 assert.deepEqual(standard.map(row=>row.target),entries.map(e=>journalWaypoint(s,e.id)));
 const nearby=journalTargetRows(s,entries,true),known=waypointTargetRows(s,standard.flatMap(row=>row.target?[row.target]:[]),true);
 assert.deepEqual([...nearby].map(row=>row.entry.id).sort(),entries.map(row=>row.id).sort());
 let unreviewed=false,lastDistance=-Infinity,lastGate=false;
 for(const row of nearby){
  const route=known.find(k=>k.id===row.target?.id);
  if(!route){unreviewed=true;assert.equal(row.distance,null);continue;}
  assert(!unreviewed);assert.equal(row.distance,route.distance);assert.equal(row.throughGate,route.throughGate);
  const target=row.throughGate?isletTravelGate:row.target;
  const distance=Math.hypot(s.x-target.x,s.z-target.z);
  assert.equal(row.distance,Math.round(distance));
  if(lastGate===row.throughGate)assert(distance>=lastDistance-1e-8);
  else assert(row.throughGate&&!lastGate);
  lastDistance=distance;lastGate=row.throughGate;
  assert.equal(waypointGuidance(s,row.target.id).distance,row.distance);
 }
 const tail=standard.filter(row=>!known.some(k=>k.id===row.target?.id)).map(row=>row.entry.id);
 assert.deepEqual(nearby.filter(row=>row.distance===null).map(row=>row.entry.id),tail);
 for(const target of known){
  const ids=rows=>rows.filter(r=>r.target?.id===target.id).map(r=>r.entry.id);
  assert.deepEqual(ids(nearby),ids(standard),'shared target preserves filtered order');
 }
 if(zone==='islet'&&unlocked)assert.deepEqual(nearby.filter(row=>row.distance!==null).map(row=>row.entry.id),standard.filter(row=>row.target).map(row=>row.entry.id),'same next gate retains order');
 if(stage.observationQuest!=='complete')assert(!nearby.some(r=>r.entry.id==='north-watch'));
 if(!stage.amberQuest)assert(!nearby.some(r=>r.entry.id==='amber-camp'));
 assert.equal(JSON.stringify(entries),before);assert.equal(JSON.stringify(g),actor);assert.equal(JSON.stringify(s),raw);samples++;
}
console.log('PASS '+samples+' optional journal proximity reviews: exact default filters, known-only membership, local/gate distance & stable shared ties, completed/unavailable tail, no gameplay or save mutation');
