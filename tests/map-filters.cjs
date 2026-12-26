const assert=require('node:assert/strict');
const path=process.argv[2],{Game}=require(path+'/play.js');
const {defaultMapFilters,explorationMarkers}=require(path+'/exploration-map.js');
const {mapFilterMask,mapFiltersFromMask,decodeMapFilters,encodeMapFilters,ALL_MAP_CATEGORIES}=require(path+'/map-filters.js');
const {activeMapWaypoint,waypointGuidance}=require(path+'/waypoint.js');
const {visibleExplorationMarkers,explorationOverview}=require(path+'/exploration-overview.js');
const {enemyMarkerSnapshot}=require(path+'/minimap.js');
assert.equal(ALL_MAP_CATEGORIES,15);
assert.deepEqual(decodeMapFilters(null),defaultMapFilters());
for(const bad of [undefined,true,false,0,15,{},[], '',' 0','01','15 ','16','-1','1.5','NaN','x','00000000000000'])assert.deepEqual(decodeMapFilters(bad),defaultMapFilters());
for(const bad of [NaN,Infinity,-1,16,1.5])assert.deepEqual(mapFiltersFromMask(bad),defaultMapFilters());
for(let mask=0;mask<=15;mask++){
 const filters=mapFiltersFromMask(mask);
 assert.equal(mapFilterMask(filters),mask);
 assert.equal(encodeMapFilters(filters),String(mask));
 assert.deepEqual(decodeMapFilters(String(mask)),filters);
}
assert.deepEqual(mapFiltersFromMask(0),{objectives:false,npc:false,crystals:false,spirits:false});
for(const dt of [.05,1/30,1/60,1/120])for(const hero of [0,1]){
 const g=new Game();g.hero=hero;g.riteEnabled=true;g.update(dt);
 const s={...g,...enemyMarkerSnapshot(g.enemies),northMask:g.northMask,travelZone:g.travelZone,yaw:g.yaw};
 const full=explorationMarkers(s,defaultMapFilters()),before=JSON.stringify(g),guide=waypointGuidance(s,'crystal-0'),pin=activeMapWaypoint(s,'crystal-0'),overview=explorationOverview(s,s.travelZone);
 assert(guide&&pin);
 for(let mask=0;mask<=15;mask++){
  const filters=decodeMapFilters(String(mask)),selected=explorationMarkers(s,filters);
  assert.deepEqual(selected,full.filter(m=>filters[m.category]));
  assert.deepEqual(visibleExplorationMarkers(selected,true),selected.filter(m=>m.state!=='done'));
  assert.deepEqual(waypointGuidance(s,'crystal-0'),guide);
  assert.deepEqual(activeMapWaypoint(s,'crystal-0'),pin);
  assert.deepEqual(explorationOverview(s,s.travelZone),overview);
  assert(!selected.some(m=>m.id==='wind-cache-start'||m.id==='crystal-22'||m.id==='islet-travel'));
 }
 assert.equal(JSON.stringify(g),before);
}
console.log('PASS 16 category masks, canonical/corruption-safe preference, 128 hero/frame visibility variants; known markers only, unchanged guidance/progress/overview');
