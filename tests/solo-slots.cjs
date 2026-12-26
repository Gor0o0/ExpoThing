const assert=require('node:assert/strict');
const {SoloSlotStore,SoloSession,slotSummary,isLegacyProgress}=require(process.argv[2]+'/solo-slots.js');
const {decodeProgress}=require(process.argv[2]+'/currency.js');
const {Game}=require(process.argv[2]+'/play.js');
const legacy={v:9,keeper:'complete',currency:{ground:3,spirits:[]},main:{crystals:11,complete:true},collected:11,station:true,mechanic:'complete',trial:true,trialBestTenths:105,puzzle:3,combatTrial:true,observation:{stage:'complete',mask:7},northQuest:'complete',windCache:'complete',isletVanes:3,amberQuest:'complete'};
const raw=JSON.stringify(legacy),LEGACY='expothing-keeper-quest-v1',PARTY='expothing-party-v1',WAYPOINT='expothing-map-waypoint-v1',TRACK='expothing-journal-tracking-v1';
assert(isLegacyProgress(raw));assert(isLegacyProgress('{"v":1,"keeper":"complete"}'));assert(!isLegacyProgress('{"v":10,"keeper":"complete"}'));assert(!isLegacyProgress('{"v":9}'));
function adapter(seed={}){
 const data=new Map(Object.entries(seed));let fail=false,readFail=false,partial=false;
 return {data,read(k){if(readFail)throw Error('read');return data.get(k)??null;},write(k,v){if(partial){data.set(k,v.slice(0,20));throw Error('partial');}if(fail)throw Error('quota');data.set(k,v);},fail(v){fail=v;},partial(v){partial=v;},readFail(v){readFail=v;}};
}
let now=1000;const io=adapter({[LEGACY]:raw,[PARTY]:'{"members":[1],"active":1}',[WAYPOINT]:'{"id":"keeper"}',[TRACK]:'none','expothing-render-quality-v1':'balanced'}),store=new SoloSlotStore(io,()=>++now);
const slots=store.list();assert.deepEqual(slots.map(s=>s.status),['saved','empty','empty']);
assert.equal(io.data.get(LEGACY),raw);assert.equal(slots[0].record.payload.progress,raw);assert.equal(slots[0].record.payload.party,io.data.get(PARTY));assert.equal(slots[0].record.payload.waypoint,io.data.get(WAYPOINT));assert.equal(slots[0].record.payload.tracking,'none');
const session1=new SoloSession(store,slots[0]);assert.deepEqual(session1.progress,decodeProgress(raw));assert.deepEqual(session1.party,{members:[1],active:1});assert.equal(session1.tracking,'none');assert.equal(slotSummary(slots[0]).main,3);assert(slotSummary(slots[0]).coins>25);
const game=new Game();game.restoreProgress(session1.progress);assert(game.mainComplete&&game.collected&11&&game.coins>25);
const a=store.create(2);assert(a);assert(!store.create(1));assert(!store.create(2));const session2=new SoloSession(store,a);assert.equal(session2.progress.keeper,'offered');assert.equal(slotSummary(a).coins,0);assert.deepEqual(session2.party,{members:[0,1],active:0});assert.equal(session2.tracking,'auto');
assert(session2.saveProgress({...session2.progress,keeper:'complete',collected:1}));assert(session2.saveParty({members:[0],active:0}));assert(session2.saveTracking('mechanic'));assert(session2.saveWaypoint({id:'crystal-0'}));assert.equal(slotSummary(store.inspect(2)).coins,25);assert.equal(session1.progress.keeper,'complete');assert.equal(store.inspect(1).record.payload.progress,raw);
const b=store.inspect(2);const stale=new SoloSession(store,b);
assert(session2.saveTracking('none'));assert(!stale.saveTracking('auto'),'stale generations cannot overwrite newer saves');
const old=store.inspect(2);io.partial(true);assert(!session2.saveProgress({...session2.progress,keeper:'seeking'}));assert(session2.dirty);assert.equal(store.inspect(2).record.revision,old.record.revision);assert(store.inspect(2).recovered);io.partial(false);assert(session2.flush());assert(!session2.dirty);assert.equal(new SoloSession(store,store.inspect(2)).progress.keeper,'seeking');
assert(!store.remove(1,false));assert.equal(store.inspect(1).status,'saved');assert(store.remove(1,true));assert.equal(store.inspect(1).status,'empty');assert.equal(io.data.get(LEGACY),raw,'legacy retained, deletion tombstone prevents reimport');
assert.equal(new SoloSession(store,store.create(1)).progress.keeper,'offered');
assert.equal(io.data.get('expothing-render-quality-v1'),'balanced');assert.equal(io.data.get(PARTY),'{"members":[1],"active":1}');
const io2=adapter({[LEGACY]:raw}),fallback=new SoloSlotStore(io2,()=>++now);io2.partial(true);assert.equal(fallback.inspect(1).status,'legacy');assert.equal(io2.data.get(LEGACY),raw);io2.partial(false);const recovered=fallback.inspect(1);assert.equal(recovered.status,'saved');assert.equal(recovered.record.payload.progress,raw);
const io3=adapter({[LEGACY]:'corrupt','expothing-solo-v1-slot-3-a':'{"v":5}'}),damage=new SoloSlotStore(io3,()=>++now);assert.equal(damage.inspect(1).status,'damaged');assert.equal(damage.inspect(3).status,'damaged');assert(!damage.create(1)&&!damage.create(3));assert(damage.remove(3,true));assert.equal(damage.inspect(3).status,'empty');
const io4=adapter({[LEGACY]:raw}),failure=new SoloSlotStore(io4,()=>++now);io4.fail(true);const pending=new SoloSession(failure,failure.inspect(1));assert(!pending.flush());assert(!pending.saveProgress({...pending.progress,keeper:'return'}));assert.equal(io4.data.get(LEGACY),raw);io4.fail(false);assert(pending.flush());assert.equal(new SoloSession(failure,failure.inspect(1)).progress.keeper,'return');assert.equal(io4.data.get(LEGACY),raw);
const io5=adapter(),empty=new SoloSlotStore(io5,()=>++now);assert.deepEqual(empty.list().map(s=>s.status),['empty','empty','empty']);assert.equal(io5.data.size,0);io5.readFail(true);assert(!empty.create(2));io5.readFail(false);assert.equal(empty.inspect(2).status,'empty');
console.log('PASS three independent solo slots, v9 byte-preserving legacy migration and preferences, no preselection writes, alternating durable generations and partial-write recovery, stale save protection, deletion/tombstone/recreate, damaged saves, legacy write retry; actual Game restored');
// The pause-menu retry flushes the exact queued ledger, without reopening
// the game or reissuing a collection/party action. Another failed retry
// keeps the last valid bank and all pending changes; success commits once.
const io6=adapter(),retryStore=new SoloSlotStore(io6,()=>++now),retrySession=new SoloSession(retryStore,retryStore.create(2)),initialRetry=retryStore.inspect(2);
const progressBefore=retrySession.progress;io6.fail(true);
assert(!retrySession.saveProgress({...progressBefore,collected:1,currency:{...progressBefore.currency,ground:1}}));
assert(!retrySession.saveParty({members:[0,1],active:1}));
assert(!retrySession.flush()&&retrySession.dirty);
assert.deepEqual(retryStore.inspect(2),initialRetry);
io6.fail(false);assert(retrySession.flush()&&!retrySession.dirty);
const savedRetry=retryStore.inspect(2),reopenedRetry=new SoloSession(retryStore,savedRetry);
assert.equal(savedRetry.record.revision,initialRetry.record.revision+1);assert.notEqual(savedRetry.bank,initialRetry.bank);
assert.equal(reopenedRetry.progress.collected,1);assert.equal(reopenedRetry.progress.currency.ground,1);assert.equal(reopenedRetry.party.active,1);
assert(retrySession.flush());assert.deepEqual(retryStore.inspect(2),savedRetry);
console.log('PASS explicit retry keeps pending progress and party on repeated failure, commits one alternate generation, preserves idempotent flush');
