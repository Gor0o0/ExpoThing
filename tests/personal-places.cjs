const assert=require('node:assert/strict');
const {addPersonalPlace,removePersonalPlace,validatePlaces,decodePlaces,encodePlaces,placeRegion,reviewPersonalPlace,PLACE_LIMIT}=require(process.argv[2]+'/personal-places.js');
const {customWaypointAt,CUSTOM_WAYPOINT_ID}=require(process.argv[2]+'/custom-waypoint.js');
const {defaultMapView,mapViewBox,centerMapPlayer}=require(process.argv[2]+'/map-view.js');
const {waypointGuidance}=require(process.argv[2]+'/waypoint.js');
const {WORLD_MAP}=require(process.argv[2]+'/world-regions.js');
const {hubTravelGate,isletTravelGate}=require(process.argv[2]+'/island.js');
const {SoloSlotStore,SoloSession,slotKey}=require(process.argv[2]+'/solo-slots.js');
const {Game}=require(process.argv[2]+'/play.js');
const points=[[0,20],[-3,18.8],[5,18],[0,10],[0,-5],[0,-15]].map(([x,z])=>customWaypointAt(x,z,false));
assert(points.every(Boolean));
let places=[];
for(let i=0;i<PLACE_LIMIT;i++){const r=addPersonalPlace(places,points[i],false);assert.equal(r.status,'added');places=r.places;assert.equal(places.at(-1).id,i+1);}
assert.equal(addPersonalPlace(places,points[5],false).status,'full');
assert.equal(addPersonalPlace(places,points[0],false).status,'duplicate');
assert.equal(addPersonalPlace([], {x:0,z:1000,zone:'mainland'}, false).status,'invalid');
assert.equal(addPersonalPlace([], {x:NaN,z:20,zone:'mainland'}, false).status,'invalid');
assert.equal(addPersonalPlace([], {x:0,z:60.5,zone:'islet'}, false).status,'invalid');
const islet=customWaypointAt(0,60.5,true);assert(islet&&islet.zone==='islet');
const own=addPersonalPlace([],islet,true).places;assert.equal(own.length,1);assert.deepEqual(decodePlaces(encodePlaces(own,true),false),[]);
assert.equal(placeRegion(places[0]),'Остров ветров');
const original=places;
places=removePersonalPlace(places,3);assert.equal(places.length,4);assert.equal(original.length,5,'previous UI snapshots remain immutable');
const r=addPersonalPlace(places,points[5],false);assert.equal(r.status,'added');assert.equal(r.places.find(p=>p.id===3).z,points[5].z);
assert.strictEqual(removePersonalPlace(places,8),places);
const malformed=[{...points[0],id:1},{...points[1],id:1},{...points[0],id:2},{...points[2],id:99},{x:NaN,z:0,zone:'mainland',id:3},{...islet,id:4},{...points[3],id:5}];
assert.deepEqual(validatePlaces(malformed,false).map(p=>p.id),[1,5]);
assert.deepEqual(decodePlaces('bad',false),[]);assert.deepEqual(decodePlaces(undefined,false),[]);
// Slot record remains backward compatible. Bad optional field does not
// erase progress. Explicit saved bookmark data uses existing generations.
let data=new Map(),fail=false;const io={read:k=>data.get(k)??null,write:(k,v)=>{if(fail)throw Error('quota');data.set(k,v);}};
const store=new SoloSlotStore(io,()=>1000);
const first=new SoloSession(store,store.create(1)),second=new SoloSession(store,store.create(2));
assert.deepEqual(first.places(false),[]);assert.deepEqual(second.places(false),[]);
assert(first.saveProgress({...first.progress,keeper:'complete',collected:1}));
assert(first.saveWaypoint({id:'crystal-1'}));const before=store.inspect(1).record.payload;
assert(first.savePlaces(original,false));assert.deepEqual(first.places(false),original);
const after=store.inspect(1).record.payload;
for(const k of ['progress','party','waypoint','tracking','createdAt','imported'])assert.deepEqual(after[k],before[k]);
assert.deepEqual(new SoloSession(store,store.inspect(1)).places(false),original);
assert.deepEqual(new SoloSession(store,store.inspect(2)).places(false),[]);
assert(second.savePlaces(own,true));assert.deepEqual(first.places(false),original);
fail=true;assert(!first.savePlaces(places,false));assert(first.dirty);assert.deepEqual(new SoloSession(store,store.inspect(1)).places(false),original);
fail=false;assert(first.flush());assert.deepEqual(new SoloSession(store,store.inspect(1)).places(false),places);
const slot=store.inspect(1);const record=JSON.parse(data.get(slotKey(1,slot.bank)));record.payload.places={broken:true};data.set(slotKey(1,slot.bank),JSON.stringify(record));
const broken=new SoloSession(store,store.inspect(1));assert.deepEqual(broken.places(false),[]);assert.equal(broken.progress.keeper,'complete');assert.equal(broken.progress.collected,1);
assert(store.remove(1,true));assert.deepEqual(new SoloSession(store,store.create(1)).places(false),[]);assert.deepEqual(new SoloSession(store,store.inspect(2)).places(true),own);
for(const hero of [0,1]){const g=new Game();g.riteEnabled=true;g.hero=hero;const gameBefore=JSON.stringify(g);let p=addPersonalPlace([],customWaypointAt(g.x,g.z,g.mainComplete),g.mainComplete);assert.equal(p.status,'added');assert.equal(JSON.stringify(g),gameBefore);}
console.log('PASS personal places: bounded independent bookmarks, duplicates, water/locked-islet validation, stable IDs, corruption-safe optional slot field, atomic failure retry, slot separation/deletion, no gameplay mutation both heroes');

