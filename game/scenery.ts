import { Mesh, Point, TAU, mix, clamp } from './mesh';
import { radius as islandRadius,eastCoastLinkDistance,northTerraceOverlook,northTerraceOverlookTrail,northTerraceWestShelfProfile,northTerraceStoneHeight,forestWindFlower,forestWindFlowerObstacles,northMoor,northMoorBounds,northMoorDry,northMoorTrail,northMoorReturn,northMoorRiseTrail,northMoorRiseReturn,northMoorRiseInfluence,northMoorCircle,northMoorSign,northMoorStones,northMoorObstacles,amberRidgeProfile,amberCrest,amberCrestBounds,amberCrestTrail,amberCrestReturn,amberCrestRocks,amberCrestObstacles,amberCamp,amberCampTrail,amberCampPosts,amberCampBench,amberCampCrates,amberCampFire,amberCampMast,amberCampObstacles,westValley,westValleyBounds,westValleyDry,westValleyTrail,westValleyLoop,westValleyTrees,westValleyObstacles, northTerraces, northTerraceBounds, northTerraceDry, northTerraceTrail, northTerraceLoop, northTerraceStones, northTerraceObstacles, eastRange, eastRangeBounds, eastRangeDry, eastRangeTrail, eastRangeLoop, eastRangeTrees, eastRangeObstacles, mushroomGlen, glenMushrooms, glenMushroomObstacles, silvergrassWeight, tidalCoveProfile, tidalNorthTrail, tidalSouthTrail, northCapeLift, northCapeTrail, seaRose, seaRoseApproach, seaRoseStones, seaRoseObstacles, forestLinkNorth, forestLinkSouth, northHeathTrail, northHeathReturn, northHeathWeight, limestoneNeedles, limestoneNeedleObstacles, limestoneNeedleVista, limestoneNeedleTrail, limestoneNeedleReturn, coastalPines, coastalPineObstacles, coastalPineTrail, coastalPineReturn, coastalPineVista, cascadeView, cascadeViewTrail, cascadeSection, cascadeProfile, springPool, springProfile, springSection, springBankTrail, springCrossing, forestTrees, forestObstacles, forestTrail, eastMeadowProfile, eastMeadowLift, eastMeadowTrail, eastMeadowCrossing, southHollowProfile, southHollowLift, southHollowTrail, southHollowWestTrail, southHollowRocks, southHollowObstacles, coveLinkCenter, coveLinkTrail, coveLinkProfile, highlandSaddleLift, saddleSouthRoad, saddleNorthRoad, saddleEastRoad, dryCreekProfile, dryCreekRocks, dryCreekObstacles, windstonePass, windstoneFeet, windstoneTrail, height, trees, houses, mills, cottageSize, obstacles, pathX, lookoutPlatforms, lookoutApproach, lookoutCrystal, millLift, ridgeApproach, ridgeLanding, windRuin, ruinLanding, ruinWallLaunch, ruinApproachLift, mainShrine, shrinePosts, windStation, stationLift, stationPost, stationRotorPivot, restNook, nookPosts, nookStools, nookPlanters, nookObstacles, windTrail, trailSigns, signObstacles, mossGrotto, grottoEntrance, grottoRocks, grottoObstacles, baseHeight, headlandLift, headlandTrail, eastHeadland, headlandCairn, headlandObstacle, eastCoveCut, flowerHollowWeight, flowerHollowTrail, sandstoneSpurLift, sandstoneSpurTrail, sandstoneSpurSummit, elderGrove, elderSaplings, elderGroveObstacles, elderGroveTrail, eastCoveNorthTrail, eastCoveSouthTrail, eastCoveNorthView, eastCoveSouthView, eastCoveRocks, eastCoveObstacles, skyIslet, skyIsletDepth, skyIsletProfile, hubPlaza, hubApproach, hubGates, hubPlanters, hubObstacles, hubInn, hubInnPosts, hubInnBench, hubInnObstacles, hubInnTrail, coastRavineLift, coastRavineTrail, coastWindow, coastWindowStones, coastWindowObstacles, oceanIslet, satelliteLift, satelliteTrees, satelliteObstacles, windPuzzle, puzzleMechanisms, puzzleReward, puzzleApproaches, puzzleRuinPosts, puzzleObstacles, traversalTrial, trialCheckpoints, trialPosts, observationPosts, observationPoleObstacles, observationTrail, observationReturnTrail, travelIslet, travelIsletRenderBounds, hubTravelGate, isletTravelGate, travelCrystal, travelTrees, travelObstacles, travelHamlet, travelHamletObstacles, sentryArena, wayfarerShelter, wayfarerPosts, wayfarerBenches, wayfarerObstacles, cottageRidge, cottageRidgeLift, cottageTrail, combatTrialSite, coastTerrace, coastTerraceLift, coastTerraceTrail, coastTerraceLookout, coastTerraceOutcrops, coastTerraceObstacles, northArch, northArchPosts, northArchRemnants, northArchObstacles, northArchTrail, northArchLookout } from './island';
import { archipelago } from './landscape';
import { windmillRotor } from './models/windmillRotor';
import { appendBlenderWayfarerRoof } from './models/wayfarerRoof';
import { appendBlenderShrineArch, appendBlenderShrineColumn } from './models/windShrine';
import { appendBlenderInnLantern, appendBlenderInnSign } from './models/hubInnDetails';
import { appendBlenderTrailSign } from './models/windTrailSign';
import { bakeTerrainContact, sampleTerrainContact } from './terrain-contact';

function randomStream() {
  let seed = 672;
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}


// Mosaics and waymarks are low-profile surface decorations, not extra
// geometry masquerading as walkable ledges. The top plane follows the very
// same platform data rendered by windPlatforms and used by Game.move.
export function lookoutMarkers() {
  const m = new Mesh();
  const colors = [0x4d8186, 0xeee4be, 0xf0bf68, 0x2d6878];
  for (const [i, p] of lookoutPlatforms.entries()) {
    const final = p === lookoutCrystal;
    const at = (a: number, r: number, dy = .037): Point => [
      p.x + Math.cos(a) * r * p.r, p.y + dy, p.z + Math.sin(a) * r * p.r,
    ];
    // Gold segmented compass bezel, resting inside the original platform
    // top, leaving a broad clear rim for arrivals and departures.
    for (let k = 0; k < 32; k++) {
      const a = k * TAU / 32, b = a + TAU / 32 - .032;
      m.quad(at(a, .66), at(b, .66), at(b, .72), at(a, .72), colors[k % 4 === 0 ? 2 : 0]);
    }
    const a = i < lookoutPlatforms.length - 1
      ? Math.atan2(lookoutPlatforms[i + 1].z - p.z, lookoutPlatforms[i + 1].x - p.x)
      : Math.atan2(p.z - lookoutPlatforms[1].z, p.x - lookoutPlatforms[1].x);
    const center: Point = [p.x, p.y + .038, p.z];
    for (let k = 0; k < (final ? 8 : 4); k++) {
      const t = a + k * TAU / (final ? 8 : 4), length = k === 0 ? .57 : k % 2 === 0 ? .47 : .28;
      m.tri(center, at(t - .64, .16), at(t, length), colors[k === 0 ? 2 : 1]);
      m.tri(center, at(t, length), at(t + .64, .16), colors[3]);
    }
    // A flat central inlay remains visible after the crystal is collected.
    for (let k = 0; k < 16; k++) {
      const a = k * TAU / 16, b = (k + 1) * TAU / 16;
      m.tri([p.x, p.y + .047, p.z], at(a, .108, .047), at(b, .108, .047), colors[2]);
    }
  }
  // Three pale stone arrowheads across the meadow guide players to the
  // first stepping disc. Vertex height matches the unmodified terrain.
  const approach = lookoutApproach, first = lookoutPlatforms[0];
  const yaw = Math.atan2(first.z - approach.z, first.x - approach.x);
  for (let k = 0; k < 3; k++) {
    const x = approach.x - (2-k) * .81 * Math.cos(yaw);
    const z = approach.z - (2-k) * .81 * Math.sin(yaw);
    const point = (u: number, v: number): Point => {
      const X = x + Math.cos(yaw) * u - Math.sin(yaw) * v;
      const Z = z + Math.sin(yaw) * u + Math.cos(yaw) * v;
      return [X, height(X, Z) + .075, Z];
    };
    m.tri(point(.28, 0), point(-.27, -.37), point(-.09, 0), colors[1], colors[1], colors[0]);
    m.tri(point(.28, 0), point(-.09, 0), point(-.27, .37), colors[1], colors[0], colors[1]);
  }
  return m;
}

// Windmill ridge ascent. A buried stone ring marks the true lift volume;
// separate curved stream motifs gently point upward and onward to the
// landing disc. Every surface decal is flush with terrain or platform.
export function ridgeMarkers() {
  const m = new Mesh();
  const c = millLift, p = ridgeLanding;
  const terrainAt = (a: number, r: number): Point => {
    const x = c.x + Math.cos(a)*r, z = c.z + Math.sin(a)*r;
    return [x, height(x, z) + .09, z];
  };
  for (let k=0;k<64;k++) {
    const a=k*TAU/64,b=(k+1)*TAU/64;
    m.quad(terrainAt(a,c.r*.83),terrainAt(b,c.r*.83),terrainAt(b,c.r*1.04),terrainAt(a,c.r*1.04),
      0x879a91,0xdec99d);
    m.quad(terrainAt(a,c.r*.67),terrainAt(b,c.r*.67),terrainAt(b,c.r*.76),terrainAt(a,c.r*.76),
      0x457f84,0x85c7bd);
    if(k%8<3) m.quad(terrainAt(a,c.r*.86),terrainAt(b,c.r*.86),terrainAt(b,c.r*.96),terrainAt(a,c.r*.96),
      0xe7d5a5,0xf5ebce);
  }
  const rotation=Math.atan2(p.z-c.z,p.x-c.x);
  // Three stylized gusts echo the animated rising wind, drawn on the
  // ground as a single spiral-like motif instead of more stepping discs.
  for(let k=0;k<3;k++){
    const a=rotation+k*TAU/3;
    for(let i=0;i<18;i++){
      const u=i/18,v=(i+1)/18;
      const radius=(t:number)=>c.r*(.23+.40*t);
      const width=(t:number)=>.13*Math.sin(Math.PI*t)+.014;
      m.quad(terrainAt(a+u*1.12,radius(u)-width(u)),terrainAt(a+v*1.12,radius(v)-width(v)),
        terrainAt(a+v*1.12,radius(v)+width(v)),terrainAt(a+u*1.12,radius(u)+width(u)),
        0xcee0bf,0x6bb2a8);
    }
  }
  // An ivory wingspan points back toward the lift; the center of the
  // platform stays flat, broad and free for the glider to descend onto.
  const forward=rotation+Math.PI;
  const onPad=(u:number,v:number,dy=.041):Point=>[
    p.x+p.r*(Math.cos(forward)*u-Math.sin(forward)*v),
    p.y+dy,
    p.z+p.r*(Math.sin(forward)*u+Math.cos(forward)*v)
  ];
  for(const s of [-1,1]){
    for(let i=0;i<8;i++){
      const u=i/8,v=(i+1)/8;
      const wing=(t:number,edge:number)=>onPad(.21-.59*t*t+.13*edge*(1-t),s*(.12+.65*t));
      m.quad(wing(u,0),wing(v,0),wing(v,1),wing(u,1),0xffeac3,0xe6cc89);
      m.quad(onPad(-.10-.25*u,s*(.12+.65*u)),onPad(-.10-.25*v,s*(.12+.65*v)),wing(v,0),wing(u,0),0x579b9b);
    }
  }
  for(let k=0;k<40;k++){
    const a=k*TAU/40,b=a+TAU/40-.012;
    const ring=(t:number,r:number)=>onPad(Math.cos(t)*r,Math.sin(t)*r);
    m.quad(ring(a,.76),ring(b,.76),ring(b,.82),ring(a,.82),k%5===0?0xeed4a0:0x567c84);
  }
  m.tri(onPad(.45,0),onPad(.02,-.14),onPad(-.28,0),0xf5e2ad,0xe5bd73,0x537a83);
  m.tri(onPad(.45,0),onPad(-.28,0),onPad(.02,.14),0xf5e2ad,0x537a83,0x69b7ad);
  return m;
}

// A sandstone ruin with contiguous collision planes. Weathering is baked
// into the surface, and the carved gusts are thin inlays, not ledges.
export function windRuinMesh() {
  const m=new Mesh(), w=windRuin;
  const L=w.maxX-w.minX, H=w.topY-w.baseY, D=w.maxZ-w.minZ;
  const stone=0x9ca49a, light=0xd6c6a5, shade=0x647b80, chalk=0xe7d9bb, teal=0x477f87;
  const p=(u:number,v:number,z:number):Point=>[w.minX+u*L,w.baseY+v*H,z];
  // Partition the actual broad faces into stone, mortar, end trim
  // and cap inlay. The previous joints were copies of surface triangles
  // displaced only .006 metres, a source of overlapping depth stripes
  // from a distance. Each visible region now occupies exactly one plane.
  const lo=.047,hi=.953,cap=.92,grout=mix(shade,stone,.34);
  for(const z of [w.minZ,w.maxZ]){
    const face=z===w.maxZ?stone:shade;
    for(let row=0;row<8;row++){
      const n=7,y0=row/8,y1=Math.min(cap,(row+1)/8),base=y0+.009;
      const ends=[lo,...Array.from({length:n-1},(_,i)=>(i+1+(row%2?.38:-.22))/n).filter(v=>v>lo&&v<hi),hi];
      // The unbroken horizontal bedding joint sits on the facade itself,
      // and the narrower vertical joints stop at the neighbouring course.
      m.quad(p(lo,y0,z),p(hi,y0,z),p(hi,base,z),p(lo,base,z),grout);
      for(let i=1;i<ends.length;i++){
        const a=ends[i-1],b=ends[i],left=i>1?a+.004:a;
        if(i>1)m.quad(p(a,base,z),p(left,base,z),p(left,y1,z),p(a,y1,z),grout);
        // Uneven mineral faces, with broad warmer planes and restrained
        // worn upper edges. No repeated transparent texture or geometry
        // sits in front of this one solid partition.
        const wear=clamp(.24+.27*Math.sin(row*1.7+i*2.9)+.22*y1);
        const c=mix(face,light,wear);
        const edge=mix(c,chalk,.17+.08*Math.sin(i+row));
        m.quad(p(left,base,z),p(b,base,z),p(b,y1,z),p(left,y1,z),c,edge);
      }
    }
    // Pilasters and the wind-coloured lintel are flush with the solid
    // wall. Paint the slender stripe into this cap, not in front of it.
    for(const [a,b] of [[0,lo],[hi,1]])m.quad(p(a,0,z),p(b,0,z),p(b,cap,z),p(a,cap,z),mix(light,shade,.10),chalk);
    for(const [a,b] of [[0,.04],[.96,1]])m.quad(p(a,cap,z),p(b,cap,z),p(b,1,z),p(a,1,z),shade,light);
    for(const [v,V,col,upper] of [[cap,.937,shade,light],[.937,.956,teal,0x569b99],[.956,1,light,chalk]] as const)
      m.quad(p(.04,v,z),p(.96,v,z),p(.96,V,z),p(.04,V,z),col,upper);
  }
  for(const x of [w.minX,w.maxX]){
    for(let row=0;row<8;row++){
      const y=w.baseY+row*H/8,Y=y+H/8;
      m.quad([x,y,w.minZ],[x,y,w.maxZ],[x,Y,w.maxZ],[x,Y,w.minZ],mix(stone,shade,.36+.17*Math.sin(row*2)),stone);
    }
  }
  const top=(u:number,v:number):Point=>[w.minX+u*L,w.topY,w.minZ+v*D];
  // Five adjacent top strips per stone; the turquoise walking rails
  // are actual opaque inlays instead of a second offset surface.
  for(let i=0;i<14;i++){
    const a=i/14,b=(i+1)/14,c=mix(stone,light,.45+.25*Math.sin(i*2.2));
    for(const [v,V,inlay] of [[0,.10,false],[.10,.19,true],[.19,.81,false],[.81,.9,true],[.9,1,false]] as const){
      const base=inlay?teal:c,upper=inlay?0x569b99:chalk;
      m.quad(top(a,v),top(b,v),top(b,V),top(a,V),base,upper);
    }
  }
  // Four horizontal windswell ribbons carved into the true south face.
  // They mark a tangential run lane; they do not imply vertical climbing.
  for(let j=0;j<4;j++)for(let i=0;i<50;i++){
    const a=i/50,b=(i+1)/50;
    const at=(t:number,s:number):Point=>{
      const u=.085+.82*t;
      const y=.74+.016*Math.sin(t*7.2+j*.64)+(j-1.5)*.043;
      const h=.013+.008*Math.sin(Math.PI*t);
      return p(u,y+s*h,w.maxZ+.024+j*.001);
    };
    m.quad(at(a,-1),at(b,-1),at(b,1),at(a,1),j%2?teal:chalk,j%2?0x569b99:light);
  }
  // Horizontal chevrons along the lane; one small upward glyph at the
  // end cues a deliberate wall-jump, not a rising wallrun.
  const z=w.maxZ+.033;
  for(const u of [.17,.39,.61,.80]){
    const v=.74;
    m.tri(p(u-.027,v-.045,z),p(u+.018,v,z),p(u-.027,v+.045,z),teal,chalk,teal);
  }
  m.tri(p(.864,.78,z),p(.895,.86,z),p(.926,.78,z),teal,chalk,teal);
  m.quad(p(.886,.74,z),p(.904,.74,z),p(.904,.80,z),p(.886,.80,z),teal,light);
  return m;
}

export function ruinMarkers() {
  const m=new Mesh(),p=ruinLanding,c=ruinWallLaunch;
  const at=(a:number,r:number):Point=>[p.x+Math.cos(a)*r,p.y+.043,p.z+Math.sin(a)*r];
  for(let i=0;i<40;i++){
    const a=i*TAU/40,b=(i+1)*TAU/40-.012;
    m.quad(at(a,p.r*.64),at(b,p.r*.64),at(b,p.r*.76),at(a,p.r*.76),i%5===0?0xeed4a0:0x527f85);
  }
  for(let i=0;i<3;i++){
    const z=c.z+i*.6;
    const q=(x:number,Z:number):Point=>[x,height(x,Z)+.08,Z];
    m.tri(q(c.x,z-.24),q(c.x-.34,z+.23),q(c.x,z+.08),0xf0dfbb,0xacc5ac,0x527f85);
    m.tri(q(c.x,z-.24),q(c.x,z+.08),q(c.x+.34,z+.23),0xf0dfbb,0x527f85,0xacc5ac);
  }
  return m;
}

// A small open wind gate, with a circular arch and an unobstructed
// interaction area. Columns share the real obstacle data. All ornament is
// above head height or flush with the ground, and mesh is baked once.
export function windShrine() {
  const m=new Mesh(), {x,z}=mainShrine;
  const y=Math.max(...shrinePosts.map(([X,Z])=>height(X,Z)))+2.62;
  // Old obstacle data, clearance, center and springline are unchanged.
  // Local authored column geometry stretches only its central shaft.
  for(const [X,Z,r] of shrinePosts)appendBlenderShrineColumn(m,X,height(X,Z),Z,y,r);
  appendBlenderShrineArch(m,x,y,z-.75);
  return m;
}

export function shrineMarkers(){
  const m=new Mesh(),{x,z,r}=mainShrine;
  const point=(a:number,R:number):Point=>{
    const X=x+Math.cos(a)*R,Z=z+Math.sin(a)*R;
    return [X,height(X,Z)+.08,Z];
  };
  for(let i=0;i<64;i++){
    const a=i*TAU/64,b=(i+1)*TAU/64;
    m.quad(point(a,r*.79),point(b,r*.79),point(b,r*.91),point(a,r*.91),0x6a9794,0xcac1a1);
    if(i%8<3)m.quad(point(a,r*.60),point(b,r*.60),point(b,r*.70),point(a,r*.70),0xd8bc80,0xe5d6b3);
  }
  const center:Point=[x,height(x,z)+.08,z];
  for(let i=0;i<8;i++){
    const a=i*TAU/8, length=i%2===0?.56:.35;
    m.tri(center,point(a-.48,r*.15),point(a,r*length),0xeeddb6,0xcbb78c,0x91c3b4);
    m.tri(center,point(a,r*length),point(a+.48,r*.15),0x527f85,0x89b2a6,0x527f85);
  }
  return m;
}

// A small hand-built wind turbine. Its solid pedestal is synchronized
// with obstacle collision; the rotor is its own local XY mesh, rotating
// about stationRotorPivot, and is intentionally not baked into village().
export function stationFrame() {
  const m=new Mesh(),[x,z,r]=stationPost,y=height(x,z),Y=stationRotorPivot[1];
  m.tube([x,y-.25,z],[x,y+.20,z],r,r,0x899e96,12,0x526d74);
  m.tube([x,y+.20,z],[x,y+.47,z],r,r*.75,0xe3ceaa,12,0x8e8879);
  m.tube([x,y+.44,z],[x,Y-.29,z],r*.72,r*.52,0xc0ad8e,10,0x697b7d);
  for(const a of [.62,1.30,1.97]){
    m.tube([x,y+a,z],[x,y+a+.12,z],r*.70,r*.70,0x4b8e8d,10,0x446e7b);
  }
  m.ball(x,Y-.05,z,.39,.39,.36,0xc8b995,0x627f80,12,6);
  m.tube([x,Y,z-.13],[x,Y,stationRotorPivot[2]+.07],.18,.18,0xa98b50,10,0x6a6e69);
  // Side pipes remain within the solid pedestal footprint.
  for(const s of [-1,1]){
    m.tube([x+s*.21,y+.52,z-.18],[x+s*.21,Y-.36,z-.18],.055,.052,0xb18b55,6);
  }
  return m;
}

export function stationRotor(){
  const m=new Mesh(), ivory=0xf5dfb2, jade=0x5ea99d, bronze=0xc39c5f;
  const at=(a:number,r:number,d:number):Point=>[Math.cos(a)*r,Math.sin(a)*r,d];
  for(let i=0;i<48;i++){
    const a=i*TAU/48,b=(i+1)*TAU/48;
    m.quad(at(a,1.02,.054),at(b,1.02,.054),at(b,1.13,.054),at(a,1.13,.054),bronze,ivory);
    m.quad(at(a,1.13,-.054),at(b,1.13,-.054),at(b,1.02,-.054),at(a,1.02,-.054),0x6f8581,bronze);
    m.quad(at(a,1.13,.054),at(b,1.13,.054),at(b,1.13,-.054),at(a,1.13,-.054),bronze,0x738780);
    m.quad(at(a,1.02,-.054),at(b,1.02,-.054),at(b,1.02,.054),at(a,1.02,.054),0x7d8f81,ivory);
  }
  for(let j=0;j<5;j++){
    const phase=j*TAU/5;
    for(let i=0;i<8;i++){
      const u=i/8,v=(i+1)/8;
      const sail=(t:number,s:number):Point=>{
        const a=phase+.48*t+.32*s*Math.sin(Math.PI*t);
        return at(a,.19+.86*t,(.035+.035*Math.sin(Math.PI*t))*s);
      };
      m.quad(sail(u,-1),sail(v,-1),sail(v,1),sail(u,1),j%2?ivory:jade,j%2?0xd4c19b:0x9bd2ba);
    }
    m.tube(at(phase,.16,0),at(phase+.48,1.05,0),.035,.030,bronze,6);
  }
  m.tube([0,0,-.077],[0,0,.077],.23,.23,bronze,14,0x687d79);
  m.ball(0,0,.071,.12,.12,.035,0x98b9a2,0x678881,8,4);
  return m;
}

export function stationMarkers(){
  const m=new Mesh(),c=stationLift;
  const at=(a:number,r:number):Point=>{
    const x=c.x+Math.cos(a)*r,z=c.z+Math.sin(a)*r;
    return [x,height(x,z)+.086,z];
  };
  // Bronze intake collar and three stationary gust glyphs represent the
  // lift while dormant. Its moving currents will be drawn by gameplay.
  for(let i=0;i<56;i++){
    const a=i*TAU/56,b=(i+1)*TAU/56;
    m.quad(at(a,c.r*.83),at(b,c.r*.83),at(b,c.r),at(a,c.r),0xa48f70,0xe4cfa2);
    if(i%7<3)m.quad(at(a,c.r*.64),at(b,c.r*.64),at(b,c.r*.75),at(a,c.r*.75),0x598f88,0x9cbd9b);
  }
  for(let j=0;j<3;j++)for(let i=0;i<16;i++){
    const f=i/16,g=(i+1)/16,p=j*TAU/3,r=(t:number)=>c.r*(.14+.43*t),w=(t:number)=>.036+.088*Math.sin(Math.PI*t);
    m.quad(at(p+f*1.1,r(f)-w(f)),at(p+g*1.1,r(g)-w(g)),at(p+g*1.1,r(g)+w(g)),at(p+f*1.1,r(f)+w(f)),0x557c7e,0xd4d8b3);
  }
  return m;
}

// A modest village gathering nook: open fabric shelter over a woven
// stone carpet, two round stools and flower pots. No invented services
// or occupants, just a usable location with a clear central footpath.
export function restPavilion(){
  const m=new Mesh(), {x,z}=restNook;
  const wood=0xb4804b, dark=0x775548, ivory=0xf5dfb1, teal=0x5ca8a3, gold=0xc9a76e;
  const roof=Math.max(...nookPosts.map(([X,Z])=>height(X,Z)))+2.62;
  for(const [X,Z,r] of nookPosts){
    const y=height(X,Z);
    m.tube([X,y-.14,Z],[X,y+.22,Z],r,r,0x939b8c,8,0x6d7f79);
    m.tube([X,y+.18,Z],[X,roof,Z],r*.85,r*.85,wood,8,dark);
    m.tube([X,y+.42,Z],[X,y+.52,Z],r,r,gold,8,dark);
    m.tube([X,roof-.23,Z],[X,roof-.12,Z],r,r,teal,8,0x36777e);
  }
  for(const a of [-1,1]){
    m.tube([x-2.24,roof-.10,z+a*1.63],[x+2.24,roof-.10,z+a*1.63],.105,.105,wood,8,dark);
    m.tube([x+a*2.13,roof-.10,z-1.74],[x+a*2.13,roof-.10,z+1.74],.09,.09,wood,8,dark);
  }
  // Arched fabric follows a gentle ridge. Alternating woven panels cast
  // a recognizable checked rhythm without transparent textures.
  const cloth=(u:number,v:number):Point=>[
    x+u*2.43,
    roof+.43*(1-v*v)-.09*Math.cos(u*TAU*1.25)*(1-v*v)+.07*Math.cos(v*TAU),
    z+v*1.88
  ];
  for(let i=0;i<16;i++){
    const u=-1+i/8,U=u+.125;
    for(let j=0;j<12;j++){
      const v=-1+j/6,V=v+1/6;
      const c=i===0||i===15?gold:i%4===0||i%4===3?ivory:teal;
      m.quad(cloth(u,v),cloth(U,v),cloth(U,V),cloth(u,V),mix(c,0xc3b087,.08*Math.abs(v)),c);
    }
    for(const v of [-1,1]){
      const a=cloth(u,v),b=cloth(U,v);
      m.tube(a,b,.034,.034,gold,5,dark);
      // Short scalloped hem, wholly above the standing actor.
      m.tri(a,b,[(a[0]+b[0])/2,Math.min(a[1],b[1])-.16,a[2]],i%2?ivory:teal);
    }
  }
  for(const u of [-.68,0,.68])for(const v of [-1,1]){
    const a=cloth(u,v);
    m.tube(a,[a[0],a[1]-.37,a[2]],.012,.012,dark,5,dark);
    m.ball(a[0],a[1]-.43,a[2],.085,.10,.085,0xffd68c,0xa96d3d,7,4);
  }
  for(const [X,Z,r] of nookStools){
    const y=height(X,Z);
    m.tube([X,y-.10,Z],[X,y+.42,Z],r*.53,r*.72,wood,8,dark);
    m.tube([X,y+.39,Z],[X,y+.49,Z],r,r,0xe6be83,12,wood);
    m.ball(X,y+.51,Z,r*.88,.09,r*.88,teal,0x437a80,12,5);
    m.tube([X,y+.09,Z],[X,y+.16,Z],r*.72,r*.70,0xb48d5b,10,dark);
  }
  for(const [X,Z,r] of nookPlanters){
    const y=height(X,Z);
    m.tube([X,y-.07,Z],[X,y+.48,Z],r*.63,r,0xd18c60,10,0x996953);
    m.tube([X,y+.43,Z],[X,y+.52,Z],r,r,0xe3b48a,12,0xb27755);
    m.tube([X,y+.48,Z],[X,y+.52,Z],r*.83,r*.83,0x83684f,12,dark);
    for(let i=0;i<5;i++){
      const a=i*TAU/5,h=.20+.11*Math.sin(i*2.4),dx=.17*Math.cos(a),dz=.17*Math.sin(a);
      m.tube([X,y+.5,Z],[X+dx,y+.58+h,Z+dz],.023,.013,0x5e9e63,5);
      m.ball(X+dx,y+.58+h,Z+dz,.10,.08,.10,i%2?0xf9df9e:0xe9a1a1,0xc47e85,7,4);
    }
  }
  return m;
}

export function nookCarpet(){
  const m=new Mesh(),{x,z}=restNook;
  const at=(u:number,v:number):Point=>{
    const X=x+u,Z=z+v;
    return [X,height(X,Z)+.08,Z];
  };
  // Small tessellated stepping stones hug the original slope, preserving
  // actual walkable terrain instead of introducing a false raised deck.
  for(let i=-4;i<=4;i++)for(let j=-3;j<=3;j++){
    const u=i*.51,v=j*.48;
    const c=(i+j)%2?0xd4cca8:0xe2d6b5;
    m.quad(at(u-.23,v-.21),at(u+.23,v-.21),at(u+.23,v+.21),at(u-.23,v+.21),c,mix(c,0xbbaf8e,.17));
  }
  for(let j=0;j<4;j++){
    const v=1.86+j*.48;
    m.quad(at(-.48,v),at(.48,v),at(.37,v+.34),at(-.37,v+.34),0xd8c6a0,0xe8d8ae);
  }
  return m;
}
// Well-worn trail in the terrain palette, following the same authored
// centerline used by traversal tests. Rounded joins blend into the meadow.
// A little secret in the coastal ridge. Each genuinely solid boulder
// has an authored physical radius; organic facets share ring seams rather
// than overlapping primitive rocks. Moss, leaves and flowers are cosmetic.
// The back three physical circles overlap: a continuous limestone
// alcove is more truthful than three eggs with invisible gaps. Every
// radial strip stays inside their union. The front pillars retain their
// own original circles and the crystal's open jump space remains clear.
const grottoRear=grottoRocks.slice(2),grottoCenter=grottoRear[1];
function grottoRearRadius(a:number){
  const dx=Math.cos(a),dz=Math.sin(a),intervals:number[][]=[];
  for(const p of grottoRear){
    const x=p.x-grottoCenter.x,z=p.z-grottoCenter.z,along=x*dx+z*dz;
    const discriminant=p.r*p.r-(x*x+z*z-along*along);
    if(discriminant<0)continue;
    const root=Math.sqrt(discriminant),start=Math.max(0,along-root),end=along+root;
    if(end>0)intervals.push([start,end]);
  }
  intervals.sort((a,b)=>a[0]-b[0]);let end=0;
  for(const [lo,hi] of intervals){if(lo>end+1e-8)break;end=Math.max(end,hi);}
  return end;
}
function grottoTop(x:number,z:number,rocks:readonly typeof grottoRocks[number][]){
  let sum=0,y=0;
  for(const p of rocks){const w=1/(.25+(x-p.x)**2+(z-p.z)**2);sum+=w;y+=w*(height(p.x,p.z)+p.h);}
  return y/sum;
}
// All rock rings follow the same coherent strata and upper moss ledges,
// with gentle lean and broad chiseled planes. Actual ground-fit lower
// rings and a closed stone crown; no slab projects into the walkable
// passage. 12 angles per old stone, 36 for the merged rear wall.
function sculptGrottoShell(m:Mesh,cx:number,cz:number,N:number,rocks:readonly typeof grottoRocks[number][],radius:(a:number)=>number,phase:number){
  const rings=[[-.12,.93],[.12,.935],[.35,.90],[.60,.91],[.83,.77],[.98,.46]];
  const point=(a:number,h:number,r:number):Point=>{
    // The inner margin on the concave rear union keeps straight facet
    // chords within the same physical circles (not only the ring points).
    const jagged=rocks.length>1?.966+.023*Math.sin(a*7+phase)+.01*Math.cos(a*11-phase):.945+.039*Math.sin(a*3+phase)+.014*Math.cos(a*5-phase);
    const edge=radius(a)*r*(rocks.length>1?.963:1)*jagged;
    const x=cx+Math.cos(a)*edge,z=cz+Math.sin(a)*edge;
    const floor=cascadeGround(x,z),top=grottoTop(x,z,rocks)+.10*Math.sin(a*3+phase);
    return [x,h<0?floor-.32:floor+(top-floor)*h,z];
  };
  let prior:Point[]=[],last:number[]=[];
  for(const [j,[h,r]] of rings.entries()){
    const row:Point[]=[],colors:number[]=[];
    for(let i=0;i<N;i++){
      const a=i*TAU/N,P=point(a,h,r),sun=clamp(.53-.32*Math.cos(a)+.21*Math.sin(a)+.055*Math.sin(i*2.7+phase));
      const stratum=.52+.36*Math.sin(j*2.35+.19*P[0]-.12*P[2]+.42*Math.cos(a*3));
      let rock=mix(0x657981,0xc0bda5,clamp(sun*.72+stratum*.28));
      if(j===3)rock=mix(rock,0x679875,.21+.22*Math.sin(a*3+phase)**2);
      if(j>=4)rock=mix(rock,mix(0x5e9872,0xa7c17f,sun),j===4?.65:.91);
      row.push(P);colors.push(rock);
    }
    if(j)for(let k=0;k<N;k++){
      const l=(k+1)%N,weather=j===2||j===4?.86:1.;
      const lower=(c:number)=>mix(c,0x566d79,1-weather+.05);
      m.tri(prior[k],prior[l],row[l],lower(last[k]),lower(last[l]),colors[l]);
      m.tri(prior[k],row[l],row[k],lower(last[k]),colors[l],colors[k]);
    }
    prior=row;last=colors;
  }
  const crown:Point=[cx,grottoTop(cx,cz,rocks)+.045,cz];
  for(let i=0;i<N;i++)m.tri(prior[i],prior[(i+1)%N],crown,last[i],last[(i+1)%N],0x9dbc80);
  return point;
}
function grottoVines(m:Mesh,point:(a:number,h:number,r:number)=>Point,count:number,phase:number){
  for(let i=0;i<count;i++){
    const a=i*TAU/count+phase,nx=Math.cos(a),nz=Math.sin(a),tx=-nz,tz=nx;
    // Use the actual upper and middle ring and offset outward before
    // adding leaf width. This keeps the vines in front of rock faces
    // instead of making coplanar dotted strips or hidden leaf triangles.
    const push=(p:Point,d:number):Point=>[p[0]+nx*d,p[1],p[2]+nz*d];
    const A=push(point(a,.83,.77),.047),B=push(point(a,.60,.91),.067);
    const side=(p:Point,w:number):Point=>[p[0]+tx*w,p[1],p[2]+tz*w];
    m.quad(side(A,-.036),side(A,.036),side(B,.021),side(B,-.021),0x447f62,0x81b56d);
    for(let j=0;j<3;j++){
      const t=(j+.2)/3,P:Point=[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t,A[2]+(B[2]-A[2])*t];
      const s=j%2?1:-1;
      m.tri(P,[P[0]+.17*s*tx+.06*nx,P[1]-.07,P[2]+.17*s*tz+.06*nz],[P[0]+.08*nx,P[1]-.20,P[2]+.08*nz],0x78a962,0x98c87c,0x3e835f);
    }
  }
}
export function grottoRockParts(){
  const pillars=grottoRocks.slice(0,2).map((p,i)=>{const shell=new Mesh(),vines=new Mesh();const point=sculptGrottoShell(shell,p.x,p.z,12,[p],()=>p.r,i*1.7);grottoVines(vines,point,6,i*1.7);return {shell,vines};});
  const rear=new Mesh(),vines=new Mesh(),point=sculptGrottoShell(rear,grottoCenter.x,grottoCenter.z,36,grottoRear,grottoRearRadius,3.4);
  grottoVines(vines,point,18,3.4);
  return {pillars,rear:{shell:rear,vines}};
}
export function mossGrottoMesh(){
  const m=new Mesh(),parts=grottoRockParts();
  for(const p of [...parts.pillars,parts.rear]){appendGroveMesh(m,p.shell);appendGroveMesh(m,p.vines);}
  // Three clusters of coastal blue/cream blossoms quietly suggest the
  // hidden opening, rather than a conspicuous quest arrow.
  for(const [x,z] of [[25.12,-34.0],[26.85,-33.95],[26.02,-31.55]]){
    const y=height(x,z);
    for(let j=0;j<5;j++){
      const a=j*TAU/5,h=.17+.08*Math.cos(j*2.7),dx=.17*Math.cos(a),dz=.17*Math.sin(a);
      m.tube([x+dx,y-.02,z+dz],[x+dx,y+h,z+dz],.016,.01,0x4c925d,5);
      m.ball(x+dx,y+h,z+dz,.083,.061,.084,j%2?0xd4e7cb:0x9dbbd7,0x829caa,7,4);
    }
  }
  return m;
}

// A winding grass-and-stone coastal path climbs the actual raised
// headland, with an open panoramic summit and simple wind cairn.
// A genuine miniature floating landmass: the exact circular playable
// support is a flat grassy summit. Every below-surface ring tapers within
// that footprint, and the rooted underside has a bounded body depth.
export function floatingIsletMesh(){
  const m=new Mesh(),p=skyIslet,n=40;
  const rock=0xb6b8aa,shade=0x657a90,moss=0x6a9c6e,grass=0x9aca66,light=0xc6d996;
  const sections=skyIsletProfile;
  // A single irregular suspended rock body under the unchanged flat
  // summit: coherent shelves and fractured vertical ribs, not a series
  // of smooth concentric bands. Positive inset stays inside the same
  // conservative collision profile even when the lower rings tilt.
  const at=(i:number,row:number):Point=>{
    const a=(i%n)*TAU/n,s=sections[row];
    const rib=.53+.29*Math.cos(a*3+1.1)+.14*Math.sin(a*7-.4);
    // Three massive unequal ribs remain broad under the grassy top.
    // The eroded side is cut much farther inward than the sunward flank.
    const fault=clamp(.51+.50*Math.sin(a*2+row*.36+.7));
    const broken=.07+.32*rib;
    const inset=[0,.05,.045,.11,.08,.14,.08][row]*fault;
    const detail=row===0?0:row===1?-(.018+.12*fault+.028*Math.sin(a*5)**2):-(inset+broken*(.65+.38*Math.sin(a*3+row*.80)));
    const rad=p.r*s.r*(1+detail);
    const drift=[0,0,.045,-.125,.17,.13,.14][row];
    const cross=[0,0,.08,.24,.14,-.07,-.084][row];
    const d=row===0?0:row===sections.length-1?s.d:s.d+clamp((.032+.043*row)*Math.sin(a*2+.70+row*.18)+.048*Math.sin(a*5-row*.45),-(.031+.045*row),.031+.045*row);
    return [p.x+Math.cos(a)*rad+drift,p.y-d,p.z+Math.sin(a)*rad+cross];
  };
  const stoneColor=(i:number,row:number)=>{
    const a=(i%n)*TAU/n;
    const lit=clamp(.53-.30*Math.cos(a)+.21*Math.sin(a)+.13*Math.sin(a*7+.45));
    const top=clamp((1.22-row)*.95);
    const face=mix(shade,rock,clamp(lit*(1-row*.043)+.16*Math.sin(a*3+row*.43)));
    const seam=clamp(.5+.5*Math.sin(a*5+row*.6))*((row===3||row===5)?.23:.07);
    const patina=mix(face,0x596f7d,seam);
    const green=mix(moss,grass,clamp(lit+.04*Math.sin(a*9)));
    const patch=clamp(.40+.55*Math.sin(a*4+.9)+.22*Math.cos(a*9));
    return mix(patina,green,row===2?patch*.75:top);
  };
  // Root/moss channels are tessellated into the rock faces themselves,
  // replacing the old overlaid ribbons. This keeps them anchored and
  // removes coplanar shimmer when the camera travels underneath.
  const channels=new Map<number,number>();
  for(let j=0;j<12;j++)channels.set(Math.round(j*n/12+.83*Math.sin(j*2.7)),.42+.58*Math.sin(j*2.7+.3)**2);
  const edge=(A:Point,B:Point,t:number):Point=>[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t,A[2]+(B[2]-A[2])*t];
  for(let row=1;row<sections.length;row++)for(let i=1;i<=n;i++){
    const A=at(i-1,row-1),B=at(i,row-1),C=at(i,row),D=at(i-1,row);
    const az=(i-.5)*TAU/n;
    const fracture=clamp(.55+.20*Math.sin(az*7+.9)+.18*Math.sin(az*3-row*.23));
    const side=clamp(.34+.27*Math.cos(az+1.6)+.19*Math.sin(az*3+.4));
    const mineral=mix(0x677983,0xd4c9a9,side);
    const seam=clamp(.47+.46*Math.sin(az*3+row*1.67)+.25*Math.cos(az*7));
    const topBand=mix(mineral,0xdfd2b4,seam*.6);
    const lowBand=mix(mineral,0x50677b,(1-seam)*.56);
    const edgeShade=row<=2?fracture*.2:fracture;
    const a=mix(stoneColor(i-1,row-1),topBand,edgeShade),
      b=mix(stoneColor(i,row-1),topBand,edgeShade),
      c=mix(stoneColor(i,row),lowBand,edgeShade+.10),
      d=mix(stoneColor(i-1,row),lowBand,edgeShade+.10);
    const strand=channels.get(i-1);
    if(strand!==undefined&&row>=3&&row<=5){
      const width=.48*strand*Math.pow(.57,row-3);
      const P=edge(A,B,width),green=mix(0x5c7950,0x95ab73,clamp(.65-.16*(row-3)+.20*Math.sin(az)));
      // A-C is the original diagonal. Partition the original triangle
      // into three non-overlapping planar triangles, no depth offsets.
      const R=edge(A,C,.74),PC=mix(a,b,width),RC=mix(a,c,.74);
      m.tri(A,P,R,green,mix(green,PC,.25),green);
      m.tri(P,C,R,PC,c,mix(green,RC,.3));
      m.tri(P,B,C,PC,b,c);
    }else m.tri(A,B,C,a,b,c);
    m.tri(C,D,A,c,d,a);
  }
  const bottom:Point=[p.x+.14,p.y-skyIsletDepth,p.z-.084];
  for(let i=1;i<=n;i++)m.tri(at(i-1,sections.length-1),at(i,sections.length-1),bottom,stoneColor(i-1,sections.length-1),stoneColor(i,sections.length-1),shade);
  // Connected flat radial meadow with a subtle wind-worn edge. The
  // collision radius is not a hidden rectangular extension.
  const top=(a:number,r:number):Point=>[p.x+Math.cos(a)*p.r*r,p.y,p.z+Math.sin(a)*p.r*r];
  const radii=[.20,.50,.78,1];
  for(let i=1;i<=n;i++){
    const a=(i-1)*TAU/n,b=i*TAU/n;
    const c=mix(grass,light,clamp(.50+.24*Math.sin(a*5)+.22*Math.cos(a*3)));
    m.tri([p.x,p.y,p.z],top(a,.20),top(b,.20),0xb9d68a,c,c);
    for(let k=1;k<radii.length;k++){
      const lo=radii[k-1],hi=radii[k],t=k===radii.length-1?mix(c,moss,.28):c;
      m.quad(top(a,lo),top(b,lo),top(b,hi),top(a,hi),c,t);
    }
  }
  // Scatter a miniature meadow at the rim; anything in the center stays
  // clear of the actual collectible and landing area. Grass and flowers
  // are cosmetic and low enough never to disguise a collision.
  const random=randomStream();
  for(let i=0;i<115;i++){
    const angle=random()*TAU,r=(.56+.37*random())*p.r,x=p.x+Math.cos(angle)*r,z=p.z+Math.sin(angle)*r,
      w=.028+random()*.048,h=.11+.22*random(),y=p.y+.006;
    m.tri([x-w,y,z],[x+w,y,z+.03],[x+.04,y+h,z+.055],0x508f5e,0x68ad62,0xc6d98d,.035);
    if(i%9!==0)continue;
    const col=i%3===0?0xffefb7:i%3===1?0xd4e6f4:0xe9aeb9;
    for(let j=0;j<5;j++){
      const a=j*TAU/5,dx=.105*Math.cos(a),dz=.105*Math.sin(a);
      m.tri([x,y+h,z],[x+dx-.32*dz,y+h+.035,z+dz+.32*dx],[x+dx+.32*dz,y+h+.035,z+dz-.32*dx],0xf5c875,col,col,.025);
    }
  }
  return m;
}

function headlandTrailWeight(x:number,z:number){
  if(x<33.5||x>44||z<3.5||z>12)return 0;
  let d=99;
  for(let i=1;i<headlandTrail.length;i++){
    const [a,b]=headlandTrail[i-1],[X,Z]=headlandTrail[i],dx=X-a,dz=Z-b;
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
    d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));
  }
  const summit=Math.hypot(x-eastHeadland.x,z-eastHeadland.z);
  return Math.max(clamp((.77-d)*2.1)*.84,clamp((1.10-summit)*1.8)*.49);
}

function headlandRockWeight(x:number,z:number){
  if(headlandLift(x,z)<=0)return 0;
  const dx=(height(x+.21,z)-height(x-.21,z))/.42,dz=(height(x,z+.21)-height(x,z-.21))/.42;
  const steep=clamp((Math.hypot(dx,dz)-.71)*1.7);
  const stripes=.48+.22*Math.sin(x*2.7+z*.8)+.14*Math.sin(x*.45-z*4.4);
  return steep*stripes*(1-headlandTrailWeight(x,z));
}

export function headlandBeacon(){
  const m=new Mesh(), {x,z,r}=headlandCairn;
  const y=height(x,z);
  // A dry-stacked coastal waymark: broad irregular slate slabs with
  // chipped shoulders, mineral strata and worn ochre top surfaces.
  // Eight sides, four side bands and two caps reuse the exact old
  // 240 triangle references per stone. Nothing protrudes beyond the
  // original cairn collision; only the high pennant extends over it.
  const slabs=[
    {bottom:-.17,top:.39,w:r*.96,phase:.24,ox:0,oz:0},
    {bottom:.29,top:.70,w:r*.78,phase:1.04,ox:.015,oz:-.013},
    {bottom:.59,top:.96,w:r*.59,phase:.48,ox:-.016,oz:.012},
    {bottom:.86,top:1.12,w:r*.42,phase:1.56,ox:.022,oz:.010},
  ];
  for(const [j,s] of slabs.entries()){
    const n=8,levels=[0,.18,.49,.79,1],spread=[.79,.96,1,.96,.80],rings:Point[][]=[];
    for(const [k,v] of levels.entries()){
      const ring:Point[]=[];
      for(let i=0;i<n;i++){
        const a=s.phase+i*TAU/n,w=s.w*spread[k]*(.94+.045*Math.sin(i*2.7+j*3)+.025*Math.cos(i*4.1+k));
        const X=x+s.ox+Math.cos(a)*w,Z=z+s.oz+Math.sin(a)*w*.89;
        let Y=y+s.bottom+(s.top-s.bottom)*v+.024*Math.sin(i*1.9+j*2.1)*(1-.32*v);
        // Seat the bottom stone into the actual rendered terrain,
        // including the sloped downhill side. The other stones share
        // overlapping bearing surfaces instead of floating above it.
        if(j===0&&k===0)Y=Math.min(Y,cascadeGround(X,Z)-.11);
        ring.push([X,Y,Z]);
      }
      rings.push(ring);
    }
    const slate=0x6a8083,chalk=0xcdc6a9,ochre=0xb39c79;
    // Keep baked mineral shading shared by the adjacent faces. Exact
    // attribute sharing also lets the existing town index pages reuse
    // all ring vertices, unlike a unique material for each triangle.
    const shades=levels.map((_,k)=>Array.from({length:n},(_,i)=>{
      const a=s.phase+i*TAU/n,L=clamp(.52-.33*Math.cos(a)+.21*Math.sin(a));
      const rock=mix(slate,k===2?ochre:chalk,L*.83+(k===4?.12:0));
      return mix(rock,k===4?chalk:ochre,k===2?.32:k===4?.49:.075);
    }));
    for(let k=1;k<rings.length;k++)for(let i=0;i<n;i++){
      const q=(i+1)%n,A=rings[k-1],B=rings[k],c=shades[k-1],d=shades[k];
      m.tri(A[i],A[q],B[q],c[i],c[q],d[q]);
      m.tri(B[q],B[i],A[i],d[q],d[i],c[i]);
    }
    const top:Point=[x+s.ox,y+s.top+.025,z+s.oz],bottom:Point=[x+s.ox,j===0?Math.min(y+s.bottom,cascadeGround(x+s.ox,z+s.oz)-.11):y+s.bottom,z+s.oz];
    for(let i=0;i<n;i++){
      const q=(i+1)%n;
      m.tri(rings[4][i],rings[4][q],top,shades[4][i],shades[4][q],0xddcfab);
      m.tri(rings[0][q],rings[0][i],bottom,shades[0][q],shades[0][i],slate);
    }
  }
  // Existing mast and flag envelope, with a folded swallow-tail and
  // warm cream / desaturated teal fabric. The two rows form the cut
  // in the tip: a continuous surface, no decal or transparency pass.
  m.tube([x,y+.98,z],[x,y+2.55,z],.05,.037,0xb08b58,8,0x785b48);
  const cloth=(u:number,v:number):Point=>[
    x+u*(1.14-.34*(1-Math.abs(2*v-1))*u*u),
    y+2.48-.10*u-v*(.43-.13*u),
    z+.15*Math.sin(u*TAU*.67)+.13*u+.045*Math.sin(u*Math.PI)*Math.sin(v*Math.PI),
  ];
  const fabric=(u:number,v:number)=>mix(0x488b8e,mix(0xe4c18a,0xf5ebca,1-Math.abs(2*v-1)),clamp((u-.12)*2.5));
  for(let i=0;i<4;i++)for(let j=0;j<2;j++){
    const a=i/4,b=(i+1)/4,l=j/2,h=(j+1)/2;
    m.tri(cloth(a,l),cloth(b,l),cloth(b,h),fabric(a,l),fabric(b,l),fabric(b,h));
    m.tri(cloth(b,h),cloth(a,h),cloth(a,l),fabric(b,h),fabric(a,h),fabric(a,l));
  }
  return m;
}

function grottoTrail(x:number,z:number){
  const c=mossGrotto,e=grottoEntrance;
  const d=Math.hypot(x-c.x,z-clamp(z,e.z,c.z));
  return clamp((.66-d)*2.1)*.34;
}

// A modest central forecourt reserved for future island routes. West
// gate is sandstone/teal, east gate timber with ivory pennants; both are
// physically open and have no misleading magical transition effect.
export function hubGatewayMesh(){
  const m=new Mesh(),stone=0xb9bdb0,shade=0x657a83,ivory=0xf0dfb9,teal=0x569b98,wood=0xb28452,dark=0x765844;
  for(const g of hubGates){
    const top=Math.max(height(g.x,g.z-g.half),height(g.x,g.z+g.half))+2.58;
    for(const s of [-1,1]){
      const x=g.x,z=g.z+s*g.half,r=g.postRadius,y=height(x,z);
      m.tube([x,y-.22,z],[x,y+.20,z],r,r,g.direction<0?shade:0x9ca898,12,shade);
      m.tube([x,y+.20,z],[x,y+.44,z],r,r*.83,ivory,12,g.direction<0?shade:dark);
      m.tube([x,y+.43,z],[x,top-.24,z],r*.78,r*.78,g.direction<0?stone:wood,8,g.direction<0?shade:dark);
      m.tube([x,top-.28,z],[x,top-.09,z],r*.83,r,g.direction<0?ivory:wood,10,shade);
      m.tube([x,top-.09,z],[x,top+.07,z],r,r,g.direction<0?teal:dark,10,shade);
      // The subtle banding distinguishes these functional gate posts
      // from the ceremonial main shrine columns.
      for(const h of [.72,1.52]){
        if(y+h<top-.3)m.tube([x,y+h,z],[x,y+h+.09,z],r*.82,r*.82,g.direction<0?0xc2aa7e:teal,8,shade);
      }
    }
    const p=(u:number,v:number,d:number):Point=>[g.x+d,top+v,g.z+u];
    if(g.direction<0){
      // A low triangular pediment with separate stone panels, leaving
      // the full rectangular entrance open at comfortable head height.
      const edge=g.half+.31;
      for(const d of [-.32,.32]){
        m.quad(p(-edge,0,d),p(edge,0,d),p(edge,.22,d),p(-edge,.22,d),stone,ivory);
        m.tri(p(-edge,.22,d),p(edge,.22,d),p(0,.64,d),stone,ivory,0xc9cdb5);
        // Flat jade inlay: mountain/ridge silhouette, not a clickable UI.
        const D=d>0?d+.009:d-.009;
        m.tri(p(-.52,.25,D),p(-.10,.48,D),p(.20,.25,D),teal,ivory,teal);
        m.tri(p(-.04,.25,D),p(.29,.42,D),p(.55,.25,D),teal,0x9fc8b3,teal);
      }
      m.quad(p(-edge,0,-.32),p(-edge,0,.32),p(-edge,.22,.32),p(-edge,.22,-.32),shade);
      m.quad(p(edge,0,.32),p(edge,0,-.32),p(edge,.22,-.32),p(edge,.22,.32),shade);
      m.quad(p(-edge,.22,-.32),p(0,.64,-.32),p(0,.64,.32),p(-edge,.22,.32),ivory,stone);
      m.quad(p(0,.64,-.32),p(edge,.22,-.32),p(edge,.22,.32),p(0,.64,.32),ivory,stone);
      m.quad(p(-edge,0,-.32),p(edge,0,-.32),p(edge,0,.32),p(-edge,0,.32),shade);
    }else{
      // Open timber lintel, curved fabric valance and wind ribbons up
      // above the player. No solid structures beyond the post footprint.
      m.tube(p(-g.half-.27,0,0),p(g.half+.27,0,0),.15,.15,wood,8,dark);
      for(const s of [-1,1]){
        m.tube(p(s*(g.half+.15),.13,-.39),p(s*(g.half+.15),.13,.39),.072,.072,wood,7,dark);
        m.tube(p(s*g.half,0,0),p(s*(g.half-.65),.37,0),.055,.046,wood,6,dark);
      }
      for(let i=0;i<16;i++){
        const a=-1+i/8,b=a+.125;
        const sail=(u:number,d:number)=>p(u*(g.half+.22),.16+.39*(1-u*u)-.12*d*d,d*.55);
        m.quad(sail(a,-1),sail(b,-1),sail(b,1),sail(a,1),i%4<2?teal:ivory,ivory);
        for(const d of [-1,1]){
          const A=sail(a,d),B=sail(b,d);
          if(i%2===0)m.tri(A,B,[(A[0]+B[0])/2,Math.min(A[1],B[1])-.16,(A[2]+B[2])/2],ivory,teal,ivory,.035);
        }
      }
    }
  }
  for(const [x,z,r] of hubPlanters){
    const y=height(x,z);
    m.tube([x,y-.1,z],[x,y+.46,z],r*.74,r,0x9aa99b,12,shade);
    m.tube([x,y+.42,z],[x,y+.51,z],r,r,ivory,12,stone);
    m.tube([x,y+.46,z],[x,y+.50,z],r*.84,r*.84,0x85745a,10,dark);
    for(let i=0;i<7;i++){
      const a=i*TAU/7,h=.19+.12*Math.sin(i*2.7),dx=.23*Math.cos(a),dz=.23*Math.sin(a);
      m.tube([x,y+.49,z],[x+dx,y+.58+h,z+dz],.017,.01,0x559460,5);
      m.ball(x+dx,y+.58+h,z+dz,.088,.071,.088,i%2?0xe9aeb9:0xffe6a3,0xb47c7a,7,4);
    }
  }
  return m;
}

// Flat octagonal paving follows the actual terrain. Individual small
// tiles keep the walkable slope honest and avoid a false elevated deck.
export function hubPlazaMesh(){
  const m=new Mesh(),{x,z,r}=hubPlaza;
  const at=(u:number,v:number,d=.08):Point=>[x+u,height(x+u,z+v)+d,z+v];
  const polar=(a:number,R:number,d=.08)=>at(Math.cos(a)*R,Math.sin(a)*R,d);
  for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){
    const u=i*.52,v=j*.52;
    if(Math.hypot(u,v)>r-.33)continue;
    const c=(i+j)%2===0?0xe1d6b7:0xd6cbae;
    m.quad(at(u-.24,v-.24),at(u+.24,v-.24),at(u+.24,v+.24),at(u-.24,v+.24),c,mix(c,0xc6bb9f,.22));
  }
  for(let i=0;i<64;i++){
    const a=i*TAU/64,b=(i+1)*TAU/64;
    m.quad(polar(a,r*.87,.10),polar(b,r*.87,.10),polar(b,r*.94,.10),polar(a,r*.94,.10),0xb6b8a0,0xe6d6ad);
    if(i%8<3)m.quad(polar(a,r*.73,.10),polar(b,r*.73,.10),polar(b,r*.79,.10),polar(a,r*.79,.10),0x6da29b,0x9fc6b2);
  }
  // An understated compass wind rose, open and decorative, leaves the
  // center available for the eventual hub characters and interaction.
  for(let i=0;i<8;i++){
    const a=i*TAU/8,tip=i%2===0?1.39:.86;
    m.tri(at(0,0,.12),polar(a-.53,.31,.12),polar(a,tip,.12),0xf0ddb2,0xd4bb87,0x9dc6af);
    m.tri(at(0,0,.12),polar(a,tip,.12),polar(a+.53,.31,.12),0x568b8b,0x8db7a5,0x568b8b);
  }
  for(let i=0;i<4;i++){
    const X=hubApproach.x-x,V=hubApproach.z-z+i*.5;
    m.quad(at(X-.53,V-.19),at(X+.53,V-.19),at(X+.48,V+.23),at(X-.48,V+.23),0xe0cda4,0xeeddb7);
  }
  return m;
}

// A little working-looking inn and open tea porch, rather than a second
// pavilion. The cottage's warm gable, shutters and hanging cup emblem
// create a distinct hub landmark without implying a new interaction.
export function hubInnMesh(){
  const m=new Mesh(),c=hubInn;
  const wood=0xb08a62,dark=0x705945,trim=0xe6d4ad,plaster=0xf2e5cf,stone=0xa9aea1,stoneShade=0x7d8b86,teal=0x55958d,glass=0x62979b;
  const W=c.rx,D=c.rz,corners=[[-W,-D],[W,-D],[W,D],[-W,D]];
  const base=height(c.x-W,c.z)+.09,top=base+3.68,rise=2.02,ridge=top+rise;
  const at=(u:number,y:number,v:number):Point=>[c.x+u,y,c.z+v];
  for(let i=0;i<4;i++){
    const j=(i+1)%4,[u,v]=corners[i],[U,V]=corners[j];
    const foundation=Math.min(base-.05,...Array.from({length:13},(_,n)=>height(c.x+u+(U-u)*n/12,c.z+v+(V-v)*n/12)))-.13;
    m.quad(at(u,foundation,v),at(U,foundation,V),at(U,base,V),at(u,base,v),stoneShade,stone);
    m.quad(at(u,base,v),at(U,base,V),at(U,top,V),at(u,top,v),mix(plaster,trim,i%2?.13:.02),plaster);
    // Thin perimeter bands and corner timber sit just outside the wall,
    // not behind another coincident plaster face.
    const du=(u+U)*.009,dv=(v+V)*.009;
    for(const h of [.09,3.46]){
      // The west base rail terminates at the entrance. Continuing it
      // behind the leaf almost coincides with the painted door depth.
      if(i===3&&h===.09){for(const [a,b] of [[-D,-.70],[.70,D]])m.quad(at(u+du,base+h,a),at(U+du,base+h,b),at(U+du,base+h+.09,b),at(u+du,base+h+.09,a),wood,trim);}
      else m.quad(at(u+du,base+h,v+dv),at(U+du,base+h,V+dv),at(U+du,base+h+.09,V+dv),at(u+du,base+h+.09,v+dv),wood,trim);
    }
    m.tube(at(u,base,v),at(u,top,v),.085,.085,wood,5,dark);
  }
  const ew=D+.25,ed=W+.25,roofAt=(u:number,y:number,v:number)=>at(v,y,u);
  for(const s of [-1,1]){
    m.tri(roofAt(-D,top,s*W),roofAt(D,top,s*W),roofAt(0,ridge,s*W),plaster,trim,plaster);
    m.tube(roofAt(-ew,top-.02,s*ed),roofAt(0,ridge,s*ed),.048,.048,wood,6,dark);
    m.tube(roofAt(0,ridge,s*ed),roofAt(ew,top-.02,s*ed),.048,.048,wood,6,dark);
    for(let j=0;j<8;j++){
      const a=-ed+2*ed*j/8,b=-ed+2*ed*(j+1)/8;
      const tint=mix(0xb87558,0xd7a277,.30+.19*Math.sin(j*2.7+s*.7));
      m.quad(roofAt(0,ridge,a),roofAt(s*ew,top-.025,a),roofAt(s*ew,top-.025,b),roofAt(0,ridge,b),tint,mix(tint,0x956650,.12));
    }
    m.tube(roofAt(s*ew,top-.055,-ed),roofAt(s*ew,top-.055,ed),.058,.058,wood,6,dark);
  }
  m.tube(roofAt(0,ridge+.025,-ed),roofAt(0,ridge+.025,ed),.065,.065,0xc0ad86,7,dark);
  // A stout chimney anchors to its actual roof slope.
  const X=1.28,Z=1.16,Y=ridge-rise*X/ew,roofPoint=(u:number,y:number,v:number)=>roofAt(X+u,y,Z+v);
  const a=roofPoint(-.18,Y-.13,-.19),b=roofPoint(.18,Y-.13,-.19),d=roofPoint(-.18,Y-.13,.19),e=roofPoint(.18,Y-.13,.19);
  const A=roofPoint(-.18,Y+.49,-.19),B=roofPoint(.18,Y+.49,-.19),D0=roofPoint(-.18,Y+.49,.19),E=roofPoint(.18,Y+.49,.19);
  m.quad(a,b,B,A,stoneShade,stone);m.quad(b,e,E,B,stone,trim);m.quad(e,d,D0,E,stone,trim);m.quad(d,a,A,D0,stoneShade,stone);m.quad(A,B,E,D0,dark,wood);
  // West facade: framed closed service door and a shuttered window
  // with a real little sill. They are decorative, not fake buttons.
  const front=(v:number,y:number,offset=.018)=>at(-W-offset,base+y,v);
  const panel=(v0:number,v1:number,y0:number,y1:number,d:number,col:number)=>m.quad(front(v0,y0,d),front(v1,y0,d),front(v1,y1,d),front(v0,y1,d),col);
  // Wide central entrance, flanked by large shuttered common-room
  // windows. Solid facade panels are separated in depth, including
  // the base rail which now stops at each door jamb.
  panel(-.70,.70,.025,2.60,.034,wood);panel(-.60,.60,.06,2.51,.060,teal);
  panel(-.51,.51,1.65,2.36,.086,glass);
  for(const anchor of [-1.47,1.47]){
    panel(anchor-.61,anchor+.61,1.07,2.48,.034,wood);
    panel(anchor-.50,anchor+.50,1.18,2.37,.060,glass);
    panel(anchor-.025,anchor+.025,1.18,2.37,.086,trim);
    panel(anchor-.50,anchor+.50,1.75,1.80,.086,trim);
    panel(anchor-.78,anchor-.61,1.10,2.45,.060,teal);
    panel(anchor+.61,anchor+.78,1.10,2.45,.060,teal);
    m.tube(front(anchor-.68,1.05,.10),front(anchor+.68,1.05,.10),.07,.07,wood,6,dark);
    const box=(d:number,h:number,v:number)=>front(v,h,anchor+v);
    m.quad(box(.20,.87,-.54),box(.20,.87,.54),box(.20,1.05,.54),box(.20,1.05,-.54),wood,trim);
    m.quad(box(.02,1.05,-.54),box(.20,1.05,-.54),box(.20,1.05,.54),box(.02,1.05,.54),dark,wood);
    for(const s of [-.54,.54])m.quad(box(.02,.87,s),box(.20,.87,s),box(.20,1.05,s),box(.02,1.05,s),wood,trim);
    for(let i=0;i<6;i++){
      const v=anchor-.45+i*.18,h=1.10+.07*Math.sin(i*2.7),P=front(v,h,.12);
      m.tri(front(v-.028,1.05,.12),front(v+.028,1.05,.12),P,0x699761,0x82a96d,0x9cbd77);
      m.ball(P[0],P[1]+.025,P[2],.058,.047,.061,i%2?0xf0b6a2:0xf8d78e,0xb58a75,5,3);
    }
  }
  // Three panes in each long side: visibly a shared public room, not
  // a one-person cabin. Mullions and frame are clearly depth separated.
  for(const s of [-1,1]){
    const side=(u:number,y:number,d:number)=>at(u,base+y,s*(D+d));
    const win=(u0:number,u1:number,y0:number,y1:number,d:number,col:number)=>m.quad(side(u0,y0,d),side(u1,y0,d),side(u1,y1,d),side(u0,y1,d),col);
    for(const a of [-3.45,0,3.45]){
      win(a-.64,a+.64,1.12,2.46,.034,wood);win(a-.54,a+.54,1.22,2.36,.060,glass);
      win(a-.025,a+.025,1.22,2.36,.086,trim);win(a-.54,a+.54,1.76,1.81,.086,trim);
    }
  }
  // The actual open porch has two narrow collidable supports and a
  // pitched woven awning, leaving the central entry/standing space free.
  const porchTop=Math.max(...hubInnPosts.map(([x,z])=>height(x,z)))+3.16,attach=top-.21;
  for(const [x,z,r] of hubInnPosts){
    const y=height(x,z);
    m.tube([x,y-.12,z],[x,y+.19,z],r,r,stone,8,stoneShade);
    m.tube([x,y+.15,z],[x,porchTop,z],r*.72,r*.72,wood,7,dark);
    m.tube([x,porchTop-.25,z],[x+.42,porchTop+.11,z],.05,.05,wood,6,dark);
  }
  const cloth=(u:number,v:number):Point=>[c.porchX+u*(c.x-W-c.porchX),porchTop+u*(attach-porchTop)+.10*Math.sin(Math.PI*u),c.z+1.35*(1-u)+.40*u+v*(1-.10*u)];
  for(let j=0;j<10;j++){
    const a=-2.20+j*.44,b=a+.44,tint=j%4<2?teal:trim;
    for(let k=0;k<4;k++){const u=k/4,v=(k+1)/4;m.quad(cloth(u,a),cloth(v,a),cloth(v,b),cloth(u,b),tint,mix(tint,trim,.12));}
    const A=cloth(0,a),B=cloth(0,b);
    m.tri(A,B,[(A[0]+B[0])/2,porchTop-.14,(A[2]+B[2])/2],tint,trim,tint);
  }
  m.tube(cloth(0,-2.20),cloth(0,2.20),.055,.055,wood,6,dark);
  const bench=hubInnBench,y=Math.max(height(bench.x,bench.z-.70),height(bench.x,bench.z+.70))+.34;
  for(const s of [-1,1]){
    const z=bench.z+s*.64,Y=height(bench.x,z);
    m.tube([bench.x,Y-.05,z],[bench.x,y,z],.085,.085,wood,6,dark);
  }
  const seat=(u:number,h:number,v:number):Point=>[bench.x+u,y+h,bench.z+v];
  m.quad(seat(-bench.rx,.10,-bench.rz),seat(bench.rx,.10,-bench.rz),seat(bench.rx,.10,bench.rz),seat(-bench.rx,.10,bench.rz),trim,wood);
  for(const s of [-1,1])m.quad(seat(s*bench.rx,0,-bench.rz),seat(s*bench.rx,0,bench.rz),seat(s*bench.rx,.10,bench.rz),seat(s*bench.rx,.10,-bench.rz),wood,trim);
  for(const s of [-1,1])m.quad(seat(-bench.rx,0,s*bench.rz),seat(bench.rx,0,s*bench.rz),seat(bench.rx,.10,s*bench.rz),seat(-bench.rx,.10,s*bench.rz),wood,trim);
  // Blender-authored lanterns and cup emblem use the original pivots
  // and clearance. Their triangles join the same static village mesh.
  for(const s of [-1,1])appendBlenderInnLantern(m,c.porchX+.30,porchTop+.03,c.z+1.35+s*1.72);
  appendBlenderInnSign(m,c.porchX-.012,porchTop-.045,c.z+1.35);
  return m;
}
export function hubInnFloor(){
  const m=new Mesh(),c=hubInn;
  const at=(x:number,z:number,dy=.078):Point=>[x,height(x,z)+dy,z];
  // Thin stone pavers conform to real terrain; no false raised porch.
  for(let i=0;i<10;i++)for(let j=-4;j<=6;j++){
    const x=c.porchX-.15+i*.34,z=c.z+j*.56,col=(i+j)%2?0xd4c9ad:0xe1d6ba;
    if(z-.263<=21.8&&x-.153<=3.65)continue;
    m.quad(at(x-.153,z-.263),at(x+.153,z-.263),at(x+.153,z+.263),at(x-.153,z+.263),col,mix(col,0xc8bd9d,.11));
  }
  for(let i=0;i<4;i++){
    const x=c.porchX-.36-i*.38,z=c.z+.10*i;
    m.quad(at(x-.17,z-.40),at(x+.17,z-.40),at(x+.17,z+.40),at(x-.17,z+.40),0xd6c6a3,0xe4d5b3);
  }
  return m;
}
function hubInnTrailWeight(x:number,z:number){
  if(x < -3.1||x > 6.2||z < 22.2||z > 26.4)return 0;
  let d=99;
  for(let i=1;i<hubInnTrail.length;i++){
    const [a,b]=hubInnTrail[i-1],[X,Z]=hubInnTrail[i],dx=X-a,dz=Z-b;
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
    d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));
  }
  const c=hubInn,court=clamp((c.rz+.10-Math.abs(z-c.z))*2.2)*clamp((x-(c.porchX-.35))*2.5)*clamp((c.x+c.rx+.15-x)*2.5);
  return Math.max(court*.84,clamp((.76-d)*1.8)*.70);
}

// A tiny permanent gathering shelter, visually distinct from Miro's
// cloth workshop. Timber rafters, jade roof and a fabric travel pennant
// give the hub a destination without presenting a new quest interaction.
export function wayfarerShelterMesh(){
  const m=new Mesh(),c=wayfarerShelter;
  const wood=0xb48b5c,dark=0x6a5146,trimit=0xeddcaf;
  const base=Math.max(...wayfarerPosts.map(([x,z])=>height(x,z)))+2.55;
  for(const [x,z,r] of wayfarerPosts){
    const y=height(x,z);
    m.tube([x,y-.16,z],[x,y+.19,z],r,r,0x939d8c,8,0x6d8078);
    m.tube([x,y+.15,z],[x,base+.04,z],r*.83,r*.83,wood,8,dark);
    m.tube([x,y+.20,z],[x,y+.31,z],r,r,trimit,8,dark);
    m.tube([x,base-.17,z],[x,base-.03,z],r,r,trimit,8,dark);
    const dx=Math.sign(c.x-x);
    m.tube([x,base-.46,z],[x+dx*.49,base-.025,z],.085,.06,wood,7,dark);
  }
  for(const s of [-1,1]){
    m.tube([c.x-2.05,base,c.z+s*1.30],[c.x+2.05,base,c.z+s*1.30],.09,.09,wood,8,dark);
    m.tube([c.x+s*1.95,base,c.z-1.42],[c.x+s*1.95,base,c.z+1.42],.105,.105,wood,8,dark);
  }
  // Blender-authored staggered glazed shingles, thick eaves and ridge
  // share the existing curved roof envelope and static village batch.
  appendBlenderWayfarerRoof(m,c.x,base,c.z);
  // Solid benches use the same three circles as movement collision.
  const block=(x:number,y:number,z:number,rx:number,ry:number,rz:number,col:number)=>{
    const a:Point=[x-rx,y,z-rz],b:Point=[x+rx,y,z-rz],d:Point=[x-rx,y,z+rz],e:Point=[x+rx,y,z+rz];
    const A:Point=[a[0],y+ry,a[2]],B:Point=[b[0],y+ry,b[2]],D:Point=[d[0],y+ry,d[2]],E:Point=[e[0],y+ry,e[2]];
    m.quad(A,B,E,D,col, mix(col,trimit,.2));m.quad(a,b,B,A,dark,col);m.quad(b,e,E,B,dark,col);m.quad(e,d,D,E,dark,col);m.quad(d,a,A,D,dark,col);
  };
  for(const p of wayfarerBenches){
    const y=Math.max(height(p.x,p.z-.62),height(p.x,p.z+.62))+.39;
    for(const s of [-1,1]){
      const z=p.z+s*.50,h=height(p.x,z);
      m.tube([p.x,h-.07,z],[p.x,y,z],.12,.10,wood,7,dark);
    }
    block(p.x,y,p.z,.23,.11,.73,wood);
    block(p.x,y+.49,p.z,.035,.15,.68,0x759c88);
    for(const s of [-1,1])m.tube([p.x,y,p.z+s*.57],[p.x,y+.49,p.z+s*.57],.06,.06,wood,7,dark);
  }
  // A rear suspended guild pennant. The single emblem echoes the
  // plaza compass; it is a decorative directional sign, not an NPC.
  for(const s of [-1,1])m.tube([c.x+s*.55,base,c.z+1.31],[c.x+s*.55,base-.20,c.z+1.31],.016,.016,dark,5,dark);
  m.tube([c.x-.68,base-.20,c.z+1.31],[c.x+.68,base-.20,c.z+1.31],.042,.042,trimit,7,dark);
  const flag=(u:number,v:number,front=0):Point=>[c.x+u,base-.22-v,c.z+1.31+.075*Math.sin(u*4+v*1.5)+front];
  for(let i=0;i<8;i++){
    const a=-.58+i*.145,b=a+.145;
    const A=flag(a,0),B=flag(b,0),D=flag(a,.59+.14*(1-Math.abs(a)/.58)),E=flag(b,.59+.14*(1-Math.abs(b)/.58));
    m.quad(A,B,E,D,i===0||i===7?trimit:0x5ca8a3,0x83b4a1);
  }
  for(const face of [-.013,.013]){
    const center=flag(0,.35,face);
    for(let i=0;i<4;i++){const a=i*TAU/4,b=a+TAU/8;
      m.tri(center,flag(Math.cos(a)*.26,.35+Math.sin(a)*.26,face),flag(Math.cos(b)*.09,.35+Math.sin(b)*.09,face),trimit,0xf5dfb1,trimit);
    }
  }
  return m;
}

export function wayfarerShelterFloor(){
  const m=new Mesh(),c=wayfarerShelter;
  const at=(u:number,v:number,dy=.078):Point=>[c.x+u,height(c.x+u,c.z+v)+dy,c.z+v];
  for(let i=-4;i<=4;i++)for(let j=-3;j<=3;j++){
    const u=i*.46,v=j*.42,col=(i+j)%2?0xc6c7ad:0xe1d7bc;
    m.quad(at(u-.213,v-.194),at(u+.213,v-.194),at(u+.213,v+.194),at(u-.213,v+.194),col,mix(col,0x95ab93,.18));
  }
  // Broad stone walkway from the existing south plaza edge to open door.
  for(let j=0;j<2;j++){
    const v=-1.52-j*.40;
    m.quad(at(-.62,v),at(.62,v),at(.55,v-.28),at(-.55,v-.28),0xd3c5a1,0xe2d6b3);
  }
  return m;
}
function wayfarerTrailWeight(x:number,z:number){
  const c=wayfarerShelter;
  if(z<32.3||z>37.2||Math.abs(x-c.x)>2.35)return 0;
  const court=clamp((c.rx-Math.abs(x-c.x))*3)*clamp((c.rz-Math.abs(z-c.z))*3);
  const entry=clamp((.83-Math.abs(x-c.x))*2.4)*clamp((z-32.3)*2)*clamp((c.z-z)*2);
  return Math.max(court,entry*.82);
}

// Two natural terrain ridges frame a footpath through the west coast.
// Color, plants and stones highlight actual elevation rather than a
// painted cliff or a disconnected false playable tunnel.
// A second independent height-field patch, genuinely above the water
// plane. It uses the same height() sampled by ground support physics and
// does not stretch the mainland mesh or consume its seeded random stream.
export function satelliteTerrain(){
  const m=new Mesh(),c=oceanIslet,step=.375;
  const x0=c.x-c.rx*1.17,z0=c.z-c.rz*1.17;
  const columns=Math.ceil(c.rx*2.34/step),rows=Math.ceil(c.rz*2.34/step);
  let old:Point[]=[],colors:number[]=[];
  for(let j=0;j<=rows;j++){
    const row:Point[]=[],cols:number[]=[];
    for(let i=0;i<=columns;i++){
      const x=x0+i*step,z=z0+j*step,y=height(x,z);
      const sun=clamp(.53+.22*Math.sin(x*1.7+z*.8)+.24*(height(x+.5,z)-y));
      const turf=mix(0x5ca36d,0xc3d77e,sun);
      const beach=mix(0xdac29a,0xffe6b2,sun);
      row.push([x,y,z]);cols.push(mix(beach,turf,clamp((y-.42)*1.25)));
      if(i&&j&&Math.max(y,old[i][1],old[i-1][1],row[i-1][1])>-.6){
        m.tri(old[i-1],old[i],row[i],colors[i-1],colors[i],cols[i]);
        m.tri(row[i],row[i-1],old[i-1],cols[i],cols[i-1],colors[i-1]);
      }
    }
    old=row;colors=cols;
  }
  return m;
}

// Island vegetation is intentionally authored separately: two low-poly
// sea palms, sparse meadow, no false walkable landmass. Trunks have the
// matching real collision circles. The return-current collar is flush.
export function satelliteScenery(){
  const m=new Mesh(), c=oceanIslet,l=satelliteLift;
  for(const [index,p] of satelliteTrees.entries()){
    const y=height(p.x,p.z),s=p.s;
    const A:Point=[p.x,y-.15,p.z],B:Point=[p.x+.12*s,y+1.65*s,p.z-.14*s],C:Point=[p.x+.30*s,y+3.38*s,p.z-.40*s];
    m.tube(A,B,p.r*.87,p.r*.62,0xa58558,9,0x6f6552);
    m.tube(B,C,p.r*.62,.108*s,0xbe9561,9,0x806c57);
    for(let j=0;j<7;j++){
      const phase=j*TAU/7+index*.8;
      const at=(t:number,u:number):Point=>{
        const w=.37*s*Math.sin(Math.PI*t)*u,length=1.88*s*t;
        return [C[0]+Math.cos(phase)*length-Math.sin(phase)*w,
          C[1]+.45*s*Math.sin(Math.PI*t)-.46*s*t*t,
          C[2]+Math.sin(phase)*length+Math.cos(phase)*w];
      };
      for(let k=0;k<8;k++){
        const a=k/8,b=(k+1)/8;
        m.quad(at(a,-1),at(b,-1),at(b,0),at(a,0),0x6cb260,0x96c56d);
        m.quad(at(a,0),at(b,0),at(b,1),at(a,1),0x4e996d,0x76b36a);
      }
    }
  }
  const at=(a:number,r:number):Point=>{
    const x=l.x+Math.cos(a)*r,z=l.z+Math.sin(a)*r;
    return [x,height(x,z)+.085,z];
  };
  for(let i=0;i<48;i++){
    const a=i*TAU/48,b=(i+1)*TAU/48;
    m.quad(at(a,l.r*.84),at(b,l.r*.84),at(b,l.r),at(a,l.r),0x9ca99b,0xe8d8ae);
    if(i%8<3)m.quad(at(a,l.r*.66),at(b,l.r*.66),at(b,l.r*.76),at(a,l.r*.76),0x619c98,0xb7d8b8);
  }
  const random=randomStream();
  for(let i=0;i<185;i++){
    const a=random()*TAU,r=.20+random()*.61,x=c.x+Math.cos(a)*c.rx*r,z=c.z+Math.sin(a)*c.rz*r,y=height(x,z);
    if(y<.75||Math.hypot(x-l.x,z-l.z)<l.r+.12||satelliteTrees.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+.25))continue;
    const w=.025+.035*random(),h=.11+.20*random();
    m.tri([x-w,y-.020,z],[x+w,y-.020,z+.03],[x+.033,y+h,z+.035],0x508f5e,0x75b96b,0xc1db86,.025);
    if(i%11===0)for(let k=0;k<5;k++){
      const t=k*TAU/5,dx=.086*Math.cos(t),dz=.086*Math.sin(t);
      m.tri([x,y+h,z],[x+dx-.25*dz,y+h+.035,z+dz+.25*dx],[x+dx+.25*dz,y+h+.035,z+dz-.25*dx],0xf5c875,0xffe9b5,0xffe9b5);
    }
  }
  return m;
}

// Two separate, original wind resonators in a modest ruined courtyard.
// Static supports occupy exactly their collision circles. The rotors
// are exported as a separate local XY mesh for active-state animation.
export function puzzleCourtyard(){
  const m=new Mesh(),stone=0xa8b5a9,shade=0x657a80,ivory=0xe6d6ad,bronze=0xb99c65,teal=0x699f9a;
  for(const p of puzzleMechanisms){
    const y=height(p.x,p.z),[x,Y,z]=p.pivot,r=p.bodyR;
    m.tube([x,y-.23,p.z],[x,y+.16,p.z],r,r,shade,12);
    m.tube([x,y+.16,p.z],[x,y+.43,p.z],r,r*.78,ivory,12,shade);
    m.tube([x,y+.42,p.z],[x,Y-.29,p.z],r*.72,r*.54,stone,10,shade);
    for(const a of [.60,1.22,1.73]){
      m.tube([x,y+a,p.z],[x,y+a+.085,p.z],r*.75,r*.75,a===1.22?teal:bronze,10,shade);
    }
    m.ball(x,Y-.05,p.z,.37,.31,.32,stone,shade,12,6);
    m.tube([x,Y,p.z-.14],[x,Y,z+.035],.16,.16,bronze,10,shade);
    // Bronze fins framing the rotor from behind, all above standing
    // head height and inside its intended visual silhouette.
    for(const s of [-1,1]){
      m.tube([x+s*.21,Y-.31,p.z],[x+s*.35,Y+.16,p.z],.045,.036,bronze,6,shade);
      m.tube([x+s*.35,Y+.16,p.z],[x+s*.25,Y+.32,p.z],.036,.025,bronze,6,shade);
    }
  }
  for(const [index,p] of puzzleRuinPosts.entries()){
    const y=height(p.x,p.z),phase=index*2.7;
    // Irregular broken crowns rather than another pristine gateway.
    m.tube([p.x,y-.18,p.z],[p.x,y+.22,p.z],p.r,p.r,shade,9);
    m.tube([p.x,y+.22,p.z],[p.x+.035*Math.sin(phase),y+p.h*.72,p.z],p.r*.89,p.r*.78,stone,9,shade);
    const top:Point=[p.x+.04,y+p.h,p.z-.03];
    for(let i=0;i<9;i++){
      const a=i*TAU/9,b=(i+1)*TAU/9;
      const at=(t:number):Point=>[p.x+Math.cos(t)*p.r*.78,y+p.h*.72+.16*Math.sin(t*3+phase),p.z+Math.sin(t)*p.r*.78];
      m.tri(at(a),at(b),top,teal,stone,ivory);
    }
  }
  return m;
}

export function puzzleRotor(){
  const m=new Mesh(),bronze=0xc39f66,teal=0x599a98,ivory=0xf5dfb6,shade=0x677f80;
  const at=(a:number,r:number,d:number):Point=>[Math.cos(a)*r,Math.sin(a)*r,d];
  for(let i=0;i<40;i++){
    const a=i*TAU/40,b=(i+1)*TAU/40;
    m.quad(at(a,.68,.054),at(b,.68,.054),at(b,.78,.054),at(a,.78,.054),bronze,ivory);
    m.quad(at(a,.78,-.054),at(b,.78,-.054),at(b,.68,-.054),at(a,.68,-.054),shade,bronze);
    m.quad(at(a,.78,.054),at(b,.78,.054),at(b,.78,-.054),at(a,.78,-.054),bronze,shade);
    m.quad(at(a,.68,-.054),at(b,.68,-.054),at(b,.68,.054),at(a,.68,.054),shade,ivory);
  }
  // Four swept wind vanes, visibly different from the five-bladed
  // windwheel in Miro's existing station.
  for(let j=0;j<4;j++){
    const phase=j*TAU/4;
    for(let i=0;i<9;i++){
      const u=i/9,v=(i+1)/9;
      const blade=(t:number,s:number):Point=>at(phase+.73*t+s*.27*Math.sin(Math.PI*t),.17+.54*t,s*.04);
      m.quad(blade(u,-1),blade(v,-1),blade(v,1),blade(u,1),teal,ivory);
    }
    m.tube(at(phase,.12,0),at(phase+.73,.72,0),.027,.023,bronze,5,shade);
  }
  m.tube([0,0,-.077],[0,0,.077],.20,.20,bronze,12,shade);
  m.ball(0,0,.066,.10,.10,.038,0xa7ccc2,0x598d8d,8,4);
  return m;
}

export function puzzleCourtyardFloor(){
  const m=new Mesh(), c=windPuzzle;
  const point=(x:number,z:number,dy=.078):Point=>[x,height(x,z)+dy,z];
  const polar=(x:number,z:number,a:number,r:number,dy=.085)=>point(x+Math.cos(a)*r,z+Math.sin(a)*r,dy);
  // Worn open court floor, tiled in small panels to match the real slope.
  for(let i=-6;i<=6;i++)for(let j=-5;j<=5;j++){
    const x=c.x+i*.61,z=c.z+j*.59;
    if(Math.hypot((x-c.x)*.91,z-c.z)>c.r-.53)continue;
    const c0=(i+j)%3===0?0xc0c1a8:0xd3cbb0;
    m.quad(point(x-.28,z-.27),point(x+.28,z-.27),point(x+.28,z+.27),point(x-.28,z+.27),c0,mix(c0,0xb5b49e,.22));
  }
  for(const p of puzzleMechanisms){
    // Each pedestal gets its own concentric bronze/teal collar.
    for(let i=0;i<40;i++){
      const a=i*TAU/40,b=(i+1)*TAU/40;
      m.quad(polar(p.x,p.z,a,.64,.105),polar(p.x,p.z,b,.64,.105),polar(p.x,p.z,b,.84,.105),polar(p.x,p.z,a,.84,.105),0x6d9d97,0xe3cc9c);
    }
    // A restrained, directional etched channel links each mechanism to
    // the central reveal seal. No premature animated completion cue.
    const dx=puzzleReward.x-p.x,dz=puzzleReward.z-p.z,len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len;
    for(let i=4;i<20;i++){
      const a=i/20,b=(i+1)/20,w=.06+.035*Math.sin(a*Math.PI);
      const q=(t:number,s:number)=>point(p.x+dx*t+nx*w*s,p.z+dz*t+nz*w*s,.112);
      m.quad(q(a,-1),q(b,-1),q(b,1),q(a,1),0x8caaa1,0xcbbb95);
    }
  }
  for(const a of puzzleApproaches){
    // Arrow in the actual approach position, pointing toward the lower
    // rotor blades, rather than a fictitious pressure plate.
    m.tri(point(a.x,a.z-.34,.11),point(a.x-.39,a.z+.27,.11),point(a.x,a.z+.10,.11),0xead6ac,0x9dbab0,0x648f8e);
    m.tri(point(a.x,a.z-.34,.11),point(a.x,a.z+.10,.11),point(a.x+.39,a.z+.27,.11),0xead6ac,0x648f8e,0x9dbab0);
  }
  const p=puzzleReward;
  for(let i=0;i<48;i++){
    const a=i*TAU/48,b=(i+1)*TAU/48;
    m.quad(polar(p.x,p.z,a,1.03,.115),polar(p.x,p.z,b,1.03,.115),polar(p.x,p.z,b,1.21,.115),polar(p.x,p.z,a,1.21,.115),0xb9b89d,0xe5d3a9);
    if(i%8<3)m.quad(polar(p.x,p.z,a,.79,.118),polar(p.x,p.z,b,.79,.118),polar(p.x,p.z,b,.91,.118),polar(p.x,p.z,a,.91,.118),0x709b97,0xb4ccb2);
  }
  for(let i=0;i<4;i++){
    const a=i*TAU/4;
    m.tri(point(p.x,p.z,.125),polar(p.x,p.z,a-.54,.23,.125),polar(p.x,p.z,a,.64,.125),0xe2d2ad,0xb6b8a0,0x93b8a9);
    m.tri(point(p.x,p.z,.125),polar(p.x,p.z,a,.64,.125),polar(p.x,p.z,a+.54,.23,.125),0x638d8d,0x97b5a7,0x638d8d);
  }
  return m;
}
// A timed wind course across the south meadow, with genuine rings
// drawn on the actual terrain. Start/finish have real, narrow poles
// outside the traversal radius. No extra physics or fake platforms.
export function trialCourseFlags(){
  const m=new Mesh();
  for(const [i,[x,z,r]] of trialPosts.entries()){
    const y=height(x,z),wood=0xb58d59,shade=0x775c49,light=0xe3c68c;
    m.tube([x,y-.16,z],[x,y+.22,z],r,r,0x899e94,10,0x607a79);
    m.tube([x,y+.18,z],[x,y+2.10,z],r*.50,.044,wood,8,shade);
    m.tube([x,y+2.07,z],[x,y+2.22,z],.085,.024,light,8,shade);
    // Distinct start cyan and finish amber pennants. Their lower edge is
    // above the actual standing figure and the solid pole.
    const p=(u:number,v:number):Point=>[x+u*.88,y+2.06-.18*u-v*(.36-.16*u),z+.095*Math.sin(u*Math.PI)+.055*u];
    for(let k=0;k<8;k++){
      const a=k/8,b=(k+1)/8,c=i===0?(k%3===0?0xd4eecb:0x5da8a0):(k%3===0?0xf9e3ae:0xc9a164);
      m.quad(p(a,0),p(b,0),p(b,1),p(a,1),c,i===0?0x9ed7c6:0xf5df9f);
    }
  }
  return m;
}

export function trialCourseFloor(){
  const m=new Mesh(), gates=[traversalTrial,...trialCheckpoints];
  const point=(x:number,z:number,dy=.078):Point=>[x,height(x,z)+dy,z];
  const at=(p:{x:number;z:number;r:number},a:number,r:number,dy=.082)=>point(p.x+Math.cos(a)*p.r*r,p.z+Math.sin(a)*p.r*r,dy);
  for(const [i,p] of gates.entries()){
    const first=i===0,last=i===gates.length-1, col=first?0x589993:last?0xc2a066:0x8ca9a0;
    for(let k=0;k<48;k++){
      const a=k*TAU/48,b=(k+1)*TAU/48;
      m.quad(at(p,a,.83),at(p,b,.83),at(p,b,1),at(p,a,1),col,0xe3d1a5);
      if(k%8<3)m.quad(at(p,a,.70,.095),at(p,b,.70,.095),at(p,b,.77,.095),at(p,a,.77,.095),first?0xa9d2bc:last?0xf0d6a0:0xc3cbb2);
    }
    const next=gates[Math.min(i+1,gates.length-1)],prev=gates[Math.max(0,i-1)],dx=last?p.x-prev.x:next.x-p.x,dz=last?p.z-prev.z:next.z-p.z,angle=Math.atan2(dz,dx);
    // Flat arrow marks the next direction. At finish it marks the actual
    // direction of arrival rather than sending the player onward.
    const arrow=(u:number,v:number):Point=>point(p.x+Math.cos(angle)*u-Math.sin(angle)*v,p.z+Math.sin(angle)*u+Math.cos(angle)*v,.105);
    m.tri(arrow(.58,0),arrow(-.30,-.37),arrow(-.05,0),0xeeddb1,0xc0cbb0,col);
    m.tri(arrow(.58,0),arrow(-.05,0),arrow(-.30,.37),0xeeddb1,col,0xc0cbb0);
    // Ordered little carved bars: count increases from first checkpoint.
    if(!first&&!last)for(let k=0;k<i;k++){
      const u=-.66,v=(k-(i-1)/2)*.15;
      m.quad(arrow(u-.045,v-.04),arrow(u+.045,v-.04),arrow(u+.045,v+.04),arrow(u-.045,v+.04),col,0xdeddb9);
    }
  }
  // Sparse paired waystones between rings, not a misleading permanent
  // finish animation. All stones hug the actual ground.
  for(let i=1;i<gates.length;i++){
    const a=gates[i-1],b=gates[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len;
    for(let k=1;k<Math.floor(len/1.5);k++){
      const t=k*1.5/len;
      if(t<.28||t>.76)continue;
      for(const s of [-1,1]){
        const x=a.x+dx*t+nx*.65*s,z=a.z+dz*t+nz*.65*s;
        m.quad(point(x-.13,z-.13),point(x+.13,z-.13),point(x+.13,z+.13),point(x-.13,z+.13),0xd9c8a4,0xe6d7b6);
      }
    }
  }
  return m;
}

// Renderer may upload one world-space active outline per checkpoint.
// index -1 selects start, 0..3 select ordered checkpoint/finish; the
// static course is complete even without an animated outline.
export function trialRingMesh(index:number){
  const m=new Mesh(),p=index===-1?traversalTrial:trialCheckpoints[index];
  if(!p)return m;
  const at=(a:number,r:number):Point=>{
    const x=p.x+Math.cos(a)*p.r*r,z=p.z+Math.sin(a)*p.r*r;
    return [x,height(x,z)+.145,z];
  };
  for(let i=0;i<64;i++){
    const a=i*TAU/64,b=(i+1)*TAU/64;
    m.quad(at(a,.925),at(b,.925),at(b,1.025),at(a,1.025),0x6cc9bc,0xffe6ae);
  }
  return m;
}

// Two simple wind observation posts. Taller forked poles and distinctive
// cloth shapes differentiate them from the low timed-course flags.
// Pole bodies are real collision, but their interaction centers stay open.
export function observationPennants(){
  const m=new Mesh(),wood=0xb18a58,dark=0x765c49,gold=0xd7b67a;
  for(const [i,[x,z,r]] of observationPoleObstacles.entries()){
    const y=height(x,z),teal=i===0?0x5ca8a1:0xc78692,ivory=i===0?0xcde6cb:0xf9dfab;
    m.tube([x,y-.16,z],[x,y+.19,z],r,r,0x899f93,10,0x627b75);
    m.tube([x,y+.16,z],[x,y+2.68,z],r*.58,.052,wood,8,dark);
    for(const h of [.46,1.42,2.50]){
      m.tube([x,y+h,z],[x,y+h+.09,z],r*.61,r*.59,gold,8,dark);
    }
    m.tube([x,y+2.65,z],[x,y+2.82,z],.086,.026,gold,8,dark);
    // A crossbar supports a long split-tail pennant. Entire voluminous
    // cloth is well above the actor and does not imply another ledge.
    m.tube([x-.20,y+2.49,z],[x+.30,y+2.49,z],.038,.036,wood,6,dark);
    const dir=i===0?1:-1;
    const at=(u:number,v:number):Point=>[
      x+dir*u*(i===0?1.23:1.10),y+2.47-.14*u-v*(.48-.24*u),
      z+.14*Math.sin(u*Math.PI)+.06*u
    ];
    for(let k=0;k<12;k++){
      const a=k/12,b=(k+1)/12;
      if(k<9){
        // Handmade alternating fabric panels, restrained but legible.
        m.vertex(at(a,0),teal,.02*a);m.vertex(at(b,0),teal,.055*b);m.vertex(at(b,.5),ivory,.06*b);
        m.vertex(at(b,.5),ivory,.06*b);m.vertex(at(a,.5),ivory,.05*a);m.vertex(at(a,0),teal,.02*a);
        m.vertex(at(a,.5),ivory,.05*a);m.vertex(at(b,.5),ivory,.06*b);m.vertex(at(b,1),teal,.06*b);
        m.vertex(at(b,1),teal,.06*b);m.vertex(at(a,1),teal,.04*a);m.vertex(at(a,.5),ivory,.05*a);
      }else{
        const notch=(u:number,v:number)=>at(u,v*(1-.38*(u-.75)/.25));
        m.tri(notch(a,0),notch(b,0),notch(a,.45),teal,ivory,teal,.085);
        m.tri(at(a,.56),at(b,1),at(a,1),ivory,teal,teal,.085);
      }
    }
    // Small hanging ribbon on the opposite side to read wind direction.
    m.tri([x,y+2.37,z-.02],[x-dir*.39,y+2.20,z+.055],[x,y+2.05,z-.02],ivory,teal,ivory,.06);
  }
  return m;
}

export function observationMarkers(){
  const m=new Mesh();
  const point=(x:number,z:number,dy=.078):Point=>[x,height(x,z)+dy,z];
  const polar=(p:{x:number;z:number},a:number,r:number,dy=.085)=>point(p.x+Math.cos(a)*r,p.z+Math.sin(a)*r,dy);
  for(const [i,p] of observationPosts.entries()){
    const c=i===0?0x629b95:0xb1848d;
    // Inlay fits the actual observation radius: open grass center, not
    // a pressure plate. Paired dots identify first and second stop.
    for(let k=0;k<40;k++){
      const a=k*TAU/40,b=(k+1)*TAU/40;
      m.quad(polar(p,a,p.r*.67),polar(p,b,p.r*.67),polar(p,b,p.r*.75),polar(p,a,p.r*.75),c,0xe2d6ad);
      if(k%8<3)m.quad(polar(p,a,p.r*.53,.095),polar(p,b,p.r*.53,.095),polar(p,b,p.r*.60,.095),polar(p,a,p.r*.60,.095),0xc0c7ae,0xe7dcb6);
    }
    for(let k=0;k<=i;k++){
      const x=p.x+(k-i*.5)*.24,z=p.z+.16;
      for(let j=0;j<12;j++){
        const a=j*TAU/12,b=(j+1)*TAU/12;
        m.tri(point(x,z,.103),point(x+.071*Math.cos(a),z+.071*Math.sin(a),.103),point(x+.071*Math.cos(b),z+.071*Math.sin(b),.103),c,0xe7d7ad,c);
      }
    }
    // A small north-facing directional motif points to the pennant at
    // its actual pole, without implying a quest trigger elsewhere.
    m.tri(point(p.x,p.z-.46,.103),point(p.x-.26,p.z-.03,.103),point(p.x,p.z-.16,.103),0xe7d7ad,c,0xc3caaf);
    m.tri(point(p.x,p.z-.46,.103),point(p.x,p.z-.16,.103),point(p.x+.26,p.z-.03,.103),0xe7d7ad,0xc3caaf,c);
  }
  return m;
}
function observationTrailWeight(x:number,z:number){
  if(x < -27||x > -4.8||z < 27||z > 35)return 0;
  let d=99,ring=0;
  for(const p of observationPosts)ring=Math.max(ring,clamp((p.r*.86-Math.hypot(x-p.x,z-p.z))*2.2));
  for(const trail of [observationTrail,observationReturnTrail])for(let i=1;i<trail.length;i++){
    const [a,b]=trail[i-1],[X,Z]=trail[i],dx=X-a,dz=Z-b,t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
    d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));
  }
  return Math.max(.60*ring,clamp((.59-d)*2.1)*.43);
}

function trialTrailWeight(x:number,z:number){
  if(x<.5||x>26||z<24||z>34)return 0;
  const gates=[traversalTrial,...trialCheckpoints];
  let d=99,ring=0;
  for(const p of gates)ring=Math.max(ring,clamp((p.r+.08-Math.hypot(x-p.x,z-p.z))*2.2));
  for(let i=1;i<gates.length;i++){
    const a=gates[i-1],b=gates[i],dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz));
    d=Math.min(d,Math.hypot(x-a.x-t*dx,z-a.z-t*dz));
  }
  return Math.max(.74*ring,clamp((.59-d)*2.1)*.52);
}

function puzzleTrailWeight(x:number,z:number){
  const c=windPuzzle, d=Math.hypot((x-c.x)*.91,z-c.z);
  const approach=Math.hypot(x-c.x,z-clamp(z,-1.3,1.6));
  return Math.max(clamp((c.r-d)*2)*.80,clamp((.88-approach)*2.1)*.70);
}

function coastRavineTrailWeight(x:number,z:number){
  if(x < -44 || x > -32 || z < 12.7 || z > 15.9)return 0;
  let d=99;
  for(let i=1;i<coastRavineTrail.length;i++){
    const [a,b]=coastRavineTrail[i-1],[X,Z]=coastRavineTrail[i],dx=X-a,dz=Z-b;
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
    d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));
  }
  return clamp((.66-d)*2.1)*.64;
}
function coastRavineRockWeight(x:number,z:number){
  const lift=coastRavineLift(x,z);
  if(lift<=0)return 0;
  const dx=(height(x+.25,z)-height(x-.25,z))/.5,dz=(height(x,z+.25)-height(x,z-.25))/.5;
  const slope=Math.hypot(dx,dz);
  // Sedimentary color follows actual altitude, not stripes aligned to
  // screen coordinates. Stronger exposed rock on steep inner slopes.
  return clamp((slope-.47)*1.12)*(.53+.37*Math.sin(height(x,z)*3.2+x*.17)**2)
    *(1-coastRavineTrailWeight(x,z));
}
// A single weathered sandstone formation family for the west coast:
// uneven tilted beds, narrow erosion shelves and a partially mossy
// cap. The fixed angular/ring budgets match the old circular stacks.
export function coastalStrata(m:Mesh,p:{x:number;z:number;r:number;h:number},phase:number,tall:boolean){
  const n=tall?11:8,base=cascadeGround(p.x,p.z);
  const profile=tall?[[-.25,.95],[.10,.96],[.32,.71],[.47,.90],[.76,.63],[.98,.43]]:[[-.25,.96],[.13,.97],[.35,.67],[.64,.86],[.96,.48]];
  const leanX=.075*Math.cos(phase)*p.r,leanZ=.075*Math.sin(phase)*p.r;
  let previous:Point[]=[],previousShade:number[]=[];
  for(const [j,[level,rad]] of profile.entries()){
    const row:Point[]=[],colors:number[]=[];
    for(let k=0;k<=n;k++){
      const a=(k%n)*TAU/n+phase;
      // Small coarse fractures across the same tilted strata; the
      // protected collider envelope remains larger than the rock.
      const contour=.83+.090*Math.cos(a*3+phase)+.065*Math.sin(a*5-phase);
      const R=p.r*rad*contour,L=Math.max(level,0);
      const X=p.x+Math.cos(a)*R+leanX*L,Z=p.z+Math.sin(a)*R+leanZ*L;
      const floor=cascadeGround(X,Z);
      const tilt=(.038*Math.sin(a-phase*.8)+.018*Math.cos(a*2+phase))*p.h;
      const Y=j===0?floor-.18:Math.max(base+level*p.h+tilt*rad,floor+.025);
      row.push([X,Y,Z]);
      // Cool porous face, pale fractured edge and a darker horizontal
      // pocket beneath each lifted ledge, all baked on the same vertices.
      const illumination=clamp(.57-.31*Math.cos(a)+.21*Math.sin(a)+.065*Math.cos(a*3+phase));
      const rock=mix(0x5c7285,0xcbbb9f,illumination);
      const fracture=.44+.28*Math.sin(a*2+phase);
      let color=j===2?mix(rock,0x496678,.83+.10*fracture):j===3?mix(rock,0xe4caa2,.71+.14*fracture):rock;
      if(j===profile.length-1)color=mix(color,mix(0x658d75,0xaab78f,illumination),.78+.17*Math.sin(a+phase)**2);
      colors.push(color);
      if(j&&k){
        m.tri(previous[k-1],previous[k],row[k],previousShade[k-1],previousShade[k],colors[k]);
        m.tri(row[k],row[k-1],previous[k-1],colors[k],colors[k-1],previousShade[k-1]);
      }
    }
    previous=row;previousShade=colors;
  }
  const cap:Point=[p.x+leanX,base+p.h*1.04,p.z+leanZ];
  for(let k=1;k<=n;k++)m.tri(previous[k-1],previous[k],cap,previousShade[k-1],previousShade[k],0xa9b48b);
}
export function coastWindowMesh(){
  const m=new Mesh();
  // Paired eroded rock needles at the overlook, inside the original
  // collision circles. The pebbles and surrounding flora are untouched.
  for(const [index,p] of coastWindowStones.entries())coastalStrata(m,p,1.1+index*2.7,true);
  const c=coastWindow;
  // Shell-colored pebbles and a few small coastal blooms lie flush along
  // the seaward opening, not a blocking or collectible fake objective.
  for(let i=0;i<12;i++){
    const a=i*TAU/12,r=.76+.12*Math.sin(i*2.1),x=c.x+Math.cos(a)*r,z=c.z+Math.sin(a)*r,y=height(x,z);
    m.ball(x,y-.025,z,.085+.025*Math.sin(i),.046,.078,0xe3d7b6,0xa9a489,6,3);
  }
  for(const [x,z] of [[-42.1,13.2],[-42.3,15.2],[-39.6,13.4]]){
    const y=height(x,z);
    for(let j=0;j<5;j++){
      const a=j*TAU/5,dx=.18*Math.cos(a),dz=.18*Math.sin(a),h=.14+.075*Math.sin(j*2.7);
      m.tube([x+dx,y-.02,z+dz],[x+dx,y+h,z+dz],.014,.009,0x4c925d,5);
      m.ball(x+dx,y+h,z+dz,.073,.057,.073,j%2?0xd4e7cb:0xf2dda4,0xa3a8a2,7,4);
    }
  }
  return m;
}

// A narrow curving trail continues from the old observation area up
// the apron to the open lookout: earth, no fake raised stair geometry.
function coastTerraceTrailWeight(x:number,z:number){
  if(x < -39||x > -25.4||z < 23.8||z > 31.3)return 0;
  let d=99;
  for(let i=1;i<coastTerraceTrail.length;i++){
    const [a,b]=coastTerraceTrail[i-1],[X,Z]=coastTerraceTrail[i],dx=X-a,dz=Z-b;
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
    d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));
  }
  const end=coastTerraceLookout;
  const landing=clamp((1.45-Math.hypot(x-end.x,z-end.z))*1.16);
  return Math.max(.80*clamp((.88-d)*1.95),landing*.48);
}
function coastTerraceRockWeight(x:number,z:number){
  if(coastTerraceLift(x,z)<=0)return 0;
  const dx=(height(x+.28,z)-height(x-.28,z))/.56,dz=(height(x,z+.28)-height(x,z-.28))/.56;
  const slope=Math.hypot(dx,dz),seaward=clamp((coastTerrace.x+.60-x)*.67);
  // Warm sandstone on the seaward shoulder, gentle grass on the path;
  // the exposed seams follow actual relief rather than a flat stripe.
  return clamp((slope-.42)*1.12)*seaward*(1-coastTerraceTrailWeight(x,z));
}
export function coastTerraceScenery(){
  const m=new Mesh();
  for(const [i,p] of coastTerraceOutcrops.entries())coastalStrata(m,p,1.8+i*2.7,false);
  // Tight coastal scrub and warm flowers cradle the stone, not new full
  // trees. Small triangle flowers keep the mobile draw budget tiny.
  const scrub=[[-38.8,22.15],[-39.5,25.7],[-37.7,28.9],[-34.4,24.5],[-33.8,28.0]];
  for(const [i,[x,z]] of scrub.entries()){
    const y=height(x,z);
    for(let j=0;j<3;j++){
      const a=j*TAU/3+i*.8,X=x+Math.cos(a)*.23,Z=z+Math.sin(a)*.20;
      m.ball(X,y+.14,Z,.31+.045*j,.23+.035*j,.29,0x79ae70,0x457a68,6,3,true);
    }
    for(let j=0;j<6;j++){
      const a=j*TAU/6+i*.5,X=x+.36*Math.cos(a),Z=z+.36*Math.sin(a),Y=height(X,Z),h=.16+.045*Math.sin(j*3);
      m.tri([X-.015,Y,Z],[X+.018,Y,Z],[X+.04,Y+h,Z],0x52855a,0x62925c,0xa7cf73);
      const C:Point=[X+.04,Y+h,Z];
      for(let k=0;k<4;k++){
        const a=k*Math.PI/2,b=a+.75,s=.055;
        m.tri(C,[C[0]+s*Math.cos(a),C[1]+.027,C[2]+s*Math.sin(a)],[C[0]+s*Math.cos(b),C[1]+.018,C[2]+s*Math.sin(b)],0xf3cb78,0xffe6a3,i%2?0xf9bd93:0xfff0cc);
      }
    }
  }
  return m;
}

// A meandering branch of the old mill road ends on a real grassy
// coastal apron, framed by an ancient masonry arch without a trigger.
function northArchTrailWeight(x:number,z:number){
  if(x < -30.4||x > -17.5||z < -37.5||z > -16.3)return 0;
  let d=99;
  for(let i=1;i<northArchTrail.length;i++){
    const [a,b]=northArchTrail[i-1],[X,Z]=northArchTrail[i],dx=X-a,dz=Z-b;
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
    d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));
  }
  const end=northArchLookout,landing=clamp((1.22-Math.hypot(x-end.x,z-end.z))*1.18);
  return Math.max(.80*clamp((.88-d)*1.8),landing*.43);
}
export function northArchScenery(){
  const m=new Mesh(),c=northArch;
  const stone=0xc8baa1,shadow=0x8c928e,warm=0xe6d4ad,lichen=0x8aa28a,grout=0x9ca49a;
  // Each stone is formed from a bevelled prism, not an overlapping
  // second shell. Visible seams are narrow physical gaps in the courses.
  const block=(x:number,y:number,z:number,rx:number,ry:number,rz:number,col:number)=>{
    const at=(a:number,b:number,h:number):Point=>[x+a,y+h,z+b];
    const ring=(w:number,d:number,h:number)=>[at(-w*.82,-d,h),at(w*.82,-d,h),at(w,-d*.76,h),at(w,d*.76,h),at(w*.82,d,h),at(-w*.82,d,h),at(-w,d*.76,h),at(-w,-d*.76,h)];
    const rings=[ring(rx*.92,rz*.92,0),ring(rx,rz,.055),ring(rx,rz,ry-.055),ring(rx*.90,rz*.90,ry)];
    for(let j=1;j<rings.length;j++)for(let k=0;k<8;k++){
      const n=(k+1)%8,light=clamp(.65+.25*Math.sin(k*TAU/8+.8));
      const tint=mix(shadow,col,light);
      m.quad(rings[j-1][k],rings[j-1][n],rings[j][n],rings[j][k],tint,mix(tint,warm,.16));
    }
    const p:Point=[x,y+ry,z];
    for(let k=0;k<8;k++)m.tri(rings[3][k],rings[3][(k+1)%8],p,col,warm,col);
  };
  const spring=Math.max(...northArchPosts.map(([x,z])=>height(x,z)))+2.60;
  for(const [i,[x,z]] of northArchPosts.entries()){
    const y=height(x,z),h=spring-y;
    // Fully grounded plinth, five separated stone courses and chamfered
    // impost. All sides remain inside the matching physical cylinder.
    block(x,y-.22,z,.52,.45,.52,shadow);
    // Recessed mortar core closes the narrow joints without coplanar
    // contact with the outer course faces.
    block(x,y+.21,z,.36,h-.30,.37,grout);
    for(let j=0;j<5;j++){
      const lo=.24+(h-.48)*j/5,hi=.24+(h-.48)*(j+1)/5;
      const tint=mix(stone,warm,.12+.17*Math.sin(i*2.7+j*3));
      block(x+.024*Math.sin(j*2.2+i),y+lo+.018,z+.018*Math.sin(j*1.6),.48-.012*j,hi-lo-.032,.49-.013*j,tint);
    }
    block(x,spring-.215,z,.52,.20,.52,mix(stone,warm,.25));
  }
  // Individually bevelled arch voussoirs follow one continuous radius.
  // Leave their narrow mortar joints visible; maintain 3+ metre space
  // under the opening. The road runs along X through the arch plane.
  const inner=1.48,outer=2.53,n=11;
  // A continuous inset mortar bed under the discrete voussoirs prevents
  // sky showing through every seam. It stays behind each beveled face.
  const bed=(a:number,r:number,d:number):Point=>[c.x+d,spring+Math.sin(a)*r,c.z+Math.cos(a)*r];
  for(let i=0;i<n;i++){
    const a=i*Math.PI/n,b=(i+1)*Math.PI/n;
    for(const d of [-.40,.40])m.quad(bed(a,inner+.10,d),bed(b,inner+.10,d),bed(b,outer-.10,d),bed(a,outer-.10,d),grout,mix(grout,stone,.27));
    for(const r of [inner+.10,outer-.10])m.quad(bed(a,r,-.40),bed(b,r,-.40),bed(b,r,.40),bed(a,r,.40),grout);
  }
  for(let i=0;i<n;i++){
    const a=i*Math.PI/n+.006,b=(i+1)*Math.PI/n-.006;
    const P=(u:number,r:number,d:number):Point=>[c.x+d,spring+Math.sin(u)*r,c.z+Math.cos(u)*r];
    const face=(depth:number,r0:number,r1:number)=>[P(a,r0,depth),P(b,r0,depth),P(b,r1,depth),P(a,r1,depth)];
    const front=face(.58,inner+.045,outer-.055),back=face(-.58,inner+.045,outer-.055);
    const midFront=face(.48,inner,outer),midBack=face(-.48,inner,outer);
    const tint=i===5?warm:mix(stone,warm,.10+.15*Math.sin(i*2.4));
    m.quad(front[0],front[1],front[2],front[3],tint,warm);
    m.quad(back[3],back[2],back[1],back[0],mix(tint,shadow,.19),tint);
    for(let k=0;k<4;k++){
      const j=(k+1)%4;
      m.quad(front[k],front[j],midFront[j],midFront[k],mix(tint,shadow,.12),tint);
      m.quad(back[k],midBack[k],midBack[j],back[j],mix(tint,shadow,.24),tint);
      m.quad(midFront[k],midBack[k],midBack[j],midFront[j],mix(shadow,tint,.64),tint);
    }
  }
  // Broken wall remnants frame the doorway rather than forming another
  // solid fence. Their colliders match the real stone footprint.
  for(const [i,p] of northArchRemnants.entries()){
    const y=height(p.x,p.z),r=p.r*.66;
    block(p.x,y-.14,p.z,r,p.h+.14,r,mix(stone,shadow,.18+i*.06));
    if(i===1)block(p.x+.04,y+p.h,p.z-.04,r*.67,.23,r*.68,lichen);
  }
  // Moss flakes and small ivy leaves climb only the outer masonry.
  // Sparse flat foliage near the stone is cheap and keeps the silhouette
  // legible. No translucent layer or extra GPU pass.
  for(const side of [-1,1]){
    const z=c.z+side*2.05,y=height(c.x,z);
    for(let i=0;i<13;i++){
      const X=c.x+.51+.016*Math.sin(i*2.2),Y=y+.20+i*.17,Z=z+side*(.10+.22*Math.sin(i*.66));
      const a=.06+.025*Math.sin(i*2);
      m.tri([X,Y,Z],[X+.028,Y+.10,Z+a],[X+.023,Y+.02,Z+a*1.7],0x769c75,0xacc092,lichen);
      m.tri([X,Y,Z],[X+.022,Y+.04,Z-a*1.5],[X+.03,Y+.13,Z-a],lichen,0xaabf8d,0x7d9f76);
    }
  }
  for(const [i,[x,z]] of [[-21.4,-37.4],[-23.2,-31.4],[-24.1,-36.7],[-23.6,-32.1]].entries()){
    for(let j=0;j<3;j++){
      const a=j*TAU/3+i*.8,X=x+.21*Math.cos(a),Z=z+.20*Math.sin(a);
      m.ball(X,height(X,Z)+.12,Z,.31+.045*j,.20+.04*j,.29,0x83ba76,0x527f69,6,3,true);
    }
    for(let j=0;j<5;j++){
      const a=j*TAU/5,X=x+.35*Math.cos(a),Z=z+.35*Math.sin(a),Y=height(X,Z),h=.14+.04*Math.sin(j*4);
      m.tri([X-.015,Y,Z],[X+.015,Y,Z],[X+.03,Y+h,Z],0x52855a,0x62925c,0xa7cf73);
      m.tri([X-.035,Y+h,Z],[X+.065,Y+h+.045,Z+.038],[X+.075,Y+h,Z-.035],0xf4c885,0xffe6ba,0xf5c49e);
    }
  }
  return m;
}

// A recognizable, asymmetrical elder tree in a quiet forest pocket.
// This closed loop is ordinary terrain, not a platform or new mechanic.
// Natural striated rock on the southeast spur: gentle trail stays turf,
// steep exposed faces pick up broad warm sedimentary bands.
// A softly worn track through a geological aperture. No new terrain
// elevation, physics surface, or shader pass is needed.
function windstoneTrailWeight(x:number,z:number){
  if(x < -36.8||x > -26.6||z < 1.8||z > 6.2)return 0;
  let d=99;
  for(let i=1;i<windstoneTrail.length;i++){
    const [a,b]=windstoneTrail[i-1],[X,Z]=windstoneTrail[i],dx=X-a,dz=Z-b;
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
    d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));
  }
  return .72*clamp((1.02-d)*1.6);
}
export function windstonePassScenery(){
  const m=new Mesh(),c=windstonePass;
  const south=height(windstoneFeet[0][0],windstoneFeet[0][1]),north=height(windstoneFeet[1][0],windstoneFeet[1][1]);
  // One connected mesh along a bent arch: cross sections overlap no
  // extra faces. Asymmetric thickness, chipped faceted edges and
  // grass-capped stone read as a natural landform rather than masonry.
  const rings=[
    {z:-2.55,y:south-.47,x:0,w:.88,r:.97},
    {z:-2.55,y:south+.44,x:.04,w:.88,r:.94},
    {z:-2.49,y:south+1.53,x:.06,w:.71,r:.87},
    {z:-2.43,y:south+2.55,x:.10,w:.66,r:.76},
    {z:-2.06,y:south+3.45,x:.14,w:.78,r:.88},
    {z:-1.55,y:south+4.22,x:.25,w:.95,r:.93},
    {z:-.82,y:south+4.66,x:.29,w:.97,r:.86},
    {z:.13,y:(south+north)*.5+4.74,x:.22,w:1.04,r:.79},
    {z:1.04,y:north+4.53,x:.06,w:.91,r:.81},
    {z:1.87,y:north+3.92,x:-.06,w:.76,r:.86},
    {z:2.37,y:north+3.02,x:-.12,w:.68,r:.79},
    {z:2.55,y:north+1.80,x:-.05,w:.73,r:.83},
    {z:2.55,y:north+.48,x:0,w:.92,r:.95},
    {z:2.55,y:north-.48,x:0,w:.92,r:.98},
  ];
  const n=10;let prev:Point[]=[],last:number[]=[];
  for(let j=0;j<rings.length;j++){
    const p=rings[j],a=rings[Math.max(0,j-1)],b=rings[Math.min(rings.length-1,j+1)];
    const dz=b.z-a.z,dy=b.y-a.y,len=Math.hypot(dz,dy)||1;
    const row:Point[]=[],colors:number[]=[];
    for(let i=0;i<n;i++){
      const t=i*TAU/n,co=Math.cos(t),si=Math.sin(t);
      const wear=1+.09*Math.sin(i*2.7+j*.9)+.06*Math.cos(i*1.6-j*1.5);
      const q:Point=[c.x+p.x+co*p.w*wear,p.y-si*dz/len*p.r*wear,c.z+p.z+si*dy/len*p.r*wear];
      const sun=clamp(.53-.30*co-.31*si*dz/len+.11*Math.sin(j*1.4+i*.7));
      const seam=.5+.5*Math.sin(q[1]*6.25+q[0]*.9);
      const band=.50+.38*Math.sin(q[1]*3.8+q[2]*.64)+.12*Math.cos(j*2.7+i*.8);
      let tint=mix(0x506f79,0xd4b68b,clamp(.62*sun+.22*seam+.16*band));
      if(band<.32)tint=mix(tint,0x89999a,.25);
      const top=-si*dz/len;
      if(j>=4&&j<=9&&top>.18)tint=mix(tint,mix(0x4f8966,0xb5cd77,sun),clamp((top-.18)*1.95));
      const shoulder=j>=4&&j<=9?clamp((top+.18)*1.5)*(.35+.35*Math.sin(j*1.7+i*2.8)**2):0;
      if(shoulder>0)tint=mix(tint,0x6c9b73,shoulder);
      row.push(q);colors.push(tint);
    }
    if(j)for(let k=0;k<n;k++){
      const l=(k+1)%n;
      const grain=.50+.33*Math.sin(j*4.8+k*2.1)+.14*Math.sin(k*6.4+j);
      const facet=mix(0x6f858b,0xc2b098,clamp(grain));
      // Shared vertices retain their strata; a small planar tint exposes
      // angular erosion rather than smoothing all sections into cement.
      const tone=(v:number)=>mix(v,facet,.15+.17*grain);
      m.tri(prev[k],row[k],row[l],tone(last[k]),tone(colors[k]),tone(colors[l]));
      m.tri(prev[k],row[l],prev[l],tone(last[k]),tone(colors[l]),tone(last[l]));
    }
    prev=row;last=colors;
  }
  // The bottoms sit below grade, and the two feet use the exact solid
  // obstacle centers defined in island.ts. No invisible obstruction in
  // the middle of the opening.
  return m;
}
function dryCreekBareWeight(x:number,z:number){
  const creek=dryCreekProfile(x,z);
  return Math.max(clamp(creek.bed*2),clamp(creek.bank*.75));
}
export function dryCreekScenery(){
  const m=new Mesh();
  // Compact washed cobbles at the lower edges: harmless low pebble
  // shapes, not a second fake terrain surface. The four large rocks
  // use the actual collision footprints shared with the Game.
  for(const [i,p] of dryCreekRocks.entries()){
    const y=height(p.x,p.z);
    const tint=i%2?0xa9a999:0xb8aa91;
    m.ball(p.x,y+.12,p.z,p.r*.89,p.h*.71,p.r*.83,tint,0x617b83,7,5,true);
    const q:Point=[p.x-.13,y+p.h*.72,p.z+.05];
    m.tri([q[0]-.2,q[1]-.02,q[2]-.16],q,[q[0]+.16,q[1]-.055,q[2]+.16],0x819d73,0xa0ba79,0x688d70);
  }
  for(let i=0;i<27;i++){
    const x=25.9+i*.325,z=.18+.98*Math.sin((x-26.5)*.51)+.33*Math.sin((x-26.5)*1.13)+(i%2===0?1:-1)*(.46+.22*Math.sin(i*2.7));
    const creek=dryCreekProfile(x,z);
    if(creek.bed<.16)continue;
    const r=(i%3===0?.23:.12)+.13*Math.sin(i*5.2)**2,h=r*.40,y=height(x,z)+.035;
    const color=i%3===0?0xc8b185:i%3===1?0x939d97:0xd9cdb6;
    m.ball(x,y,z,r,h,r*.73,color,0x758588,5,3,true);
  }
  return m;
}
function saddleTrailWeight(x:number,z:number){
  if(x<-25.65||x>-11.9||z<-18.55||z>-3.7)return 0;
  let d=99;
  for(const trail of [saddleSouthRoad,saddleNorthRoad,saddleEastRoad])for(let i=1;i<trail.length;i++){
    const [a,b]=trail[i-1],[X,Z]=trail[i],dx=X-a,dz=Z-b;
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
    d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));
  }
  return .72*clamp((1.0-d)*1.6);
}
function saddleRockWeight(x:number,z:number){
  const lift=highlandSaddleLift(x,z);if(lift<.1)return 0;
  const dx=height(x+.35,z)-height(x-.35,z),dz=height(x,z+.35)-height(x,z-.35);
  const slope=Math.hypot(dx,dz)/.7;
  return clamp((slope-.47)/.48)*clamp(lift*.78)*(1-saddleTrailWeight(x,z)*.98);
}
export function saddleMeadowScenery(){
  const m=new Mesh();
  // Sparse oat-like tall grasses on the shoulders, never blocking
  // either real route. Small stalks and warm seed heads echo the open
  // painted hill reference; no additional surface, collider or shader.
  for(let i=0;i<24;i++){
    const x=-27.2+((i*37)%101)/101*8.9,z=-16.6+((i*67)%103)/103*7.9;
    if(highlandSaddleLift(x,z)<.68||saddleTrailWeight(x,z)>.16||saddleRockWeight(x,z)>.4)continue;
    for(let j=0;j<4;j++){
      const a=i*1.6+j*TAU/4,X=x+Math.sin(a)*.16,Z=z+Math.cos(a)*.14,Y=height(X,Z);
      const h=.29+.13*Math.sin(i+j*3)**2,dx=Math.sin(a)*.10,dz=Math.cos(a)*.10;
      const tip:Point=[X+dx,Y+h,Z+dz];
      m.tri([X-.015,Y,Z],[X+.018,Y,Z],tip,0x597c47,0x6f9752,0xd1bb72,.08);
      m.tri([tip[0]-.046,tip[1]-.02,tip[2]],tip,[tip[0]+.019,tip[1]+.105,tip[2]+.025],0xbf9a56,0xe8c878,0xead8a0,.08);
    }
  }
  return m;
}
function sandstoneSpurTrailWeight(x:number,z:number){
  if(x<24.4||x>30.4||z<30.7||z>35.4)return 0;
  let d=99;
  for(let i=1;i<sandstoneSpurTrail.length;i++){
    const [a,b]=sandstoneSpurTrail[i-1],[X,Z]=sandstoneSpurTrail[i],dx=X-a,dz=Z-b,t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
    d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));
  }
  return Math.max(clamp((.63-d)*1.8)*.40,clamp((.83-Math.hypot(x-sandstoneSpurSummit.x,z-sandstoneSpurSummit.z))*1.65)*.20);
}
function sandstoneSpurRock(x:number,z:number){
  const lift=sandstoneSpurLift(x,z);if(lift<.08)return 0;
  const dx=(height(x+.28,z)-height(x-.28,z))/.56,dz=(height(x,z+.28)-height(x,z-.28))/.56;
  const steepness=clamp((Math.hypot(dx,dz)-.37)*1.48);
  return Math.max(steepness*.98,clamp(lift*.25)*.18)*(1-sandstoneSpurTrailWeight(x,z)*.5);
}
function elderGroveTrailWeight(x:number,z:number){
  if(x<-15.2||x>-6||z<-30.4||z>-21)return 0;
  let d=99;
  for(let i=1;i<elderGroveTrail.length;i++){
    const [a,b]=elderGroveTrail[i-1],[X,Z]=elderGroveTrail[i],dx=X-a,dz=Z-b,t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
    d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));
  }
  return clamp((.69-d)*1.8)*.46;
}
function elderGroveShade(x:number,z:number){
  if(x<-16.4||x>-6||z<-30.5||z>-21)return 0;
  const d=Math.hypot((x-elderGrove.x-.65)/3.2,(z-elderGrove.z+.42)/2.5);
  return clamp(1-d)*(.63+.27*Math.sin(x*3.1+z*2.7));
}
function elderGroveParts(){
  const m=new Mesh(),crown=new Mesh(),{x,z}=elderGrove,y=height(x,z),bark=0x8f6950,shadow=0x604e46;
  const P=(a:number,b:number,c:number):Point=>[x+a,y+b,z+c];
  // Roots stay within the physical trunk base; two leaning stems
  // open into separate old branches and softly layered foliage.
  for(let i=0;i<6;i++){
    const a=TAU*i/6,dx=Math.cos(a),dz=Math.sin(a),X=x+dx*.92,Z=z+dz*.92;
    m.tube(P(dx*.26,.70,dz*.26),[X,height(X,Z)-.10,Z],.29,.10,bark,7,shadow);
  }
  m.tube(P(0,-.35,0),P(-.13,1.56,.04),.83,.55,bark,10,shadow);
  m.tube(P(-.13,1.45,.04),P(-.90,3.98,.12),.51,.19,0xa37c58,9,shadow);
  m.tube(P(.20,1.42,-.07),P(.76,3.26,-.37),.42,.19,0x956d4e,9,shadow);
  m.tube(P(-.77,3.18,.12),P(-1.95,4.02,.52),.26,.08,bark,7,shadow);
  m.tube(P(-.87,3.50,.10),P(-.24,4.71,.78),.22,.07,bark,7,shadow);
  m.tube(P(.64,2.88,-.28),P(1.72,3.88,-.76),.22,.07,bark,7,shadow);
  const canopy=[[-1.53,4.25,.36,1.48],[-.6,4.72,.7,1.60],[.2,4.35,-.65,1.32],[1.42,3.91,-.6,1.20],[.77,4.53,.1,1.12],[-.85,4.3,-.88,1.15],[-1.87,3.94,.97,.77]];
  for(const [i,[a,b,c,r]] of canopy.entries())crown.ball(x+a,y+b,z+c,r,r*.75,r*.90,i%3===0?0x86b86a:0x9cc769,0x346d5b,8,4,true);
  const parts=[{x,z,y,s:1.04,crownY:y+4.32,trunk:m,crown}];
  // Two smaller seedlings have visibly separate crowns; no costly
  // foliage pass or random-stream changes elsewhere in the island.
  for(const [i,p] of elderSaplings.entries()){
    const Y=height(p.x,p.z),s=i===0?.85:.70,trunk=new Mesh(),canopy=new Mesh();
    trunk.tube([p.x,Y-.15,p.z],[p.x+.12,Y+2.25*s,p.z],p.r,.07,bark,7,shadow);
    for(let j=0;j<4;j++){
      const a=j*2.399,X=p.x+Math.cos(a)*.56*s,Z=p.z+Math.sin(a)*.56*s;
      canopy.ball(X,Y+(2.30+.24*Math.sin(j))*s,Z,1.0*s,.78*s,.95*s,j%2?0x99c762:0x70aa62,0x397b62,7,4,true);
    }
    parts.push({x:p.x,z:p.z,y:Y,s:s*.55,crownY:Y+2.3*s,trunk,crown:canopy});
  }
  const ferns=new Mesh();
  // Low ferns gather only around the base, leaving the loop empty.
  for(const [i,[a,c]] of [[-1.05,-.8],[.8,1.0],[.5,-1.05],[-.2,1.1],[-2.65,-1.1],[2.65,-.8]].entries()){
    const X=x+a,Z=z+c,Y=height(X,Z);
    for(let j=0;j<6;j++){
      const t=j*TAU/6+i*.7,dx=Math.cos(t),dz=Math.sin(t),s=.34+.075*(j%3);
      ferns.tri([X,Y+.04,Z],[X+dx*s*.55-dz*.08,Y+s*.9,Z+dz*s*.55+dx*.08],[X+dx*s,Y+s*.52,Z+dz*s],0x508866,0x90ba67,0x629e6a);
    }
  }
  return {parts,ferns};
}
// Independent woodland layer, not a reskin of the old trees. Broad
// crowns overlap at uneven heights and narrower shafts leave a readable
// route below. Every rooted trunk joins the original fade/cull system.
function forestTrailWeight(x:number,z:number){
  if(x<-15.0||x>-9.4||z<-33.6||z>-27.2)return 0;
  let d=99;
  for(let i=1;i<forestTrail.length;i++){
    const [a,b]=forestTrail[i-1],[X,Z]=forestTrail[i],dx=X-a,dz=Z-b;
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
    d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));
  }
  return .68*clamp((.88-d)*1.5);
}
// No artificial raised floor: the old compass mosaic follows the same
// terrain triangles as the character's feet. Open interstices show
// weathered grass instead of a pristine glowing quest marker.
function seaRoseWeight(x:number,z:number){
  if(x<-26.05||x>-21.55||z<29.15||z>37.4)return 0;
  let d=99;
  for(let i=1;i<seaRoseApproach.length;i++){
    const [a,b]=seaRoseApproach[i-1],[X,Z]=seaRoseApproach[i],dx=X-a,dz=Z-b;
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
    d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));
  }
  const apron=clamp((1.88-Math.hypot(x-seaRose.x,z-seaRose.z))*1.65);
  return Math.max(.60*apron,.53*clamp((.88-d)*1.5)*clamp((z-29.15)*1.4));
}
export function seaRoseScenery(){
  const m=new Mesh(),c=seaRose;
  const P=(a:number,r:number,offset=.036):Point=>{
    const x=c.x+Math.cos(a)*r,z=c.z+Math.sin(a)*r;
    return [x,cascadeGround(x,z)+offset,z];
  };
  // Short, independently colored rings with imperfect joints and
  // a muted turquoise compass in the centre. Narrow subdivisions
  // avoid a floating planar plate on the natural sloping shoulder.
  for(let i=0;i<36;i++){
    const a=TAU*(i+.035)/36,b=TAU*(i+.965)/36;
    const r=1.38+.03*Math.sin(i*2.7),v=.10+.018*Math.sin(i*4.1);
    const color=mix(0xb4b39b,0xdfc79e,.48+.41*Math.sin(i*1.76));
    if(i===17||i===28||i===29)continue;
    m.quad(P(a,r-v),P(b,r-v),P(b,r+v),P(a,r+v),color,mix(color,0x829e89,.32));
    if(i%3!==1)m.quad(P(a,.83),P(b,.83),P(b,.915),P(a,.915),0x6a9c92,0xa0c0ac);
  }
  for(let i=0;i<8;i++){
    const a=i*TAU/8,wide=i%2===0?.24:.17,r=i%2===0?1.12:.67;
    const pale=i%2===0?0xcbb989:0xa9b394,teal=i%2===0?0x659c9a:0x8db1ab;
    const C=P(a,0,.048),L=P(a-wide,.43,.048),M=P(a,.48,.048),R=P(a+wide,.43,.048),T=P(a,r,.048);
    m.tri(C,L,M,pale,pale,pale);m.tri(C,M,R,teal,teal,teal);
    m.tri(L,T,M,pale,mix(pale,0xe4d1aa,.5),pale);m.tri(M,T,R,teal,0xa6c8b3,teal);
  }
  for(let i=0;i<12;i++){
    const a=i*TAU/12,b=a+TAU/12;
    m.tri(P(a,0,.069),P(a,.16,.069),P(b,.16,.069),0xd9c38b,0xa4b89d,0xc0ad7a);
  }
  // Three authored, solid sandstone markers (not invisible walls).
  // Local slope affects their buried bases, chipped ring profile and
  // mossy ledges are true 3D surfaces, not vertical cards.
  for(const [i,p] of seaRoseStones.entries()){
    const y=cascadeGround(p.x,p.z),phase=i*.83+1.4,n=7;
    const levels=[[-.10,.98],[.18,.98],[.46,.86],[.50,.91],[.91,.73],[1,.58]];
    let last:Point[]=[];
    for(const [j,[h,r]] of levels.entries()){
      const row=Array.from({length:n+1},(_,k)=>{
        const a=k*TAU/n+phase,R=p.r*r*(.91+.065*Math.sin(a*3+phase)),x=p.x+Math.cos(a)*R,z=p.z+Math.sin(a)*R;
        const Y=j===0?cascadeGround(x,z)-.06:y+p.h*h+.045*Math.sin(a*3+phase)*h;
        return [x,Y,z] as Point;
      });
      if(j)for(let k=1;k<=n;k++){
        const a=k*TAU/n+phase,lit=clamp(.53-.32*Math.cos(a)+.21*Math.sin(a));
        const col=j===3?mix(0x79968b,0xbfbda0,lit):mix(0x8e9b91,0xd4c19b,lit);
        m.quad(last[k-1],last[k],row[k],row[k-1],mix(col,0x6d827d,.28),col);
      }
      last=row;
    }
    const top:Point=[p.x,y+p.h*1.02,p.z];
    for(let k=1;k<=n;k++)m.tri(last[k-1],last[k],top,0x8ea88a,0xc4c39f,0xd3c79f);
  }
  return m;
}
function forestLinkTrailWeight(x:number,z:number){
  if(x<-20.05||x>-12.3||z<-32.05||z>-26.25)return 0;
  let d=99;
  for(const trail of [forestLinkNorth,forestLinkSouth])for(let i=1;i<trail.length;i++){
    const [a,b]=trail[i-1],[X,Z]=trail[i],dx=X-a,dz=Z-b;
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
    d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));
  }
  return .72*clamp((.88-d)*1.5);
}
// Low, irregular slate plates sit at the soft edges and bends, like
// old exposed bedrock, not pristine uniform artificial paving. The
// stone surface matches the actual terrain grid to avoid floating.
export function forestLinkScenery(){
  const m=new Mesh();
  for(const [side,trail] of [forestLinkNorth,forestLinkSouth].entries())for(let i=1;i<trail.length;i++){
    const [x0,z0]=trail[i-1],[x1,z1]=trail[i],dx=x1-x0,dz=z1-z0,L=Math.hypot(dx,dz);
    for(let k=0;k<2;k++){
      const n=i*2+k+side*17,t=.25+.49*k+.07*Math.sin(n*2.7),d=(.28+.18*Math.sin(n*1.77)**2)*(n%3===0?-1:1);
      const x=x0+dx*t-dz*d/L,z=z0+dz*t+dx*d/L;
      if(obstacles.some(([a,b,r])=>Math.hypot(x-a,z-b)<r+.35))continue;
      const rot=Math.atan2(dz,dx)+.42*Math.sin(n*2.31),rx=.25+.14*Math.sin(n*.9)**2,rz=.16+.09*Math.sin(n*1.4)**2,h=.055+.035*Math.sin(n*1.8)**2;
      const center:Point=[x,cascadeGround(x,z)+h,z];
      const top:Point[]=[],bottom:Point[]=[],cols:number[]=[];
      for(let j=0;j<7;j++){
        const a=j*TAU/7,ir=.80+.20*Math.sin(a*3+n)**2,u=Math.cos(a)*rx*ir,v=Math.sin(a)*rz*ir;
        const X=x+Math.cos(rot)*u-Math.sin(rot)*v,Z=z+Math.sin(rot)*u+Math.cos(rot)*v,base=cascadeGround(X,Z);
        top.push([X,base+h*.54,Z]);bottom.push([X,base-.035,Z]);
        const shade=clamp(.45+.28*Math.sin(a+n)+.17*Math.cos(a*2-n));
        cols.push(mix(mix(0x77938a,0xc0b599,shade),0x6e9766,.18+.29*Math.sin(a*1.7+n)**2));
      }
      for(let j=0;j<7;j++){
        const next=(j+1)%7;
        m.tri(center,top[j],top[next],mix(0x93aa8c,0xc2bba2,.42),cols[j],cols[next]);
        m.tri(top[j],bottom[j],bottom[next],cols[j],0x627760,0x697b67);
        m.tri(bottom[next],top[next],top[j],0x697b67,cols[next],cols[j]);
      }
    }
  }
  return m;
}
function forestShade(x:number,z:number){
  if(x<-21||x>-2.25||z<-38.2||z>-18)return 0;
  let weight=0;
  for(const p of forestTrees){
    const dx=(x-p.x-.78*p.s)/(3.38*p.s),dz=(z-p.z+.30*p.s)/(3.08*p.s);
    const d=dx*dx+dz*dz;
    // Overlapping canopy shadows create continuous, cool woodland
    // pockets; gaps remain sunlit instead of uniformly tinting the floor.
    const shade=clamp(1.20-d);
    weight=1-(1-weight)*(1-shade);
  }
  const edge=clamp((x+21)*.72)*clamp((-2.25-x)*.72)*clamp((z+38.2)*.72)*clamp((-18-z)*.72);
  const broken=.78+.15*Math.sin(x*1.72+z*1.15)*Math.cos(z*1.92-x*.65);
  return weight*broken*edge;
}
// The woodland's moist moss and fallen leaves gather into irregular
// sheltered hollows. This shared broad field is baked at construction
// into the terrain palette and the existing understory triangles, never
// evaluated per rendered frame. It disappears across the forest edge.
export function forestLeafBed(x:number,z:number,shade=forestShade(x,z)){
  if(shade<=0)return 0;
  const drift=.5+.5*Math.sin(x*.71+z*.44+.66*Math.cos(z*.67));
  const hollow=.5+.5*Math.cos(z*.93-x*.38+.45*Math.sin(x*.73));
  const patch=clamp((drift*.64+hollow*.36-.20)/.65);
  return clamp((shade-.18)/.63)*(.20+.80*patch);
}
// Understory silhouettes use a miniature connected rachis and offset
// leaflets rather than two disconnected triangular cards. Root them on
// the rendered terrain triangles, including a steep forest bank.
export function woodlandPlant(m:Mesh,x:number,z:number,s:number,phase:number,fern:boolean){
  const base=cascadeGround(x,z),root:Point=[x,base-.024,z];
  const stem=0x5d8050,shade=0x396b50,light=0x88af69;
  const count=fern?4:5;
  for(let k=0;k<count;k++){
    const a=phase+k*TAU/count+.16*Math.sin(phase+k*1.9),dx=Math.cos(a),dz=Math.sin(a);
    const l=(fern?.62+.13*Math.sin(k*2.7+phase):.46+.13*Math.sin(k*2.1+phase))*s;
    const h=(fern?.39+.10*Math.cos(k*2.1+phase):.27+.11*Math.cos(k*2.9+phase))*s;
    const P=(u:number,v=0,rise=0):Point=>{
      const X=x+dx*l*u-dz*v,Z=z+dz*l*u+dx*v;
      const arc=fern?Math.sin(u*Math.PI*.72):Math.sin(u*Math.PI*.79);
      return [X,Math.max(base+arc*h+rise,cascadeGround(X,Z)+.035),Z];
    };
    if(fern){
      // Two slender triangles join the root to the lower rachis, then
      // overlap the tapering leaf bases. Each leaflet has a swept tip;
      // the four fronds have unequal heights and lengths.
      const m0=P(.34),m1=P(.69),tip=P(1);
      m.tri(root,P(.21,-.022*s),m0,shade,stem,light);
      m.tri(m0,P(.51,.019*s),m1,stem,shade,light);
      for(let j=0;j<3;j++){
        const u=.27+j*.22,w=(.17-.038*j)*s;
        for(const sign of [-1,1]){
          const A=P(u-.12),B=P(u+.19),T=P(u+.13,sign*w,.018*s);
          const tone=sign<0?mix(shade,0x6a985e,.62+.08*j):mix(0x709b5d,light,.52+.10*j);
          m.tri(A,T,B,stem,tone,light);
        }
      }
      m.tri(m1,P(.79,-.055*s),tip,stem,light,0xa0bc74);
      m.tri(m1,tip,P(.79,.055*s),stem,0xa0bc74,shade);
    }else{
      // Larger folded ground leaves are a second species among the
      // ferns. The central spine stays raised above the two shoulders.
      const middle=P(.51,0,.048*s),left=P(.49,-.13*s,-.035*s),right=P(.49,.13*s,-.035*s),tip=P(1);
      const dark=mix(0x477957,0x699d65,.25+.25*Math.sin(phase+k*1.7));
      const sun=0xa2bb79;
      m.tri(root,left,middle,shade,dark,sun);
      m.tri(root,middle,right,shade,sun,0x688d60);
      m.tri(left,tip,middle,dark,light,sun);
      m.tri(middle,tip,right,sun,light,0x688d60);
    }
  }
}

// A broadleaf bough resembles a layered umbrella of leaves, not a
// spherical toy-tree clump. Keep the original triangulation budget
// and occlusion metadata while sculpting bent, overlapping lobes.
export function forestCanopyBough(m:Mesh,x:number,y:number,z:number,w:number,h:number,d:number,angle:number,seed:number,color:number,shadow:number,n:number,rings:number){
  const turnX=Math.cos(angle),turnZ=Math.sin(angle);
  const lean=.15*Math.sin(seed*1.7+.3);
  const profile=rings===4?[[0,-.88],[.77,-.44],[1,-.04],[.74,.61],[0,.98]]:[[0,-.84],[.92,-.40],[.89,.38],[0,.92]];
  let previous:Point[]=[],previousShade:number[]=[];
  for(let j=0;j<=rings;j++){
    const [radius,Y]=profile[j],row:Point[]=[],colors:number[]=[];
    for(let k=0;k<=n;k++){
      const a=((k%n)+(j%2)*.5)*TAU/n,ca=Math.cos(a),sa=Math.sin(a);
      // Swept silhouette and shallow scallops alternate on each layer.
      // Shared pole positions and colours avoid accidental seams.
      const ripple=radius*(1+.075*Math.cos(a*3+seed)+.038*Math.sin(a*5-seed*.9));
      const X=w*(ca*ripple+lean*(Y+.35)),Z=d*(sa*ripple+.055*Math.sin(seed)*Y);
      const bend=radius*(.07*Math.sin(a*2+seed)+.045*Math.cos(a*3-seed));
      row.push([x+turnX*X-turnZ*Z,y+h*(Y+bend),z+turnZ*X+turnX*Z]);
      // Broad sunlight on the upper east-facing leaves, cooler folded
      // lower fans. All colors retain the original crown palette.
      const nx=(turnX*ca-turnZ*sa)*radius,nz=(turnZ*ca+turnX*sa)*radius;
      const l=.64*Y-.52*nx+.29*nz;
      const leafy=clamp(.45+.60*l+.065*radius*Math.sin(a*3+seed));
      colors.push(mix(shadow,color,leafy));
      if(j&&k){
        if(j>1)m.tri(previous[k-1],previous[k],row[k],previousShade[k-1],previousShade[k],colors[k]);
        if(j<rings)m.tri(row[k],row[k-1],previous[k-1],colors[k],colors[k-1],previousShade[k-1]);
      }
    }
    previous=row;previousShade=colors;
  }
}

export function forestParts(){
  const parts:{x:number;y:number;z:number;s:number;crownY:number;trunk:Mesh;crown:Mesh}[]=[];
  const undergrowth=new Mesh();
  for(const [i,p] of forestTrees.entries()){
    const {x,z,s}=p,Y=height(x,z),trunk=new Mesh(),crown=new Mesh();
    const phase=i*2.399,leanX=Math.cos(phase)*.36*s,leanZ=Math.sin(phase)*.28*s;
    const bark=p.kind?0x9e7855:0x826749,shade=p.kind?0x5c5144:0x4a4b41;
    const P=(a:number,b:number,c:number):Point=>[x+a*s,Y+b*s,z+c*s];
    // Connected taper instead of stacked independent capped tubes;
    // continuous grain and silhouette with no horizontal seam.
    const rings=[[-.29,0,0,p.r*.98],[.42,.02*s,-.02*s,p.r*.82],[1.10,.03*s,-.04*s,p.r*.64],[3.45,leanX,leanZ,p.r*.38],[5.23,leanX*.78,leanZ*.72,p.r*.12]];
    let last:Point[]=[];
    for(const [ri,[h,ox,oz,r]] of rings.entries()){
      const row=Array.from({length:9},(_,k)=>{
        const a=k*TAU/8,rad=r*(1+.07*Math.sin(a*3+phase));
        return [x+ox+Math.cos(a)*rad,Y+(ri===0?h:h*s),z+oz+Math.sin(a)*rad] as Point;
      });
      if(ri)for(let k=0;k<8;k++){
        const a=(k+.5)*TAU/8,light=clamp(.58+.26*Math.cos(a+.7)+.11*Math.sin(k*3.1+phase));
        const col=mix(shade,bark,light);
        trunk.quad(last[k],last[k+1],row[k+1],row[k],col,mix(col,bark,.09));
      }
      last=row;
    }
    // Small triangular moss roots stay within individual collider.
    for(let k=0;k<3;k++){
      const a=phase+k*TAU/3,dx=Math.cos(a)*p.r*.92,dz=Math.sin(a)*p.r*.92;
      const X=x+dx,Z=z+dz,y=height(X,Z);
      trunk.tri([x,Y+.30*s,z],[X-dz*.16,y-.06,Z+dx*.16],[X+dz*.16,y-.06,Z-dx*.16],0x758151,0x537550,shade);
    }
    // Distinct sunny lime crowns and cooler jade sheltering boughs.
    // The trees interleave above the two forest links, not along the
    // walking floor. Same topology and same trunk/collision placement.
    const colors=p.kind?[0xb3ce65,0x8db355,0xc3d877]:[0x82b95d,0x61a368,0xaccc6b];
    // High overlapping irregular lobes (under 950 verts per crown),
    // no heavy existing toy-tree 44-blob duplication.
    for(let j=0;j<5;j++){
      const a=phase+j*TAU/5,R=j===0?.34:1.12+.26*Math.sin(i+j);
      const ox=Math.cos(a)*R,oz=Math.sin(a)*R,cy=5.28+.57*Math.sin(j*2.8+phase)+(j===0?.64:0);
      if(j>0){const B=P(ox*.95,cy-.34,oz*.95);trunk.tube(P(leanX/s,3.54+.12*j,leanZ/s),B,p.r*.34,.065*s,bark,6,shade);}
      const r=1.48+.18*Math.sin(i*1.6+j*2.2);
      forestCanopyBough(crown,x+ox*s,Y+cy*s,z+oz*s,1.19*r*s,.88*r*s,1.12*r*s,a,phase+j*1.84,colors[j%3],p.kind?0x376b54:0x285e50,8,4);
      if(j===1||j===3){
        const b=a+.55,px=x+Math.cos(b)*2.12*s,pz=z+Math.sin(b)*2.15*s;
        forestCanopyBough(crown,px,Y+(cy-.53)*s,pz,.98*s,.62*s,.88*s,b,phase+j*2.7+.4,colors[(j+1)%3],0x326b58,6,3);
      }
    }
    parts.push({x,y:Y,z,s:s*1.09,crownY:Y+5.48*s,trunk,crown});
    // Fern patches of varied sizes under the deeper trees. They remain
    // naturally passable and never cover old or added walking lines.
    for(let j=0;j<5;j++){
      const a=phase+2.399*j,R=1.20+.28*j,X=x+Math.cos(a)*R*s,Z=z+Math.sin(a)*R*s;
      if(Math.max(forestTrailWeight(X,Z),elderGroveTrailWeight(X,Z),northArchTrailWeight(X,Z),forestLinkTrailWeight(X,Z))>.16||obstacles.some(([ox,oz,r])=>Math.hypot(X-ox,Z-oz)<r+.26))continue;
      woodlandPlant(undergrowth,X,Z,s*(.94+.07*Math.sin(a+j)),a,(i+j)%3!==1);
    }
  }
  return {parts,undergrowth};
}
// A modest carved stone flower gives the existing deep woodland a
// quiet destination without expanding the map. Irregular moss and
// low plants preserve both old walking lines around the clearing.
function forestGladeWeight(x:number,z:number){
 const d=Math.hypot((x-forestWindFlower.x)/2.30,(z-forestWindFlower.z)/1.82);
 const a=clamp((1-d)/.45);return a*a*(3-2*a);
}
export function forestWindFlowerMesh(){
 const m=new Mesh(),p=forestWindFlower,y=cascadeGround(p.x,p.z),n=10;
 // Beveled, weathered socket and low pedestal. Bury all foundation
 // vertices into the real terrain; foliage does not conceal its body.
 let base=y;for(let i=0;i<32;i++){const a=i*TAU/32;base=Math.min(base,cascadeGround(p.x+.50*Math.cos(a),p.z+.50*Math.sin(a))-.12);}
 const rings=[[.47,base],[.48,y+.08],[.39,y+.16],[.27,y+.23],[.25,y+.46],[.41,y+.62],[.49,y+.70],[.46,y+.77],[.37,y+.73],[.25,y+.58]],stone=0xa7b7a3,shadow=0x5c7872;
 const row=(r:number,h:number)=>Array.from({length:n},(_,i):Point=>{const a=i*TAU/n;return [p.x+r*Math.cos(a),h,p.z+r*Math.sin(a)];});
 let prev:Point[]=[];for(const [i,[r,h]] of rings.entries()){
  const now=row(r,h);if(i)for(let k=0;k<n;k++){
   const j=(k+1)%n,light=clamp(.53+.33*Math.cos((k+.5)*TAU/n+.7)),c=mix(shadow,i===6||i===7?0xc2cec1:stone,light);
   m.quad(prev[k],prev[j],now[j],now[k],c,mix(c,0xd2c6a9,.12));
  }prev=now;
 }
 const hub:Point=[p.x,y+.56,p.z];for(let i=0;i<n;i++)m.tri(prev[i],prev[(i+1)%n],hub,0x597c76,0x73968a,0x7d9c8b);
 // Seven hand-shaped stone leaves curve out of the cup. Their tapered
 // edges, pale gold central ribs and shaded backs give readable volume
 // without another texture or draw call. No floating item/coin cue.
 for(let k=0;k<7;k++){
  const a=k*TAU/7+.22,dx=Math.cos(a),dz=Math.sin(a),s=.96+.04*Math.sin(k*2.7),P=(r:number,w:number,h:number):Point=>[p.x+dx*r-dz*w,y+h,p.z+dz*r+dx*w];
  const root=P(.09,0,.60),M=P(.31*s,0,.86+.032*Math.sin(k)),L=P(.34*s,-.14,.79),R=P(.34*s,.14,.79),tip=P(.53*s,0,1.10+.025*Math.cos(k));
  const under=P(.29*s,0,.72),c=mix(0x5b8b83,0x92b0a1,.47+.27*Math.sin(k*1.6));
  m.tri(root,L,M,0x67877d,c,0xd3cda9);m.tri(root,M,R,0x67877d,0xd3cda9,0x99b9a2);
  m.tri(L,tip,M,c,0xb7ccb0,0xd3cda9);m.tri(M,tip,R,0xd3cda9,0xb7ccb0,0x99b9a2);
  m.tri(L,root,under,0x4e756e,0x527f75,0x6a8c7d);m.tri(root,R,under,0x527f75,0x4e756e,0x6a8c7d);
  m.tri(L,under,tip,0x4e756e,0x6a8c7d,0x98b49c);m.tri(under,R,tip,0x6a8c7d,0x4e756e,0x98b49c);
 }
 return m;
}
export const forestGladePlants=[
 {x:-11.5,z:-31,s:.74,kind:0},{x:-11.5,z:-28,s:.83,kind:1},{x:-10.5,z:-28,s:.74,kind:2},
 {x:-10.5,z:-33,s:.76,kind:0},{x:-12,z:-33.5,s:.77,kind:2},{x:-15,z:-32,s:.67,kind:1},
 {x:-13.5,z:-33.5,s:.93,kind:0},{x:-8.5,z:-30,s:.70,kind:2},{x:-8.5,z:-29,s:.65,kind:1},
 {x:-16,z:-29.5,s:.82,kind:1},{x:-16,z:-32,s:.70,kind:2},{x:-10,z:-34,s:.80,kind:0},
];
export function forestGladeFlora(){
 const m=new Mesh();
 for(const [i,p] of forestGladePlants.entries()){
  const {x,z,s}=p,base=cascadeGround(x,z),phase=i*2.399;
  if(p.kind<2){woodlandPlant(m,x,z,s,phase,p.kind===0);continue;}
  // Wild lavender bells grow in small rooted clusters. Three stems
  // have curved shoulders and shaded, hollow-looking hanging petals.
  for(let k=0;k<3;k++){
   const a=phase+k*TAU/3,dx=Math.cos(a),dz=Math.sin(a),r=.13*s*(k+.6),X=x+r*dx,Z=z+r*dz,Y=cascadeGround(X,Z),h=(.39+.10*Math.sin(i+k))*s;
   const A:Point=[x,base-.023,z],B:Point=[X,Y+h*.54,Z],C:Point=[X+.12*s*dx,Y+h,Z+.12*s*dz];
   // Crossed narrow ribbons are enough for millimetre-scale stems;
   // unlike capped tubes they stay readable from either side at 1/4
   // of the previous vertex cost.
   const ribbon=(ux:number,uz:number)=>{
    const off=(p:Point,w:number):Point=>[p[0]+ux*w*s,p[1],p[2]+uz*w*s];
    m.quad(off(A,-.013),off(A,.013),off(B,.010),off(B,-.010),0x476d4f,0x759959);
    m.quad(off(B,-.010),off(B,.010),off(C,.007),off(C,-.007),0x53785d,0x82a26b);
   };ribbon(dx,dz);ribbon(-dz,dx);
   const l=.16*s,w=.085*s;
   for(const side of [-1,1]){
    const D:Point=[B[0]+l*dx-side*w*dz,B[1]+.045*s,B[2]+l*dz+side*w*dx];
    m.tri(B,D,[B[0]+.030*s*dx,B[1]+.115*s,B[2]+.030*s*dz],0x527b55,0x8db276,0xb3c18a);
   }
   const ring=(radius:number,drop:number)=>Array.from({length:5},(_,j):Point=>{const t=j*TAU/5+a;return [C[0]+radius*Math.cos(t),C[1]-drop,C[2]+radius*Math.sin(t)];});
   const top=ring(.048*s,0),lip=ring(.086*s,.098*s);
   for(let j=0;j<5;j++)m.quad(top[j],top[(j+1)%5],lip[(j+1)%5],lip[j],0x8f829d,0xd7b5ca);
  }
 }
 return m;
}
// A narrow woodland track with a sea-facing opening. The footpath
// belongs to real terrain; lightly trodden grass edges blend into it.
function coastalPineTrailWeight(x:number,z:number){
  if(x<-42.65||x>-26.5||z<-18.5||z>-10.6)return 0;
  let d=99;
  for(const trail of [coastalPineTrail,coastalPineReturn])for(let i=1;i<trail.length;i++){
    const [a,b]=trail[i-1],[X,Z]=trail[i],dx=X-a,dz=Z-b;
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
    d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));
  }
  const view=clamp((1.10-Math.hypot(x-coastalPineVista.x,z-coastalPineVista.z))*1.3)*.40;
  return Math.max(.60*clamp((.88-d)*1.5),view);
}
function coastalPineShade(x:number,z:number){
  if(x<-44||x>-30.5||z<-21.2||z>-8.0)return 0;
  let weight=0;
  for(const p of coastalPines){
    const dx=(x-p.x-1.10*p.s)/(2.55*p.s),dz=(z-p.z+.22*p.s)/(1.85*p.s);
    weight=Math.max(weight,clamp(1.25-dx*dx-dz*dz));
  }
  return weight*(.66+.22*Math.sin(x*2.35+z*2.15)*Math.cos(z*2.7-x*.53));
}
// A wind-pruned coastal pine grows in leaning, separated needle
// shelves rather than round blobs. The same six-sided tessellation
// follows swept outer edges and irregular spine heights. Shared ring
// positions/shades keep the original static indexing and culling budget.
export function coastalNeedleFan(m:Mesh,x:number,y:number,z:number,w:number,h:number,d:number,phase:number,leaf:number,shadow:number,rings:number){
  const n=6,profile=rings===4?[[0,-.87],[.78,-.46],[1,-.06],[.72,.59],[0,.91]]:[[0,-.84],[.93,-.33],[.84,.32],[0,.83]];
  const lean=.12+.045*Math.sin(phase),turn=.12*Math.cos(phase);
  let previous:Point[]=[],previousShade:number[]=[];
  for(const [j,[radius,Y]] of profile.entries()){
    const row:Point[]=[],colors:number[]=[];
    for(let k=0;k<=n;k++){
      const a=((k%n)+(j%2)*.5)*TAU/n,ca=Math.cos(a),sa=Math.sin(a);
      const waved=radius*(1+.085*Math.cos(a*3+phase)+.055*Math.sin(a*2-phase));
      // Lee-side tips stretch inland and taper at each bough's end;
      // windward roots remain broad, anchored around the old branches.
      const X=w*(ca*waved+lean*(Y+.12)),Z=d*(sa*waved*(1-.18*Math.max(0,ca))+.052*Math.sin(phase)*Y);
      const ridge=.13*radius*Math.sin(a*2+phase)+.08*radius*ca;
      row.push([x+X*Math.cos(turn)-Z*Math.sin(turn),y+h*(Y+ridge),z+X*Math.sin(turn)+Z*Math.cos(turn)]);
      const illumination=.52+.50*Y-.32*ca*radius+.18*sa*radius;
      const tuft=.07*radius*Math.sin(a*3+phase);
      colors.push(mix(shadow,leaf,clamp(illumination+tuft)));
      if(j&&k){
        if(j>1)m.tri(previous[k-1],previous[k],row[k],previousShade[k-1],previousShade[k],colors[k]);
        if(j<rings)m.tri(row[k],row[k-1],previous[k-1],colors[k],colors[k-1],previousShade[k-1]);
      }
    }
    previous=row;previousShade=colors;
  }
}
export function coastalPineParts(){
  const parts:{x:number;y:number;z:number;s:number;crownY:number;trunk:Mesh;crown:Mesh}[]=[];
  const scrub=new Mesh();
  for(const [i,p] of coastalPines.entries()){
    const {x,z,s}=p,Y=height(x,z),trunk=new Mesh(),crown=new Mesh();
    const phase=i*2.399,L=p.lean*s,leanZ=.18*s*Math.sin(phase),bark=0x9b7a56,shade=0x57605a;
    const point=(a:number,b:number,c:number):Point=>[x+a*s,Y+b*s,z+c*s];
    // One connected, bent tapered trunk with smooth bark grain.
    const rings=[[-.28,0,0,p.r],[.58,.04*s,-.02*s,p.r*.78],[1.45,.16*L,.12*leanZ,p.r*.60],[2.65,.45*L,.60*leanZ,p.r*.41],[3.85,L,leanZ,p.r*.19],[4.30,1.12*L,leanZ,p.r*.07]];
    let last:Point[]=[];
    for(const [ri,[h,ox,oz,r]] of rings.entries()){
      const row=Array.from({length:9},(_,k)=>{
        const a=k*TAU/8,rad=r*(1+.06*Math.sin(a*3+phase));
        return [x+ox+Math.cos(a)*rad,Y+(ri===0?h:h*s),z+oz+Math.sin(a)*rad] as Point;
      });
      if(ri)for(let k=0;k<8;k++){
        const a=(k+.5)*TAU/8,light=clamp(.53+.30*Math.cos(a+.6)+.09*Math.sin(k*2.9+phase));
        const col=mix(shade,bark,light);
        trunk.quad(last[k],last[k+1],row[k+1],row[k],col,mix(col,bark,.10));
      }
      last=row;
    }
    // Windswept, irregular horizontal fans of needles, with space
    // between tiers and long branches directed inland. The upper
    // crown is asymmetric, rather than a stack of ball-like toy trees.
    const fans=[
      {a:.72,b:2.88,c:-.66,r:1.06,wx:1.24,h:.42,d:.76},
      {a:1.16,b:3.26,c:.75,r:1.12,wx:1.37,h:.50,d:.87},
      {a:1.92,b:3.75,c:-.52,r:1.14,wx:1.40,h:.52,d:.85},
      {a:1.26,b:4.15,c:.12,r:1.15,wx:1.46,h:.56,d:.89},
      {a:2.25,b:4.31,c:.43,r:.75,wx:.97,h:.43,d:.73},
    ];
    for(const [j,f] of fans.entries()){
      const off=.13*Math.sin(phase+j*2.1),a=f.a*p.lean+off,c=f.c+.15*Math.sin(phase+j);
      if(j<3)trunk.tube(point(.20+.20*j,2.25+.32*j,.05),point(a,f.b-.13,c),p.r*(.36-.04*j),.045*s,bark,5,shade);
      const leaf=mix(i%2?0x77a86d:0x669b67,0xacc17c,.27+.19*j);
      coastalNeedleFan(crown,x+(a+(j===4?.10:0))*s,Y+(f.b+off+Math.max(0,j-2)*.07)*s,z+c*s,f.wx*s,f.h*s*(j>=2?.75:.84),f.d*s,phase+j*1.41,leaf,0x346d62,4);
      // A low irregular edge leaf gives each flattened crown a
      // distinct silhouette without a high vertex count.
      if(j===1||j===3)coastalNeedleFan(crown,x+(a+.78)*s,Y+(f.b-.10)*s,z+(c+.28*Math.sin(phase))*s,f.r*.58*s,.23*s,.44*s,phase+j*2.7+.5,leaf,0x497e69,3);
    }
    parts.push({x,y:Y,z,s:s*1.08,crownY:Y+3.68*s,trunk,crown});
    // By the trunks, coastal grass and fern-shaped scrub rather than
    // new obstacles. Low plants never fill either walking line.
    for(let j=0;j<4;j++){
      const a=phase+j*2.399,r=.72+j*.22,X=x+Math.sin(a)*r,Z=z+Math.cos(a)*r,y=height(X,Z);
      if(coastalPineTrailWeight(X,Z)>.16||obstacles.some(([ox,oz,r])=>Math.hypot(X-ox,Z-oz)<r+.13))continue;
      for(let k=0;k<5;k++){
        const b=phase+k*TAU/5,dx=Math.sin(b)*.37*s,dz=Math.cos(b)*.38*s,h=.16+.18*Math.sin(i+j+k*2)**2;
        scrub.tri([X-.025,y,Z],[X+.031,y,Z],[X+dx+.10,y+h,Z+dz],0x567f58,0x759861,0xc0ba83,.08);
      }
    }
  }
  return {parts,scrub};
}
function appendGroveMesh(dst:Mesh,src:Mesh){
  const data=src.finish();
  for(let i=0;i<data.length;i+=7){const c=(Math.round(data[i+3]*255)<<16)|(Math.round(data[i+4]*255)<<8)|Math.round(data[i+5]*255);dst.vertex([data[i],data[i+1],data[i+2]],c,data[i+6]);}
}
export function elderGroveScenery(){
  const m=new Mesh(),{parts,ferns}=elderGroveParts();
  for(const p of parts){appendGroveMesh(m,p.trunk);appendGroveMesh(m,p.crown);}
  appendGroveMesh(m,ferns);return m;
}
// Sunlit meadow flowers form irregular drifts, with a quiet winding
// route through their center. All blooms are small, passable scenery.
function flowerHollowTrailWeight(x:number,z:number){
  if(x<-20.8||x>-11||z<34||z>40)return 0;
  let d=99;
  for(let i=1;i<flowerHollowTrail.length;i++){
    const [a,b]=flowerHollowTrail[i-1],[X,Z]=flowerHollowTrail[i],dx=X-a,dz=Z-b;
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
    d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));
  }
  return clamp((.69-d)*1.8)*.59*clamp((z-34)/1.3);
}
function flowerHollowBloom(x:number,z:number){
  const bowl=flowerHollowWeight(x,z);
  return clamp(bowl*3)*(1-flowerHollowTrailWeight(x,z))*clamp(.65+.25*Math.sin(x*2.7+z*1.1)+.32*Math.cos(z*2.6-x*.71));
}
// The entire bowl reads as a planted wildflower hollow: two dense,
// low banks surrounding the warm open trail. No new ground/collision
// or placement RNG. The weight falls to zero at the original bowl edge.
export function flowerHollowBankWeight(x:number,z:number){
  const bowl=flowerHollowWeight(x,z);
  if(bowl<=0)return 0;
  const path=clamp(flowerHollowTrailWeight(x,z)/.59);
  const a=clamp(bowl*3.2),grain=.69+.19*Math.sin(x*.78+z*.57)+.12*Math.cos(x*1.1-z*.83);
  return a*a*(3-2*a)*(1-path*path)*clamp(grain);
}
export function flowerHollowScenery(){
  const m=new Mesh();
  // Keep the 87 original seeded plants and their five triangles each.
  // Broad open daisies and three-lobed cups share taller wind-bent
  // stems. Their staggered height and palette create visible cream,
  // lilac and warm rose drifts rather than tiny identical stars.
  for(let i=0;i<34;i++){
    const x=-20.8+(i%9)*1.18+.26*Math.sin(i*9.41),z=35.4+Math.floor(i/9)*1.85+.36*Math.cos(i*6.93);
    if(flowerHollowBloom(x,z)<.24||flowerHollowTrailWeight(x,z)>.25)continue;
    for(let j=0;j<7;j++){
      const a=i*2.399+j*2.399,r=.19+.10*j,X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r,Y=cascadeGround(X,Z);
      if(flowerHollowTrailWeight(X,Z)>.26)continue;
      const weight=flowerHollowBankWeight(X,Z),h=.32+.22*(.5+.5*Math.sin(i*4+j*9))+.095*weight;
      const dx=Math.cos(a),dz=Math.sin(a),w=.10+.025*(j%3),lean=.065+.05*weight;
      const root=(u:number,v:number):Point=>[u,cascadeGround(u,v)-.025,v];
      const tip:Point=[X+lean*.85,Y+h,Z+lean*.42];
      // Both stem edges root in actual mesh triangles. On a slope
      // the broad cup leaf and individual petals remain above ground.
      m.tri(root(X-.020*dz,Z+.020*dx),root(X+.020*dz,Z-.020*dx),tip,0x3f8153,0x669b56,0xa2ca78);
      const patch=Math.sin((X+15.7)*.53+(Z-38.65)*.82);
      const color=patch>.26?mix(0xb498da,0xe3c7f1,.5+.36*Math.sin(a)):patch<-.31?mix(0xe4a058,0xffe6a3,.57+.31*Math.sin(a)):mix(0xe4b2b4,0xfff0cc,.58+.35*Math.sin(a));
      const shade=mix(color,0x9b769a,.30);
      const cup=(i+j)%3===0;
      // Either an open four-petalled daisy or a three-lobed cup with
      // a basal leaf. All petals meet the actual stem tip; no isolated
      // triangular flags or disconnected flower tiers.
      if(cup){
        const leafX=X+dx*.22,leafZ=Z+dz*.22;
        m.tri(root(X-.060*dz,Z+.060*dx),root(X+.060*dz,Z-.060*dx),[leafX,Math.max(Y+.22,cascadeGround(leafX,leafZ)+.08),leafZ],0x367b52,0x5fa458,0x91c16a);
      }
      const petals=cup?3:4,R=w*(cup?1.26:1.55);
      for(let k=0;k<petals;k++){
        const angle=a+k*TAU/petals,radial=R*(.91+.09*Math.sin(i+j+k*2.7));
        const rise=cup?.098:.035+.015*Math.sin(a+k);
        const P:Point=[tip[0]+Math.cos(angle-.59)*radial,tip[1]+rise,tip[2]+Math.sin(angle-.59)*radial];
        const Q:Point=[tip[0]+Math.cos(angle+.59)*radial,tip[1]+rise*.84,tip[2]+Math.sin(angle+.59)*radial];
        P[1]=Math.max(P[1],cascadeGround(P[0],P[2])+.055);Q[1]=Math.max(Q[1],cascadeGround(Q[0],Q[2])+.055);
        m.tri(tip,P,Q,0xe5c276,color,mix(color,cup?shade:0xfff2d5,.28));
      }
    }
  }
  return m;
}

// Two gentle rim walks reveal the small sea-cut inlet from above
// without asking players to cross the real water or a fake bridge.
function tidalCoveTrailWeight(x:number,z:number){
  if(x<35.5||x>46.3||z<16.6||z>24.4)return 0;
  let d=99;
  for(const trail of [tidalNorthTrail,tidalSouthTrail])for(let i=1;i<trail.length;i++){
    const [a,b]=trail[i-1],[X,Z]=trail[i],dx=X-a,dz=Z-b;
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
    d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));
  }
  return .47*clamp((.88-d)*1.45)*clamp((x-35.5)*1.65);
}
function tidalCoveSandWeight(x:number,z:number){
  const p=tidalCoveProfile(x,z);
  if(p.cut<=0&&p.dune<=0)return 0;
  const floor=height(x,z);
  if(floor<1.10)return 1;
  const wet=clamp(p.cut*.78)*clamp((1.85-floor)/1.55);
  const dune=clamp(p.dune*.86);
  return Math.max(wet,dune);
}
// A small tidal inlet wears a soft band of slate and seaweed on its
// exposed slopes. This is vertex colour only: the existing terrain,
// walkable banks and ocean support geometry are unchanged.
function tidalBankRock(x:number,z:number,y:number){
 const p=tidalCoveProfile(x,z);if(p.cut<=0)return 0;
 const dx=(height(x+.25,z)-height(x-.25,z))/.5,dz=(height(x,z+.25)-height(x,z-.25))/.5;
 return clamp((Math.hypot(dx,dz)-.37)*.86)*clamp(p.cut*1.35)*clamp((y+.20)*1.8)*(1-tidalCoveTrailWeight(x,z));
}
// All these are low shoreline details, like existing passable shore
// pebbles: the optional wind-raised stepping stone is separate and
// owns its actual support. No physical collider is added here.
export const tidalCoveDetailSites=[
 {x:41.1,z:20.25,r:.34,aspect:.69,h:.13,turn:.40},
 {x:41.15,z:21.25,r:.39,aspect:.61,h:.14,turn:.20},
 {x:41.05,z:22.0,r:.34,aspect:.72,h:.12,turn:.86},
 {x:43.9,z:19.15,r:.42,aspect:.62,h:.13,turn:.05},
 {x:44.75,z:19.45,r:.48,aspect:.70,h:.19,turn:-.13},
 {x:45.35,z:19.1,r:.39,aspect:.65,h:.15,turn:.13},
 {x:46.0,z:18.9,r:.34,aspect:.76,h:.12,turn:.36},
 {x:43.9,z:23.1,r:.40,aspect:.61,h:.13,turn:.15},
 {x:44.55,z:23.0,r:.31,aspect:.74,h:.11,turn:.38},
];
export const tidalCoveNorthMarker={x:42,z:18.75};
export const tidalCoveSouthMarker={x:41.8,z:24.3};
export function tidalCoveShoreDetails(){
 const m=new Mesh();
 // Low layered slate plates follow the true triangle support beneath
 // every corner. Exposed wet foot, warm upper face, irregular eroded
 // edges; these are shoreline textures in relief, not fake platforms.
 for(const [i,p] of tidalCoveDetailSites.entries()){
  const n=7,ground=cascadeGround(p.x,p.z),wet=clamp((2.3-ground)/1.9);
  const ring=(scale:number,dy:number):Point[]=>Array.from({length:n},(_,k)=>{
   const a=k*TAU/n+Math.PI/7,b=p.r*scale*(.90+.10*Math.sin(i*1.9+k*2.7));
   const u=b*Math.cos(a),v=b*p.aspect*Math.sin(a),X=p.x+u*Math.cos(p.turn)-v*Math.sin(p.turn),Z=p.z+u*Math.sin(p.turn)+v*Math.cos(p.turn);
   return [X,cascadeGround(X,Z)+dy,Z];
  });
  const A=ring(1,-.055),B=ring(.96,p.h*.35),C=ring(.72,p.h),center:Point=[p.x,ground+p.h*.88,p.z];
  for(let k=0;k<n;k++){
   const j=(k+1)%n,light=clamp(.53+.33*Math.cos(k*TAU/n+p.turn)),side=mix(mix(0x667b83,0x899e99,1-wet),0xa8b5a8,light*.45),top=mix(0x929e94,0xcec3a1,light*(1-wet*.65));
   m.quad(A[k],A[j],B[j],B[k],mix(side,0x4a7473,wet*.54),side);
   m.quad(B[k],B[j],C[j],C[k],side,top);m.tri(C[k],C[j],center,top,mix(top,0xbcccbb,.20),mix(top,0xd7cba7,.22));
  }
 }
 // Two modest hand-stacked natural waymarkers for the optional wind
 // route, low enough to walk over without a new collision obstacle.
 for(const [i,p] of [tidalCoveNorthMarker,tidalCoveSouthMarker].entries()){
  const heights=[-.045,.055,.125,.20,.285],scales=[.245,.24,.207,.148,.07];
  let prev:Point[]=[];for(let j=0;j<5;j++){
   const now=Array.from({length:7},(_,k):Point=>{const a=k*TAU/7+i*.82,rad=scales[j]*(.87+.10*Math.sin(k*2.3+j)),X=p.x+rad*Math.cos(a)+.025*Math.sin(j),Z=p.z+rad*Math.sin(a)+.016*Math.cos(j);return [X,cascadeGround(X,Z)+heights[j],Z];});
   if(j)for(let k=0;k<7;k++){
    const e=(k+1)%7,light=clamp(.55+.35*Math.cos(k*TAU/7+i));
    const shade=mix(0x637b7e,0xbbbca5,light),edge=j%2===0?0x8caa9c:0xa8b4a1;
    m.quad(prev[k],prev[e],now[e],now[k],shade,mix(shade,edge,.57));
   }prev=now;
  }
  const X=p.x+.025*Math.sin(4),Z=p.z+.016*Math.cos(4),top:Point=[X,cascadeGround(X,Z)+.300,Z];for(let j=0;j<7;j++)m.tri(prev[j],prev[(j+1)%7],top,0xb9c4ae,0xaab8a2,0xd1cdb1);
 }
 // Salt-tolerant reed/sea-lavender tufts on the quiet dry rim, never in
 // the raised-stone corridor. Thin crossed stems preserve a small cost.
 const plants=[[40.65,20.15],[40.6,21.15],[40.8,22.0],[40.95,22.55],[44.25,18.95],[45.55,18.6],[46.3,18.6],[41.45,24.25],[40.7,23.7]];
 for(const [i,[x,z]] of plants.entries()){
  for(let k=0;k<5;k++){
   const a=i*2.399+k*2.40,R=.08+.055*k,X=x+R*Math.cos(a),Z=z+R*Math.sin(a),h=.22+.11*Math.sin(i+k)**2,w=.045;
   const dx=Math.cos(a),dz=Math.sin(a),P=(u:number,v:number,rise:number):Point=>{const x=X+u*dx-v*dz,z=Z+u*dz+v*dx;return [x,cascadeGround(x,z)+rise,z];};
   const T=P(.105,0,h),U=P(.04,0,h*.50);
   m.tri(P(0,-w,-.028),P(0,w,-.028),U,0x74895a,0x8ca269,0xb9ba81);
   m.tri(P(.04,-w*.54,h*.50),P(.04,w*.54,h*.50),T,0x8fa06c,0xa7b480,0xd8d5a5,.06);
   if((i+k)%3===0){
    m.tri(T,P(.105,.05,h-.018),P(.135,0,h+.040),0xc6abb7,0xa891ab,0xe5d2d7,.06);
   }
  }
 }
 // Beached shell fans and the occasional weathered pale driftwood
 // piece: small grounded forms lead the eye along each rim, not loot.
 const shells=[[40.95,19.65],[41.0,20.7],[41.2,21.9],[40.9,22.65],[44.0,19.5],[44.56,19.55],[45.3,19.45],[45.75,19.2],[43.9,22.9],[43.55,23.05],[41.05,24.1],[41.6,24.05]];
 for(const [i,[x,z]] of shells.entries()){
  const a=i*2.399,r=.065+.018*(i%3),P=(u:number,v:number,h:number):Point=>{const X=x+Math.cos(a)*u-Math.sin(a)*v,Z=z+Math.sin(a)*u+Math.cos(a)*v;return [X,cascadeGround(X,Z)+h,Z];};
  const root=P(0,0,.022),lip=Array.from({length:6},(_,k)=>{const a=-1.05+k*2.10/5;return P(.06+Math.cos(a)*r,Math.sin(a)*r,.025);});
  for(let k=0;k<5;k++){
   const A=lip[k],B=lip[k+1],C=P(.08+.024*Math.cos(k),r*(k/4-.5),.052),tone=i%3===0?0xd4bfa7:i%3===1?0xc2a79c:0xe9d2b4;
   m.tri(root,A,C,0xb8a894,tone,0xf1dfc0);m.tri(root,C,B,0xb8a894,0xf1dfc0,tone);m.tri(C,A,B,0xf1dfc0,0xc0ad9a,tone);
  }
 }
 for(const [x,z,a,L] of [[40.7,19.65,.50,.70],[45.9,18.65,1.15,.62],[41.0,24.0,-.35,.72]]){
  const dx=Math.cos(a),dz=Math.sin(a),pt=(t:number,side=0):Point=>{const X=x+L*t*dx-side*dz,Z=z+L*t*dz+side*dx;return [X,cascadeGround(X,Z)+.047,Z];};
  const A=pt(-.5),B=pt(.02,.035),C=pt(.50),D=pt(.14,.16);
  m.tube(A,B,.052,.043,0xc1b39b,5,0x8a8778);m.tube(B,C,.043,.027,0xc1b39b,5,0x8a8778);m.tube(B,D,.027,.014,0xb5ab96,5,0x817d72);
 }
 return m;
}
function eastCoveTrailWeight(x:number,z:number){
  if(x<31||x>44||z<-18.5||z>-5.8)return 0;
  let d=99;
  for(const trail of [eastCoveNorthTrail,eastCoveSouthTrail])for(let i=1;i<trail.length;i++){
    const [a,b]=trail[i-1],[X,Z]=trail[i],dx=X-a,dz=Z-b;
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
    d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));
  }
  let view=0;
  for(const p of [eastCoveNorthView,eastCoveSouthView])view=Math.max(view,clamp((1.05-Math.hypot(x-p.x,z-p.z))*1.6));
  return Math.max(clamp((.77-d)*1.9)*.74,view*.50);
}
function eastCoveRockWeight(x:number,z:number){
  if(eastCoveCut(x,z)<=0)return 0;
  const dx=(height(x+.25,z)-height(x-.25,z))/.5,dz=(height(x,z+.25)-height(x,z-.25))/.5;
  return clamp((Math.hypot(dx,dz)-.37)*1.08)*clamp((height(x,z)-.35)*1.35)*(1-eastCoveTrailWeight(x,z));
}
export function eastCoveScenery(){
  const m=new Mesh();
  // The cove's four limestone erratics share a geographic material
  // rather than identical tapering cones. Distinct fractured shelves,
  // broad upper shoulders and downhill faces within the old colliders.
  // Eight sides, five rings and one cap each: same submitted triangles.
  for(const [i,p] of eastCoveRocks.entries()){
    const n=8,y=cascadeGround(p.x,p.z),phase=.68+i*2.7;
    const rings=i%2===0?[[-.19,.96],[.20,.95],[.42,.70],[.59,.88],[.94,.39]]:[[-.19,.96],[.16,.90],[.32,.82],[.66,.68],[.93,.48]];
    const leanX=.065*Math.cos(phase)*p.r,leanZ=.065*Math.sin(phase)*p.r;
    let last:Point[]=[],lastShade:number[]=[];
    for(const [j,[h,r]] of rings.entries()){
      const row:Point[]=[],colors:number[]=[];
      for(let k=0;k<=n;k++){
        // Close exactly the same side; reused vertices carry their own
        // baked shade instead of seam-dependent colour at each face.
        const a=(k%n)*TAU/n+phase,L=Math.max(h,0);
        const w=p.r*r*(.88+.070*Math.cos(a*3+phase)+.036*Math.sin(a*5-phase));
        const X=p.x+Math.cos(a)*w+leanX*L,Z=p.z+Math.sin(a)*w+leanZ*L;
        const tilt=(.068*Math.cos(a-phase)+.025*Math.cos(a*2+phase))*p.h;
        const floor=cascadeGround(X,Z);
        const Y=j===0?Math.min(y-.20,floor-.13):Math.max(y+p.h*h+tilt*r,floor+.015);
        row.push([X,Y,Z]);
        const light=clamp(.55-.29*Math.cos(a)+.21*Math.sin(a)+.07*Math.cos(a*3+phase));
        const vein=clamp(.52+.28*Math.sin(a*2+phase)+.16*Math.cos(a*3-phase));
        const rock=mix(0x697e82,0xd5c2a0,light);
        // Keep earthy tan limestone beneath cooler broken recesses and
        // a light sun-worn shelf, with lichen gathered in the split top.
        let col=j===0?mix(rock,0x597c65,.54):
          j===2?mix(rock,0x536e77,.60+.20*vein):
          j===3?mix(rock,0xe5d7b4,.48+.22*vein):rock;
        if(j===rings.length-1)col=mix(col,mix(0x59866a,0xc0c68e,light),.64+.24*vein);
        colors.push(col);
        if(k&&j){
          m.tri(last[k-1],last[k],row[k],lastShade[k-1],lastShade[k],colors[k]);
          m.tri(row[k],row[k-1],last[k-1],colors[k],colors[k-1],lastShade[k-1]);
        }
      }
      last=row;lastShade=colors;
    }
    const p0:Point=[p.x+leanX,y+p.h*1.04,p.z+leanZ];
    for(let k=1;k<=n;k++)m.tri(last[k-1],last[k],p0,lastShade[k-1],lastShade[k],0xa7b987);
  }
  // Low scrub and little flowers provide foreground scale without
  // introducing expensive full tree canopies or blocking the water view.
  for(const [i,[x,z]] of [[40.1,-9.0],[42.3,-9.3],[39.35,-14.4],[40.9,-15.05],[38.6,-12.5]].entries()){
    for(let k=0;k<3;k++){
      const a=k*TAU/3+i*.72,X=x+.22*Math.cos(a),Z=z+.22*Math.sin(a),Y=height(X,Z);
      if(Y<.80)continue;
      m.ball(X,Y+.12,Z,.32+.04*k,.22+.035*k,.29,0x79af74,0x527f69,6,3,true);
    }
    for(let j=0;j<6;j++){
      const a=j*TAU/6+i*.5,X=x+.35*Math.cos(a),Z=z+.35*Math.sin(a),Y=height(X,Z),h=.14+.04*Math.sin(j*3);
      if(Y<.80)continue;
      m.tri([X-.015,Y,Z],[X+.018,Y,Z],[X+.035,Y+h,Z],0x52855a,0x62925c,0xa7cf73);
      m.tri([X-.04,Y+h,Z],[X+.06,Y+h+.045,Z+.038],[X+.075,Y+h,Z-.035],0xf4c885,0xffe6ba,i%2?0xf5c49e:0xf9ebe0);
    }
  }
  return m;
}

function hubTrailWeight(x:number,z:number){
  const c=hubPlaza,a=hubApproach;
  const radius=Math.hypot(x-c.x,z-c.z);
  const approach=Math.hypot(x-a.x,z-clamp(z,a.z-1.2,c.z));
  const gateways=Math.hypot(x-clamp(x,c.x-4.15,c.x+4.15),z-c.z);
  return Math.max(clamp((c.r-radius)*2),clamp((.88-approach)*2.1),clamp((.90-gateways)*2.15)*.85);
}

function windTrailWeight(x:number,z:number){
  // Early reject outside the small western settlement corridor.
  if(x < -27.5 || x > -3 || z < -15 || z > 1.5)return 0;
  let d=99;
  for(let i=1;i<windTrail.length;i++){
    const [a,b]=windTrail[i-1],[X,Z]=windTrail[i],dx=X-a,dz=Z-b;
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
    d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));
  }
  return clamp((.83-d)*2.25)*(.82+.18*Math.cos(x*1.1+z*.8));
}

// Hand-painted two-faced wooden waymarks. A carved pinwheel icon marks
// the optional machine trail; the actual arrow points along its tangent.
// Posts are modest physical obstructions off the centerline.
export function windTrailSigns(){
  const m=new Mesh();
  for(const s of trailSigns)appendBlenderTrailSign(m,s.x,height(s.x,s.z),s.z,s.dx,s.dz);
  return m;
}

function nookTrail(x:number,z:number){
  const c=restNook,dx=Math.abs(x-c.x),dz=z-c.z;
  return Math.max(clamp((2.35-dx)*2)*clamp((1.85-Math.abs(dz))*2),
    clamp((.69-Math.hypot(x-c.x,z-clamp(z,c.z+1.5,c.z+3.7)))*2));
}

function stationTrail(x:number,z:number){
  const c=stationLift, s=windStation;
  const X=clamp(x,stationPost[0]+.18,c.x), d=Math.hypot(x-X,z-s.z);
  return Math.max(clamp((c.r*1.1-Math.hypot(x-c.x,z-c.z))*2.2)*.82,clamp((.88-d)*2));
}

function shrineTrail(x:number,z:number){
  const c=mainShrine, ring=clamp((c.r*1.04-Math.hypot(x-c.x,z-c.z))*2.0);
  const a=clamp((.9-Math.hypot(x-c.x,z-clamp(z,c.z,c.z+3.8)))*2.1);
  return Math.max(.80*ring,a);
}

function ruinTrail(x:number,z:number){
  const c=ruinWallLaunch, w=windRuin;
  const tx=clamp((x-w.minX)/(w.maxX-w.minX),0,1)*(w.maxX-w.minX)+w.minX;
  return Math.max(clamp((.88-Math.hypot(x-c.x,z-clamp(z,c.z,c.z+2.2)))*2),
    clamp((.72-Math.hypot(x-tx,z-w.maxZ-.38))*2.2));
}

function ridgeTrail(x:number,z:number){
  const c=millLift, a=ridgeApproach, dx=c.x-a.x,dz=c.z-a.z;
  const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz));
  const path=clamp((.88-Math.hypot(x-a.x-t*dx,z-a.z-t*dz))*2.2);
  // Expose the decorative wind sigil without removing the natural meadow
  // elsewhere; random stream stays identical even inside this footprint.
  const ring=clamp((c.r*1.13-Math.hypot(x-c.x,z-c.z))*2.1);
  return Math.max(path,ring*.82);
}

function lookoutTrail(x: number, z: number) {
  const a = [23.8, 22.8], b = [lookoutApproach.x + .7, lookoutApproach.z + .2];
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz));
  return clamp((.89 - Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz)) * 2.2);
}

// The portal pair shares a recognizable crescent-shaped stone frame
// and muted gold/teal wind motif. Its central opening is genuinely clear.
export function travelGateMesh(){
  const m=new Mesh(),stone=0xb9c7bc,shade=0x657d82,ivory=0xefe1c0,teal=0x64aca2,bronze=0xc7a86f;
  for(const g of [hubTravelGate,isletTravelGate]){
    const spring=Math.max(height(g.x-2,g.z),height(g.x+2,g.z),height(g.x,g.z))+2.15;
    for(const s of [-1,1]){
      const x=g.x+s*2,z=g.z,y=height(x,z);
      // A single closed faceted profile: buried plinth, chamfer, carved
      // shaft and flared capital, with no overlapping ring caps.
      const rings:[number,number,number][]=[
        [y-.13,.25,shade],[y+.18,.25,shade],[y+.25,.20,ivory],
        [y+.32,.225,bronze],[y+.42,.225,bronze],[y+.49,.19,stone],
        [spring-.22,.19,stone],[spring-.13,.25,teal],[spring+.13,.25,teal],
      ];
      const sides=8;
      const at=(i:number,h:number,r:number):Point=>[x+r*Math.cos(i*TAU/sides),h,z+r*Math.sin(i*TAU/sides)];
      for(let j=1;j<rings.length;j++){
        const [h0,r0,c0]=rings[j-1],[h1,r1,c1]=rings[j];
        for(let i=0;i<sides;i++){
          const light=.66+.24*Math.cos((i+.5)*TAU/sides+1.9);
          m.quad(at(i,h0,r0),at(i+1,h0,r0),at(i+1,h1,r1),at(i,h1,r1),mix(shade,c0,light),mix(shade,c1,light));
        }
      }
      for(let i=0;i<sides;i++)m.tri(at(i,spring+.13,.25),at(i+1,spring+.13,.25),[x,spring+.13,z],teal);
    }
    // A thick hand-cut arch with chamfered inner/outer edges and a
    // continuous recessed turquoise channel. All bands share the same
    // shell, instead of overlaying thin sheets onto the stone face.
    const profile:[number,number,number][]=[
      [1.79,-.135,shade],[1.84,-.19,ivory],[1.94,-.19,stone],
      [1.97,-.174,teal],[2.04,-.174,teal],[2.07,-.19,bronze],
      [2.19,-.19,stone],[2.24,-.135,ivory],[2.24,.135,ivory],
      [2.19,.19,stone],[2.07,.19,bronze],[2.04,.174,teal],
      [1.97,.174,teal],[1.94,.19,stone],[1.84,.19,ivory],[1.79,.135,shade],
    ];
    const at=(a:number,r:number,d:number):Point=>[g.x+r*Math.cos(a),spring+.75*r*Math.sin(a),g.z+d];
    // Larger alternating voussoirs make a carved stone rhythm readable
    // from the normal gameplay camera and at islet approach distance.
    for(let i=0;i<12;i++){
      const a=i*Math.PI/12,b=(i+1)*Math.PI/12;
      const tone=i%4===0?.87:i%2===0?.94:1;
      for(let j=0;j<profile.length;j++){
        const [r,d,c]=profile[j],[R,D,C]=profile[(j+1)%profile.length];
        m.quad(at(a,r,d),at(b,r,d),at(b,R,D),at(a,R,D),mix(shade,c,tone),mix(shade,C,tone));
      }
    }
    // The compass is now a solid bevel-cut keystone rather than two
    // floating opposing plates. A small pale diamond in its facets.
    const Y=spring+1.53,p=(x:number,y:number,d:number):Point=>[g.x+x,Y+y,g.z+d];
    const corners:[[number,number],[number,number],[number,number],[number,number]]=[[0,.40],[-.30,0],[0,-.40],[.30,0]];
    for(const d of [-1,1]){
      for(let i=0;i<4;i++){
        const [x,y]=corners[i],[X,Y]=corners[(i+1)%4],q=p(x*.52,y*.52,d*.25),r=p(X*.52,Y*.52,d*.25);
        m.quad(p(x,y,d*.135),p(X,Y,d*.135),r,q,i%2?bronze:ivory,bronze);
        m.tri(q,r,p(0,0,d*.25),i%2?teal:0xa2d5bf);
      }
    }
    for(let i=0;i<4;i++){
      const [x,y]=corners[i],[X,Y]=corners[(i+1)%4];
      m.quad(p(x,y,-.135),p(X,Y,-.135),p(X,Y,.135),p(x,y,.135),bronze,shade);
    }
  }
  return m;
}

// Independent real terrain, not a far horizon prop. Fine local sampling
// captures the grassy flower mound and the surrounding beaches precisely.
export function travelIsletTerrain(){
  const m=new Mesh(),b=travelIsletRenderBounds,step=.4,x0=b.minX,z0=b.minZ;
  const cols=Math.ceil((b.maxX-b.minX)/step),rows=Math.ceil((b.maxZ-b.minZ)/step);
  let old:Point[]=[],colors:number[]=[];
  for(let j=0;j<=rows;j++){
    const row:Point[]=[],rgb:number[]=[];
    for(let i=0;i<=cols;i++){
      const x=x0+i*step,z=z0+j*step,y=height(x,z);
      const sun=clamp(.55+.16*Math.sin(x*1.25+z*.8)+.22*(height(x+.5,z)-y));
      const turf=mix(0x71a36e,0xd1d985,sun),beach=mix(0xdcb98a,0xffe6ba,sun);
      const road=clamp((.76-Math.abs(x+.16*Math.sin(z)))*2)*clamp((z-58.25)*2)*clamp((63.75-z)*1.5);
      let spur=0;
      for(const p of travelHamlet){
        // A little packed-earth apron outside the central activity field;
        // it joins the cabin's inward doorway without a raised platform.
        const a=x*p.side;
        spur=Math.max(spur,clamp((.75-Math.abs(z-p.z))*2.3)*clamp((a-1.62)*2.5)*clamp((Math.abs(p.x)-p.rx+.10-a)*3));
      }
      row.push([x,y,z]);rgb.push(mix(beach,mix(turf,0xddcba0,Math.max(road*.69,spur*.56)),clamp((y-.4)*1.12)));
      if(i&&j&&Math.max(y,old[i][1],old[i-1][1],row[i-1][1])>-.6){
        m.tri(old[i-1],old[i],row[i],colors[i-1],colors[i],rgb[i]);
        m.tri(row[i],row[i-1],old[i-1],rgb[i],rgb[i-1],colors[i-1]);
      }
    }
    old=row;colors=rgb;
  }
  return m;
}

export function travelGateFloor(){
  const m=new Mesh();
  for(const g of [hubTravelGate,isletTravelGate]){
    const y=g===hubTravelGate?.145:.08;
    const at=(a:number,r:number):Point=>{const x=g.x+Math.cos(a)*r,z=g.z+Math.sin(a)*r;return[x,height(x,z)+y,z];};
    for(let i=0;i<48;i++){
      const a=i*TAU/48,b=(i+1)*TAU/48;
      m.quad(at(a,1.27),at(b,1.27),at(b,1.52),at(a,1.52),0x6da8a0,0xd7d9bb);
      if(i%6<3)m.quad(at(a,1.06),at(b,1.06),at(b,1.14),at(a,1.14),0xb39c68,0xefd6a9);
    }
  }
  return m;
}

// Sheltered flower lookout. Simple bent trees frame the view without
// obstructing the center route; both trunks have matching collision circles.
export function travelIsletScenery(){
  const m=new Mesh();
  for(const [i,p] of travelTrees.entries()){
    const y=height(p.x,p.z),s=i===0?-1:1;
    const a:Point=[p.x,y-.1,p.z],b:Point=[p.x+s*.11,y+1.05,p.z+.12],c:Point=[p.x+s*.30,y+2.35,p.z+.30];
    m.tube(a,b,p.r,p.r*.64,0xb4946e,9,0x756556);
    m.tube(b,c,p.r*.64,.09,0xbca17b,9,0x756556);
    for(let k=0;k<6;k++){
      const t=k*TAU/6+i*.7;
      const X=c[0]+Math.cos(t)*.67,Z=c[2]+Math.sin(t)*.67,Y=c[1]+.3+.21*Math.sin(k*1.9);
      m.tube(b,[X,Y,Z],.085,.03,0x9a8162,5);
      m.ball(X,Y+.27,Z,.87,.61,.90,k%2?0xa9ce88:0x84b783,0x568b70,9,5);
    }
    m.ball(c[0],c[1]+.75,c[2],.87,.70,.90,0xc0d68e,0x6ca47d,10,5);
  }
  const random=randomStream(),c=travelIslet;
  for(let i=0;i<250;i++){
    const a=random()*TAU,r=.19+.63*random(),x=c.x+Math.cos(a)*c.rx*r,z=c.z+Math.sin(a)*c.rz*r,y=height(x,z),h=.14+.25*random(),w=.025+.035*random();
    if(y<.75||Math.abs(x)<.78&&z>58.0&&z<64.25||Math.hypot(x-isletTravelGate.x,z-isletTravelGate.z)<1.70||Math.hypot(x-travelCrystal.x,z-travelCrystal.z)<.60||travelObstacles.some(p=>!travelHamletObstacles.includes(p)&&Math.hypot(x-p[0],z-p[1])<p[2]+.16))continue;
    const clear=!travelHamletObstacles.some(p=>Math.hypot(x-p[0],z-p[1])<p[2]+.16);
    if(clear)m.tri([x-w,y-.015,z],[x+w,y-.015,z+.03],[x+.035,y+h,z+.035],0x568c63,0x8dbd77,0xc4d686,.03);
    if(i%3===0){
      const size=.077+.055*random(),color=i%2?0xf9d9a2:0xe9a7c0;
      if(!clear)continue;
      for(let k=0;k<5;k++){
        const t=k*TAU/5,dx=size*Math.cos(t),dz=size*Math.sin(t);
        m.tri([x,y+h,z],[x+dx-.44*dz,y+h+.04,z+dz+.44*dx],[x+dx+.44*dz,y+h+.04,z+dz-.44*dx],0xf7dba4,color,color);
      }
    }
  }
  return m;
}

// A little coastal hamlet on the real island slopes. Rectangular white
// plaster cabins with warm timber accents and blue-green pitched roofs
// distinguish these shore dwellings from the mainland's round cottages.
// Grounded stone bases follow each actual corner; no new walkable deck.
export function travelHamletScenery(){
  const m=new Mesh();
  const cream=0xf5e7cc,ochre=0xc3a77c,stone=0xa9aea0,stoneShade=0x778784,wood=0x916d52,dark=0x675a50,glass=0x699c9e;
  for(const [i,p] of travelHamlet.entries()){
    const x=p.x,z=p.z,W=p.rx,D=p.rz;
    const corners=[[-W,-D],[W,-D],[W,D],[-W,D]];
    const base=Math.max(...corners.map(([u,v])=>height(x+u,z+v)))+.035,top=base+p.height;
    const point=(u:number,y:number,v:number):Point=>[x+u,y,z+v];
    for(let k=0;k<4;k++){
      const n=(k+1)%4,[u,v]=corners[k],[U,V]=corners[n];
      // The outward corner sits partly below the sea: carry every
      // foundation wall to solid terrain, including the lowest point
      // along its run, so there is no unsupported overhanging house.
      const foundation=Math.min(...Array.from({length:9},(_,j)=>height(x+u+(U-u)*j/8,z+v+(V-v)*j/8)))-.13;
      const a=point(u,foundation,v),b=point(U,foundation,V);
      const A=point(u,base,v),B=point(U,base,V),C=point(U,top,V),D0=point(u,top,v);
      m.quad(a,b,B,A,stoneShade,stone);
      // A restrained sandstone foundation ribbon and corner timber
      // run only at the visible perimeter, with clean non-coplanar edges.
      const body=k%2?cream:mix(cream,ochre,.12);
      m.quad(A,B,C,D0,body,cream);
      const offU=(u+U)*.009,offV=(v+V)*.009;
      if(k!==(p.side===-1?1:3))m.quad(point(u+offU,base+.02,v+offV),point(U+offU,base+.02,V+offV),point(U+offU,base+.10,V+offV),point(u+offU,base+.10,v+offV),ochre,stone);
    }
    const ridge=top+p.roof,eaveW=W+.14,eaveD=D+.13;
    for(const s of [-1,1]){
      // Gables and slightly projecting brown eaves. Roof panels tile
      // without overlapping cones or duplicate coplanar caps.
      m.tri(point(-W,top,s*D),point(W,top,s*D),point(0,ridge,s*D),cream,mix(cream,ochre,.14),cream);
      m.tube(point(-eaveW,top-.015,s*eaveD),point(0,ridge,s*eaveD),.035,.035,wood,5,dark);
      m.tube(point(0,ridge,s*eaveD),point(eaveW,top-.015,s*eaveD),.035,.035,wood,5,dark);
      for(let j=0;j<5;j++){
        const a=-eaveD+2*eaveD*j/5,b=-eaveD+2*eaveD*(j+1)/5;
        const roof=i===0?0x5d9189:0x688c88,tint=mix(roof,0xa5bc99,.18+.12*Math.sin(j*2.7+i));
        m.quad(point(0,ridge,a),point(s*eaveW,top-.015,a),point(s*eaveW,top-.015,b),point(0,ridge,b),tint,mix(tint,0x45736f,.15));
      }
      m.tube(point(s*eaveW,top-.03,-eaveD),point(s*eaveW,top-.03,eaveD),.037,.037,wood,5,dark);
    }
    m.tube(point(0,ridge+.025,-eaveD),point(0,ridge+.025,eaveD),.048,.048,0xc0ad86,6,dark);
    // Door faces the open central path; windows also read from arrival.
    // The thin glass/frame inlay uses controlled depth offsets to avoid
    // the old cottage wall z-fighting issue.
    const door=(w:number,h0:number,h1:number,d:number,col:number)=>{
      const u=-p.side*(W+d);
      m.quad(point(u,base+h0,-w),point(u,base+h0,w),point(u,base+h1,w),point(u,base+h1,-w),col);
    };
    door(.68,.015,2.58,.034,wood);door(.60,.045,2.495,.060,0x587a76);
    // Full-sized flanking windows on the inward facade.
    const front=(v:number,h:number,d:number)=>point(-p.side*(W+d),base+h,v);
    const pane=(V:number,w:number,h0:number,h1:number,d:number,col:number)=>m.quad(front(V-w,h0,d),front(V+w,h0,d),front(V+w,h1,d),front(V-w,h1,d),col);
    for(const V of [-1.92,1.92]){
      pane(V,.64,1.05,2.43,.034,wood);pane(V,.54,1.15,2.33,.060,glass);
      pane(V,.023,1.15,2.33,.086,cream);pane(V,.54,1.71,1.76,.086,cream);
    }
    for(const s of [-1,1]){
      for(const U of [-1.40,1.40]){
        const v=(d:number)=>s*(D+d),P=(u:number,h:number,d:number)=>point(U+u,base+h,v(d));
        const win=(w:number,h0:number,h1:number,d:number,col:number)=>m.quad(P(-w,h0,d),P(w,h0,d),P(w,h1,d),P(-w,h1,d),col);
        win(.62,1.03,2.41,.034,wood);win(.52,1.13,2.31,.060,glass);
        win(.022,1.13,2.31,.086,cream);win(.52,1.69,1.74,.086,cream);
      }
    }
    // Chimney rises from the roof's outer slope, not a floating object.
    const chimneyX=p.side*.35,chimneyZ=D*.33,chimneyY=ridge-p.roof*.35/eaveW;
    const chimney=(u:number,v:number,y:number):Point=>point(chimneyX+u,y,chimneyZ+v);
    const w=.12,d=.14,lo=chimneyY-.13,hi=chimneyY+.32;
    const a=chimney(-w,-d,lo),b=chimney(w,-d,lo),c=chimney(w,d,lo),e=chimney(-w,d,lo);
    const A=chimney(-w,-d,hi),B=chimney(w,-d,hi),C=chimney(w,d,hi),E=chimney(-w,d,hi);
    m.quad(a,b,B,A,stoneShade,stone);m.quad(b,c,C,B,stone,cream);m.quad(c,e,E,C,stone,cream);m.quad(e,a,A,E,stoneShade,stone);m.quad(A,B,C,E,wood,dark);
  }
  return m;
}

// A worn meadow, not a platform or a quest pad. Only the optional
// northern spur changes color; its walkable surface uses the old height.
function sentryMeadowWeight(x:number,z:number){
  const c=sentryArena,d=Math.hypot(x-c.x,z-c.z);
  return clamp((c.r+.28-d)*1.3);
}
function sentryApproachWeight(x:number,z:number){
  // A gently curved path leads from the main trail to the south opening.
  if(z < -31.4||z > -25.4)return 0;
  const t=clamp((-25.4-z)/6),cx=pathX(-25.4)*(1-t)+(sentryArena.x+.42)*t+.63*Math.sin(t*Math.PI);
  return clamp((.86-Math.abs(x-cx))*1.65)*clamp((z+31.4)*2)*clamp((-25.4-z)*1.75);
}
function sentryMeadowFloor(){
  const m=new Mesh(),c=sentryArena;
  const at=(a:number,r:number,dy=.065):Point=>{
    const x=c.x+Math.cos(a)*r,z=c.z+Math.sin(a)*r;
    return [x,height(x,z)+dy,z];
  };
  // Weathered flat stone remnants, broken by wide entrances. Three
  // short arcs follow the hillside; there are no hidden solid colliders.
  const rock=0xa9ac91,light=0xd4c9a2,moss=0x9ca66f;
  for(let i=0;i<72;i++){
    const a=TAU*i/72,b=TAU*(i+1)/72;
    if((i%24)>13||i%7===5)continue;
    const r=5.28+.17*Math.sin(a*5),w=.31+.12*Math.sin(a*9+1.4);
    m.quad(at(a+.009,r-w),at(b-.009,r-w+.055),at(b-.009,r+w),at(a+.009,r+w),i%4?rock:light,moss);
  }
  // Small patches of flowers outside the worn stone ring. Each patch
  // has an independent deterministic placement, outside traversal turf.
  for(let i=0;i<19;i++){
    const a=i*TAU/19+.16*Math.sin(i*2.7),d=5.75+.22*Math.sin(i*3.1);
    // Keep the southern opening completely clear.
    if(Math.sin(a)>.76)continue;
    for(let k=0;k<4;k++){
      const b=a+(k-1.5)*.045,r=d+.16*Math.sin(i*4.2+k),x=c.x+r*Math.cos(b),z=c.z+r*Math.sin(b),y=height(x,z)+.04;
      const h=.14+.06*Math.sin(i+k*1.7);
      m.tri([x-.025,y,z],[x+.024,y,z],[x+.04,y+h,z],0x75914c,0x75914c,0xa9bf62);
      m.ball(x+.04,y+h,z,.075,.026,.072,i%3===0?0xffe5a0:0xe9e9cf,0xb7bd84,5,2);
    }
  }
  return m;
}

// A warm local trail curves naturally around the slope and climbs to
// the cottage front, never displacing the island's old terrain path.
function coveLinkTrailWeight(x:number,z:number){
  if(x<31.45||x>42.15||z<-24.2||z>-16.25)return 0;
  let d=99;
  for(let i=1;i<coveLinkTrail.length;i++){
    const [a,b]=coveLinkTrail[i-1],[X,Z]=coveLinkTrail[i],dx=X-a,dz=Z-b;
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
    d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));
  }
  return .72*clamp((1.0-d)*1.6);
}
function coveLinkBankWeight(x:number,z:number){
  const p=coveLinkProfile(x,z);
  if(p.weight<.03)return 0;
  const dx=height(x+.35,z)-height(x-.35,z),dz=height(x,z+.35)-height(x,z-.35);
  const slope=Math.hypot(dx,dz)/.70;
  return clamp((slope-.47)/.48)*clamp(p.weight*1.65)*(1-coveLinkTrailWeight(x,z)*.98);
}
export function coveLinkScenery(){
  const m=new Mesh();
  // Small coastal grasses mark the exposed shoulders at the bends;
  // no wall, barrier or invisible collider placed on the open path.
  for(let i=0;i<20;i++){
    const x=33.55+i*.335,z=coveLinkCenter(x)+(i%2===0?-1:1)*(1.08+.22*Math.sin(i*1.9));
    if(coveLinkTrailWeight(x,z)>.20||coveLinkProfile(x,z).weight<.2)continue;
    for(let j=0;j<4;j++){
      const a=i*1.7+j*TAU/4,X=x+Math.sin(a)*.12,Z=z+Math.cos(a)*.13,Y=height(X,Z);
      const h=.13+.17*Math.sin(i+j*3)**2,dx=Math.sin(a)*.13,dz=Math.cos(a)*.13;
      m.tri([X-.013,Y,Z],[X+.014,Y,Z],[X+dx,Y+h,Z+dz],0x568b67,0x719f63,0xbac980,.09);
    }
  }
  return m;
}
function southHollowTrailWeight(x:number,z:number){
  if(x<3.25||x>9.75||z<36.55||z>44.95)return 0;
  let d=99;
  for(const trail of [southHollowTrail,southHollowWestTrail])for(let i=1;i<trail.length;i++){
    const [a,b]=trail[i-1],[X,Z]=trail[i],dx=X-a,dz=Z-b;
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
    d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));
  }
  return .54*clamp((.88-d)*1.45);
}
function southHollowRockWeight(x:number,z:number){
  const p=southHollowProfile(x,z),bank=p.west+p.east;
  if(bank<.11)return 0;
  const dx=height(x+.35,z)-height(x-.35,z),dz=height(x,z+.35)-height(x,z-.35);
  const slope=Math.hypot(dx,dz)/.7;
  return Math.max(clamp((slope-.35)/.48)*.84,clamp((bank-.64)*.7)*.46)*clamp(bank*1.3)*(1-southHollowTrailWeight(x,z));
}
export function southHollowScenery(){
  const m=new Mesh();
  // Four firmly rooted, rounded coastal erratics. Their matching
  // circles are in the shared Game obstacles. No invisible obstruction
  // between the two shoulders or along either travel route.
  for(const [i,p] of southHollowRocks.entries()){
    const y=height(p.x,p.z);
    const color=i%2?0xb7af90:0xc2b59b;
    m.ball(p.x,y+.08,p.z,p.r*.87,p.h*.75,p.r*.91,color,0x71878b,7,5,true);
    const top:Point=[p.x-.09,y+p.h*.80,p.z+.05];
    m.tri([top[0]-.21,top[1]-.035,top[2]-.16],top,[top[0]+.14,top[1]-.065,top[2]+.16],0x819d73,0xa0b879,0x668d70);
  }
  for(let i=0;i<15;i++){
    const x=6.9+(i*29%61)/61*3.1,z=39.35+(i*47%59)/59*3.95;
    if(southHollowTrailWeight(x,z)>.20||southHollowLift(x,z)<.14)continue;
    for(let j=0;j<3;j++){
      const a=i*1.7+j*TAU/3,X=x+Math.sin(a)*.09,Z=z+Math.cos(a)*.10,Y=height(X,Z);
      const h=.14+.15*Math.sin(i+j*3)**2,dx=Math.sin(a)*.13,dz=Math.cos(a)*.13;
      m.tri([X-.015,Y,Z],[X+.018,Y,Z],[X+dx,Y+h,Z+dz],0x638d54,0x82aa63,0xe2d196,.08);
    }
  }
  return m;
}
function eastCoastLinkWeight(x:number,z:number){
 // The warm trail blends naturally into the old paths at each end.
 return .68*clamp((1.08-eastCoastLinkDistance(x,z))*1.55);
}
function eastMeadowTrailWeight(x:number,z:number){
  if(x<24||x>34||z<8.5||z>16.2)return 0;
  let d=99;
  for(const trail of [eastMeadowTrail,eastMeadowCrossing])for(let i=1;i<trail.length;i++){
    const [a,b]=trail[i-1],[X,Z]=trail[i],dx=X-a,dz=Z-b;
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
    const dist=Math.hypot(x-a-t*dx,z-b-t*dz);
    d=Math.min(d,dist);
  }
  // Mostly grass on this lightly trodden route, not a gravel road.
  return .49*clamp((.88-d)*1.6);
}
export function eastMeadowScenery(){
  const m=new Mesh();
  // Sparse broad-leaf herbs with pale upright seed heads. Clusters
  // trace the upper shoulder, giving a warmer meadow identity without
  // another tree, boulder or a new opaque surface.
  for(let i=0;i<36;i++){
    const x=27.8+((i*37)%109)/109*5.7,z=8.9+((i*59)%101)/101*6.2;
    if(eastMeadowLift(x,z)<.31||eastMeadowTrailWeight(x,z)>.14)continue;
    for(let j=0;j<4;j++){
      const a=i*1.6+j*TAU/4,X=x+Math.sin(a)*.22,Z=z+Math.cos(a)*.18,Y=height(X,Z);
      const h=.29+.18*Math.sin(i+j*3)**2,dx=Math.sin(a)*.13,dz=Math.cos(a)*.13,tip:Point=[X+dx,Y+h,Z+dz];
      m.tri([X-.022,Y-.035,Z],[X+.028,Y-.035,Z],tip,0x597c47,0x7d9e5d,0xcbbb72,.08);
      m.tri([X,Y+h*.40,Z],[X-dx*.64,Y+h*.62,Z-dz*.64],[X+dx*.32,Y+h*.52,Z+dz*.32],0x709a54,0xa9bf71,0x81a25c,.08);
      const w=.051,col=i%5===0?0xc2b1d6:0xe9d296;
      m.tri([tip[0]-w,tip[1]-.02,tip[2]],tip,[tip[0]+.021,tip[1]+.12,tip[2]+.025],0xb8a068,col,0xf2e5ad,.08);
    }
  }
  return m;
}
function springTrailWeight(x:number,z:number){
  if(x<-34.4||x>-25||z<8.85||z>16.2)return 0;
  let d=99;
  for(const trail of [springBankTrail,springCrossing])for(let i=1;i<trail.length;i++){
    const [a,b]=trail[i-1],[X,Z]=trail[i],dx=X-a,dz=Z-b;
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
    d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));
  }
  return .49*clamp((.76-d)*1.5);
}
function springWetWeight(x:number,z:number){
  const p=springProfile(x,z);
  if(p.weight<=0)return 0;
  return p.weight*clamp((p.level+.17-height(x,z))*4.5);
}
// One compact static sheet, with its bed and row widths shared with
// the real walkable ground. The terrain itself clips the irregular
// shoreline instead of a separate raised pool platform.
export function springWaterMesh(){
  const m=new Mesh();
  let last:Point[]=[],lastColors:number[]=[];
  const low=-33.48,high=-27.05,n=42,sides=8;
  for(let i=0;i<=n;i++){
    const x=low+(high-low)*i/n,section=springSection(x);
    const width=(section.width+.95)*clamp(section.width/.38);
    const row:Point[]=[],colors:number[]=[];
    for(let j=0;j<=sides;j++){
      const z=section.center+width*(j/sides*2-1);
      const ix=Math.floor((x+55)/.625),iz=Math.floor((z+55)/.625),a=ix*.625-55,b=iz*.625-55,u=(x-a)/.625,v=(z-b)/.625;
      const h00=height(a,b),h10=height(a+.625,b),h01=height(a,b+.625),h11=height(a+.625,b+.625);
      const floor=u>=v?h00*(1-u)+h10*(u-v)+h11*v:h00*(1-v)+h01*(v-u)+h11*u;
      // Bury the outermost sheet ring below the actual terrain grid.
      // No tiny floating rim may show when the bank curves downhill.
      const y=i===0||i===n||j===0||j===sides?Math.min(section.level,floor-.075):section.level;
      const depth=clamp((y-floor)/.23);
      row.push([x,y,z]);colors.push(mix(0x9bd5c3,0x459fa7,depth));
    }
    if(i)for(let j=1;j<=sides;j++){
      m.tri(last[j-1],last[j],row[j],lastColors[j-1],lastColors[j],colors[j]);
      m.tri(row[j],row[j-1],last[j-1],colors[j],colors[j-1],lastColors[j-1]);
    }
    last=row;lastColors=colors;
  }
  return m;
}
// Four shallow-water lily pads borrow the discarded reed triangles.
// They lie just over the real flowing water plane, away from the dry
// crossing. No extra static ranges, collisions or gameplay resources.
export const springLilySites=[
  {x:-31.93,z:11.63,r:.27,turn:.40,bloom:false},
  {x:-31.36,z:12.24,r:.34,turn:2.47,bloom:true},
  {x:-30.70,z:12.78,r:.28,turn:4.20,bloom:false},
  {x:-30.24,z:12.08,r:.31,turn:1.55,bloom:true},
];
function springLily(m:Mesh,p:typeof springLilySites[number],i:number){
  const water=(x:number)=>springSection(x).level+.022;
  const center:Point=[p.x,water(p.x),p.z];
  const row:Point[]=[],colors:number[]=[];
  // A notched, lightly cupped disk with a fine illuminated rim.
  for(let k=0;k<=6;k++){
    const a=p.turn+.20+k*(TAU-.40)/6,R=p.r*(.93+.055*Math.sin(k*2.7+i));
    const X=p.x+Math.cos(a)*R,Z=p.z+.79*Math.sin(a)*R;
    row.push([X,water(X)+.010+.008*Math.cos(a+i),Z]);
    colors.push(mix(0x467c53,0xacc17a,clamp(.47-.34*Math.cos(a)+.21*Math.sin(a))));
    if(k)m.tri(center,row[k-1],row[k],0x76985b,colors[k-1],colors[k]);
  }
  if(p.bloom){
    // Four petals lift into a simple creamy pink blossom. The bud is
    // rooted at the lily's center and never masquerades as a collectible.
    const C:Point=[p.x,water(p.x)+.029,p.z],r=.115;
    for(let k=0;k<4;k++){
      const a=p.turn+k*TAU/4,b=a+.88;
      m.tri(C,[p.x+Math.cos(a)*r,water(p.x+Math.cos(a)*r)+.13,p.z+Math.sin(a)*r],
        [p.x+Math.cos(b)*r*.83,water(p.x+Math.cos(b)*r*.83)+.077,p.z+Math.sin(b)*r*.83],
        0xe9bb73,i%2?0xffe6ce:0xf0cee0,0xd78bab);
    }
  }
}
export function springReeds(){
  const m=new Mesh();
  // Four of the original eight reed stands remain at the true wet
  // edge. The other four contribute the exact 32 lily triangles.
  let admitted=0;
  for(let i=0;i<38;i++){
    const a=i*2.399,r=1.0+.19*Math.sin(i*3.1),x=springPool.x+Math.cos(a)*springPool.rx*r,z=springPool.z+Math.sin(a)*springPool.rz*r;
    const p=springProfile(x,z),y=height(x,z);
    if(p.weight<=.10||y<p.level-.035||y>p.level+.36||springTrailWeight(x,z)>.24)continue;
    if(![0,2,5,7].includes(admitted++))continue;
    for(let j=0;j<5;j++){
      const a=i*2.1+j*TAU/5,X=x+Math.sin(a)*.12,Z=z+Math.cos(a)*.12,Y=height(X,Z)-.03;
      const h=.40+.18*Math.sin(i+j*3)**2,dx=Math.sin(a)*.19,dz=Math.cos(a)*.17,tip:Point=[X+dx,Y+h,Z+dz];
      m.tri([X-.030,Y,Z],[X+.031,Y,Z],tip,0x4c885c,0x78a367,0xb7c486,.08);
      if(j%2===0)m.tri([tip[0]-.035,tip[1]-.02,tip[2]],tip,[tip[0]+.018,tip[1]+.085,tip[2]+.025],0x9c8954,0xdac98b,0xf0dda0,.08);
    }
  }
  springLilySites.forEach((p,i)=>springLily(m,p,i));
  return m;
}
function cascadeTrailWeight(x:number,z:number){
  if(x<38.3||x>45.2||z<7.6||z>12.6)return 0;
  let d=99;
  for(let i=1;i<cascadeViewTrail.length;i++){
    const [a,b]=cascadeViewTrail[i-1],[X,Z]=cascadeViewTrail[i],dx=X-a,dz=Z-b;
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
    d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));
  }
  return .57*clamp((.88-d)*1.6);
}
// Match the terrain's real .625m piecewise-linear surface (fixed
// diagonal). This lets the steep water film conform without clipping
// or floating over the changing coastal slope.
function cascadeGround(x:number,z:number,sample=height){
  const ix=Math.floor((x+55)/.625),iz=Math.floor((z+55)/.625),a=ix*.625-55,b=iz*.625-55,u=(x-a)/.625,v=(z-b)/.625;
  const h00=sample(a,b),h10=sample(a+.625,b),h01=sample(a,b+.625),h11=sample(a+.625,b+.625);
  return u>=v?h00*(1-u)+h10*(u-v)+h11*v:h00*(1-v)+h01*(v-u)+h11*u;
}
export function cascadeWaterMesh(){
  const m=new Mesh();
  let last:Point[]=[],lastColors:number[]=[];
  const low=42.04,high=49.55,n=58,sides=8;
  for(let i=0;i<=n;i++){
    const x=low+(high-low)*i/n,p=cascadeSection(x);
    // The thin film narrows between uneven rocky ribs and fans into
    // the softer foot. No extra triangles or change to the real bed.
    const width=.96+.10*Math.sin(x*2.7+.3)+.055*Math.cos(x*6.6);
    const w=(p.width+.16)*clamp(p.end*2)*width;
    const row:Point[]=[],colors:number[]=[];
    for(let j=0;j<=sides;j++){
      const side=j/sides*2-1,z=p.center+w*side,floor=cascadeGround(x,z);
      // A thin flowing film across the rounded bed. Bury both edges
      // and the source perimeter; last rings merge below the sea plane.
      const rise=i===0||i===n||j===0||j===sides?-.075:.095*p.end*(1-.48*side*side);
      const y=floor+rise;
      const foam=clamp(.12+.26*Math.sin(x*3.1+z*2.7)**2+.20*(1-Math.abs(side)));
      row.push([x,y,z]);colors.push(mix(0x49a0af,0xb7d8d1,foam));
    }
    if(i)for(let j=1;j<=sides;j++){
      m.tri(last[j-1],last[j],row[j],lastColors[j-1],lastColors[j],colors[j]);
      m.tri(row[j],row[j-1],last[j-1],colors[j],colors[j-1],lastColors[j-1]);
    }
    last=row;lastColors=colors;
  }
  return m;
}
export function cascadeScenery(){
  const m=new Mesh();
  // Real shallow fractured mineral plates. The long axes and height
  // vary rather than repeating beads around the water. Three partially
  // submerged ribs break up the continuous film and its white foam.
  // Ground-fit every vertex and keep above-ground height below .23m,
  // so these little rocks do not need a new obstacle on the dry route.
  const plates=[
    {x:42.55,side:-1,offset:.10,rx:.43,rz:.24,h:.20},
    {x:43.08,side:1,offset:.18,rx:.35,rz:.30,h:.22},
    {x:43.83,side:-1,offset:.04,rx:.48,rz:.27,h:.20},
    {x:44.70,side:1,offset:.12,rx:.52,rz:.30,h:.21},
    {x:45.62,side:-1,offset:.10,rx:.54,rz:.25,h:.18},
    {x:46.34,side:1,offset:.16,rx:.41,rz:.27,h:.18},
    {x:47.35,side:-1,offset:.12,rx:.55,rz:.25,h:.16},
    {x:48.22,side:1,offset:.18,rx:.48,rz:.23,h:.14},
    {x:43.90,side:0,offset:.13,rx:.27,rz:.18,h:.15},
    {x:45.24,side:0,offset:-.12,rx:.34,rz:.21,h:.18},
    {x:46.76,side:0,offset:.08,rx:.31,rz:.17,h:.15},
  ];
  for(const [i,p] of plates.entries()){
    const s=cascadeSection(p.x),x=p.x,z=s.center+p.side*s.width+p.offset,phase=i*2.399;
    const N=7,lower:Point[]=[],upper:Point[]=[];
    for(let k=0;k<N;k++){
      const a=k*TAU/N,shape=.86+.16*Math.sin(a*3+phase);
      const dx=Math.cos(a)*p.rx*shape,dz=Math.sin(a)*p.rz*shape;
      const rotation=.23*Math.sin(phase),X=x+dx*Math.cos(rotation)-dz*Math.sin(rotation),Z=z+dx*Math.sin(rotation)+dz*Math.cos(rotation);
      const U=x+(X-x)*.74+.055*Math.sin(phase),V=z+(Z-z)*.72;
      lower.push([X,cascadeGround(X,Z)-.045,Z]);
      upper.push([U,cascadeGround(U,V)+p.h*(.77+.18*Math.cos(a+phase)),V]);
    }
    const peak:Point=[x,cascadeGround(x,z)+p.h,z];
    for(let k=0;k<N;k++){
      const j=(k+1)%N,face=.5+.5*Math.sin((k+.5)*TAU/N+.7+phase*.14);
      const wet=p.side===0;
      const stone=mix(wet?0x536d78:0x667f83,wet?0x829c99:0xb8ab94,face);
      const top=mix(wet?0x738e8f:0x8b9b93,wet?0x93a7a4:0xc5b69d,.50+.32*Math.sin(k*1.7+phase));
      m.quad(lower[k],lower[j],upper[j],upper[k],stone,mix(stone,top,.64));
      m.tri(upper[k],upper[j],peak,top,mix(top,stone,.18),mix(top,wet?0x8da3a0:0xb0bba3,wet?.14:.24));
    }
  }
  // Tiny scattered accents at the outer shoulder, not a beaded rim.
  for(let i=0;i<5;i++){
    const x=42.35+(i*19%41)/41*4.6,p=cascadeSection(x),side=i%2?1:-1,z=p.center+side*(p.width+.48+.12*Math.sin(i*2.7));
    const r=.10+.06*Math.sin(i*2.6)**2,y=cascadeGround(x,z);
    m.ball(x,y-.025,z,r,.10,r*.78,i%2?0xa9b8a5:0xbeb39d,0x748e8e,6,3,true);
  }
  for(let i=0;i<6;i++){
    const x=cascadeView.x-.7+(i*17%29)/29*1.65,z=cascadeView.z+.70+.16*Math.sin(i*1.8);
    const y=height(x,z);
    for(let j=0;j<4;j++){
      const a=i*1.9+j*TAU/4,dx=Math.sin(a)*.14,dz=Math.cos(a)*.16;
      m.tri([x-.018,y,z],[x+.026,y,z],[x+dx,y+.24+.10*Math.sin(i+j*3)**2,z+dz],0x758e59,0x8ea96d,0xd1c18b,.08);
    }
  }
  return m;
}
function northCapeTrailWeight(x:number,z:number){
  if(x<=23.3||x>=30.0||z>=-33.8||z<=-38.2)return 0;
  let d=99;
  for(let i=1;i<northCapeTrail.length;i++){
    const [a,b]=northCapeTrail[i-1],[X,Z]=northCapeTrail[i],dx=X-a,dz=Z-b;
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
    d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));
  }
  return .54*clamp((.81-d)*1.5)*clamp((x-23.3)*1.4);
}
function northCapeRockWeight(x:number,z:number){
  if(northCapeLift(x,z)<=.035)return 0;
  const dx=(height(x+.28,z)-height(x-.28,z))/.56,dz=(height(x,z+.28)-height(x,z-.28))/.56;
  const cliff=clamp((Math.hypot(dx,dz)-.55)/.72);
  // Exposed layered cliff faces toward the sea; interior shoulder
  // remains grassy even where it slopes, accommodating the ascent.
  const sea=clamp((x-27.5)*.51+(-36.0-z)*.52);
  return cliff*sea*(1-northCapeTrailWeight(x,z));
}
function northHeathTrailWeight(x:number,z:number){
  if(x<18.7||x>23.65||z<-36.3||z>-25.3)return 0;
  let d=99;
  for(const trail of [northHeathTrail,northHeathReturn])for(let i=1;i<trail.length;i++){
    const [a,b]=trail[i-1],[X,Z]=trail[i],dx=X-a,dz=Z-b;
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
    d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));
  }
  return .57*clamp((.88-d)*1.5)*clamp((x-18.7)*1.9)*clamp((-25.3-z)*1.4);
}
// Irregular heather colonies occupy the sheltered strip between
// the two paths. The original ground mesh stays exactly unchanged.
function heathBloomWeight(x:number,z:number){
  const heath=northHeathWeight(x,z);if(!heath)return 0;
  const mottling=.52+.26*Math.sin(x*2.7+z*1.35)+.17*Math.sin(z*3.1-x*.8);
  return heath*clamp((mottling-.17)*1.6)*(1-clamp(northHeathTrailWeight(x,z)*2.0));
}
export function northHeathScenery(){
  const m=new Mesh();
  // Ground-hugging heather clumps use the existing static scenery
  // pass: pointed sage leaves and little volume-shaped flower spikes.
  for(let i=0;i<145;i++){
    const x=18.6+5.25*((i*.61803398875+.19)%1),z=-26.9-9.85*((i*.38196601125+i*i*.13756+.37)%1);
    const bloom=heathBloomWeight(x,z),Y=cascadeGround(x,z);
    if(bloom<.25||Y<1.10||northHeathTrailWeight(x,z)>.12)continue;
    const phase=i*2.399,scale=.65+.35*bloom;
    for(let k=0;k<5;k++){
      const a=phase+k*TAU/5,dx=Math.sin(a),dz=Math.cos(a),r=.12+.08*Math.sin(i+k*1.7)**2;
      const X=x+dx*r,Z=z+dz*r,y=cascadeGround(X,Z),h=(.22+.16*Math.sin(i*1.7+k)**2)*scale;
      const crown:Point=[X+dx*.045,y+h,Z+dz*.045];
      m.tri([X-.035*dz,y-.02,Z+.035*dx],[X+.035*dz,y-.02,Z-.035*dx],crown,0x537b64,0x759967,0x9ca677,.065);
      const bloomCol=mix(0x9b7da5,0xe4b8c2,.34+.43*Math.sin(i*.57+k*.91)**2),low=mix(bloomCol,0x656f82,.4);
      const R=.042+.025*scale;
      const tip:Point=[crown[0],crown[1]+.13*scale,crown[2]];
      const ring:Point[]=[];
      for(let j=0;j<3;j++){const b=a+j*TAU/3;ring.push([crown[0]+R*Math.cos(b),crown[1]+.035,crown[2]+R*Math.sin(b)]);}
      for(let j=0;j<3;j++)m.tri(ring[j],ring[(j+1)%3],tip,low,bloomCol,0xf2c9cc,.07);
    }
  }
  return m;
}
function limestoneNeedleTrailWeight(x:number,z:number){
  if(x<34.3||x>42.0||z<-29.0||z>-16.5)return 0;
  let d=99;
  for(const trail of [limestoneNeedleTrail,limestoneNeedleReturn])for(let i=1;i<trail.length;i++){
    const [a,b]=trail[i-1],[X,Z]=trail[i],dx=X-a,dz=Z-b;
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
    d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));
  }
  const view=clamp((.88-Math.hypot(x-limestoneNeedleVista.x,z-limestoneNeedleVista.z))*1.6)*.44;
  return Math.max(.60*clamp((.85-d)*1.6),view);
}
function limestoneNeedleGroundWeight(x:number,z:number){
  if(x<33.9||x>39.9||z<-30.5||z>-21.8)return 0;
  let weight=0;
  for(const p of limestoneNeedles){
    const d=Math.hypot((x-p.x+.05)/(p.r*1.72),(z-p.z)/(p.r*1.52));
    weight=Math.max(weight,clamp((1.17-d)*1.3));
  }
  return weight;
}
// Four independent limestone fins, no artificial arch or fake
// platform. Connected irregular rings create coherent fluted faces,
// weathered horizontal sediment, tiny moss shelves and tilted crowns.
export function limestoneNeedleScenery(){
  const m=new Mesh();
  for(const [i,p] of limestoneNeedles.entries()){
    const n=9,phase=i*2.399;
    const rings=[[-.16,.94],[.10,.96],[.26,.91],[.36,.98],[.46,.86],[.60,.79],[.69,.84],[.83,.72],[.94,.56],[1,.44]];
    const color=(k:number,j:number)=>{
      const a=k*TAU/n+phase;
      const light=clamp(.46+.36*Math.sin(a+.6)+.13*Math.cos(a*2.2-phase));
      const rock=mix(0x68828e,0xcab496,light);
      // Narrow darker erosion grooves below broader pale mineral
      // layers, each face given a slight independent weather pattern.
      const rib=.48+.31*Math.cos(a*3+phase);
      let sediment=j===3||j===6?mix(rock,0x697f82,.50+.19*rib):mix(rock,0xe0cba5,(j===4||j===7?.44:.15)*rib);
      if(j>=8)sediment=mix(sediment,mix(0x6d9877,0xa9b888,light),.57+.20*Math.sin(a+phase)**2);
      return sediment;
    };
    let last:Point[]=[],lastColors:number[]=[];
    for(const [j,[h,r]] of rings.entries()){
      const row:Point[]=[],colors:number[]=[];
      for(let k=0;k<=n;k++){
        const a=k*TAU/n+phase,w=p.r*r*(.84+.10*Math.sin(a*3+phase)+.055*Math.cos(a*5-phase))*(1-.14*Math.max(0,h));
        const X=p.x+Math.cos(a)*w+p.leanX*Math.max(0,h)*.82,Z=p.z+Math.sin(a)*w+p.leanZ*Math.max(0,h)*.82;
        // Exact rendered terrain beneath each point: the lower
        // ring is buried while upper faces remain above the sloping
        // hillside. Prevent terrain punching through the rock shell.
        const floor=cascadeGround(X,Z);
        const Y=j===0?floor-.18:floor+h*p.h+(.027+.012*i)*Math.sin(a*2+phase)*Math.min(1,h)*p.h;
        row.push([X,Y,Z]);colors.push(color(k,j));
        if(k&&j){
          m.tri(last[k-1],last[k],row[k],lastColors[k-1],lastColors[k],colors[k]);
          m.tri(row[k],row[k-1],last[k-1],colors[k],colors[k-1],lastColors[k-1]);
        }
      }
      last=row;lastColors=colors;
    }
    const tx=p.x+p.leanX*.82,tz=p.z+p.leanZ*.82,top:Point=[tx,cascadeGround(tx,tz)+p.h*1.014,tz];
    for(let k=1;k<=n;k++)m.tri(last[k-1],last[k],top,lastColors[k-1],lastColors[k],0x9dab81);
    // A few very low shore plants at each base, outside the footpath.
    for(let j=0;j<4;j++){
      const a=phase+j*TAU/4,X=p.x+Math.cos(a)*p.r*1.24,Z=p.z+Math.sin(a)*p.r*1.20,Y=height(X,Z);
      if(limestoneNeedleTrailWeight(X,Z)>.16)continue;
      for(let k=0;k<4;k++){
        const b=a+k*TAU/4,dx=Math.sin(b)*.13,dz=Math.cos(b)*.15;
        m.tri([X-.022,Y-.035,Z],[X+.028,Y-.035,Z],[X+dx,Y+.21+.09*Math.sin(i+j+k)**2,Z+dz],0x6a965f,0x88aa65,0xd3c48e,.08);
      }
    }
  }
  return m;
}
function cottageTrailWeight(x:number,z:number){
  if(x<22.6||x>34||z<-25||z>-14)return 0;
  let d=99;
  for(let i=1;i<cottageTrail.length;i++){
    const [a,b]=cottageTrail[i-1],[X,Z]=cottageTrail[i],dx=X-a,dz=Z-b;
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
    d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));
  }
  return clamp((.97-d)*1.75)*(.80+.15*Math.sin(x*1.1+z*.8));
}

function combatTrialMeadowWeight(x:number,z:number){
  return clamp((combatTrialSite.r+.2-Math.hypot(x-combatTrialSite.x,z-combatTrialSite.z))*1.15);
}
export function combatTrialFloor(){
  const m=new Mesh(),c=combatTrialSite;
  const polar=(x:number,z:number,a:number,r:number,d=.08):Point=>{const X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r;return[X,height(X,Z)+d,Z];};
  // Broken stone outline, not a blocking wall or effect.
  for(let i=0;i<80;i++){
    const a=TAU*i/80,b=TAU*(i+1)/80;
    if(i%20>=11||i%7===4)continue;
    const r=6.04+.07*Math.sin(a*7);
    m.quad(polar(c.x,c.z,a+.008,r-.15),polar(c.x,c.z,b-.008,r-.15),polar(c.x,c.z,b-.008,r+.12),polar(c.x,c.z,a+.008,r+.12),0xa8ad9c,0xd4cab0);
  }
  // Start marker: two restrained arc inlays in muted blue-grey. The
  // opening is toward the road, and the empty center remains playable.
  for(let i=0;i<40;i++){
    const a=TAU*i/40,b=TAU*(i+1)/40;
    const r=c.startRadius*.80;
    m.quad(polar(c.startX,c.startZ,a,r),polar(c.startX,c.startZ,b,r),polar(c.startX,c.startZ,b,r+.075),polar(c.startX,c.startZ,a,r+.075),0x6d9a95,0xcacdb2);
    if(i%10<3)m.quad(polar(c.startX,c.startZ,a,r-.20),polar(c.startX,c.startZ,b,r-.20),polar(c.startX,c.startZ,b,r-.09),polar(c.startX,c.startZ,a,r-.09),0xd6c6a5,0xe8dbc0);
  }
  return m;
}

// Scalloped moss islands grow around the fungal clusters; avoid turning
// the central walkable hollow into a flat green disc.
export function glenMossWeight(x:number,z:number){
  const c=mushroomGlen;
  if(x<=c.x-c.rx||x>=c.x+c.rx||z<=c.z-c.rz||z>=c.z+c.rz)return 0;
  const q=Math.hypot((x-c.x)/c.rx,(z-c.z)/c.rz);
  const ripple=.58+.42*Math.sin(x*1.68+z*.91)**2;
  let foot=0;
  for(const p of glenMushrooms)foot=Math.max(foot,clamp((p.w*1.80-Math.hypot(x-p.x,z-p.z))/(p.w*1.37)));
  const s=clamp((1-q)*2.65);
  return s*s*(3-2*s)*(.28+.72*foot)*ripple;
}
function glenFootMask(x:number,z:number){
  if(x<7.1||x>13.8||z<-13.1||z>-6)return 0;
  let w=0;
  for(const p of glenMushrooms)w=Math.max(w,clamp((p.w*(p.r?.32:.84)-Math.hypot(x-p.x,z-p.z))/.095));
  return w;
}
// Convex, slightly asymmetric caps with a separate radial gill fan. Each
// large stem fits its actual obstacle radius and the foot is buried in
// the rendered terrain rather than floating on a smooth analytic height.
export function mushroomGlenMesh(){
  const m=new Mesh();
  const tones=[[0x946344,0xe8a95b,0xffddb1],[0xad5a42,0xdc8453,0xffcc98],[0x77718c,0xb7a3c4,0xe9cadb]];
  for(const [index,p] of glenMushrooms.entries()){
    const n=p.r?10:6,turn=index*.79+.4,lift=p.h,leanX=.06*Math.sin(turn)*lift,leanZ=.04*Math.cos(turn)*lift;
    const y=cascadeGround(p.x,p.z),stemR=p.r?p.r*.73:p.w*.23;
    const P=(r:number,h:number,t:number,tilt:number):Point=>{
      const a=turn+t*TAU/n,k=1+.07*Math.sin(a*3+turn)+.035*Math.cos(a*5);
      return [p.x+leanX*tilt+r*k*Math.cos(a),y+h,p.z+leanZ*tilt+r*k*Math.sin(a)];
    };
    const stemColors=[0xc4b59a,0xe1ccac,0xf5dfb8];
    let last:Point[]=[];
    for(const [j,t,r] of (p.r?[[0,0,1.10],[1,.52,.76],[2,1,.62]]:[[0,0,1.10],[2,1,.62]])){
      const row=Array.from({length:n},(_,k)=>{
        const a=P(stemR*r,lift*t,k,t);
        if(j===0)a[1]=cascadeGround(a[0],a[2])-.045;
        return a;
      });
      if(j)for(let k=0;k<n;k++){
        const next=(k+1)%n,lit=clamp(.65-.34*Math.cos(turn+(k+.5)*TAU/n));
        const col=mix(stemColors[0],stemColors[2],lit);
        m.quad(last[k],last[next],row[next],row[k],col,mix(col,stemColors[1],.22));
      }
      last=row;
    }
    const col=tones[p.tone],rim=Array.from({length:n},(_,k)=>P(p.w,lift+.018*p.w*Math.sin(k*2.7+turn),k,1));
    // Alternate spoke shading in an uninterrupted underside fan. The
    // broad cap starts at the same ring used by the stem's head.
    for(let k=0;k<n;k++){
      const next=(k+1)%n,dark=k%2===0;
      m.tri(last[k],rim[next],rim[k],dark?0xa38d79:0xc2a98a,0xe0c8a9,0xcab191);
      m.tri(last[k],last[next],rim[next],0xa38d79,dark?0xc2a98a:0xaa927b,0xe7d1b3);
    }
    last=rim;
    // Low turned rim, raised shoulder, domed centre; multiple connected
    // rings prevent the old toy-like cone or flat umbrella silhouette.
    for(const [r,h] of (p.r?[[.98,.11],[.73,.27],[.33,.36]]:[[.98,.11],[.50,.33]])){
      const row=Array.from({length:n},(_,k)=>P(p.w*r,lift+p.w*(h+.018*Math.sin(k*2.7+turn)),k,1));
      for(let k=0;k<n;k++){
        const next=(k+1)%n,lit=clamp(.61-.32*Math.cos(turn+(k+.5)*TAU/n));
        const shade=mix(col[0],col[1],lit),top=mix(col[1],col[2],.22+.35*lit);
        m.quad(last[k],last[next],row[next],row[k],h===.11?mix(shade,col[2],.40):shade,top);
      }
      last=row;
    }
    const top:Point=[p.x+leanX+.03*p.w*Math.cos(turn),y+lift+.39*p.w,p.z+leanZ+.03*p.w*Math.sin(turn)];
    for(let k=0;k<n;k++)m.tri(last[k],last[(k+1)%n],top,col[1],col[1],col[2]);
  }
  return m;
}
// One continuous height lattice on both sides of the old x=55 mesh
// edge, a distinct palette and a contour route on the new region.
export function amberCampWeight(x:number,z:number){
 if(x<-71.65||x>-66.6||z<-17.75||z>-10.55)return 0;
 let d=99;
 for(let i=1;i<amberCampTrail.length;i++){
  const [a,b]=amberCampTrail[i-1],[X,Z]=amberCampTrail[i],dx=X-a,dz=Z-b,t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
  d=Math.min(d,Math.hypot(x-a-dx*t,z-b-dz*t));
 }
 const c=amberCamp,court=clamp((c.rx+.22-Math.abs(x-c.x))*2.2)*clamp((c.rz+.20-Math.abs(z-c.z))*2.2);
 const fire=clamp((1.1-Math.hypot(x-amberCampFire.x,z-amberCampFire.z))*1.6);
 return Math.max(court,fire,clamp((.81-d)*1.6));
}
// A timber/canvas field station. The structure is open-sided, on the
// natural hillside, with wind banners, supplies and a stone rest circle.
export function amberCampMesh(){
 const m=new Mesh(),c=amberCamp,wood=0xb88a59,dark=0x745143,trim=0xead6a1,cloth=0x63a6a0;
 const ground=(x:number,z:number)=>cascadeGround(x,z);
 const top=Math.max(...amberCampPosts.map(([x,z])=>ground(x,z)))+2.10;
 const block=(x:number,y:number,z:number,rx:number,ry:number,rz:number,col:number)=>{
  const a:Point=[x-rx,y,z-rz],b:Point=[x+rx,y,z-rz],d:Point=[x-rx,y,z+rz],e:Point=[x+rx,y,z+rz];
  const A:Point=[a[0],y+ry,a[2]],B:Point=[b[0],y+ry,b[2]],D:Point=[d[0],y+ry,d[2]],E:Point=[e[0],y+ry,e[2]];
  m.quad(A,B,E,D,col,mix(col,trim,.25));m.quad(a,b,B,A,dark,col);m.quad(b,e,E,B,dark,col);m.quad(e,d,D,E,dark,col);m.quad(d,a,A,D,dark,col);
 };
 for(const [x,z,r] of amberCampPosts){
  const y=ground(x,z);
  m.tube([x,y-.22,z],[x,y+.12,z],r,r,0x89958b,7,0x64776e);
  m.tube([x,y+.10,z],[x,top,z],r*.72,r*.70,wood,7,dark);
  m.tube([x,top-.24,z],[x,top-.13,z],r*.89,r*.89,trim,7,dark);
  const a=Math.sign(c.x-x);
  m.tube([x,top-.37,z],[x+a*.45,top,z],.05,.05,wood,5,dark);
 }
 for(const [a,b] of [[0,1],[2,3],[0,2],[1,3]]){
  const [x,z]=amberCampPosts[a],[X,Z]=amberCampPosts[b];
  m.tube([x,top,z],[X,top,Z],.075,.075,wood,7,dark);
 }
 // Curved sail roof with a golden ridge and narrow alternating fabric
 // seams. Wind-bent trailing eaves and a woven wind-rose shape.
 const roof=(u:number,v:number):Point=>[c.x+u,top+.70*(1-Math.abs(v)/1.30)+.07*Math.cos(u*2.7)*(1-Math.abs(v)/1.30)-.055*Math.cos(u*2.6)*Math.abs(v)/1.3,c.z+v];
 for(let i=0;i<12;i++){
  const a=-1.52+i*3.04/12,b=a+3.04/12;
  for(let j=0;j<10;j++){
   const u=-1.3+j*2.6/10,v=u+2.6/10;
   const C=i===0||i===11?trim:Math.abs(j-4.5)<.51?0xcad3b7:i%3===0?0x75b4ac:cloth;
   const lift=mix(C,0xaed3ba,.22);
   m.quad(roof(a,u),roof(b,u),roof(b,v),roof(a,v),C,lift);
  }
  for(const z of [-1.3,1.3]){
   const A=roof(a,z),B=roof(b,z),D:Point=[A[0],A[1]-.12,A[2]],E:Point=[B[0],B[1]-.12,B[2]];
   m.quad(A,B,E,D,trim,0xd3986b);
  }
 }
 m.tube(roof(-1.60,0),roof(1.60,0),.035,.035,trim,7,dark);
 // Small open bench with an actual seat above sloping ground.
 const b=amberCampBench,Y=Math.max(ground(b.x-.44,b.z),ground(b.x+.44,b.z))+.29;
 for(const u of [-.40,.40])m.tube([b.x+u,ground(b.x+u,b.z)-.10,b.z],[b.x+u,Y,b.z],.09,.075,wood,7,dark);
 block(b.x,Y,b.z,.65,.10,.24,wood);
 for(const u of [-.45,.45])m.tube([b.x+u,Y,b.z+.21],[b.x+u,Y+.38,b.z+.21],.045,.045,wood,5,dark);
 block(b.x,Y+.31,b.z+.21,.58,.12,.038,0x769c88);
 // Stacked expedition crates, banded wooden lids and a small storage jar.
 for(const [i,p] of amberCampCrates.entries()){
  const y=ground(p.x,p.z)-.07,r=p.r*.72;
  block(p.x,y,p.z,r,.45-i*.07,r,0xb89564);
  block(p.x,y+.43-i*.07,p.z,r+.035,.075,r+.035,0xcea77d);
  for(const v of [-1,1])block(p.x+v*r*.64,y+.01,p.z,.026,.44-i*.07,r+.02,0xdbc69a);
  // One smaller crate sits atop the same physical footprint, so it
  // needs no second competing ground collision circle.
  block(p.x+.02,y+.51,p.z-.02,r*.68,.29,r*.68,0xb89564);
  block(p.x+.02,y+.79,p.z-.02,r*.70,.06,r*.70,0xd4b68c);
 }
 // Low stone hearth, charred logs (no audio/light source, no fire
 // simulation). Small stone ring matches one reserved collision circle.
 const f=amberCampFire;
 for(let i=0;i<8;i++){
  const a=i*TAU/8,x=f.x+Math.cos(a)*.38,z=f.z+Math.sin(a)*.38,y=ground(x,z);
  m.ball(x,y+.09,z,.16,.13,.16,0xa69b85,0x6b776f,6,3);
 }
 const fy=ground(f.x,f.z)+.08;
 for(const a of [.4,2.1])m.tube([f.x-.26*Math.cos(a),fy,f.z-.26*Math.sin(a)],[f.x+.26*Math.cos(a),fy+.025,f.z+.26*Math.sin(a)],.064,.053,0x755640,6,0x4e453b);
 // Tall flag welcomes players along the winding approach, while the
 // simple compass-emblem echoes the rest of the wind world.
 const p=amberCampMast,h=ground(p.x,p.z),mastTop=h+2.65;
 m.tube([p.x,h-.18,p.z],[p.x,mastTop,p.z],p.r*.85,p.r*.58,wood,8,dark);
 m.ball(p.x,mastTop+.02,p.z,.10,.12,.10,trim,0xb08051,6,3);
 m.tube([p.x,mastTop-.24,p.z],[p.x+.85,mastTop-.24,p.z],.035,.035,trim,6,dark);
 const flag=(u:number,v:number):Point=>[p.x+u,mastTop-.25-v,p.z+.085*Math.sin(u*6+v*1.8)];
 for(let i=0;i<8;i++){
  const a=i*.102,b=a+.102,A=flag(a,0),B=flag(b,0),D=flag(a,.49-.11*a),E=flag(b,.49-.11*b),col=i===0||i===7?trim:0x5ca8a3;
  // Positive wind weight animates soft fabric without a new draw call.
  m.vertex(A,col,.05*a);m.vertex(B,col,.05*b);m.vertex(E,0x85b8a2,.18*b);
  m.vertex(E,0x85b8a2,.18*b);m.vertex(D,0x85b8a2,.18*a);m.vertex(A,col,.05*a);
 }
 return m;
}
export function amberCampFloor(){
 const m=new Mesh(),c=amberCamp;
 // Low diagonal lattice of stepping stones/rug following actual
 // triangle support, so players never collide with a false platform.
 const ground=(x:number,z:number):Point=>[x,cascadeGround(x,z)+.042,z];
 for(let i=-3;i<=3;i++)for(let j=-2;j<=2;j++){
  const x=c.x+i*.40,z=c.z+j*.38,col=(i+j)%2?0xa9b8a3:0xdccea8;
  m.quad(ground(x-.188,z-.175),ground(x+.188,z-.175),ground(x+.188,z+.175),ground(x-.188,z+.175),col,mix(col,0x8caa9e,.22));
 }
 return m;
}
function westValleyTrailWeight(x:number,z:number){
 let d=99;
 for(const trail of [westValleyTrail,westValleyLoop])for(let i=1;i<trail.length;i++){
  const [a,b]=trail[i-1],[X,Z]=trail[i],dx=X-a,dz=Z-b,t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
  d=Math.min(d,Math.hypot(x-a-dx*t,z-b-dz*t));
 }
 return clamp((1.24-d)*1.25);
}
function amberCrestTrailWeight(x:number,z:number){
 let d=99;
 for(const trail of [amberCrestTrail,amberCrestReturn])for(let i=1;i<trail.length;i++){
  const [a,b]=trail[i-1],[X,Z]=trail[i],dx=X-a,dz=Z-b,t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
  d=Math.min(d,Math.hypot(x-a-dx*t,z-b-dz*t));
 }
 return clamp((.97-d)*1.5);
}
function amberCrestColor(x:number,z:number,y:number,prior:number){
 if(!amberCrestBounds(x,z))return prior;
 const light=clamp(.54+.24*Math.sin(x*.71+z*.44)+.1*(height(x+.625,z)-y));
 const slope=Math.hypot(height(x+.625,z)-y,height(x,z+.625)-y);
 // Exposed cream limestone layers and mossy horizontal ledges read as
 // part of the actual high terrain, not freestanding cliff cards.
 const strata=.53+.34*Math.cos(y*4.4+.12*x+.18*Math.sin(z*.7));
 const chalk=mix(0xa6a59a,0xe3d3ad,clamp(.62*light+.38*strata));
 const turf=mix(0x82aa66,0xd1c783,light);
 const rock=clamp((slope-.25)*1.12+.25);
 const color=mix(mix(0xe4cc9d,mix(turf,chalk,rock),clamp(y-.35)),mix(0xd0b890,0xf1dfb6,light),amberCrestTrailWeight(x,z)*.92*clamp(y-.35));
 const blend=clamp((z+8.65)/2.5);return mix(prior,color,blend*blend*(3-2*blend));
}
function westValleyColor(x:number,z:number,y:number){
 const light=clamp(.53+.21*Math.sin(x*.64+z*.44)+.26*(height(x+.625,z)-y));
 const grain=.52+.35*Math.cos(x*1.1+z*.77)*Math.sin(z*1.07-x*.28);
 const turf=mix(0x74a964,0xc3ca79,clamp(.67*light+.33*grain));
 const beach=mix(0xb8a587,0xefd39a,light);
 const slope=clamp((Math.hypot(height(x+.625,z)-y,height(x,z+.625)-y)-.54)*1.28);
 const cliff=mix(0x83998f,0xc5c2a1,light);
 const autumn=clamp(.55+.35*Math.sin(x*.68+z*.31));
 const ground=mix(turf,mix(0xb6b35c,0xd2c68b,light),autumn*.30);
 const ridge=amberRidgeProfile(x,z),ridgeWeight=ridge?clamp((1.04-ridge.distance)*1.45):0;
 return mix(mix(mix(beach,ground,clamp((y-.28)*1.05)),cliff,slope*.85),mix(0xd0b47c,0xf2dfa8,light),Math.max(westValleyTrailWeight(x,z),amberCampWeight(x,z),ridgeWeight)*.86*clamp(y-.35));
}
// Extend from x=-55, same lattice, winding and shared seam as legacy
// terrain. Only cells with a dry or coastal vertex are built.
export function westValleyTerrain(){
 const m=new Mesh();let last:Point[]=[],colors:number[]=[];
 for(let j=0;j<=56;j++){
  const z=-34.375+j*.625,row:Point[]=[],next:number[]=[];
  for(let i=0;i<=56;i++){
   const x=-90+i*.625,y=height(x,z);row.push([x,y,z]);next.push(amberCrestColor(x,z,y,westValleyColor(x,z,y)));
   if(i&&j&&Math.max(y,last[i][1],last[i-1][1],row[i-1][1])>-.55){
    m.tri(last[i-1],last[i],row[i],colors[i-1],colors[i],next[i]);m.tri(row[i],row[i-1],last[i-1],next[i],next[i-1],colors[i-1]);
   }
  }
  last=row;colors=next;
 }
 return m;
}
// Four interlocking, hand-shaped lobes per amber crown, with the old
// seven-sided / four-band triangle budget. Alternating shoulder widths,
// small angular clefts and varied low/high silhouettes replace spheres.
// Each connected lobe has the old branch anchor and a rooted underside.
function amberCanopyLobe(m:Mesh,X:number,Y:number,Z:number,s:number,index:number,k:number){
 const phase=index*2.399+k*1.71,n=7,central=k===0,style=index%3;
 const w=(central?1.18:.90)*s,h=.82*s,d=.97*s;
 const shadow=[0x99713e,0x927c43,0xa16e43][style],amber=[0xd4a74e,0xceba59,0xdfa055][style],sun=[0xf1d88b,0xf2dfa0,0xf5c985][style];
 const shoulder=central?.70:.63;
 const profiles:[number,number][]=[[-.48,.77],[-.045,.965],[.52,shoulder]];
 // Preserve the full mass at the anchored core; shift the top within
 // it so foliage layers bend differently with each individual tree.
 const local=(nx:number,ny:number,nz:number):Point=>[X+w*nx,Y+h*ny,Z+d*nz];
 const bottom=local(0,-.96,0),top=local(.09*Math.cos(phase),central?.96:.81,.09*Math.sin(phase));
 const rows:Point[][]=[],colors:number[][]=[];
 // A dedicated negative material marker, not a sway weight. The
 // existing foliage shader reuses its close leaf detail for amber crowns.
 const tri=(a:Point,b:Point,c:Point,ca:number,cb:number,cc:number)=>{
  m.vertex(a,ca,-2);m.vertex(b,cb,-2);m.vertex(c,cc,-2);
 };
 for(let j=0;j<3;j++){
  const [height,radius]=profiles[j],row:Point[]=[],col:number[]=[];
  for(let i=0;i<n;i++){
   const a=phase+(i+(j%2)*.5)*TAU/n;
   const folds=.92+.065*Math.sin(a*3+phase)+.035*Math.cos(a*5-phase);
   const r=radius*clamp(folds,.80,1),lean=(j===2?.06:0);
   const y=height+.075*Math.sin(a*2+phase+j*.7)+(central&&j===2?.04:0);
   row.push(local(Math.cos(a)*r+lean*Math.cos(phase),y,Math.sin(a)*r+lean*Math.sin(phase)));
   const light=clamp(.48+.26*y-.33*Math.cos(a)+.21*Math.sin(a));
   // Rich shaded underside, golden middle facets, warm pale tips.
   // Narrow brightness variations suggest leaf pockets, not metal.
   const tone=clamp(light*.83+.09*Math.sin(a*4+phase+j*.91)+.07*k/3);
   col.push(tone<.50?mix(shadow,amber,tone*2):mix(amber,sun,(tone-.50)*2));
  }
  rows.push(row);colors.push(col);
 }
 for(let i=0;i<n;i++){
  const b=(i+1)%n;
  tri(bottom,rows[0][b],rows[0][i],shadow,colors[0][b],colors[0][i]);
  for(let j=1;j<3;j++){
   tri(rows[j-1][i],rows[j-1][b],rows[j][b],colors[j-1][i],colors[j-1][b],colors[j][b]);
   tri(rows[j][b],rows[j][i],rows[j-1][i],colors[j][b],colors[j][i],colors[j-1][i]);
  }
  tri(rows[2][i],rows[2][b],top,colors[2][i],colors[2][b],sun);
 }
}
// South of the previous .625 lattice boundary. Shared seam is
// z=.625 with the older Amber Valley terrain and its exact diagonal.
export function amberCrestTerrain(){
 const m=new Mesh();let last:Point[]=[],colors:number[]=[];
 for(let j=0;j<=14;j++){
  const z=.625+j*.625,row:Point[]=[],next:number[]=[];
  for(let i=0;i<=26;i++){
   const x=-81.25+i*.625,y=height(x,z);row.push([x,y,z]);next.push(amberCrestColor(x,z,y,westValleyColor(x,z,y)));
   if(i&&j&&Math.max(y,last[i][1],last[i-1][1],row[i-1][1])>-.55){
    m.tri(last[i-1],last[i],row[i],colors[i-1],colors[i],next[i]);m.tri(row[i],row[i-1],last[i-1],next[i],next[i-1],colors[i-1]);
   }
  }
  last=row;colors=next;
 }
 return m;
}
export function amberCrestScenery(){
 const m=new Mesh();
 // Irregular, stratified pale chalk fins, their foundations fully
 // buried into the true terrain even on steep downhill sides.
 for(const p of amberCrestRocks){
  const n=7,center=cascadeGround(p.x,p.z)-.13;let base=center;
  for(let i=0;i<32;i++){const a=i*TAU/32;base=Math.min(base,cascadeGround(p.x+Math.cos(a)*p.r,p.z+Math.sin(a)*p.r)-.16);}
  const levels=[0,.18,.23,.47,.52,.73,.78,1],rs=[1,.98,.89,.86,.75,.70,.61,.41],rings:Point[][]=[];
  for(let k=0;k<levels.length;k++){
   const row:Point[]=[];
   for(let i=0;i<n;i++){
    const a=TAU*i/n+p.seed*.71,r=p.r*rs[k]*(.82+.13*Math.cos(i*2.7+p.seed)+.04*Math.sin(i*3.1+k));
    row.push([p.x+Math.cos(a)*r+.17*p.r*levels[k],base+(center+p.h-base)*levels[k]+.045*Math.sin(i*1.7+p.seed),p.z+Math.sin(a)*r-.12*p.r*levels[k]]);
   }
   rings.push(row);
  }
  for(let k=1;k<rings.length;k++)for(let i=0;i<n;i++){
   const j=(i+1)%n,shade=clamp(.55+.35*Math.cos(i*TAU/n+1)),band=k===2||k===4||k===6?0xa9a292:0xe4d2a7,c=mix(0x83948d,band,shade);
   m.quad(rings[k-1][i],rings[k-1][j],rings[k][j],rings[k][i],c,mix(c,0xd4c09c,.22));
  }
  const cap:Point=[p.x+.17*p.r,center+p.h+.035,p.z-.12*p.r];
  for(let i=0;i<n;i++)m.tri(rings[rings.length-1][i],rings[rings.length-1][(i+1)%n],cap,0xcac7a4,0xd6cda7,0xe4d7b0);
 }
 // Salt-tolerant small coral flowers and low grass patches, no new
 // hidden obstacles or duplicate trees on the exposed cliff top.
 const random=randomStream();
 for(let i=0;i<670;i++){
  const x=amberCrest.x+(random()*2-1)*amberCrest.rx,z=amberCrest.z+(random()*2-1)*amberCrest.rz,h=.13+.21*random(),a=random()*TAU,r=random();
  if(z<-5.0||!amberCrestBounds(x,z)||height(x,z)<2.1||amberCrestTrailWeight(x,z)>.28||amberCrestRocks.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+.30))continue;
  const dx=Math.cos(a),dz=Math.sin(a),w=.035+.018*r,y=cascadeGround(x,z);
  m.vertex([x-w*dz,cascadeGround(x-w*dz,z+w*dx)-.02,z+w*dx],0x819c57);m.vertex([x+w*dz,cascadeGround(x+w*dz,z-w*dx)-.02,z-w*dx],0xa7ac71);m.vertex([x+.10*dx,y+h,z+.10*dz],0xd4c38a,.07);
  if(r<.23){
   const X=x+.10*dx,Z=z+.10*dz,Y=y+h;
   for(let k=0;k<5;k++){const a=k*TAU/5,b=a+.46; m.tri([X,Y,Z],[X+Math.cos(a)*.075,Y+.025,Z+Math.sin(a)*.075],[X+Math.cos(b)*.075,Y+.038,Z+Math.sin(b)*.075],0xc17c69,0xf0baa0,0xe9a58b,.05);}
  }
 }
 return m;
}
// A wind-swept amber seed bank replaces a former round scrub ball
// with exactly its 20 triangles. Five staggered stalks, small bent
// leaves, two-sided dry heads: a dense silhouette on the same rooted
// footprint. Static like the old shrub, no new wind work or draws.
export function amberSeedBank(m:Mesh,x:number,z:number,phase:number,r:number){
 const straw=mix(0xc3ac6f,0xf2dfa0,r),ochre=mix(0x9c8850,0xc99454,r),stem=0x78914d;
 for(let k=0;k<5;k++){
  const a=phase+k*2.399,dx=Math.cos(a),dz=Math.sin(a),spread=.055+.085*(k%3)/2;
  const X=x+spread*dx,Z=z+spread*dz,Y=cascadeGround(X,Z);
  const height=.44+.24*Math.sin(a+k*2.4)**2,leanX=.095+.028*Math.cos(a),leanZ=.07*Math.sin(a);
  const root=(u:number,v:number):Point=>[u,cascadeGround(u,v)-.023,v];
  const A=root(X-.016*dz,Z+.016*dx),B=root(X+.016*dz,Z-.016*dx);
  const tip:Point=[X+leanX,Math.max(Y+height,cascadeGround(X+leanX,Z+leanZ)+.13),Z+leanZ];
  m.tri(A,B,tip,0x617b48,stem,0xb6b46d);
  const join:Point=[X+leanX*.38,Y+height*.39,Z+leanZ*.38],blade:Point=[join[0]+dx*.105,join[1]+.09,join[2]+dz*.105];
  m.tri(join,blade,[X+leanX*.72,Y+height*.64,Z+leanZ*.72],0x819650,0xd1bb75,0xa7a45e);
  // A pair of narrow diamond faces catches the light on the seed head.
  const H:Point=[tip[0]+.046,tip[1]+.16,tip[2]+.025];
  const edgeL:Point=[tip[0]+.020-.032*dz,tip[1]+.075,tip[2]+.012+.032*dx];
  const edgeR:Point=[tip[0]+.020+.032*dz,tip[1]+.075,tip[2]+.012-.032*dx];
  m.tri(tip,edgeL,H,ochre,straw,0xffe6aa);
  m.tri(tip,H,edgeR,ochre,0xffe6aa,mix(straw,ochre,.28));
 }
}
export function westValleyParts(){
 const parts:{x:number;y:number;z:number;s:number;trunk:Mesh;crown:Mesh;crownY:number}[]=[],m=new Mesh();
 // Broad golden canopies with pale warm trunks. The crown clusters have
 // varied silhouettes, and every trunk is rooted in real terrain.
 for(const [index,p] of westValleyTrees.entries()){
  const trunk=new Mesh(),crown=new Mesh();
  const y=cascadeGround(p.x,p.z),s=p.s,a=index*2.399,dx=Math.cos(a),dz=Math.sin(a);
  const B:Point=[p.x+.12*dx*s,y+1.50*s,p.z+.12*dz*s],T:Point=[p.x+.28*dx*s,y+2.65*s,p.z+.28*dz*s];
  const base=Math.min(y-.20,...Array.from({length:8},(_,i)=>cascadeGround(p.x+Math.cos(i*TAU/8)*p.r,p.z+Math.sin(i*TAU/8)*p.r)-.13));
  trunk.tube([p.x,base,p.z],B,p.r*.86,p.r*.64,0xc3a17a,7,0x806e59);
  trunk.tube(B,T,p.r*.64,p.r*.28,0xc5ab84,7,0x82735d);
  for(let k=0;k<4;k++){
   const v=k*2.399+a,r=k===0?0:.73*s,X=T[0]+Math.cos(v)*r,Z=T[2]+Math.sin(v)*r,Y=T[1]+.27*s-.17*r;
   if(k)trunk.tube(B,[X,Y,Z],.10*s,.048*s,0xbca17b,5,0x887457);
   amberCanopyLobe(crown,X,Y,Z,s,index,k);
  }
  parts.push({x:p.x,y,z:p.z,s,trunk,crown,crownY:T[1]+.27*s});
 }
 const random=randomStream();
 // Local only: dry amber grasses and occasional low warm shrubs.
 for(let i=0;i<2300;i++){
  let x=westValley.x+(random()*2-1)*westValley.rx,z=westValley.z+(random()*2-1)*westValley.rz;const h=.15+.32*random(),a=random()*TAU,r=random();
  if(!westValleyDry(x,z)||Math.max(westValleyTrailWeight(x,z),amberCampWeight(x,z))>.30||westValleyTrees.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+.55))continue;
  // Replant the old grass/seed banks from the new trail corridor on
  // the shoulders; never modify the seeded admission or triangle count.
  const bank=r<.055&&cascadeGround(x,z)>2.2,ridge=amberRidgeProfile(x,z);
  if(ridge&&ridge.distance<(bank?.94:.80)){
   for(let j=0;j<20;j++){
    const angle=a+j*2.399,dist=.70+.075*j,X=x+Math.cos(angle)*dist,Z=z+Math.sin(angle)*dist;
    if((amberRidgeProfile(X,Z)?.distance??2)<(bank?1.14:.96)||!westValleyDry(X,Z)||Math.max(westValleyTrailWeight(X,Z),amberCampWeight(X,Z))>.30||westValleyTrees.some(p=>Math.hypot(X-p.x,Z-p.z)<p.r+.55))continue;
    x=X;z=Z;break;
   }
  }
  const dx=Math.cos(a),dz=Math.sin(a),w=.05+.025*r,y=cascadeGround(x,z);
  if(bank){
   amberSeedBank(m,x,z,a,clamp(.5+.4*Math.sin(x*.72+z*.91)));
  }else{
   // Broad streaks of taller, bent straw mixed with shorter green
   // grass, using the same single blade and seeded base position.
   const swathe=clamp(.51+.30*Math.sin(x*.51+z*.78)+.17*Math.cos(x*.94-z*.65));
   const leanX=.065+.10*dx,leanZ=.09*dz,tipX=x+leanX,tipZ=z+leanZ;
   const blade=h*(.84+.49*swathe)+.035,widen=w*(.98+.24*swathe);
   const root=(X:number,Z:number):Point=>[X,cascadeGround(X,Z)-.025,Z];
   m.vertex(root(x-widen*dz,z+widen*dx),mix(0x68874b,0x929e56,swathe));
   m.vertex(root(x+widen*dz,z-widen*dx),mix(0x94a35c,0xc2b476,swathe));
   m.vertex([tipX,Math.max(y+blade,cascadeGround(tipX,tipZ)+.045),tipZ],mix(0xb6c875,0xe9ce90,swathe),.08);
  }
 }
 return {parts,undergrowth:m};
}
export function westValleyScenery(){
 const m=new Mesh(),{parts,undergrowth}=westValleyParts();
 for(const p of parts){appendGroveMesh(m,p.trunk);appendGroveMesh(m,p.crown);}
 appendGroveMesh(m,undergrowth);return m;
}
function eastRangeTrailWeight(x:number,z:number){
  if(!eastRangeBounds(x,z))return 0;
  let d=99;
  for(const trail of [eastRangeTrail,eastRangeLoop])for(let i=1;i<trail.length;i++){
    const [a,b]=trail[i-1],[X,Z]=trail[i],dx=X-a,dz=Z-b,t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
    d=Math.min(d,Math.hypot(x-a-dx*t,z-b-dz*t));
  }
  return clamp((.91-d)*1.5);
}
function northTerraceTrailWeight(x:number,z:number){
 let d=99;
 for(const trail of [northTerraceTrail,northTerraceLoop])for(let i=1;i<trail.length;i++){
  const [a,b]=trail[i-1],[X,Z]=trail[i],dx=X-a,dz=Z-b,t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
  d=Math.min(d,Math.hypot(x-a-dx*t,z-b-dz*t));
 }
 return clamp((.94-d)*1.6);
}
// A continuous seed-independent exposure field connects the eastern
// meadows and the northern stone terraces. Flowering patches follow
// sheltered hollows while the sunny shoulder has golden sedges.
function highlandFloraField(x:number,z:number){
 const breeze=clamp(.51+.28*Math.sin(x*.48+z*.63)+.21*Math.cos(x*.94-z*.31));
 const shelter=clamp(.50+.29*Math.cos(x*.59-z*.42)+.18*Math.sin(z*.81+x*.27));
 return {breeze,shelter};
}
function northTerraceColor(x:number,z:number,y:number){
 const light=clamp(.55+.22*Math.sin(x*.68+z*.74)+.17*(height(x+.625,z)-y));
 const grit=.5+.4*Math.sin(x*.82-z*1.1)*Math.cos(z*.93+x*.29),slope=Math.hypot(height(x+.625,z)-y,height(x,z+.625)-y);
 const stone=mix(0x7d9695,0xcac1a3,clamp(light*.65+grit*.35));
 const turf=mix(0x78966d,0xc4bc83,clamp(light*.62+grit*.38));
 const rock=clamp((slope-.32)*1.2+.22+.26*Math.sin(y*5.2));
 const land=mix(turf,stone,rock);
 const beach=mix(0xb9a58b,0xe2c893,light);
 const route=northTerraceTrailWeight(x,z);
 let prior=mix(mix(beach,land,clamp(y-.35)),mix(0xd0b789,0xe9d5a5,light),route*.89*clamp(y-.35));
 // Cool sheltered grass and warmer exposed banks form broad irregular
 // strokes on the existing terrain. Fade from shared seams, bare slate
 // and the old path; retain rather than repaint those defining contours.
 const field=highlandFloraField(x,z);
 const local=clamp((x-55.625)/1.8)*clamp((-38.75-z)/1.8)*clamp((y-.85)/.9);
 const meadowMoss=mix(mix(0x5d9272,0xaec481,light),mix(0x90a068,0xd4c184,light),field.breeze);
 const bank=mix(meadowMoss,mix(0x818e80,0xb7b2a0,light),field.shelter*.26);
 prior=mix(prior,bank,local*(1-route)*clamp(1.0-rock)*.84);
 const west=northTerraceWestShelfProfile(x,z);
 if(west&&west.blend>0&&y>.75){
  // The actual new contour is broad mossy slate along the sea cliff,
  // with a softer pale trail. Material changes taper back into the
  // existing standing-stone banks and old routes.
  const layer=.52+.35*Math.sin(y*3.25+x*.51-z*.32);
  const chalk=mix(0x758e8b,0xcac1a1,clamp(.65*light+.35*layer));
  const green=mix(0x588f70,0xb7bf82,light);
  const rock=clamp((slope-.24)*2.1);
  const path=mix(0xb9a687,0xe9d7af,light),weight=clamp((.88-west.distance)*1.7);
  const terrace=mix(mix(green,chalk,rock),path,.91*weight);
  prior=mix(prior,terrace,west.blend*clamp((y-.75)*1.8));
 }
 const c=northTerraceOverlook,q=Math.hypot((x-c.x+.09*(z-c.z))/c.rx,(z-c.z)/c.rz);
 if(q>=1.12||x<64.20||z>=-45.05||y<=.8)return prior;
 let distance=99;for(let i=1;i<northTerraceOverlookTrail.length;i++){const [a,b]=northTerraceOverlookTrail[i-1],[X,Z]=northTerraceOverlookTrail[i],dx=X-a,dz=Z-b,t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));distance=Math.min(distance,Math.hypot(x-a-dx*t,z-b-dz*t));}
 const seam=.52+.35*Math.sin(y*3.1+x*.40-z*.27);
 const moss=mix(0x84a07f,0xb8c497,light),slate=mix(0x728a8f,0xc3b89f,clamp(.65*light+.35*seam));
 const deck=mix(moss,slate,clamp((slope-.24)*2.1));
 const path=mix(0xb9ac91,0xdecda6,light);
 const blend=clamp((1.12-q)/.36)*clamp((x-64.20)/.60)*clamp((-45.05-z)/.48);
 return mix(prior,mix(deck,path,clamp((.69-distance)*1.6)*.66),blend);
}
function extendedRangeColor(x:number,z:number,y:number){
 return northTerraceBounds(x,z)?northTerraceColor(x,z,y):eastRangeColor(x,z,y);
}
function eastRangeColor(x:number,z:number,y:number){
  const light=clamp(.53+.22*Math.sin(x*.84+z*.51)+.23*(height(x+.625,z)-y));
  const grain=.52+.35*Math.cos(x*1.41+z*.77)*Math.sin(z*1.19-x*.34);
  const turf=mix(0x5ca374,0xc0d783,clamp(.70*light+.30*grain));
  const beach=mix(0xb8a587,0xefd39a,light);
  const rock=clamp((Math.hypot(height(x+.625,z)-y,height(x,z+.625)-y)-.54)*1.25);
  const cliff=mix(0x829998,0xcac2a0,clamp(.6*light+.4*grain));
  const trail=eastRangeTrailWeight(x,z)*clamp(y-.35);
  const original=mix(mix(mix(beach,turf,clamp((y-.28)*1.05)),cliff,rock*.85),mix(0xd0b47c,0xf2dfa8,light),trail*.87);
  // A continuous wind-swept upland palette: exposed faces follow the
  // actual slope, deep folds stay cool and higher shoulders dry into
  // warm meadow. Bake these broad contour strokes on the existing
  // lattice, without adding terrain cells, textures or shader work.
  const ease=(v:number)=>{const a=clamp(v);return a*a*(3-2*a);};
  // Fade back into the original causeway and the north-terrace palette
  // before their meeting edges, not at either mesh partition seam.
  const local=ease((x-44.5)/8.5)*ease((z+31.4)/2.6);
  if(local<=0)return original;
  const dx=(height(x+.625,z)-height(x-.625,z))/1.25,dz=(height(x,z+.625)-height(x,z-.625))/1.25;
  const slope=Math.hypot(dx,dz),normal=1/Math.sqrt(1+slope*slope);
  const sun=clamp(.20+.80*normal*(.78+.54*dx-.28*dz));
  // Wind follows the coastal shoulder. Avoid an arbitrary grid/striped
  // field by mixing two differently directed wide bands.
  const swathe=clamp(.50+.28*Math.sin(x*.53+z*.73)+.16*Math.sin(x*1.03-z*.38+.5*Math.cos(z*.54)));
  const sheltered=mix(0x347d65,0x85c56e,clamp(.64*sun+.36*swathe));
  const sunGrass=mix(0x69945b,0xc1bd76,clamp(.70*sun+.30*swathe));
  const dry=ease((y-1.85)/1.85)*(.27+.48*swathe);
  const meadow=mix(sheltered,sunGrass,dry*.83);
  // Tilted, broad slate and limestone beds are visible only where real
  // relief exposes them. Green shoulders remain continuous around the
  // walking path and the drier summit.
  const sediment=clamp(.51+.35*Math.sin(y*2.7+x*.31-z*.25+.28*Math.cos(z*.84))+.10*Math.sin(x*.95+z*.60));
  const rib=mix(mix(0x65818a,0xa0aaa1,sun),mix(0x9ca79c,0xddd0a7,sun),sediment);
  const stone=ease((slope-.44)/.56)*ease((y-.25)/.65);
  const coastSand=mix(0xa6a99a,0xe9ce99,clamp(.71*sun+.29*swathe));
  const land=mix(mix(coastSand,meadow,ease((y-.25)/.88)),rib,stone*.91*(1-trail));
  const road=mix(0xa58e74,0xe5ca96,clamp(.75*sun+.25*swathe));
  return mix(original,mix(land,road,trail*.86),local);
}
export function eastRangeTerrain(){
  const m=new Mesh();
  let last:Point[]=[],colors:number[]=[];
  // Exactly the same .625 lattice and diagonal as terrain(). Start at
  // the old last column, omit only old cells, and close offshore.
  for(let j=0;j<=42;j++){
    const z=-38.125+j*.625,row:Point[]=[],next:number[]=[];
    for(let i=0;i<=26;i++){
      const x=55+i*.625,y=height(x,z);row.push([x,y,z]);next.push(extendedRangeColor(x,z,y));
      if(i&&j&&Math.max(y,last[i][1],last[i-1][1],row[i-1][1])>-.55){m.tri(last[i-1],last[i],row[i],colors[i-1],colors[i],next[i]);m.tri(row[i],row[i-1],last[i-1],next[i],next[i-1],colors[i-1]);}
    }
    last=row;colors=next;
  }
  return m;
}
// Continue the precise terrain lattice north of the old East Range
// mesh. The shared z=-38.125 boundary uses identical vertex heights.
export function northTerraceTerrain(){
 const m=new Mesh();let last:Point[]=[],colors:number[]=[];
 for(let j=0;j<=26;j++){
  const z=-54.375+j*.625,row:Point[]=[],next:number[]=[];
  for(let i=0;i<=26;i++){
   const x=55+i*.625,y=height(x,z);row.push([x,y,z]);next.push(extendedRangeColor(x,z,y));
   if(i&&j&&Math.max(y,last[i][1],last[i-1][1],row[i-1][1])>-.55){
    m.tri(last[i-1],last[i],row[i],colors[i-1],colors[i],next[i]);m.tri(row[i],row[i-1],last[i-1],next[i],next[i-1],colors[i-1]);
   }
  }
  last=row;colors=next;
 }
 return m;
}
export function northTerraceScenery(){
 const m=new Mesh();
 // Stratified eroded slate: irregular tapered polygon rings, layered
 // warm exposed faces and broad cap, not round low-poly boulders.
 for(const p of northTerraceStones){
  const n=7,center=cascadeGround(p.x,p.z,northTerraceStoneHeight)-.20,levels=[0,.23,.27,.54,.58,.82,1],rs=[1,.98,.85,.82,.72,.69,.52],rings:Point[][]=[];
  // Bury stratum feet to the lowest real terrain around each steep
  // footprint. Preserve the existing summit and visible side bands.
  let base=center;
  for(let i=0;i<32;i++){
   const a=TAU*i/32;
   base=Math.min(base,cascadeGround(p.x+Math.cos(a)*p.r,p.z+Math.sin(a)*p.r,northTerraceStoneHeight)-.16);
  }
  const buriedDepth=center-base;
  for(let k=0;k<levels.length;k++){
   const ring:Point[]=[];
   for(let i=0;i<n;i++){
    const a=TAU*i/n+p.seed*.46,r=p.r*rs[k]*(.82+.13*Math.cos(i*2.7+p.seed)+.04*Math.sin(i*3.1+k));
    ring.push([p.x+Math.cos(a)*r+.13*p.r*levels[k],base+(p.h+buriedDepth)*levels[k]+.055*Math.sin(i*1.8+p.seed),p.z+Math.sin(a)*r]);
   }
   rings.push(ring);
  }
  for(let k=1;k<rings.length;k++)for(let i=0;i<n;i++){
   const j=(i+1)%n,shade=clamp(.55+.3*Math.cos(i*TAU/n+1)),band=k===2||k===4?0x9e886e:0xc2b59b;
   const c=mix(0x627d80,band,shade);
   m.quad(rings[k-1][i],rings[k-1][j],rings[k][j],rings[k][i],c,c);
  }
  const cap:Point=[p.x+.13*p.r,center+p.h+.025,p.z];
  for(let i=0;i<n;i++)m.tri(rings[rings.length-1][i],rings[rings.length-1][(i+1)%n],cap,0xaab99b,0xb6c4a0,0xc8c7a2);
 }
 const random=randomStream();
 for(let i=0;i<580;i++){
  const x=northTerraces.x+(random()*2-1)*northTerraces.rx,z=northTerraces.z+(random()*2-1)*northTerraces.rz,h=.15+.22*random(),a=random()*TAU;
  const west=northTerraceWestShelfProfile(x,z);
  if(!northTerraceDry(x,z)||northTerraceTrailWeight(x,z)>.29||west&&west.blend>.08&&west.distance<.86||northTerraceStones.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+.35))continue;
  const {breeze,shelter}=highlandFloraField(x,z),dx=Math.cos(a),dz=Math.sin(a),w=.059+.018*breeze;
  // Single-triangle sedges keep the original seed sites and budget.
  // Sheltered pockets carry blush-coloured seed heads; dry shoulder tips
  // are warm straw. Independently root both sides on the real terrain.
  const bloom=shelter>.58&&Math.sin(a*4+x+z)>.28;
  const foot=mix(0x597c68,0x899362,breeze),body=mix(0x93af82,0xbeb57f,breeze);
  const tip=bloom?mix(0xd6b9c9,0xf2ccdc,shelter):mix(0xb9c79b,0xe2cc9c,breeze);
  const X=x+.12*dx,Z=z+.12*dz,ground=cascadeGround(X,Z),Y=clamp(cascadeGround(x,z)+h,ground+.045,ground+.48);
  m.vertex([x-w*dz,cascadeGround(x-w*dz,z+w*dx)-.025,z+w*dx],foot);
  m.vertex([x+w*dz,cascadeGround(x+w*dz,z-w*dx)-.025,z-w*dx],body);
  m.vertex([X,Y,Z],tip,.08);
 }
 return m;
}
// Wind-bent eastern evergreens have distinct layered crowns with
// warm sunlit needle fans and cool mineral-green undersides. Keep the
// original four rooted obstacles, triangle budget and grass seed.
export function eastRangeTreeParts(){
  const parts:{trunk:Mesh;crown:Mesh}[]=[];
  for(const [index,p] of eastRangeTrees.entries()){
    const trunk=new Mesh(),crown=new Mesh(),y=cascadeGround(p.x,p.z),s=p.s,phase=index*2.399;
    const lean=-.55+.10*Math.sin(phase),bend=.17*Math.cos(phase),bark=0x9f8465,shade=0x5c6358;
    // The two steeper eastern shoulders need a little more height to
    // leave walking headroom below the uphill needle fans.
    const headroom=index>=2?.34:0;
    const point=(u:number,v:number,w:number):Point=>[p.x+u*s,y+v*s,p.z+w*s];
    // The thin root collar is embedded in the triangulated ground;
    // the lower trunk stays inside the same collision cylinder.
    let foot=y-.12;
    for(let i=0;i<24;i++){const a=i*TAU/24;foot=Math.min(foot,cascadeGround(p.x+Math.cos(a)*p.r,p.z+Math.sin(a)*p.r)-.13);}
    const rings=[{v:(foot-y)/s,u:0,w:0,r:p.r*.93},{v:.38,u:.01,w:0,r:p.r*.80},{v:1.45,u:lean*.10,w:bend*.12,r:p.r*.62},{v:2.43+headroom*.45,u:lean*.62,w:bend*.6,r:p.r*.39},{v:3.26+headroom,u:lean,w:bend,r:p.r*.11}];
    let last:Point[]=[];
    for(const [j,l] of rings.entries()){
      const row=Array.from({length:8},(_,k)=>{const a=k*TAU/7,rad=l.r*(1+.035*Math.sin(a*3+phase));return [p.x+l.u*s+Math.cos(a)*rad,y+l.v*s,p.z+l.w*s+Math.sin(a)*rad] as Point;});
      if(j)for(let k=0;k<7;k++){
        const lit=clamp(.57+.30*Math.cos((k+.5)*TAU/7+.60)+.08*Math.sin(phase+k*2.1));
        const col=mix(shade,bark,lit);trunk.quad(last[k],last[k+1],row[k+1],row[k],col,mix(col,bark,.16));
      }
      last=row;
    }
    const fans=[
      {u:lean-.50,v:2.49,w:-.52+ .14*Math.sin(phase),width:1.12,h:.40,d:.80},
      {u:lean+.48,v:2.79,w:.55+.14*Math.cos(phase),width:1.02,h:.42,d:.76},
      {u:lean-.48,v:3.13,w:.20+.17*Math.sin(phase+2),width:1.16,h:.48,d:.83},
      {u:lean+.03,v:3.36,w:bend,width:.77,h:.44,d:.67},
    ];
    for(const [k,f] of fans.entries()){
      const v=f.v+headroom+.085*Math.sin(phase+k*2.1),u=f.u+.09*Math.sin(phase+k),w=f.w;
      if(k<3)trunk.tube(point(lean*(.20+k*.16),1.75+k*.35,bend*.20),point(u,v-.12,w),.104*s,.042*s,bark,6,shade);
      // Same 7×4 tessellation as the old balls. The top-to-bottom
      // flattened silhouette reads as layered wind-sculpted fans.
      const leaf=mix(index%2?0x8eb26c:0x79a76b,0xb6cb83,.18+.21*k),dark=mix(0x35685d,0x53796c,index*.12);
      crown.ball(p.x+u*s,y+v*s,p.z+w*s,f.width*s,f.h*s,f.d*s,leaf,dark,7,4,true);
    }
    parts.push({trunk,crown});
  }
  return parts;
}
export function eastRangeScenery(){
  const m=new Mesh();
  // Preserve the per-tree submission order and let existing static
  // visibility refine the same-sized contiguous mesh.
  for(const {trunk,crown} of eastRangeTreeParts()){appendGroveMesh(m,trunk);appendGroveMesh(m,crown);}
  // Seed independent from mainland, rooted grasses on the extended lattice.
  const random=randomStream();
  for(let i=0;i<760;i++){
    const x=eastRange.x+(random()*2-1)*eastRange.rx,z=eastRange.z+(random()*2-1)*eastRange.rz,h=.15+.25*random(),a=random()*TAU;
    if(x<55.25||!eastRangeDry(x,z)||eastRangeTrailWeight(x,z)>.30||eastRangeTrees.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+.48))continue;
    const root=(X:number,Z:number):Point=>[X,cascadeGround(X,Z)-.025,Z];
    const {breeze,shelter}=highlandFloraField(x,z);
    const foot=mix(0x3e7864,0x78914e,breeze),body=mix(0x76ad70,0xb4bd73,breeze);
    const top=mix(0xb4d69a,0xe3cc91,breeze);
    // Two old blades share an unchanged six-reference budget. In the
    // sheltered bank, reuse one as a low petal fan anchored at the
    // other blade's stem. In exposed patches the pair remains sedges.
    const bloom=shelter>.59&&Math.sin(a*3+x*.7-z*.6)>.20;
    if(bloom){
      const dx=Math.cos(a),dz=Math.sin(a),w=.050;
      const X=x+.065*dx,Z=z+.065*dz,Y=Math.max(cascadeGround(x,z)+h*.72,cascadeGround(X,Z)+.085);
      const petal=.055+.019*shelter;
      const L:Point=[X-petal*dz,Y-.018,Z+petal*dx],R:Point=[X+petal*dz,Y-.018,Z-petal*dx];
      // The meeting midpoint is the stem tip (the bloom extends very
      // slightly down around it), so the small pennant cannot float.
      const shade=mix(0xb293b5,0xd7b5b2,breeze),light=mix(0xe4c3dc,0xf4dc97,breeze);
      m.vertex(root(x-w*dz,z+w*dx),foot);m.vertex(root(x+w*dz,z-w*dx),body);m.vertex([X,Y,Z],body,.09);
      m.vertex(L,shade,.09);m.vertex(R,shade,.09);m.vertex([X+.018*dx,Y+.075,Z+.018*dz],light,.09);
    }else{
      for(let k=0;k<2;k++){
        const t=a+k*2.4,dx=Math.cos(t),dz=Math.sin(t),w=.047+.015*Math.sin(t*7)+.009*breeze;
        const X=x+.09*dx,Z=z+.09*dz,Y=Math.max(cascadeGround(x,z)+h*(k===0?1:.77+.18*breeze), cascadeGround(X,Z)+.045);
        m.vertex(root(x-w*dz,z+w*dx),foot);m.vertex(root(x+w*dz,z-w*dx),body);
        m.vertex([X,Y,Z],top,.09);
      }
    }
  }
  return m;
}
function northMoorTrailWeight(x:number,z:number,rise=true){
 let d=99;
 for(const trail of rise?[northMoorTrail,northMoorReturn,northMoorRiseTrail,northMoorRiseReturn]:[northMoorTrail,northMoorReturn])for(let i=1;i<trail.length;i++){
  const [a,b]=trail[i-1],[X,Z]=trail[i],dx=X-a,dz=Z-b,t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
  d=Math.min(d,Math.hypot(x-a-dx*t,z-b-dz*t));
 }
 return clamp((1.10-d)*1.25);
}
// Wind-heather banks frame the old stone circle. Each colony has a
// small ground tint and a group of upright flower spikes, not a random
// scatter of single blossoms. Keep the two footpaths unaltered.
export const northHeatherBanks=[
 {x:-29.5,z:-51.1,s:.74},{x:-29.45,z:-53.4,s:.86},
 {x:-29.8,z:-54.65,s:1.04},{x:-29.75,z:-56.0,s:.82},
 {x:-30.4,z:-57.6,s:.97},{x:-31.6,z:-58.8,s:1.16},
 {x:-30.4,z:-60.1,s:.86},{x:-29.8,z:-61.5,s:.76},
 {x:-27.8,z:-62.9,s:.68},{x:-24.7,z:-62.6,s:.76},
 {x:-22.45,z:-61.3,s:.71},{x:-20.75,z:-59.0,s:.70},
 {x:-20.75,z:-55.5,s:.64},{x:-24.8,z:-54.45,s:.78},
 {x:-31.4,z:-54.2,s:.88},{x:-32.1,z:-56.6,s:1.0},
 // High windward banks frame the lookout without obstructing its horizon.
 {x:-35.6,z:-54.8,s:.94},{x:-35.9,z:-56.6,s:1.04},
 {x:-35.4,z:-58.3,s:.92},{x:-33.9,z:-59.8,s:.97},{x:-31.5,z:-60.3,s:.74},
];
function northMoorColor(x:number,z:number,y:number){
 const n=clamp(.53+.21*Math.sin(x*.71+z*.44)+.12*Math.cos(x*1.25-z*.75));
 const turf=mix(0x779987,0xb5bd8c,n),shore=mix(0x8eaaab,0xcac1a0,n);
 // Violet heather grows in painterly banks, separated by a pale slate
 // route; its low foliage leaves the wide northern sky unobstructed.
 const heath=clamp((Math.sin(x*.53+z*.68)+Math.sin(z*1.2-x*.62)-.30)*.57);
 const bank=northHeatherBanks.reduce((v,p)=>Math.max(v,clamp((1.28-Math.hypot((x-p.x)/p.s,(z-p.z)/(p.s*.86)))*1.25)),0);
 let moss=mix(mix(turf,mix(0x849184,0xb497a9,n),heath*.86),mix(0x87928a,0xb497b2,n),bank*.62);
 const rise=northMoorRiseInfluence(x,z);
 // The exposed high shoulder is sun-warmed grass with pockets of
 // purple heather, backed by cool slate where the real slope steepens.
 moss=mix(moss,mix(0x79a47b,0xc8cc81,n),rise*.61*(1-heath*.38)*(1-bank*.55));
 const slope=clamp((Math.hypot(height(x+.625,z)-y,height(x,z+.625)-y)-.37)*1.35);
 const slate=mix(0x566d79,0xa9b8ae,n*.62+.25*Math.sin(y*4));
 const trail=mix(0xb7b9a2,0xd4cbb2,n),oldPath=northMoorTrailWeight(x,z,false),allPath=northMoorTrailWeight(x,z);
 const trailColor=mix(trail,mix(0xb5ab8e,0xdccda7,n),clamp(allPath-oldPath)*.83);
 return mix(mix(mix(shore,moss,clamp((y-.35)*1.3)),slate,slope*.90),trailColor,allPath*.92*clamp(y-.35));
}
// Exact continuation of the old north mesh lattice. One shared row
// at z=-55 prevents cracks and overlapping surfaces.
export function northMoorTerrain(){
 const m=new Mesh();let last:Point[]=[],colors:number[]=[];
 for(let j=0;j<=22;j++){
  const z=-68.75+j*.625,row:Point[]=[],next:number[]=[];
  for(let i=0;i<=42;i++){
   const x=-41.25+i*.625,y=height(x,z);row.push([x,y,z]);next.push(northMoorColor(x,z,y));
   if(i&&j&&Math.max(y,last[i][1],last[i-1][1],row[i-1][1])>-.55){m.tri(last[i-1],last[i],row[i],colors[i-1],colors[i],next[i]);m.tri(row[i],row[i-1],last[i-1],next[i],next[i-1],colors[i-1]);}
  }
  last=row;colors=next;
 }
 return m;
}
export function northMoorStoneCircle(){
 const m=new Mesh();
 // Each weathered stele faces the walkable courtyard, with its own
 // chipped shoulder profile. The original circular obstacle envelopes,
 // base heights and upper silhouette budget are retained.
 for(const p of [...northMoorStones,{...northMoorSign,h:1.28,seed:6}]){
  const n=8,a=p.seed===6?-Math.PI/2:Math.atan2(northMoorCircle.z-p.z,northMoorCircle.x-p.x)-Math.PI/2;
  const rx=p.r*(.87+.02*Math.sin(p.seed*1.7)),rz=p.r*(.50+.035*Math.cos(p.seed*1.3)),y0=cascadeGround(p.x,p.z);let base=y0;
  for(let i=0;i<32;i++){const a=i*TAU/32;base=Math.min(base,cascadeGround(p.x+Math.cos(a)*p.r,p.z+Math.sin(a)*p.r)-.16);}
  const lean=.08*Math.sin(p.seed*1.3),angle=(i:number)=>i*TAU/n+Math.PI/8;
  const ring=(level:number,scale:number,row:number):Point[]=>Array.from({length:n},(_,i)=>{
   const v=angle(i),chip=Math.sin(i*2.7+p.seed*1.9),fracture=.055*Math.sin(i*1.7+p.seed);
   const detail=row<2?1+.022*chip:1+.08*chip+fracture;
   const u=Math.cos(v)*rx*scale*detail,w=Math.sin(v)*rz*scale*detail;
   const tilt=.095*p.r*level*Math.cos(v+p.seed*.8),heightOffset=row===0?0:row===1?.018*chip:row===2?.085*chip-.17*(1+Math.sin(v+p.seed)):Math.min(.045,.033*chip)-.24*(.5+.5*Math.sin(v+p.seed));
   return [p.x+(u+lean*p.r*level)*Math.cos(a)-w*Math.sin(a),base+(y0+p.h-base)*level+heightOffset,p.z+(u+lean*p.r*level)*Math.sin(a)+w*Math.cos(a)+tilt];
  });
  const rings=[ring(0,1.05,0),ring(.13,1,1),ring(.82,.92,2),ring(1,.59,3)];
  // Per-face material steps give the broken lower foot, broad face and
  // upper bevel distinct stone planes, instead of a uniform pastel tube.
  for(let k=1;k<rings.length;k++)for(let i=0;i<n;i++){
   const j=(i+1)%n,light=clamp(.53+.33*Math.cos((i+.5)*TAU/n+a)+.09*Math.sin(i*2.7+p.seed));
   const stone=mix(0x3c5965,0x939e90,light),patina=clamp(.30+.42*Math.cos(i*1.9+p.seed*1.1));
   const moss=mix(stone,0x476c55,.30+.47*patina),rock=mix(stone,0xc0ad86,.12+.25*patina);
   const lower=k===1?moss:k===2?mix(stone,moss,.32):mix(stone,0x6c8b87,.25);
   const upper=k===1?mix(stone,moss,.44):k===2?rock:mix(rock,0xc5c8ae,.25);
   const A=rings[k-1][i],B=rings[k-1][j],C=rings[k][j],D=rings[k][i];
   m.tri(A,B,C,lower,mix(lower,stone,.15),upper);m.tri(C,D,A,upper,mix(upper,stone,.12),lower);
  }
  const cap:Point=[p.x+lean*p.r*Math.cos(a),y0+p.h+.02,p.z+lean*p.r*Math.sin(a)];
  for(let i=0;i<n;i++)m.tri(rings[3][i],rings[3][(i+1)%n],cap,mix(0x819c90,0xc3b9a0,.45+.25*Math.sin(i*1.6+p.seed)),0xb0bba9,0xcac8af);
  // A contoured mineral lozenge on the actual triangulated inward face.
  // Its ridge and dark base share the previous four triangles and do not
  // imply a new interactive pickup.
  const [A,B,C,D]=[rings[1][1],rings[1][2],rings[2][2],rings[2][1]],mx=(A[0]+B[0]+C[0]+D[0])*.25-p.x,mz=(A[2]+B[2]+C[2]+D[2])*.25-p.z,len=Math.hypot(mx,mz)||1;
  const face=(u:number,v:number):Point=>{
   const sample=(k:number)=>u>=v?A[k]*(1-u)+B[k]*(u-v)+C[k]*v:A[k]*(1-v)+D[k]*(v-u)+C[k]*u;
   return [sample(0)+.06*mx/len,sample(1),sample(2)+.06*mz/len];
  };
  const c0=face(.34,.34),c1=face(.91,.46),c2=face(.68,.68),c3=face(.09,.56),g=face(.51,.51);
  m.tri(c0,c1,g,0x41696a,0x68b4ab,0xd5e4cc);m.tri(c1,c2,g,0x68b4ab,0xb9cbb3,0xd5e4cc);
  m.tri(c2,c3,g,0xb9cbb3,0x527f89,0xd5e4cc);m.tri(c3,c0,g,0x527f89,0x41696a,0xd5e4cc);
 }
 // The 28 original low paving segments are now individual irregular
 // trapezoidal stones, with tiny angled joints. Every corner continues
 // to conform to actual terrain, and the courtyard remains walkable.
 const {x,z,r}=northMoorCircle;
 const at=(d:number,a:number):Point=>[x+Math.cos(a)*d,cascadeGround(x+Math.cos(a)*d,z+Math.sin(a)*d)+.065,z+Math.sin(a)*d];
 for(let i=0;i<28;i++){
  const a=i*TAU/28+.018,b=(i+1)*TAU/28-.018,shift=.014*Math.sin(i*1.8);
  const A=at(r*(.82+.025*Math.sin(i*2.1)),a+shift),B=at(r*(.985+.014*Math.sin(i*1.7)),a),C=at(r*(.985+.014*Math.cos(i*1.3)),b),D=at(r*(.82+.025*Math.cos(i*1.6)),b-shift);
  const c=mix(0x4d7275,0x9aa494,.5+.36*Math.sin(i*2.7)),edge=mix(c,0x3e6069,.32),top=mix(c,0xb8bb9f,.24);
  m.tri(A,B,C,edge,c,top);m.tri(C,D,A,top,c,edge);
 }
 const midpoint=(a:Point,b:Point):Point=>{const X=(a[0]+b[0])*.5,Z=(a[2]+b[2])*.5;return [X,cascadeGround(X,Z)+.065,Z];};
 const floorTri=(a:Point,b:Point,c:Point,A:number,B:number,C:number)=>{
  const ab=midpoint(a,b),bc=midpoint(b,c),ca=midpoint(c,a),AB=mix(A,B,.5),BC=mix(B,C,.5),CA=mix(C,A,.5);
  m.tri(a,ab,ca,A,AB,CA);m.tri(ab,b,bc,AB,B,BC);m.tri(ca,bc,c,CA,BC,C);m.tri(ab,bc,ca,AB,BC,CA);
 };
 // The original subdivided wind compass now has alternating turquoise
 // stone and warm weathered metal-colored mineral, not a glowing marker.
 const center=at(0,0);for(let i=0;i<8;i++){
  const a=i*TAU/8,outer=i%2===0?1.18:.78,c=i%2===0?0xc7b68b:0x9abdb0;
  floorTri(center,at(outer,a),at(.38,a+Math.PI/8),0x92b5aa,c,0x657f86);
  floorTri(center,at(.38,a-Math.PI/8),at(outer,a),0x92b5aa,0x657f86,c);
 }
 return m;
}
export function northMoorFlora(){
 const m=new Mesh(),random=randomStream();
 for(let i=0;i<1150;i++){
  const x=northMoor.x+(random()*2-1)*northMoor.rx,z=northMoor.z+(random()*2-1)*northMoor.rz,a=random()*TAU,r=random();
  if(z>-47.0||!northMoorDry(x,z)||northMoorTrailWeight(x,z)>.25||Math.hypot(x-northMoorCircle.x,z-northMoorCircle.z)<northMoorCircle.r+.4||northMoorObstacles.some(([X,Z,R])=>Math.hypot(x-X,z-Z)<R+.22))continue;
  const dx=Math.cos(a),dz=Math.sin(a),w=.038+.021*r,y=cascadeGround(x,z);
  const heath=Math.sin(x*.53+z*.68)+Math.sin(z*1.2-x*.62)>.35;
  const h=.14+.25*r,top=heath?0xaab99e:0xd9d3ae;
  m.vertex([x-w*dz,cascadeGround(x-w*dz,z+w*dx)-.026,z+w*dx],0x758e83);m.vertex([x+w*dz,cascadeGround(x+w*dz,z-w*dx)-.026,z-w*dx],0x9cae92);m.vertex([x+.12*dx,y+h,z+.12*dz],top,.08);
  if(heath&&r<.65){
   // Heather: clustered, low lavender bells, not scattered speckles.
   const X=x+.12*dx,Y=y+h,Z=z+.12*dz;
   for(let j=0;j<3;j++){
    const u=j*TAU/3+a,xx=X+.052*Math.cos(u),zz=Z+.052*Math.sin(u),v=.044;
    m.tri([xx-v*Math.sin(u),Y-.035,zz+v*Math.cos(u)],[xx+v*Math.sin(u),Y-.035,zz-v*Math.cos(u)],[X,Y+.073,Z],0x91819b,0xc7a3c7,0xe7d2d7,.08);
   }
  }
 }
 return m;
}
// Raised flower spikes above spreading green foliage, all rooted in
// the real triangulated ground. Rock plates are embedded and below step
// height, so they remain scenery rather than invisible new obstacles.
export function northMoorHeatherBanks(){
 const m=new Mesh();
 for(let k=0;k<northHeatherBanks.length;k++){
  const p=northHeatherBanks[k],a=k*2.399;
  for(let i=0;i<8;i++){
   const b=a+i*2.399,r=p.s*(i===0?0:.32+.24*(i%3)/2),x=p.x+Math.cos(b)*r,z=p.z+Math.sin(b)*r*.83;
   const floor=cascadeGround(x,z),h=(.28+.17*(1-i/9)+.06*Math.sin(b*2))*p.s;
   if(!northMoorDry(x,z)||northMoorTrailWeight(x,z)>.14||northMoorObstacles.some(([X,Z,R])=>Math.hypot(x-X,z-Z)<R+.34)||Math.hypot(x-northMoorCircle.x,z-northMoorCircle.z)<northMoorCircle.r+.34)continue;
   // Root both edges independently on the triangulated terrain. The
   // windward rise is steep enough that a center-only plant base
   // otherwise buries one side or leaves its upwind blade floating.
   const windward=x<-28.40&&x>-37.2&&z<-50&&z>-63.4;
   const root=(X:number,Z:number):Point=>[X,(windward?cascadeGround(X,Z):floor)-.025,Z];
   const bell=(X:number,Y:number,Z:number):Point=>{
    if(!windward)return [X,Y,Z];
    const ground=cascadeGround(X,Z);
    return [X,Math.max(ground+.012,Math.min(ground+.615,Y)),Z];
   };
   const leaf=(j:number)=>{
    const u=b+j*TAU/3,dx=Math.cos(u),dz=Math.sin(u),w=.038*p.s,X=x+dx*.22*p.s,Z=z+dz*.22*p.s;
    m.tri(root(x-w*dz,z+w*dx),root(x+w*dz,z-w*dx),[X,cascadeGround(X,Z)+.08+.085*p.s,Z],0x526d61,0x829783,0xb6bba0,.025);
   };
   for(let j=0;j<3;j++)leaf(j);
   // Every stem leans with the same prevailing wind. Triangular leaf
   // and three bell tiers alternate sides for a volumetric flowerhead.
   const leanX=.15*p.s,leanZ=-.05*p.s,w=.019*p.s,topY=(windward?cascadeGround(x+leanX,z+leanZ):floor)+h;
   m.tri(root(x-w,z),root(x+w,z),[x+leanX,topY,z+leanZ],0x536d61,0x789481,0xa7ba9b,.05);
   for(let j=0;j<3;j++){
    const t=.51+j*.20,u=b+j*2.1,X=x+leanX*t,Z=z+leanZ*t,Y=floor+(topY-floor)*t;
    const width=(.082-j*.016)*p.s,dy=.085*p.s,dx=Math.cos(u)*width,dz=Math.sin(u)*width;
    const dark=k%4===0?0x907ba0:0xa0719e,light=k%4===0?0xd4c0dc:0xe6b8cf;
    m.tri(bell(X-dz,Y-dy*.31,Z+dx),bell(X+dz,Y-dy*.31,Z-dx),bell(X+dx*.7,Y+dy,Z+dz*.7),dark,light,0xf0d4dd,.06);
    m.tri(bell(X+dx,Y-dy*.25,Z+dz),bell(X-dx,Y-dy*.25,Z-dz),bell(X-dz*.72,Y+dy,Z+dx*.72),dark,mix(dark,light,.7),light,.06);
   }
  }
 }
 // Short, wind-eroded slate strata, offset along the natural hill.
 const plates=[[-32.0,-51.7,.58,.35,.17],[-34.2,-54.10,.88,.40,.22],[-34.25,-59.15,.93,.48,.27],[-31.8,-60.65,.84,.42,.20],[-28.8,-63.2,.54,.34,.15],[-21.45,-61.1,.56,.27,.15],[-21.0,-56.9,.45,.25,.13]];
 for(let k=0;k<plates.length;k++){
  const [x,z,rx,rz,h]=plates[k],n=7,a=-.40+Math.sin(k*2)*.27;
  const point=(i:number,l:number,scale:number):Point=>{const b=i*TAU/n,shape=1+.09*Math.sin(i*3.1+k),X=Math.cos(b)*rx*scale*shape,Z=Math.sin(b)*rz*scale*shape;
   const wx=x+X*Math.cos(a)-Z*Math.sin(a)+l*.085,wz=z+X*Math.sin(a)+Z*Math.cos(a);return [wx,cascadeGround(wx,wz)-.055+l*h,wz];};
  const rings=[Array.from({length:n},(_,i)=>point(i,0,1.04)),Array.from({length:n},(_,i)=>point(i,.48,1)),Array.from({length:n},(_,i)=>point(i,1,.75))];
  for(let i=0;i<n;i++){
   const j=(i+1)%n,t=.5+.36*Math.cos(i*TAU/n+a),lower=mix(0x4f706b,0x869b89,t),upper=mix(0x6d8290,0xb9c0b3,t);
   m.quad(rings[0][i],rings[0][j],rings[1][j],rings[1][i],lower,0x84968e);
   m.quad(rings[1][i],rings[1][j],rings[2][j],rings[2][i],upper,mix(upper,0xb4bdaf,.3));
   m.tri(rings[2][i],rings[2][j],[x+.085,cascadeGround(x+.085,z)+h-.055,z],upper,0xb5bfb1,0xa2b4a7);
  }
 }
 return m;
}
// A true slope-facing daylight term from the terrain lattice, baked once
// rather than evaluated in the renderer. The flat reference is zero; the
// actual sunward slope is brighter than the opposing slope, while soft
// ambient fill prevents a steep hill from clipping into the same flat
// dark-blue colour. Same fixed sun direction as the sky/sea shader.
export function terrainNormalLight(dx:number,dz:number){
  const sun=(.564*dx+.785-.282*dz)/Math.hypot(dx,1,dz);
  return .52*(sun-.785)+.20*Math.max(0,sun-.785);
}
export function terrain() {
  const m = new Mesh(),
    random = randomStream();
  // Bake broad cast shadows and warm patches of sun into the ground.
  const shade = new Float32Array(177 * 177);
  const occlusion=bakeTerrainContact(obstacles);
  // The terrain has no bending vertices. Its negative weight encodes
  // daylight-only contact shading; positive wind weights retain their
  // original meaning and static culling still sees maximum wind zero.
  const contactWeight=(i:number,j:number)=>{const a=occlusion[j*177+i];return a?-a:0;};
  for (const [x, z, r] of obstacles.filter(p => !shrinePosts.includes(p) && p !== stationPost && !nookObstacles.includes(p) && !signObstacles.includes(p) && !grottoObstacles.includes(p) && p !== headlandObstacle && !eastCoveObstacles.includes(p) && !elderGroveObstacles.includes(p) && !hubObstacles.includes(p) && !hubInnObstacles.includes(p) && !wayfarerObstacles.includes(p) && !coastWindowObstacles.includes(p) && !coastTerraceObstacles.includes(p) && !northArchObstacles.includes(p) && !satelliteObstacles.includes(p) && !puzzleObstacles.includes(p) && !trialPosts.includes(p) && !observationPoleObstacles.includes(p) && !travelObstacles.includes(p) && !dryCreekObstacles.includes(p) && !southHollowObstacles.includes(p) && !forestObstacles.includes(p) && !forestWindFlowerObstacles.includes(p) && !coastalPineObstacles.includes(p) && !limestoneNeedleObstacles.includes(p) && !seaRoseObstacles.includes(p) && !glenMushroomObstacles.includes(p) && !eastRangeObstacles.includes(p) && !northTerraceObstacles.includes(p) && !westValleyObstacles.includes(p) && !amberCampObstacles.includes(p) && !amberCrestObstacles.includes(p) && !northMoorObstacles.includes(p))) {
    const tree = r < 1,
      w = tree ? r * 8 : r * 1.6;
    for (let i = 0; i < 177; i++) {
      const dx = i * 0.625 - 55 - x - w * 0.42;
      if (Math.abs(dx) > w * 1.4) continue;
      for (let j = 0; j < 177; j++) {
        const dz = j * 0.625 - 55 - z + w * 0.27;
        const k = j * 177 + i;
        shade[k] = Math.max(
          shade[k],
          clamp(2.2 - (2 * (dx * dx * 0.69 + dz * dz)) / (w * w) + random() * 0.42),
        );
      }
    }
  }
  // Sample the real .625m lattice and its one-cell margin exactly once.
  // Reuse it for positions and central differences, not four extra
  // terrain evaluations per emitted vertex. The authored height and
  // triangle topology are untouched.
  const lattice=new Float64Array(179*179);
  for(let j=0;j<179;j++)for(let i=0;i<179;i++)lattice[j*179+i]=height((i-1)*.625-55,(j-1)*.625-55);
  let last: Point[] = [],
    colors: number[] = [];
  for (let j = 0; j <= 176; j++) {
    const z = j * 0.625 - 55,
      row: Point[] = [],
      c: number[] = [];
    for (let i = 0; i <= 176; i++) {
      const x = i * 0.625 - 55,k=(j+1)*179+i+1,
        y = lattice[k];
      row.push([x, y, z]);
      // Retain original shore/sand and regional seam colours. On the
      // grassy mainland, normalize the actual two-axis slope before
      // taking the shared warm sun direction. Broad baked pools, tree
      // contacts and seeded daylight variation remain exactly authored.
      const inland=clamp((y-.90)/1.20)*(1-clamp((islandRadius(x,z)-43.5)/4.3));
      const slope=inland>0?terrainNormalLight((lattice[k+1]-lattice[k-1])/1.25,(lattice[k+179]-lattice[k-179])/1.25):0;
      const legacy=inland<1?.66*(height(x+1,z)-y):0;
      const light = clamp(
        0.5 +
          0.18 * Math.sin(x * 0.65 + z * 0.5) +
          0.19 * Math.sin(z * 0.7 - x * 0.17) +
          0.09 * Math.cos(x * 2 + z) +
          0.14 * random() +
          legacy*(1-inland)+slope*inland,
      );
      const trail = Math.max(lookoutTrail(x, z), ridgeTrail(x, z), ruinTrail(x,z), shrineTrail(x,z), stationTrail(x,z), nookTrail(x,z), windTrailWeight(x,z), grottoTrail(x,z), headlandTrailWeight(x,z), cascadeTrailWeight(x,z), eastCoveTrailWeight(x,z), tidalCoveTrailWeight(x,z), flowerHollowTrailWeight(x,z), southHollowTrailWeight(x,z), springTrailWeight(x,z), eastMeadowTrailWeight(x,z), eastCoastLinkWeight(x,z), elderGroveTrailWeight(x,z), forestTrailWeight(x,z), forestLinkTrailWeight(x,z), seaRoseWeight(x,z), coastalPineTrailWeight(x,z), sandstoneSpurTrailWeight(x,z), windstoneTrailWeight(x,z), saddleTrailWeight(x,z), hubTrailWeight(x,z), hubInnTrailWeight(x,z), wayfarerTrailWeight(x,z), cottageTrailWeight(x,z), coveLinkTrailWeight(x,z), limestoneNeedleTrailWeight(x,z), northHeathTrailWeight(x,z), northCapeTrailWeight(x,z), coastRavineTrailWeight(x,z), coastTerraceTrailWeight(x,z), northArchTrailWeight(x,z), northMoorBounds(x,z)?northMoorTrailWeight(x,z):0, puzzleTrailWeight(x,z), trialTrailWeight(x,z), observationTrailWeight(x,z), clamp(
        (1.53 + 0.35 * Math.cos(z * 0.32) - Math.abs(x - pathX(z))) * 2 + random() * 0.45,
      ));
      const green = mix(0x43ac77, 0xc0df55, light);
      let col = mix(green, mix(0xe4b877, 0xffe6a8, 0.65 * light + random() * 0.3), trail);
      const arena=sentryMeadowWeight(x,z),approach=sentryApproachWeight(x,z);
      if(arena>0)col=mix(col,mix(0x82aa66,0xc0d194,light),arena*.83);
      if(approach>0)col=mix(col,mix(0xbda381,0xe1cf99,light),approach*.55);
      const combatField=combatTrialMeadowWeight(x,z);
      if(combatField>0)col=mix(col,mix(0x84a763,0xc4d29e,light),combatField*.52);
      const ridge=cottageRidgeLift(x,z);
      if(ridge>0){
        const exposure=clamp(Math.abs(height(x+.65,z)-y)*1.8-0.18)*clamp((x-cottageRidge.x)*.44);
        col=mix(col,mix(0xb4a785,0xd4c09a,light),exposure*.66*(1-trail));
      }
      const bank=ruinApproachLift(x,z);
      if(bank>0)col=mix(col,mix(0xa6b29a,0xd3c79c,light),clamp(bank*.28)*(.45+.35*trail));
      const creek=dryCreekProfile(x,z);
      if(creek.bed>0||creek.bank>0){
        const pebble=.5+.5*Math.sin(x*3.1+z*2.4)*Math.cos(z*3.7-x*.43);
        const strata=.5+.5*Math.sin(z*1.85-x*.33+.24*Math.cos(x*1.4));
        // Silt bars carry a dry ochre cast with mineral-grey patches.
        // The existing dry-soil palette class enables its own gravel
        // treatment automatically; no new shader or fragment pass.
        const silt=mix(0xb39973,0xe6d0a6,clamp(.36*light+.39*pebble+.25*strata));
        const minerals=mix(0x9e9b86,0xcac1ab,clamp(.50*light+.50*strata));
        const rock=mix(silt,minerals,clamp((strata-.36)*1.13)*(.35+.30*pebble));
        const bank=mix(0x809383,0xbcb490,clamp(.50*light+.50*strata));
        col=mix(col,bank,clamp(creek.bank*.68)*(1-creek.bed));
        col=mix(col,rock,clamp(creek.bed*1.65));
      }
      const meadowLift=highlandSaddleLift(x,z);
      if(meadowLift>0){
        // Broad, irregular swathes of moss and windlit turf follow the
        // actual two rolling shoulders. Keep the existing graded roads
        // readable as warm worn earth rather than blue bald slopes.
        const cover=clamp(meadowLift*1.05),saddlePath=saddleTrailWeight(x,z);
        const sweep=.5+.5*Math.sin(x*.77+z*.48+.48*Math.sin(z*.61))*Math.cos(z*.80-x*.34);
        const sun=clamp(.50+.20*Math.sin(x*.62+z*.35)+.16*Math.sin(z*.71-x*.2)+.18*light);
        const ridgeGreen=mix(0x387f4d,0xc4d979,clamp(.64*sun+.36*sweep));
        col=mix(col,ridgeGreen,cover*.92*(1-saddlePath));
        const roadEarth=mix(0xaf9671,0xe3caa0,clamp(.63*sun+.37*sweep));
        col=mix(col,roadEarth,cover*clamp(saddlePath*1.25));
        const rock=saddleRockWeight(x,z);
        const band=.5+.5*Math.sin(y*3.4+x*.32-z*.16+.32*Math.sin(x*.83));
        const stratum=mix(0x657f74,0xc9bb91,clamp(.36*sun+.64*band));
        col=mix(col,stratum,rock*.85);
      }
      const spurRock=sandstoneSpurRock(x,z);
      if(spurRock>0){const seam=.5+.5*Math.sin(y*2.35+x*.31+z*.14);const band=mix(0x768e91,0xc0ad8e,light*.36+seam*.64);col=mix(col,band,spurRock*.98);}
      const pine=coastalPineShade(x,z);
      if(pine>0){
        const dapple=.5+.5*Math.sin(x*1.9+z*.87)*Math.cos(z*2.1);
        const floor=mix(0x739b76,0xb5c78b,clamp(.62*light+.38*dapple));
        col=mix(col,floor,pine*.62*(1-trail));
        col=mix(col,0x467c6a,pine*.32);
      }
      const seaRest=seaRoseWeight(x,z);
      if(seaRest>0){
        const grain=.52+.36*Math.sin(x*2.9-z*1.7)*Math.sin(z*1.9);
        col=mix(col,mix(0x9ca78a,0xd4c7a2,clamp(grain)),seaRest*.86);
      }
      const glade=forestGladeWeight(x,z);
      if(glade>0){const moss=mix(0x709a73,0xa5ad79,clamp(.54+.24*Math.sin(x*2.2+z)+.19*Math.cos(z*2.7-x*.5)));col=mix(col,moss,glade*.64);}
      const link=forestLinkTrailWeight(x,z);
      if(link>0){
        const dapple=.5+.5*Math.sin(x*3.4+z*.91)*Math.cos(z*2.7-x*.4);
        col=mix(col,mix(0x8e9b7c,0xd3c59a,clamp(.51*light+.49*dapple)),link*.91);
      }
      const woodland=forestShade(x,z);
      if(woodland>0){
        const floor=mix(0x487a51,0x9bbd60,clamp(.63*light+.37*Math.sin(x*.67+z*.91)**2));
        col=mix(col,floor,woodland*.76*(1-trail));
        // Warm soil glimpses survive under cool dense moss; do not
        // darken the actual footpath as heavily as the forest floor.
        col=mix(col,0x2d6758,woodland*(.46-.18*trail));
        // Beneath the same canopy, low ochre drifts and dark humus
        // alternate with moss. The existing walking lines and flower
        // clearing keep their prior palette (no retreat of the path).
        const litter=forestLeafBed(x,z,woodland)*(1-trail)*(1-glade*.70);
        const humus=mix(0x574b3e,0x9b885a,light);
        col=mix(col,humus,litter*.96);
        col=mix(col,mix(0x36644e,0x6a975c,light),woodland*.23*(1-litter)*(1-trail));
      }
      const groveShade=elderGroveShade(x,z);
      if(groveShade>0)col=mix(col,0x517f59,groveShade*.55);
      const bloom=flowerHollowBloom(x,z),flowerBank=flowerHollowBankWeight(x,z);
      if(flowerBank>0){
        const dapple=.5+.5*Math.sin(x*1.26+z*.77)*Math.cos(z*1.47-x*.51);
        const grassy=mix(0x388b51,0xa6c977,clamp(.65*light+.35*dapple));
        col=mix(col,grassy,flowerBank*.90*(1-trail));
        // The inside of the bowl is richer moss-green; light grassy
        // shoulders and the old warm trail stay clearly distinguishable.
        col=mix(col,0x6da664,bloom*.15*(1-trail));
      }
      const spring=springProfile(x,z);
      if(spring.weight>0){
        const pebble=.5+.5*Math.sin(x*3.8+z*2.7)*Math.cos(z*4.2-x*.35);
        const wet=clamp((spring.level+.25-y)*2.0);
        const bank=mix(0x819d81,0xd0bc92,clamp(.65*light+.35*pebble));
        const silt=mix(0x859e88,0xb7bc9a,pebble);
        col=mix(col,mix(bank,silt,wet),spring.weight*.88);
      }
      const meadow=eastMeadowProfile(x,z);
      if(meadow.base>0||meadow.upper>0){
        const veins=.5+.5*Math.sin(z*1.35+x*.52)*Math.cos(x*1.21-z*.42);
        const herbs=mix(0x84b267,0xded78d,clamp(.65*light+.35*veins));
        col=mix(col,herbs,clamp(meadow.base*.68+meadow.upper*.58)*(1-trail));
      }
      const hollow=southHollowProfile(x,z);
      if(hollow.floor>0){
        const shade=.5+.5*Math.sin(x*1.15+z*.5)*Math.cos(z*1.23);
        const sandgrass=mix(0x87b680,0xcbd6a4,clamp(.65*light+.35*shade));
        col=mix(col,sandgrass,clamp(hollow.floor*1.9)*(1-trail));
      }
      const hollowRock=southHollowRockWeight(x,z);
      if(hollowRock>0){
        const seam=.5+.5*Math.sin(y*4.2+x*.3-z*.16);
        // Visible warm limestone weathering on the flanks, leaving
        // the crests green. Same mesh and grass rejection threshold.
        const layer=mix(0x7d9492,0xd8c6a2,clamp(.47*light+.53*seam));
        col=mix(col,layer,clamp(hollowRock*1.70));
      }
      const heath=northHeathWeight(x,z);
      if(heath>0){
        const bloom=heathBloomWeight(x,z);
        col=mix(col,mix(0x719b78,0xb4bf82,light),heath*.52*(1-trail));
        col=mix(col,mix(0x8c8a9c,0xc0adbd,light),bloom*.69);
      }
      const silver=silvergrassWeight(x,z);
      if(silver>0){
        // Banded rusty-green soil and sunlit straw sweep across the
        // open hillside instead of painting a flat or hard-edged patch.
        const sweep=.5+.5*Math.sin(x*.92+z*1.35+.32*Math.sin(x*1.8));
        const straw=mix(0x9d9250,0xe9cc75,clamp(.65*light+.35*sweep));
        col=mix(col,straw,.89*silver*(1-trail));
      }
      const moss=glenMossWeight(x,z);
      if(moss>0){
        const fern=mix(0x6a9372,0xa9bf83,light);col=mix(col,fern,moss*.86*(1-trail));
        // Unlike a mature tree, a small mushroom cap has a compact
        // deterministic shadow. Do not consume the old terrain RNG.
        let capShade=0;
        for(const p of glenMushrooms)capShade=Math.max(capShade,clamp((1.12-Math.hypot(x-p.x-.2*p.w,z-p.z+.12*p.w)/p.w)/.72)*.25);
        col=mix(col,0x537863,capShade);
      }
      const needleGround=limestoneNeedleGroundWeight(x,z);
      if(needleGround>0){
        const grains=.5+.5*Math.sin(x*3.1+z*2.6)*Math.cos(z*4.1-x*.32);
        const weathered=mix(0x8caa97,0xd4c19b,clamp(.56*light+.44*grains));
        col=mix(col,weathered,needleGround*.78*(1-trail));
        col=mix(col,0x68877b,needleGround*.18);
      }
      const linkRock=coveLinkBankWeight(x,z);
      if(linkRock>0){
        const seam=.5+.5*Math.sin(y*3.1+x*.43+z*.13);
        const rock=mix(0x899e92,0xd1bb93,clamp(.65*light+.35*seam));
        col=mix(col,rock,linkRock*.92);
      }
      const coveRock=eastCoveRockWeight(x,z);
      if(coveRock>0)col=mix(col,mix(0x8e9f94,0xd4c09a,light),coveRock*.91);
      const exposed=headlandRockWeight(x,z);
      if(exposed>0)col=mix(col,mix(0x899f90,0xc0ba9b,light),exposed*.9);
      const cascade=cascadeProfile(x,z);
      if(cascade.bank>0){
        // A slightly wider weathered limestone shoulder gives the
        // narrow waterfall a readable rock face. Warm sunlit faces
        // and cool damp crevices remain continuous with the old hill.
        const veins=.5+.5*Math.sin(y*4.4+x*.55-z*.43+.21*Math.sin(z*1.8));
        const mineral=.5+.5*Math.cos(x*2.2+z*.55);
        const rock=mix(0x7d9795,0xd6c2a0,clamp(.41*light+.40*veins+.19*mineral));
        col=mix(col,rock,clamp(cascade.bank*1.48)*(1-trail));
        col=mix(col,0x618587,cascade.wet*.42);
      }
      const cape=northCapeLift(x,z);
      if(cape>0){
        const ridge=.52+.31*Math.sin(x*1.25-z*.68)*Math.cos(z*1.2);
        col=mix(col,mix(0x5fa68a,0xc0cf7e,clamp(.65*light+.35*ridge)),clamp(cape*.24)*.54*(1-trail));
        const bare=northCapeRockWeight(x,z);
        const seam=.53+.34*Math.sin(y*3.3+x*.21-z*.34+.13*Math.cos(x*1.4));
        const strata=mix(0x708d8b,0xcdbb95,clamp(.58*light+.42*seam));
        col=mix(col,strata,bare*.96);
      }
      const ravineRock=coastRavineRockWeight(x,z);
      if(ravineRock>0)col=mix(col,mix(0x748f8e,0xbeb9a3,light),ravineRock*.96);
      const terraceRock=coastTerraceRockWeight(x,z);
      if(terraceRock>0){
        const seam=.54+.30*Math.sin(height(x,z)*3.1+x*.29)**2;
        col=mix(col,mix(0x9ca49a,0xd6ba8b,light*.55+seam*.45),terraceRock*.90);
      }
      const tidalSand=tidalCoveSandWeight(x,z);
      if(tidalSand>0){
        const grains=.52+.33*Math.sin(x*2.9-z*1.6)*Math.sin(z*1.88);
        const sand=mix(0xcbb587,0xf2d99d,clamp(.65*light+.35*grains));
        const damp=mix(0x8db6a2,sand,clamp(y*1.4));
        col=mix(col,damp,tidalSand*.94);
      }
      if(eastRangeBounds(x,z)){
        const blend=clamp((x-41.35)/10.5),s=blend*blend*(3-2*blend);
        col=mix(col,eastRangeColor(x,z,y),s);
      }
      col = mix(0xffe299, col, clamp(y - 0.6));
      // Tidal cut rock is exposed beneath the sand on steep banks.
      // Horizontal weathered seams and a green damp foot make the
      // inlet read as a real eroded coast at the same vertex budget.
      const tidalRock=tidalBankRock(x,z,y);
      if(tidalRock>0){
        const band=.51+.35*Math.sin(y*5.7+x*.30-z*.36+.19*Math.sin(z*1.8));
        const slate=mix(0x71898a,0xc2b9a2,clamp(.57*light+.43*band));
        const damp=mix(0x548581,slate,clamp((y-.18)/1.12));
        col=mix(col,damp,tidalRock*.86);
      }
      // Grounded creek boulders are not tree crowns. Their compact
      // deterministic contact shadow preserves the old terrain RNG
      // and the dry bed's warm material in the exposed gaps.
      let contact=0;
      if(needleGround>0)for(const p of limestoneNeedles){
        const d=Math.hypot(x-p.x-.18*p.r,z-p.z+.12*p.r)/p.r;
        contact=Math.max(contact,clamp((1.37-d)/.72)*.32);
      }
      if(creek.bed>0||creek.bank>0)for(const p of dryCreekRocks){
        const d=Math.hypot(x-p.x-.18*p.r,z-p.z+.12*p.r)/p.r;
        contact=Math.max(contact,clamp((1.45-d)/.72)*.32);
      }
      if(hollow.floor>0||hollow.west>0||hollow.east>0)for(const p of southHollowRocks){
        const d=Math.hypot(x-p.x-.18*p.r,z-p.z+.12*p.r)/p.r;
        contact=Math.max(contact,clamp((1.45-d)/.72)*.32);
      }
      const creekShadow=mix(0x19597a,0x776a58,clamp(creek.bed*1.6));
      // A soft bounce component in inland cast shadows preserves the
      // grass/earth hue instead of replacing both with flat ocean blue.
      // Existing shade footprints, contact weights and dark creek silt
      // stay in place; coastal sand retains its original air colour.
      const groundBounce=mix(mix(0x295a47,0x725742,trail),col,.29);
      const inlandShadow=mix(creekShadow,groundBounce,inland*(1-clamp(creek.bed*1.6))*.88);
      c.push(northMoorBounds(x,z)?mix(mix(col, inlandShadow, Math.max(contact,shade[j * 177 + i]) * 0.52),northMoorColor(x,z,y),clamp((-z-38.25)/1.4)):westValleyBounds(x,z)?westValleyColor(x,z,y):northTerraceBounds(x,z)?northTerraceColor(x,z,y):x>=52&&eastRangeBounds(x,z)?eastRangeColor(x,z,y):mix(col, inlandShadow, Math.max(contact,shade[j * 177 + i]) * 0.52));
      // Near the new causeway, keep every cell meeting the shoreline:
      // an old southeast-only check can omit partly dry triangles.
      if (i && j && (y > -0.55 || ([ [x,z],[x-.625,z],[x,z-.625],[x-.625,z-.625] ].some(([X,Z])=>eastRangeBounds(X,Z)||northTerraceBounds(X,Z)||westValleyBounds(X,Z)||northMoorBounds(X,Z)))&&Math.max(y,last[i][1],last[i-1][1],row[i-1][1])>-.55)) {
        const a=contactWeight(i-1,j-1),b=contactWeight(i,j-1),d=contactWeight(i,j),e=contactWeight(i-1,j);
        m.vertex(last[i-1],colors[i-1],a);m.vertex(last[i],colors[i],b);m.vertex(row[i],c[i],d);
        m.vertex(row[i],c[i],d);m.vertex(row[i-1],c[i-1],e);m.vertex(last[i-1],colors[i-1],a);
      }
    }
    last = row;
    colors = c;
  }
  appendGroveMesh(m,eastRangeTerrain());
  appendGroveMesh(m,northTerraceTerrain());
  appendGroveMesh(m,westValleyTerrain());
  appendGroveMesh(m,amberCrestTerrain());
  appendGroveMesh(m,northMoorTerrain());
  for (const markers of [lookoutMarkers().finish(), ridgeMarkers().finish(), ruinMarkers().finish(), shrineMarkers().finish(), stationMarkers().finish(), nookCarpet().finish(), hubPlazaMesh().finish(), hubInnFloor().finish(), wayfarerShelterFloor().finish(), satelliteTerrain().finish(), puzzleCourtyardFloor().finish(), trialCourseFloor().finish(), observationMarkers().finish(), travelIsletTerrain().finish(), travelGateFloor().finish(), sentryMeadowFloor().finish(), combatTrialFloor().finish()]) for (let i = 0; i < markers.length; i += 7) {
    const color = (Math.round(markers[i + 3] * 255) << 16) | (Math.round(markers[i + 4] * 255) << 8) | Math.round(markers[i + 5] * 255);
    m.vertex([markers[i], markers[i + 1], markers[i + 2]], color);
  }
  return m;
}

export function meadow() {
  // Cull distant patches without rebuilding the field when the camera moves.
  const tiles = Array.from({ length: 36 }, (_, i) => ({
    x: (i % 6) * 16 - 40,
    z: Math.floor(i / 6) * 16 - 40,
    mesh: new Mesh(),
  }));
  const random = randomStream(), discarded = new Mesh();
  // Match the actual piecewise-linear terrain triangles, including a
  // steep eroded bank. Cache the static height lattice during mesh
  // construction, so blade roots add no work per rendered frame.
  const grid=new Float64Array(177*177).fill(NaN);
  const occlusion=bakeTerrainContact(obstacles);
  const rootContact=(p:Point)=>{const a=sampleTerrainContact(occlusion,p[0],p[2]);return a?-a:0;};
  const sample=(ix:number,iz:number)=>{
    const k=iz*177+ix;
    if(!Number.isFinite(grid[k]))grid[k]=height(ix*.625-55,iz*.625-55);
    return grid[k];
  };
  const rootY=(x:number,z:number)=>{
    const gx=(x+55)/.625,gz=(z+55)/.625,ix=Math.floor(gx),iz=Math.floor(gz),u=gx-ix,v=gz-iz;
    const a=sample(ix,iz),d=sample(ix+1,iz+1);
    return u>=v?a*(1-u)+sample(ix+1,iz)*(u-v)+d*v:a*(1-v)+sample(ix,iz+1)*(v-u)+d*u;
  };
  for (let i = 0; i < 27000; i++) {
    let x = random() * 96 - 48,
      z = random() * 96 - 48;
    // Keep the pre-cove eligibility for seeded placement. The
      // newly flooded cells still consume their former random draws
      // but are discarded by the local tidal sand mask below.
    const ground = baseHeight(x,z,false,false);
    if (ground - .028 < 1.1) continue;
    // Clear only the indicated trail. Keep consuming the same random
    // stream for the rest of the meadow, including flowers.
    const m = Math.max(lookoutTrail(x, z), ridgeTrail(x, z), ruinTrail(x,z), shrineTrail(x,z), stationTrail(x,z), nookTrail(x,z), windTrailWeight(x,z), headlandTrailWeight(x,z), headlandRockWeight(x,z), cascadeTrailWeight(x,z), cascadeProfile(x,z).bank, eastCoveTrailWeight(x,z), eastCoveRockWeight(x,z), tidalCoveTrailWeight(x,z), tidalCoveSandWeight(x,z), flowerHollowTrailWeight(x,z), southHollowTrailWeight(x,z), southHollowRockWeight(x,z), springTrailWeight(x,z), springWetWeight(x,z), eastMeadowTrailWeight(x,z), elderGroveTrailWeight(x,z), forestTrailWeight(x,z), forestLinkTrailWeight(x,z), seaRoseWeight(x,z), coastalPineTrailWeight(x,z), sandstoneSpurTrailWeight(x,z), sandstoneSpurRock(x,z), windstoneTrailWeight(x,z), dryCreekBareWeight(x,z), saddleTrailWeight(x,z), saddleRockWeight(x,z), hubTrailWeight(x,z), hubInnTrailWeight(x,z), wayfarerTrailWeight(x,z), cottageTrailWeight(x,z), coveLinkTrailWeight(x,z), coveLinkBankWeight(x,z), limestoneNeedleTrailWeight(x,z), limestoneNeedleGroundWeight(x,z), northHeathTrailWeight(x,z), northCapeTrailWeight(x,z), northCapeRockWeight(x,z), coastRavineTrailWeight(x,z), coastRavineRockWeight(x,z), coastTerraceTrailWeight(x,z), coastTerraceRockWeight(x,z), northArchTrailWeight(x,z), northMoorBounds(x,z)?northMoorTrailWeight(x,z):0,clamp((.88-Math.hypot(x-forestWindFlower.x,z-forestWindFlower.z))*2.4), puzzleTrailWeight(x,z), trialTrailWeight(x,z), observationTrailWeight(x,z), sentryMeadowWeight(x,z), sentryApproachWeight(x,z), combatTrialMeadowWeight(x,z), glenFootMask(x,z)) > .35 ? discarded : tiles[Math.floor((x + 48) / 16) + 6 * Math.floor((z + 48) / 16)].mesh;
    if (m === discarded) discarded.clear();
    const edge = Math.abs(x - pathX(z)) - 1.35 - 0.35 * Math.cos(z * 0.32);
    if (edge < 0) {
      if (random() < 0.18)
        m.ball(x, rootY(x,z), z, 0.06 + random() * 0.12, 0.02, 0.08, 0xffedb5, 0xc89562, 5, 2);
      continue;
    }
    const patch = Math.sin(0.91 * x + 0.4 * z) + Math.sin(1.43 * z - 0.7 * x);
    const h = (0.13 + random() * 0.26) * clamp(edge + 0.23),
      w = 0.028 + random() * 0.048;
    const forest=forestShade(x,z),woodland=Math.max(forest,coastalPineShade(x,z));
    const litter=forestLeafBed(x,z,forest);
    const heath=heathBloomWeight(x,z);
    const top = mix(mix(mix(0x83d944,0xe3f469,random()),mix(0x96b875,0x80b667,forest),woodland*.76),0xb6b39a,heath*.82);
    const grassBase=mix(mix(mix(0x57b958,mix(0x437b56,0x326b50,forest),woodland*.66),0x6a8a74,heath*.80),0x536345,litter*.74);
    const grassMid=mix(mix(mix(0x78bd4b,mix(0x699a61,0x57965b,forest),woodland*.73),0x98a084,heath*.80),0x84944f,litter*.55);
    const silver=silvergrassWeight(x,z)*(1-clamp(windTrailWeight(x,z)*1.5));
    const flowerBank=flowerHollowBankWeight(x,z);
    const saddle=clamp(highlandSaddleLift(x,z)*1.02)*(1-saddleTrailWeight(x,z));
    const sweep=saddle>0?.5+.5*Math.sin(x*.77+z*.48+.48*Math.sin(z*.61))*Math.cos(z*.80-x*.34):0;
    const strawTop=mix(mix(mix(mix(top,0x99a76a,litter*.55),0xf5df9b,silver*.86),0xb9db7d,.72*flowerBank),mix(0x92be5b,0xe1ce85,sweep),saddle*.88);
    const strawBase=mix(mix(mix(grassBase,0x948e4c,silver*.91),0x2d844e,.85*flowerBank),0x377c48,saddle*.88),strawMid=mix(mix(mix(grassMid,0xb8a161,silver*.87),0x72aa60,.74*flowerBank),mix(0x649b53,0xb0ba69,sweep),saddle*.87);
    // Three blades share one rooted cluster, with staggered azimuths
    // rather than three parallel cards. Keep the shader's exact root
    // palette and wind-tip weight; the RNG and triangle budget are old.
    const phase=x*1.73+z*1.19;
    const root=(X:number,Z:number):Point=>[X,rootY(X,Z)-.025,Z];
    const flowering=edge>=.4&&(patch>=.58||random()<=.034);
    const a=flowering?random():0;
    const bell=flowering&&(a>=.72||Math.sin(phase*.82)>.69);
    // The new coast paths reuse their original grass triangles. Once all
    // seeded admission/topology choices have been made, transplant the
    // old plants onto nearby shoulders of the same original tile. Do not
    // consume RNG or alter any other meadow, route or simulation state.
    const link=eastCoastLinkDistance(x,z);
    if(m!==discarded&&link<.83){
      const tileX=Math.floor((x+48)/16),tileZ=Math.floor((z+48)/16);
      for(let j=0;j<28;j++){
        const angle=phase+j*2.399,d=.65+.065*j,X=x+Math.cos(angle)*d,Z=z+Math.sin(angle)*d;
        if(Math.floor((X+48)/16)!==tileX||Math.floor((Z+48)/16)!==tileZ||eastCoastLinkDistance(X,Z)<1.02||height(X,Z)<1.22)continue;
        if(Math.max(eastMeadowTrailWeight(X,Z),cascadeTrailWeight(X,Z),cascadeProfile(X,Z).bank,tidalCoveTrailWeight(X,Z),tidalCoveSandWeight(X,Z),headlandTrailWeight(X,Z),headlandRockWeight(X,Z))>.30)continue;
        if(obstacles.some(([u,v,r])=>Math.hypot(X-u,Z-v)<r+.38))continue;
        x=X;z=Z;break;
      }
    }
    // Make a quiet carpet of old fallen leaves under the broadleaf
    // canopy, reusing precisely three triangles of an existing
    // non-flowering plant. Each leaf hugs the lattice surface and has
    // its own browns/ochres, not a new transparency pass or collider.
    // The branch runs only after every original RNG draw is consumed.
    if(m!==discarded&&!flowering&&forest>.30&&litter>.25&&Math.sin(phase*3.13)>-.30&&
       forestGladeWeight(x,z)<.18&&Math.max(forestTrailWeight(x,z),elderGroveTrailWeight(x,z),forestLinkTrailWeight(x,z),northArchTrailWeight(x,z),springTrailWeight(x,z),springWetWeight(x,z))<.10&&
       !obstacles.some(([X,Z,r])=>Math.hypot(X-x,Z-z)<r+.27)){
      const flat=(X:number,Z:number,h:number):Point=>[X,rootY(X,Z)+h,Z];
      const leafAngle=phase*.79,dx=Math.cos(leafAngle),dz=Math.sin(leafAngle);
      const L=.24+.075*Math.sin(phase*1.53)**2,W=.075+.025*Math.cos(phase*1.39)**2;
      const root=flat(x-.08*dx,z-.08*dz,.022),tip=flat(x+L*dx,z+L*dz,.038);
      const left=flat(x+.06*dx-W*dz,z+.06*dz+W*dx,.030),right=flat(x+.06*dx+W*dz,z+.06*dz-W*dx,.026);
      const tint=mix(0x94613c,0xc0ad65,.22+.62*Math.sin(phase*.97)**2);
      m.tri(root,left,tip,0x65523b,tint,0xc6a76a);
      m.tri(root,tip,right,0x65523b,0xc6a76a,mix(tint,0x8c784a,.62));
      const b=leafAngle+2.10,ux=Math.cos(b),uz=Math.sin(b),X=x-.17*dx,Z=z-.17*dz;
      m.tri(flat(X-.05*ux-.065*uz,Z-.05*uz+.065*ux,.028),
        flat(X-.05*ux+.065*uz,Z-.05*uz-.065*ux,.030),
        flat(X+.16*ux,Z+.16*uz,.045),0x76513a,0x947b4e,0xa98b4e);
      continue;
    }
    // Bell blossoms borrow one of their cluster's three blade triangles
    // for a sixth petal triangle; the overall mesh budget stays identical.
    for (let k = -1; k <= (bell?0:1); k++) {
      const a=phase+k*TAU/3,dx=Math.cos(a),dz=Math.sin(a),s=Math.abs(k),spread=.078*s*(1+.72*flowerBank+.56*saddle);
      const X=x+spread*dx,Z=z+spread*dz,bend=.035+.09*s+.065*flowerBank+.035*saddle,half=w*(1-.12*s)*(1+.67*flowerBank+.40*saddle);
      const tipX=X+bend*dx+.24*silver+.10*saddle,tipZ=Z+bend*dz+.13*silver-.16*saddle;
      const aRoot=root(X-half*dz,Z+half*dx),bRoot=root(X+half*dz,Z-half*dx);
      m.vertex(aRoot,strawBase,rootContact(aRoot));m.vertex(bRoot,strawMid,rootContact(bRoot));
      m.vertex([tipX,Math.max(rootY(X,Z)+(h+silver*(.46+.33*h)+.24*flowerBank+.12*saddle)*(1-.20*s)-.025,rootY(tipX,tipZ)+.065),tipZ],strawTop,.09);
    }
    if(!flowering)continue;
    if(saddle>.38&&Math.sin(phase*1.13)>.05){
      // Exchange an existing flower's six or seven triangles for two
      // additional wiry clumps, on the same grassy shoulders. The seeded
      // budget and all other plants stay intact. Multiple smaller blades
      // read as a bank of windblown grass, not huge triangular leaves.
      const n=bell?7:6;
      for(let k=0;k<n;k++){
        const a=phase+k*TAU/n,offset=(k%3===0?.34:.53),d=phase+(k<3?-1:1)*1.48;
        let X=x+Math.cos(d)*offset,Z=z+Math.sin(d)*offset;
        if(highlandSaddleLift(X,Z)<.3||saddleTrailWeight(X,Z)>.19||saddleRockWeight(X,Z)>.4){X=x;Z=z;}
        const si=Math.sin(a),co=Math.cos(a),r=.033+.012*Math.sin(a*2),hh=.22+.20*Math.sin(k*2.7+phase)**2;
        const tx=X+.07*co+.055,tz=Z+.07*si-.096;
        const L=root(X-r*si,Z+r*co),R=root(X+r*si,Z-r*co);
        m.vertex(L,strawBase,rootContact(L));m.vertex(R,strawMid,rootContact(R));
        m.vertex([tx,Math.max(rootY(X,Z)+hh,rootY(tx,tz)+.065),tz],strawTop,.09);
      }
      continue;
    }
    if(silver>.42){
      // A silvergrass panicle borrows the exact existing blossom's five
      // or six triangles. Its stalk and plume move together in the same
      // meadow wind channel, with no added simulation or static meshes.
      const p=phase*1.41,L=.44+h+silver*.39;
      const g=rootY(x,z),dx=.22*silver,dz=.12*silver;
      const head:Point=[x+dx,g+L,z+dz];
      const sx=.020*Math.sin(p),sz=.020*Math.cos(p);
      m.vertex(root(x-sx,z+sz),0x6f8744);m.vertex(root(x+sx,z-sz),0x998e49);m.vertex(head,0xd4b778,.14);
      const n=bell?6:5;
      const tip:Point=[head[0]+.13*silver,head[1]+.28+.09*silver,head[2]+.068*silver];
      for(let k=0;k<n;k++){
        const t=p+k*TAU/n,w=.075+.027*Math.sin(t+phase);
        const side:Point=[head[0]+.059*silver+Math.cos(t)*w,head[1]+.14+.04*Math.sin(t*2+phase),head[2]+.03*silver+Math.sin(t)*w];
        const ivory=mix(0xc0ad78,0xffefd0,.35+.35*Math.sin(t+1.6)+.25*a);
        m.vertex(head,0xc0a468,.14);m.vertex(side,ivory,.17);m.vertex(tip,0xfff0cc,.20);
      }
      continue;
    }
    const baseCol=mix(mix(a < 0.46 ? 0xfffef0 : a < 0.72 ? 0xffc326 : a < 0.84 ? 0xff88a2 : 0xb8a1ff,0xaac09a,woodland*.47),mix(0xb194c0,0xe1b4c7,a),heath);
    const col=mix(baseCol,Math.sin((x+15.7)*.53+(z-38.65)*.82)>.26?0xd4b4ec:0xffe4b7,flowerBank*.72);
    // Unequal sizes and two blossoms: the open daisy and a shallow
    // three-lobed bell with two triangles per curved-looking petal.
    // One rooted stem, no new draw calls, textures or shader work.
    const size=(.72+.40*(.5+.5*Math.sin(phase*1.91)))*(1+.28*flowerBank),rotation=phase*1.41;
    const leanX=.045*Math.cos(rotation),leanZ=.045*Math.sin(rotation),X=x+leanX,Z=z+leanZ;
    const v=rootY(x,z)+h+.075*size-.025+.18*flowerBank;
    const center:Point=[X,v,Z],sx=.018*Math.sin(rotation),sz=.018*Math.cos(rotation);
    m.tri(root(x-sx,z+sz),root(x+sx,z-sz),center,0x35864c);
    const petal=(t:number,r:number,rise:number):Point=>{
      const dx=r*Math.cos(t),dz=r*Math.sin(t);
      return [X+dx,v+rise+(leanX*dx+leanZ*dz)*5,Z+dz];
    };
    if(bell){
      for(let k=0;k<3;k++){
        const t=rotation+k*TAU/3,r=.122*size*(.97+.08*Math.sin(t+phase));
        const left=petal(t-.66,r*.72,.044*size),right=petal(t+.66,r*.72,.044*size),tip=petal(t,r,.080*size);
        m.tri(center,left,tip,0xffb52b,col,col);
        m.tri(center,tip,right,0xffb52b,col,col);
      }
    }else for(let k=0;k<5;k++){
      const t=rotation+k*TAU/5,r=.125*size*(.91+.14*Math.sin(t*2+phase)),rise=.038*size;
      const width=.35+.075*Math.sin(t+phase);
      m.tri(center,petal(t-width,r,rise),petal(t+width,r,rise),0xffb52b,col,col);
    }
  }
  return tiles;
}

// Every plaster/stone/timber/roof band occupies a separate height
// interval; shared joins have side surfaces only (no coplanar caps).
// Radius at a trim boundary is explicit, preserving the original taper.
export function cottageMesh(x:number,z:number,s=0){
  const m=new Mesh();buildCottage(m,x,z,s);return m;
}
function buildCottage(m:Mesh,x:number,z:number,s:number){
  const y=height(x,z),{h,w,r,low,roof,style}=cottageSize(x,z,s),n=12;
  const raw=(t:number)=>w+(r-w)*clamp((t+1.6)/(h+1.6));
  const bands=[
    {lo:low,hi:.55,a:w+.06,b:raw(.55),col:0x8e8290},
    {lo:.55,hi:h-.45,a:raw(.55),b:raw(h-.45),col:s?0xfff4d8:[0xfff4d8,0xf5ebd2,0xeaf0df][style]},
    {lo:h-.45,hi:h,a:raw(h-.45),b:r+.10,col:0x824138},
  ];
  const point=(t:number,R:number,a:number):Point=>[x+R*Math.cos(a),y+t,z+R*Math.sin(a)];
  const side=(lo:number,hi:number,A:number,B:number,col:number)=>{
    for(let i=0;i<n;i++){
      const a=i*TAU/n,b=(i+1)*TAU/n,shade=mix(col,0x303668,.17+.14*Math.sin(a-.4));
      m.quad(point(lo,A,a),point(lo,A,b),point(hi,B,b),point(hi,B,a),shade,col);
    }
  };
  // Paint windows as a partition of the actual wall facets. The former
  // frame/pane overlays sat only .026/.052 units in front of plaster;
  // with the 16-bit scene depth buffer they striped at medium distance.
  // Each visible region now occupies exactly one opaque wall surface.
  type Panel={a:number;b:number;lo:number;hi:number;color:number};
  const panels:Panel[]=[];
  const bodyR=(t:number)=>{
    const b=bands.find(b=>t<=b.hi)??bands[bands.length-1];
    return b.a+(b.b-b.a)*clamp((t-b.lo)/(b.hi-b.lo));
  };
  const panel=(theta:number,t:number,W:number,H:number,color:number)=>{
    const extent=Math.atan(W/bodyR(t+H*.5));
    // Replicate only sectors that can wrap around the 0/TAU seam.
    for(const shift of [-TAU,0,TAU]){
      const a=theta-extent+shift,b=theta+extent+shift;
      if(b>0&&a<TAU)panels.push({a,b,lo:t,hi:t+H,color});
    }
  };
  // Ground-relative thresholds; mill workers enter from the rear,
  // safely away from the rotating sail assembly on the +Z side.
  const doorSide=s?-1:1,doorW=s?.74:.65;
  let doorSill=Math.max(...[-doorW,-doorW*.5,0,doorW*.5,doorW].map(u=>height(x+u,z+doorSide*(w+.04))))-y+.04;
  // Refine against the actual polygon, including the taper of the mill
  // wall. This prevents a threshold becoming buried on a steep hill.
  for(let pass=0;pass<4;pass++){
    const extent=Math.atan(doorW/bodyR(doorSill+1.225)),ground=[];
    for(let i=0;i<=12;i++){
      const a=(doorSide*Math.PI/2+extent*(i/6-1)+2*TAU)%TAU,mid=(Math.floor(a*n/TAU)+.5)*TAU/n;
      const R=bodyR(doorSill)*Math.cos(Math.PI/n)/Math.cos(a-mid);
      ground.push(height(x+R*Math.cos(a),z+R*Math.sin(a))-y);
    }
    doorSill=Math.max(...ground)+.04;
  }
  for(let k=0;k<8;k++){
    const a=(doorSide*Math.PI/2-k*TAU/8+2*TAU)%TAU,door=k===0;
    // Set the joinery into the wall partition itself. There are no
    // raised coplanar overlays: the same facet contains frame, panes,
    // wooden strips and bars. Slightly varied glass gives each facade
    // a different reflection of the sky rather than one flat blue patch.
    // Narrow mills have solid masonry beside the entrance; do not
    // let the neighboring window paint over the taller door.
    const windowY=s?1:1.16,windowW=s?.36:.59,windowH=s?1.10:1.42;
    if(!s||door||k!==1&&k!==7)panel(a,door?doorSill-.035:windowY,door?doorW+.10:windowW,door?2.52:windowH,0x784034);
    if(door){
      panel(a,doorSill,doorW,2.45,0x78523e);
      // A central join and upper rail divide the solid timber gate.
      panel(a,doorSill,.025,2.45,0x4c3a36);
      panel(a,doorSill+1.83,doorW-.01,.105,0x9b704d);
      // Brass latch inset on the right-hand leaf at actual hand height.
      const latch=a+.34/bodyR(doorSill+1.05);
      panel(latch,doorSill+1.0,.075,.13,0xdda95b);
    }else if(!s||k!==1&&k!==7){
      const glass=k%3===0?0x417399:k%3===1?0x315e80:0x507f97;
      const glassY=windowY+.10,glassW=windowW-.10,glassH=windowH-.25;
      panel(a,glassY,glassW,glassH,glass);
      // Wood mullions are sized in metres, not screen pixels. They
      // retain their proportion across the tapered mill walls.
      panel(a,glassY,.027,glassH,0x9a6d4c);
      panel(a,s?1.47:glassY+glassH*.44,glassW+.003,.075,0xb88f64);
    }
    if(s)panel(a,Math.max(h-2.25,doorSill+2.60),.22,.85,0x294965);
  }
  const split=(a:number,b:number,values:number[])=>[a,...new Set(values.filter(v=>v>a+1e-8&&v<b-1e-8))].sort((a,b)=>a-b).concat(b);
  for(const band of bands)for(let i=0;i<n;i++){
    const a=i*TAU/n,b=(i+1)*TAU/n,mid=(a+b)*.5;
    const local=panels.filter(p=>p.a<b&&p.b>a&&p.lo<band.hi&&p.hi>band.lo);
    const shade=mix(band.col,0x303668,.17+.14*Math.sin(a-.4));
    const at=(t:number,angle:number):Point=>point(t,(band.a+(band.b-band.a)*clamp((t-band.lo)/(band.hi-band.lo)))*Math.cos(Math.PI/n)/Math.cos(angle-mid),angle);
    const heights=split(band.lo,band.hi,local.flatMap(p=>[p.lo,p.hi]));
    const cells:{A:number;B:number;Y:number;Z:number;material:Panel|undefined}[]=[];
    for(let j=1;j<heights.length;j++){
      const Y=heights[j-1],Z=heights[j],active=local.filter(p=>(Y+Z)*.5>p.lo&&(Y+Z)*.5<p.hi);
      const angles=split(a,b,active.flatMap(p=>[p.a,p.b]));
      const strip:typeof cells=[];
      for(let k=1;k<angles.length;k++){
        const A=angles[k-1],B=angles[k],center=(A+B)*.5;
        // Panes were drawn after their frames. Keep that material priority
        // without drawing a second coplanar quad behind any pane.
        const material=active.filter(p=>center>p.a&&center<p.b).pop();
        // A spanning rail masks the underlying mullion's angular split.
        // Reunite adjacent same-material cells within this actual facet
        // before merging the vertical strips, preserving exact coverage.
        const last=strip[strip.length-1];
        if(last&&last.B===A&&last.material===material)last.B=B;
        else strip.push({A,B,Y,Z,material});
      }
      for(const row of strip){
        const previous=cells.find(c=>c.A===row.A&&c.B===row.B&&c.Z===Y&&c.material===row.material);
        if(previous)previous.Z=Z;else cells.push(row);
      }
    }
    for(const {A,B,Y,Z,material} of cells){
      const glazing=material&&(material.color===0x417399||material.color===0x315e80||material.color===0x507f97||material.color===0x294965);
      const color=(t:number,angle=A)=>{
        if(!material)return mix(shade,band.col,clamp((t-band.lo)/(band.hi-band.lo)));
        const c=material.color,u=clamp((t-material.lo)/(material.hi-material.lo));
        if(glazing){
          // Soft sky reflection and dark lower recess across each
          // complete pane, with a diagonal bright edge. Use shared
          // corner colours at facet/material joins, not a second decal.
          const side=clamp((angle-material.a)/(material.b-material.a));
          const reflected=mix(c,0xb4e3ed,.58);
          const shadow=mix(c,0x263e58,.25*(1-u));
          return mix(shadow,reflected,clamp(.08+.68*u+.26*(side-.5)));
        }
        if(c===0x78523e)return mix(0x5d4237,0xa77b51,u);
        return mix(c,c===0x784034?c:mix(c,0xd6c6ab,.08),u);
      };
      if(glazing){
        const p=at(Y,A),q=at(Y,B),v=at(Z,B),w=at(Z,A);
        const ca=color(Y,A),cb=color(Y,B),cc=color(Z,B),cd=color(Z,A);
        m.tri(p,q,v,ca,cb,cc);m.tri(v,w,p,cc,cd,ca);
      }else m.quad(at(Y,A),at(Y,B),at(Z,B),at(Z,A),color(Y),color(Z));
    }
  }
  // Three related roof silhouettes make the cottages recognizably
  // different homes. Keep all four heights, twelve-sided eave and
  // finial, including the original mill geometry and palette.
  const roofR=r+.49;
  const shoulder=s?[.83,.43]:style===0?[.85,.405]:style===1?[.895,.505]:[.755,.365];
  const roofProfile=[[0,roofR],[roof*.29/2.35,roofR*shoulder[0]],[roof*1.10/2.35,roofR*shoulder[1]+.035],[roof,.08]];
  const roofRing=(j:number,k:number)=>{
    const [e,R]=roofProfile[j],a=(k%n)*TAU/n;
    const scallop=j===1?((k%n)%2===0?.025:-.025):0;
    return point(h+e,R+scallop,a);
  };
  // Each chimney rises from the actual triangulated roof surface. A
  // wide shoulder must not swallow a chimney designed for a narrow
  // roof, and a steep gable must not leave the foot suspended. Keep the
  // same 10 triangles and do not widen the building's collision.
  if(!s){
    const R=r*.40,A=style*1.35+.4,X=x+R*Math.cos(A),Z=z+R*Math.sin(A);
    const V=.24,U=.27;
    const roofTris:Point[][]=[];
    for(let j=1;j<roofProfile.length;j++)for(let k=0;k<n;k++){
      const A=roofRing(j-1,k),B=roofRing(j-1,k+1),C=roofRing(j,k+1),D=roofRing(j,k);
      roofTris.push([A,B,C],[C,D,A]);
    }
    const surface=(X:number,Z:number)=>{
      let high=-Infinity;
      for(const [a,b,c] of roofTris){
        const ux=b[0]-a[0],uz=b[2]-a[2],vx=c[0]-a[0],vz=c[2]-a[2],dx=X-a[0],dz=Z-a[2],det=ux*vz-uz*vx;
        if(Math.abs(det)<1e-8)continue;
        const u=(dx*vz-dz*vx)/det,v=(ux*dz-uz*dx)/det;
        if(u>=-1e-8&&v>=-1e-8&&u+v<=1+1e-8)high=Math.max(high,a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]));
      }
      return Number.isFinite(high)?high:y+h+roof*.38;
    };
    let floor=Infinity,top=-Infinity;
    for(let j=0;j<=4;j++)for(let k=0;k<=4;k++){
      const Y=surface(X+(j/2-1)*U,Z+(k/2-1)*V);floor=Math.min(floor,Y);top=Math.max(top,Y);
    }
    const B=floor-.16,H=top+.54;
    const P=(u:number,Y:number,v:number):Point=>[X+u,Y,Z+v];
    for(const [[a,b],[c,d]] of [[[-U,-V],[U,-V]],[[U,-V],[U,V]],[[U,V],[-U,V]],[[-U,V],[-U,-V]]])
      m.quad(P(a,B,b),P(c,B,d),P(c,H,d),P(a,H,b),0x9b8270,0xb9a894);
    m.quad(P(-U,H,-V),P(U,H,-V),P(U,H,V),P(-U,H,V),0x786355);
  }
  // Exposed horizontal eave underside only; roof begins beyond trim,
  // not directly on top of a second cone occupying the same surfaces.
  for(let i=0;i<n;i++){
    const a=i*TAU/n,b=(i+1)*TAU/n;
    m.quad(point(h,r+.1,a),point(h,r+.1,b),point(h,r+.49,b),point(h,r+.49,a),0x6a5046,0x936245);
  }
  // Curved hand-built roofs: broad terracotta/blue eaves rise into a
  // narrower shoulder and steep peak. Reuse the exact three rings of
  // roof triangles, keeping the shader's exact clay/azure ramps and shingle courses rather than new
  // overlays, preserving the original eave, top and collision bounds.
  const roofPalette=s?[0x336189,0x357598]:[0xad4c46,0xe65737];
  const roofColor=(j:number,k:number)=>{
    const a=(k%n)*TAU/n;
    const light=clamp(.65-.42*Math.cos(a)+.21*Math.sin(a));
    const hand=.065*Math.sin((k%n)*2.7+j*.85+x*.29+z*.13);
    return mix(roofPalette[0],roofPalette[1],clamp(.31+.58*light+.048*j+hand));
  };
  // Shared positions AND shades on all ring edges are indexable. The
  // existing shader paints staggered shingles and diffuse ridge sheen.
  for(let j=1;j<roofProfile.length;j++)for(let k=0;k<n;k++){
    const A=roofRing(j-1,k),B=roofRing(j-1,k+1),C=roofRing(j,k+1),D=roofRing(j,k);
    const ca=roofColor(j-1,k),cb=roofColor(j-1,k+1),cc=roofColor(j,k+1),cd=roofColor(j,k);
    m.tri(A,B,C,ca,cb,cc);m.tri(C,D,A,cc,cd,ca);
  }
  side(h+roof,h+roof+.37,.08,.036,0xe9953c);
  for(let i=0;i<n;i++)m.tri(point(h+roof+.37,.036,i*TAU/n),point(h+roof+.37,.036,(i+1)*TAU/n),[x,y+h+roof+.37,z],0xe9953c);

}

// Original meadow trees share this connected, lightly fluted bark
// profile. The root flare stays inside the previous .41*s footprint;
// the old central collision and crown placements remain untouched.
const meadowTreeBark=(index:number)=>index%4===0?0xa57d56:mix(0x98734b,0x956e4e,.5+.28*Math.sin(index*2.399));
function meadowTreeTrunk(m:Mesh,x:number,y:number,z:number,s:number,index:number):Point{
  const phase=index*2.399,dx=Math.cos(phase),dz=Math.sin(phase),n=8;
  const bark=meadowTreeBark(index),shade=0x624a3e,moss=0x78844e;
  const fork:Point=[x+dx*.115*s,y+1.95*s,z+dz*.086*s];
  const rings=[
    {p:[x,y-.35,z] as Point,r:.41*s,w:.21},
    {p:[x+dx*.018*s,y+.15*s,z+dz*.018*s] as Point,r:.395*s,w:.23},
    {p:[x+dx*.04*s,y+.62*s,z+dz*.04*s] as Point,r:.285*s,w:.12},
    {p:fork,r:.265*s,w:.075},
    {p:[x-.20,y+4.4*s,z] as Point,r:.17*s,w:.04},
  ];
  let last:Point[]=[],lastCol:number[]=[];
  for(const [j,{p,r,w}] of rings.entries()){
    const row:Point[]=[],cols:number[]=[];
    for(let k=0;k<=n;k++){
      const a=k*TAU/n,flute=Math.cos(a*4+phase)*.72+.28*Math.sin(a*3+phase);
      const R=r*(1+w*(flute-1)*.5),X=p[0]+R*Math.cos(a),Z=p[2]+R*Math.sin(a);
      // A buried bottom ring follows the uneven terrain, so there is no
      // horizontal dark cap or floating root when a tree grows on a hill.
      const Y=j===0?Math.min(p[1],height(X,Z)-.32):j===1?height(X,Z)+.10*s:j===2?Math.max(p[1],height(X,Z)+.32*s):p[1];
      row.push([X,Y,Z]);
      const light=clamp(.53-.30*Math.cos(a)+.21*Math.sin(a)+.13*Math.sin(a*3+phase));
      let c=mix(shade,bark,light);
      if(j===0)c=mix(c,moss,.32+.24*Math.sin(a*3+phase)**2);
      else if(j===1)c=mix(c,moss,.18+.18*Math.sin(a*3+phase)**2);
      else if(j===2)c=mix(c,moss,.045*Math.sin(a*3+phase)**2);
      cols.push(c);
      if(j&&k){m.tri(last[k-1],last[k],row[k],lastCol[k-1],lastCol[k],c);m.tri(row[k],row[k-1],last[k-1],c,cols[k-1],lastCol[k-1]);}
    }
    last=row;lastCol=cols;
  }
  return fork;
}
function meadowTreeBranch(m:Mesh,A:Point,B:Point,s:number,index:number,branch:number){
  // Curved connected branches replace capped cylinders. The central
  // leader is hidden in the trunk/crown and needs only one section.
  // Five curved branches and the leader together save 34 triangles.
  const dx=B[0]-A[0],dy=B[1]-A[1],dz=B[2]-A[2],len=Math.hypot(dx,dy,dz)||1,h=Math.hypot(dx,dy);
  const ux=h?dy/h:1,uy=h?-dx/h:0,vx=-uy*dz/len,vy=ux*dz/len,vz=(uy*dx-ux*dy)/len;
  const side=Math.sin(index*2.399+branch*1.77),curve=.21*s*side;
  const mid:Point=[A[0]+dx*.51+curve*ux,A[1]+dy*.55+curve*uy+.09*s,A[2]+dz*.51+curve*vz];
  const bark=meadowTreeBark(index),shade=0x624a3e;
  let last:Point[]=[],lastCol:number[]=[];
  const rings=[{p:A,r:.19*s},{p:mid,r:.128*s},{p:B,r:.07}];
  if(branch===0)rings.splice(1,1);
  for(const [j,{p,r}] of rings.entries()){
    const row:Point[]=[],cols:number[]=[];
    for(let k=0;k<=5;k++){
      const a=k*TAU/5,u=Math.cos(a),v=Math.sin(a),X=u*ux+v*vx,Y=u*uy+v*vy,Z=v*vz;
      row.push([p[0]+r*X,p[1]+r*Y,p[2]+r*Z]);
      const col=mix(shade,bark,clamp(.55+.35*Y-.30*X+.18*Z+.07*side));cols.push(col);
      if(j&&k){m.tri(last[k-1],last[k],row[k],lastCol[k-1],lastCol[k],col);m.tri(row[k],row[k-1],last[k-1],col,cols[k-1],lastCol[k-1]);}
    }
    last=row;lastCol=cols;
  }
}
// A little eroded stone rather than an identical ellipsoid. Keep the
// seeded centre and radial envelope (so nearby trails and combat rings
// retain their clearance), with a buried foot and irregular ledges.
export function shoreStone(m:Mesh,x:number,z:number,w:number,seed:number){
  const center=height(x,z)-.22,phase=seed*2.399+x*.17-z*.11,style=seed%3;
  const n=style===0?6:7,turn=phase*.53;
  const colors=[.04,.5,1].map(t=>mix(0x616d86,0xc5c9b9,t));
  // Low slate, beveled granite and a lopsided boulder. The small rocks
  // need only three rings; larger ones get a narrow weathered shoulder
  // without the old eight-band ellipsoid's hidden lower triangles.
  const profile=style===0?
    [[.82,-.60],[.96,-.13],[.80,.28],[.49,.43]]:
    style===1?[[.76,-.60],[.95,-.16],[.88,.18],[.55,.56]]:
      [[.82,-.60],[.98,-.10],[.68,.22],[.42,.59]];
  if(w<.55)profile.splice(1,1);
  let previous:Point[]=[];
  for(const [j,[radius,vertical]] of profile.entries()){
    const layer=j/(profile.length-1);
    const row=Array.from({length:n},(_,k)=>{
      const a=turn+k*TAU/n;
      const irregular=.89+.08*Math.sin(k*2.4+phase)+.03*Math.cos(k*3.1-phase);
      const shift=(j===0?0:.08*layer)*w;
      const r=Math.min(radius*irregular*w,w-shift);
      const X=x+Math.cos(a)*r+Math.cos(phase)*shift,Z=z+Math.sin(a)*r*.89+Math.sin(phase)*shift;
      const Y=center+w*(vertical+(.045+.045*layer)*Math.sin(k*2.1+phase)+.025*Math.cos(k*3.2));
      // Terrain can cross the irregular underside on a slope, but never
      // expose a floating circular cap. Plant each foot in the real mesh.
      return [X,j===0?Math.min(Y,cascadeGround(X,Z)-.12*w):Y,Z] as Point;
    });
    if(j)for(let k=0;k<n;k++){
      const b=(k+1)%n,a=turn+(k+.5)*TAU/n;
      const light=-.56*Math.cos(a)+.28*Math.sin(a)+.17*layer;
      const face=colors[light<-.24?0:light<.22?1:2];
      const edge=colors[light<-.08?0:light<.37?1:2];
      m.tri(previous[k],previous[b],row[b],edge,edge,face);
      m.tri(row[b],row[k],previous[k],face,face,edge);
    }
    previous=row;
  }
  const cap:Point=[x+Math.cos(phase)*.07*w,center+(style===0?.52:style===1?.67:.71)*w,z+Math.sin(phase)*.07*w];
  for(let k=0;k<n;k++){
    const a=turn+(k+.5)*TAU/n;
    const c=-.56*Math.cos(a)+.28*Math.sin(a)<-.47?colors[1]:colors[2];
    m.tri(previous[k],previous[(k+1)%n],cap,c,c,colors[2]);
  }
}
// The main settlement's deciduous crowns were 11 large ellipsoids
// plus 44 tiny overlapping balls per tree. A broad leaf mass now has
// a single layered closed shell with scalloped shoulders; the old
// small bud directions shape its outer edge, and just two real
// subordinate lobes remain. Branch centres, PRNG, collision, fade
// metadata and the independent static crown draw are unchanged.
type MeadowCanopyBud={angle:number;x:number;y:number;z:number};
export function meadowCanopyMass(m:Mesh,x:number,y:number,z:number,s:number,seed:number,color:number,pink:boolean,buds:readonly MeadowCanopyBud[]){
 const phase=seed*2.399,n=10;
 const shade=pink?0xb75f8e:0x226849;
 const mid=pink?mix(0xe591b5,color,.42):mix(0x5ca86a,color,.35);
 const sun=pink?mix(0xf6bbd1,color,.73):mix(0x91c66d,color,.60);
 // A gently rounded top and broad layered shoulders, not a pointed
 // cone or equal spheres. Ring shifts connect the same sculpted leaf
 // fold across layers; all pole vertices coincide bit-for-bit.
 const rings=[[0,-.96],[.67,-.63],[.94,-.25],[.97,.23],[.69,.67],[0,.99]];
 let previous:Point[]=[],previousColors:number[]=[];
 for(let j=0;j<rings.length;j++){
  const [radius,Y]=rings[j],row:Point[]=[],colors:number[]=[];
  for(let k=0;k<=n;k++){
   const a=phase+((k%n)+(j%2)*.5)*TAU/n;
   const ca=Math.cos(a),sa=Math.sin(a);
   // All four original seeded leaflet positions influence the
   // central shell, even when two no longer need separate geometry.
   let shoulder=0;
   for(const p of buds){const t=Math.max(0,Math.cos(a-p.angle));shoulder=Math.max(shoulder,t*t*t);}
   const fold=.065*Math.sin(a*3+phase)+.035*Math.cos(a*5-phase*.7);
   const R=radius*(.94+.10*shoulder+fold);
   const shift=.085*Y,leanX=Math.cos(phase)*shift,leanZ=Math.sin(phase)*shift;
   const lift=radius*(.085*Math.sin(a*2+phase)+.040*Math.cos(a*3-phase));
   const width=1.94*s,depth=1.78*s;
   const X=x+width*(R*ca+leanX),Z=z+depth*(R*sa+leanZ),H=y+1.52*s*(Y+lift);
   row.push([X,H,Z]);
   const light=clamp(.48+.62*(.72*Y-.50*ca*radius+.25*sa*radius)+.059*radius*Math.sin(a*3+phase));
   const hue=light<.51?mix(shade,mid,light/.51):mix(mid,sun,(light-.51)/.49);
   colors.push(hue);
   if(j&&k){
    if(j>1)m.tri(previous[k-1],previous[k],row[k],previousColors[k-1],previousColors[k],hue);
    if(j<rings.length-1)m.tri(row[k],row[k-1],previous[k-1],hue,colors[k-1],previousColors[k-1]);
   }
  }
  previous=row;previousColors=colors;
 }
}
// Keep the farthest small bud (silhouette) and the highest one (top
// relief). If the same seed serves both, retain the next outer bud.
// Original bud centres are kept; selection never consumes extra RNG.
function meadowCanopyBuds(m:Mesh,x:number,z:number,s:number,seed:number,color:number,pink:boolean,buds:readonly MeadowCanopyBud[]){
 const rank=buds.map((p,i)=>({i,dist:(p.x-x)**2+(p.z-z)**2,y:p.y}));
 const outer=rank.slice().sort((a,b)=>b.dist-a.dist)[0];
 const upper=rank.filter(p=>p.i!==outer.i).sort((a,b)=>b.y-a.y)[0];
 for(const p of [outer,upper]){
  const b=buds[p.i];
  const mid=pink?mix(0xf4afc8,color,.65):mix(0x8bc56b,color,.60);
  forestCanopyBough(m,b.x,b.y,b.z,.58*s,.53*s,.66*s,b.angle,seed+p.i*2.1,mid,pink?0xbd6d98:0x347d50,6,3);
 }
}
export function village() {
  const m = new Mesh(),
    random = randomStream();
  const crowns:{x:number;y:number;z:number;s:number;mesh:Mesh}[]=[];
  const trunks:{x:number;y:number;z:number;s:number;first:number;count:number}[]=[];
  for (const [index, [x, z, s]] of trees.entries()) {
    const y = height(x, z), crown=new Mesh(),first=m.finish().length/7;
    crowns.push({x,y:y+5.1*s,z,s,mesh:crown});
    const fork=meadowTreeTrunk(m,x,y,z,s,index);
    const pink = index % 4 === 0;
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4,
        r = i === 0 ? 0 : 1.75 * s * random() ** 0.34;
      const X = x + r * Math.sin(a),
        Z = z + r * Math.cos(a),
        Y = y + (5.8 - r / s + random() * 0.92) * s;
      if(i<6)meadowTreeBranch(m,fork,[X,Y,Z],s,index,i);
      const color = pink ? mix(0xff9fbb, 0xffe3d8, random()) : mix(0x70c740, 0xe2ed57, random());
      const buds:MeadowCanopyBud[]=[];
      for(let j=0;j<4;j++){
        const b=random()*TAU;
        buds.push({angle:b,x:X+Math.cos(b)*1.6*s,y:Y+random()*s-.4,z:Z+Math.sin(b)*1.5*s});
      }
      const seed=index*13.7+i*2.1;
      meadowCanopyMass(crown,X,Y,Z,s,seed,color,pink,buds);
      meadowCanopyBuds(crown,x,z,s,seed,color,pink,buds);
    }
    trunks.push({x,y,z,s,first,count:m.finish().length/7-first});
  }
  // The new compact grove uses the exact existing foreground-tree fade
  // and static crown culling, with contiguous ranges after the older trees.
  const grove=elderGroveParts();
  for(const p of grove.parts){const first=m.finish().length/7;appendGroveMesh(m,p.trunk);trunks.push({x:p.x,y:p.y,z:p.z,s:p.s,first,count:m.finish().length/7-first});crowns.push({x:p.x,y:p.crownY,z:p.z,s:p.s,mesh:p.crown});}
  const forest=forestParts();
  for(const p of forest.parts){const first=m.finish().length/7;appendGroveMesh(m,p.trunk);trunks.push({x:p.x,y:p.y,z:p.z,s:p.s,first,count:m.finish().length/7-first});crowns.push({x:p.x,y:p.crownY,z:p.z,s:p.s,mesh:p.crown});}
  const pines=coastalPineParts();
  for(const p of pines.parts){const first=m.finish().length/7;appendGroveMesh(m,p.trunk);trunks.push({x:p.x,y:p.y,z:p.z,s:p.s,first,count:m.finish().length/7-first});crowns.push({x:p.x,y:p.crownY,z:p.z,s:p.s,mesh:p.crown});}
  const amber=westValleyParts();
  // Same contiguous pipeline as all existing trees: camera-occluding
  // trunks and crowns fade together and are independently culled.
  for(const p of amber.parts){const first=m.finish().length/7;appendGroveMesh(m,p.trunk);trunks.push({x:p.x,y:p.y,z:p.z,s:p.s,first,count:m.finish().length/7-first});crowns.push({x:p.x,y:p.crownY,z:p.z,s:p.s,mesh:p.crown});}
  appendGroveMesh(m,grove.ferns);
  appendGroveMesh(m,forest.undergrowth);
  appendGroveMesh(m,pines.scrub);
  for (const [x,z,s] of [...mills,...houses.map(([x,z])=>[x,z,0])])buildCottage(m,x,z,s);
  for (let i = 0; i < 95; i++) {
    const a = random() * TAU,
      r = 31 + random() * 19,
      x = r * Math.cos(a),
      z = r * Math.sin(a),
      w = 0.28 + random() * 0.83;
    // The existing random decorative shore pebbles have no collision.
    // Keep the new authored walking line clear instead of letting one
    // visually intersect a player's feet. The RNG sequence stays intact.
    if(Math.max(coastTerraceTrailWeight(x,z),northArchTrailWeight(x,z),eastCoveTrailWeight(x,z),windstoneTrailWeight(x,z),saddleTrailWeight(x,z),coveLinkTrailWeight(x,z),southHollowTrailWeight(x,z),springTrailWeight(x,z),springWetWeight(x,z),cascadeTrailWeight(x,z),cascadeProfile(x,z).wet,coastalPineTrailWeight(x,z),limestoneNeedleTrailWeight(x,z))>.16)continue;
    // The start-marker inlay and both authored combat grounds must be
    // free of non-colliding shore pebbles. The entire pebble footprint
    // matters: a center outside the ring can still clip through it.
    if([combatTrialSite,sentryArena].some(c=>Math.hypot(x-c.x,z-c.z)<c.r+w))continue;
    shoreStone(m,x,z,w,i);
  }
  for(const ruin of [windRuinMesh().finish(),windShrine().finish(),stationFrame().finish(),restPavilion().finish(),windTrailSigns().finish(),mossGrottoMesh().finish(),headlandBeacon().finish(),eastCoveScenery().finish(),flowerHollowScenery().finish(),hubGatewayMesh().finish(),hubInnMesh().finish(),wayfarerShelterMesh().finish(),coastWindowMesh().finish(),coastTerraceScenery().finish(),northArchScenery().finish(),windstonePassScenery().finish(),dryCreekScenery().finish(),saddleMeadowScenery().finish(),coveLinkScenery().finish(),southHollowScenery().finish(),eastMeadowScenery().finish(),springReeds().finish(),cascadeScenery().finish(),limestoneNeedleScenery().finish(),northHeathScenery().finish(),forestLinkScenery().finish(),seaRoseScenery().finish(),satelliteScenery().finish(),puzzleCourtyard().finish(),trialCourseFlags().finish(),travelGateMesh().finish(),travelIsletScenery().finish(),travelHamletScenery().finish()]) for(let i=0;i<ruin.length;i+=7){
    const color=(Math.round(ruin[i+3]*255)<<16)|(Math.round(ruin[i+4]*255)<<8)|Math.round(ruin[i+5]*255);
    m.vertex([ruin[i],ruin[i+1],ruin[i+2]],color);
  }
  appendGroveMesh(m,mushroomGlenMesh());
  appendGroveMesh(m,eastRangeScenery());
  appendGroveMesh(m,northTerraceScenery());
  appendGroveMesh(m,amber.undergrowth);
  appendGroveMesh(m,amberCampMesh());
  appendGroveMesh(m,amberCampFloor());
  appendGroveMesh(m,amberCrestScenery());
  appendGroveMesh(m,northMoorStoneCircle());
  appendGroveMesh(m,northMoorFlora());
  appendGroveMesh(m,forestWindFlowerMesh());
  appendGroveMesh(m,forestGladeFlora());
  appendGroveMesh(m,tidalCoveShoreDetails());
  const pennants=observationPennants().finish();
  for(let i=0;i<pennants.length;i+=7){
    const color=(Math.round(pennants[i+3]*255)<<16)|(Math.round(pennants[i+4]*255)<<8)|Math.round(pennants[i+5]*255);
    m.vertex([pennants[i],pennants[i+1],pennants[i+2]],color,pennants[i+6]);
  }
  // Keep the new regional foliage at the tail: original static ranges
  // retain their offsets and distant town ranges need not include it.
  appendGroveMesh(m,northMoorHeatherBanks());
  return {mesh:m,crowns,trunks};
}

export function sails() {
  return windmillRotor();
}

// Layers of distant crags and luminous cloud banks surround the island.
export function horizon() {
  return archipelago();
}
