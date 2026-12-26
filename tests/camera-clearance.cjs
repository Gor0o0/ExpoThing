const assert=require('node:assert/strict');
const {cameraSolids,cameraSolidEntry,cameraClearance,cameraBoomEye}=require(process.argv[2]+'/camera-clearance.js');
const {height,windRuin,houses,northArch,northArchPosts}=require(process.argv[2]+'/island.js');
const {Game}=require(process.argv[2]+'/play.js');
const {riteOathCue,riteSkyBeat}=require(process.argv[2]+'/empyrea.js');
const near=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' != '+b);
const wall=cameraSolids[0];
assert(wall.kind==='box');
const a=[16.56,5.25,28],desired=[16.56,5.2,38];
const contact=cameraSolidEntry(wall,a,desired);assert(contact>0&&contact<1);
const obstructed=cameraClearance(a,desired,1,1/60);
assert(obstructed>0&&obstructed<contact);
const eye=cameraBoomEye(a,desired,obstructed);
assert(eye[2]<windRuin.minZ-.22);
near((eye[2]-a[2])/(desired[2]-a[2]),(eye[1]-a[1])/(desired[1]-a[1]));
assert.equal(eye[0],a[0]);
assert.equal(cameraClearance(a,[a[0],a[1],a[2]-5]),1);
assert.deepEqual(cameraBoomEye(a,desired,1),desired);
// Above the real wall, including the camera margin, stay at full orbit.
assert.equal(cameraClearance([16,8,28],[16,8,38]),1);
assert.equal(cameraSolidEntry(wall,[16,4,34.4],[16,4,38]),null);
const edge=[16,4,33.85],edgeEye=[16,4,39],edgeEntry=cameraSolidEntry(wall,edge,edgeEye),edgeFraction=cameraClearance(edge,edgeEye,1,1/60);
assert(edgeEntry>0&&edgeFraction>0&&edgeFraction<edgeEntry&&edgeEntry*Math.hypot(edgeEye[0]-edge[0],edgeEye[1]-edge[1],edgeEye[2]-edge[2])<.8);
assert(cameraBoomEye(edge,edgeEye,edgeFraction)[2]<wall.min[2],'short clearance is not clamped through wall');
for(const hz of [20,30,60,120]){
 const free=[a[0],a[1],a[2]-8];let f=obstructed,last=f;
 for(let i=0;i<hz*2;i++){f=cameraClearance(a,free,f,1/hz);assert(f>=last&&f<=1);last=f;}
 assert.equal(f,1);
 assert.equal(cameraClearance(a,desired,1,1/hz),obstructed);
}
assert.equal(cameraClearance(a,[a[0],a[1],a[2]-5],obstructed,0),1,'paused camera drag updates without gameplay time');
// The rounded building body is not a box: a diagonal corner miss stays
// clear. A mid-height ray through the true building contracts the boom.
const [x,z]=houses[0],y=height(x,z)+1.4;
const circle=cameraSolids.find(s=>s.kind==='cylinder'&&s.x===x&&s.z===z&&y>s.lo&&y<s.hi);
assert(circle&&cameraSolidEntry(circle,[x,y,z-4],[x,y,z+4])!==null);
assert.equal(cameraSolidEntry(circle,[x+circle.r+.1,y,z-4],[x+circle.r+.1,y,z+4]),null);
const spring=Math.max(...northArchPosts.map(([x,z])=>height(x,z)))+2.60;
assert.equal(cameraClearance([northArch.x+3,spring-1.2,northArch.z],[northArch.x-3,spring-1.2,northArch.z]),1,'open north arch passage');
assert(cameraClearance([northArch.x+3,spring+2,northArch.z],[northArch.x-3,spring+2,northArch.z])<1,'overhead arch masonry');
// Actual 220 Yuki remote-cast fixture. Replay the known wide Oath phase
// using the same eye/target formulas (yaw=0, standing pose); this is a
// camera-only calculation, never a game mutation.
const game=new Game();game.riteEnabled=true;game.hero=1;game.x=14;game.z=28;game.y=height(14,28);
const original=JSON.stringify(game);
for(let time=.2;time<1.6;time+=.1){
 const beat=riteSkyBeat('oath',time),oath=riteOathCue(time),weight=Math.min(1,time/.15),frame=2.72*weight,aimX=14+2.56*weight;
 const pitch=.128-.18*beat.strength-.10*oath.frame,dist=5.25+1.35*beat.strength+.95*oath.frame+frame;
 const look=[aimX,game.y+1.66+.77*oath.frame,28],raw=[aimX,Math.max(game.y+1.66+Math.sin(pitch)*dist,height(aimX,28+Math.cos(pitch)*dist)+.53),28+Math.cos(pitch)*dist];
 const f=cameraClearance(look,raw,1,1/60),safe=cameraBoomEye(look,raw,f);
 if(raw[2]>34.2&&cameraSolidEntry(wall,look,raw)!==null){assert(f<1&&safe[2]<34.2);near((safe[2]-look[2])/(raw[2]-look[2]),f);}
 assert(safe.every(Number.isFinite));
}
assert.equal(JSON.stringify(game),original);
console.log('PASS camera boom: actual ruin and open-arch geometry, rounded cottage, unobstructed/overhead/degenerated checks, instant pull and eased release at 4 rates, paused look, Yuki wide-Oath fixture, unchanged game');
