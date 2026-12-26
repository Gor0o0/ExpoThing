const assert=require('node:assert/strict');
const path=process.argv[2],{Game}=require(path+'/play.js');
const {REST_WAYPOINTS,restWaypointForId}=require(path+'/rest-waypoint.js');
const {REST_SITES,restSiteNearby}=require(path+'/rest-sites.js');
const {height,isletTravelGate}=require(path+'/island.js');
const {waypointGuidance,activeMapWaypoint,waypointMarkers,encodeSavedWaypoint,decodeSavedWaypoint}=require(path+'/waypoint.js');
const {explorationMarkers,defaultMapFilters}=require(path+'/exploration-map.js');
const {explorationOverview}=require(path+'/exploration-overview.js');
const {enemyMarkerSnapshot}=require(path+'/minimap.js');
const {SoloSlotStore,SoloSession}=require(path+'/solo-slots.js');
assert.equal(REST_WAYPOINTS.length,2);
for(const [i,p] of REST_WAYPOINTS.entries()){
 const s=REST_SITES[i];assert.deepEqual(p,{id:'rest-'+s.id,label:s.name,x:s.x,z:s.z,r:s.r,zone:'mainland'});
 assert.equal(restSiteNearby('mainland',p.x,height(p.x,p.z),p.z),i);
 assert.equal(restWaypointForId(p.id),p);
}
for(const bad of [null,undefined,{},[],0,true,'rest-secret','rest-','rest-tea-porch ','tea-porch','rest-99'])assert.equal(restWaypointForId(bad),undefined);
const all=s=>explorationMarkers(s,defaultMapFilters());
for(const dt of [.05,1/30,1/60,1/120])for(const hero of [0,1]){
 const g=new Game();g.riteEnabled=true;g.hero=hero;g.update(dt);
 const s={...g,...enemyMarkerSnapshot(g.enemies),northMask:g.northMask,travelZone:g.travelZone,yaw:g.yaw};
 const before=JSON.stringify(g),markers=all(s),known=waypointMarkers(s),overview=explorationOverview(s,'mainland');
 assert(!markers.some(m=>m.id.startsWith('rest-'))&&!known.some(m=>m.id.startsWith('rest-')));
 for(const p of REST_WAYPOINTS){
  const guidance=waypointGuidance(s,p.id),active=activeMapWaypoint(s,p.id),distance=Math.round(Math.hypot(p.x-s.x,p.z-s.z));
  assert.deepEqual(active,{x:p.x,z:p.z,label:p.label,distance,throughGate:false});
  assert.equal(guidance.distance,distance);assert.equal(guidance.label,p.label);assert(!guidance.throughGate);
  const approach={...s,x:p.x+p.r+.1,z:p.z};
  assert(!waypointGuidance(approach,p.id).near,'arrow remains visible until actual rest interaction radius');
  assert(waypointGuidance({...s,x:p.x+p.r-.01,z:p.z},p.id).near);
  const saved=encodeSavedWaypoint({id:p.id});assert.deepEqual(decodeSavedWaypoint(saved,s),{id:p.id});
  const locked={...s,travelZone:'islet',x:0,z:60.5,mainComplete:false};
  assert.equal(waypointGuidance(locked,p.id),null);assert.equal(activeMapWaypoint(locked,p.id),null);assert.equal(decodeSavedWaypoint(saved,locked),null);
  const island={...locked,mainComplete:true,yaw:.7};
  const through=waypointGuidance(island,p.id),pin=activeMapWaypoint(island,p.id);
  const gateDistance=Math.round(Math.hypot(isletTravelGate.x-island.x,isletTravelGate.z-island.z));
  assert(through.throughGate&&pin.throughGate);assert.equal(through.distance,gateDistance);
  assert.deepEqual(pin,{x:p.x,z:p.z,label:p.label,distance:gateDistance,throughGate:true});
  assert(Math.abs(through.angle-(Math.atan2(isletTravelGate.x-island.x,-(isletTravelGate.z-island.z))-island.yaw)*180/Math.PI)<1e-10);
  assert.deepEqual(decodeSavedWaypoint(saved,island),{id:p.id});
 }
 assert.equal(waypointGuidance(s,'rest-secret'),null);assert.equal(decodeSavedWaypoint('{"id":"rest-secret"}',s),null);
 assert.deepEqual(all(s),markers);assert.deepEqual(waypointMarkers(s),known);assert.deepEqual(explorationOverview(s,'mainland'),overview);assert.equal(JSON.stringify(g),before);
}
// New selections are ordinary optional slot waypoints, not quest save
// fields. Existing legacy slots and their old active/custom targets survive.
const mem=new Map(),store=new SoloSlotStore({read:k=>mem.get(k)??null,write:(k,v)=>mem.set(k,v)},()=>1000);
const first=new SoloSession(store,store.create(1)),second=new SoloSession(store,store.create(2));
const g=new Game(),world={...g,...enemyMarkerSnapshot(g.enemies),travelZone:g.travelZone,yaw:g.yaw};
assert(first.saveWaypoint({id:'crystal-0'}));const before=store.inspect(1).record.payload;
assert(first.saveWaypoint({id:REST_WAYPOINTS[0].id}));
assert.deepEqual(new SoloSession(store,store.inspect(1)).waypoint(world),{id:REST_WAYPOINTS[0].id});
assert.equal(second.waypoint(world),null);
const after=store.inspect(1).record.payload;for(const k of ['progress','party','tracking','places','createdAt','imported'])assert.deepEqual(after[k],before[k]);
assert(first.saveWaypoint(null));assert.equal(first.waypoint(world),null);
console.log('PASS optional public rest navigation: 16 both-hero/frame targets, exact interaction radius, cross-gate and locked reject, save/slot compatibility, default map/progress/ledger unchanged');
