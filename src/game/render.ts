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
import { travelGateCenter,travelGateRim,travelGateFlow } from './travel-glow';
import { coinPositions, coinMesh } from './currency';
import { MAIN_SHRINE, shrineSigil } from './objective';
import { gaitFoot, legIK, blink, CombatAnimator, mixPose, pulse, ultimateCue, ULT_DURATION, swordWrist, cameraImpactCue, divePose, diveLandingLegCue, takeoffPose, recallFinishCue, sealCastCue, chargedThrustCue, counterSwordCue, lightTrailWeight } from './animation';
import { terrain, meadow, sails, village, horizon, stationRotor, puzzleRotor, trialRingMesh } from './scenery';
import { vertex, fragment } from './shaders';
import { postRenderer, type ScreenFx } from './post';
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
    axisLoc=loc('riftAxis'),phaseLoc=loc('riftPhase'),moodLoc=loc('mood');
  const attrs = ['position', 'color', 'wind'].map((name) => gl.getAttribLocation(program, name));
  attrs.forEach((a) => gl.enableVertexAttribArray(a));
  const buffers: WebGLBuffer[] = [];
  function upload(mesh: Mesh) {
    const buffer = gl.createBuffer()!;
    buffers.push(buffer);
    const data = mesh.finish(),
      count = data.length / 7;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return (matrix = identity, kind = 0, opacity=1, first=0, size=count-first) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.vertexAttribPointer(attrs[0], 3, gl.FLOAT, false, 28, 0);
      gl.vertexAttribPointer(attrs[1], 3, gl.FLOAT, false, 28, 12);
      gl.vertexAttribPointer(attrs[2], 1, gl.FLOAT, false, 28, 24);
      gl.uniformMatrix4fv(model, false, matrix as Float32Array);
      gl.uniform1i(mode, kind);
      gl.uniform1f(fxOpacity,opacity);
      gl.drawArrays(gl.TRIANGLES, first, size);
    };
  }
  const plane = new Mesh(),
    star = new Mesh();
  plane.quad([-280, 0, -280], [280, 0, -280], [280, 0, 280], [-280, 0, 280], 0);
  star.tri([-0.037, 0, 0], [0.037, 0, 0], [0, 0.14, 0], 0xffffce);
  star.tri([-0.037, 0, 0], [0.037, 0, 0], [0, -0.14, 0], 0xffffce);
  star.tri([0, 0.034, 0], [0, -0.034, 0], [0.1, 0, 0], 0xffffff);
  star.tri([0, 0.034, 0], [0, -0.034, 0], [-0.1, 0, 0], 0xffffff);
  const sky = upload(backdrop()),
    sea = upload(plane),
    far = upload(horizon()),
    ground = upload(terrain());
  const villageData=village();
  const trunks=villageData.trunks.map(t=>({...t,opacity:1,target:1}));
  const trunkEnd=trunks.reduce((n,t)=>n+t.count,0);
  const crowns=villageData.crowns.map(({x,y,z,s,mesh})=>({x,y,z,s,draw:upload(mesh),opacity:1}));
  const grass = meadow().map(({ x, z, mesh }) => ({ x, z, draw: upload(mesh) })),
    town = upload(villageData.mesh),
    mill = upload(sails()),
    gem = upload(crystal()),
    spark = upload(star);
  const mechanic=upload(mechanicMesh()),observer=upload(leiaMesh());
  const travelRim=upload(travelGateRim()),travelFlow=upload(travelGateFlow());
  const keeper=upload(keeperMesh()),questOffer=upload(keeperMarker(false)),questReturn=upload(keeperMarker(true)),coin=upload(coinMesh());
  const stationWheel=upload(stationRotor());
  const puzzleWheel=upload(puzzleRotor()),puzzleRing=upload(puzzleGlow()),puzzleChannels=puzzleMechanisms.map((_,i)=>upload(puzzleCircuit(i)));
  const trialRings=[upload(activeTrialRing(-1)),...trialCheckpoints.map((_,i)=>upload(activeTrialRing(i)))],
    trialBeacons=trialCheckpoints.map((_,i)=>upload(trialBeacon(i)));
  const shrineReady=upload(shrineSigil(false)),shrineComplete=upload(shrineSigil(true));
  const platforms=upload(windPlatforms()),foe=upload(spirit()),sentryFoe=upload(sentryBody()),streak=upload(ribbon()),danger=upload(ring()),shock=upload(airShock());
  const swordGeometry=windSword(),blade=upload(swordGeometry.body),bladeLight=upload(swordGeometry.light);
  const worldFxBuffer=gl.createBuffer()!;buffers.push(worldFxBuffer);
  const windGeometry=new WindGeometry(true);
  const sentryFxMesh=new Mesh(),sentryBuffer=gl.createBuffer()!;buffers.push(sentryBuffer);
  const geodeBuffer=gl.createBuffer()!;buffers.push(geodeBuffer);
  const sailMesh=new Mesh(),sailBuffer=gl.createBuffer()!;buffers.push(sailBuffer);
  function dynamic(data:Float32Array,buffer:WebGLBuffer,kind:number,opacity:number){
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);
    gl.vertexAttribPointer(attrs[0],3,gl.FLOAT,false,28,0);
    gl.vertexAttribPointer(attrs[1],3,gl.FLOAT,false,28,12);
    gl.vertexAttribPointer(attrs[2],1,gl.FLOAT,false,28,24);
    gl.uniformMatrix4fv(model,false,identity as Float32Array);
    gl.uniform1i(mode,kind);gl.uniform1f(fxOpacity,opacity);
    gl.drawArrays(gl.TRIANGLES,0,data.length/7);
  }
  const players = [0, 1].map((i) => {
    const c = character(i);
    return {
      body: upload(c.body),
      head: upload(c.head),
      arm: upload(c.arm), forearm:upload(c.forearm), hand:upload(c.hand),
      leg: upload(c.leg), shin:upload(c.shin), foot:upload(c.foot),
      ribbon:upload(c.ribbon), ribbonMid:upload(c.ribbonMid), ribbonTip:upload(c.ribbonTip),
      eyes:upload(c.eyes), ears:c.ears.map(upload),
    };
  });
  gl.enable(gl.DEPTH_TEST);
  const view = mat4.create(),
    projection = mat4.create();

  let frame = 0;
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
  let trackX=0,trackZ=0,trackY=0,lastTrack=-1,lastShoreRecovery=0, cameraPull=0, compactCrossing=0, castOrbit=0, castKey=-Infinity;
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
  function draw(g: Game, logicalSize?:{width:number;height:number}) {
    // Limit pending native batches so touch input stays in sync on slower GPUs.
    if (++frame % 2 === 0) gl.flushEXP?.();
    const { x, y, z, pitch, yaw, time: t } = g;
    const w = gl.drawingBufferWidth,
      h = gl.drawingBufferHeight;
    if (!w || !h) return;
    const dt=lastTrack<0?0:Math.min(.05,Math.max(0,t-lastTrack));
    if(lastTrack<0 || t<lastTrack || g.shoreRecoveryCount!==lastShoreRecovery || Math.hypot(x-trackX,z-trackZ)>15){combatAnimator.reset();trackX=x;trackZ=z;trackY=y;poses=[];windGeometry.reset();stepEvents=[];lastStep=-1;cameraPull=0;compactCrossing=0;counterView=counterLookX=counterLookZ=0;castKey=-Infinity;spiritFade=new WeakMap<Enemy,number>();}
    else {
      const rate=g.ultimateLeft>0?8:g.attackLeft>0||g.skillLeft>0||g.heavyLeft>0?.29:combatAnimator.current.weight>.02?1.7:8;
      const ease=1-Math.exp(-rate*dt);
      trackX+=(x-trackX)*ease;trackZ+=(z-trackZ)*ease;trackY+=(y-trackY)*(g.plungeActive?1-Math.exp(-dt*2.7):ease);
    }
    lastTrack=t;lastShoreRecovery=g.shoreRecoveryCount;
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
    const aspect = w / h,
      dist = (aspect < 1 ? 4.65 : 5.25) + Math.min(g.pace,12) * 0.045 + cameraPull+combatView+skillPose*1.25+sealFraming*2.35+heavyPose*.55+counterView+.98*dive.camera+.17*cameraJump+1.15*glideFraming;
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
    const cameraYaw=yaw+cue.roll*.026+.077*dive.twist+.33*sealFraming;
    const cameraPitch=pitch+.042*cue.weight+.034*cue.heavy+.12*dive.camera+.081*cameraJump;
    const framing=cameraPull*.37;
    let aimX=trackX+Math.sin(g.face)*framing+(g.skillX-trackX)*sealFraming*.30,aimZ=trackZ+Math.cos(g.face)*framing+(g.skillZ-trackZ)*sealFraming*.30;
    // A restrained lateral follow leaves visible travel in both directions
    // without shrinking the actor behind the touch buttons.
    const rightX=Math.cos(cameraYaw),rightZ=Math.sin(cameraYaw);
    const framingSide=((x-aimX)*rightX+(z-aimZ)*rightZ)*compactCrossing*.68;
    aimX+=rightX*framingSide+counterLookX;aimZ+=rightZ*framingSide+counterLookZ;
    const shake=cue.impact*.008*Math.sin((t-g.lastAttack)*37);
    let cx = aimX - Math.sin(cameraYaw) * Math.cos(cameraPitch) * dist+shake,
      cz = aimZ + Math.cos(cameraYaw) * Math.cos(cameraPitch) * dist;
    let cy = Math.max(trackY+1.66+Math.sin(cameraPitch)*dist+shake,height(cx,cz)+.53);
    let lookX=aimX,lookZ=aimZ,lookY=trackY+1.66+cue.lift*.12+cameraPull*.24+sealFraming*1.48-counterView*.13+.42*glideFraming;
    cy+=sealFraming*.85;
    let lens=(aspect<1?1.22:1.0)+cue.impact*.009-punch.zoom;
    let roll=cue.roll*.066+punch.roll*Math.cos(punchAngle-yaw);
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
    const target=post?.begin(w,h,g.quality)??null;
    usingPost=!!target;
    gl.useProgram(program);attrs.forEach(a=>gl.enableVertexAttribArray(a));
    gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.depthMask(true);
    gl.viewport(0,0,target?.width??w,target?.height??h);
    gl.clearColor(.46,.79,.96,usingPost?0:1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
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
      boxA:[0,0,0,0],boxB:[0,0,0,0],boxCenter:focus,boxPower:0,
      focus,actor:[...focus,...focus],waveCenter:focus,wave:[.04,0],cutA:focus,cutB:focus,cutPower:0,
      bloom:(normalBlade?.92:1.06)+hitPulse*(normalBlade?.67:.38)+ultPulse*1.05+chargePulse*.30+dashPulse*.18,
      radialBlur:dashPulse*(perfectDodge?.040:.086)+hitPulse*(full?.022:.012)+ultPulse*.055+chargePulse*.032,
      flash:hitPulse*(normalBlade?(full?.15:.06):(full?.30:.12))+ultPulse*.58+chargePulse*.12,
      chroma:hitPulse*(full?.0045:.0025)+ultPulse*.008+dashPulse*.002,
      vignette:bladeGrade.vignette+ultPulse*.27+chargePulse*.28+dashPulse*.10,
      cinema:stage>=0?dramatic:bladeGrade.wash,sequence:stage,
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
    if(!storm){
    ground(identity, 4);
    // A trunk cut by the old ray discard looked like a floating crown.
    // Keep the entire tree coherent and fade only actual foreground
    // blockers. Contiguous opaque trunk ranges remain one mesh draw;
    // buildings retain their existing camera cutaway and collision.
    const subject=[x,y+1.15,z],cameraEye=[cx,cy,cz];
    const softTrunks:typeof trunks=[];
    let opaqueStart=0;
    for(const trunk of trunks){
      const target=trunkVisibility(cameraEye,subject,[trunk.x,trunk.y,trunk.z],trunk.s);
      trunk.target=target;
      trunk.opacity+=(target-trunk.opacity)*(dt===0?1:1-Math.exp(-dt*13));
      if(trunk.opacity>.985)continue;
      if(trunk.first>opaqueStart)town(identity,15,1,opaqueStart,trunk.first-opaqueStart);
      opaqueStart=trunk.first+trunk.count;softTrunks.push(trunk);
    }
    if(trunkEnd>opaqueStart)town(identity,15,1,opaqueStart,trunkEnd-opaqueStart);
    town(identity,5,1,trunkEnd);
    const softCrowns:typeof crowns=[];
    for(const [i,c] of crowns.entries()){
      const target=Math.min(crownVisibility(cameraEye,subject,[c.x,c.y,c.z],c.s),trunks[i].target);
      c.opacity+=(target-c.opacity)*(dt===0?1:1-Math.exp(-dt*13));
      if(c.opacity>.985)c.draw(identity,5);
      else softCrowns.push(c);
    }
    for (const [a, b, s] of mills) {
      const m = scale(at(a, height(a, b) + 6.65 * s, b + 1.9 * s), s);
      mill(mat4.rotateZ(m, m, t * 0.54 + a), 5);
    }
    for (const tile of grass) {
      const dx = tile.x - cx,
        dz = tile.z - cz;
      if (dx * dx + dz * dz < 36 * 36 && dx * Math.sin(yaw) - dz * Math.cos(yaw) > -12) tile.draw();
    }
    far(identity, 2);
    sea(identity, 3);
    sky(at(cx, cy, cz), 1);
    platforms();
    gl.enable(gl.BLEND);gl.depthMask(false);
    if(softCrowns.length||softTrunks.length){
      // Alpha is reserved for emissive mask when postprocessing is on.
      // Foliage contributes only ordinary color; preserve that mask.
      gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);
      softTrunks.sort((a,b)=>Math.hypot(b.x-cx,b.y-cy,b.z-cz)-Math.hypot(a.x-cx,a.y-cy,a.z-cz));
      for(const trunk of softTrunks)town(identity,15,trunk.opacity,trunk.first,trunk.count);
      softCrowns.sort((a,b)=>Math.hypot(b.x-cx,b.y-cy,b.z-cz)-Math.hypot(a.x-cx,a.y-cy,a.z-cz));
      for(const c of softCrowns)c.draw(identity,11,c.opacity);
      sceneBlend(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    }
    for (const c of (g.stationActive&&Math.hypot(x-stationLift.x,z-stationLift.z)<42?[...currents,stationLift]:currents)) {
      for(let j=0;j<20;j++){
        const age=(t*.35+j/20)%1, a=j*2.399+t*1.2;
        const r=c.r*(.70+.17*Math.sin(j*3));
        const q=at(c.x+Math.sin(a)*r,c.base+age*(c.top-c.base),c.z+Math.cos(a)*r);
        mat4.rotateY(q,q,a+Math.PI/2); mat4.rotateX(q,q,-.9);
        mat4.scale(q,q,[1.15,1.15,1.3+age]); luminous(streak,q,.72*Math.sin(Math.PI*age));
      }
    }
    gl.depthMask(true);gl.disable(gl.BLEND);
    if(Math.hypot(x-windStation.x,z-windStation.z)<46){
      const rotor=at(...stationRotorPivot),age=Math.max(0,t-g.stationStarted);
      // Spin up from a rest position instead of teleporting the blades.
      const angle=g.stationActive?4.8*(age-.46*(1-Math.exp(-age/.46))):0;
      stationWheel(mat4.rotateZ(rotor,rotor,angle),0);
    }
    for(const [i,p] of puzzleMechanisms.entries()){
      if(Math.hypot(x-p.x,z-p.z)>=42)continue;
      const active=!!(g.puzzleMask&(1<<i)),age=Math.max(0,t-g.puzzleStarted[i]);
      const rotor=at(...p.pivot),angle=active?(i%2?-1:1)*3.9*(age-.38*(1-Math.exp(-age/.38))):0;
      puzzleWheel(mat4.rotateZ(rotor,rotor,angle),0);
      if(active){
        gl.enable(gl.BLEND);gl.depthMask(false);
        const strength=.72*(.82+.18*Math.sin(t*3+i))*smooth(age/.24);
        luminous(puzzleRing,at(...p.pivot),strength,true);
        luminous(puzzleChannels[i],identity,strength*.76,true);
        gl.depthMask(true);gl.disable(gl.BLEND);
      }
    }
    // No false glowing finish: the next real checkpoint alone is
    // highlighted, based on the gameplay state. Idle start is visible nearby.
    const trialIndex=g.trialActive?g.trialNext:g.trialNear?-1:-2;
    const trialPoint=trialIndex===-1?traversalTrial:trialCheckpoints[trialIndex];
    if(trialPoint&&Math.hypot(x-trialPoint.x,z-trialPoint.z)<42){
      gl.enable(gl.BLEND);gl.depthMask(false);
      const power=(.79+.18*Math.sin(t*5))*(g.trialActive?1:.62);
      luminous(trialRings[trialIndex+1],identity,power,true);
      if(g.trialActive&&trialIndex>=0)luminous(trialBeacons[trialIndex],identity,power*.85,true);
      gl.depthMask(true);gl.disable(gl.BLEND);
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
    // Telegraphs and pulses use actual committed world coordinates and
    // terrain, not character-parented billboards. No draw while inactive.
    sentryFxMesh.clear();
    if(stage<0)for(const e of g.enemies){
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
    for(const e of g.enemies){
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
      if(opacity>.985)(isSentry?sentryFoe:foe)(q,14,tint);
      else softSpirits.push({matrix:q,opacity,tint,depth:Math.hypot(cx-center[0],cy-center[1],cz-center[2]),sentry:isSentry});
      if(e.windup>0&&!isSentry) danger(scale(at(e.x,groundY+.13,e.z),1.75+(.58-e.windup)*.5));
      for(let i=0;i<e.hp;i++){
        const s=(i-(e.hp-1)/2)*.22;
        const b=at(ex+Math.cos(yaw)*s,groundY+1.82+.42*bounce,ez+Math.sin(yaw)*s);
        spark(scale(mat4.rotateY(b,b,-yaw),.7));
      }
    }
    if(Math.hypot(x-KEEPER.x,z-KEEPER.z)<52){
      const a=at(KEEPER.x,keeperHeight,KEEPER.z);
      mat4.rotateY(a,a,Math.atan2(x-KEEPER.x,z-KEEPER.z));keeper(a,0);
      if(g.keeperQuest==='offered'||g.keeperQuest==='return'){
        const mark=at(KEEPER.x,keeperHeight+2.25+.08*Math.sin(t*3),KEEPER.z);
        (g.keeperQuest==='offered'?questOffer:questReturn)(mark,0);
      }
    }
    if(g.mainReady&&Math.hypot(x-MAIN_SHRINE.x,z-MAIN_SHRINE.z)<35){
      const a=at(MAIN_SHRINE.x,height(MAIN_SHRINE.x,MAIN_SHRINE.z)+2.28,MAIN_SHRINE.z-.72);
      mat4.rotateZ(a,a,t*(g.mainComplete?.22:.52));
      (g.mainComplete?shrineComplete:shrineReady)(a,0);
    }
    const drawCoin=(a:number,b:number,h:number,i:number,big=false)=>{
      // Cull distant points; one small opaque mesh per visible coin.
      if(Math.hypot(x-a,z-b)>29)return;
      const m=at(a,h+.08*Math.sin(t*3+i),b);
      mat4.rotateY(m,m,t*2.7+i*.43);coin(big?scale(m,1.42):m,0);
    };
    coinPositions.forEach((p,i)=>{if(!(g.currency.ground&(1<<i)))drawCoin(p.x,p.z,p.y,i);});
    g.currency.spirits.forEach((p,i)=>{if(p&&!p.taken)drawCoin(p.x,p.z,height(p.x,p.z)+.68,i+coinPositions.length,true);});
    if(Math.hypot(x-MECHANIC.x,z-MECHANIC.z)<46){
      const a=at(MECHANIC.x,mechanicHeight,MECHANIC.z);
      mechanic(mat4.rotateY(a,a,Math.atan2(x-MECHANIC.x,z-MECHANIC.z)),0);
      if(g.mechanicQuest==='offered'||g.mechanicQuest==='return'){
        const mark=at(MECHANIC.x,mechanicHeight+2.10+.07*Math.sin(t*3),MECHANIC.z);
        (g.mechanicQuest==='offered'?questOffer:questReturn)(mark,0);
      }
    }
    if(Math.hypot(x-LEIA.x,z-LEIA.z)<46){
      const a=at(LEIA.x,leiaHeight,LEIA.z);
      observer(mat4.rotateY(a,a,Math.atan2(x-LEIA.x,z-LEIA.z)),0);
      if(g.observationQuest==='offered'||g.observationQuest==='return'){
        const mark=at(LEIA.x,leiaHeight+2.10+.07*Math.sin(t*3),LEIA.z);
        (g.observationQuest==='offered'?questOffer:questReturn)(mark,0);
      }
    }
    // A close, local cue only for an unobserved, accepted target. It
    // doesn't advertise unaccepted exploration objectives on the horizon.
    if(g.observationQuest==='seeking')for(const [i,p] of observationPosts.entries()){
      if((g.observationMask&(1<<i))===0&&Math.hypot(x-p.x,z-p.z)<8){
        const z=p.z-1;
        questOffer(at(p.x,height(p.x,z)+2.5+.07*Math.sin(t*3+i),z),0);
      }
    }
    crystalPositions.forEach(({x:a,z:b,y:h}, i) => {
      if (!g.crystalUnlocked(i) || g.collected & (1 << i)) return;
      const u = h + Math.sin(t * 2.7 + i) * 0.13;
      const m = at(a, u, b);
      gem(mat4.rotateY(m, m, t * 1.7));
      if (Math.hypot(x - a, z - b) < 18) {
        const q = t * 2 + i;
        const r = at(a + 0.4 * Math.sin(q), u + 0.29 * Math.cos(q * 2), b + 0.4 * Math.cos(q));
        spark(mat4.rotateY(r, r, -yaw));
      }
    });
    }else{sky(at(cx,cy,cz),10);}
    if(g.plungeActive&&g.plungeElapsed>=.18){
      const f=clamp(-g.vy/26),r=.14+.25*f,angle=g.plungeAngle+Math.PI*.5;
      const a:Point=[x+Math.sin(angle)*r,y+1,z+Math.cos(angle)*r];
      const b:Point=[x-Math.sin(angle)*r,y+1,z-Math.cos(angle)*r];
      windGeometry.sampleDive(t,g.plungeStarted,a,b);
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
    const prismSuspension=heavy*attackWeight*smooth((flourish-.035)/.26)*smooth((swing-.24)/.28);
    const landAge=t-g.landAt;
    const land=Math.max(cue.settle*(activeStrike?1:1-.85*moving),landAge>=0&&landAge<.32?smooth(landAge/.05)*(1-smooth((landAge-.05)/.27))*g.landStrength:0);
    const aerial=g.air?1:0, gliding=g.gliding, dash=g.dashLeft>0;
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
    const bob=idleBreath+gaitBob+.04*rollTuck-.23*slide-.15*land-.094*kneeBend+flourish+seal.lift+(g.counterMode?counter.lift:charged.lift)+(g.ultimateLeft>0?uc.lift:0);
    const pose:PosePart[]=[];
    let swordModel:mat4|null=null;
    let sealOrigin: Point | null = null;

    const visible=(d:DrawPart,m:mat4)=>{d(m,13);pose.push({draw:d,matrix:m});};
    // A crossing tilt rotates through the hips. Pivoting at the feet
    // would shift the head by nearly two metres outside the dash path.
    const pivot=Math.max(attackWeight*.57,.76*dive.weight,.54*jump,.52*seal.weight,.52*charged.weight,rolling?.94:0,.55*wall,.49*wallKick);
    const root=at(x,y+bob+pivot,z);
    mat4.rotateY(root,root,g.face+cue.yaw+dive.bank-.29*jump+seal.yaw+charged.yaw+(g.ultimateLeft>0?uc.weight*(-.15*uc.ready+.76*uc.cut-.43*guard):0)+(g.counterMode?heavyPose*(-.65+1.35*smooth((heavyPhase-.12)/.32)):0));
    // Face along the wall, lean the hip away while the feet brace
    // against the real surface. The launch pose then releases upward.
    mat4.rotateZ(root,root,cue.roll+dive.roll-.18*jump+seal.roll+charged.roll+counter.roll+.07*walk*moving*(1-aerial)+wallSide*(.34*wall+.18*wallKick));
    if(rolling)mat4.rotateX(root,root,Math.PI*2*smooth(rollPhase));
    if(pivot>0)mat4.translate(root,root,[0,-pivot,0]);
    const torso=at(0,.01*Math.sin(t*3)+pivot,0,root);
    const locomotionLean=g.air?clamp(-g.vy*.012,-.15,.18):.13*moving+.14*run+.28*land;
    let bodyLean=g.heavyLeft>0?(g.counterMode?.52*heavyPose*smooth((heavyPhase-.25)/.29)-.21*heavyPose*(1-smooth((heavyPhase-.25)/.29)):charged.lean):g.skillLeft>0?seal.lean:dive.weight>.001?dive.lean:g.ultimateLeft>0?(-.10*uc.ready+.46*uc.cut-.30*guard)*uc.weight:dash?.48:gliding?.18:mixPose(locomotionLean,cue.lean,attackWeight);
    bodyLean=mixPose(bodyLean,.08+.18*recallFinish.gather-.19*recallFinish.release-.09*recallFinish.open,recallFinish.weight);
    bodyLean=mixPose(bodyLean,-.48,slide);
    bodyLean=mixPose(bodyLean,.21+.06*wallStep,wall);
    bodyLean=mixPose(bodyLean,-.16,wallKick);
    bodyLean=mixPose(bodyLean,.64,rollTuck);
    mat4.rotateX(torso,torso,bodyLean);
    const recallTurn=recallFinish.weight*(.43*recallFinish.gather-.37*recallFinish.release);
    mat4.rotateY(torso,torso,.16*walk*moving*(1-aerial)+side*(anticipation*.54-Math.sin(snap*Math.PI)*.23)*attackWeight+recallTurn);
    mat4.rotateZ(torso,torso,.055*walk*moving*(1-slide)+.11*slide+.024*Math.sin(t*1.8)*(1-moving)+attackWeight*cue.roll*(crossing?.097:.26)+(g.ultimateLeft>0?uc.ready*.12-uc.cut*.18*uc.weight:0));
    if(pivot>0)mat4.translate(torso,torso,[0,-pivot,0]);
    visible(player.body,torso);
    const head=at(0,1.355,0,torso);
    mat4.rotateX(head,head,-bodyLean*.48+.27*dive.tuck+.03*Math.sin(t*2.7)+castRaise*.08-.09*through);
    mat4.rotateY(head,head,.24*Math.sin(t*.57+g.hero*.8)*(1-moving)*(1-attackWeight)*(1-uc.weight)-side*.30*pulse(swing)*attackWeight-.67*through-.48*recallTurn);
    mat4.rotateZ(head,head,.065*Math.sin(t*1.9)*(1-moving)+.025*walk*moving);
    fx.actor=[...project(projection,head[12],head[13],head[14]),
      ...project(projection,x,y+bob+.36,z)];
    visible(player.head,head);
    const eyePose=mat4.clone(head);
    // Close briefly into the gathering wind, then look up at the release.
    const gaze=storm?1-.90*smooth((stage-.67)/.16)*(1-smooth((stage-.91)/.19)):blink(t,g.hero);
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
        const asymmetry=s===1?-.22:.07;
        const kneeAim=s===1?.34:.17;
        thigh=mixPose(thigh,asymmetry+.11*Math.sin(swing*Math.PI),prismSuspension);
        knee=mixPose(knee,kneeAim,prismSuspension);
        ankle=mixPose(ankle,.11-kneeAim*.21,prismSuspension);
        legRoll=mixPose(legRoll,s*.075,prismSuspension);
      }
      if(g.skillLeft>0){
        const trailing=s===1;
        const thighAim=-.22+s*.24-.32*seal.tuck+s*.14*seal.release+(trailing?.62:-.24)*seal.sweep;
        const kneeAim=.37+.72*seal.tuck+(trailing?-.72:.28)*seal.sweep;
        thigh=mixPose(thigh,thighAim,seal.weight);
        knee=mixPose(knee,kneeAim,seal.weight);
        ankle=mixPose(ankle,-kneeAim*.34+(trailing?.01:.12)*seal.sweep,seal.weight);
        legRoll=mixPose(legRoll,s*(.06+(trailing?.22:.12)*seal.sweep),seal.sweep*seal.weight);
      }
      if(charged.weight>.001){
        // Front leg reaches into the physical thrust as the rear leg trails.
        const target=legIK(.49-.085*charged.wind-.065*charged.lunge,s*(.09+.19*charged.lunge));
        thigh=mixPose(thigh,target.thigh,charged.weight);
        knee=mixPose(knee,target.knee,charged.weight);
        ankle=mixPose(ankle,target.ankle,charged.weight);
        legRoll+=s*.07*charged.weight;
        // An extended front foot and a folded trailing knee read as a
        // short wind-assisted glide rather than a planted squat in air.
        const float=charged.suspension*charged.weight,lead=s===1;
        thigh=mixPose(thigh,lead?-.26:.37,float);
        knee=mixPose(knee,lead?.14:.74,float);
        ankle=mixPose(ankle,lead?-.12:-.28,float);
        legRoll=mixPose(legRoll,lead?.09:-.19,float);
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
        if(g.plungeActive)legRoll+=s*(.22*dive.down-.13*dive.tuck);
        else if(!g.air){
          const landing=diveLandingLegCue(g.plungeElapsed,landingAge,s),w=landing.weight*(1-smooth(g.pace/2));
          thigh=mixPose(thigh,landing.thigh,w);
          knee=mixPose(knee,landing.knee,w);
          ankle=mixPose(ankle,landing.ankle,w);
          legRoll=mixPose(legRoll,s*.035+landing.roll,w);
        }
      }
      if(crossing){
        const bank=cue.roll;
        const extended=s*bank>0;
        const lunge=clamp(Math.abs(bank)*1.21)*attackWeight;
        thigh=mixPose(thigh,extended?.26:-1.17,lunge);
        knee=mixPose(knee,extended?.28:1.13,lunge);
        ankle=mixPose(ankle,extended?-.07:.34,lunge);
        legRoll+=bank*.33;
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
        shoulderX=mixPose(shoulderX,-.48-.24*(1-snap),prismSuspension);
        shoulderY=mixPose(shoulderY,-.31+.22*snap,prismSuspension);
        shoulderZ=mixPose(shoulderZ,-.77-.18*snap,prismSuspension);
        elbow=mixPose(elbow,-.32,prismSuspension);
      }
      if(g.heavyLeft>0){
        const dominant=s===1;
        if(g.counterMode){
          const sweep=smooth((heavyPhase-.14)/.29),ready=1-sweep;
          shoulderX=mixPose(shoulderX,dominant?-1.90+1.18*sweep:-.62,heavyPose);
          shoulderY=mixPose(shoulderY,dominant?.95*ready-.94*sweep:.32*ready,heavyPose);
          shoulderZ=mixPose(shoulderZ,s*(dominant?1.15*ready-.28*sweep:.88),heavyPose);
          elbow=mixPose(elbow,dominant?-.62*ready-.18*sweep:-.48,heavyPose);
        }else{
          const {wind,release,follow,weight}=charged;
          shoulderX=mixPose(shoulderX,dominant?-.46+.66*wind-1.20*release+.46*follow:-.60-.23*wind+.74*release,weight);
          shoulderY=mixPose(shoulderY,dominant?.30+.95*wind-.66*release-.42*follow:-.35+.46*release,weight);
          shoulderZ=mixPose(shoulderZ,s*(dominant?.46+.58*wind+.23*release+.36*follow:.68+.56*wind+.32*release),weight);
          elbow=mixPose(elbow,dominant?-.46-.46*wind+.39*release-.24*follow:-.45-.26*wind+.26*release,weight);
          if(!dominant){
            const w=charged.suspension*weight;
            shoulderX=mixPose(shoulderX,-.30,w);
            shoulderY=mixPose(shoulderY,-.58,w);
            shoulderZ=mixPose(shoulderZ,-1.16,w);
            elbow=mixPose(elbow,-.24,w);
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
      mat4.rotateZ(arm,arm,shoulderZ);mat4.rotateY(arm,arm,shoulderY);mat4.rotateX(arm,arm,shoulderX);
      visible(player.arm,arm);
      const forearm=at(0,-.18,.012,arm);mat4.rotateX(forearm,forearm,elbow);visible(player.forearm,forearm);
      const hand=at(0,-.16,.037,forearm);mat4.rotateZ(hand,hand,s*.10);visible(player.hand,hand);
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
        visible(blade,sword);swordModel=sword;
        if(activeStrike||g.plungeActive||g.skillLeft>0||g.heavyLeft>0){
          const p=(length:number):Point=>[sword[12]+sword[4]*length,sword[13]+sword[5]*length,sword[14]+sword[6]*length];
          const weight=activeStrike&&!g.plungeActive&&g.skillLeft<=0&&g.heavyLeft<=0?lightTrailWeight(g.combo,t-g.lastAttack):1;
          windGeometry.sampleSword(t,g.heavyLeft>0?t-(1.05-g.heavyLeft):g.skillLeft>0?t-(1.28-g.skillLeft):g.plungeActive?g.plungeStarted:g.lastAttack,p(SWORD_GUARD),p(SWORD_TIP),weight);
        }
      }

      // Each scarf section inherits the previous joint with a delayed wave.
      const cloth=at(s*.116,.985,-.183,torso);
      const breeze=t*(moving>0.15?8:4.5)+s*.7;
      const flutter=(.10+.18*moving+.24*attackWeight+.14*(dash?1:0)+.16*Math.abs(cue.roll)+.29*dive.weight+.17*seal.recoil+.30*charged.lunge);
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
      windGeometry.sampleDash(t,-200000-g.wallStarted,[x-wallSide*.12,y+.05,z+.025],[x-wallSide*.12,y+.38,z+.29]);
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
      stage<0&&g.plungeActive?{age:g.plungeElapsed,x:g.x,z:g.z}:undefined,chargedAnchor);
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
    for(const e of g.enemies){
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
