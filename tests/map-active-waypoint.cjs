const assert=require('node:assert/strict');
const {activeMapWaypoint,waypointMarkers,waypointGuidance}=require(process.argv[2]+'/waypoint.js');
const {CUSTOM_WAYPOINT_ID,customWaypointAt}=require(process.argv[2]+'/custom-waypoint.js');
const {centerMapPlayer,mapViewBox,defaultMapView}=require(process.argv[2]+'/map-view.js');
const {mapX,mapY}=require(process.argv[2]+'/exploration-map.js');
const {Game}=require(process.argv[2]+'/play.js');
const {enemyMarkerSnapshot}=require(process.argv[2]+'/minimap.js');
for(const dt of [1/20,1/30,1/60,1/120])for(const hero of [0,1]){
 const g=new Game();g.hero=hero;g.update(dt);
 const s={...g,...enemyMarkerSnapshot(g.enemies),northMask:g.northMask,travelZone:g.travelZone,yaw:g.yaw};
 const before=JSON.stringify(g),known=waypointMarkers(s);
 for(const m of known){
  const target=activeMapWaypoint(s,m.id),guide=waypointGuidance(s,m.id);
  assert(target&&guide);
  assert.equal(target.x,m.x);assert.equal(target.z,m.z);
  assert.equal(target.distance,guide.distance);
  assert.equal(target.throughGate,guide.throughGate);
  const box=mapViewBox(centerMapPlayer(defaultMapView(),mapX(target.x),mapY(target.z)));
  assert(box.x<=mapX(target.x)&&mapX(target.x)<=box.x+box.span&&box.y<=mapY(target.z)&&mapY(target.z)<=box.y+box.span);
 }
 for(const id of [null,'shrine','wind-cache-start','crystal-18','islet-travel','spirit-99','non-existing']){
  assert.equal(activeMapWaypoint(s,id),null,id);
 }
 assert.equal(activeMapWaypoint({...s,collected:s.collected|1},'crystal-0'),null);
 const point=customWaypointAt(2.03,23.08,false);
 const custom=activeMapWaypoint(s,CUSTOM_WAYPOINT_ID,point);
 assert.deepEqual(custom,{x:2,z:23.1,label:'Моя точка',distance:Math.round(Math.hypot(2-s.x,23.1-s.z)),throughGate:false});
 assert.equal(activeMapWaypoint(s,CUSTOM_WAYPOINT_ID,null),null);
 assert.equal(activeMapWaypoint(s,CUSTOM_WAYPOINT_ID,{x:0,z:61,zone:'islet'}),null);
 const unlocked={...s,mainComplete:true};
 const islet={x:0,z:61,zone:'islet'};
 const cross=activeMapWaypoint(unlocked,CUSTOM_WAYPOINT_ID,islet);
 assert(cross?.throughGate&&cross.x===0&&cross.z===61);
 assert.equal(cross.distance,waypointGuidance(unlocked,CUSTOM_WAYPOINT_ID,islet).distance);
 const back=activeMapWaypoint({...unlocked,travelZone:'islet',x:0,z:61},CUSTOM_WAYPOINT_ID,point);
 assert(back?.throughGate&&back.x===point.x&&back.z===point.z);
 assert.deepEqual(waypointMarkers(s),known);assert.equal(JSON.stringify(g),before);
}
console.log('PASS active map target focus and guidance distance, completed/hidden/locked rejection, cross-gate and custom points, both heroes four rates, no world mutation');
