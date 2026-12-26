const assert=require('node:assert/strict');
const {customWaypointAt,customWaypointFromMap,CUSTOM_WAYPOINT_ID,CUSTOM_WAYPOINT_LABEL}=require(process.argv[2]+'/custom-waypoint.js');
const {waypointGuidance,waypointMarkers}=require(process.argv[2]+'/waypoint.js');
const {defaultMapView,mapViewBox,zoomMap,panMap}=require(process.argv[2]+'/map-view.js');
const {mapX,mapY}=require(process.argv[2]+'/exploration-map.js');
const {Game}=require(process.argv[2]+'/play.js');
const {enemyMarkerSnapshot}=require(process.argv[2]+'/minimap.js');
const point=customWaypointAt(2.03,23.08,false);
assert.deepEqual(point,{x:2,z:23.1,zone:'mainland'});
assert.equal(customWaypointAt(NaN,0,false),null);
assert.equal(customWaypointAt(53,5,false),null,'ocean gap');
assert.equal(customWaypointAt(0,61,false),null,'locked south island');
assert.deepEqual(customWaypointAt(0,61,true),{x:0,z:61,zone:'islet'});
assert.deepEqual(customWaypointAt(61,5,false),{x:61,z:5,zone:'mainland'});
assert.equal(customWaypointAt(70,70,true),null);
for(const view of [defaultMapView(),zoomMap(defaultMapView(),2),panMap(zoomMap(defaultMapView(),2),-10,-20,300)]){
 const box=mapViewBox(view);const u=(mapX(point.x)-box.x)/box.span,v=(mapY(point.z)-box.y)/box.span;
 assert.deepEqual(customWaypointFromMap(view,u,v,false),point);
 assert.equal(customWaypointFromMap(view,-.01,.5,true),null);assert.equal(customWaypointFromMap(view,.5,1.01,true),null);
}
for(const dt of [1/20,1/30,1/60,1/120])for(const hero of [0,1]){
 const g=new Game();g.hero=hero;g.update(dt);
 const world=()=>({...g,...enemyMarkerSnapshot(g.enemies),northMask:g.northMask,travelZone:g.travelZone,yaw:g.yaw});
 const s=world(),before=JSON.stringify(g),known=waypointMarkers(s).map(m=>m.id);
 const guide=waypointGuidance(s,CUSTOM_WAYPOINT_ID,point);
 assert(guide&&guide.id===CUSTOM_WAYPOINT_ID&&guide.label===CUSTOM_WAYPOINT_LABEL&&!guide.throughGate);
 assert.equal(guide.distance,Math.round(Math.hypot(point.x-g.x,point.z-g.z)));
 assert.equal(waypointGuidance(s,CUSTOM_WAYPOINT_ID,null),null);
 assert.equal(waypointGuidance(s,CUSTOM_WAYPOINT_ID,{x:0,z:61,zone:'islet'}),null);
 const unlocked={...s,mainComplete:true};
 const crossing=waypointGuidance(unlocked,CUSTOM_WAYPOINT_ID,{x:0,z:61,zone:'islet'});
 assert(crossing?.throughGate);
 const back=waypointGuidance({...unlocked,travelZone:'islet',x:0,z:61},CUSTOM_WAYPOINT_ID,point);
 assert(back?.throughGate);
 assert.deepEqual(waypointMarkers(s).map(m=>m.id),known,'manual marker never expands known map objects');
 assert.equal(JSON.stringify(g),before);
}
console.log('PASS custom waypoint projection/zoom, dry land, locked water/islet rejection, gate guidance, both heroes four rates, no world mutation');
