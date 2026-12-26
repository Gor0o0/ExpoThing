const assert=require('node:assert/strict');
const path=process.argv[2],{Game}=require(path+'/play.js');
const {waypointTargetRows,waypointGuidance,waypointEligible}=require(path+'/waypoint.js');
const {mapFiltersFromMask}=require(path+'/map-filters.js');
const {visibleExplorationMarkers}=require(path+'/exploration-overview.js');
const {explorationMarkers}=require(path+'/exploration-map.js');
const {enemyMarkerSnapshot}=require(path+'/minimap.js');
const {hubTravelGate,isletTravelGate}=require(path+'/island.js');
for(const hero of [0,1])for(const zone of ['mainland','islet'])for(const unlocked of [false,true])for(const mask of [0,1,2,4,8,15])for(const hideCompleted of [false,true]){
 const g=new Game();g.riteEnabled=true;g.hero=hero;
 const s={...g,...enemyMarkerSnapshot(g.enemies),x:zone==='islet'?0:4,z:zone==='islet'?61:21,travelZone:zone,mainComplete:unlocked,collected:unlocked?11:1,yaw:.7};
 const visible=visibleExplorationMarkers(explorationMarkers(s,mapFiltersFromMask(mask)),hideCompleted);
 const prev=JSON.stringify(s),old=JSON.stringify(visible);
 const known=visible.filter(waypointEligible).flatMap(m=>{const route=waypointGuidance(s,m.id);return route?[{id:m.id,label:route.label,distance:route.distance,throughGate:route.throughGate}]:[]});
 const rows=waypointTargetRows(s,visible);
 assert.deepEqual(rows,known);
 const nearest=waypointTargetRows(s,visible,true);
 assert.deepEqual([...nearest].sort((a,b)=>a.id.localeCompare(b.id)),[...rows].sort((a,b)=>a.id.localeCompare(b.id)));
 let seenGate=false,last=-Infinity;
 for(const row of nearest){
  if(row.throughGate){seenGate=true;const gate=zone==='islet'?isletTravelGate:hubTravelGate;assert.equal(row.distance,Math.round(Math.hypot(s.x-gate.x,s.z-gate.z)));}
  else{assert(!seenGate);assert(row.distance>=last);last=row.distance;}
 }
 assert.deepEqual(nearest.filter(r=>r.throughGate),rows.filter(r=>r.throughGate),'same gate keeps authored order');
 assert.equal(JSON.stringify(s),prev);assert.equal(JSON.stringify(visible),old);
}
const g=new Game(),s={...g,...enemyMarkerSnapshot(g.enemies),x:0,z:0};
const p=(id,x)=>({id:'crystal-'+id,x,z:0,state:'open',kind:'crystal',category:'crystals'});
assert.deepEqual(waypointTargetRows(s,[p(2,1.4),p(1,1.1),p(0,1.1)],true).map(r=>r.id),['crystal-1','crystal-0','crystal-2'],'stable ties, unrounded distance ordering');
assert.deepEqual(waypointTargetRows({...s,x:NaN},[p(1,2)]),[]);
console.log('PASS 96 filter/visibility/location cases, exact existing guidance, local targets before gate routes, stable ties and no mutation');
