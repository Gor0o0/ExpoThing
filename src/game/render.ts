import { riteScepter,riteDrone,riteSkyBeat,riteAura,riteYellowPose,riteYellowMotion,riteYellowLeg,riteBeamCue,riteNormalMotion,riteNormalLeg,riteStrideAccent,riteMovingAim,ritePrayerCue,ritePrayerChannel,ritePrayerChannelLeg,ritePrayerChannelWisp,ritePrayerChoiceGesture,ritePrayerChoiceLeg,riteDomainChoiceGesture,riteDomainChoiceArm,riteDomainChoiceLeg,ritePurityGesture,ritePurityLeg,riteChaosStages,riteChaosGesture,riteChaosLeg,riteSignatureIntro,ritePalmBloomCue,ritePalmGlyph,riteOathCue,riteOathInvocation,riteOathInvocationLeg,riteFieldCue,riteFieldGesture,riteFieldLeg,riteRedCue,riteRedGesture,riteRedLeg } from './empyrea';
import type {CoopPeer,CoopBasicVisual,CoopWind,CoopSurvey,CoopPing,CoopRotors} from './coop';
import {coopCastGeometry} from './coop-cast-visual';
import {coopBasicGeometry} from './coop-basic-visual';
import {coopWindGeometry} from './coop-wind-visual';
import {coopSurveyGeometry} from './coop-survey-visual';
import {coopPingGeometry} from './coop-ping-visual';
import {coopYukiPose,coopYukiWisps,type CoopActorCastVisual} from './coop-yuki-visual';
import {CoopDownVisual,COOP_DOWN_POSE,coopDownLeg,coopDownArm} from './coop-down-visual';
import {TIDE_STONE,tideStoneMesh} from './tide-stone';
import {WIND_FLOWER,flowerWindMesh} from './flower-wind';
import {AMBER_CAMP,AMBER_SATCHEL,amberCamperMesh,amberSatchelMesh} from './amber-camp';
import {TERRACE_CURRENTS,TERRACE_WIND_ROUTES,terraceWindMarkerMesh} from './terrace-wind';
import {EAST_LANTERNS,eastLanternMesh} from './east-lanterns';
import {ISLET_VANES,vaneStandMesh,vaneArrowMesh,vaneAligned,vaneAngle} from './islet-vanes';
import { bladeLighting, strikeAnticipationDim, spiritHitTint, spiritVisibility, easeSpiritVisibility, prismRefractionBeat, prismAirPressureBeat, validPrismProjection, type UV } from './combat-light';
import type { ExpoWebGLRenderingContext } from 'expo-gl';
import { mat4, quat } from 'gl-matrix';
import { Mesh, Point, clamp, TAU } from './mesh';
import { character } from './hero';
import { gliderMesh } from './glider';
import { crystalPositions, currents, height, mills, crownVisibility, trunkVisibility, windStation, stationLift, stationRotorPivot, puzzleMechanisms, puzzleReward, traversalTrial, trialCheckpoints, observationPosts, hubTravelGate, isletTravelGate } from './island';
import { windPlatforms, spirit, ribbon, ring, airShock, windSword, SWORD_GUARD, SWORD_TIP } from './wind';
import { Game, SENTRY_WINDUP, SENTRY_PULSE_RADIUS, type Enemy } from './play';
import { sentryBody,sentryTelegraph,sentryPulse } from './sentry-visual';
import { KEEPER, keeperHeight, keeperMesh, keeperMarker } from './quest';
import { MECHANIC, mechanicHeight, mechanicMesh } from './mechanic';
import { LEIA, leiaHeight, leiaMesh } from './observation';
import { WIND_CACHE_START,WIND_CACHE_LIFT,WIND_CACHE_RING,windCacheMarkerMesh,windCacheRingMesh } from './wind-cache';
import { travelGateCenter,travelGateRim,travelGateFlow } from './travel-glow';
import { coinPositions, coinMesh } from './currency';
import { MAIN_SHRINE, shrineSigil } from './objective';
import { gaitFoot, legIK, blink, CombatAnimator, mixPose, pulse, ultimateCue, ULT_DURATION, swordWrist, cameraImpactCue, divePose, diveAirAccent, diveAirLegCue, diveLandingLegCue, takeoffPose, recallFinishCue, sealCastCue, sealFlightLegCue, chargedThrustCue, counterSwordCue, lightTrailWeight, prismHoverPose } from './animation';
import { terrain, meadow, sails, village, stationRotor, trialRingMesh, springWaterMesh, cascadeWaterMesh } from './scenery';
import { vertex, fragment } from './shaders';
import { detailedWindmill, nativeWindmillRotor } from './models/windmillLod';
import { blenderPuzzleRotor } from './models/puzzleRotor';
import { detailedPuzzleRotor, nativePuzzleRotor } from './models/puzzleRotorLod';
import type { RenderQuality } from './render-quality';
import { postRenderer, type ScreenFx } from './post';
import { archipelago,type HorizonSpan } from './landscape';
import { appendStaticRange,clipFrustum,indexStaticTriangles,indexTownPages,staticPageRange,localMeshVisible,localSphereBounds,meshOriginRadius,orderedStaticRanges,packStaticParts,partitionStaticTriangles,refineStaticRanges,staticBounds,staticVisible,visibleRefinedStaticRanges,windCurrentBounds } from './static-visibility';
import { sceneBindings } from './scene-bindings';
import {cameraClearance,cameraBoomEye} from './camera-clearance';
import { oathSteadyView,type OathMotion } from './oath-camera';
import { authoredDomainEntryActive,domainEntryFrame,domainEntryGesture,DOMAIN_ENTRY_END } from './domain-entry';
import {photoLens,type PhotoZoom} from './photo-mode';
import { WindGeometry, chargedGatherBeat, chargedHandoffLight, type WindEvent } from './effects';
import { chooseSide, ruptureShot, stormShot } from './cinema';
import { stormBeat, INK_BEGIN, SKY_PULL } from './storm';
import { gateBeat, prismBeat } from './duel';
import { lineSpace, riftBeat, riftApertureBeat, WORLD_RETURN } from './rift';

function backdrop() {
  const m = new Mesh();
  for (const s of [-360, 360]) {
    m.quad([s, -360, -360], [s, 360, -360], [s, 360, 360], [s, -360, 360], 0);
    m.quad([-360, s, -360], [360, s, -360], [360, s, 360], [-360, s, 360], 0);
    m.quad([-360, -360, s], [360, -360, s], [360, 360, s], [-360, 360, s], 0);
  }
  return m;
}
function crystal() {
  const m = new Mesh();
  for (let i = 0; i < 6; i++) {
    const p = (j: number): Point => [
      0.232 * Math.sin((j * TAU) / 6),
      0,
      0.232 * Math.cos((j * TAU) / 6),
    ];
    m.tri(p(i), p(i + 1), [0, 0.34, 0], i % 2 ? 0x4dfaff : 0x15cdee, 0x93ffff, 0xffffff);
    m.tri(p(i), p(i + 1), [0, -0.37, 0], i % 2 ? 0x04cddd : 0x0876fb, 0x226cea, 0xb7ffff);
    m.tube(p(i), p(i + 1), 0.012, 0.012, 0xffef99, 4);
  }
  return m;
}

// Local active-state ring and terrain-following wind channel. These
// are owned by the two actual mechanisms, not by an avatar effect.
function puzzleBand(m:Mesh,a:Point,b:Point,c:Point,d:Point,edge:number,core:number){
  const emit=(p:Point,w:number)=>m.vertex(p,w>.5?0xc1ffed:0x5abfae,w);
  emit(a,edge);emit(b,edge);emit(c,core);
  emit(c,core);emit(d,core);emit(a,edge);
}
function puzzleGlow(){
  const m=new Mesh();
  const p=(a:number,r:number):Point=>[Math.cos(a)*r,Math.sin(a)*r,.07];
  for(let k=0;k<4;k++)for(let i=0;i<8;i++){
    const a=k*TAU/4+.10+i*.16,b=a+.16;
    puzzleBand(m,p(a,.80),p(b,.80),p(b,.845),p(a,.845),0,.92);
    puzzleBand(m,p(a,.895),p(b,.895),p(b,.845),p(a,.845),0,.92);
  }
  return m;
}
function puzzleCircuit(index:number){
  const m=new Mesh(),p=puzzleMechanisms[index],r=puzzleReward;
  const dx=r.x-p.x,dz=r.z-p.z,len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len;
  const q=(t:number,s:number):Point=>{
    const x=p.x+dx*t+nx*s*.035,z=p.z+dz*t+nz*s*.035;
    return [x,height(x,z)+.135,z];
  };
  for(let i=5;i<20;i++){
    const a=i/20,b=(i+1)/20;
    puzzleBand(m,q(a,-1.7),q(b,-1.7),q(b,0),q(a,0),0,.9);
    puzzleBand(m,q(a,1.7),q(b,1.7),q(b,0),q(a,0),0,.9);
  }
  return m;
}
// Only the currently expected trial point lights up. Reuse the
// authored terrain-conforming outline and keep the guide faint and local.
function activeTrialRing(index:number){
  const m=new Mesh(),data=trialRingMesh(index).finish();
  for(let i=0;i<data.length;i+=7){
    const c=(Math.round(data[i+3]*255)<<16)|(Math.round(data[i+4]*255)<<8)|Math.round(data[i+5]*255);
    m.vertex([data[i],data[i+1],data[i+2]],c,.86);
  }
  return m;
}
function trialBeacon(index:number){
  const m=new Mesh(),p=trialCheckpoints[index],base=height(p.x,p.z)+.16;
  for(const [dx,dz] of [[1,0],[0,1]]){
    const a:Point=[p.x-dx*.13,base,p.z-dz*.13],b:Point=[p.x+dx*.13,base,p.z+dz*.13];
    const c:Point=[p.x+dx*.033,base+1.63,p.z+dz*.033],d:Point=[p.x-dx*.033,base+1.63,p.z-dz*.033];
    m.vertex(a,0x70e2c4,.75);m.vertex(b,0x70e2c4,.75);m.vertex(c,0xc1ffed,0);
    m.vertex(c,0xc1ffed,0);m.vertex(d,0xc1ffed,0);m.vertex(a,0x70e2c4,.75);
  }
  return m;
}
const identity = mat4.create();
function at(x: number, y: number, z: number, parent = identity) {
  return mat4.translate(mat4.create(), parent, [x, y, z]);
}
function scale(m: mat4, s: number) {
  return mat4.scale(m, m, [s, s, s]);
}

// Solve the blade around the physical grip. A shortest-arc orientation blend
// lets the sword clear the head at full extension and return to the wrist.
function pointSword(m:mat4,azimuth:number,elevation:number,twist:number,weight:number){
  if(weight<=0)return;
  const target=mat4.create();
  mat4.rotateY(target,target,azimuth);
  mat4.rotateX(target,target,Math.PI*.5-elevation);
  mat4.rotateY(target,target,twist);
  const a=mat4.getRotation(quat.create(),m),b=mat4.getRotation(quat.create(),target);
  const q=quat.slerp(a,a,b,clamp(weight));
  mat4.fromRotationTranslation(m,q,[m[12],m[13],m[14]]);
}

