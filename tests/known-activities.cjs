const assert=require('node:assert/strict');
const dir=process.argv[2];
const {knownActivities,explorationOverview}=require(dir+'/exploration-overview.js');
const {waypointMarkers,waypointGuidance}=require(dir+'/waypoint.js');
const {Game}=require(dir+'/play.js');
const {enemyMarkerSnapshot}=require(dir+'/minimap.js');
for(const dt of [1/20,1/30,1/60,1/120])for(const hero of [0,1]){
 const g=new Game();g.hero=hero;g.update(dt);
 const s={...g,...enemyMarkerSnapshot(g.enemies),northMask:g.northMask,travelZone:g.travelZone,yaw:g.yaw};
 const before=JSON.stringify(g),source=JSON.stringify(s);
 const read=(state,zone='mainland')=>{
  const rows=knownActivities(state,zone),overview=explorationOverview(state,zone);
  if(!overview){assert.deepEqual(rows,[]);return rows;}
  assert.deepEqual(overview.activities,{known:rows.length,done:rows.filter(r=>r.done).length});
  assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
  const known=waypointMarkers(state);
  for(const row of rows)if(row.target){
   assert(known.some(m=>m.id===row.target.id));
   assert(waypointGuidance(state,row.target.id));
  }
  return rows;
 };
 const get=(state,id,zone='mainland')=>read(state,zone).find(r=>r.id===id);
 const rows=read(s);
 assert.deepEqual(rows.map(r=>r.id),['puzzle','trial','combat-trial']);
 assert.deepEqual(rows.map(r=>r.target.id),['puzzle-0','trial-start','combat-trial-start']);
 assert.equal(get(s,'wind-cache'),undefined);assert.deepEqual(read(s,'islet'),[]);
 assert.equal(get({...s,puzzleMask:1},'puzzle').status,'1/2');
 assert.equal(get({...s,puzzleMask:1},'puzzle').target.id,'puzzle-1');
 assert.equal(get({...s,puzzleMask:2},'puzzle').target.id,'puzzle-0');
 assert.deepEqual(get({...s,puzzleMask:3},'puzzle'),{id:'puzzle',title:'Ветряная головоломка',status:'Решено · 2/2',done:true,target:null});
 const live={...s,trialActive:true,trialNext:2,windCacheProgress:'discovered',windCacheActive:true,combatTrialActive:true};
 const active=read(live);assert.equal(active.length,4);
 assert.equal(get(live,'trial').target.id,'trial-next');assert.equal(get(live,'trial').status,'В процессе · 2/4');
 assert.equal(get(live,'wind-cache').target.id,'wind-cache-target');
 assert.equal(get({...live,windCacheActive:false},'wind-cache').target.id,'wind-cache-start');
 assert.equal(get(live,'combat-trial').status,'В процессе');
 const completed={...s,mainComplete:true,puzzleMask:3,trialCompleted:true,combatTrialCompleted:true,windCacheProgress:'complete',isletVanes:13};
 for(const row of read(completed))assert(row.done&&!row.target);
 assert.equal(get({...completed,trialActive:true,trialNext:0},'trial').target.id,'trial-next');
 assert.equal(get({...completed,combatTrialActive:true},'combat-trial').target.id,'combat-trial-start');
 assert.equal(get({...completed,windCacheActive:true},'wind-cache').target,null);
 const south={...s,mainComplete:true,isletVanes:1};
 assert.deepEqual(read(south,'islet').map(r=>[r.id,r.status,r.target.id]),[['islet-vane','1/2','islet-vane-1']]);
 assert(waypointGuidance(south,'islet-vane-1').throughGate);
 assert.deepEqual(read(completed,'islet').map(r=>[r.status,r.done,r.target]),[['Решено · 2/2',true,null]]);
 assert.equal(JSON.stringify(s),source);assert.equal(JSON.stringify(g),before);
}
console.log('PASS known-only activity list and same grouped progress count, next eligible targets, hidden/locked rejection, completed and replay states, both heroes four rates, no world mutation');