// The read-only review uses the same true current-island / next-gate
// distance as selecting a waypoint, but frames the actual final bookmark.
let reviewed=0;
for(const hero of [0,1])for(const zone of ['mainland','islet'])for(const unlocked of [false,true])for(const zoom of [1,3,6]){
 const g=new Game();g.riteEnabled=true;g.hero=hero;g.travelZone=zone;g.mainComplete=unlocked;
 g.x=zone==='mainland'?-3:0;g.z=zone==='mainland'?18.8:61;
 const view={...defaultMapView(),zoom},before=JSON.stringify(g),oldView=JSON.stringify(view);
 for(const place of [...original,...own]){
  const oldPlace=JSON.stringify(place),guide=waypointGuidance({...g,yaw:0},CUSTOM_WAYPOINT_ID,place);
  const review=reviewPersonalPlace(view,g,place);
  if(!guide){assert.equal(review,null);continue;}
  assert.deepEqual({distance:review.distance,throughGate:review.throughGate},{distance:guide.distance,throughGate:guide.throughGate});
  assert.equal(review.throughGate,zone!==place.zone);
  const destination=review.throughGate?(zone==='islet'?isletTravelGate:hubTravelGate):place;
  assert.equal(review.distance,Math.round(Math.hypot(g.x-destination.x,g.z-destination.z)));
  const x=place.x-WORLD_MAP.minX,z=place.z-WORLD_MAP.minZ,box=mapViewBox(review.view);
  assert.deepEqual(review.view,centerMapPlayer(view,x,z));
  assert(x>=box.x&&x<=box.x+box.span&&z>=box.y&&z<=box.y+box.span);
  assert.equal(review.view.zoom,Math.max(2,zoom));
  assert.equal(JSON.stringify(place),oldPlace);reviewed++;
 }
 assert.equal(JSON.stringify(g),before);assert.equal(JSON.stringify(view),oldView);
 assert.equal(reviewPersonalPlace(view,g,{x:NaN,z:0,zone:'mainland',id:1}),null);
 assert.equal(reviewPersonalPlace(view,g,{x:0,z:1000,zone:'mainland',id:1}),null);
}
console.log('PASS '+reviewed+' personal-place read-only reviews: correct local/next-gate distance, locked-islet and invalid rejection, bounded view of final point, both heroes/three zooms, no gameplay or save mutation');
