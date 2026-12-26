const assert=require('node:assert/strict');
const {Game}=require(process.argv[2]+'/play.js');
const {journalWaypoint,toggleJournalWaypoint}=require(process.argv[2]+'/journal-waypoint.js');
const {CUSTOM_WAYPOINT_ID}=require(process.argv[2]+'/custom-waypoint.js');
const {waypointMarkers}=require(process.argv[2]+'/waypoint.js');
const {enemyMarkerSnapshot}=require(process.argv[2]+'/minimap.js');
for(const dt of [1/20,1/30,1/60,1/120])for(const hero of [0,1]){
 const g=new Game();g.hero=hero;g.update(dt);
 const world=()=>({...g,...enemyMarkerSnapshot(g.enemies),northMask:g.northMask});
 function check(id,expected,current){
  const before=JSON.stringify(g),s=world(),target=journalWaypoint(s,id),next=toggleJournalWaypoint(target,current);
  assert.equal(target?.id??null,expected);
  assert.equal(next,expected?(current===expected?null:expected):current);
  if(target)assert(waypointMarkers(s).some(m=>m.id===target.id));
  assert.equal(JSON.stringify(g),before);
 }
 check('keeper','keeper',null);check('keeper','keeper','keeper');check('keeper','keeper',CUSTOM_WAYPOINT_ID);
 check('north-watch',null,CUSTOM_WAYPOINT_ID);
 g.keeperQuest='seeking';check('keeper','crystal-0','keeper');check('keeper','crystal-0','crystal-0');
 g.keeperQuest='return';check('keeper','keeper','crystal-0');
 g.keeperQuest='complete';check('keeper',null,CUSTOM_WAYPOINT_ID);
 check('mechanic','mechanic','keeper');check('observation','observer',null);
}
console.log('PASS direct journal waypoint toggle/clear/replacement, same known targets across phases, unavailable/done no mutation, both heroes four rates');