export function renderer(gl: ExpoWebGLRenderingContext) {
  const program = gl.createProgram()!;
  function attach(type: number, source: string) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(shader) || 'Shader error');
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER, vertex);
  attach(gl.FRAGMENT_SHADER, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program) || 'Link error');
  gl.useProgram(program);
  const loc = (name: string) => gl.getUniformLocation(program, name)!;
  const vp = loc('viewProjection'),
    model = loc('model'),
    eye = loc('eye'),
    hero = loc('hero'),
    time = loc('time'),
    mode = loc('mode'), fxOpacity=loc('fxOpacity'),spiritOpacity=loc('spiritOpacity'),postMask=loc('postMask'),magicLight=loc('magicLight'),
    axisLoc=loc('riftAxis'),phaseLoc=loc('riftPhase'),moodLoc=loc('mood'),riteSkyLoc=loc('riteSky');
  const attrs = ['position', 'color', 'wind'].map((name) => gl.getAttribLocation(program, name));
  attrs.forEach((a) => gl.enableVertexAttribArray(a));
  const buffers: WebGLBuffer[] = [];
  const bindings=sceneBindings(gl,attrs,model,mode,fxOpacity,identity);
  function upload(mesh: Mesh|Float32Array,allowIndex=false,localCull=false,prepacked?:NonNullable<ReturnType<typeof indexStaticTriangles>>) {
    const buffer = gl.createBuffer()!;
    buffers.push(buffer);
    const data = mesh instanceof Float32Array?mesh:mesh.finish(),count=data.length/7;
    const packed=prepacked??(allowIndex?indexStaticTriangles(data):null);
    const localBounds=localCull?staticBounds(data):null;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, packed?.data??data, gl.STATIC_DRAW);
    const indexBuffer=packed?gl.createBuffer():null;
    // The packed vertex buffer would be incomplete without its indices.
    // If creating the optional element buffer fails, restore the original.
    if(indexBuffer&&packed){
      buffers.push(indexBuffer);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,packed.indices,gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);
    }else if(packed)gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    const bind=(matrix:mat4,kind:number,opacity:number)=>{
      bindings.array(buffer);
      if(indexBuffer)bindings.element(indexBuffer);
      bindings.layout(buffer);
      bindings.material(matrix,kind,opacity);
    };
    const submit=(first:number,size:number)=>{
      if(indexBuffer)gl.drawElements(gl.TRIANGLES,size,gl.UNSIGNED_SHORT,first*2);
      else gl.drawArrays(gl.TRIANGLES,first,size);
    };
    const draw=(matrix = identity, kind = 0, opacity=1, first=0, size=count-first)=>{
      bind(matrix,kind,opacity);submit(first,size);
    };
    // These contiguous ranges share all binding/state setup.
    return Object.assign(draw,{visible:(matrix:mat4,clip:ReturnType<typeof clipFrustum>,riftOpen=0)=>!localBounds||localMeshVisible(localBounds,matrix,clip,riftOpen),ranges:(ranges:readonly {first:number;count:number}[],matrix=identity,kind=0,opacity=1)=>{
      if(!ranges.length)return;
      bind(matrix,kind,opacity);
      for(const r of ranges)submit(r.first,r.count);
    }});
  }
  const plane = new Mesh(),
    star = new Mesh();
  plane.quad([-280, 0, -280], [280, 0, -280], [280, 0, 280], [-280, 0, 280], 0);
  star.tri([-0.037, 0, 0], [0.037, 0, 0], [0, 0.14, 0], 0xffffce);
  star.tri([-0.037, 0, 0], [0.037, 0, 0], [0, -0.14, 0], 0xffffce);
  star.tri([0, 0.034, 0], [0, -0.034, 0], [0.1, 0, 0], 0xffffff);
  star.tri([0, 0.034, 0], [0, -0.034, 0], [-0.1, 0, 0], 0xffffff);
  const {data:terrainData,ranges:terrainCoarse}=partitionStaticTriangles(terrain().finish());
  const terrainRanges=refineStaticRanges(terrainData,terrainCoarse,192);
  const horizonSpans:HorizonSpan[]=[];
  const horizonMesh=archipelago(horizonSpans).finish();
  const horizonCoarse=horizonSpans.map(r=>({...r,bounds:staticBounds(horizonMesh.subarray(r.first*7,(r.first+r.count)*7))}));
  // Refine distant silhouettes only at the frustum edge, retaining their
  // ordered Uint16 offsets and the original three-submission budget.
  const horizonRanges=refineStaticRanges(horizonMesh,horizonCoarse,192);
  const sky = upload(backdrop()),
    sea = upload(plane),
    far = upload(horizonMesh,true),
    ground = upload(terrainData,true);
  const springMesh=springWaterMesh().finish(),spring=upload(springMesh),springBounds=staticBounds(springMesh);
  const cascadeMesh=cascadeWaterMesh().finish(),cascade=upload(cascadeMesh),cascadeBounds=staticBounds(cascadeMesh);
  const villageData=village();
  const villageMesh=villageData.mesh.finish();
  const trunks=villageData.trunks.map(t=>({...t,opacity:1,target:1,bounds:staticBounds(villageMesh.subarray(t.first*7,(t.first+t.count)*7))}));
  const trunkEnd=trunks.reduce((n,t)=>n+t.count,0);
  // Village/ruins/decorative tail is opaque but its existing triangle
  // order still matters for occasional coincident depth values. Keep the
  // uploaded mesh untouched, including the individually fading trunks.
  // Batch conservative consecutive bounds once and submit up to four
  // spans of the original buffer, not a draw call per world object.
  const townCoarse=orderedStaticRanges(villageMesh,trunkEnd);
  const townRanges=refineStaticRanges(villageMesh,townCoarse,96);
  // Preserve all original global offsets: only the GPU storage format
  // changes. Each fade draw/opaque culling span visits its local page;
  // a range crossing the existing block seam stays in original order.
  function uploadTown(){
    const townIndexedPages=indexTownPages(villageMesh,townCoarse);
    if(!townIndexedPages)return upload(villageMesh,true);
    const pages=townIndexedPages.map(p=>({first:p.first,count:p.count,draw:upload(villageMesh.subarray(p.first*7,(p.first+p.count)*7),false,false,p.packed)}));
    const draw=(matrix=identity,kind=0,opacity=1,first=0,size=villageMesh.length/7-first)=>{
      for(const p of pages){const range=staticPageRange({first,count:size},p);if(range)p.draw(matrix,kind,opacity,range.first,range.count);}
    };
    return Object.assign(draw,{ranges:(ranges:readonly {first:number;count:number}[],matrix=identity,kind=0,opacity=1)=>{
      for(const p of pages){const local:{first:number;count:number}[]=[];
        for(const r of ranges){const part=staticPageRange(r,p);if(part)local.push(part);}
        p.draw.ranges(local,matrix,kind,opacity);
      }
    }});
  }

  // Vegetation keeps its original order, per-tile/per-crown bounds and
  // fade state while sharing two material buffers. Merge only adjacent
  // visible opaque runs; transparent crowns keep their old sorted draws.
  const crownPack=packStaticParts(villageData.crowns.map(c=>c.mesh.finish()));
  const crownDraw=upload(crownPack.data,true);
  const crowns=villageData.crowns.map(({x,y,z,s},i)=>({x,y,z,s,...crownPack.ranges[i],opacity:1}));
  const grassTiles=meadow(),grassPack=packStaticParts(grassTiles.map(tile=>tile.mesh.finish()));
  const grass=grassTiles.map(({x,z},i)=>({x,z,...grassPack.ranges[i]})),grassDraw=upload(grassPack.data),
    town = uploadTown(),
    mill = upload(sails(),false,true),
    nativeMill = upload(nativeWindmillRotor(),false,true),
    gem = upload(crystal(),false,true),
    spark = upload(star,false,true);
  const mechanic=upload(mechanicMesh(),false,true),observer=upload(leiaMesh(),false,true),amberCamper=upload(amberCamperMesh(),false,true),amberSatchel=upload(amberSatchelMesh(),false,true);
  const travelRim=upload(travelGateRim()),travelFlow=upload(travelGateFlow());
  const pathLights=[upload(eastLanternMesh(false),false,true),upload(eastLanternMesh(true),false,true)];
  const vaneStand=upload(vaneStandMesh(),false,true),vaneArrows=[upload(vaneArrowMesh(false),false,true),upload(vaneArrowMesh(true),false,true)];
  const cacheMarker=upload(windCacheMarkerMesh()),cacheRing=upload(windCacheRingMesh());
  const keeper=upload(keeperMesh(),false,true),questOffer=upload(keeperMarker(false),false,true),questReturn=upload(keeperMarker(true),false,true),coin=upload(coinMesh(),false,true);
  const stationWheel=upload(stationRotor(),false,true);
  const puzzleWheel=upload(blenderPuzzleRotor(),false,true),nativePuzzleWheel=upload(nativePuzzleRotor(),false,true),puzzleRing=upload(puzzleGlow()),puzzleChannels=puzzleMechanisms.map((_,i)=>upload(puzzleCircuit(i)));
  const trialRings=[upload(activeTrialRing(-1)),...trialCheckpoints.map((_,i)=>upload(activeTrialRing(i)))],
    trialBeacons=trialCheckpoints.map((_,i)=>upload(trialBeacon(i)));
  const shrineReady=upload(shrineSigil(false),false,true),shrineComplete=upload(shrineSigil(true),false,true);
  const platformMesh=windPlatforms().finish(),platforms=upload(platformMesh),platformBounds=staticBounds(platformMesh);
  const streakMesh=ribbon().finish(),streak=upload(streakMesh),streakRadius=meshOriginRadius(streakMesh);
  const routeWindMarkers=TERRACE_WIND_ROUTES.map((_,i)=>upload(terraceWindMarkerMesh(i),false,true));
  const currentBounds=new Map([...currents,...TERRACE_CURRENTS,stationLift,WIND_CACHE_LIFT].map(c=>[c,windCurrentBounds(c,streakRadius*2.3)]));
  const foe=upload(spirit(),false,true),sentryFoe=upload(sentryBody(),false,true),danger=upload(ring(),false,true),shock=upload(airShock());
  const swordGeometry=windSword(),blade=upload(swordGeometry.body),bladeLight=upload(swordGeometry.light),riteStaff=upload(riteScepter(),false,true),riteWisp=upload(riteDrone(),false,true),riteGlow=upload(riteAura(),false,true),ritePalm=upload(ritePalmGlyph(),false,true);
  const worldFxBuffer=gl.createBuffer()!;buffers.push(worldFxBuffer);
  const windGeometry=new WindGeometry(true);
  let coopCastMesh:Mesh|undefined,coopBasicMesh:Mesh|undefined,coopWindMesh:Mesh|undefined,coopSurveyMesh:Mesh|undefined,coopPingMesh:Mesh|undefined;
  const sentryFxMesh=new Mesh(),sentryBuffer=gl.createBuffer()!;buffers.push(sentryBuffer);
  const flowerMesh=new Mesh(),flowerBuffer=gl.createBuffer()!;buffers.push(flowerBuffer);
  const tideMesh=new Mesh();tideStoneMesh(tideMesh,TIDE_STONE.top);const tideStoneDraw=upload(tideMesh.finish());
  const geodeBuffer=gl.createBuffer()!;buffers.push(geodeBuffer);
  const sailMesh=new Mesh(),sailBuffer=gl.createBuffer()!;buffers.push(sailBuffer);
  function dynamic(data:Float32Array,buffer:WebGLBuffer,kind:number,opacity:number){
    bindings.array(buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);
    bindings.layout(buffer);
    bindings.material(identity,kind,opacity);
    gl.drawArrays(gl.TRIANGLES,0,data.length/7);
  }
  const players = [0, 1].map((i) => {
    const c = character(i);
    return {
      body: upload(c.body,false,i===1),
      head: upload(c.head,false,i===1),
      arm: upload(c.arm,false,i===1), forearm:upload(c.forearm,false,i===1), hand:upload(c.hand,false,i===1),
      leg: upload(c.leg,false,i===1), shin:upload(c.shin,false,i===1), foot:upload(c.foot,false,i===1),
      ribbon:upload(c.ribbon,false,i===1), ribbonMid:upload(c.ribbonMid,false,i===1), ribbonTip:upload(c.ribbonTip,false,i===1),
      eyes:upload(c.eyes,false,i===1), ears:c.ears.map(m=>upload(m,false,i===1)),
    };
  });
  gl.enable(gl.DEPTH_TEST);
  const view = mat4.create(),
    projection = mat4.create();

  let frame = 0;
  const millDetail:(boolean|undefined)[]=mills.map(()=>undefined);
  const puzzleDetail:(boolean|undefined)[]=puzzleMechanisms.map(()=>undefined);
  let millQuality:RenderQuality|undefined;
  // Resolve the most recent effect of each kind with a single backwards
  // scan instead of copying and sorting the event queue every frame.
  const strikeKinds=new Set<WindEvent['kind']>(['slash','plunge','heavystrike','counterstrike','skillburst','recallburst']);
  let usingPost=false;
  let post:ReturnType<typeof postRenderer>|null=null;
  try{post=postRenderer(gl);}catch(error){console.warn('Post shaders unavailable; falling back to direct renderer',error);}
  function sceneBlend(src:number,dst:number){
    if(usingPost)gl.blendFuncSeparate(src,dst,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    else gl.blendFunc(src,dst);
  }
  function project(v:mat4,x:number,y:number,z:number):[number,number]{
    const w=v[3]*x+v[7]*y+v[11]*z+v[15];
    if(w<=.001)return [.5,.5];
    return [clamp(.5+(v[0]*x+v[4]*y+v[8]*z+v[12])*.5/w,.02,.98),
            clamp(.5+(v[1]*x+v[5]*y+v[9]*z+v[13])*.5/w,.02,.98)];
  }
  let riteSkyKey=-1,riteSkyYaw=0,oathViewKey=-1,oathViewPortrait=false,oathViewMotion:OathMotion|null=null,oathViewAt=-1;
  let domainViewKey=-1,domainViewPortrait=false,domainViewMotion:OathMotion|null=null,domainViewAt=-1;
  let trackX=0,trackZ=0,trackY=0,lastTrack=-1,lastShoreRecovery=0,lastVillageReturn=0, cameraPull=0, obstacleBoom=1, compactCrossing=0, castOrbit=0, castKey=-Infinity;
  let counterView=0,counterLookX=0,counterLookZ=0;
  let spiritFade=new WeakMap<Enemy,number>();
  type DrawPart=ReturnType<typeof upload>;
  type PosePart={draw:DrawPart;matrix:mat4};
  let poses:{time:number;hero:number;parts:PosePart[]}[]=[];

  let stepEvents:{time:number;x:number;y:number;z:number;side:number}[]=[];let lastStep=-1;
  const combatAnimator=new CombatAnimator();
  const smooth=(x:number)=>{const u=clamp(x);return u*u*(3-2*u);};
  function luminous(draw:DrawPart,m:mat4,alpha:number,glow=false){
    if(alpha<.005)return;
    if(glow){
      sceneBlend(gl.SRC_ALPHA,gl.ONE);draw(m,7,alpha*.65);
    }
    sceneBlend(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);draw(m,6,alpha);
  }
  const localDownVisual=new CoopDownVisual(),remoteDownVisual=new CoopDownVisual();
  function draw(g: Game, logicalSize?:{width:number;height:number;photoZoom?:PhotoZoom}, peer?:CoopPeer|null,trainingEnemy?:Enemy|null,coopCasts?:readonly CoopActorCastVisual[],coopBasics?:readonly CoopBasicVisual[],coopWind?:CoopWind|null,coopActor?:0|1|null,coopSurvey?:CoopSurvey|null,coopFrameDt?:number,coopPings?:readonly CoopPing[],roomRotors?:{state:CoopRotors;received:number}) {
    const visibleEnemies=trainingEnemy?[...g.enemies,trainingEnemy]:g.enemies;
    // Limit pending native batches so touch input stays in sync on slower GPUs.
    if (++frame % 2 === 0) gl.flushEXP?.();
    const { x, y, z, pitch, yaw, time: t } = g;
    const w = gl.drawingBufferWidth,
      h = gl.drawingBufferHeight;
    if (!w || !h) return;
    const dt=lastTrack<0?0:Math.min(.05,Math.max(0,t-lastTrack));
    const localDown=localDownVisual.sample(coopActor??null,g.hp,coopFrameDt??dt),remoteDown=remoteDownVisual.sample(peer?.connected?peer.id:null,peer?.hp??5,coopFrameDt??dt);
    const down=COOP_DOWN_POSE;
    if(lastTrack<0 || t<lastTrack || g.shoreRecoveryCount!==lastShoreRecovery || g.villageReturnCount!==lastVillageReturn || Math.hypot(x-trackX,z-trackZ)>15){combatAnimator.reset();trackX=x;trackZ=z;trackY=y;poses=[];windGeometry.reset();stepEvents=[];lastStep=-1;cameraPull=0;obstacleBoom=1;compactCrossing=0;counterView=counterLookX=counterLookZ=0;castKey=-Infinity;oathViewKey=-1;oathViewMotion=null;oathViewAt=-1;domainViewKey=-1;domainViewMotion=null;domainViewAt=-1;spiritFade=new WeakMap<Enemy,number>();}
    else {
      const rate=g.ultimateLeft>0?8:g.attackLeft>0||g.skillLeft>0||g.heavyLeft>0?.29:combatAnimator.current.weight>.02?1.7:8;
      const ease=1-Math.exp(-rate*dt);
      trackX+=(x-trackX)*ease;trackZ+=(z-trackZ)*ease;trackY+=(y-trackY)*(g.plungeActive?1-Math.exp(-dt*2.7):ease);
    }
    lastTrack=t;lastShoreRecovery=g.shoreRecoveryCount;lastVillageReturn=g.villageReturnCount;
    const landingAge=g.ultimateLeft>0||g.dashLeft>0||g.skillLeft>0||g.attackLeft>0||g.heavyLeft>0?1:t-g.plungeLandAt;
    const dive=divePose(g.plungeActive,g.plungeElapsed,landingAge);
    const lastRecall=landingAge<.67&&!g.air&&!g.plungeActive?g.fxEvents.find(e=>e.kind==='recallburst'&&Math.abs(e.time-g.plungeLandAt)<.001):undefined;
    const recallFinish=recallFinishCue(landingAge,lastRecall?.variant??0,g.pace);
    const glideFraming=smooth(g.glideOpen);
    const cameraJump=g.air&&g.attackLeft<=0&&g.dashLeft<=0?
      smooth((t-g.jumpAt)/.155)*(1-dive.weight)*(1-glideFraming):0;
    const jump=g.ultimateLeft<=0?cameraJump:0;
    const cue=combatAnimator.sample(t,g.lastAttack,g.combo,g.dashLeft>0||g.ultimateLeft>0||g.skillLeft>0||g.heavyLeft>0||g.air&&g.attackLeft<=0||g.attackLeft<=0&&g.direction().len>.18);
    const crossing=g.combo===3&&cue.weight>.002;
    // The compact layout puts Seal and ultimate inside the crossing path.
    // Reserve room only for this wide third stroke; retain the larger-screen
    // cinematic framing and ease out instead of snapping on a chained hit.
    const compact=logicalSize?smooth((380-logicalSize.height)/30)*smooth((844-logicalSize.width)/204):0;
    const compactTarget=crossing?compact*cue.weight:0;
    compactCrossing+=(compactTarget-compactCrossing)*(1-Math.exp(-dt*(compactTarget>compactCrossing?18:6)));
    if(compactCrossing<.00001)compactCrossing=0;
    const combatView=compactCrossing*1.35+cue.weight*(Math.max(0,1.51-w/h)*(crossing?5.5:2.6)+.22);
    cameraPull+=(cue.camera-cameraPull)*(1-Math.exp(-dt*(cue.camera>cameraPull?(crossing?10.2:7.8):4.2)));
    const heavyPhase=g.heavyLeft>0?1-g.heavyLeft/1.05:0,heavyPose=g.heavyLeft>0?smooth(heavyPhase/.18)*(1-smooth((heavyPhase-.68)/.32)):0;
    // A counter follows a lateral dodge, so its independent wave can
    // otherwise unfold outside the fixed combat shot. Follow the centre
    // of the action only for this move; keep the player's orbit untouched.
    const counterWeight=g.counterMode&&g.heavyLeft>0?smooth(heavyPhase/.18)*(1-smooth((heavyPhase-.78)/.22)):0;
    const counterTowardCamera=Math.max(0,Math.cos(g.heavyAngle+yaw));
    const counterDistance=counterWeight*(2.15+counterTowardCamera*.75+compact*.55);
    counterView+=(counterDistance-counterView)*(1-Math.exp(-dt*(counterDistance>counterView?10:4.7)));
    if(counterView<.00001)counterView=0;
    const counterX=x-trackX+Math.sin(g.heavyAngle)*2.1,counterZ=z-trackZ+Math.cos(g.heavyAngle)*2.1;
    const counterLimit=Math.min(1,4.2/Math.max(.001,Math.hypot(counterX,counterZ)));
    const aimEase=1-Math.exp(-dt*(counterWeight>0?10:6));
    counterLookX+=(counterX*counterLimit*counterWeight*.78-counterLookX)*aimEase;
    counterLookZ+=(counterZ*counterLimit*counterWeight*.78-counterLookZ)*aimEase;
    if(Math.hypot(counterLookX,counterLookZ)<.00001)counterLookX=counterLookZ=0;
    const skillPhase=g.skillLeft>0?1-g.skillLeft/1.28:0,skillPose=g.skillLeft>0?smooth(skillPhase/.20)*(1-smooth((skillPhase-.72)/.28)):0;
    const charged=chargedThrustCue(g.heavyLeft>0&&!g.counterMode?1.05-g.heavyLeft:0);
    const counter=counterSwordCue(g.heavyLeft>0&&g.counterMode?1.05-g.heavyLeft:0);
    const seal=sealCastCue(g.skillLeft>0?1.28-g.skillLeft:0);
    const sealFraming=skillPose*(1-.35*smooth((skillPhase-.52)/.38));
    const ascent=takeoffPose(t-g.jumpAt),ascentWeight=ascent.weight*jump*(1-skillPose);
    // Domain effects are optional and only owned by the experimental Yuki cast.
    let riteCast:WindEvent|undefined;
    if(g.riteActive)for(let i=g.fxEvents.length-1;i>=0;i--){
      const e=g.fxEvents[i];if((e.rite?.type==='domain'&&g.rite.phase==='domain')||(e.rite?.type==='oath'&&t-e.time<2.3)){riteCast=e;break;}
    }
    const riteBeat=riteCast?riteSkyBeat(riteCast.rite!.type as 'domain'|'oath',t-riteCast.time):{strength:0,red:0};
    if(riteCast&&riteCast.id!==riteSkyKey){
      if(riteCast.rite?.type==='domain'||riteSkyKey<0)riteSkyYaw=yaw;
      riteSkyKey=riteCast.id;
    }
    if(!riteCast)riteSkyKey=-1;
    const intro=riteCast?.rite?.type==='domain'?riteSignatureIntro(t-riteCast.time):{shot:0,palm:0};
    const oath=riteCast?.rite?.type==='oath'?riteOathCue(t-riteCast.time):{pose:0,raise:0,open:0,frame:0,lift:0};
    const domainEntry=authoredDomainEntryActive(g);
    const introView=domainEntry?0:intro.shot;
    // Quarter-turn only, avoiding a sudden 180-degree reversal of the
    // input camera. Existing sky, selection window and gameplay are intact.
    const introAngle=riteCast?.rite?.type==='domain'?Math.atan2(Math.sin(-riteCast.angle+.34-yaw),Math.cos(-riteCast.angle+.34-yaw)):0;
    // The local Chaos arch briefly needs a wider view; never touch the
    // normal camera, sky grading, or user input outside that event.
    let chaosFraming=0;
    if(g.riteActive)for(let i=g.fxEvents.length-1;i>=0;i--){
      const e=g.fxEvents[i];if(e.rite?.type==='chaos'&&t-e.time<1.5){
        const beat=riteChaosStages(t-e.time);chaosFraming=Math.max(beat.arch,beat.burst);break;
      }
    }
    // Frame the *captured* remote area, not the live enemy or caster.
    // The opening close-up still owns its camera. Never rotate user yaw.
    let riteFrame=0,riteDX=0,riteDZ=0;
    if(g.riteActive)for(let i=g.fxEvents.length-1;i>=0;i--){
      const e=g.fxEvents[i];if(!e.rite)continue;
      const age=t-e.time,end=e.rite.type==='domain'?8:e.rite.type==='prayer'?5:e.rite.type==='oath'?2.3:e.rite.type==='chaos'||e.rite.type==='purity'?1.5:e.rite.type==='blue'?1.3:.85;
      if(age>=end)continue;
      const dx=e.x-x,dz=e.z-z,len=Math.hypot(dx,dz),weight=smooth(age/.15)*smooth((end-age)/.23)*(1-introView);
      riteFrame=Math.min(3.2,len*.34)*weight;const q=Math.min(.32,3/Math.max(1,len))*weight;
      riteDX=dx*q;riteDZ=dz*q;break;
    }
    const aspect = w / h,
      dist = (aspect < 1 ? 4.65 : 5.25) + Math.min(g.pace,12) * 0.045 + cameraPull+combatView+skillPose*1.25+sealFraming*2.35+heavyPose*.55+counterView+.98*dive.camera+.17*cameraJump+1.15*glideFraming+1.35*riteBeat.strength+1.55*chaosFraming-2.70*introView+.95*oath.frame+riteFrame;
    const elapsed=g.ultimateLeft>0?ULT_DURATION-g.ultimateLeft:0;
    const ult=g.ultimateLeft>0?elapsed/ULT_DURATION:0;
    const uc=ultimateCue(elapsed);
    const dramatic=g.ultimateLeft>0?uc.orbit:0;
    const stage=g.ultimateLeft>0?elapsed:-1;
    const storm=stage>=.10&&stage<WORLD_RETURN;
    let slashEvent: WindEvent|undefined,burstEvent: WindEvent|undefined,
      dashEvent: WindEvent|undefined,castEvent: WindEvent|undefined;
    for(let i=g.fxEvents.length-1;i>=0;i--){
      const e=g.fxEvents[i];
      if(!slashEvent&&strikeKinds.has(e.kind))slashEvent=e;
      if(e.kind==='burst'&&!burstEvent)burstEvent=e;
      if(e.kind==='dash'&&!dashEvent)dashEvent=e;
      if(e.kind==='ultimate'&&!castEvent)castEvent=e;
    }
    if(castEvent&&g.ultimateLeft>0&&castEvent.id!==castKey){
      castKey=castEvent.id;
      castOrbit=chooseSide(castEvent);
      // Do not carry dash ribbons or prior poses across a hard shot cut.
      windGeometry.reset();poses=[];
    }
    const punchEvent=slashEvent;
    const punchStrength=punchEvent?.kind==='slash'?(punchEvent.combo>=3?.15:.075):punchEvent?.kind==='plunge'||punchEvent?.kind==='recallburst'?.20:.13;
    const punch=stage>=0||!punchEvent?cameraImpactCue(-1,0):cameraImpactCue(t-punchEvent.time,punchStrength,punchEvent.kind==='plunge'||punchEvent.kind==='recallburst');
    const punchAngle=punchEvent?.angle??g.face;
    const cameraYaw=yaw+cue.roll*.026+.077*dive.twist+.33*sealFraming+clamp(introAngle,-1.12,1.12)*introView;
    const cameraPitch=pitch+.042*cue.weight+.034*cue.heavy+.12*dive.camera+.081*cameraJump-.18*riteBeat.strength+.025*chaosFraming+.04*introView-.10*oath.frame;
    const framing=cameraPull*.37;
    let aimX=trackX+Math.sin(g.face)*framing+(g.skillX-trackX)*sealFraming*.30,aimZ=trackZ+Math.cos(g.face)*framing+(g.skillZ-trackZ)*sealFraming*.30;
    // A restrained lateral follow leaves visible travel in both directions
    // without shrinking the actor behind the touch buttons.
    const rightX=Math.cos(cameraYaw),rightZ=Math.sin(cameraYaw);
    const framingSide=((x-aimX)*rightX+(z-aimZ)*rightZ)*compactCrossing*.68;
    aimX+=rightX*framingSide+counterLookX+riteDX;aimZ+=rightZ*framingSide+counterLookZ+riteDZ;
    const shake=cue.impact*.008*Math.sin((t-g.lastAttack)*37);
    let cx = aimX - Math.sin(cameraYaw) * Math.cos(cameraPitch) * dist+shake,
      cz = aimZ + Math.cos(cameraYaw) * Math.cos(cameraPitch) * dist;
    let cy = Math.max(trackY+1.66+Math.sin(cameraPitch)*dist+shake,height(cx,cz)+.53);
    let lookX=aimX,lookZ=aimZ,lookY=trackY+1.66+cue.lift*.12+cameraPull*.24+sealFraming*1.48-counterView*.13+.42*glideFraming+.32*chaosFraming-.27*introView+.77*oath.frame;
    cy+=sealFraming*.85;
    let lens=(aspect<1?1.22:1.0)+cue.impact*.009-punch.zoom+.09*riteBeat.strength;
    let roll=cue.roll*.066+punch.roll*Math.cos(punchAngle-yaw)+.035*introView;
    // Near-static world framing, with only a tiny reactive camera movement.
    cx-=Math.sin(punchAngle)*punch.kick;cz-=Math.cos(punchAngle)*punch.kick;cy+=punch.lift;
    lookY+=punch.lift*.26;
    if(dive.camera>0||cameraJump>0){
      // Bias towards the floor on approach, track the actual impact. A
      // tall jump must never leave the actor below the bottom of the lens.
      const flight=Math.max(dive.camera,cameraJump);
      const vertical=y-Math.min(2.4,Math.max(0,y-g.supportY))*.31-trackY;
      const followX=(x-trackX)*flight*.61,followZ=(z-trackZ)*flight*.61;
      lookX+=followX;lookZ+=followZ;cx+=followX;cz+=followZ;
      lookY+=flight*(vertical-.18);
      cy=Math.max(cy+flight*vertical,height(cx,cz)+.53);
      roll+=.065*dive.twist;
    }
    if(storm&&castEvent){
      const shot=stormShot(castEvent,stage,castOrbit||1,uc.lift);
      [cx,cy,cz]=shot.eye;[lookX,lookY,lookZ]=shot.target;
      lens=shot.fov;roll=shot.roll;
    }else if(stage>=WORLD_RETURN&&castEvent){
      const shot=ruptureShot(castEvent,stage,castOrbit||1,{
        eye:[cx,cy,cz],target:[lookX,lookY,lookZ],fov:lens,roll
      });
      [cx,cy,cz]=shot.eye;[lookX,lookY,lookZ]=shot.target;
      lens=shot.fov;roll=shot.roll;
    }
    // Domain entry owns a distinct portrait/reveal cut while the existing
    // selection clock is live. It shares the safe shoulder motion with Oath,
    // but hands off immediately when the user commits an early final cast.
    let domainProtected=false,domainSkyYaw=riteSkyYaw,domainSkyScale=1;
    if(domainEntry&&riteCast?.rite?.type==='domain'&&stage<0){
      const age=t-riteCast.time,normal={eye:[cx,cy,cz] as Point,look:[lookX,lookY,lookZ] as Point,lens,roll};
      const shot=domainEntryFrame(age,[x,y,z],[riteCast.x,riteCast.y,riteCast.z],riteCast.angle,normal,aspect);
      if(domainViewKey!==riteCast.id||domainViewPortrait!==shot.portrait){
        domainViewKey=riteCast.id;domainViewPortrait=shot.portrait;domainViewMotion=null;domainViewAt=t;
      }
      const safe=oathSteadyView(shot.look,shot.eye,[x,y+1.5,z],shot.portrait?null:[riteCast.x,riteCast.y+1.4,riteCast.z],domainViewMotion,t-domainViewAt,shot.returnWeight);
      domainViewAt=t;[lookX,lookY,lookZ]=shot.look;[cx,cy,cz]=safe?.eye??shot.eye;lens=shot.lens;roll=shot.roll;
      if(safe){domainViewMotion=safe;obstacleBoom=1;domainProtected=true;}
      if(!shot.portrait){
        // The reveal briefly centers the red celestial body above the
        // actual viewing direction, then hands its original world anchor
        // back with the shot weight. Oath and later Domain sky stay exact.
        const yawForShot=-Math.atan2(cx-lookX,cz-lookZ),delta=yawForShot-riteSkyYaw;
        domainSkyYaw=riteSkyYaw+shot.returnWeight*Math.atan2(Math.sin(delta),Math.cos(delta));
        // Lift the temporary horizon disc above the local rooftops; the
        // ordinary 0.16 sky elevation returns exactly as this cut ends.
        domainSkyScale=1-.58*shot.returnWeight;
      }
    }else if(domainViewKey>=0){
      const recovery=g.riteActive&&!g.coopTraining&&stage<0&&!g.paused&&!g.air&&g.dashLeft<=0&&g.rite.phase==='domain'&&domainViewMotion?.constrained;
      if(recovery){
        const desired:Point=[cx,cy,cz];
        const safe=oathSteadyView([lookX,lookY,lookZ],desired,[x,y+1.5,z],null,domainViewMotion,t-domainViewAt,0);
        domainViewAt=t;
        if(safe){[cx,cy,cz]=safe.eye;domainViewMotion=safe;obstacleBoom=1;domainProtected=true;}
        if(!safe||!safe.constrained){domainViewKey=-1;domainViewMotion=null;}
      }else{domainViewKey=-1;domainViewMotion=null;}
    }
    // Oath alone owns this cut. The portrait tracks the invocation, then a
    // separate reverse angle reveals the captured footprint and falling light.
    // Return on a curved boom so opposing user yaw cannot cross the subject.
    let oathProtected=false,oathShot=false;
    if(riteCast?.rite?.type==='oath'&&riteCast.rite.strength>0&&!g.coopTraining&&
       stage<0&&!g.paused&&!g.air&&g.dashLeft<=0&&g.rite.phase!=='domain'){
      const age=t-riteCast.time,n=riteCast.rite.strength;
      const dx=riteCast.x-x,dz=riteCast.z-z,range=Math.hypot(dx,dz);
      const bearing=range>.3?Math.atan2(dx,dz):g.face;
      if(age<.40&&g.rite.phase==='finish'){
        const u=smooth(age/.40),turn=bearing-.52+.42*u;
        const rise=riteOathInvocation(age,1-smooth(g.pace/1.4)).hover+oath.lift;
        const reach=2.54+.47*u;
        cx=x+reach*Math.sin(turn);cz=z+reach*Math.cos(turn);
        cy=Math.max(y+1.52-.48*u+rise,height(cx,cz)+.53);
        lookX=x;lookZ=z;lookY=y+1.30+rise+.12*u;
        lens=.78+.12*u;roll=-.085+.14*u;
      }else if(age>=.40&&age<2.18){
        const u=smooth((age-.40)/.84),w=1-smooth((age-1.12)/1.06);
        const theta=bearing+Math.PI+.94-.22*u;
        const yaw0=Math.atan2(cx-lookX,cz-lookZ);
        const turn=yaw0+w*Math.atan2(Math.sin(theta-yaw0),Math.cos(theta-yaw0));
        const boom=mixPose(Math.hypot(cx-lookX,cz-lookZ),6.5+.28*range+.24*n+.8*u,w);
        lookX=mixPose(lookX,x+.42*dx,w);lookZ=mixPose(lookZ,z+.42*dz,w);
        lookY=mixPose(lookY,y+2.44+.38*(riteCast.y-y)+.48*u,w);
        cx=lookX+boom*Math.sin(turn);cz=lookZ+boom*Math.cos(turn);
        cy=Math.max(mixPose(cy,y+1.18+1.38*u,w),height(cx,cz)+.53);
        lens=mixPose(lens,1.05+.013*n,w);roll+=.045*(1-u)*w;
      }
      if(age<2.18){
        const portrait=age<.40&&g.rite.phase==='finish';
        oathShot=true;
        if(oathViewKey!==riteCast.id||oathViewPortrait!==portrait){oathViewKey=riteCast.id;oathViewPortrait=portrait;oathViewMotion=null;oathViewAt=t;}
        const returnWeight=portrait?1:1-smooth((age-1.12)/1.06);
        const safe=oathSteadyView([lookX,lookY,lookZ],[cx,cy,cz],[x,y+1.50,z],portrait?null:[riteCast.x,riteCast.y+1.4,riteCast.z],oathViewMotion,t-oathViewAt,returnWeight);
        oathViewAt=t;
        if(safe){[cx,cy,cz]=safe.eye;oathViewMotion=safe;obstacleBoom=1;oathProtected=true;}
      }
    }
    // A constrained last frame cannot cut straight back through a wall.
    // Continue only the safe shoulder return, never the cinematic lens,
    // pose or gameplay window. Stop the carry-over once ordinary yaw is
    // reached, or immediately on a new action, swap, pause or aerial move.
    if(!oathShot&&oathViewKey>=0){
      const recovery=g.riteActive&&!g.coopTraining&&stage<0&&!g.paused&&!g.air&&g.dashLeft<=0&&g.rite.action==='oath'&&oathViewMotion?.constrained;
      if(recovery){
        const desired:Point=[cx,cy,cz];
        const safe=oathSteadyView([lookX,lookY,lookZ],desired,[x,y+1.50,z],null,oathViewMotion,t-oathViewAt,0);
        oathViewAt=t;
        if(safe){[cx,cy,cz]=safe.eye;oathViewMotion=safe;obstacleBoom=1;oathProtected=true;}
        if(!safe||!safe.constrained){oathViewKey=-1;oathViewMotion=null;}
      }else{oathViewKey=-1;oathViewMotion=null;}
    }
    // Shorten the actual follow-camera boom before a closed solid can
    // swallow the cast framing. Leave authored Lissa shots, Yuki's close-up
    // entrance and independent co-op framing completely unchanged.
    const ordinaryFollow=g.attackLeft<=0&&g.skillLeft<=0&&g.heavyLeft<=0&&g.dashLeft<=0&&!g.plungeActive&&landingAge>.67&&cue.weight<.002&&cameraPull<.002&&counterView<.002&&(!punchEvent||t-punchEvent.time>.75);
    const clearanceAllowed=peer===undefined&&trainingEnemy===undefined&&coopCasts===undefined&&stage<0&&(g.riteActive?introView<.001:ordinaryFollow);
    if(clearanceAllowed&&!oathProtected&&!domainProtected){
      const look:Point=[lookX,lookY,lookZ],desired:Point=[cx,cy,cz];
      obstacleBoom=cameraClearance(look,desired,obstacleBoom,dt);
      if(obstacleBoom<1){
        const safeEye=cameraBoomEye(look,desired,obstacleBoom);
        // Existing terrain elevation and a usable lens distance stay
        // authoritative. A very steep bank or a wall against the
        // aim can leave no usable position on this ray. Keep the
        // prior cutaway in that exceptional case, never clamp a
        // minimum boom length through the blocker.
        if(Math.hypot(safeEye[0]-lookX,safeEye[1]-lookY,safeEye[2]-lookZ)>=.45&&safeEye[1]>=height(safeEye[0],safeEye[2])+.40)[cx,cy,cz]=safeEye;
        else obstacleBoom=1;
      }
    }else obstacleBoom=1;
    const target=post?.begin(w,h,g.quality)??null;
    usingPost=!!target;
    gl.useProgram(program);attrs.forEach(a=>gl.enableVertexAttribArray(a));
    bindings.reset();
    gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.depthMask(true);
    gl.viewport(0,0,target?.width??w,target?.height??h);
    gl.clearColor(.46,.79,.96,usingPost?0:1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // Optional optical zoom belongs only to the explicitly paused solo
    // photo view; the normal/coop/cinematic projection stays identical.
    if(g.paused&&peer===undefined&&trainingEnemy===undefined&&coopCasts===undefined&&logicalSize?.photoZoom!==undefined&&stage<0)lens=photoLens(lens,logicalSize.photoZoom);
    mat4.perspective(projection,lens,aspect,0.075,720);
    const heading=Math.atan2(cx-lookX,cz-lookZ);
    mat4.lookAt(view,[cx,cy,cz],[lookX,lookY,lookZ],
      [Math.cos(heading)*Math.sin(roll),Math.cos(roll),-Math.sin(heading)*Math.sin(roll)]);
    mat4.multiply(projection, projection, view);
    gl.uniformMatrix4fv(vp, false, projection as Float32Array);
    gl.uniform3f(eye, cx, cy, cz);
    gl.uniform3f(hero, x, y, z);
    gl.uniform1f(time, t);
    gl.uniform1f(postMask,usingPost?1:0);
    // Negative w marks the Oath handoff; the existing red-domain value
    // stays untouched. The local world-space corona replaces the sky disc.
    gl.uniform4f(riteSkyLoc,Math.sin(domainSkyYaw)*domainSkyScale,-Math.cos(domainSkyYaw)*domainSkyScale,riteBeat.strength,riteCast?.rite?.type==='oath'?-1-riteBeat.red:riteBeat.red);
    const focus=project(projection,x,y+1,z);
    const sinceImpact=slashEvent?t-slashEvent.time:-1;
    const sinceBurst=burstEvent?t-burstEvent.time:-1;
    const sinceDash=dashEvent?t-dashEvent.time:-1;
    const hitAge=sinceImpact>=0&&sinceImpact<.62?sinceImpact/.62:-1;
    const rift=riftBeat(sinceBurst);
    const ultimateAge=sinceBurst>=0&&sinceBurst<1.46?sinceBurst/1.46:-1;
    const dashAge=sinceDash>=0&&sinceDash<.38?sinceDash/.38:-1;
    const hitPulse=hitAge>=0?smooth(hitAge/.07)*Math.pow(1-hitAge,.8):0;
    const ultPulse=rift.light*.40+rift.strike*.60;
    const chargePulse=g.ultimateLeft>0?uc.ready:0;
    const skyBeat=stormBeat(stage);
    const dashPulse=dashAge>=0?Math.sin(dashAge*Math.PI):0;
    const perfectDodge=!!dashEvent&&g.fxEvents.some(e=>e.kind==='perfectdodge'&&Math.abs(e.time-dashEvent!.time)<.04);
    const full=(slashEvent?.combo??0)>=3||slashEvent?.kind==='plunge'||slashEvent?.kind==='skillburst'||slashEvent?.kind==='recallburst'||slashEvent?.kind==='heavystrike'||slashEvent?.kind==='counterstrike';
    const normalBlade=slashEvent?.kind==='slash'&&hitAge>=0;
    const bladeGrade=bladeLighting(full,normalBlade,hitPulse);
    const fx:ScreenFx={
      lowMotion:stage<0&&!burstEvent&&!castEvent&&(slashEvent?.kind==='skillburst'||slashEvent?.kind==='heavystrike'),
      boxA:[0,0,0,0],boxB:[0,0,0,0],boxCenter:focus,boxPower:0,
      focus,actor:[...focus,...focus],waveCenter:focus,wave:[.04,0],cutA:focus,cutB:focus,cutPower:0,
      bloom:(normalBlade?.92:1.06)+hitPulse*(normalBlade?.67:.38)+ultPulse*1.05+chargePulse*.30+dashPulse*.18,
      radialBlur:dashPulse*(perfectDodge?.040:.086)+hitPulse*(full?.022:.012)+ultPulse*.055+chargePulse*.032,
      flash:hitPulse*(normalBlade?(full?.15:.06):(full?.30:.12))+ultPulse*.58+chargePulse*.12,
      chroma:hitPulse*(full?.0045:.0025)+ultPulse*.008+dashPulse*.002,
      vignette:bladeGrade.vignette+ultPulse*.27+chargePulse*.28+dashPulse*.10,
      cinema:stage>=0?dramatic:bladeGrade.wash,sequence:stage,riteTint:riteBeat.red*riteBeat.strength,
    };
    let lightX=x,lightY=y+.6,lightZ=z,lightStrength=bladeGrade.local+ultPulse*2.15+chargePulse*(storm?.93:.52)+dashPulse*.22;
    const chargeAge=1.05-g.heavyLeft;
    // Keep the existing pressure grade through the brief instant when
    // the committed hit begins its own light ramp. No global scene blink.
    const gatherPower=stage<0&&g.heavyLeft>0&&!g.counterMode?
      Math.max(g.heavyHit?0:chargedGatherBeat(chargeAge).power,chargedHandoffLight(chargeAge)):0;
    if(gatherPower>.001){
      // A restrained moment of pressure contrast makes the fine arcs
      // readable against the bright island without darkening normal cuts.
      lightStrength+=gatherPower*.43;
      fx.bloom+=gatherPower*.35;
      fx.vignette+=gatherPower*.14;
    }
    if(hitAge>=0&&slashEvent){
      const anchor=slashEvent;
      lightX=anchor.x;lightY=anchor.y+.75;lightZ=anchor.z;
      fx.waveCenter=project(projection,lightX,lightY,lightZ);fx.focus=fx.waveCenter;
      fx.wave=[.045+hitAge*(full?.92:.62),hitPulse*(full?.028:.012)];
      if(anchor.kind==='heavystrike'||anchor.kind==='counterstrike'){
        const reach=6.2*smooth(sinceImpact/.18);
        fx.cutA=project(projection,anchor.x,anchor.y+.88,anchor.z);
        fx.cutB=project(projection,anchor.x+Math.sin(anchor.angle)*reach,anchor.y+.88,anchor.z+Math.cos(anchor.angle)*reach);
        fx.cutPower=hitPulse*.017;
      }
    }
    const mark=g.windup??(slashEvent?.kind==='slash'?slashEvent:undefined);
    let sealPulse=0;
    if(mark?.preparedAt!==undefined&&stage<0&&t-mark.preparedAt<1.18){
      const age=t-mark.preparedAt;
      if(mark.combo===3){
        const beat=gateBeat(age);
        sealPulse=beat.fade*Math.max(beat.pulse,beat.close);
      }else if(mark.combo===4){
        sealPulse=prismBeat(age).release;
        const b=prismRefractionBeat(age);
        const airPressure=prismAirPressureBeat(age);
        if(b.strength>.0001||airPressure.strength>.0001){
          // Do not clamp these projections to the viewport: an edge may
          // legitimately travel outside the screen while the others remain.
          const raw=(x:number,y:number,z:number):UV|null=>{
            const w=projection[3]*x+projection[7]*y+projection[11]*z+projection[15];
            if(w<=.15)return null;
            const p:UV=[.5+(projection[0]*x+projection[4]*y+projection[8]*z+projection[12])*.5/w,
              .5+(projection[1]*x+projection[5]*y+projection[9]*z+projection[13])*.5/w];
            return p.every(v=>Number.isFinite(v)&&Math.abs(v)<4)?p:null;
          };
          const center=raw(mark.x,mark.y+b.height,mark.z);
          const corners=Array.from({length:4},(_,i)=>{
            const a=i*TAU/4;
            const x=mark.x+b.radius*(-Math.cos(mark.angle)*Math.sin(a)+Math.sin(mark.angle)*Math.cos(a));
            const z=mark.z+b.radius*(Math.sin(mark.angle)*Math.sin(a)+Math.cos(mark.angle)*Math.cos(a));
            return raw(x,mark.y+b.height,z);
          });
          if(b.strength>.0001&&center&&corners.every((p):p is UV=>p!==null)&&validPrismProjection(corners)){
            fx.boxA=[...corners[0],...corners[1]];fx.boxB=[...corners[2],...corners[3]];
            fx.boxCenter=center;fx.boxPower=b.strength;
            fx.wave[1]*=.52;
          }
          if(airPressure.strength>.0001){
            // Measure a real world radius at the committed impact's depth.
            // The halo is seated on the prism, even for an off-axis caster.
            const y=mark.y+airPressure.height;
            const C=raw(mark.x,y,mark.z);
            const E=raw(mark.x+Math.cos(heading)*airPressure.radius,y,mark.z-Math.sin(heading)*airPressure.radius);
            if(C&&E&&C[0]>-.4&&C[0]<1.4&&C[1]>-.4&&C[1]<1.4){
              const radius=Math.hypot((E[0]-C[0])*aspect,E[1]-C[1]);
              if(radius>.035&&radius<2.8){
                // The spherical front moves ahead of the inner square and
                // stays weaker where both lenses cross, preserving the hero.
                const blend=smooth(airPressure.strength/.012);
                fx.waveCenter=[mixPose(fx.waveCenter[0],C[0],blend),mixPose(fx.waveCenter[1],C[1],blend)];
                fx.wave=[mixPose(fx.wave[0],radius,blend),mixPose(fx.wave[1],airPressure.strength*(fx.boxPower>.001?.90:1),blend)];
              }
            }
          }
        }
      }
      if(sealPulse>.001){
        lightX=mark.x;lightY=mark.y+1.6;lightZ=mark.z;
        lightStrength+=sealPulse*.94;
        fx.focus=project(projection,lightX,lightY,lightZ);
        fx.bloom+=sealPulse*.78;fx.flash+=sealPulse*.18;
        fx.vignette+=sealPulse*.15;
      }
    }
    if(slashEvent&&(slashEvent.kind==='plunge'||slashEvent.kind==='recallburst')&&hitAge>=0&&stage<0){
      const recoil=smooth(sinceImpact/.05)*(1-smooth((sinceImpact-.12)/.28));
      fx.radialBlur=.032*recoil;
      fx.flash=.29*recoil;
      fx.wave=[.05+.87*smooth(sinceImpact/.51),.031*recoil];
      fx.bloom=1.09+.66*recoil;
      fx.vignette=.27*recoil;
      fx.cinema=.24*recoil;
    }
    if(ultimateAge>=0&&burstEvent){
      const P=lineSpace(burstEvent).point;
      [lightX,lightY,lightZ]=P(Math.min(7,rift.front),0,1.3);
      fx.waveCenter=project(projection,lightX,lightY,lightZ);fx.focus=fx.waveCenter;
      fx.wave=[.05+sinceBurst*1.52,rift.recoil*.032];lightStrength=rift.light*.48;
      const end=P(rift.front,0,.54);
      fx.cutA=project(projection,burstEvent.x,burstEvent.y+.48,burstEvent.z);
      fx.cutB=project(projection,...end);
      fx.cutPower=.049*rift.recoil+.018*rift.light;
      fx.bloom=.95+rift.light*.63;
      fx.radialBlur=rift.strike*.108+rift.recoil*.008;
      fx.chroma=.009*rift.strike;
      fx.flash=.29*rift.strike;
      fx.vignette=.42*rift.light;
      const aperture=riftApertureBeat(sinceBurst);
      if(aperture.power>.001){
        // Keep the ground wave itself centred where it was; only the
        // short bloom/optical rush follows the actual aperture.
        const center=P(aperture.d,0,aperture.height);
        const uv=project(projection,...center),w=aperture.power*.64;
        fx.focus=[mixPose(fx.focus[0],uv[0],w),mixPose(fx.focus[1],uv[1],w)];
        fx.bloom+=aperture.power*.58;
        fx.radialBlur+=aperture.power*.047;
        fx.flash+=aperture.power*.20;
        lightStrength+=aperture.power*.75;
      }
    }else if(dashAge>=0&&hitAge<0&&dashEvent){
      fx.waveCenter=project(projection,dashEvent.x,dashEvent.y+.8,dashEvent.z);fx.wave=[.09+dashAge*.56,dashPulse*.023];
    }
    if(chargePulse>0&&castEvent){
      lightX=castEvent.x;lightY=castEvent.y+1;lightZ=castEvent.z;fx.focus=project(projection,lightX,lightY,lightZ);
    }
    if(storm){
      fx.flash=.115*skyBeat.lightning+.30*skyBeat.white;
      fx.radialBlur=.011*skyBeat.close+.075*skyBeat.white;
      fx.bloom=1.03+.74*skyBeat.lightning+.50*skyBeat.beam;
      fx.chroma=.007*(1-smooth((stage-.10)/.22))+.003*skyBeat.white;
      fx.vignette=.35+.33*(1-skyBeat.close)*(1-skyBeat.pull);
      fx.cinema=.44;
      lightStrength=.19*skyBeat.lightning;
    }
    // Give the final graphic needle the same vanishing line as the
    // real ground incision in the following shot. The sky silhouette and
    // hard pose edits stay in their own camera; only the ink handoff is
    // aligned. cutPower remains zero during this pre-impact interval.
    if(castEvent&&stage>=2.53&&stage<3.60){
      let seamCamera=projection;
      if(storm){
        const shot=ruptureShot(castEvent,WORLD_RETURN,castOrbit||1,{
          eye:[cx,cy,cz],target:[lookX,lookY,lookZ],fov:aspect<1?1.22:1,roll:0
        });
        seamCamera=mat4.create();
        const handoffView=mat4.create();
        const h=Math.atan2(shot.eye[0]-shot.target[0],shot.eye[2]-shot.target[2]);
        mat4.perspective(seamCamera,shot.fov,aspect,.075,720);
        mat4.lookAt(handoffView,shot.eye,shot.target,
          [Math.cos(h)*Math.sin(shot.roll),Math.cos(shot.roll),-Math.sin(h)*Math.sin(shot.roll)]);
        mat4.multiply(seamCamera,seamCamera,handoffView);
      }
      const P=lineSpace(castEvent).point;
      fx.cutA=project(seamCamera,...P(0,0,.42));
      fx.cutB=project(seamCamera,...P(7.45,0,.42+7.45*.064));
    }
    if(Math.hypot(fx.cutA[0]-fx.cutB[0],fx.cutA[1]-fx.cutB[1])<.009)fx.cutPower=0;
    gl.uniform4f(magicLight,lightX,lightY,lightZ,lightStrength);
    const axis=stage>=0?(burstEvent??castEvent):mark??slashEvent;
    if(axis)gl.uniform4f(axisLoc,axis.x,axis.z,Math.sin(axis.angle),Math.cos(axis.angle));
    else gl.uniform4f(axisLoc,0,0,0,1);
    gl.uniform4f(phaseLoc,rift.open,rift.front,rift.light,axis?.y??0);
    const combatDim=Math.max(strikeAnticipationDim(g.combo,cue.weight),bladeGrade.sceneDim,sealPulse*.84,dive.weight*.39,dive.camera*.29,gatherPower*.37);
    const dim=stage>=WORLD_RETURN?dramatic*(.66+.23*rift.light):stage<0?combatDim:0;
    gl.uniform4f(moodLoc,dim,storm?1:0,stage,rift.strike);
    const softSpirits:{matrix:mat4;opacity:number;tint:number;depth:number;sentry:boolean}[]=[];
    const staticClip=clipFrustum(projection);
    if(!storm){
    const prop=(draw:DrawPart,m:mat4,kind=0,opacity=1)=>{
      if(draw.visible(m,staticClip,kind===0?rift.open:0))draw(m,kind,opacity);
    };
    ground.ranges(visibleRefinedStaticRanges(terrainRanges,staticClip,rift.open,Infinity),identity,4);
    // A trunk cut by the old ray discard looked like a floating crown.
    // Keep the entire tree coherent and fade only actual foreground
    // blockers. Contiguous opaque trunk ranges remain one mesh draw;
    // buildings retain their existing camera cutaway and collision.
    const subject=[x,y+1.15,z],cameraEye=[cx,cy,cz];
    const softTrunks:typeof trunks=[];
    // Only trim the wholly clipped ends of each original opaque run,
    // keeping invisible holes between visible trunks in a single draw.
    let opaqueStart=-1,opaqueEnd=0;
    const flushOpaque=()=>{if(opaqueStart>=0)town(identity,15,1,opaqueStart,opaqueEnd-opaqueStart);opaqueStart=-1;};
    for(const trunk of trunks){
      const target=trunkVisibility(cameraEye,subject,[trunk.x,trunk.y,trunk.z],trunk.s);
      trunk.target=target;
      trunk.opacity+=(target-trunk.opacity)*(dt===0?1:1-Math.exp(-dt*13));
      const visible=staticVisible(trunk.bounds,staticClip);
      if(trunk.opacity>.985){
        if(visible){if(opaqueStart<0)opaqueStart=trunk.first;opaqueEnd=trunk.first+trunk.count;}
        continue;
      }
      flushOpaque();if(visible)softTrunks.push(trunk);
    }
    flushOpaque();
    town.ranges(visibleRefinedStaticRanges(townRanges,staticClip,0,4),identity,5);
    const softCrowns:typeof crowns=[],opaqueCrowns:{first:number;count:number}[]=[];
    for(const [i,c] of crowns.entries()){
      const target=Math.min(crownVisibility(cameraEye,subject,[c.x,c.y,c.z],c.s),trunks[i].target);
      c.opacity+=(target-c.opacity)*(dt===0?1:1-Math.exp(-dt*13));
      // Still update the original smooth fade while offscreen. Only
      // skip the actual submission when the complete crown is clipped.
      if(!staticVisible(c.bounds,staticClip))continue;
      if(c.opacity>.985)appendStaticRange(opaqueCrowns,c);
      else softCrowns.push(c);
    }
    crownDraw.ranges(opaqueCrowns,identity,5);
    if(millQuality!==g.quality){millDetail.fill(undefined);puzzleDetail.fill(undefined);millQuality=g.quality;}
    for (const [i,[a,b,s]] of mills.entries()) {
      const px=a,py=height(a,b)+6.65*s,pz=b+1.9*s;
      millDetail[i]=detailedWindmill(g.quality,Math.hypot(px-cx,py-cy,pz-cz)/s,millDetail[i]);
      const m=scale(at(px,py,pz),s);
      prop(millDetail[i]?mill:nativeMill,mat4.rotateZ(m,m,t*.54+a),5);
    }
    const visibleGrass:{first:number;count:number}[]=[];
    for (const tile of grass) {
      const dx = tile.x - cx,
        dz = tile.z - cz;
      if (dx * dx + dz * dz < 36 * 36 && dx * Math.sin(yaw) - dz * Math.cos(yaw) > -12 && staticVisible(tile.bounds,staticClip,rift.open)) appendStaticRange(visibleGrass,tile);
    }
    grassDraw.ranges(visibleGrass);
    far.ranges(visibleRefinedStaticRanges(horizonRanges,staticClip,0,3),identity,2);
    if(staticVisible(springBounds,staticClip,0))spring(identity,3);
    if(staticVisible(cascadeBounds,staticClip,0))cascade(identity,3);
    sea(identity, 3);
    sky(at(cx, cy, cz), 1);
    if(staticVisible(platformBounds,staticClip,rift.open))platforms();
    if(g.tideStoneActive&&Math.hypot(x-TIDE_STONE.x,z-TIDE_STONE.z)<28&&g.tideStoneHeight>TIDE_STONE.rest+.002)tideStoneDraw(at(0,g.tideStoneHeight-TIDE_STONE.top,0),0);
    gl.enable(gl.BLEND);gl.depthMask(false);
    if(softCrowns.length||softTrunks.length){
      // Alpha is reserved for emissive mask when postprocessing is on.
      // Foliage contributes only ordinary color; preserve that mask.
      gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);
      softTrunks.sort((a,b)=>Math.hypot(b.x-cx,b.y-cy,b.z-cz)-Math.hypot(a.x-cx,a.y-cy,a.z-cz));
      for(const trunk of softTrunks)town(identity,15,trunk.opacity,trunk.first,trunk.count);
      softCrowns.sort((a,b)=>Math.hypot(b.x-cx,b.y-cy,b.z-cz)-Math.hypot(a.x-cx,a.y-cy,a.z-cz));
      for(const c of softCrowns)crownDraw(identity,11,c.opacity,c.first,c.count);
      sceneBlend(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    }
    const routeCurrents=g.travelZone==='mainland'&&x>40?TERRACE_CURRENTS.filter(c=>Math.hypot(x-c.x,z-c.z)<40):[];
    const visibleCurrents=g.stationActive&&Math.hypot(x-stationLift.x,z-stationLift.z)<42?[...currents,...routeCurrents,stationLift]:routeCurrents.length?[...currents,...routeCurrents]:currents;
    const cacheNearby=!g.coopTraining&&stage<0&&Math.hypot(x-WIND_CACHE_START.x,z-WIND_CACHE_START.z)<28;
    // Current phase derives only from game time, so nothing needs to be
    // simulated offscreen. Cull the swept whole column first, then each
    // mode-6 ribbon by its actual rotated/scaled mesh radius. Preserve
    // the original blend mode even when all columns are outside view.
    sceneBlend(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    for (const c of (cacheNearby&&g.windCacheActive?[...visibleCurrents,WIND_CACHE_LIFT]:visibleCurrents)) {
      if(!staticVisible(currentBounds.get(c)??windCurrentBounds(c,streakRadius*2.3),staticClip))continue;
      for(let j=0;j<20;j++){
        const age=(t*.35+j/20)%1, a=j*2.399+t*1.2;
        const r=c.r*(.70+.17*Math.sin(j*3)),X=c.x+Math.sin(a)*r,Y=c.base+age*(c.top-c.base),Z=c.z+Math.cos(a)*r;
        const alpha=.72*Math.sin(Math.PI*age),length=1.3+age;
        if(alpha<.005||!staticVisible(localSphereBounds(X,Y,Z,streakRadius*Math.max(1.15,length)),staticClip))continue;
        const q=at(X,Y,Z);
        mat4.rotateY(q,q,a+Math.PI/2); mat4.rotateX(q,q,-.9);
        mat4.scale(q,q,[1.15,1.15,length]); streak(q,6,alpha);
      }
    }
    if(cacheNearby){
      const p=WIND_CACHE_START;
      luminous(cacheMarker,at(p.x,height(p.x,p.z),p.z),g.windCacheActive?.92:.57+.12*Math.sin(t*2.9),true);
      if(g.windCacheActive&&g.windCacheProgress!=='complete'){
        const ringAt=at(WIND_CACHE_RING.x,WIND_CACHE_RING.y,WIND_CACHE_RING.z);
        mat4.rotateY(ringAt,ringAt,WIND_CACHE_RING.angle);
        luminous(cacheRing,ringAt,.87+.11*Math.sin(t*3.1),true);
      }
    }
    gl.depthMask(true);gl.disable(gl.BLEND);
    if(g.travelZone==='mainland'&&stage<0&&x>40)for(const [i,p] of TERRACE_WIND_ROUTES.entries()){
      if(Math.hypot(x-p.x,z-p.z)<26)prop(routeWindMarkers[i],at(p.x,height(p.x,p.z),p.z));
    }
    if(Math.hypot(x-windStation.x,z-windStation.z)<46){
      const rotor=at(...stationRotorPivot),age=Math.max(0,t-g.stationStarted);
      // Spin up from a rest position instead of teleporting the blades.
      const angle=g.stationActive?4.8*(age-.46*(1-Math.exp(-age/.46))):0;
      prop(stationWheel,mat4.rotateZ(rotor,rotor,angle));
    }
    for(const [i,p] of puzzleMechanisms.entries()){
      if(Math.hypot(x-p.x,z-p.z)>=42)continue;
      const remote=roomRotors?.state[i];
      const active=g.coopTraining?!!remote:!!(g.puzzleMask&(1<<i));
      const age=g.coopTraining
        ?remote&&roomRotors?(remote.ageMs+Math.max(0,performance.now()-roomRotors.received))/1000:0
        :Math.max(0,t-g.puzzleStarted[i]);
      const rotor=at(...p.pivot),angle=active?(i%2?-1:1)*3.9*(age-.38*(1-Math.exp(-age/.38))):0;
      puzzleDetail[i]=detailedPuzzleRotor(g.quality,Math.hypot(p.pivot[0]-cx,p.pivot[1]-cy,p.pivot[2]-cz),puzzleDetail[i]);
      prop(puzzleDetail[i]?puzzleWheel:nativePuzzleWheel,mat4.rotateZ(rotor,rotor,angle));
      if(active){
        gl.enable(gl.BLEND);gl.depthMask(false);
        const strength=.72*(.82+.18*Math.sin((g.coopTraining?age:t)*3+i))*smooth(age/.24);
        luminous(puzzleRing,at(...p.pivot),strength,true);
        if(!g.coopTraining)luminous(puzzleChannels[i],identity,strength*.76,true);
        gl.depthMask(true);gl.disable(gl.BLEND);
      }
    }
    // No false glowing finish: the next real checkpoint alone is
    // highlighted, based on the gameplay state. Idle start is visible nearby.
    const trialIndex=g.coopTraining?-2:g.trialActive?g.trialNext:g.trialNear?-1:-2;
    const trialPoint=trialIndex===-1?traversalTrial:trialCheckpoints[trialIndex];
    if(trialPoint&&Math.hypot(x-trialPoint.x,z-trialPoint.z)<42){
      gl.enable(gl.BLEND);gl.depthMask(false);
      const power=(.79+.18*Math.sin(t*5))*(g.trialActive?1:.62);
      luminous(trialRings[trialIndex+1],identity,power,true);
      if(g.trialActive&&trialIndex>=0)luminous(trialBeacons[trialIndex],identity,power*.85,true);
      gl.depthMask(true);gl.disable(gl.BLEND);
    }
    if(g.travelZone==='mainland'&&stage<0&&x>40)for(const [i,p] of EAST_LANTERNS.entries()){
      if(Math.hypot(x-p.x,z-p.z)<24)prop(pathLights[g.eastLanterns.lit&(1<<i)?1:0],at(p.x,height(p.x,p.z)+.035,p.z));
    }
    if(g.mainComplete&&g.travelZone==='islet'&&stage<0)for(const [i,p] of ISLET_VANES.entries()){
      const y=height(p.x,p.z);
      prop(vaneStand,at(p.x,y,p.z));
      const arrow=at(p.x,y+1.10,p.z);
      mat4.rotateY(arrow,arrow,-vaneAngle(g.isletVanes,i));
      prop(vaneArrows[vaneAligned(g.isletVanes,i)?1:0],arrow);
    }
    // No magical glow on a locked gate. When unlocked, the paired arch
    // has a transparent flowing rim anchored to the real opening.
    if(g.mainComplete&&stage<0)for(const [i,p] of [hubTravelGate,isletTravelGate].entries()){
      if(Math.hypot(x-p.x,z-p.z)>28)continue;
      gl.enable(gl.BLEND);gl.depthMask(false);
      const a=at(...travelGateCenter(p));
      luminous(travelRim,a,.70+.13*Math.sin(t*2.9+i),true);
      const b=mat4.rotateZ(mat4.clone(a),a,t*.83+i*Math.PI);
      luminous(travelFlow,b,.57+.10*Math.sin(t*2.1),true);
      gl.depthMask(true);gl.disable(gl.BLEND);
    }
    if(stage<0&&g.flowerWindActive&&Math.hypot(x-WIND_FLOWER.x,z-WIND_FLOWER.z)<29){
      const alpha=flowerWindMesh(flowerMesh,g.flowerWindAge),data=flowerMesh.finish();
      if(data.length){gl.enable(gl.BLEND);gl.depthMask(false);sceneBlend(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
        dynamic(data,flowerBuffer,6,.86*alpha);gl.depthMask(true);gl.disable(gl.BLEND);}
    }
    // Telegraphs and pulses use actual committed world coordinates and
    // terrain, not character-parented billboards. No draw while inactive.
    sentryFxMesh.clear();
    if(stage<0)for(const e of visibleEnemies){
      if(e.kind!=='sentry')continue;
      if(e.hp>0&&e.windup>0&&Math.hypot(x-e.x,z-e.z)<28)
        sentryTelegraph(sentryFxMesh,e.x,e.z,e.windup,SENTRY_WINDUP,SENTRY_PULSE_RADIUS);
      if(e.pulseAt!==undefined&&e.pulseX!==undefined&&e.pulseZ!==undefined&&Math.hypot(x-e.pulseX,z-e.pulseZ)<28)
        sentryPulse(sentryFxMesh,e.pulseX,e.pulseZ,t-e.pulseAt,SENTRY_PULSE_RADIUS);
    }
    const sentryData=sentryFxMesh.finish();
    if(sentryData.length){
      gl.enable(gl.BLEND);gl.depthMask(false);sceneBlend(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      dynamic(sentryData,sentryBuffer,6,.94);gl.depthMask(true);gl.disable(gl.BLEND);
    }
    for(const e of visibleEnemies){
      if(e.hp<=0) continue;
      // Gameplay has already resolved the hit. Interpolate the brief visual
      // recoil from the true contact point to the pushed position.
      const elapsed=t-e.flash;
      const recoil=e.push?.time===e.flash?1-smooth(elapsed/.158):0;
      const ex=mixPose(e.x,e.push?.x??e.x,recoil),ez=mixPose(e.z,e.push?.z??e.z,recoil);
      const groundY=height(ex,ez);
      const isSentry=e.kind==='sentry';
      const anticipation=e.windup>0?1-e.windup/(isSentry?SENTRY_WINDUP:.58):0;
      const lunge=e.windup<=0&&e.cooldown>1.10?1-(e.cooldown-1.10)/.25:0;
      const pulseAge=t-(e.pulseAt??-5);
      const attack=isSentry?(pulseAge>=0&&pulseAge<.32?Math.sin(Math.PI*clamp(pulseAge/.32)):0):e.cooldown>1.10?Math.sin(Math.PI*clamp(lunge)):0;
      const hurt=1-smooth(elapsed/.26),bounce=pulse(elapsed/.293);
      const hop=.055+.16*Math.abs(Math.sin(t*5+e.homeX))*(1-anticipation);
      const q=at(ex+(isSentry?0:Math.sin(e.face)*attack*.37),groundY+hop-.12*anticipation+.42*bounce+(isSentry?.13*attack:0),ez+(isSentry?0:Math.cos(e.face)*attack*.37));
      mat4.rotateY(q,q,e.face);
      mat4.rotateZ(q,q,.10*Math.sin(t*3+e.homeX)+hurt*.25*Math.cos(t*30));
      mat4.scale(q,q,[1+.19*anticipation+.13*hurt,1-.28*anticipation+.34*attack-.20*hurt,1+.17*anticipation+.16*attack]);
      mat4.rotateX(q,q,-.51*bounce);
      const center=[q[12],q[13]+.77,q[14]];
      const target=stage<0?spiritVisibility([cx,cy,cz],[x,y,z],center,e.windup>0):1;
      const opacity=stage<0?Math.max(e.windup>0?.63:.36,easeSpiritVisibility(spiritFade.get(e)??1,target,dt)):1;
      spiritFade.set(e,opacity);
      const tint=spiritHitTint(elapsed);
      const spiritDraw=isSentry?sentryFoe:foe;
      // Preserve the fade accumulator for hidden spirits; only their
      // complete, offscreen surfaces may skip the opaque/soft draw.
      if(spiritDraw.visible(q,staticClip)){
        if(opacity>.985)spiritDraw(q,14,tint);
        else softSpirits.push({matrix:q,opacity,tint,depth:Math.hypot(cx-center[0],cy-center[1],cz-center[2]),sentry:isSentry});
      }
      if(e.windup>0&&!isSentry)prop(danger,scale(at(e.x,groundY+.13,e.z),1.75+(.58-e.windup)*.5));
      for(let i=0;i<e.hp;i++){
        const s=(i-(e.hp-1)/2)*.22;
        const b=at(ex+Math.cos(yaw)*s,groundY+1.82+.42*bounce,ez+Math.sin(yaw)*s);
        prop(spark,scale(mat4.rotateY(b,b,-yaw),.7));
      }
    }
    if(Math.hypot(x-KEEPER.x,z-KEEPER.z)<52){
      const a=at(KEEPER.x,keeperHeight,KEEPER.z);
      mat4.rotateY(a,a,Math.atan2(x-KEEPER.x,z-KEEPER.z));prop(keeper,a);
      if(!g.coopTraining&&(g.keeperQuest==='offered'||g.keeperQuest==='return')){
        const mark=at(KEEPER.x,keeperHeight+2.25+.08*Math.sin(t*3),KEEPER.z);
        prop(g.keeperQuest==='offered'?questOffer:questReturn,mark);
      }
    }
    if(!g.coopTraining&&g.mainReady&&Math.hypot(x-MAIN_SHRINE.x,z-MAIN_SHRINE.z)<35){
      const a=at(MAIN_SHRINE.x,height(MAIN_SHRINE.x,MAIN_SHRINE.z)+2.28,MAIN_SHRINE.z-.72);
      mat4.rotateZ(a,a,t*(g.mainComplete?.22:.52));
      prop(g.mainComplete?shrineComplete:shrineReady,a);
    }
    const drawCoin=(a:number,b:number,h:number,i:number,big=false)=>{
      // Cull distant points; one small opaque mesh per visible coin.
      if(Math.hypot(x-a,z-b)>29)return;
      const m=at(a,h+.08*Math.sin(t*3+i),b);
      mat4.rotateY(m,m,t*2.7+i*.43);prop(coin,big?scale(m,1.42):m);
    };
    if(!g.coopTraining){
      coinPositions.forEach((p,i)=>{if(!(g.currency.ground&(1<<i)))drawCoin(p.x,p.z,p.y,i);});
      g.currency.spirits.forEach((p,i)=>{if(p&&!p.taken)drawCoin(p.x,p.z,height(p.x,p.z)+.68,i+coinPositions.length,true);});
    }
    if(Math.hypot(x-MECHANIC.x,z-MECHANIC.z)<46){
      const a=at(MECHANIC.x,mechanicHeight,MECHANIC.z);
      prop(mechanic,mat4.rotateY(a,a,Math.atan2(x-MECHANIC.x,z-MECHANIC.z)));
      if(!g.coopTraining&&(g.mechanicQuest==='offered'||g.mechanicQuest==='return')){
        const mark=at(MECHANIC.x,mechanicHeight+2.10+.07*Math.sin(t*3),MECHANIC.z);
        prop(g.mechanicQuest==='offered'?questOffer:questReturn,mark);
      }
    }
    if(Math.hypot(x-LEIA.x,z-LEIA.z)<46){
      const a=at(LEIA.x,leiaHeight,LEIA.z);
      prop(observer,mat4.rotateY(a,a,Math.atan2(x-LEIA.x,z-LEIA.z)));
      const northOffer=g.northAvailable&&g.northQuest==='offered',northReturn=g.northAvailable&&g.northQuest==='return';
      if(!g.coopTraining&&(g.observationQuest==='offered'||g.observationQuest==='return'||northOffer||northReturn)){
        const mark=at(LEIA.x,leiaHeight+2.10+.07*Math.sin(t*3),LEIA.z);
        prop(g.observationQuest==='offered'||northOffer?questOffer:questReturn,mark);
      }
    }
    if(Math.hypot(x-AMBER_CAMP.x,z-AMBER_CAMP.z)<24){
      const p=AMBER_CAMP,h=height(p.x,p.z),a=at(p.x,h,p.z);
      prop(amberCamper,mat4.rotateY(a,a,Math.atan2(x-p.x,z-p.z)));
      if(!g.coopTraining&&(g.amberQuest==='offered'||g.amberQuest==='return')) prop(g.amberQuest==='offered'?questOffer:questReturn,at(p.x,h+2.10+.07*Math.sin(t*3),p.z));
    }
    if(!g.coopTraining&&g.amberQuest==='seeking'&&Math.hypot(x-AMBER_SATCHEL.x,z-AMBER_SATCHEL.z)<18){
      const p=AMBER_SATCHEL,h=height(p.x,p.z);
      prop(amberSatchel,at(p.x,h+.02,p.z));
      if(Math.hypot(x-p.x,z-p.z)<8)prop(questOffer,at(p.x,h+.85+.07*Math.sin(t*3),p.z));
    }
    // A close, local cue only for an unobserved, accepted target. It
    // doesn't advertise unaccepted exploration objectives on the horizon.
    if(!g.coopTraining&&g.observationQuest==='seeking')for(const [i,p] of observationPosts.entries()){
      if((g.observationMask&(1<<i))===0&&Math.hypot(x-p.x,z-p.z)<8){
        const z=p.z-1;
        prop(questOffer,at(p.x,height(p.x,z)+2.5+.07*Math.sin(t*3+i),z));
      }
    }
    if(!g.coopTraining)crystalPositions.forEach(({x:a,z:b,y:h}, i) => {
      if (!g.crystalUnlocked(i) || g.collected & (1 << i)) return;
      const u = h + Math.sin(t * 2.7 + i) * 0.13;
      const m = at(a, u, b);
      prop(gem,mat4.rotateY(m, m, t * 1.7));
      if (Math.hypot(x - a, z - b) < 18) {
        const q = t * 2 + i;
        const r = at(a + 0.4 * Math.sin(q), u + 0.29 * Math.cos(q * 2), b + 0.4 * Math.cos(q));
        prop(spark,mat4.rotateY(r, r, -yaw));
      }
    });
    }else{sky(at(cx,cy,cz),10);}
    if(g.plungeActive&&g.plungeElapsed>=.18){
      const f=clamp(-g.vy/26),r=.14+.25*f,angle=g.plungeAngle+Math.PI*.5;
      const a:Point=[x+Math.sin(angle)*r,y+1,z+Math.cos(angle)*r];
      const b:Point=[x-Math.sin(angle)*r,y+1,z-Math.cos(angle)*r];
      windGeometry.sampleDive(t,g.plungeStarted,a,b);
    }
    const coopYuki=coopActor!==undefined&&coopActor!==null&&g.hero===1;
    const localYuki=coopYuki?coopYukiPose(coopActor,coopBasics,coopCasts):null;
    const riteLights:{p:Point;size:number;power:number}[]=[];
    const renderCoopWisps=(actorRoot:mat4,stance:NonNullable<typeof localYuki>,draw:(m:mat4)=>void,downWeight=0)=>{
      for(const wisp of coopYukiWisps(t,stance)){
        const drone=at(wisp.x,wisp.y-down.wispLower*downWeight,wisp.z,actorRoot);
        mat4.rotateY(drone,drone,wisp.yaw);mat4.rotateZ(drone,drone,wisp.roll);
        draw(drone);
        riteLights.push({p:[drone[12],drone[13],drone[14]],size:wisp.size,power:wisp.power});
      }
    };
    // Isolated co-op preview: render the remote player's own actor on
    // the same world pass. It never enters the local Game or combat queue.
    if(peer?.connected){
      const airborne=!!peer.jump&&!peer.jump.done,other=players[peer.hero],speed=clamp(peer.pace/5),step=airborne?0:Math.sin(t*7)*speed;
      const active=coopBasics?.find(b=>b.actor===peer.id),swing=active?(active.phase==='charge'?-Math.sin(active.progress*Math.PI/2):Math.cos(active.progress*Math.PI/2)):0;
      const remoteYuki=peer.hero===1?coopYukiPose(peer.id,coopBasics,coopCasts):null;
      const actorFace=remoteYuki?.angle??active?.angle??peer.face;
      const base=at(peer.x,peer.y+.025*Math.abs(step)*(1-remoteDown)-down.lower*remoteDown,peer.z);
      mat4.rotateY(base,base,actorFace);
      const torso=remoteDown>0?mat4.clone(base):base;
      if(remoteDown>0){
        mat4.translate(torso,torso,[0,down.hipPivot,0]);mat4.rotateX(torso,torso,down.lean*remoteDown);mat4.rotateZ(torso,torso,down.roll*remoteDown);mat4.translate(torso,torso,[0,-down.hipPivot,0]);
      }
      other.body(torso,13);
      const headAt=at(0,1.355,0,torso);
      if(remoteDown>0)mat4.rotateX(headAt,headAt,down.head*remoteDown);
      other.head(headAt,13);
      if(remoteDown>0){const e=mat4.clone(headAt);mat4.translate(e,e,[0,-.027,0]);mat4.scale(e,e,[1,mixPose(1,down.eye,remoteDown),1]);mat4.translate(e,e,[0,.027,0]);other.eyes(e,13);}
      else other.eyes(headAt,13);
      for(const side of [-1,1]){
        other.ears[side===-1?0:1](headAt,13);
        const leg=at(side*.115,.57,0,base),lower=coopDownLeg(side);if(remoteDown>0)mat4.rotateZ(leg,leg,lower.roll*remoteDown);mat4.rotateX(leg,leg,mixPose(airborne?(side===1?-.88:-.40):side*step*.48,lower.thigh,remoteDown));
        other.leg(leg,13);const shin=at(0,-.25,0,leg);mat4.rotateX(shin,shin,mixPose(airborne?.88:.10+.30*Math.max(0,side*step),lower.knee,remoteDown));
        other.shin(shin,13);const foot=at(0,-.265,0,shin);if(remoteDown>0)mat4.rotateX(foot,foot,lower.ankle*remoteDown);other.foot(foot,13);
        const arm=at(side*.225,.94,0,torso);
        const baseArmX=airborne?-.54:active?-.72-swing*(active.hero===0?(active.step===2?-side:side)*.90:.38):-side*step*.45;
        const remoteArm=remoteYuki?(side===1?remoteYuki.right:remoteYuki.left):null;
        const remoteWeight=remoteYuki&&!airborne?remoteYuki.weight:0;
        const support=coopDownArm(side);
        mat4.rotateZ(arm,arm,mixPose(remoteArm?mixPose(side*.18,remoteArm.z,remoteWeight):side*.18,support.z,remoteDown));
        if(remoteArm&&remoteWeight>.001||remoteDown>0)mat4.rotateY(arm,arm,mixPose(remoteArm?remoteArm.y*remoteWeight:0,support.y,remoteDown));
        mat4.rotateX(arm,arm,mixPose(remoteArm?mixPose(baseArmX,remoteArm.x,remoteWeight):baseArmX,support.x,remoteDown));
        other.arm(arm,13);const fore=at(0,-.18,.012,arm);mat4.rotateX(fore,fore,mixPose(remoteArm?mixPose(-.16,remoteArm.elbow,remoteWeight):-.16,support.elbow,remoteDown));other.forearm(fore,13);
        const hand=at(0,-.16,.037,fore);other.hand(hand,13);
        if(side===1&&remoteYuki){
          const staff=at(0,-.038,.012,hand);
          pointSword(staff,actorFace+mixPose(remoteYuki.staffBearing,down.staffYaw,remoteDown),mixPose(remoteYuki.staffElevation,down.staffElevation,remoteDown),remoteYuki.staffTwist,1);
          riteStaff(staff,13);
          riteLights.push({p:[staff[12]+1.06*staff[4],staff[13]+1.06*staff[5],staff[14]+1.06*staff[6]],size:.34+remoteWeight*.08,power:.19+remoteWeight*.23});
        }
        const cloth=at(side*.116,.985,-.183,torso);mat4.rotateY(cloth,cloth,-side*.44);mat4.rotateX(cloth,cloth,mixPose(-.78+.73*speed+Math.sin(t*5+side)*.13,-1.0,remoteDown));other.ribbon(cloth,13);
        const mid=at(-.045,-.065,-.336,cloth);other.ribbonMid(mid,13);other.ribbonTip(at(.114,-.13,-.294,mid),13);
      }
      if(remoteYuki)renderCoopWisps(base,remoteYuki,m=>riteWisp(m,13),remoteDown);
    }
    const player = players[g.hero];
    const moving=clamp(g.pace/5), run=clamp((g.pace-4.8)/4.2), walk=Math.sin(g.stride);
    const activeStrike=g.attackLeft>0;
    const attacking=cue.weight>.003||cue.lift>.003;
    const swing=cue.phase;
    const {anticipation,strike:snap,side,lift:flourish,heavy}=cue;
    const attackWeight=cue.weight;
    // The fourth stroke directs its prism while the caster remains
    // suspended. Stretch the legs into a controlled levitation pose,
    // then blend them back to ordinary grounded IK as lift disappears.
    const prismSuspension=heavy*attackWeight*smooth((flourish-.035)/.26)*smooth((swing-.105)/.19);
    const prismHover=prismHoverPose(swing);
    const landAge=t-g.landAt;
    const land=Math.max(cue.settle*(activeStrike?1:1-.85*moving),landAge>=0&&landAge<.32?smooth(landAge/.05)*(1-smooth((landAge-.05)/.27))*g.landStrength:0);
    const aerial=g.air?1:0, gliding=g.gliding, dash=g.dashLeft>0;
    const prayerPose=g.riteActive&&!dash&&!gliding?ritePrayerCue(g.rite.phase,g.rite.action,t-g.rite.lastAction):{weight:0,open:0,lift:0};
    const prayerChoiceAge=g.riteActive&&g.rite.phase==='prayer'&&g.rite.action==='ripple'&&!dash&&!gliding&&!g.air&&!g.wallRunning&&g.rollLeft<=0&&g.slideBlend<.02?t-g.rite.lastAction:-1;
    const prayerChoiceStill=1-smooth(moving/.28),prayerChoice=ritePrayerChoiceGesture(prayerChoiceAge,g.rite.picks.length,prayerChoiceStill);
    const channelAge=g.riteActive&&g.rite.phase==='prayer'&&!dash&&!gliding&&!g.air&&!g.wallRunning&&g.rollLeft<=0&&g.slideBlend<.02?t-(g.rite.until-5):-1;
    const channelRemaining=Math.min(g.rite.until-t,g.rite.picks.length===2?g.rite.next-t:5);
    const prayerChannel=ritePrayerChannel(channelAge,channelRemaining,prayerChoiceStill);
    const domainChoiceAge=g.riteActive&&g.rite.phase==='domain'&&g.rite.action==='ripple'&&!dash&&!gliding&&!g.air&&!g.wallRunning&&g.rollLeft<=0&&g.slideBlend<.02?t-g.rite.lastAction:-1;
    const domainChoiceStill=(1-smooth(moving/.28))*(1-.65*intro.palm),domainChoice=riteDomainChoiceGesture(domainChoiceAge,g.rite.picks.length,domainChoiceStill);
    const entryGesture=domainEntryGesture(domainEntry&&riteCast&&t-riteCast.time<DOMAIN_ENTRY_END?t-riteCast.time:-1,1-smooth(moving/.28));
    const chaosAge=g.riteActive&&g.rite.phase==='finish'&&g.rite.action==='chaos'&&!dash&&!gliding&&!g.air&&!g.wallRunning&&g.rollLeft<=0&&g.slideBlend<.02?t-g.rite.lastAction:-1;
    const chaosStill=1-smooth(moving/.28),chaosGesture=riteChaosGesture(chaosAge,chaosStill);
    const oathAge=riteCast?.rite?.type==='oath'&&g.rite.phase==='finish'&&!dash&&!gliding&&!g.air&&!g.wallRunning&&g.rollLeft<=0&&g.slideBlend<.02?t-riteCast.time:-1;
    const oathStill=1-smooth(moving/.28),oathInvocation=riteOathInvocation(oathAge,oathStill);
    const purityAge=g.riteActive&&g.rite.phase==='finish'&&g.rite.action==='purity'&&!dash&&!gliding&&!g.air&&!g.wallRunning&&g.rollLeft<=0&&g.slideBlend<.02?t-g.rite.lastAction:-1;
    const purityStill=1-smooth(moving/.28),purity=ritePurityGesture(purityAge,purityStill);
    const redAge=g.riteActive&&g.rite.phase==='idle'&&g.rite.action==='red'&&!dash&&!gliding&&!g.air&&!g.wallRunning&&g.rollLeft<=0&&g.slideBlend<.02?t-g.rite.lastAction:-1;
    const redStill=1-smooth(moving/.28),redGesture=riteRedGesture(redAge,redStill);
    const fieldAge=g.riteActive&&g.rite.phase==='idle'&&g.rite.action==='blue'&&!dash&&!gliding&&!g.air&&!g.wallRunning&&g.rollLeft<=0&&g.slideBlend<.02?t-g.rite.lastAction:-1;
    const fieldStill=1-smooth(moving/.28),fieldGesture=riteFieldGesture(fieldAge,fieldStill);
    const beamCue=g.riteActive&&g.rite.action==='beam'&&!dash?riteBeamCue(t-g.rite.lastAction,g.rite.basicBeat):{weight:0,side:0,open:0,lift:0};
    const normalAge=g.riteActive&&g.rite.action==='beam'&&!dash&&!gliding&&!g.air&&!g.wallRunning&&g.rollLeft<=0&&g.slideBlend<.02?t-g.rite.lastAction:-1;
    const normalMotion=riteNormalMotion(normalAge,g.rite.basicBeat);
    const strideCast=normalAge>=0&&normalAge<.28&&g.pace>.12&&!g.coopTraining
      ?g.rite.movingStride(normalAge,g.pace,g.face,g.direction()):null;
    const strideMix=strideCast?.moving??0,hipFace=strideCast?.face??g.face;
    let movingRiteAim={weight:0,bearing:g.face,torso:0,head:0};
    if(g.riteActive&&moving>.001&&!dash&&!gliding&&!g.air&&!g.wallRunning&&g.rollLeft<=0&&g.slideBlend<.02){
      const action=g.rite.action;
      if(action==='beam'||action==='red'||action==='blue'){
        for(let i=g.fxEvents.length-1;i>=0;i--){const aim=g.fxEvents[i];
          if(aim.rite?.type===action&&Math.abs(aim.time-g.rite.lastAction)<1e-6){movingRiteAim=riteMovingAim(action,t-aim.time,hipFace,x,z,aim.x,aim.z,moving);break;}
        }
      }
    }
    const yellowAge=g.riteActive&&g.rite.action==='yellow'&&!dash&&!gliding?t-g.rite.yellowAt:-1;
    const yellow=riteYellowPose(yellowAge);
    const yellowMotion=riteYellowMotion(yellowAge,g.face,g.rite.yellowAngle);
    const sailOpen=smooth(g.glideOpen),slide=g.slideBlend,wall=g.wallBlend,wallStep=Math.sin(g.stride),wallSide=g.wallDirection,rollPhase=g.rollPhase,rolling=g.rollLeft>0,rollTuck=rolling?Math.sin(rollPhase*Math.PI)**.65:0;
    const wallJumpAge=t-g.wallJumpAt;
    const wallKick=wallJumpAge>=0&&wallJumpAge<.31&&g.air&&!g.plungeActive&&g.dashLeft<=0?smooth(wallJumpAge/.035)*(1-smooth((wallJumpAge-.082)/.228)):0;
    const grips:Point[]=[];
    const cast=g.ultimateLeft>0?Math.sin(Math.PI*ult):0;
    const through=smooth((stage-2.62)/.54)*uc.weight;
    const kneeBend=through*(.77+.23*rift.recoil);
    const guard=smooth((stage-4.92)/.72);
    const castRaise=g.ultimateLeft>0?uc.ready:0;
    const idleBreath=.008*Math.sin(t*3.1)*(1-moving);
    const gaitBob=(-.045+.042*Math.abs(walk))*moving*(1-aerial)*(1-slide)*(1-rollTuck);
    const bob=.14*yellow+yellowMotion.lift+.035*beamCue.weight*(1-strideMix)+normalMotion.hover*(1-strideMix)+prayerPose.lift+prayerChannel.hover*(1-prayerChoice.weight)+prayerChoice.hover+domainChoice.hover+fieldGesture.hover+redGesture.hover+chaosGesture.hover+purity.hover+oath.lift+oathInvocation.hover+idleBreath+gaitBob+.04*rollTuck-.23*slide-.15*land-.094*kneeBend+flourish+seal.lift+(g.counterMode?counter.lift:charged.lift)+(g.ultimateLeft>0?uc.lift:0);
    const pose:PosePart[]=[];
    let swordModel:mat4|null=null;
    let sealOrigin: Point | null = null;
    let ritePalmOrigin:Point|null=null;

    const visible=(d:DrawPart,m:mat4)=>{if(!domainEntry||d.visible(m,staticClip))d(m,13);pose.push({draw:d,matrix:m});};
    // A crossing tilt rotates through the hips. Pivoting at the feet
    // would shift the head by nearly two metres outside the dash path.
    const pivot=Math.max(down.hipPivot*localDown,oathInvocation.weight*.30,domainChoice.weight*.3,chaosGesture.weight*.34,redGesture.weight*.34,prayerChoice.weight*.3,fieldGesture.weight*.32,purity.weight*.35,normalMotion.weight*(.24+.33*strideMix),yellow*.48,attackWeight*.57,.76*dive.weight,.54*jump,.52*seal.weight,.52*charged.weight,rolling?.94:0,.55*wall,.49*wallKick);
    const root=at(x,y+bob*(1-localDown)-down.lower*localDown+pivot,z);
    mat4.rotateY(root,root,hipFace+oathInvocation.yaw+domainChoice.yaw+chaosGesture.yaw+redGesture.yaw+prayerChoice.yaw+fieldGesture.yaw+purity.yaw+normalMotion.yaw*(1-strideMix)+yellowMotion.yaw+cue.yaw+dive.bank-.29*jump+seal.yaw+charged.yaw+(g.ultimateLeft>0?uc.weight*(-.15*uc.ready+.76*uc.cut-.43*guard):0)+(g.counterMode?heavyPose*(-.65+1.35*smooth((heavyPhase-.12)/.32)):0));
    // Face along the wall, lean the hip away while the feet brace
    // against the real surface. The launch pose then releases upward.
    mat4.rotateZ(root,root,oathInvocation.roll+domainChoice.roll+chaosGesture.roll+redGesture.roll+prayerChoice.roll+fieldGesture.roll+purity.roll+normalMotion.roll*(1-strideMix)+yellowMotion.roll+cue.roll+dive.roll-.18*jump+seal.roll+charged.roll+counter.roll+.07*walk*moving*(1-aerial)+wallSide*(.34*wall+.18*wallKick));
    if(rolling)mat4.rotateX(root,root,Math.PI*2*smooth(rollPhase));
    if(pivot>0)mat4.translate(root,root,[0,-pivot,0]);
    const torso=at(0,.01*Math.sin(t*3)*(1-localDown)+pivot,0,root);
    const locomotionLean=g.air?clamp(-g.vy*.012,-.15,.18):.13*moving+.14*run+.28*land;
    let bodyLean=g.heavyLeft>0?(g.counterMode?.52*heavyPose*smooth((heavyPhase-.25)/.29)-.21*heavyPose*(1-smooth((heavyPhase-.25)/.29)):charged.lean):g.skillLeft>0?seal.lean:dive.weight>.001?dive.lean:g.ultimateLeft>0?(-.10*uc.ready+.46*uc.cut-.30*guard)*uc.weight:dash?.48:gliding?.18:mixPose(locomotionLean,cue.lean,attackWeight);
    bodyLean=mixPose(bodyLean,.045,prismSuspension*prismHover.release*.86);
    bodyLean=mixPose(bodyLean,.08+.18*recallFinish.gather-.19*recallFinish.release-.09*recallFinish.open,recallFinish.weight);
    bodyLean=mixPose(bodyLean,-.48,slide);
    bodyLean=mixPose(bodyLean,.21+.06*wallStep,wall);
    bodyLean=mixPose(bodyLean,-.16,wallKick);
    bodyLean=mixPose(bodyLean,.64,rollTuck);
    bodyLean=mixPose(bodyLean,yellowMotion.lean,yellow);
    bodyLean=mixPose(bodyLean,.10,beamCue.weight);
    bodyLean=mixPose(bodyLean,normalMotion.lean,normalMotion.weight);
    bodyLean=mixPose(bodyLean,.03-.14*prayerPose.open,prayerPose.weight);
    bodyLean=mixPose(bodyLean,prayerChannel.lean,prayerChannel.weight);
    bodyLean=mixPose(bodyLean,prayerChoice.lean,prayerChoice.weight);
    bodyLean=mixPose(bodyLean,domainChoice.lean,domainChoice.weight);
    bodyLean+=entryGesture.lean;
    bodyLean=mixPose(bodyLean,fieldGesture.lean,fieldGesture.weight);
    bodyLean=mixPose(bodyLean,redGesture.lean,redGesture.weight);
    bodyLean=mixPose(bodyLean,purity.lean,purity.weight);
    bodyLean=mixPose(bodyLean,chaosGesture.lean,chaosGesture.weight);
    bodyLean=mixPose(bodyLean,-.18*oath.raise+.09*oath.open,oath.pose);
    bodyLean=mixPose(bodyLean,oathInvocation.lean,oathInvocation.weight);
    bodyLean=mixPose(bodyLean,down.lean,localDown);
    if(strideCast){
      mat4.rotateY(torso,torso,normalMotion.yaw*strideMix);
      mat4.rotateZ(torso,torso,normalMotion.roll*strideMix);
    }
    mat4.rotateX(torso,torso,bodyLean);
    const recallTurn=recallFinish.weight*(.43*recallFinish.gather-.37*recallFinish.release);
    mat4.rotateY(torso,torso,movingRiteAim.torso+.16*walk*moving*(1-aerial)+side*(anticipation*.54-Math.sin(snap*Math.PI)*.23)*attackWeight+recallTurn);
    mat4.rotateZ(torso,torso,.055*walk*moving*(1-slide)+.11*slide+.024*Math.sin(t*1.8)*(1-moving)+attackWeight*cue.roll*(crossing?.097:.26)+(g.ultimateLeft>0?uc.ready*.12-uc.cut*.18*uc.weight:0));
    if(localDown>0)mat4.rotateZ(torso,torso,down.roll*localDown);
    if(pivot>0)mat4.translate(torso,torso,[0,-pivot,0]);
    visible(player.body,torso);
    const head=at(0,1.355,0,torso);
    mat4.rotateX(head,head,entryGesture.headX+prayerChannel.head*(1-prayerChoice.weight)+oathInvocation.head+domainChoice.head+chaosGesture.head+redGesture.head+prayerChoice.head+fieldGesture.head+purity.head-bodyLean*.48+.27*dive.tuck+.03*Math.sin(t*2.7)+castRaise*.08-.09*through);
    mat4.rotateY(head,head,entryGesture.headYaw+movingRiteAim.head+.24*Math.sin(t*.57+g.hero*.8)*(1-moving)*(1-attackWeight)*(1-uc.weight)-side*.30*pulse(swing)*attackWeight-.67*through-.48*recallTurn);
    mat4.rotateZ(head,head,.065*Math.sin(t*1.9)*(1-moving)+.025*walk*moving);
    if(localDown>0)mat4.rotateX(head,head,down.head*localDown);
    fx.actor=[...project(projection,head[12],head[13],head[14]),
      ...project(projection,x,y+bob+.36,z)];
    visible(player.head,head);
    const eyePose=mat4.clone(head);
    // Close briefly into the gathering wind, then look up at the release.
    const gaze=mixPose(storm?1-.90*smooth((stage-.67)/.16)*(1-smooth((stage-.91)/.19)):blink(t,g.hero),down.eye,localDown);
    mat4.translate(eyePose,eyePose,[0,-.027,0]);mat4.scale(eyePose,eyePose,[1,gaze,1]);mat4.translate(eyePose,eyePose,[0,.027,0]);
    visible(player.eyes,eyePose);
    for(const s of [-1,1]){
      const ear=mat4.clone(head), px=s*(g.hero===0?.274:.24);
      mat4.translate(ear,ear,[px,.337,0]);
      const twitch=Math.sin(t*2.3+s)*.035+Math.pow(Math.max(0,Math.sin(t*1.9+s*2)),14)*.14;
      mat4.rotateZ(ear,ear,s*(twitch+.12*moving+.19*attackWeight+.13*(dash?1:0)));
      mat4.rotateX(ear,ear,.10*Math.sin(t*5+s)*moving+.13*flourish);
      mat4.translate(ear,ear,[-px,-.337,0]);
      visible(player.ears[s===-1?0:1],ear);

      const leg=at(.115*s,.57,0,root);
      const target=gaitFoot(g.stride,s,g.pace,.57+gaitBob+idleBreath);
      let thigh=target.thigh,knee=target.knee,ankle=target.ankle,legRoll=s*.035;
      if(g.air||dash||attacking||g.ultimateLeft>0||g.skillLeft>0||g.heavyLeft>0){
        const airPose=g.plungeActive?[-.55+s*.34+.47*dive.down-1.10*dive.tuck,1.06-.77*dive.down+.79*dive.tuck,.08]:gliding?[-.16+s*.19,.68,0]:dash?[-.38+s*.62,.78,.06]:[-.46+s*.48-(g.vy>0?.15:0),.9+.20*s,.06];
        const weight=g.air||dash?1:Math.max(attackWeight,cast,skillPose,heavyPose);
        const fightThigh=mixPose(-.42+s*side*(.44+.25*snap),-.66+s*side*.70,heavy)+(g.combo===3?.27*Math.sin(swing*Math.PI*2+s):0);
        thigh=mixPose(thigh,attacking?fightThigh:cast?-.50+s*.26-.20*uc.ready+s*.23*uc.cut:airPose[0],weight);
        knee=mixPose(knee,attacking?.65+.34*(s*side+1)*.5:cast?.78:airPose[1],weight);
        ankle=mixPose(ankle,-knee*.35,weight);
        legRoll+=s*(.12+flourish*.19)*weight;
      }
      if(ascentWeight>.001){
        const left=s===-1;
        thigh=mixPose(thigh,left?ascent.leftThigh:ascent.rightThigh,ascentWeight);
        knee=mixPose(knee,left?ascent.leftKnee:ascent.rightKnee,ascentWeight);
        ankle=mixPose(ankle,left?ascent.leftAnkle:ascent.rightAnkle,ascentWeight);
        legRoll=mixPose(legRoll,s*.065,ascentWeight);
      }
      const lightLegWeight=attackWeight*cue.legBlend;
      if(lightLegWeight>.001){
        const left=s===-1;
        thigh=mixPose(thigh,left?cue.leftThigh:cue.rightThigh,lightLegWeight);
        knee=mixPose(knee,left?cue.leftKnee:cue.rightKnee,lightLegWeight);
        ankle=mixPose(ankle,left?cue.leftAnkle:cue.rightAnkle,lightLegWeight);
        legRoll=mixPose(legRoll,left?cue.leftRoll:cue.rightRoll,lightLegWeight);
      }
      if(prismSuspension>.001){
        const left=s===-1;
        thigh=mixPose(thigh,left?prismHover.leftThigh:prismHover.rightThigh,prismSuspension);
        knee=mixPose(knee,left?prismHover.leftKnee:prismHover.rightKnee,prismSuspension);
        ankle=mixPose(ankle,left?prismHover.leftAnkle:prismHover.rightAnkle,prismSuspension);
        legRoll=mixPose(legRoll,left?prismHover.leftRoll:prismHover.rightRoll,prismSuspension);
      }
      if(g.skillLeft>0){
        const flight=sealFlightLegCue(1.28-g.skillLeft,s);
        thigh=mixPose(thigh,flight.thigh,flight.weight);
        knee=mixPose(knee,flight.knee,flight.weight);
        ankle=mixPose(ankle,flight.ankle,flight.weight);
        legRoll=mixPose(legRoll,flight.roll,flight.rollWeight);
      }
      if(charged.weight>.001){
        // Front leg reaches into the physical thrust as the rear leg trails.
        const target=legIK(.49-.085*charged.wind-.065*charged.lunge,s*(.09+.19*charged.lunge));
        thigh=mixPose(thigh,target.thigh,charged.weight);
        knee=mixPose(knee,target.knee,charged.weight);
        ankle=mixPose(ankle,target.ankle,charged.weight);
        legRoll+=s*.07*charged.weight;
        // Bring the ankles together during the hovering draw, then
        // open the forward leg on the advancing cut. The rear leg stays
        // lightly bent rather than collapsing both knees under the hips.
        const lead=s===1, gather=charged.gatherFloat*charged.weight;
        thigh=mixPose(thigh,lead?-.11:.28,gather);
        knee=mixPose(knee,lead?.13:.40,gather);
        ankle=mixPose(ankle,lead?.19:.14,gather);
        legRoll=mixPose(legRoll,lead?-.23:.26,gather);
        const float=charged.suspension*charged.weight;
        thigh=mixPose(thigh,lead?-.32:.20,float);
        knee=mixPose(knee,lead?.13:.47,float);
        ankle=mixPose(ankle,lead?.08:.16,float);
        legRoll=mixPose(legRoll,lead?.035:-.085,float);
      }
      if(counter.weight>.001){
        // The leg nearest the direction of the sweep stretches as the
        // trailing knee folds, then both ease back to the existing gait.
        const f=counter.float*counter.weight,lead=s===1;
        thigh=mixPose(thigh,lead?-.34:.43,f);
        knee=mixPose(knee,lead?.24:.88,f);
        ankle=mixPose(ankle,lead?-.12:-.28,f);
        legRoll+=s*.12*f;
      }
      if(dive.weight>.002){
        if(g.plungeActive){
          const accent=diveAirAccent(g.plungeElapsed),pose=diveAirLegCue(g.plungeElapsed,s);
          // Blend the early asymmetric turn over the takeoff posture;
          // the final contact remains exactly on the old legs/clock.
          const w=accent;
          thigh=mixPose(thigh,pose.thigh,w);knee=mixPose(knee,pose.knee,w);
          ankle=mixPose(ankle,pose.ankle,w);
          legRoll=mixPose(legRoll+s*(.22*dive.down-.13*dive.tuck),s*.035+pose.roll,w);
        }
        else if(!g.air){
          const landing=diveLandingLegCue(g.plungeElapsed,landingAge,s),w=landing.weight*(1-smooth(g.pace/2));
          thigh=mixPose(thigh,landing.thigh,w);
          knee=mixPose(knee,landing.knee,w);
          ankle=mixPose(ankle,landing.ankle,w);
          legRoll=mixPose(legRoll,s*.035+landing.roll,w);
        }
      }
      if(through>.001){
        const lunge=legIK(.39-.045*rift.recoil,s===1?-.309:.275);
        thigh=mixPose(thigh,lunge.thigh,through);
        knee=mixPose(knee,lunge.knee,through);
        ankle=mixPose(ankle,lunge.ankle,through);
        legRoll+=s*.21*through;
      }
      if(land>0&&!g.air&&dive.landing<.01&&(!activeStrike||heavy>.5&&cue.settle>0)){
        const crouch=legIK(.49-.14*land,.045);
        thigh=mixPose(thigh,crouch.thigh,land);knee=mixPose(knee,crouch.knee,land);ankle=mixPose(ankle,crouch.ankle,land);
      }
      if(slide>.001){
        // Feet remain near the supporting surface: leading leg reaches
        // forwards, rear foot braces in a distinctly lower stance.
        const low=legIK(.31,s===1?.36:-.18);
        thigh=mixPose(thigh,low.thigh,slide);knee=mixPose(knee,low.knee,slide);
        ankle=mixPose(ankle,low.ankle,slide);legRoll=mixPose(legRoll,s*.13,slide);
      }
      if(rollTuck>.001){
        thigh=mixPose(thigh,-1.30,rollTuck);knee=mixPose(knee,1.92,rollTuck);
        ankle=mixPose(ankle,-.40,rollTuck);legRoll=mixPose(legRoll,s*.09,rollTuck);
      }
      if(wall>.001){
        // A running gait along the tangent, not an upward climbing loop.
        const step=wallStep*s,flex=.22+.76*Math.max(0,-step);
        thigh=mixPose(thigh,-.18+.79*step,wall);knee=mixPose(knee,flex,wall);
        ankle=mixPose(ankle,-.30*flex,wall);legRoll=mixPose(legRoll,s*.045,wall);
      }
      if(wallKick>.001){
        const near=s===wallSide;
        thigh=mixPose(thigh,near?.34:-.78,wallKick);
        knee=mixPose(knee,near?.14:1.04,wallKick);
        ankle=mixPose(ankle,near?-.08:-.33,wallKick);
      }
      if(normalMotion.weight>.001){
        if(strideMix<1){
          const lift=riteNormalLeg(normalAge,g.rite.basicBeat,s),w=lift.weight*(1-strideMix);
          thigh=mixPose(thigh,lift.thigh,w);knee=mixPose(knee,lift.knee,w);
          ankle=mixPose(ankle,lift.ankle,w);legRoll=mixPose(legRoll,lift.roll,w);
        }
        if(strideCast){
          const tuck=riteStrideAccent(target.lift,g.rite.basicBeat,s,normalMotion.release)*strideMix;
          thigh-=.68*tuck;knee+=tuck;ankle-=.32*tuck;
        }
      }
      if(domainChoice.weight>.001){
        const lift=riteDomainChoiceLeg(domainChoiceAge,g.rite.picks.length,s,domainChoiceStill);
        thigh=mixPose(thigh,lift.thigh,lift.weight);knee=mixPose(knee,lift.knee,lift.weight);
        ankle=mixPose(ankle,lift.ankle,lift.weight);legRoll=mixPose(legRoll,lift.roll,lift.weight);
      }
      if(prayerChannel.weight>.001){
        const lift=ritePrayerChannelLeg(channelAge,channelRemaining,s,prayerChoiceStill);
        thigh=mixPose(thigh,lift.thigh,lift.weight);knee=mixPose(knee,lift.knee,lift.weight);
        ankle=mixPose(ankle,lift.ankle,lift.weight);legRoll=mixPose(legRoll,lift.roll,lift.weight);
      }
      if(prayerChoice.weight>.001){
        const lift=ritePrayerChoiceLeg(prayerChoiceAge,g.rite.picks.length,s,prayerChoiceStill);
        thigh=mixPose(thigh,lift.thigh,lift.weight);knee=mixPose(knee,lift.knee,lift.weight);
        ankle=mixPose(ankle,lift.ankle,lift.weight);legRoll=mixPose(legRoll,lift.roll,lift.weight);
      }
      if(redGesture.weight>.001){
        const lift=riteRedLeg(redAge,s,redStill);
        thigh=mixPose(thigh,lift.thigh,lift.weight);knee=mixPose(knee,lift.knee,lift.weight);
        ankle=mixPose(ankle,lift.ankle,lift.weight);legRoll=mixPose(legRoll,lift.roll,lift.weight);
      }
      if(fieldGesture.weight>.001){
        const lift=riteFieldLeg(fieldAge,s,fieldStill);
        thigh=mixPose(thigh,lift.thigh,lift.weight);knee=mixPose(knee,lift.knee,lift.weight);
        ankle=mixPose(ankle,lift.ankle,lift.weight);legRoll=mixPose(legRoll,lift.roll,lift.weight);
      }
      if(chaosGesture.weight>.001){
        const lift=riteChaosLeg(chaosAge,s,chaosStill);
        thigh=mixPose(thigh,lift.thigh,lift.weight);knee=mixPose(knee,lift.knee,lift.weight);
        ankle=mixPose(ankle,lift.ankle,lift.weight);legRoll=mixPose(legRoll,lift.roll,lift.weight);
      }
      if(oathInvocation.weight>.001){
        const lift=riteOathInvocationLeg(oathAge,s,oathStill);
        thigh=mixPose(thigh,lift.thigh,lift.weight);knee=mixPose(knee,lift.knee,lift.weight);
        ankle=mixPose(ankle,lift.ankle,lift.weight);legRoll=mixPose(legRoll,lift.roll,lift.weight);
      }
      if(purity.weight>.001){
        const lift=ritePurityLeg(purityAge,s,purityStill);
        thigh=mixPose(thigh,lift.thigh,lift.weight);knee=mixPose(knee,lift.knee,lift.weight);
        ankle=mixPose(ankle,lift.ankle,lift.weight);legRoll=mixPose(legRoll,lift.roll,lift.weight);
      }
      if(yellow>.001){
        const lift=riteYellowLeg(yellowAge,g.face,g.rite.yellowAngle,s);
        thigh=mixPose(thigh,lift.thigh,lift.weight);knee=mixPose(knee,lift.knee,lift.weight);
        ankle=mixPose(ankle,lift.ankle,lift.weight);legRoll=mixPose(legRoll,lift.roll,lift.weight);
      }
      if(localDown>0){const lower=coopDownLeg(s);thigh=mixPose(thigh,lower.thigh,localDown);knee=mixPose(knee,lower.knee,localDown);ankle=mixPose(ankle,lower.ankle,localDown);legRoll=mixPose(legRoll,lower.roll,localDown);}
      mat4.rotateZ(leg,leg,legRoll);mat4.rotateX(leg,leg,thigh);
      visible(player.leg,leg);
      const shin=at(0,-.25,0,leg);mat4.rotateX(shin,shin,knee);visible(player.shin,shin);
      const foot=at(0,-.265,0,shin);mat4.rotateX(foot,foot,ankle);visible(player.foot,foot);

      const arm=at(.225*s,.94+(s===1?castRaise*.075:0),0,torso);
      let shoulderX=-.08-s*walk*(.54+.43*run)*moving,
        shoulderY=s*.09, shoulderZ=s*(.18+.08*moving),
        elbow=-.14-.52*moving-.38*run;
      if(g.air||dash){
        shoulderZ=s*(gliding?1.38:dash?.40:1.04);
        shoulderX=gliding?-.30:dash?.42+s*.54:-.65+s*.15;
        elbow=gliding?-.22:-.62;
      }
      if(ascentWeight>.001){
        const right=s===1;
        shoulderX=mixPose(shoulderX,right?ascent.armX:ascent.freeX,ascentWeight);
        shoulderY=mixPose(shoulderY,right?ascent.armY:ascent.freeY,ascentWeight);
        shoulderZ=mixPose(shoulderZ,right?ascent.armZ:ascent.freeZ,ascentWeight);
        elbow=mixPose(elbow,right?ascent.armElbow:ascent.freeElbow,ascentWeight);
      }
      if(land>0&&!g.air){shoulderZ+=s*.42*land;shoulderX-=.7*land;elbow-=.38*land;}
      if(dive.weight>.001){
        const right=s===1;
        const w=dive.weight,reach=dive.down;
        shoulderX=mixPose(shoulderX,right?-1.49+.94*reach+.71*dive.plant:-.61+1.07*reach,w);
        shoulderY=mixPose(shoulderY,right?.34-.75*reach:-.63,w);
        shoulderZ=mixPose(shoulderZ,s*(right?1.19-.69*reach:.91+.48*reach),w);
        elbow=mixPose(elbow,right?-.66+.59*reach:-.64+.46*reach,w);
        if(!right&&g.plungeActive){
          const accent=diveAirAccent(g.plungeElapsed)*w;
          shoulderX=mixPose(shoulderX,-.12,accent);
          shoulderY=mixPose(shoulderY,-.45,accent);
          shoulderZ=mixPose(shoulderZ,-1.62,accent);
          elbow=mixPose(elbow,-.21,accent);
        }
      }
      if(recallFinish.weight>.001){
        const {weight,open,gather,release}=recallFinish,right=s===1;
        shoulderX=mixPose(shoulderX,right?-.85+.47*open+.24*gather:-1.26+.73*open-.32*gather-.37*release,weight);
        shoulderY=mixPose(shoulderY,right?.20-.30*open-.28*gather:-.57+.45*open-.43*gather+.36*release,weight);
        shoulderZ=mixPose(shoulderZ,s*(right?.52+.49*open:.43+.76*open-.26*gather+.33*release),weight);
        elbow=mixPose(elbow,right?-.62+.32*open:-.93+.63*open-.42*gather+.25*release,weight);
      }
      if(attacking){
        const dominant=s===1;
        const cross=g.combo===2?Math.sin(swing*Math.PI*2):0;
        const gate=g.combo===3,prism=g.combo===4;
        const thrust=gate?-.55-.95*pulse(swing)+s*.38*Math.sin(swing*TAU):prism?-2.25*anticipation-.95*snap:dominant?-1.35-anticipation*.92+snap*1.75:-.50-.46*cross;
        if(dominant){
          shoulderX=mixPose(shoulderX,cue.armX,attackWeight);
          shoulderY=mixPose(shoulderY,cue.armY,attackWeight);
          shoulderZ=mixPose(shoulderZ,cue.armZ,attackWeight);
          elbow=mixPose(elbow,cue.armElbow,attackWeight);
        }else{
          shoulderX=mixPose(shoulderX,thrust,attackWeight);
          shoulderZ=mixPose(shoulderZ,s*(gate?1.38-.26*Math.cos(swing*TAU):prism?.58+.85*snap:.55+.79*pulse(swing)+s*.12*cross),attackWeight);
          shoulderY=mixPose(shoulderY,gate?s*.36*Math.sin(swing*TAU):prism?s*.25:side*(anticipation*1.02-snap*1.38)*-.7,attackWeight);
          elbow=mixPose(elbow,gate?-.34-.26*cross:prism?-.18-.62*anticipation:-.50,attackWeight);
        }
      }
      if(s===-1&&cue.freeBlend>.001){
        const w=attackWeight*cue.freeBlend;
        shoulderX=mixPose(shoulderX,cue.freeX,w);
        shoulderY=mixPose(shoulderY,cue.freeY,w);
        shoulderZ=mixPose(shoulderZ,cue.freeZ,w);
        elbow=mixPose(elbow,cue.freeElbow,w);
      }
      if(s===-1&&prismSuspension>.001){
        const open=prismHover.open*prismSuspension;
        // Keep the preparatory hand authored, then open wide in the
        // levitated finish. The actual sword grip still tracks the blade.
        shoulderX=mixPose(shoulderX,-.18,open);
        shoulderY=mixPose(shoulderY,-.28,open);
        shoulderZ=mixPose(shoulderZ,-1.47,open);
        elbow=mixPose(elbow,-.20,open);
      }
      if(s===1&&prismSuspension>.001){
        const open=prismHover.open*prismSuspension*.80;
        shoulderX=mixPose(shoulderX,-.44,open);
        shoulderY=mixPose(shoulderY,.25,open);
        shoulderZ=mixPose(shoulderZ,1.30,open);
        elbow=mixPose(elbow,-.24,open);
      }
      if(g.heavyLeft>0){
        const dominant=s===1;
        if(g.counterMode){
          const sweep=smooth((heavyPhase-.14)/.29),ready=1-sweep;
          shoulderX=mixPose(shoulderX,dominant?-1.90+1.18*sweep:-.62,heavyPose);
          shoulderY=mixPose(shoulderY,dominant?.95*ready-.94*sweep:.32*ready,heavyPose);
          shoulderZ=mixPose(shoulderZ,s*(dominant?1.15*ready-.28*sweep:.88),heavyPose);
          elbow=mixPose(elbow,dominant?-.62*ready-.18*sweep:-.48,heavyPose);
          if(!dominant){
            // Brace the casting palm into the gather, then let it fan
            // outward opposite the real cut; the sword hand is untouched.
            const guard=counter.freeGuard*counter.weight,open=counter.freeOpen*counter.weight;
            shoulderX=mixPose(shoulderX,-1.04,guard);
            shoulderY=mixPose(shoulderY,.53,guard);
            shoulderZ=mixPose(shoulderZ,-.44,guard);
            elbow=mixPose(elbow,-1.04,guard);
            shoulderX=mixPose(shoulderX,-.27,open);
            shoulderY=mixPose(shoulderY,-.38,open);
            shoulderZ=mixPose(shoulderZ,-1.35,open);
            elbow=mixPose(elbow,-.16,open);
          }
        }else{
          const {wind,release,follow,weight}=charged;
          shoulderX=mixPose(shoulderX,dominant?-.46+.66*wind-1.20*release+.46*follow:-.60-.23*wind+.74*release,weight);
          shoulderY=mixPose(shoulderY,dominant?.30+.95*wind-.66*release-.42*follow:-.35+.46*release,weight);
          shoulderZ=mixPose(shoulderZ,s*(dominant?.46+.58*wind+.23*release+.36*follow:.68+.56*wind+.32*release),weight);
          elbow=mixPose(elbow,dominant?-.46-.46*wind+.39*release-.24*follow:-.45-.26*wind+.26*release,weight);
          if(!dominant){
            const gather=charged.gatherFloat*weight;
            shoulderX=mixPose(shoulderX,-1.03,gather);
            shoulderY=mixPose(shoulderY,-.22,gather);
            shoulderZ=mixPose(shoulderZ,-.64,gather);
            elbow=mixPose(elbow,-.56,gather);
            const w=charged.suspension*weight;
            shoulderX=mixPose(shoulderX,-.10,w);
            shoulderY=mixPose(shoulderY,-.64,w);
            shoulderZ=mixPose(shoulderZ,-1.22,w);
            elbow=mixPose(elbow,-.18,w);
          }
        }
      }
      if(g.skillLeft>0){
        const dominant=s===1;
        const {release,gather,recoil,weight,sweep}=seal;
        shoulderX=mixPose(shoulderX,dominant?-1.35-1.02*gather+.85*release+.42*sweep:-.64-.90*gather+.45*release-.25*sweep,weight);
        shoulderY=mixPose(shoulderY,dominant?.48+.44*gather-1.06*release-.22*sweep:-.37+.69*release-.34*sweep,weight);
        shoulderZ=mixPose(shoulderZ,s*(dominant?.47+.70*release+.18*recoil+.18*sweep:.88+.41*gather-.37*release+.24*sweep),weight);
        elbow=mixPose(elbow,dominant?-.21-.46*gather+.17*release-.16*sweep:-.51+.30*gather-.16*release+.14*sweep,weight);
      }
      if(g.ultimateLeft>0){
        const dominant=s===1;
        shoulderX=mixPose(shoulderX,dominant?-2.33*uc.ready-1.19*uc.cut+.54*guard:-.48-uc.ready*.65+.64*uc.cut,uc.weight);
        shoulderY=mixPose(shoulderY,dominant?.76*uc.ready+.83*uc.cut:s*.55,uc.weight);
        shoulderZ=mixPose(shoulderZ,dominant?-.21*uc.ready+.52*uc.cut:-.44-.85*uc.cut,uc.weight);
        elbow=mixPose(elbow,dominant?-.14-.11*uc.ready:-.72*uc.ready-.14,uc.weight);
        if(!dominant){
          const gesture=smooth((stage+.03)/.20)*(1-smooth((stage-.63)/.40));
          shoulderX=mixPose(shoulderX,-1.47,gesture);
          shoulderY=mixPose(shoulderY,-.27,gesture);
          shoulderZ=mixPose(shoulderZ,-.88,gesture);
          elbow=mixPose(elbow,-.34,gesture);
        }
      }
      if(slide>.001){
        shoulderZ=mixPose(shoulderZ,s*.78,slide);shoulderX=mixPose(shoulderX,-.63+s*.21,slide);
        shoulderY=mixPose(shoulderY,s*.24,slide);elbow=mixPose(elbow,-.38,slide);
      }
      if(rollTuck>.001){
        shoulderX=mixPose(shoulderX,-.94,rollTuck);shoulderZ=mixPose(shoulderZ,s*.26,rollTuck);
        elbow=mixPose(elbow,-1.42,rollTuck);
      }
      if(wall>.001){
        const near=s===wallSide;
        shoulderX=mixPose(shoulderX,near?-.38:-.28-wallStep*s*.69,wall);
        shoulderZ=mixPose(shoulderZ,s*(near?.78:.38),wall);
        shoulderY=mixPose(shoulderY,near?s*.26:s*.08,wall);
        elbow=mixPose(elbow,near?-.82:-.66,wall);
      }
      if(wallKick>.001){
        shoulderX=mixPose(shoulderX,s===wallSide?-.90:-.48,wallKick);
        shoulderZ=mixPose(shoulderZ,s*(s===wallSide?1.12:.72),wallKick);
        elbow=mixPose(elbow,-.37,wallKick);
      }
      if(sailOpen>.001){
        shoulderZ=mixPose(shoulderZ,s*2.22,sailOpen);
        shoulderX=mixPose(shoulderX,-.22,sailOpen);
        shoulderY=mixPose(shoulderY,0,sailOpen);
        elbow=mixPose(elbow,-.34,sailOpen);
      }
      if(g.riteActive&&sailOpen<.01&&g.dashLeft<=0){
        const q=clamp((t-g.rite.lastAction)/.63),w=Math.sin(Math.PI*q);
        const casting=g.rite.phase==='prayer'||g.rite.phase==='domain';
        const power=casting?Math.max(.4,w):g.rite.action==='beam'?beamCue.weight:w,action=g.rite.action;
        const sweep=action==='yellow'?Math.sin(q*TAU):0;
        const field=action==='blue'?riteFieldCue(t-g.rite.lastAction).pose:0;
        const redLift=action==='red'?riteRedCue(t-g.rite.lastAction).lift:0;
        const matrix=action==='blue'?.45:0;
        shoulderX=mixPose(shoulderX,(s===1?-1.45:-.72)-matrix+sweep*.40,power);
        shoulderY=mixPose(shoulderY,s*(.30+sweep*.68),power);
        shoulderZ=mixPose(shoulderZ,s*(casting?.98:.52)+sweep*.50,power);
        elbow=mixPose(elbow,s===1?-.22:-.8,power);
        if(field>.001){
          shoulderX=mixPose(shoulderX,s===1?-1.40:-.80,field);
          shoulderY=mixPose(shoulderY,s===1?.36:-.48,field);
          shoulderZ=mixPose(shoulderZ,s*(s===1?.70:1.26),field);
          elbow=mixPose(elbow,s===1?-.22:-.38,field);
        }
        if(redLift>.001){
          shoulderX=mixPose(shoulderX,s===1?-1.77:-.65,redLift);
          shoulderY=mixPose(shoulderY,s===1?.32:-.37,redLift);
          shoulderZ=mixPose(shoulderZ,s*(s===1?.34:1.04),redLift);
          elbow=mixPose(elbow,s===1?-.40:-.26,redLift);
        }
        if(action==='beam'){const lead=beamCue.side===s||beamCue.side===0;
          shoulderX=mixPose(shoulderX,lead?-1.35:-.42,beamCue.weight);shoulderY=mixPose(shoulderY,lead?s*.29:-s*.24,beamCue.weight);
          shoulderZ=mixPose(shoulderZ,s*(lead?.52+beamCue.open:.29),beamCue.weight);elbow=mixPose(elbow,lead?-.23:-.68,beamCue.weight);
          if(normalMotion.weight>.001){
            const final=normalMotion.side===0;
            shoulderX=mixPose(shoulderX,final?(s===1?-1.42:-.65):lead?-1.25:-.35,normalMotion.release);
            shoulderY=mixPose(shoulderY,s*(final?.52:lead?.39:-.33),normalMotion.weight);
            shoulderZ=mixPose(shoulderZ,s*(final?1.32:lead?.81:.59),normalMotion.weight);
            elbow=mixPose(elbow,lead?-.18:-.52,normalMotion.release);
          }}
      }
      if(redGesture.weight>.001){
        const {raise,bow,weight}=redGesture,right=s===1;
        shoulderX=mixPose(shoulderX,right?-1.28-.69*raise+.89*bow:-.66-.67*raise+.32*bow,weight);
        shoulderY=mixPose(shoulderY,right?.25+.23*raise-.26*bow:-.23-.45*raise+.30*bow,weight);
        shoulderZ=mixPose(shoulderZ,s*(right?.43+.18*raise+.21*bow:.64+.61*raise-.26*bow),weight);
        elbow=mixPose(elbow,right?-.50+.23*raise-.20*bow:-.61+.38*raise-.19*bow,weight);
      }
      if(fieldGesture.weight>.001){
        const sweep=fieldGesture.sweep,gather=fieldGesture.gather,right=s===1;
        shoulderX=mixPose(shoulderX,right?-1.24-.49*gather+.54*sweep:-.54-.68*sweep,fieldGesture.weight);
        shoulderY=mixPose(shoulderY,right?.27+.42*gather-.56*sweep:-.18-.46*sweep,fieldGesture.weight);
        shoulderZ=mixPose(shoulderZ,s*(right?.54+.35*sweep:.46+.81*sweep),fieldGesture.weight);
        elbow=mixPose(elbow,right?-.47+.24*sweep:-.91+.67*sweep,fieldGesture.weight);
      }
      if(prayerPose.weight>.001){const open=prayerPose.open;shoulderX=mixPose(shoulderX,s===1?-.82-.50*open:-1.04+.26*open,prayerPose.weight);shoulderY=mixPose(shoulderY,s*(-.28+.61*open),prayerPose.weight);shoulderZ=mixPose(shoulderZ,s*(.42+.85*open),prayerPose.weight);elbow=mixPose(elbow,-.94+.55*open,prayerPose.weight);}
      if(prayerChannel.weight>.001){
        const {weight,gather,breath}=prayerChannel,right=s===1;
        shoulderX=mixPose(shoulderX,right?-.66-.53*gather:-.90-.32*gather,weight);
        shoulderY=mixPose(shoulderY,right?.20+.17*gather:.15+.21*gather,weight);
        shoulderZ=mixPose(shoulderZ,s*(right?.46-.12*gather:.44-.16*gather),weight);
        elbow=mixPose(elbow,right?-.84-.18*gather:-1.17-.10*gather+.04*breath,weight);
      }
      if(domainChoice.weight>.001){
        const armPose=riteDomainChoiceArm(domainChoiceAge,g.rite.picks.length,s,domainChoiceStill);
        shoulderX=mixPose(shoulderX,armPose.x,armPose.weight);shoulderY=mixPose(shoulderY,armPose.y,armPose.weight);
        shoulderZ=mixPose(shoulderZ,armPose.z,armPose.weight);elbow=mixPose(elbow,armPose.elbow,armPose.weight);
      }
      if(prayerChoice.weight>.001){
        const {gather,open,side,weight}=prayerChoice,right=s===1;
        shoulderX=mixPose(shoulderX,right?-1.27-.18*gather+.36*open:-1.32-.33*open+.12*gather,weight);
        shoulderY=mixPose(shoulderY,right?.20+.30*side*open:-.12-.43*open,weight);
        shoulderZ=mixPose(shoulderZ,s*(right?.51+.45*open:.25+.99*open),weight);
        elbow=mixPose(elbow,right?-.66+.36*open:-1.19+.95*open,weight);
      }
      if(chaosGesture.weight>.001){
        const {gather,sweep,recoil,weight}=chaosGesture,right=s===1;
        shoulderX=mixPose(shoulderX,right?-.66-.53*gather+.54*sweep-.20*recoil:-.56-.33*gather-1.11*sweep+.30*recoil,weight);
        shoulderY=mixPose(shoulderY,right?.20-.48*gather+.63*sweep:-.11+.45*gather-.24*sweep,weight);
        shoulderZ=mixPose(shoulderZ,s*(right?.44+.63*sweep:.38+.70*sweep+.20*recoil),weight);
        elbow=mixPose(elbow,right?-.54-.55*gather+.31*sweep:-.52-.65*gather+.39*sweep,weight);
      }
      if(purity.weight>.001){
        const open=purity.open,right=s===1;
        // Raise the staff securely in the right hand; the left palm
        // opens up and toward the distant cast instead of following it.
        shoulderX=mixPose(shoulderX,right?-1.42-.43*open:-1.08-.64*open,purity.weight);
        shoulderY=mixPose(shoulderY,right?.32+.26*open:-.10-.30*open,purity.weight);
        shoulderZ=mixPose(shoulderZ,s*(right?.59+.35*open:.44+.68*open),purity.weight);
        elbow=mixPose(elbow,right?-.43+.22*open:-.77+.59*open,purity.weight);
      }
      if(intro.palm>.001){
        // Left palm leads the genuine close-up; right hand retains the
        // existing fantasy staff instead of changing weapon ownership.
        shoulderX=mixPose(shoulderX,s===-1?-1.66+.29*entryGesture.release*entryGesture.weight:-.52,intro.palm);
        shoulderY=mixPose(shoulderY,s===-1?-.10:.26,intro.palm);
        shoulderZ=mixPose(shoulderZ,s===-1?-.36-.25*entryGesture.release*entryGesture.weight:.50,intro.palm);
        elbow=mixPose(elbow,s===-1?-.12-.22*entryGesture.release*entryGesture.weight:-.62,intro.palm);
      }
      if(oath.pose>.001){
        // Raised staff and open free arm: both still use the real rig.
        shoulderX=mixPose(shoulderX,s===1?-1.35-.48*oath.raise:-.82+.50*oath.open,oath.pose);
        shoulderY=mixPose(shoulderY,s*(.18+.26*oath.open),oath.pose);
        shoulderZ=mixPose(shoulderZ,s*(s===1?.75+.33*oath.open:.76+.79*oath.open),oath.pose);
        elbow=mixPose(elbow,s===1?-.22:-.62+.37*oath.open,oath.pose);
      }
      if(oathInvocation.weight>.001){
        const {weight,gather,release,settle}=oathInvocation,right=s===1;
        shoulderX=mixPose(shoulderX,right?-1.40-.79*gather+.35*release+.52*settle:-.54-1.10*gather+.76*release+.27*settle,weight);
        shoulderY=mixPose(shoulderY,right?.20+.21*gather+.34*release:-.10-.25*gather-.19*release,weight);
        shoulderZ=mixPose(shoulderZ,s*(right?.43+.23*gather+.57*release:.34+.42*gather+1.12*release),weight);
        elbow=mixPose(elbow,right?-.48+.30*gather+.20*release:-.84+.37*gather+.63*release,weight);
      }
      if(yellow>.001){
        const lead=s===yellowMotion.side;
        shoulderX=mixPose(shoulderX,lead?-.58-.37*yellowMotion.release:.42-.65*yellowMotion.release,yellowMotion.weight);
        shoulderY=mixPose(shoulderY,s*(.42+.32*yellowMotion.release),yellowMotion.weight);
        shoulderZ=mixPose(shoulderZ,s*(.87+.53*yellowMotion.reach),yellowMotion.weight);
        elbow=mixPose(elbow,lead?-.43+.22*yellowMotion.release:-.28,yellowMotion.weight);
      }
      if(localYuki&&localYuki.weight>.001&&!g.air&&!dash&&!gliding&&sailOpen<=.001){
        const armPose=s===1?localYuki.right:localYuki.left;
        shoulderX=mixPose(shoulderX,armPose.x,localYuki.weight);
        shoulderY=mixPose(shoulderY,armPose.y,localYuki.weight);
        shoulderZ=mixPose(shoulderZ,armPose.z,localYuki.weight);
        elbow=mixPose(elbow,armPose.elbow,localYuki.weight);
      }
      if(localDown>0){const support=coopDownArm(s);shoulderX=mixPose(shoulderX,support.x,localDown);shoulderY=mixPose(shoulderY,support.y,localDown);shoulderZ=mixPose(shoulderZ,support.z,localDown);elbow=mixPose(elbow,support.elbow,localDown);}
      mat4.rotateZ(arm,arm,shoulderZ);mat4.rotateY(arm,arm,shoulderY);mat4.rotateX(arm,arm,shoulderX);
      visible(player.arm,arm);
      const forearm=at(0,-.18,.012,arm);mat4.rotateX(forearm,forearm,elbow);visible(player.forearm,forearm);
      const hand=at(0,-.16,.037,forearm);mat4.rotateZ(hand,hand,s*.10);visible(player.hand,hand);
      if(s===-1&&intro.palm>.001){
        ritePalmOrigin=[hand[12]+Math.sin(g.face)*.17,hand[13]+.065,hand[14]+Math.cos(g.face)*.17];
      }
      if(sailOpen>.001){const grip=at(0,-.038,.012,hand);grips.push([grip[12],grip[13],grip[14]]);}
      if(s===-1&&stage>=.10&&stage<.52){
        // Palm-centred preparation sigil: separate from the held sword.
        sealOrigin=[hand[12]-Math.cos(g.face)*.23+Math.sin(g.face)*.24,hand[13]+.095,hand[14]+Math.sin(g.face)*.23+Math.cos(g.face)*.24];
      }
      if(s===1&&sailOpen<=.001){
        const wrist=swordWrist(g.combo,cue,g.ultimateLeft>0?uc.weight:0,uc.ready,uc.cut,g.plungeActive,moving);
        if(g.heavyLeft>0){
          const thrust=smooth((heavyPhase-.25)/.31),sweep=smooth((heavyPhase-.14)/.29);
          wrist.pitch=mixPose(wrist.pitch,g.counterMode?1.16-.74*sweep:.55+thrust*.78,heavyPose);
          wrist.roll=mixPose(wrist.roll,g.counterMode?-.82+1.82*sweep:-.70+thrust*.25,heavyPose);
          wrist.yaw=mixPose(wrist.yaw,g.counterMode?.65-.95*sweep:.5*(1-thrust),heavyPose);
        }
        const sword=at(0,-.038,.012,hand);
        mat4.rotateZ(sword,sword,wrist.roll);mat4.rotateY(sword,sword,wrist.yaw);mat4.rotateX(sword,sword,wrist.pitch);
        if(stage<0&&cue.guide>.001){
          pointSword(sword,g.attackAngle+cue.bearing,cue.elevation,cue.twist,cue.guide);
        }
        if(jump>.001)pointSword(sword,g.face+1.51,.17+.18*jump,.82,jump);
        if(ascentWeight>.001){
          const clearance=clamp((sword[13]-g.supportY-.075)/SWORD_TIP,-.55,1);
          pointSword(sword,g.face+ascent.bearing,Math.max(ascent.elevation,-Math.asin(clearance)),ascent.twist,ascentWeight);
        }
        if(dive.weight>.001){
          // Feed the landing plane to the grip solver. A long blade
          // changes angle at contact instead of disappearing underground.
          const clearance=clamp((sword[13]-g.supportY-.075)/SWORD_TIP,-.55,1);
          const elevation=Math.max(dive.elevation,-Math.asin(clearance));
          pointSword(sword,g.plungeAngle+dive.bearing,elevation,.34+.88*dive.down,dive.weight);
        }
        if(recallFinish.weight>.001){
          const {weight,open,gather,release}=recallFinish;
          const clearance=clamp((sword[13]-g.supportY-.075)/SWORD_TIP,-.55,1);
          pointSword(sword,g.plungeAngle+.47+1.23*open-.26*gather+.24*release,Math.max(.24+.27*open+.34*gather-.13*release,-Math.asin(clearance)),.34+.42*open+.18*gather,weight);
        }
        if(g.skillLeft>0){
          const clearance=clamp((sword[13]-g.supportY-.075)/SWORD_TIP,-.55,1);
          pointSword(sword,g.skillAngle+seal.bearing,Math.max(seal.elevation,-Math.asin(clearance)),seal.twist,seal.weight);
        }
        if(counter.weight>.001){
          // The cross-cut pivots at the physical right-hand grip, with
          // the blade clearing the actual ground/support plane.
          const clearance=clamp((sword[13]-g.supportY-.075)/SWORD_TIP,-.55,1);
          pointSword(sword,g.heavyAngle+counter.bearing,Math.max(counter.elevation,-Math.asin(clearance)),counter.twist,counter.weight);
        }
        if(charged.weight>.001){
          const clearance=clamp((sword[13]-g.supportY-.075)/SWORD_TIP,-.55,1);
          pointSword(sword,g.heavyAngle+charged.bearing,Math.max(charged.elevation,-Math.asin(clearance)),charged.twist,charged.weight);
        }
        if(stage>=0){
          pointSword(sword,g.face+.18+uc.cut*1.91-guard*.58,1.39-uc.cut*1.65+guard*.71,
            .06+uc.cut*1.29,uc.weight);
        }
        // Same physical grip for all attacks and the ultimate. No hand swaps.
        if(g.riteActive){
          const q=clamp((t-g.rite.lastAction)/.65),w=g.rite.action==='beam'?beamCue.weight:Math.sin(Math.PI*q);
          if(t-g.rite.lastAction<.65)pointSword(sword,g.face+(g.rite.action==='beam'?beamCue.side*.35:0),0.12+w*.62+(g.rite.action==='beam'?beamCue.lift*w:0),.3,w);
          if(g.rite.action==='beam'&&normalMotion.weight>.001)pointSword(sword,g.face+.41*normalMotion.side,normalMotion.staff+.43*normalMotion.release,.30+.28*normalMotion.side,normalMotion.weight);
          if(g.rite.action==='yellow'&&yellowMotion.weight>.001)pointSword(sword,g.face+.24*yellowMotion.side+.24*yellowMotion.yaw,.42+.76*yellowMotion.release,.24+yellowMotion.roll,yellowMotion.weight);
          if(g.rite.action==='red'){const lift=riteRedCue(t-g.rite.lastAction).lift;pointSword(sword,g.face+.24,1.32,.19,lift);}
          if(redGesture.weight>.001)pointSword(sword,g.face+.24+.24*redGesture.raise-.28*redGesture.bow,1.06+.54*redGesture.raise-.92*redGesture.bow,.19+.21*redGesture.bow,redGesture.weight);
          if(g.rite.action==='blue'){const field=riteFieldCue(t-g.rite.lastAction).pose;pointSword(sword,g.face+.24,1.08,.22,field);}
          if(fieldGesture.weight>.001)pointSword(sword,g.face+.24-.43*fieldGesture.gather+.53*fieldGesture.sweep,1.08+.31*fieldGesture.gather-.78*fieldGesture.sweep,.22-.17*fieldGesture.sweep,fieldGesture.weight);
          if(prayerPose.weight>.001)pointSword(sword,g.face+.24+.36*prayerPose.open,1.10-.80*prayerPose.open,.22,prayerPose.weight);
          if(prayerChannel.weight>.001)pointSword(sword,g.face+.06+.12*prayerChannel.gather,1.31+.12*prayerChannel.gather,.17,prayerChannel.weight);
          if(prayerChoice.weight>.001)pointSword(sword,g.face+.24+.28*prayerChoice.side*prayerChoice.open,1.10+.18*prayerChoice.gather-.61*prayerChoice.open,.22+.15*prayerChoice.side*prayerChoice.open,prayerChoice.weight);
          if(domainChoice.weight>.001)pointSword(sword,g.face+domainChoice.staffYaw,domainChoice.staffElevation,domainChoice.staffTwist,domainChoice.weight);
          if(purity.weight>.001)pointSword(sword,g.face+.28+.28*purity.open,1.08+.31*purity.open,.24,purity.weight);
          if(chaosGesture.weight>.001)pointSword(sword,g.face+.12-.43*chaosGesture.gather+.78*chaosGesture.sweep,.74+.38*chaosGesture.gather-.61*chaosGesture.sweep,.22+.38*chaosGesture.sweep,chaosGesture.weight);
          if(intro.palm>.001)pointSword(sword,g.face+.28,1.22,.21,intro.palm);
          if(oath.pose>.001)pointSword(sword,g.face+.32+.42*oath.open,1.39-.57*oath.open,.31,oath.pose);
          if(oathInvocation.weight>.001){const {weight,gather,release,settle}=oathInvocation;pointSword(sword,g.face+.25-.14*gather+.42*release,1.30+.24*gather-.43*release-.35*settle,.24+.26*release,weight);}
          if(movingRiteAim.weight>.001){
            // Correct the world-space wrist bearing without rotating the
            // hips/stride or changing the already released projectile.
            const type=g.rite.action,az=movingRiteAim.bearing;
            if(type==='beam')pointSword(sword,az+.20*beamCue.side,normalMotion.staff+.43*normalMotion.release,.30+.28*normalMotion.side,movingRiteAim.weight);
            else if(type==='red')pointSword(sword,az+.14,1.32,.19,movingRiteAim.weight);
            else if(type==='blue')pointSword(sword,az+.14,1.08,.22,movingRiteAim.weight);
          }
          visible(riteStaff,sword);
          riteLights.push({p:[sword[12]+1.06*sword[4],sword[13]+1.06*sword[5],sword[14]+1.06*sword[6]],size:.34+w*.08,power:.19+w*.23});
        }else if(localYuki){
          // Same actual staff and crystal wisps as solo Yuki; visual-only
          // stance comes exclusively from shared room windup/impact.
          pointSword(sword,g.face+mixPose(localYuki.staffBearing,down.staffYaw,localDown),mixPose(localYuki.staffElevation,down.staffElevation,localDown),localYuki.staffTwist,1);
          visible(riteStaff,sword);
          riteLights.push({p:[sword[12]+1.06*sword[4],sword[13]+1.06*sword[5],sword[14]+1.06*sword[6]],size:.34+localYuki.weight*.08,power:.19+localYuki.weight*.23});
        }else{if(localDown>0)pointSword(sword,g.face+down.staffYaw,down.staffElevation,0,localDown);visible(blade,sword);swordModel=sword;}
        if(!g.riteActive&&!localYuki&&(activeStrike||g.plungeActive||g.skillLeft>0||g.heavyLeft>0)){
          const p=(length:number):Point=>[sword[12]+sword[4]*length,sword[13]+sword[5]*length,sword[14]+sword[6]*length];
          const weight=activeStrike&&!g.plungeActive&&g.skillLeft<=0&&g.heavyLeft<=0?lightTrailWeight(g.combo,t-g.lastAttack):1;
          windGeometry.sampleSword(t,g.heavyLeft>0?t-(1.05-g.heavyLeft):g.skillLeft>0?t-(1.28-g.skillLeft):g.plungeActive?g.plungeStarted:g.lastAttack,p(SWORD_GUARD),p(SWORD_TIP),weight);
        }
      }

      // Each scarf section inherits the previous joint with a delayed wave.
      const cloth=at(s*.116,.985,-.183,torso);
      const breeze=t*(moving>0.15?8:4.5)+s*.7;
      const flutter=(.10+.20*yellowMotion.weight+.18*moving+.24*attackWeight+.14*(dash?1:0)+.16*Math.abs(cue.roll)+.29*dive.weight+.17*seal.recoil+.30*charged.lunge);
      mat4.rotateY(cloth,cloth,-s*.44+Math.sin(breeze)*flutter+side*attackWeight*.22+cue.roll*.59);
      mat4.rotateX(cloth,cloth,-.78+.73*moving+.42*(dash?1:0)+flourish*.52+.93*dive.down+.4*dive.tuck+.58*charged.lunge+Math.sin(breeze+.6)*flutter);
      visible(player.ribbon,cloth);
      const mid=at(-.045,-.065,-.336,cloth);
      mat4.rotateY(mid,mid,Math.sin(breeze-1.3)*flutter*1.7);mat4.rotateX(mid,mid,Math.sin(breeze-1.3+.6)*flutter*1.25);
      visible(player.ribbonMid,mid);
      const tip=at(.114,-.13,-.294,mid);
      mat4.rotateY(tip,tip,Math.sin(breeze-2.1)*flutter*1.6);mat4.rotateX(tip,tip,Math.sin(breeze-2.1+.6)*flutter);
      visible(player.ribbonTip,tip);
    }
    if(g.riteActive&&!gliding&&sailOpen<.05){
      // Two companion lights hover in the local rig and lean into an action.
      const q=clamp((t-g.rite.lastAction)/.65),castBeat=g.rite.action==='beam'?beamCue.weight:Math.sin(Math.PI*q);
      for(const side of [-1,1]){
        const theta=t*1.3+side*Math.PI*.5;
        const lead=g.rite.action==='beam'&&(beamCue.side===side||beamCue.side===0)?beamCue.weight:0;
        const channel=prayerChannel.weight*(1-prayerChoice.weight),p=channel>0?ritePrayerChannelWisp(channelAge,side):{x:0,y:0,z:0,yaw:0,roll:0};
        const drone=at(mixPose(side*(.72+.11*Math.sin(theta)+.19*castBeat+oathInvocation.spread),p.x,channel),mixPose(1.57+.14*Math.cos(theta)+.14*castBeat+.15*lead+oathInvocation.wispLift,p.y,channel),mixPose(-.18+.22*Math.sin(theta)+.38*castBeat+.25*lead-oathInvocation.wispBack,p.z,channel),root);
        mat4.rotateY(drone,drone,mixPose(side*.55+.22*Math.sin(theta)+side*.38*oathInvocation.release*oathInvocation.weight,p.yaw,channel));
        mat4.rotateZ(drone,drone,mixPose(side*(.30+.24*castBeat+.36*oathInvocation.release*oathInvocation.weight),p.roll,channel));
        visible(riteWisp,drone);
        riteLights.push({p:[drone[12],drone[13],drone[14]],size:.27+castBeat*.06,power:.17+castBeat*.23});
      }
    }
    if(localYuki&&!gliding&&sailOpen<.05)renderCoopWisps(root,localYuki,m=>visible(riteWisp,m),localDown);
    if(sailOpen>.001&&grips.length===2){
      gliderMesh(sailMesh,grips[0],grips[1],g.face,sailOpen,t);
      if(sailMesh.finish().length)dynamic(sailMesh.finish(),sailBuffer,12,1);
    }
    const last=Math.floor(g.stride/Math.PI);
    if(lastStep!==last){
      if(moving>.45&&!g.air&&!activeStrike&&!dash){const s=last%2?1:-1;stepEvents.push({time:t,x:x+Math.cos(g.face)*.17*s,y,z:z-Math.sin(g.face)*.17*s,side:s});}
      lastStep=last;
    }
    gl.enable(gl.BLEND);
    sceneBlend(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    for(const light of riteLights){
      const p=light.p,halo=at(p[0],p[1],p[2]);mat4.rotateY(halo,halo,-cameraYaw);mat4.rotateX(halo,halo,-cameraPitch);mat4.scale(halo,halo,[light.size,light.size,light.size]);
      if(!domainEntry||riteGlow.visible(halo,staticClip))luminous(riteGlow,halo,light.power);
    }
    if(ritePalmOrigin&&intro.palm>.001){
      const p=ritePalmOrigin,sign=at(p[0],p[1],p[2]);
      const bloom=ritePalmBloomCue(riteCast?t-riteCast.time:0,intro.palm);
      mat4.rotateY(sign,sign,g.face+bloom.turn);mat4.scale(sign,sign,[bloom.width,bloom.height,bloom.width]);
      if(!domainEntry||ritePalm.visible(sign,staticClip))luminous(ritePalm,sign,intro.palm*.92);
    }
    if(swordModel){sceneBlend(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);bladeLight(swordModel,6,.47+.41*attackWeight+.12*cast);}

    if(cue.settle>.02&&!g.air){
      luminous(shock,scale(at(x,y+.046,z),.38+(1-cue.weight)*.67),cue.settle*.40);
      for(let i=0;i<5;i++){
        const a=i*TAU/5, r=.14+(1-cue.weight)*.55;
        const q=at(x+Math.sin(a)*r,y+.07+cue.settle*.22,z+Math.cos(a)*r);
        spark(scale(mat4.rotateY(q,q,-yaw),.32),9,cue.settle*.42);
      }
    }
    // Short pose history, not a pasted clone: actual moving limbs leave translucent silhouettes.
    poses=poses.filter(p=>t-p.time<.23&&p.hero===g.hero);
    if(g.attackLeft>0||g.dashLeft>0){
      if(!poses.length||t-poses[poses.length-1].time>.045)poses.push({time:t,hero:g.hero,parts:pose});
    }
    const passing=crossing&&Math.abs(cue.roll)>.41;
    const ghosts=[...poses].reverse().filter(p=>t-p.time>(passing?.044:.085)).slice(0,passing?2:1);
    for(const p of ghosts.reverse()){
      const age=t-p.time, alpha=(passing?.119:.039)*(1-age/.201);
      if(alpha>.004)for(const part of p.parts)part.draw(part.matrix,8,alpha);
    }
    if(passing){
      windGeometry.sampleDash(t,g.lastAttack,[x,y+flourish+.30,z],[x,y+flourish+.93,z]);
    }
    if(g.slideLeft>0&&slide>.08){
      const a=g.slideAngle,chain=-100000-g.slideStarted;
      // The trail samples the actual ground-level path. It neither follows
      // the actor as a rigid sprite nor creates any attack/hit events.
      const left:Point=[x+Math.cos(a)*.37,y+.10,z-Math.sin(a)*.37];
      const right:Point=[x-Math.cos(a)*.37,y+.19,z+Math.sin(a)*.37];
      windGeometry.sampleDash(t,chain,left,right);
    }
    if(rolling&&rollTuck>.12){
      const a=g.rollAngle;
      windGeometry.sampleDash(t,-300000-g.rollStarted,[x+Math.cos(a)*.32,y+.10,z-Math.sin(a)*.32],[x-Math.cos(a)*.32,y+.20,z+Math.sin(a)*.32]);
    }
    if(g.wallRunning&&wall>.05){
      const a=g.wallNormalAngle,nx=Math.sin(a),nz=Math.cos(a),tx=Math.cos(a)*wallSide,tz=-Math.sin(a)*wallSide;
      windGeometry.sampleDash(t,-200000-g.wallStarted,[x-tx*.12+nx*.025,y+.05,z-tz*.12+nz*.025],[x-tx*.12+nx*.29,y+.38,z-tz*.12+nz*.29]);
    }
    if(g.dashLeft>0||g.gliding){
      const a=g.dashLeft>0?g.dashAngle:g.face, chain=g.dashLeft>0?(dashEvent?.id??0):-(g.jumpAt+1);
      const left:Point=[x+Math.cos(a)*.35,y+.55,z-Math.sin(a)*.35];
      const right:Point=[x-Math.cos(a)*.35,y+1.03,z+Math.sin(a)*.35];
      windGeometry.sampleDash(t,chain,left,right);
    }
    if(stage<0&&g.air&&g.jumpAt>=0&&t-g.jumpAt<.355&&g.vy>0&&!g.plungeActive&&g.dashLeft<=0){
      // Actual elevation and position, with a fixed basis from takeoff.
      const a=g.jumpFace,side=.31;
      windGeometry.sampleLaunch(t,g.jumpAt,[g.x+Math.cos(a)*side,g.y+.06,g.z-Math.sin(a)*side],
        [g.x-Math.cos(a)*side,g.y+.06,g.z+Math.sin(a)*side]);
    }
    // Real world-space trajectories. Emitters are immutable snapshots from Game.
    let tip:Point|undefined;
    if(storm&&swordModel&&stage>=SKY_PULL){
      tip=[swordModel[12]+swordModel[4]*SWORD_TIP,swordModel[13]+swordModel[5]*SWORD_TIP,swordModel[14]+swordModel[6]*SWORD_TIP];
      fx.focus=project(projection,...tip);
    }
    const renderEvents=storm&&castEvent?[castEvent]:g.fxEvents;
    const chargeEvent=stage<0&&g.heavyLeft>0&&chargeAge<(g.counterMode?.53:.67)?
      g.fxEvents.find(e=>e.kind===(g.counterMode?'counter':'heavy')&&Math.abs(t-e.time-chargeAge)<.06):undefined;
    const committed=chargeEvent&&g.heavyHit?g.fxEvents.find(e=>e.kind===(g.counterMode?'counterstrike':'heavystrike')&&e.time>=chargeEvent.time&&e.time-chargeEvent.time<.61):undefined;
    const chargedAnchor=chargeEvent?{id:chargeEvent.id,point:committed?[committed.x,committed.y,committed.z] as Point:[x,y,z] as Point}:undefined;
    const windData=windGeometry.build(t,renderEvents,castOrbit||1,
      sealOrigin?{age:stage,origin:sealOrigin,face:g.face}:undefined,tip,g.windup,
      stage<0&&g.jumpAt>=0&&t-g.jumpAt<.56?{age:t-g.jumpAt,origin:g.jumpOrigin,face:g.jumpFace}:undefined,
      stage<0&&g.plungeActive?{age:g.plungeElapsed,x:g.x,z:g.z}:undefined,chargedAnchor,g.quality==='balanced',domainEntry?staticClip:undefined);
    const debris=windGeometry.solidData();
    if(debris.length){
      gl.depthMask(true);gl.disable(gl.BLEND);
      dynamic(debris,geodeBuffer,12,1);
      gl.enable(gl.BLEND);gl.depthMask(false);
    }
    if(windData.length&&!(usingPost&&storm&&stage>=INK_BEGIN)){
      sceneBlend(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      dynamic(windData,worldFxBuffer,6,.995);
    }
    if(coopCasts?.length&&stage<0){
      const data=coopCastGeometry(coopCastMesh??(coopCastMesh=new Mesh()),coopCasts);
      if(data.length){sceneBlend(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);dynamic(data,worldFxBuffer,6,.99);}
    }
    if(coopBasics?.length&&stage<0){
      const data=coopBasicGeometry(coopBasicMesh??(coopBasicMesh=new Mesh()),coopBasics);
      if(data.length){sceneBlend(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);dynamic(data,worldFxBuffer,6,.99);}
    }
    if(coopWind&&stage<0){
      const data=coopWindGeometry(coopWindMesh??(coopWindMesh=new Mesh()),coopWind,t);
      if(data.length){sceneBlend(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);dynamic(data,worldFxBuffer,6,.99);}
    }
    if(coopSurvey?.unlocked&&coopSurvey.stage!==2&&stage<0){
      const data=coopSurveyGeometry(coopSurveyMesh??(coopSurveyMesh=new Mesh()),coopSurvey,t);
      if(data.length){sceneBlend(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);dynamic(data,worldFxBuffer,6,.99);}
    }
    if(coopPings?.length&&stage<0){
      const data=coopPingGeometry(coopPingMesh??(coopPingMesh=new Mesh()),coopPings,t);
      if(data.length){sceneBlend(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);dynamic(data,worldFxBuffer,6,.99);}
    }
    stepEvents=stepEvents.filter(e=>t-e.time<.27);
    for(const e of stepEvents){
      const age=(t-e.time)/.27;
      for(let i=0;i<3;i++){
        const a=i*2.399+e.side, r=.07+age*.34;
        const q=at(e.x+Math.sin(a)*r,e.y+.08+age*.22,e.z+Math.cos(a)*r);
        spark(scale(mat4.rotateY(q,q,-yaw),.32*(1-age)),9,.52*(1-age));
      }
    }
    if(landAge>=0&&landAge<.32&&g.landStrength>.25){
      const age=landAge/.32;
      luminous(shock,scale(at(x,y+.045,z),.24+age*.95),.42*g.landStrength*(1-age));
    }
    for(const e of visibleEnemies){
      const age=(t-e.flash)/.48;
      if(age<0||age>=1)continue;
      const base=height(e.x,e.z), opacity=Math.pow(1-age,1.3);
      if(e.hp<=0&&age<.56){
        const recoil=e.push?.time===e.flash?1-smooth(age/.36):0;
        const ghost=at(mixPose(e.x,e.push?.x??e.x,recoil),base+.1+age*1.25,mixPose(e.z,e.push?.z??e.z,recoil));mat4.rotateY(ghost,ghost,e.face+age*2.2);mat4.scale(ghost,ghost,[1-age*.6,1+age*.4,1-age*.6]);
        foe(ghost,8,opacity*.15);
      }
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    if (!storm && t - g.flash < 0.66) {
      const age = (t - g.flash) / 0.66;
      for (let i = 0; i < 12; i++) {
        const a = (TAU * i) / 12;
        const p = scale(
          at(
            x + Math.sin(a) * age * 1.45,
            y + 1 + age * (1.3 + Math.sin(7 * a)),
            z + Math.cos(a) * age * 1.45,
          ),
          1.6 - age,
        );
        spark(mat4.rotateY(p, p, -yaw));
      }
    }
    // Draw only the frontmost surface of a foreground spirit after opaque
    // actors and wind. The depth-only pass avoids stacking transparent
    // back faces/eyes and the color pass does not overwrite bloom masks.
    if(softSpirits.length){
      softSpirits.sort((a,b)=>b.depth-a.depth);
      for(const q of softSpirits){
        gl.disable(gl.BLEND);gl.depthMask(true);gl.colorMask(false,false,false,false);
        (q.sentry?sentryFoe:foe)(q.matrix,14,q.tint);
        gl.colorMask(true,true,true,true);gl.depthMask(false);gl.depthFunc(gl.EQUAL);
        gl.enable(gl.BLEND);
        if(usingPost)gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);
        else sceneBlend(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
        gl.uniform1f(spiritOpacity,q.opacity);(q.sentry?sentryFoe:foe)(q.matrix,16,q.tint);
        gl.depthFunc(gl.LESS);
      }
      gl.depthMask(true);gl.disable(gl.BLEND);
    }
    if(usingPost&&post){
      attrs.forEach(a=>gl.disableVertexAttribArray(a));
      post.finish(w,h,fx);
    }
    gl.endFrameEXP();
  }
  return {
    draw,
    dispose() {
      post?.dispose();
      buffers.forEach((b) => gl.deleteBuffer(b));
      gl.deleteProgram(program);
    },
  };
}
