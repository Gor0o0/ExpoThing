const assert=require('node:assert/strict');
const {encodeSavedWaypoint,decodeSavedWaypoint,waypointGuidance}=require(process.argv[2]+'/waypoint.js');
const {Game}=require(process.argv[2]+'/play.js');
const {enemyMarkerSnapshot}=require(process.argv[2]+'/minimap.js');
const {CUSTOM_WAYPOINT_ID,customWaypointAt}=require(process.argv[2]+'/custom-waypoint.js');
const fromGame=g=>({...g,...enemyMarkerSnapshot(g.enemies),northMask:g.northMask,travelZone:g.travelZone,yaw:g.yaw});
const custom={id:CUSTOM_WAYPOINT_ID,point:customWaypointAt(2.03,23.08,false)};
const islet={id:CUSTOM_WAYPOINT_ID,point:customWaypointAt(0,61,true)};
assert.equal(encodeSavedWaypoint(null),null);
for(const id of ['trial-next','wind-cache-target','spirit-0','spirit-99'])assert.equal(encodeSavedWaypoint({id}),null);
for(const point of [undefined,{x:53,z:5,zone:'mainland'},{x:0,z:61,zone:'mainland'},{x:NaN,z:0,zone:'mainland'}])
 assert.equal(encodeSavedWaypoint({id:CUSTOM_WAYPOINT_ID,point}),null);
for(const dt of [1/20,1/30,1/60,1/120])for(const hero of [0,1]){
 const g=new Game();g.hero=hero;g.update(dt);
 const world=fromGame(g),before=JSON.stringify(g);
 for(const selection of [custom,{id:'crystal-0'},{id:'keeper'}]){
  const restored=decodeSavedWaypoint(encodeSavedWaypoint(selection),world);
  assert.deepEqual(restored,selection);assert(waypointGuidance(world,restored.id,restored.point));
 }
 for(const raw of [null,'','{','null','[]','"crystal-0"','{}','{"id":42}','{"id":"hidden"}','{"id":"shrine"}','{"id":"crystal-22"}',
  '{"id":"trial-next"}','{"id":"spirit-0"}','{"id":"wind-cache-target"}','{"id":"custom-point","point":{"x":"2","z":23,"zone":"mainland"}}',
  '{"id":"custom-point","point":{"x":53,"z":5,"zone":"mainland"}}','{"id":"custom-point","point":{"x":0,"z":61,"zone":"mainland"}}'])
  assert.equal(decodeSavedWaypoint(raw,world),null,raw);
 assert.equal(decodeSavedWaypoint(encodeSavedWaypoint({id:'crystal-0'}),{...world,collected:world.collected|1}),null);
 assert.equal(decodeSavedWaypoint(encodeSavedWaypoint(islet),world),null);
 const unlocked={...world,mainComplete:true};
 assert.deepEqual(decodeSavedWaypoint(encodeSavedWaypoint(islet),unlocked),islet);
 assert(waypointGuidance(unlocked,islet.id,islet.point).throughGate);
 assert.equal(JSON.stringify(g),before,'navigation saves cannot mutate world');
}
console.log('PASS saved waypoint: stable/public/eligible only, validated custom terrain, locked gate and transient/invalid rejection, both heroes four rates, no world mutation');
