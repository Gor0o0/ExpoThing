const assert=require('node:assert/strict'),path=process.argv[2];
const A=require(path+'/island.js'),T=require(path+'/tide-stone.js'),C=require(path+'/currency.js'),M=require(path+'/exploration-map.js'),J=require(path+'/journal.js'),{Mesh}=require(path+'/mesh.js'),{Game}=require(path+'/play.js');
const road=[[0,16],[8,16],[15,17],[24,18],[30,18],...A.tidalNorthTrail.slice(0,5),[43,18.75]];
const bypass=[[42.4,17.85],[41.45,17.9],[39.5,18.6],[37.4,18.9],[38.7,20.2],[39.1,21.8],[40.2,23.2],[42.05,23.65],[42.5,23.5]];
const snap=g=>({...g,mainCount:g.mainCount,mainComplete:g.mainComplete,enemyMarkers:[],observationQuest:g.observationQuest,northMask:g.northMask,isletVanes:g.isletVanes,eastLanterns:g.eastLanterns});
const ledger=g=>({coins:g.coins,mainComplete:g.mainComplete,collected:g.collected,keeper:g.keeperQuest,mechanic:g.mechanicQuest,currency:g.currency,station:g.stationActive,amber:g.amberQuest,lanterns:g.eastLanterns,travel:g.travelCount,markerIds:M.explorationMarkers(snap(g),M.defaultMapFilters()).map(q=>q.id),journal:J.journalEntries(snap(g)).map(q=>q.id),hp:g.hp});
function walk(g,pts,hz,sprint){for(const [x,z]of pts){let done=false;for(let i=0;i<40*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.30){g.stickX=g.stickY=0;g.run=false;if(!g.air){done=true;break;}}else{g.stickX=dx/d;g.stickY=dz/d;g.run=sprint;}g.update(1/hz);assert(g.hp===5&&!g.shoreRecoveryCount&&g.travelCount===0,'unsafe approach '+[g.x,g.y,g.z,x,z]);}assert(done,'blocked tide route '+[g.x,g.z,x,z]);}}
const {x,z,r,top,rest}=T.TIDE_STONE;assert(A.height(x,z)<0);assert(T.tideStoneSupport(x,z,top,top)===top&&T.tideStoneSupport(x+r+.01,z,top,top)===-Infinity&&T.tideStoneSupport(x,z,top-.10,top)===-Infinity&&T.tideStoneSupport(x,z,top,rest)===-Infinity);assert(T.tideStoneTop(0,0)===rest&&T.tideStoneTop(1,0)===top&&T.tideStoneTop(12,1)===rest);
for(const [a,b] of T.TIDE_BANKS)assert(A.height(a,b)>1.2&&A.obstacles.every(([X,Z,R])=>Math.hypot(a-X,b-Z)>R+.32));
const m=new Mesh();T.tideStoneMesh(m,rest);assert.equal(m.finish().length,0);T.tideStoneMesh(m,top);const raw=m.finish();assert(raw.length/7===294&&raw.every(Number.isFinite));let num=0;for(let i=0;i<raw.length;i+=7)if(Math.abs(raw[i+1]-top)<.001){num++;assert(raw[i]===x&&Math.abs(raw[i+2]-z)<.001||Math.hypot(raw[i]-x,raw[i+2]-z)>r);}assert(num>30);
let runs=0,bypasses=0;for(const hero of [0,1])for(const hz of [20,30,60,120])for(const sprint of [false,true]){
  const g=new Game();g.hero=hero;assert(!g.raiseTideStone());walk(g,road,hz,sprint);assert(g.tideStoneNear&&g.canRaiseTideStone);const before=ledger(g),pos=[g.x,g.y,g.z,g.stamina,g.time];g.paused=true;assert(!g.raiseTideStone());g.paused=false;g.air=true;assert(!g.raiseTideStone());g.air=false;assert(g.raiseTideStone()&&!g.raiseTideStone()&&!g.tideStoneReady);assert.deepEqual(ledger(g),before);assert.deepEqual([g.x,g.y,g.z,g.stamina,g.time],pos);
  for(let i=0;i<Math.ceil(.95*hz);i++)g.update(1/hz);assert(g.tideStoneReady);g.jump();walk(g,[[x,z]],hz,sprint);assert.equal(g.y,top);assert(!g.air);
  // Hold on top beyond timer; never sink beneath an idle player.
  for(let i=0;i<13*hz;i++)g.update(1/hz);assert(g.tideStoneReady&&g.y===top&&!g.air);
  g.jump();walk(g,[[42.5,23.5]],hz,sprint);assert(g.tideStoneNear&&g.tideStoneReady);g.jump();walk(g,[[x,z]],hz,sprint);assert(g.y===top);g.jump();walk(g,[[43,18.75]],hz,sprint);
  walk(g,A.tidalNorthTrail.slice(0,5).reverse(),hz,sprint);for(let i=0;i<2*hz;i++)g.update(1/hz);assert(!g.tideStoneActive&&g.tideStoneHeight===rest);runs++;
  // Old dry detour remains available with no activation, no damage, no gate.
  walk(g,[...A.tidalNorthTrail.slice(1,5),[43,18.75],...bypass],hz,sprint);assert(g.tideStoneNear&&g.canRaiseTideStone);bypasses++;
  assert(g.raiseTideStone());g.respawn();assert(!g.tideStoneActive);
}
const g=new Game();g.x=43;g.z=18.75;g.y=A.height(g.x,g.z);assert(g.raiseTideStone());g.restoreProgress(C.decodeProgress(C.encodeProgress({currency:g.currency,keeper:g.keeperQuest})));assert(!g.tideStoneActive);g.travelZone='islet';assert(!g.raiseTideStone());
console.log(`PASS tide stone ${runs} actual spawn jumps across both banks and ${bypasses} unchanged dry detours, both heroes/four rates/walk+sprint; support stays beyond timer, settles after departure, guards/no ledger/reload mutation; ${raw.length/7} cached vertices.`);
