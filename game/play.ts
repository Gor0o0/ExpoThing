import { RiteState, RITE_DOUBLE, RITE_HOLD, RITE_PRAYER_DAMAGE, RITE_PRAYER_FADE, riteYellowDistance, type RiteDashInput, type RiteColor, type RiteEffect } from './empyrea';
import {TIDE_STONE,TIDE_RISE,TIDE_HOLD,TIDE_SINK,TIDE_SAFETY,tideBankNearby,tideStoneTop,tideStoneSupport} from './tide-stone';
import {FLOWER_WIND_SECONDS,FLOWER_WIND_BOOST,flowerWindNearby,flowerWindStrength,flowerWindEnvelope} from './flower-wind';
import {trailHintNearby} from './trail-hints';
import {restSiteNearby} from './rest-sites';
import {validateAmberQuest,discoverAmberCamp,amberCampNearby,amberSatchelNearby,type AmberQuest} from './amber-camp';
import {TERRACE_CURRENTS,terraceWindNearby} from './terrace-wind';
import {validateEastLanterns,discoverEastLanterns,eastLanternNearby,lightEastLantern,type EastLanternProgress} from './east-lanterns';
import {villageArrival,villageReturnGuard,type VillageReturnBlock} from './village-return';
import {ISLET_VANES_SOLVED,nearbyVane,rotateVane,validateVanes} from './islet-vanes';
import { TRAVEL_COOLDOWN,travelGateNearby,travelArrival,travelBounds,travelDryGround,travelCrystalUnlocked,travelCrystalIndex,travelCrystalBit,type TravelZone } from './travel';
import { WIND_CACHE_LIFT,WIND_CACHE_SECONDS,windCacheStartNearby,windCacheRingOccupied,validateWindCache,type WindCacheProgress } from './wind-cache';
import { northObjectiveMask,validateNorthQuest,acceptOrReturnNorth,type NorthQuest } from './northern-watch';
import { validateObservation,leiaNearby,observationPostNearby,acceptOrReturnObservation,observePost,type ObservationQuest } from './observation';
import { COMBAT_TRIAL,COMBAT_TRIAL_WAVES,combatTrialStartNearby,insideCombatTrial,limitCombatTrial,validateCombatTrial,type CombatTrialStatus,type CombatTrialFailure } from './combat-trial';
import { TRIAL_COUNT,TRIAL_SECONDS,validateTrial,validateTrialBest,updateTrialBest,trialStartNearby,trialGateOccupied,type TrialStatus,type TrialFailure } from './traversal-trial';
import { PUZZLE_ALL,validatePuzzle,puzzleRewardBit,puzzleCrystalUnlocked,nearbyPuzzleMechanism,chargedWindHitsPuzzle } from './wind-puzzle';
import { chargedWindHitsStation } from './station-strike';
import { mechanicNearby, mechanicProgress, talkMechanic, validateMechanic, type MechanicQuest } from './mechanic';
import { MAIN_MASK, mainCrystalCount, mainReady, shrineNearby, validateMain } from './objective';
import { northMoorDry, westValleyDry, northTerraceDry, eastRangeDry, crystalPositions, currents, enemySpawns, height, obstacles, platforms, radius, startZ, windRuin, windStation, stationLift, platformBodyDepth, platformBodyRadius, windPuzzle, puzzleMechanisms } from './island';
import { clamp, type Point } from './mesh';
import { attackDuration, attackImpactPhase, attackReturnScale, attackChainAt, strokeMotion, ULT_DURATION, ULT_IMPACT } from './animation';
import { effectLifetime, type WindEvent } from './effects';
import { prepareAt } from './duel';
import { keeperNearby, questProgress, interactKeeper, questCrystalBit, type KeeperQuest } from './quest';
import { freshCurrency, coinBalance, collectCoins, coinPositions, spiritId, dropSpiritCoin, validateCollected, type Progress } from './currency';
import { WALL_SPEED, WALL_DRAIN, WALL_DROP, WALL_JUMP_VY, WALL_JUMP_PUSH, WALL_JUMP_PUSH_SPEED, wallTangent, wallCollision, wallContact, wallApproachHint, wallTop, wallBlockFraction, type WallContact } from './wall-run';
import { defaultFormation,validateFormation,isHero,type HeroId,type Formation,type PartyBlocked } from './party';
import { STAMINA_MAX, GLIDE_DRAIN, STAMINA_REGEN, STAMINA_RECOVERY_DELAY, GLIDE_SPEED, GLIDE_FALL_SPEED } from './glider';
import {DEFAULT_GLIDER_CONTROL,validateGliderControl,type GliderControl} from './glider-control';
import {DEFAULT_WALL_RUN_CONTROL,validateWallRunControl,type WallRunControl} from './wall-run-control';

const ease=(t:number)=>{const u=clamp(t);return u*u*(3-2*u);};
export const LEDGE_JUMP_GRACE=.13;
export const ROLL_DURATION=.52,ROLL_START_SPEED=7.1,ROLL_END_SPEED=2.3;
export const SLIDE_DURATION=.76, SLIDE_START_SPEED=12.4, SLIDE_END_SPEED=3.0;
export function attackSideAt(combo:number,u:number){
  return strokeMotion(combo,u).lateral;
}

// Use exactly the same walkable surface for landing and attack eligibility.
// A roof overhead cannot become support until the body reaches its top.
function supportAt(x:number,z:number,y:number){
  let floor=height(x,z);
  if(wallTop(x,z,y))floor=Math.max(floor,windRuin.topY);
  for(const p of platforms)if(Math.hypot(x-p.x,z-p.z)<p.r+.12&&y>=p.y-.065)floor=Math.max(floor,p.y);
  return floor;
}

// The large formations are drawn around a captured world position, not
// around the actor as she crosses the screen. Match that footprint, with
// a small allowance for the spirit's body and the soft luminous rim.
export function formationContains(mark:WindEvent,x:number,y:number,z:number){
  const dx=x-mark.x,dz=z-mark.z,sa=Math.sin(mark.angle),ca=Math.cos(mark.angle);
  const forward=dx*sa+dz*ca,side=-dx*ca+dz*sa;
  if(Math.abs(y-mark.y)>2.4)return false;
  if(mark.combo===3)return Math.abs(side)<=6.4&&Math.abs(forward)<=2.65;
  if(mark.combo===4)return Math.abs(side)+Math.abs(forward)<=4.25;
  return false;
}

// Preserve the full recoil on open ground, but clip the whole segment at
// the first solid obstacle. Checking only its endpoint can let a strong
// strike pass through a narrow trunk. The clearance matches spirit AI.
export function enemyRecoil(x:number,z:number,tx:number,tz:number):[number,number]{
  if(radius(tx,tz)>=48&&!(eastRangeDry(tx,tz)||northTerraceDry(tx,tz)||westValleyDry(tx,tz)||northMoorDry(tx,tz)))return [x,z];
  const dx=tx-x,dz=tz-z,aa=dx*dx+dz*dz;
  if(aa<1e-12)return [x,z];
  let end=wallBlockFraction(x,z,tx,tz);
  for(const [cx,cz,r] of obstacles){
    const ox=x-cx,oz=z-cz,rr=r+.405,b=ox*dx+oz*dz,c=ox*ox+oz*oz-rr*rr;
    if(b>=0)continue; // moving away from the boundary
    if(c<=0){end=0;break;} // existing overlap must not deepen
    const disc=b*b-aa*c;
    if(disc<=0)continue;
    const entry=(-b-Math.sqrt(disc))/aa;
    if(entry>=0&&entry<end)end=Math.max(0,entry-1e-7);
  }
  return end===1?[tx,tz]:[x+dx*end,z+dz*end];
}

// Separate authored encounter: a short-range, clearly telegraphed ring
// rather than the ordinary spirit's quick close strike.
export const SENTRY_WINDUP=.82,SENTRY_PULSE_RADIUS=3.6;
const SENTRY_LEASH=5.7,SENTRY_DETECTION=7.5,SENTRY_REACH=3.35,SENTRY_SPEED=1.65;
function sentrySight(x:number,z:number,tx:number,tz:number){
  if(wallBlockFraction(x,z,tx,tz,0)!==1)return false;
  const dx=tx-x,dz=tz-z,aa=dx*dx+dz*dz;
  if(aa<1e-12)return true;
  return !obstacles.some(([cx,cz,r])=>{
    const f=clamp(((cx-x)*dx+(cz-z)*dz)/aa);
    return Math.hypot(x+dx*f-cx,z+dz*f-cz)<r;
  });
}
function sentryLeash(e:Enemy,x:number,z:number):[number,number]{
  const dx=x-e.homeX,dz=z-e.homeZ,d=Math.hypot(dx,dz);
  return d>SENTRY_LEASH?[e.homeX+dx/d*SENTRY_LEASH,e.homeZ+dz/d*SENTRY_LEASH]:[x,z];
}
export type Enemy = { x: number; z: number; homeX: number; homeZ: number; hp: number; stun: number; windup: number; cooldown: number; flash: number; face: number; push?: {time:number;x:number;z:number}; kind?:'sentry'; trialWave?:number; pulseAt?:number; pulseX?:number; pulseZ?:number };
export class Game {
  readonly coopTraining:boolean;
  constructor(coopTraining=false){this.coopTraining=coopTraining;if(coopTraining)this.enemies=[];}
  x = 0;
  z = startZ;
  y = height(0, startZ);
  yaw = 0;
  pitch = 0.128;
  face = Math.PI;
  stickX = 0;
  stickY = 0;
  run = false;
  jumpHeld = false;
  gliding = false;
  gliderControl:GliderControl=DEFAULT_GLIDER_CONTROL;
  private gliderLatched=false;
  setGliderControl(mode:GliderControl){
    const value=validateGliderControl(mode);
    if(value===this.gliderControl)return;
    this.gliderControl=value;this.gliderLatched=false;this.gliding=false;
  }
  private ledgeGraceUntil=-5;
  private landingJumpUntil=-5;
  get landingJumpPending(){return this.landingJumpUntil>=this.time;}
  private get landingJumpAllowed(){return this.interactionFree&&!this.inCurrent&&!this.wallRunning&&!this.wallJumpUsed&&!this.dashUsed&&!this.gliding&&this.time-this.hit>.3&&this.time-this.plungeLandAt>=.25;}
  get ledgeJumpReady(){return this.air&&this.time<=this.ledgeGraceUntil&&this.vy<=0&&!this.inCurrent&&!this.wallRunning&&!this.wallJumpUsed&&!this.dashUsed&&!this.gliding&&this.interactionFree;}
  get gliderReady(){return this.air&&this.vy<0&&this.y-this.supportY>.5&&!this.inCurrent&&!this.wallRunning&&!this.wallJumpReady&&!this.ledgeJumpReady&&!this.gliding&&this.stamina>0&&this.interactionFree;}
  wallRunControl:WallRunControl=DEFAULT_WALL_RUN_CONTROL;
  setWallRunControl(mode:WallRunControl){this.wallRunControl=validateWallRunControl(mode);}
  wallRunning=false;
  wallStarted=-5;
  wallBlocked=false;
  private wallReentryUntil=-5;
  wallDirection=1;
  wallNormalAngle=0;
  private wallSurfaceId?:string;
  wallJumpUsed=false;
  wallJumpAt=-5;
  private wallPushLeft=0;
  private wallPushAngle=0;
  private get touchingWall(){return this.air&&!this.wallJumpUsed&&!this.inCurrent&&this.interactionFree&&this.y>height(this.x,this.z)+.18?
    wallContact(this.x,this.y,this.z,this.wallRunning?this.wallSurfaceId:undefined):null;}
  get wallJumpReady(){return !!this.touchingWall;}
  get wallHint(){return !this.air&&wallApproachHint(this.x,this.y,this.z);}
  get wallBlend(){return this.wallRunning?ease((this.time-this.wallStarted)/.12):0;}
  private endWall(reentryUntil=-5){
    this.wallReentryUntil=reentryUntil;
    if(this.wallRunning){this.wallRunning=false;this.wallBlocked=true;}
    if(reentryUntil<0)this.wallSurfaceId=undefined;
  }
  // Alignment uses the existing collision sweep rather than teleporting.
  // An overlapping obstacle can prevent snap; the next contact check will
  // then detach naturally. Curved walls keep the changing outward normal.
  private alignWall(c:WallContact){
    this.move(c.normal+(c.gap>0?Math.PI:0),Math.abs(c.gap),1);
    const next=wallContact(this.x,this.y,this.z,c.id);
    if(next)this.wallNormalAngle=next.normal;
    return next;
  }
  glideOpen = 0;
  stamina = STAMINA_MAX;
  private staminaUsedAt=-5;
  get staminaPercent(){return Math.round(this.stamina/STAMINA_MAX*100);}
  inCurrent = false;
  get terraceWindNear(){return this.travelZone==='mainland'?terraceWindNearby(this.x,this.y,this.z):-1;}
  // Map breadcrumbs use this purely observational discontinuity counter.
  // It is not persisted and never affects physics, combat or progression.
  routeEpoch=0;
  travelZone:TravelZone='mainland';
  travelCount=0;
  travelArrivalAt=-5;
  get travelNear(){return !this.air&&travelGateNearby(this.travelZone,this.x,this.y,this.z);}
  get travelNotice(){return this.time-this.travelArrivalAt<2.1;}
  get travelBlocked(){
    if(this.travelZone==='mainland'&&!this.mainComplete)return 'locked';
    if(this.time-this.travelArrivalAt<TRAVEL_COOLDOWN)return 'cooldown';
    if(this.trialActive||this.combatTrialActive)return 'trial';
    if(!this.interactionFree||this.air||this.inCurrent)return 'busy';
    if(this.time-this.hit<1.1||this.enemies.some(e=>e.hp>0&&Math.abs(height(e.x,e.z)-this.y)<1.8&&Math.hypot(e.x-this.x,e.z-this.z)<(e.windup>0?4.8:3.2)))return 'combat';
    return null;
  }
  get canTravel(){return this.travelNear&&this.travelBlocked===null;}
  travel(){
    if(!this.canTravel)return false;
    const zone:TravelZone=this.travelZone==='mainland'?'islet':'mainland',arrival=travelArrival(zone);
    this.dismissTrailHint();this.resetFlowerWind();this.resetTideStone();this.resetWindCacheAir();this.routeEpoch++;this.travelZone=zone;this.x=arrival.x;this.z=arrival.z;this.y=arrival.y;this.supportY=this.y;
    // Transfer is not a death, healing, cooldown reset or save. Only
    // locomotion/queued input is cleared; world-space effects, enemies,
    // resources, and committed cooldowns continue normally.
    this.clear();this.clearRiteTransient();this.vy=0;this.pace=0;this.air=false;this.inCurrent=false;this.wallBlocked=false;this.wallStarted=-5;this.wallJumpUsed=false;this.wallJumpAt=-5;
    this.dashUsed=false;this.landAt=-5;this.jumpAt=-5;this.jumpOrigin=[this.x,this.y,this.z];this.face=0;this.jumpFace=this.face;this.combo=0;this.lastAttack=-5;this.movementRecoverAt=this.time-5;
    this.counterUntil=-5;this.counterThreat=undefined;this.counterMode=false;this.heavyAim=undefined;this.formation=undefined;
    this.safeShore=[this.x,this.y,this.z];this.safeSince=-1;this.shoreRecoveryAt=-5;this.travelArrivalAt=this.time;this.travelCount++;
    return true;
  }
  villageReturnCount=0;
  villageReturnAt=-5;
  get villageReturnNotice(){return this.time-this.villageReturnAt<2.1;}
  private get villageReturnGuard():VillageReturnBlock {
    return villageReturnGuard({paused:this.paused,zone:this.travelZone,hp:this.hp,blocked:this.partyBlocked,
      grounded:!this.air&&!this.inCurrent&&Math.abs(this.vy)<=.05&&Math.abs(this.y-this.surfaceAt(this.x,this.z,this.y))<=.08,
      challenge:this.trialActive||this.combatTrialActive||this.windCacheActive,x:this.x,z:this.z});
  }
  private villageReturnDestination(){
    return villageArrival(({x,y,z})=>this.shoreSafe(x,y,z)&&
      !this.enemies.some(e=>e.hp>0&&Math.abs(height(e.x,e.z)-y)<2.4&&Math.hypot(e.x-x,e.z-z)<(e.windup>0?7.5:6.5))&&
      !coinPositions.some((p,i)=>!(this.currency.ground&(1<<i))&&Math.hypot(p.x-x,p.z-z)<1.25)&&
      !this.currency.spirits.some(p=>p&&!p.taken&&Math.hypot(p.x-x,p.z-z)<1.25)&&
      !crystalPositions.some((p,i)=>!(this.collected&(1<<i))&&Math.hypot(p.x-x,p.z-z)<1.5&&Math.abs(p.y-y-1)<1.4));
  }
  get villageReturnBlocked():VillageReturnBlock{
    if(!this.paused)return 'pause';
    return this.villageReturnGuard??(this.villageReturnDestination()?null:'destination');
  }
  returnToVillage(){
    if(!this.paused||this.riteActive&&this.rite.phase!=='idle'||this.villageReturnGuard)return false;
    const dest=this.villageReturnDestination();if(!dest)return false;
    // Explicit, voluntary movement only. No heal, cooldown reset, reward,
    // progress change or enemy reset. Unlike travel(), stay on mainland.
    this.dismissTrailHint();this.resetFlowerWind();this.resetTideStone();this.clear();this.clearRiteTransient();this.routeEpoch++;this.x=dest.x;this.z=dest.z;this.y=dest.y;this.supportY=dest.y;
    this.vy=0;this.pace=0;this.air=false;this.inCurrent=false;this.wallBlocked=false;this.wallStarted=-5;this.wallJumpUsed=false;this.wallJumpAt=-5;
    this.dashUsed=false;this.landAt=-5;this.jumpAt=-5;this.jumpOrigin=[this.x,this.y,this.z];this.face=Math.PI;this.jumpFace=this.face;this.yaw=0;this.pitch=.128;
    this.movementRecoverAt=this.time-5;
    this.safeShore=[this.x,this.y,this.z];this.safeSince=-1;
    this.villageReturnAt=this.time;this.villageReturnCount++;
    return true;
  }
  // Optional shelter rest: only explicit interaction restores the already
  // shared ordinary HP pool. Never alter combat cooldowns, stamina, progress,
  // position, enemies or rewards; it is not a checkpoint or a quest.
  private restAt=-5;
  get restSite(){return this.hp>0&&this.hp<5&&!this.air&&!this.inCurrent?restSiteNearby(this.travelZone,this.x,this.y,this.z):-1;}
  get canRest(){
    if(this.restSite<0||!this.interactionFree||this.partyBlocked!==null||this.windCacheActive||this.trialActive||this.combatTrialActive)return false;
    // Do not steal T or screen space from existing authored interactions.
    return !this.travelNear&&!this.keeperNear&&!this.mechanicNear&&!this.observationNear&&this.observationPostNear<0&&
      !this.shrineNear&&!this.stationNear&&!this.puzzleArea&&!this.trialArea&&!this.combatTrialArea&&!this.windCacheArea&&
      !this.flowerWindNear&&!this.tideStoneNear&&this.trailHintNear<0&&!this.amberCampNear&&!this.amberSatchelNear&&this.eastLanternNear<0&&this.isletVaneNear<0;
  }
  get restNotice(){return this.hp===5&&this.time-this.restAt<1.8;}
  restAtShelter(){
    if(!this.canRest)return false;
    this.hp=5;this.restAt=this.time;return true;
  }
  // Volatile exploration safety, deliberately not part of the save ledger.
  // Only previously walked, dry terrain can become a shore checkpoint.
  private safeShore:Point=[this.x,this.y,this.z];
  private safeSince=-1;
  shoreRecoveryAt=-5;
  shoreRecoveryCount=0;
  get shoreRecoveryNotice(){return this.time-this.shoreRecoveryAt<2.2;}
  private shoreSafe(x:number,y:number,z:number){
    const floor=height(x,z);
    if(!Number.isFinite(x+y+z)||!travelDryGround(this.travelZone,x,z)||floor<.75||Math.abs(y-floor)>.06)return false;
    if(obstacles.some(([a,b,r])=>Math.hypot(x-a,z-b)<r+.72))return false;
    if(x>windRuin.minX-.75&&x<windRuin.maxX+.75&&z>windRuin.minZ-.75&&z<windRuin.maxZ+.75)return false;
    if(platforms.some(p=>Math.hypot(x-p.x,z-p.z)<platformBodyRadius(p,y+1.5)+.72&&p.y-platformBodyDepth(p)<y+2))return false;
    if([...currents,...TERRACE_CURRENTS,...(this.stationActive?[stationLift]:[]),...(this.windCacheActive?[WIND_CACHE_LIFT]:[])].some(c=>Math.hypot(x-c.x,z-c.z)<c.r+.6&&y>=c.base-.35&&y<c.top))return false;
    return [[-.45,0],[.45,0],[0,-.45],[0,.45]].every(([dx,dz])=>Math.abs(height(x+dx,z+dz)-floor)<.48);
  }
  private rememberShore(){
    const eligible=!this.air&&!this.inCurrent&&!this.wallRunning&&!this.gliding&&this.interactionFree&&
      !this.enemies.some(e=>e.hp>0&&Math.hypot(e.x-this.x,e.z-this.z)<5&&Math.abs(height(e.x,e.z)-this.y)<2)&&
      this.shoreSafe(this.x,this.y,this.z);
    if(!eligible){this.safeSince=-1;return;}
    if(this.safeSince<0)this.safeSince=this.time;
    if(this.time-this.safeSince>=.28)this.safeShore=[this.x,this.y,this.z];
  }
  private recoverShore(){
    if(this.riteEnabled){this.clearRiteTransient(true);if(this.riteActive)this.invulnerable=0;}
    this.dismissTrailHint();this.resetFlowerWind();this.resetTideStone();this.failTrial('fall');this.failCombatTrial('fall');this.resetWindCacheAir();
    const [x,y,z]=this.safeShore;
    const safe=this.shoreSafe(x,y,z),fallback=this.travelZone==='islet'?travelArrival('islet'):{x:0,z:startZ},sx=safe?x:fallback.x,sz=safe?z:fallback.z;
    this.routeEpoch++;this.x=sx;this.z=sz;this.y=height(sx,sz);this.supportY=this.y;
    this.clear();this.air=false;this.vy=0;this.pace=0;this.inCurrent=false;this.wallBlocked=false;this.wallStarted=-5;this.wallJumpUsed=false;this.wallJumpAt=-5;this.wallPushLeft=0;
    this.dashLeft=0;this.dashUsed=false;this.attackLeft=0;this.lastAttack=-5;this.combo=0;this.formation=undefined;
    this.heavyLeft=0;this.heavyAim=undefined;this.skillLeft=0;this.counterMode=false;this.counterThreat=undefined;this.counterUntil=-5;
    this.ultimateLeft=0;this.plungeActive=false;this.plungeElapsed=0;this.plungeStarted=-5;this.plungeLandAt=-5;this.plungeDepth=0;this.plungeReach=0;
    this.landAt=-5;this.jumpAt=-5;this.movementRecoverAt=this.time-5;
    this.fxEvents=this.fxEvents.filter(e=>e.kind!=='plungecharge'&&e.kind!=='ultimate');
    this.safeSince=-1;this.shoreRecoveryAt=this.time;this.shoreRecoveryCount++;
  }
  time = 0;
  stride = 0;
  pace = 0;
  vy = 0;
  jumpAt=-5;
  jumpOrigin:Point=[this.x,this.y,this.z];
  jumpFace=this.face;
  landAt=-5;
  landStrength=0;
  air = false;
  dashLeft = 0;
  dashAngle = 0;
  dashUsed = false;
  dashCooldown = 0;
  rollLeft=0;
  rollStarted=-5;
  rollAngle=0;
  rollCooldown=0;
  get rollPhase(){return this.rollLeft>0?clamp(1-this.rollLeft/ROLL_DURATION):0;}
  get parkourMode(): 'roll'|'slide'{
    const d=this.direction(),sprint=this.run||this.keys.has('ShiftLeft')||this.keys.has('ShiftRight');
    return this.rollLeft>0?'roll':this.slideLeft>0||d.len>.32&&(sprint||this.pace>=6.3)?'slide':'roll';
  }
  get rollReady(){return this.parkourMode==='roll'&&this.rollLeft<=0&&this.rollCooldown<=0&&this.slideLeft<=0&&
    !this.air&&!this.inCurrent&&!this.gliding&&!this.wallRunning&&this.interactionFree&&this.time-this.plungeLandAt>=.25&&this.followUpUntil<this.time;}
  get parkourReady(){return this.parkourMode==='slide'?this.slideReady:this.rollReady;}
  parkour(){return this.parkourMode==='slide'?this.slide():this.roll();}
  roll(){
    if(!this.rollReady)return false;
    const d=this.direction();this.rollAngle=d.len>.16?d.angle:this.face;this.face=this.rollAngle;
    this.rollStarted=this.time;this.rollLeft=ROLL_DURATION;this.rollCooldown=.86;
    return true; // no immunity, no combat event or stamina spending
  }
  private endRoll(){this.rollLeft=0;}
  slideLeft=0;
  slideStarted=-5;
  slideAngle=0;
  slideCooldown=0;
  get slideReady(){
    const d=this.direction();
    return !this.paused&&!this.air&&!this.gliding&&!this.inCurrent&&this.slideLeft<=0&&this.rollLeft<=0&&this.slideCooldown<=0&&
      this.attackLeft<=0&&this.dashLeft<=0&&this.heavyLeft<=0&&this.skillLeft<=0&&this.ultimateLeft<=0&&!this.plungeActive&&
      this.time-this.plungeLandAt>=.25&&this.followUpUntil<this.time&&this.pace>=6.3&&d.len>.32;
  }
  // Pose uses only the accepted travel window, not the held input.
  get slideBlend(){return this.slideLeft>0?ease((this.time-this.slideStarted)/.095)*ease(this.slideLeft/.17):0;}
  slide(){
    if(!this.slideReady)return false;
    this.slideAngle=this.direction().angle;
    this.slideStarted=this.time;this.slideLeft=SLIDE_DURATION;this.slideCooldown=1.02;
    // A slide is movement, not an attack or an iframe. Stamina remains
    // the existing party resource for the glider (and future wall running).
    this.followUpUntil=-5;
    return true;
  }
  private endSlide(){this.slideLeft=0;}
  riteEnabled=false;
  rite=new RiteState();
  // A transfer, fresh save or hero change must never retain the
  // previous character's held selection or signature backdrop. Normal
  // travel preserves committed resource/cooldown progress as before.
  private clearRiteTransient(reset=false){
    if(!this.riteEnabled)return;
    if(reset){if(this.rite.phase==='domain')this.invulnerable=0;this.rite.reset();}
    else{this.riteDashCancel();this.rite.cancelIntroChoice();this.rite.cancelYellow();this.rite.clearBasic();}
    this.fxEvents=this.fxEvents.filter(e=>!e.rite);
  }
  get riteActive(){return this.riteEnabled&&this.hero===1;}
  private riteEmit(effect:RiteEffect,origin:Point=[this.x,this.y,this.z],angle=this.face){
    this.releaseEvent({id:++this.fxSerial,kind:'empyrea',time:this.time,x:origin[0],y:origin[1],z:origin[2],angle,combo:0,rite:effect});
    this.rite.action=effect.type;this.rite.lastAction=this.time;
  }
  // The target area is independent of the caster, including when a cast
  // is committed and Yuki subsequently moves. Nearest reachable foe wins.
  private riteTarget():{point:Point;angle:number}{
    const d=this.direction(),fallback=d.len>.18?d.angle:this.face;
    const valid=(x:number,z:number)=>Math.abs(height(x,z)-this.y)<3.1&&height(x,z)>.05&&sentrySight(this.x,this.z,x,z);
    const foe=this.enemies.filter(e=>this.attackable(e)&&Math.hypot(e.x-this.x,e.z-this.z)<=10&&valid(e.x,e.z))
      .sort((a,b)=>Math.hypot(a.x-this.x,a.z-this.z)-Math.hypot(b.x-this.x,b.z-this.z))[0];
    if(foe)return {point:[foe.x,height(foe.x,foe.z),foe.z],angle:Math.atan2(foe.x-this.x,foe.z-this.z)};
    // On a cliff or against a wall retain the furthest reachable forward point.
    for(let d=6.5;d>=.5;d-=.5){const x=this.x+Math.sin(fallback)*d,z=this.z+Math.cos(fallback)*d;if(valid(x,z))return {point:[x,height(x,z),z],angle:fallback};}
    return {point:[this.x,this.y,this.z],angle:fallback};
  }
  private riteDamage(effect:RiteEffect,origin:Point,a:number){
    const k=effect.type,n=effect.strength;
    const area=k==='beam'?1.05:k==='red'?3:k==='yellow'?2.7:k==='ripple'?3.6:k==='purity'?5:k==='chaos'?7:k==='oath'?7+n*1.9:0;
    for(const e of this.enemies){
      if(!this.attackable(e)||Math.abs(height(e.x,e.z)-origin[1])>3.1)continue;
      const dx=e.x-origin[0],dz=e.z-origin[2],f=dx*Math.sin(a)+dz*Math.cos(a),side=dx*Math.cos(a)-dz*Math.sin(a);
      if(area?Math.hypot(dx,dz)>area:Math.abs(f)>4.025||Math.abs(side)>2.6)continue;
      if(!sentrySight(origin[0],origin[2],e.x,e.z))continue;
      const damage=k==='oath'?3+n:k==='purity'||k==='chaos'?2:k==='blue'||k==='yellow'||k==='red'?2:1;
      e.hp=Math.max(0,e.hp-damage);e.flash=this.time;e.stun=k==='blue'||k==='ripple'?2:.55;e.windup=0;e.cooldown=.7;
      if(k==='red'||k==='chaos'){[e.x,e.z]=enemyRecoil(e.x,e.z,e.x-dx*.3,e.z-dz*.3);}
      this.emitFx('hit',a,e.x,height(e.x,e.z),e.z);
      if(e.hp===0)this.recordDefeat(e);
    }
  }
  riteSkill(color:RiteColor){
    if(this.rite.phase==='domain'&&this.time>=this.rite.until)return false;
    if(!this.riteActive||this.paused||this.plungeActive||this.ultimateLeft>0)return false;
    if(this.rite.phase==='domain'&&this.rite.picks.length===0&&this.time<this.rite.next)return this.rite.queueIntroChoice(this.time,color);
    if(this.time<this.rite.next&&(this.rite.phase==='prayer'||this.rite.phase==='domain'))return this.rite.queueNextChoice(this.time,color);
    const effect=this.rite.pick(this.time,color);if(!effect)return false;
    const picked=this.rite.phase==='idle'?this.riteTarget():{point:this.rite.origin,angle:this.rite.originAngle};
    const a=picked.angle,origin=picked.point;
    const direction=this.direction(),travel=direction.len>.18?direction.angle:a;
    this.face=a;this.riteEmit({...effect,caster:[this.x,this.y,this.z],travelAngle:travel},origin,a);this.riteDamage(effect,origin,a);
    if(effect.type==='yellow'){this.endSlide();this.endRoll();this.endWall();this.dashLeft=0;this.gliderLatched=false;this.gliding=false;this.glideOpen=0;this.rite.startYellow(this.time,travel);this.invulnerable=Math.max(this.invulnerable,.25);}
    // Shared wind foundation: the ordinary first skill can awaken the same
    // charged-wind mechanisms, at the same original world reach and angle.
    if(effect.type==='red'&&!this.air&&this.travelZone==='mainland'){
      if(!this.stationActive&&chargedWindHitsStation(this.x,this.y,this.z,a))this.activateStation();
      for(let i=0;i<puzzleMechanisms.length;i++)if(!(this.puzzleMask&(1<<i))&&chargedWindHitsPuzzle(this.x,this.y,this.z,a,i))this.activatePuzzle(i);
    }
    if(effect.type==='ripple'){this.hp=Math.min(5,this.hp+1);if(this.rite.phase==='domain')this.invulnerable=Math.max(this.invulnerable,.45);}
    if(this.rite.phase==='idle')this.charge=Math.min(3,this.charge+1);
    return true;
  }
  private get ritePrayerReady(){return this.riteActive&&!this.paused&&!this.air&&!this.gliding&&!this.wallRunning&&!this.plungeActive&&this.ultimateLeft<=0&&this.rite.phase==='idle'&&this.rite.gauge>=4;}
  private startRitePrayer(){
    if(!this.ritePrayerReady)return false;
    const target=this.riteTarget();if(!this.rite.begin(this.time,'prayer',target.point,target.angle))return false;this.face=target.angle;
    // A double tap may begin from the first ordinary dodge. End its motion rather than dash again.
    this.dashLeft=0;this.endSlide();this.endRoll();this.endWall();
    this.counterQueued=false;this.counterUntil=-5;this.counterThreat=undefined;this.followUpUntil=-5;
    this.riteEmit({type:'prayer',strength:0},this.rite.origin);return true;
  }
  riteDashPress(owner:RiteDashInput='keyboard'){
    if(!this.riteActive){this.dash();return false;}
    const r=this.rite;
    if(this.paused||r.phase!=='idle'||r.holdOwner!==null)return false;
    r.holdAt=this.time;r.holdSpent=false;r.holdOwner=owner;
    const second=r.tapOwner===owner&&this.time-r.tapAt<=RITE_DOUBLE;
    r.tapAt=-Infinity;r.tapOwner=null;
    if(second&&this.startRitePrayer())r.holdSpent=true;
    return true;
  }
  riteDashCancel(owner?:RiteDashInput){
    if(owner!==undefined&&this.rite.holdOwner!==owner&&this.rite.tapOwner!==owner)return;
    this.rite.cancelDash();
  }
  riteDashRelease(owner:RiteDashInput='keyboard'){
    const r=this.rite;if(r.holdOwner!==owner)return false;
    const tap=!r.holdSpent&&this.riteActive&&!this.paused&&r.phase==='idle';
    r.holdAt=-1;r.holdSpent=false;r.holdOwner=null;
    if(tap){const ready=this.ritePrayerReady;this.dash();if(ready){r.tapAt=this.time;r.tapOwner=owner;}}
    return tap;
  }
  private takeEnemyDamage(){
    const amount=this.riteActive&&this.rite.phase==='prayer'?RITE_PRAYER_DAMAGE:1;
    this.hp=Math.max(0,Math.round((this.hp-amount)*10)/10);
  }
  private riteAttack(){
    if(this.paused||this.rite.phase!=='idle'||this.time<this.rite.next||this.plungeActive)return;
    const target=this.riteTarget(),a=target.angle,effect:RiteEffect={type:'beam',strength:1,beat:this.rite.nextBeam(this.time),caster:[this.x,this.y,this.z]};this.rite.next=this.time+.28;this.rite.accumulate(1);if(!this.coopTraining)this.rite.beginStride(this.time,a,this.direction());this.face=a;
    this.riteEmit(effect,target.point,a);this.riteDamage(effect,target.point,a);
    this.charge=Math.min(3,this.charge+1);
  }
  private riteTick(){
    if(!this.riteActive)return;
    const r=this.rite;
    this.fxEvents=this.fxEvents.filter(e=>e.rite?.type!=='prayer'||e.rite.fadeAge===undefined||this.time-e.time<e.rite.fadeAge+RITE_PRAYER_FADE);
    if(r.holdOwner!==null&&!r.holdSpent&&this.time-r.holdAt>=RITE_HOLD){
      r.holdSpent=true;
      if(!this.startRitePrayer()&&r.phase==='idle')this.dash();
    }
    // Execute one buffered choice only at its original ready time.
    // The usual path still owns every hit, heal, cooldown and 2/3-pick rule.
    const first=r.takeIntroChoice(this.time),later=r.takeNextChoice(this.time);
    if(first!==null)this.riteSkill(first);else if(later!==null)this.riteSkill(later);
    const result=r.resolve(this.time);
    if(result){
      // Fade only the localized Prayer visual into its release. The domain
      // keeps the established sky cutoff and no lingering crimson world.
      this.fxEvents=this.fxEvents.filter(e=>e.rite?.type!=='domain').map(e=>e.rite?.type==='prayer'&&e.rite.fadeAge===undefined?{...e,rite:{...e.rite,fadeAge:this.time-e.time}}:e);
      this.riteEmit(result,r.origin,r.originAngle);this.riteDamage(result,r.origin,r.originAngle);
      if(result.type==='oath')this.invulnerable=Math.min(this.invulnerable,1.2);
    }
  }
  hero = 0;
  party:readonly HeroId[]=defaultFormation().members;
  partyPauseBlock:PartyBlocked=null;
  get formationParty():Formation{return {members:this.party,active:isHero(this.hero)&&this.party.includes(this.hero)?this.hero:this.party[0]};}
  restoreParty(formation:unknown){const v=validateFormation(formation);this.clearRiteTransient(true);this.party=v.members;this.hero=v.active;}
  get nextHero(){return this.party.length===2?this.party.find(id=>id!==this.hero):undefined;}
  get partyBlocked():PartyBlocked{
    if(this.paused&&this.partyPauseBlock)return this.partyPauseBlock;
    if(this.riteActive&&(this.rite.phase!=='idle'||this.time-this.rite.lastAction<2))return 'combat';
    if(this.ultimateLeft>0||this.attackLeft>0||this.skillLeft>0||this.heavyLeft>0||this.plungeActive||
      this.time-this.hit<3||this.time-this.lastAttack<2||this.enemies.some(e=>e.hp>0&&Math.abs(height(e.x,e.z)-this.y)<2.4&&Math.hypot(e.x-this.x,e.z-this.z)<(e.windup>0?7.5:6.5)))return 'combat';
    if((this.riteActive&&this.rite.yellowMoving)||this.air||this.inCurrent||this.wallRunning||this.gliding||this.dashLeft>0||this.slideLeft>0||this.rollLeft>0||this.trialActive||this.combatTrialActive||this.shoreRecoveryNotice||this.time-this.travelArrivalAt<.5)return 'movement';
    return null;
  }
  switchHero(){
    const next=this.nextHero;
    if(this.paused||this.ultimateLeft>0||next===undefined||(this.riteActive&&this.rite.phase!=='idle'))return false;
    // Preserve the main ability to switch freely outside existing ultimate
    // lock; committed world effects remain. Do not feed stale held/counter
    // input from one character into the other character's skill system.
    if(this.riteEnabled){
      if(this.attackLeft>0||this.skillLeft>0||this.heavyLeft>0||this.plungeActive)return false;
      this.attackHeld=false;this.heavyHoldSpent=false;this.attackQueued=false;this.heavyQueued=false;this.counterQueued=false;this.counterUntil=-5;this.counterThreat=undefined;this.followUpUntil=-5;
    }
    this.clearRiteTransient();this.hero=next;return true;
  }
  togglePartyMember(id:HeroId){
    if(!this.paused||this.partyBlocked||!isHero(id))return false;
    if(this.party.includes(id)){
      if(this.party.length===1)return false;
      this.party=this.party.filter(member=>member!==id);
    }else{
      if(this.party.length>=2)return false;
      this.party=[...this.party,id];
    }
    if(!isHero(this.hero)||!this.party.includes(this.hero)){this.clearRiteTransient();this.hero=this.party[0];}
    return true;
  }
  selectPartyLead(id:HeroId){
    if(!this.paused||this.partyBlocked||!this.party.includes(id)||this.hero===id)return false;
    this.clearRiteTransient();this.hero=id;return true;
  }
  paused = false;
  quality: 'high' | 'balanced' = 'high';
  collected = 0;
  keeperQuest:KeeperQuest='offered';
  mechanicQuest:MechanicQuest='offered';
  get mechanicNear(){return !this.air&&mechanicNearby(this.x,this.y,this.z);}
  get canTalkMechanic(){return this.mechanicNear&&this.interactionFree&&talkMechanic(this.mechanicQuest,this.stationActive)!==this.mechanicQuest;}
  talkMechanic(){if(!this.canTalkMechanic)return false;const next=talkMechanic(this.mechanicQuest,this.stationActive);if(next===this.mechanicQuest)return false;this.mechanicQuest=next;return true;}
  currency=freshCurrency();
  observationQuest:ObservationQuest='offered';
  observationMask=0;
  get observationNear(){return !this.air&&leiaNearby(this.x,this.y,this.z);}
  get observationPostNear(){return !this.air&&(this.observationQuest==='seeking'||this.observationQuest==='return')?observationPostNearby(this.x,this.y,this.z):-1;}
  get canTalkObservation(){return this.observationNear&&this.interactionFree&&(this.observationQuest==='offered'||this.observationQuest==='return');}
  get canObservePost(){const i=this.observationPostNear;return i>=0&&this.observationQuest==='seeking'&&!(this.observationMask&(1<<i))&&this.interactionFree;}
  talkObservation(){if(!this.canTalkObservation)return false;const next=acceptOrReturnObservation(this.observationQuest,this.observationMask);this.observationQuest=next.stage;this.observationMask=next.mask;return true;}
  observeWindPost(){if(!this.canObservePost)return false;const next=observePost(this.observationQuest,this.observationMask,this.observationPostNear);this.observationQuest=next.stage;this.observationMask=next.mask;return true;}
  // Volatile local inscriptions. They are never a saved/discovered task.
  private trailHintRead=-1;
  get trailHintNear(){
    if(this.travelZone!=='mainland'||this.air||this.inCurrent||!this.interactionFree||this.hp<=0)return -1;
    const i=trailHintNearby(this.x,this.y,this.z);
    if(i<0||this.partyBlocked||this.trialArea||this.combatTrialArea||this.windCacheArea||this.travelNear||this.amberCampNear||this.amberSatchelNear||this.eastLanternNear>=0||this.isletVaneNear>=0||this.observationNear||this.observationPostNear>=0||this.mechanicNear||this.keeperNear||this.shrineNear||this.stationNear||this.puzzleArea)return -1;
    return i;
  }
  get trailHintOpen(){return this.trailHintRead>=0&&this.trailHintRead===this.trailHintNear;}
  toggleTrailHint(expected:number){
    if(!Number.isInteger(expected)||expected<0||expected!==this.trailHintNear)return false;
    this.trailHintRead=this.trailHintRead===expected?-1:expected;return true;
  }
  dismissTrailHint(){this.trailHintRead=-1;}
  // Session-only wind in a real forest corridor. Activation never moves the
  // character; only ordinary forward locomotion receives a gentle tailwind.
  private flowerWindStarted=-Infinity;
  get flowerWindAge(){return this.time-this.flowerWindStarted;}
  get flowerWindActive(){return this.flowerWindAge<FLOWER_WIND_SECONDS&&this.travelZone==='mainland';}
  get flowerWindNear(){return !this.air&&this.travelZone==='mainland'&&flowerWindNearby(this.x,this.y,this.z);}
  get canStartFlowerWind(){return this.flowerWindNear&&!this.flowerWindActive&&this.interactionFree&&!this.inCurrent&&!this.partyBlocked&&!this.windCacheActive;}
  get flowerWindBoost(){
    if(!this.flowerWindActive||this.air||this.inCurrent||!this.interactionFree)return 0;
    const d=this.direction();if(d.len<=.15)return 0;
    const strength=flowerWindStrength(this.x,this.z,d.angle);
    return strength>0&&!this.partyBlocked?strength*FLOWER_WIND_BOOST*flowerWindEnvelope(this.flowerWindAge):0;
  }
  startFlowerWind(){if(!this.canStartFlowerWind)return false;this.flowerWindStarted=this.time;return true;}
  private resetFlowerWind(){this.flowerWindStarted=-Infinity;}
  // Session-only coastal crossing. The stone may sink only after the
  // hold time AND departure from its safety radius. Never drop a player.
  private tideStoneStarted=-Infinity;
  private tideStoneSinking=Infinity;
  get tideStoneAge(){return this.time-this.tideStoneStarted;}
  get tideStoneSinkAge(){return Math.max(0,this.time-this.tideStoneSinking);}
  get tideStoneActive(){return Number.isFinite(this.tideStoneStarted)&&this.travelZone==='mainland';}
  get tideStoneHeight(){return this.tideStoneActive?tideStoneTop(this.tideStoneAge,this.tideStoneSinkAge):TIDE_STONE.rest;}
  get tideStoneReady(){return this.tideStoneActive&&this.tideStoneHeight>=TIDE_STONE.top-.002&&this.tideStoneSinking===Infinity;}
  get tideStoneNear(){return !this.air&&this.travelZone==='mainland'&&this.interactionFree&&!this.inCurrent&&!this.partyBlocked&&tideBankNearby(this.x,this.y,this.z);}
  get canRaiseTideStone(){return this.tideStoneNear&&!this.tideStoneActive&&this.hp>0&&!this.trialActive&&!this.combatTrialActive&&!this.windCacheActive;}
  raiseTideStone(){if(!this.canRaiseTideStone)return false;this.tideStoneStarted=this.time;this.tideStoneSinking=Infinity;return true;}
  private resetTideStone(){this.tideStoneStarted=-Infinity;this.tideStoneSinking=Infinity;}
  private updateTideStone(){
    if(!this.tideStoneActive)return;
    if(this.tideStoneSinking!==Infinity){
      if(this.tideStoneSinkAge>=TIDE_SINK)this.resetTideStone();
      return;
    }
    if(this.tideStoneAge>=TIDE_RISE+TIDE_HOLD&&Math.hypot(this.x-TIDE_STONE.x,this.z-TIDE_STONE.z)>TIDE_SAFETY)this.tideStoneSinking=this.time;
  }
  private surfaceAt(x:number,z:number,y:number){return Math.max(supportAt(x,z,y),this.tideStoneReady?tideStoneSupport(x,z,y,this.tideStoneHeight):-Infinity);}
  amberQuest:AmberQuest='hidden';
  get amberCampNear(){return !this.air&&this.travelZone==='mainland'&&this.x<-64&&amberCampNearby(this.x,this.y,this.z);}
  get amberSatchelNear(){return this.amberQuest==='seeking'&&!this.air&&this.travelZone==='mainland'&&this.x<-70&&amberSatchelNearby(this.x,this.y,this.z);}
  get canAmberAction(){return this.interactionFree&&!this.inCurrent&&!this.partyBlocked&&!this.trialActive&&!this.combatTrialActive&&(this.amberSatchelNear||this.amberCampNear&&(this.amberQuest==='offered'||this.amberQuest==='return'));}
  amberAction(){if(!this.canAmberAction)return false;this.amberQuest=this.amberSatchelNear?'return':this.amberQuest==='offered'?'seeking':'complete';return true;}
  eastLanterns:EastLanternProgress=validateEastLanterns(undefined);
  get eastLanternNear(){return !this.air&&this.travelZone==='mainland'&&this.x>=54&&this.x<=66?eastLanternNearby(this.x,this.y,this.z):-1;}
  get canLightEastLantern(){const i=this.eastLanternNear;return i>=0&&!(this.eastLanterns.lit&(1<<i))&&this.interactionFree&&!this.inCurrent&&!this.partyBlocked;}
  lightPathLantern(){
    if(!this.canLightEastLantern)return false;
    const before=this.eastLanterns,next=lightEastLantern(before,this.eastLanternNear);
    if(before===next)return false;
    this.eastLanterns=next;
    return true;
  }
  isletVanes=0;
  get isletVaneNear(){return !this.air&&this.travelZone==='islet'&&this.mainComplete?nearbyVane(this.x,this.y,this.z):-1;}
  get canTurnVane(){return this.isletVaneNear>=0&&this.isletVanes!==ISLET_VANES_SOLVED&&this.interactionFree&&!this.inCurrent&&!this.partyBlocked;}
  turnVane(){if(!this.canTurnVane)return false;this.isletVanes=rotateVane(this.isletVanes,this.isletVaneNear);return true;}
  windCacheProgress:WindCacheProgress='hidden';
  private windCacheUntil=-5;
  private windCacheCollectedAt=-5;
  get windCacheActive(){return this.time<this.windCacheUntil;}
  get windCacheRemaining(){return Math.max(0,Math.ceil(this.windCacheUntil-this.time));}
  get windCacheRewardedNow(){return this.time-this.windCacheCollectedAt<3.5;}
  get windCacheNear(){return !this.air&&this.travelZone==='mainland'&&windCacheStartNearby(this.x,this.y,this.z);}
  get windCacheArea(){return this.windCacheNear||this.windCacheRewardedNow||this.windCacheActive&&this.windCacheProgress!=='complete'&&Math.hypot(this.x-WIND_CACHE_LIFT.x,this.z-WIND_CACHE_LIFT.z)<10;}
  get canStartWindCache(){return this.windCacheNear&&!this.windCacheActive&&this.interactionFree&&!this.partyBlocked&&!this.trialActive&&!this.combatTrialActive;}
  startWindCache(){
    if(!this.canStartWindCache)return false;
    if(this.windCacheProgress==='hidden')this.windCacheProgress='discovered';
    this.windCacheUntil=this.time+WIND_CACHE_SECONDS;this.windCacheCollectedAt=-5;return true;
  }
  private resetWindCacheAir(){this.windCacheUntil=this.windCacheCollectedAt=-5;}
  private updateWindCache(){
    if(this.windCacheActive&&this.windCacheProgress!=='complete'&&this.air&&this.gliding&&windCacheRingOccupied(this.x,this.y,this.z)){
      this.windCacheProgress='complete';this.windCacheCollectedAt=this.time;
    }
  }
  northQuest:NorthQuest='offered';
  get northAvailable(){return this.observationQuest==='complete'&&this.observationMask===3;}
  get northMask(){return northObjectiveMask(this.currency,this.combatTrialCompleted);}
  get canTalkNorth(){return this.northAvailable&&this.observationNear&&this.interactionFree&&!this.combatTrialActive&&!this.trialActive&&(this.northQuest==='offered'||this.northQuest==='return');}
  talkNorth(){
    if(!this.canTalkNorth)return false;
    const next=acceptOrReturnNorth(this.northQuest,this.northAvailable,this.northMask);
    if(next===this.northQuest)return false;
    this.northQuest=next;return true;
  }
  private updateNorth(){
    if(this.northQuest==='seeking'||this.northQuest==='return')this.northQuest=validateNorthQuest(this.northQuest,this.northAvailable,this.northMask);
  }
  trialStatus:TrialStatus='idle';
  trialFailure:TrialFailure=null;
  trialCompleted=false;
  trialBestTenths=0;
  private trialNewRecord=false;
  get trialRecordNotice(){return this.trialStatus==='won'&&this.trialNewRecord&&this.time-this.trialEnded<3.5;}
  trialRewardedNow=false;
  trialNext=0;
  trialStarted=-5;
  trialEnded=-5;
  get trialActive(){return this.trialStatus==='running';}
  get trialNear(){return !this.air&&trialStartNearby(this.x,this.y,this.z);}
  get canStartTrial(){return !this.trialActive&&!this.combatTrialActive&&this.trialNear&&this.interactionFree;}
  get trialArea(){return this.trialActive||this.trialNear||this.trialStatus!=='idle'&&this.time-this.trialEnded<3.5;}
  get trialElapsed(){return this.trialStatus==='idle'?0:clamp((this.trialActive?this.time:this.trialEnded)-this.trialStarted,0,TRIAL_SECONDS);}
  get trialTimeLeft(){return Math.max(0,TRIAL_SECONDS-this.trialElapsed);}
  get trialRemaining(){return Math.ceil(this.trialTimeLeft);}
  startTrial(){if(!this.canStartTrial)return false;this.trialStatus='running';this.trialFailure=null;this.trialNext=0;this.trialStarted=this.time;this.trialEnded=-5;this.trialRewardedNow=false;this.trialNewRecord=false;return true;}
  cancelTrial(){return this.failTrial('cancel');}
  private failTrial(reason:TrialFailure){if(!this.trialActive)return false;this.trialStatus='failed';this.trialFailure=reason;this.trialEnded=this.time;this.trialRewardedNow=false;this.trialNewRecord=false;return true;}
  private updateTrial(){
    if(!this.trialActive)return;
    if(this.trialTimeLeft<=0){this.failTrial('time');return;}
    if(!trialGateOccupied(this.trialNext,this.x,this.y,this.z))return;
    this.trialNext++;
    if(this.trialNext>=TRIAL_COUNT){this.trialStatus='won';this.trialEnded=this.time;this.trialRewardedNow=!this.trialCompleted;this.trialCompleted=true;
      const best=updateTrialBest(this.trialBestTenths,this.trialElapsed);this.trialBestTenths=best.best;this.trialNewRecord=best.record;
    }
  }
  combatTrialStatus:CombatTrialStatus='idle';
  combatTrialFailure:CombatTrialFailure=null;
  combatTrialCompleted=false;
  combatTrialRewardedNow=false;
  combatTrialStage=0;
  combatTrialEnded=-5;
  private combatTrialNextAt=-5;
  get combatTrialActive(){return this.combatTrialStatus==='running';}
  get combatTrialNear(){return this.travelZone==='mainland'&&!this.air&&combatTrialStartNearby(this.x,this.y,this.z);}
  get combatTrialRemaining(){return this.enemies.filter(e=>e.hp>0&&e.trialWave!==undefined).length;}
  get combatTrialIntermission(){return this.combatTrialActive&&this.combatTrialNextAt>=0;}
  get combatTrialArea(){return this.combatTrialActive||this.combatTrialNear||this.combatTrialStatus!=='idle'&&this.time-this.combatTrialEnded<4.2;}
  get canStartCombatTrial(){
    // Any ordinary spirit close enough to enter the arena would spoil
    // this optional encounter. The sentry has a shorter fixed home leash.
    return !this.combatTrialActive&&!this.trialActive&&this.combatTrialNear&&this.interactionFree&&!this.partyBlocked&&
      !this.enemies.some(e=>e.hp>0&&e.trialWave===undefined&&Math.hypot(e.x-COMBAT_TRIAL.x,e.z-COMBAT_TRIAL.z)<COMBAT_TRIAL.r+(e.kind==='sentry'?SENTRY_DETECTION:12));
  }
  private clearCombatTrialEnemies(){
    this.enemies=this.enemies.filter(e=>e.trialWave===undefined);
    if(this.counterThreat?.trialWave!==undefined){this.counterThreat=undefined;this.counterUntil=-5;this.counterQueued=false;}
    if(this.heavyAim?.trialWave!==undefined)this.heavyAim=undefined;
  }
  private spawnCombatTrialWave(stage:number){
    this.clearCombatTrialEnemies();
    this.combatTrialStage=stage;this.combatTrialNextAt=-5;
    for(const [x,z] of COMBAT_TRIAL_WAVES[stage-1]){
      this.enemies.push({x,z,homeX:x,homeZ:z,hp:3,stun:0,windup:0,cooldown:.45,flash:-5,face:0,trialWave:stage});
    }
  }
  startCombatTrial(){
    if(!this.canStartCombatTrial)return false;
    this.combatTrialStatus='running';this.combatTrialFailure=null;this.combatTrialRewardedNow=false;this.combatTrialEnded=-5;
    this.spawnCombatTrialWave(1);return true;
  }
  cancelCombatTrial(){return this.failCombatTrial('cancel');}
  private failCombatTrial(reason:CombatTrialFailure){
    if(!this.combatTrialActive)return false;
    this.clearCombatTrialEnemies();this.combatTrialStatus='failed';this.combatTrialFailure=reason;
    this.combatTrialEnded=this.time;this.combatTrialNextAt=-5;this.combatTrialRewardedNow=false;return true;
  }
  private updateCombatTrial(){
    if(!this.combatTrialActive)return;
    if(this.travelZone!=='mainland'||!insideCombatTrial(this.x,this.z)){this.failCombatTrial('left');return;}
    if(this.combatTrialIntermission){
      // Never create a new wave underneath a still-travelling ultimate.
      if(this.time>=this.combatTrialNextAt&&this.ultimateLeft<=0)this.spawnCombatTrialWave(2);
      return;
    }
    if(this.combatTrialRemaining>0)return;
    this.clearCombatTrialEnemies();
    if(this.combatTrialStage===1){this.combatTrialNextAt=this.time+1.15;return;}
    this.combatTrialStatus='won';this.combatTrialEnded=this.time;this.combatTrialRewardedNow=!this.combatTrialCompleted;this.combatTrialCompleted=true;
  }
  puzzleMask=0;
  puzzleStarted:[number,number]=[-5,-5];
  puzzleFlashAt=-5;
  get puzzleNear(){return !this.air?nearbyPuzzleMechanism(this.x,this.y,this.z):-1;}
  get puzzleArea(){return Math.hypot(this.x-windPuzzle.x,this.z-windPuzzle.z)<=windPuzzle.r+1.4&&Math.abs(this.y-height(this.x,this.z))<3||this.time-this.puzzleFlashAt<2.2;}
  get canStartPuzzle(){const i=this.puzzleNear;return i>=0&&!(this.puzzleMask&(1<<i))&&this.interactionFree;}
  crystalUnlocked(i:number){return puzzleCrystalUnlocked(i,this.puzzleMask)&&travelCrystalUnlocked(i,this.mainComplete);}
  private activatePuzzle(i:number){if(i<0||i>=puzzleMechanisms.length||this.puzzleMask&(1<<i))return false;this.puzzleMask|=1<<i;this.puzzleStarted[i]=this.time;this.puzzleFlashAt=this.time;return true;}
  startPuzzle(){return this.canStartPuzzle&&this.activatePuzzle(this.puzzleNear);}
  mainComplete=false;
  stationActive=false;
  stationStarted=-5;
  get stationNear(){return !this.air&&Math.hypot(this.x-windStation.x,this.z-windStation.z)<=windStation.r&&Math.abs(this.y-height(this.x,this.z))<.5;}
  get canStartStation(){return this.stationNear&&!this.stationActive&&this.interactionFree;}
  private activateStation(){if(this.stationActive)return false;this.stationActive=true;this.stationStarted=this.time;this.mechanicQuest=mechanicProgress(this.mechanicQuest,true);return true;}
  startStation(){return this.canStartStation&&this.activateStation();}
  get mainCrystals(){return this.collected&MAIN_MASK;}
  get mainCount(){return mainCrystalCount(this.mainCrystals);}
  get mainReady(){return mainReady(this.mainCrystals);}
  get shrineNear(){return !this.air&&shrineNearby(this.x,this.y,this.z);}
  get canFinishMain(){return this.shrineNear&&this.mainReady&&!this.mainComplete&&this.interactionFree;}
  finishMain(){if(!this.canFinishMain)return false;this.mainComplete=true;return true;}
  private get interactionFree(){return (!this.riteActive||(this.rite.phase==='idle'&&!this.rite.yellowMoving))&&!this.paused&&this.ultimateLeft<=0&&this.attackLeft<=0&&this.skillLeft<=0&&this.heavyLeft<=0&&this.dashLeft<=0&&this.slideLeft<=0&&this.rollLeft<=0&&!this.plungeActive;}
  get coins(){return coinBalance(this.keeperQuest,this.currency,this.mechanicQuest,this.trialCompleted,{stage:this.observationQuest,mask:this.observationMask},this.combatTrialCompleted,this.northQuest,this.windCacheProgress,this.isletVanes,this.eastLanterns,this.amberQuest);}
  restoreProgress(progress:Progress){this.clearRiteTransient(true);this.dismissTrailHint();this.resetFlowerWind();this.resetTideStone();this.restoreKeeperQuest(progress.keeper);this.currency=progress.currency;const main=validateMain(progress.main);this.collected|=main.crystals|validateCollected(progress.collected);this.keeperQuest=questProgress(this.keeperQuest,this.collected);this.mainComplete=main.complete;if(!this.mainComplete)this.collected&=~travelCrystalBit;this.stationActive=progress.station===true;this.stationStarted=this.stationActive?this.time-5:-5;this.mechanicQuest=validateMechanic(progress.mechanic,this.stationActive);this.puzzleMask=validatePuzzle(progress.puzzle);this.puzzleStarted=[-5,-5];this.puzzleFlashAt=-5;if(this.puzzleMask!==PUZZLE_ALL)this.collected&=~puzzleRewardBit();this.trialCompleted=validateTrial(progress.trial);this.trialBestTenths=validateTrialBest(progress.trialBestTenths,this.trialCompleted);this.trialNewRecord=false;this.trialStatus='idle';this.trialNext=0;this.trialStarted=this.trialEnded=-5;this.trialFailure=null;this.trialRewardedNow=false;const observation=validateObservation(progress.observation);this.observationQuest=observation.stage;this.observationMask=observation.mask;this.clearCombatTrialEnemies();this.combatTrialCompleted=validateCombatTrial(progress.combatTrial);this.combatTrialStatus='idle';this.combatTrialFailure=null;this.combatTrialStage=0;this.combatTrialEnded=this.combatTrialNextAt=-5;this.combatTrialRewardedNow=false;this.northQuest=validateNorthQuest(progress.northQuest,this.northAvailable,this.northMask);this.isletVanes=validateVanes(progress.isletVanes,this.mainComplete);this.eastLanterns=validateEastLanterns(progress.eastLanterns);this.amberQuest=validateAmberQuest(progress.amberQuest);this.windCacheProgress=validateWindCache(progress.windCache);this.resetWindCacheAir();}
  private attackable(e:Enemy){return e.hp>0&&(!this.combatTrialActive||e.trialWave!==undefined);}
  private recordDefeat(e:Enemy){
    if(e.trialWave!==undefined)return; // Trial clears award only their one-time challenge reward.
    this.defeated++;
    this.currency=dropSpiritCoin(this.currency,spiritId(e.homeX,e.homeZ),e.x,e.z);
  }
  get keeperNear(){return !this.air&&keeperNearby(this.x,this.y,this.z);}
  get canTalk(){return this.keeperNear&&this.interactionFree&&interactKeeper(this.keeperQuest,this.collected)!==this.keeperQuest;}
  restoreKeeperQuest(quest:KeeperQuest){
    this.keeperQuest=quest;
    if(quest==='return'||quest==='complete')this.collected|=questCrystalBit;
  }
  talkKeeper(){
    if(!this.canTalk)return false;
    const next=interactKeeper(this.keeperQuest,this.collected);
    if(next===this.keeperQuest)return false;
    this.keeperQuest=next;return true;
  }
  flash = -5;
  keys = new Set<string>();
  hp = 5;
  hit = -5;
  invulnerable = 0;
  combo = 0;
  attackLeft = 0;
  lastAttack = -5;
  movementRecoverAt=-5;
  attackAngle = 0;
  attackMotion=0;
  attackDepth=0;
  attackSideAngle=0;
  attackQueued=false;
  private followUpUntil=-5;
  private bufferedDashAngle:number|undefined;
  private followUpAction:'normal'|'heavy'|'skill'|'ultimate'|'jump'|'dash'='normal';
  get queuedAction(){return this.followUpUntil>=this.time?this.followUpAction:this.heavyQueued?'heavy':this.attackQueued?'normal':null;}
  attackHit=false;
  attackOriginX=0;attackOriginZ=0;attackOriginY=0;
  private formation?:WindEvent;
  // A telegraph can be interrupted. Only a committed strike is retained
  // in the independent world event list.
  get windup(){return this.attackLeft>0&&!this.attackHit?this.formation:undefined;}
  defeated = 0;
  charge=0;
  ultimateLeft=0;
  ultimateHit=false;
  attackHeld=false;
  attackHoldAt=-5;
  heavyHoldSpent=false;
  heavyQueued=false;
  heavyLeft=0;
  heavyCooldown=0;
  heavyHit=false;
  heavyAngle=0;heavyDepth=0;
  private heavyAim?:Enemy;
  counterUntil=-5;counterQueued=false;counterMode=false;
  private counterThreat?:Enemy;
  skillLeft=0;
  skillCooldown=0;
  skillHit=false;
  skillX=0;skillY=0;skillZ=0;skillAngle=0;
  plungeActive=false;
  plungeElapsed=0;
  plungeStarted=-5;
  plungeAngle=0;
  plungeDepth=0;
  plungeReach=0;
  supportY=this.y;
  plungeLandAt=-5;
  fxEvents:WindEvent[]=[];
  private fxSerial=0;
  private emitFx(kind:WindEvent['kind'],angle=this.face,x=this.x,y=this.y,z=this.z,variant?:number,target?:[number,number,number]){
    this.releaseEvent({id:++this.fxSerial,kind,time:this.time,x,y,z,angle,combo:this.combo,variant,target});
  }
  private releaseEvent(event:WindEvent){
    this.fxEvents.push(event);
    if(this.fxEvents.length>64){
      // The visible trail buffer is bounded, but a still-active magical
      // sword and the origin of a cinematic attack also hold gameplay state.
      const protectedEvent=(e:WindEvent)=>(this.riteActive&&(e.rite?.type==='domain'&&this.rite.phase==='domain'||e.rite?.type==='prayer'&&this.rite.phase==='prayer'))||(e.kind==='shadow'&&this.time-e.time<9)||(e.kind==='ultimate'&&this.ultimateLeft>0)||(e.kind==='burst'&&this.time-e.time<2.4);
      let i=this.fxEvents.findIndex(e=>!protectedEvent(e)&&this.time-e.time>=effectLifetime(e));
      if(i<0)i=this.fxEvents.findIndex(e=>e.kind==='hit');
      if(i<0)i=this.fxEvents.findIndex(e=>!protectedEvent(e));
      if(i>=0)this.fxEvents.splice(i,1);
    }
  }
  // Six bits per variant: half-seconds remaining (0–18), plus
  // a flag if this sword is currently close enough to be recalled.
  shadowStatus(){
    let result=0;
    for(const e of this.fxEvents){
      if(e.kind!=='shadow'||this.time-e.time>=9)continue;
      const variant=e.variant??0,remaining=Math.min(18,Math.max(1,Math.ceil((9-this.time+e.time)*2)));
      if(variant<0||variant>2)continue;
      const state=remaining|(Math.hypot(e.x-this.x,e.z-this.z)<9.5?32:0);
      result=(result&~(63<<(variant*6)))|(state<<(variant*6));
    }
    return result;
  }
  enemies: Enemy[] = enemySpawns.map(([x,z],i) => ({x,z,homeX:x,homeZ:z,hp:3,stun:0,windup:0,cooldown:0,flash:-5,face:0,...(i===6?{kind:'sentry' as const}:{})}));

  clear() {
    this.riteDashCancel();this.rite.cancelIntroChoice();this.rite.cancelYellow();this.rite.clearBasic();
    this.keys.clear();
    this.stickX = this.stickY = 0;
    this.run = this.jumpHeld = this.gliding = false;this.gliderLatched=false;
    this.glideOpen=0;this.ledgeGraceUntil=-5;this.landingJumpUntil=-5;this.endSlide();this.endRoll();this.endWall();this.wallPushLeft=0;
    this.attackQueued=false;this.attackHeld=false;this.heavyQueued=false;this.heavyHoldSpent=false;this.counterQueued=false;this.followUpUntil=-5;
  }
  private lateSpecialRecovery(){
    return (this.skillLeft>0&&this.skillHit&&this.skillLeft<=.34)||
      (this.heavyLeft>0&&!this.counterMode&&this.heavyHit&&this.heavyLeft<=.34);
  }
  jump() {
    if(this.paused||this.ultimateLeft>0)return;
    if(this.air){
      const contact=this.touchingWall;
      if(!contact){
        if(!this.ledgeJumpReady){
          // Optional discrete presses work only during an eligible fall.
          // Ground jump, one wall kick, ledge grace and landing buffer keep
          // their existing priority; holding the key alone cannot latch it.
          if(this.gliderControl==='toggle'){
            if(this.gliderLatched){this.gliderLatched=false;this.gliding=false;return;}
            if(this.gliderReady){this.gliderLatched=true;return;}
          }
          // Buffer a new press just before an ordinary landing. At less than
          // half a metre the HUD already says Jump, not deploy glider.
          const gap=this.y-this.surfaceAt(this.x,this.z,this.y);
          if(this.landingJumpAllowed&&this.vy<0&&gap>=0&&gap<=.5&&gap<=-this.vy*.13+.5*19*.13*.13)
            this.landingJumpUntil=this.time+.13;
          return;
        }
        // A natural edge departure gets one tiny input grace window.
        // Consume it on the jump; it is not a double jump or wall boost.
        this.ledgeGraceUntil=-5;this.startGroundJump();return;
      }
      this.ledgeGraceUntil=-5;
      this.wallNormalAngle=contact.normal;this.wallPushAngle=contact.normal;
      this.endWall();this.wallBlocked=true;this.wallJumpUsed=true;this.wallJumpAt=this.time;this.wallPushLeft=WALL_JUMP_PUSH;
      this.followUpUntil=-5;this.gliderLatched=false;this.gliding=false;this.glideOpen=0;this.vy=WALL_JUMP_VY;
      this.jumpAt=this.time;this.jumpOrigin=[this.x,this.y,this.z];this.jumpFace=this.face;
      return;
    }
    if(this.skillLeft>0||this.heavyLeft>0){
      if(this.lateSpecialRecovery()){this.followUpAction='jump';this.followUpUntil=this.time+.38;}
      return;
    }
    // A ground jump after the diving impact must wait for the same
    // recovery boundary as a dash; otherwise vertical takeoff starts
    // while horizontal input is still frozen, hiding the landing pose.
    if(this.time-this.plungeLandAt<.25){this.followUpAction='jump';this.followUpUntil=this.time+.38;return;}
    this.startGroundJump();
  }
  private startGroundJump(){
    this.ledgeGraceUntil=-5;this.landingJumpUntil=-5;this.followUpUntil=-5;this.gliderLatched=false;this.endSlide();this.endRoll();
    this.air = true;
    this.vy = 8.8;
    this.jumpAt=this.time;
    this.jumpOrigin=[this.x,this.y,this.z];
    this.jumpFace=this.face;
  }
  direction() {
    const key = (a: string,b: string) => Number(this.keys.has(a) || this.keys.has(b));
    const dx = this.stickX + key('KeyD','ArrowRight') - key('KeyA','ArrowLeft');
    const dz = this.stickY + key('KeyS','ArrowDown') - key('KeyW','ArrowUp');
    return { angle: Math.atan2(dx,dz) - this.yaw, len: Math.hypot(dx,dz) };
  }
  private queueDash(){
    const d=this.direction();
    // A quick stick flick can end before recovery unlocks; keep its
    // world-space intent, unless the player supplies a newer live direction.
    this.bufferedDashAngle=d.len>.12?d.angle:undefined;
    this.followUpAction='dash';this.followUpUntil=this.time+.38;
  }
  dash(bufferedAngle?:number) {
    if (this.paused || this.ultimateLeft>0 || this.plungeActive || this.dashCooldown > 0 || (this.air && this.dashUsed)) return;
    if(this.skillLeft>0||this.heavyLeft>0){
      if(this.lateSpecialRecovery())this.queueDash();
      return;
    }
    // Landing briefly locks horizontal travel. Starting the .29-second
    // dash clock in that interval consumed nearly the whole dash in place.
    // Keep an intentional tap, then start the real dash (and its cooldown)
    // at the same landing recovery boundary as a buffered normal attack.
    if(this.time-this.plungeLandAt<.25){
      this.queueDash();
      return;
    }
    const d = this.direction();
    if(this.riteActive){this.rite.cancelYellow();this.rite.clearBasic();}
    this.endSlide();this.endRoll();this.endWall();
    this.dashAngle = d.len > .12 ? d.angle : bufferedAngle??this.face;
    this.attackLeft=0;this.attackQueued=false;this.heavyQueued=false;this.followUpUntil=-5;
    this.dashLeft = .29;
    this.gliderLatched=false;this.gliding=false;this.glideOpen=0;
    // A dodge is perfect only against a nearby enemy about to strike.
    // Trigger once on the dash input, not simply every dash through empty space.
    const threat=this.enemies.filter(e=>this.attackable(e)&&e.windup>0&&e.windup<=.22&&(e.kind==='sentry'?Math.hypot(e.x-this.x,e.z-this.z)<SENTRY_PULSE_RADIUS&&sentrySight(e.x,e.z,this.x,this.z):Math.hypot(e.x-this.x,e.z-this.z)<2.65)&&Math.abs(height(e.x,e.z)-this.y)<1.6)
      .sort((a,b)=>a.windup-b.windup||Math.hypot(a.x-this.x,a.z-this.z)-Math.hypot(b.x-this.x,b.z-this.z))[0];
    if(!this.riteActive&&threat&&!this.air&&this.invulnerable<=0){this.counterThreat=threat;this.counterUntil=this.time+1.25;this.emitFx('perfectdodge',this.dashAngle);}
    this.emitFx('dash',this.dashAngle);
    this.dashCooldown = .42;
    this.dashUsed = true;
    if (this.air) this.vy = Math.max(this.vy, .4);
  }
  pressAttack(){
    if(!this.attackHeld){this.attackHeld=true;this.attackHoldAt=this.time;this.heavyHoldSpent=false;}
    this.attack();
  }
  releaseAttack(){this.attackHeld=false;}
  private summonShadow(variant:number,angle:number,x:number,z:number,plane?:number){
    this.fxEvents=this.fxEvents.filter(e=>e.kind!=='shadow'||(e.variant??0)!==variant);
    const side=variant===1?1.18:variant===2?-1.18:0;
    const px=x+Math.cos(angle)*side,pz=z-Math.sin(angle)*side;
    if(radius(px,pz)<49||(eastRangeDry(px,pz)||northTerraceDry(px,pz)||westValleyDry(px,pz)||northMoorDry(px,pz))){x=px;z=pz;}
    let y=plane??height(x,z);
    // Seal supplies its already-captured plane. The other two residues
    // must also stay on a real top when the committed strike was made on
    // a high platform rather than appearing many metres below the fight.
    if(plane===undefined){
      const standing=platforms.find(p=>Math.abs(p.y-this.y)<.065&&Math.hypot(this.x-p.x,this.z-p.z)<p.r+.12);
      if(standing&&standing.y-y>2.6){
        const aimed=platforms.find(p=>p.y<=this.y+.065&&p.y>y&&Math.hypot(x-p.x,z-p.z)<p.r-.12)??standing;
        const dx=x-aimed.x,dz=z-aimed.z,d=Math.hypot(dx,dz),limit=aimed.r-.55;
        if(d>limit){x=aimed.x+dx*limit/d;z=aimed.z+dz*limit/d;}
        y=aimed.y;
      }
    }
    this.emitFx('shadow',angle,x,y,z,variant);
  }
  private queueDashCast(action:'heavy'|'skill'){
    // Ordinary ground dodges accept the same one-command follow-up slot.
    // Keep an earned perfect counter and the existing aerial restrictions.
    if(!this.air&&!this.counterQueued&&this.time>this.counterUntil){
      this.followUpAction=action;this.followUpUntil=this.time+.38;
    }
  }
  heavyAttack(){
    if(this.riteActive){this.riteSkill(0);return;}
    if(this.paused||this.heavyCooldown>0||this.heavyLeft>0||this.ultimateLeft>0||this.air||this.plungeActive)return;
    if(this.dashLeft>0){this.queueDashCast('heavy');return;}
    if(this.time-this.plungeLandAt<.25){this.followUpAction='heavy';this.followUpUntil=this.time+.38;return;}
    if(this.skillLeft>0){
      if(this.skillHit&&this.skillLeft<=.34){this.followUpAction='heavy';this.followUpUntil=this.time+.38;}
      return;
    }
    if(this.attackLeft>0){this.heavyQueued=true;return;}
    this.endSlide();this.endRoll();this.endWall();this.followUpUntil=-5;this.counterMode=false;this.heavyQueued=false;this.attackQueued=false;this.heavyCooldown=1.65;this.heavyLeft=1.05;this.heavyDepth=0;this.heavyHit=false;
    // A ground spirit directly beneath a floating platform is not an aim
    // target for a horizontal charged lunge. Keep the player's facing on
    // elevated supports when no reachable enemy exists. Ordinary slopes
    // retain the original targeting because the lunge can climb/descend.
    const elevated=this.y-height(this.x,this.z)>2.5;
    const target=this.enemies.filter(e=>this.attackable(e)&&Math.hypot(e.x-this.x,e.z-this.z)<6.6&&
      (!elevated||Math.abs(height(e.x,e.z)-this.y)<=2.5)).sort((a,b)=>Math.hypot(a.x-this.x,a.z-this.z)-Math.hypot(b.x-this.x,b.z-this.z))[0];
    this.heavyAim=target;
    this.heavyAngle=target?Math.atan2(target.x-this.x,target.z-this.z):this.face;
    this.face=this.heavyAngle;this.emitFx('heavy',this.face);
  }
  private startCounter(){
    if(this.time>this.counterUntil||this.air||this.heavyLeft>0||this.skillLeft>0||this.ultimateLeft>0)return;
    this.endSlide();this.endRoll();this.endWall();this.followUpUntil=-5;this.counterUntil=-5;this.counterQueued=false;this.counterMode=true;
    this.attackLeft=0;this.attackQueued=false;this.heavyQueued=false;this.heavyHoldSpent=true;
    this.heavyLeft=1.05;this.heavyDepth=0;this.heavyHit=false;this.heavyCooldown=Math.max(this.heavyCooldown,1.05);
    const reachable=this.enemies.filter(e=>this.attackable(e)&&Math.hypot(e.x-this.x,e.z-this.z)<8.7&&Math.abs(height(e.x,e.z)-this.y)<2.5)
      .sort((a,b)=>Math.hypot(a.x-this.x,a.z-this.z)-Math.hypot(b.x-this.x,b.z-this.z));
    // The response belongs to the threat actually evaded, not a random
    // bystander closer to the end of the dash. Fall back only if gone.
    const target=this.counterThreat&&reachable.includes(this.counterThreat)?this.counterThreat:reachable[0];
    this.counterThreat=target;
    this.heavyAngle=target?Math.atan2(target.x-this.x,target.z-this.z):this.face;
    this.face=this.heavyAngle;this.emitFx('counter',this.face);
  }
  private heavyImpact(){
    this.heavyHit=true;
    const a=this.heavyAngle,dx=Math.sin(a),dz=Math.cos(a);
    this.emitFx(this.counterMode?'counterstrike':'heavystrike',a);
    if(!this.counterMode&&!this.stationActive&&chargedWindHitsStation(this.x,this.y,this.z,a))this.activateStation();
    if(!this.counterMode)for(let i=0;i<puzzleMechanisms.length;i++)if(!(this.puzzleMask&(1<<i))&&chargedWindHitsPuzzle(this.x,this.y,this.z,a,i))this.activatePuzzle(i);
    let x=this.x+dx*3.1,z=this.z+dz*3.1;
    if(radius(x,z)>49&&!(eastRangeDry(x,z)||northTerraceDry(x,z)||westValleyDry(x,z)||northMoorDry(x,z))){x=this.x;z=this.z;}
    if(!this.counterMode)this.summonShadow(1,a,x,z);
    for(const e of this.enemies){
      const vx=e.x-this.x,vz=e.z-this.z,forward=vx*dx+vz*dz,cross=vx*dz-vz*dx;
      if(!this.attackable(e)||forward<-.6||forward>6.2||Math.abs(cross)>2.0||Math.abs(height(e.x,e.z)-this.y)>2.5)continue;
      e.hp=Math.max(0,e.hp-2);e.flash=this.time;e.stun=.48;e.windup=0;
      this.charge=Math.min(3,this.charge+1);this.emitFx('hit',a,e.x,height(e.x,e.z),e.z);
      if(!e.hp)this.recordDefeat(e);
    }
  }
  attack() {
    if(this.riteActive){this.riteAttack();return;}
    if(!this.paused&&this.time<=this.counterUntil&&!this.air&&this.heavyLeft<=0&&this.skillLeft<=0&&this.ultimateLeft<=0){
      if(this.dashLeft>0){this.counterQueued=true;return;}
      this.startCounter();return;
    }
    if (this.paused || this.ultimateLeft>0 || this.plungeActive) return;
    // The dash has a short committed travel window. A tap during it
    // should survive until locomotion unlocks, not require a second tap.
    // The perfect-dodge branch above still owns its dedicated counter;
    // the normal buffer is consumed once using the live ground/air state.
    if(this.dashLeft>0){
      this.followUpAction='normal';this.followUpUntil=this.time+.38;
      return;
    }
    // A deliberate tap in the final recovery window survives the special.
    // No cast is interrupted and no tap during its wind-up is retained.
    if(this.skillLeft>0||this.heavyLeft>0||this.time-this.plungeLandAt<.25){
      const lateSkill=this.skillLeft>0&&this.skillHit&&this.skillLeft<=.34;
      const lateHeavy=this.heavyLeft>0&&this.heavyHit&&this.heavyLeft<=.34;
      const landing=this.skillLeft<=0&&this.heavyLeft<=0&&this.time-this.plungeLandAt<.25;
      if(lateSkill||lateHeavy||landing){this.followUpAction='normal';this.followUpUntil=this.time+.38;}
      return;
    }
    this.endSlide();this.endRoll();this.endWall();this.followUpUntil=-5;
    if(this.attackLeft>0){this.attackQueued=true;return;}
    if(this.air && this.y-this.surfaceAt(this.x,this.z,this.y)>.65){
      this.plungeActive=true;this.plungeElapsed=0;this.plungeStarted=this.time;this.vy=0;this.jumpHeld=false;this.gliderLatched=false;this.gliding=false;this.glideOpen=0;this.attackQueued=false;
      // Commit to one short aerial line. Aim with the stick, otherwise
      // close the remaining gap to a nearby foe without homing afterwards.
      const d=this.direction();
      let nearest:Enemy|undefined,range=5.35;
      if(d.len<=.20){
        for(const e of this.enemies){
          const distance=Math.hypot(e.x-this.x,e.z-this.z);
          if(this.attackable(e)&&distance<range&&height(e.x,e.z)<=this.y+.45){
            nearest=e;range=distance;
          }
        }
      }
      const a=this.plungeAngle=d.len>.20?d.angle:nearest?Math.atan2(nearest.x-this.x,nearest.z-this.z):this.face;
      let reach=d.len>.20?2.36:nearest?clamp(range-.82,0,2.50):1.24;
      // Preserve precise platform landings when the player drops vertically.
      if(d.len<=.20){
        for(const p of platforms){
          if(this.y>=p.y&&Math.hypot(this.x-p.x,this.z-p.z)<p.r+.08){
            const margin=Math.max(0,p.r-.14-Math.hypot(this.x-p.x,this.z-p.z));
            reach=Math.min(reach,margin);
          }
        }
      }
      this.plungeDepth=0;this.plungeReach=reach;
      const x=this.x+Math.sin(a)*reach,z=this.z+Math.cos(a)*reach;
      this.emitFx('plungecharge',a,this.x,this.y,this.z,undefined,[x,this.supportY,z]);
      return;
    }
    this.startAttack();
  }
  private startAttack(){
    this.followUpUntil=-5;this.attackQueued=false;this.attackHit=false;
    this.attackOriginX=this.x;this.attackOriginY=this.y;this.attackOriginZ=this.z;
    const target = this.enemies.filter(e => this.attackable(e) && Math.hypot(e.x-this.x,e.z-this.z) < 4.2 && Math.abs(height(e.x,e.z)-this.y)<2.4)
      .sort((a,b)=>Math.hypot(a.x-this.x,a.z-this.z)-Math.hypot(b.x-this.x,b.z-this.z))[0];
    this.attackAngle = target ? Math.atan2(target.x-this.x,target.z-this.z) : this.face;
    this.combo = this.time - this.lastAttack < attackDuration(this.combo)+.40 ? this.combo % 4 + 1 : 1;
    this.lastAttack = this.time;
    this.attackMotion=0;
    this.attackDepth=0;
    this.attackSideAngle=Math.PI/2-this.yaw;
    this.attackLeft = attackDuration(this.combo);
    this.formation=undefined;
    if(this.combo>=3){
      // Capture the target once. Camera motion and the second dash must
      // not drag a suspended seal along with the character.
      const distance=this.combo===4?2.92:2.52;
      const x=target?.x??this.x+Math.sin(this.attackAngle)*distance;
      const z=target?.z??this.z+Math.cos(this.attackAngle)*distance;
      const y=Math.abs(this.y-height(this.x,this.z))<.8?height(x,z):this.y;
      this.formation={id:++this.fxSerial,kind:'slash',x,y,z,angle:Math.PI-this.yaw,
        time:this.lastAttack+this.attackLeft*attackImpactPhase(this.combo),combo:this.combo,
        preparedAt:prepareAt(this.combo,this.lastAttack)};
    }
  }
  private strikeImpact(){
    this.attackHit=true;
    const mark=this.formation;
    if(mark)this.releaseEvent({...mark,time:this.time});
    else this.emitFx('slash',this.attackAngle);
    if(this.combo===4){
      const a=this.attackAngle,x=mark?.x??this.x+Math.sin(a)*2.1,z=mark?.z??this.z+Math.cos(a)*2.1;
      const valid=radius(x,z)<49||(eastRangeDry(x,z)||northTerraceDry(x,z)||westValleyDry(x,z)||northMoorDry(x,z));
      this.summonShadow(2,a,valid?x:this.x,valid?z:this.z);
    }
    const range = this.combo === 4 ? 6.1 : this.combo === 3 ? 5.1 : 4.0;
    for (const e of this.enemies) {
      const dx=e.x-this.x,dz=e.z-this.z,dist=Math.hypot(dx,dz);
      const ox=e.x-this.attackOriginX,oz=e.z-this.attackOriginZ;
      // The visible swept arc covers both the wind-up origin and lunge trajectory.
      if(!this.attackable(e))continue;
      if(mark&&this.combo>=3){
        if(!formationContains(mark,e.x,height(e.x,e.z),e.z))continue;
      }else{
        if(Math.min(dist,Math.hypot(ox,oz))>range||Math.min(Math.abs(height(e.x,e.z)-this.y),Math.abs(height(e.x,e.z)-this.attackOriginY))>2.4)continue;
        if(this.combo<3&&Math.max(Math.cos(Math.atan2(dx,dz)-this.attackAngle),Math.cos(Math.atan2(ox,oz)-this.attackAngle))<-.1)continue;
      }
      e.hp=Math.max(0,e.hp-(this.combo>=3?2:1));
      this.charge=Math.min(3,this.charge+1);
      e.flash=this.time;
      this.emitFx('hit',this.attackAngle,e.x,height(e.x,e.z),e.z);
      e.stun=.38;
      e.windup=0;
      e.cooldown=.7;
      if (dist>.01) {
        const push=this.combo>=3?1.35:.55;
        const dest:[number,number]=[e.x+dx/dist*push,e.z+dz/dist*push];
        const [x,z]=enemyRecoil(e.x,e.z,...(e.kind==='sentry'?sentryLeash(e,...dest):e.trialWave!==undefined?limitCombatTrial(...dest):dest));
        if(x!==e.x||z!==e.z) {
          e.push={time:this.time,x:e.x,z:e.z};
          e.x=x;e.z=z;
        }
      }
      if (!e.hp) this.recordDefeat(e);
    }
  }
  skill(){
    if(this.riteActive){this.riteSkill(2);return;}
    if(this.paused||this.skillCooldown>0||this.skillLeft>0||this.ultimateLeft>0||this.plungeActive)return;
    if(this.dashLeft>0){this.queueDashCast('skill');return;}
    if(this.time-this.plungeLandAt<.25){this.followUpAction='skill';this.followUpUntil=this.time+.38;return;}
    if(this.heavyLeft>0){
      if(!this.counterMode&&this.heavyHit&&this.heavyLeft<=.34){this.followUpAction='skill';this.followUpUntil=this.time+.38;}
      return;
    }
    const target=this.enemies.filter(e=>this.attackable(e)&&Math.hypot(e.x-this.x,e.z-this.z)<8.7&&Math.abs(height(e.x,e.z)-this.y)<4)
      .sort((a,b)=>Math.hypot(a.x-this.x,a.z-this.z)-Math.hypot(b.x-this.x,b.z-this.z))[0];
    const a=target?Math.atan2(target.x-this.x,target.z-this.z):this.face;
    let x=target?.x??this.x+Math.sin(a)*3.8,z=target?.z??this.z+Math.cos(a)*3.8;
    if(radius(x,z)>49&&!(eastRangeDry(x,z)||northTerraceDry(x,z)||westValleyDry(x,z)||northMoorDry(x,z))){x=this.x;z=this.z;}
    // A ground enemy keeps its own terrain plane. Without an enemy, aim at
    // a reachable platform top rather than placing the Seal far below the hero.
    let y=height(x,z);
    if(!target){
      const aimed=platforms.find(p=>p.y<=this.y+.065&&p.y>y&&Math.hypot(x-p.x,z-p.z)<p.r-.12);
      if(aimed)y=aimed.y;
      else if(!this.air){
        const standing=platforms.find(p=>Math.abs(p.y-this.y)<.065&&Math.hypot(this.x-p.x,this.z-p.z)<p.r+.12);
        if(standing){
          const ox=x-standing.x,oz=z-standing.z,dist=Math.hypot(ox,oz),limit=standing.r-.55;
          if(dist>limit){x=standing.x+ox*limit/dist;z=standing.z+oz*limit/dist;}
          y=standing.y;
        }
      }
    }
    this.endSlide();this.endRoll();this.endWall();this.skillX=x;this.skillZ=z;this.skillY=y;this.skillAngle=a;
    this.followUpUntil=-5;this.skillCooldown=5.0;this.skillLeft=1.28;this.skillHit=false;
    this.attackLeft=0;this.attackQueued=false;this.heavyQueued=false;this.face=a;
    this.emitFx('skill',a,x,this.skillY,z);
  }
  private castSkillImpact(){
    this.skillHit=true;
    const {skillX:x,skillY:y,skillZ:z,skillAngle:a}=this;
    this.emitFx('skillburst',a,x,y,z);
    this.summonShadow(0,a,x,z,y);
    for(const e of this.enemies){
      if(!this.attackable(e)||Math.hypot(e.x-x,e.z-z)>3.7||Math.abs(height(e.x,e.z)-y)>2.6)continue;
      e.hp=Math.max(0,e.hp-2);e.flash=this.time;e.stun=.62;e.windup=0;
      this.charge=Math.min(3,this.charge+1);
      this.emitFx('hit',a,e.x,height(e.x,e.z),e.z);
      if(!e.hp)this.recordDefeat(e);
    }
  }
  ultimate(){
    if(this.riteActive){
      // A second press commits the current tier without bypassing the
      // last pick's recovery or consuming an already buffered selection.
      if(this.rite.phase==='domain'){
        const r=this.rite;
        if(!this.paused&&r.picks.length>0&&r.picks.length<3&&r.queuedChoice===null)
          r.until=Math.min(r.until,Math.max(this.time,r.next));
        return;
      }
      if(this.paused||this.charge<3||this.plungeActive||this.air)return;
      const target=this.riteTarget();if(!this.rite.begin(this.time,'domain',target.point,target.angle))return;this.face=target.angle;
      this.riteDashCancel();this.charge=0;this.riteEmit({type:'domain',strength:0},this.rite.origin);this.invulnerable=Math.max(this.invulnerable,8);return;
    }
    if(this.paused||this.charge<3||this.ultimateLeft>0||this.plungeActive)return;
    if(this.time-this.plungeLandAt<.25){this.followUpAction='ultimate';this.followUpUntil=this.time+.38;return;}
    if(this.skillLeft>0||this.heavyLeft>0){
      const lateSkill=this.skillLeft>0&&this.skillHit&&this.skillLeft<=.34;
      const lateHeavy=this.heavyLeft>0&&!this.counterMode&&this.heavyHit&&this.heavyLeft<=.34;
      if(lateSkill||lateHeavy){this.followUpAction='ultimate';this.followUpUntil=this.time+.38;}
      return;
    }
    this.endSlide();this.endRoll();this.endWall();this.followUpUntil=-5;this.charge=0;this.ultimateLeft=ULT_DURATION;this.ultimateHit=false;
    const d=this.direction();
    // The cinematic holds its actual height, so avoid automatic aim at
    // enemies far below elevated platforms or a high aerial cast.
    const elevated=this.y-height(this.x,this.z)>4;
    const target=this.enemies.filter(e=>this.attackable(e)&&Math.hypot(e.x-this.x,e.z-this.z)<19&&
      (!elevated||Math.abs(height(e.x,e.z)-this.y)<=4))
      .sort((a,b)=>Math.hypot(a.x-this.x,a.z-this.z)-Math.hypot(b.x-this.x,b.z-this.z))[0];
    const aim=d.len>.2?d.angle:target?Math.atan2(target.x-this.x,target.z-this.z):this.face;
    this.face=aim;
    // The entire shot is framed around a single world origin. In the air we
    // suspend the dive until control returns, including inside an updraft.
    this.gliding=false;this.glideOpen=0;this.vy=0;
    this.emitFx('ultimate',aim);
    this.attackLeft=0;this.attackQueued=false;this.heavyQueued=false;this.dashLeft=0;this.invulnerable=ULT_DURATION+.15;
  }
  // Resolve a spatial gesture as one vector, subdivided even on a 50 ms
  // update. A crossing dash cannot tunnel through a platform or a tree.
  private sweep(dx:number,dz:number){
    const distance=Math.hypot(dx,dz);
    if(distance<.00001)return;
    const steps=Math.ceil(distance/.12),a=Math.atan2(dx,dz);
    for(let i=0;i<steps;i++)this.move(a,distance,1/steps);
  }
  move(angle:number,speed:number,dt:number) {
    let x = this.x + Math.sin(angle)*speed*dt, z=this.z+Math.cos(angle)*speed*dt;
    for (const [a,b,r] of obstacles) {
      const dist=Math.hypot(x-a,z-b);
      if (dist<r+.32 && dist>0) { x=a+(x-a)*(r+.32)/dist; z=b+(z-b)*(r+.32)/dist; }
    }
    for (const p of platforms) {
      const dist=Math.hypot(x-p.x,z-p.z);
      // Prevent walking through the solid rim of a platform below its top.
      const bodyRadius=platformBodyRadius(p,this.y+1.5)+.3;
      if (dist<bodyRadius && dist>.001 && this.y<p.y-.12 && this.y+1.5>p.y-platformBodyDepth(p)) {
        x=p.x+(x-p.x)*bodyRadius/dist; z=p.z+(z-p.z)*bodyRadius/dist;
      }
    }
    [x,z]=wallCollision(this.x,this.z,x,z,this.y);
    // A narrow authored flight corridor and its island are the only
    // extension to the previous mainland boundary. The sea between them
    // has no artificial support, so walking (or exhausted flight) falls.
    const allowed=(a:number,b:number)=>travelBounds(this.travelZone,a,b);
    if (allowed(x,z)) { this.x=x;this.z=z; }
    else if(allowed(x,this.z)) this.x=x;
    else if(allowed(this.x,z)) this.z=z;
  }
  update(dt: number) {
    dt=clamp(dt,0,.05);
    if(this.paused){this.dismissTrailHint();return;}
    if(this.trailHintRead>=0&&this.trailHintRead!==this.trailHintNear)this.dismissTrailHint();
    this.time += dt;
    this.updateTideStone();
    this.riteTick();
    const yellowStep=this.riteActive&&this.rite.yellowMoving;
    if(yellowStep){
      const r=this.rite,depth=riteYellowDistance(this.time-r.yellowAt),step=Math.max(0,depth-r.yellowDepth);
      if(step>0)this.sweep(Math.sin(r.yellowAngle)*step,Math.cos(r.yellowAngle)*step);
      this.face=r.yellowAngle;r.yellowDepth=depth;
    }
    if(this.time>this.counterUntil&&!this.counterMode)this.counterThreat=undefined;
    this.fxEvents=this.fxEvents.filter(e=>this.time-e.time<12);
    const previousAttackLeft=this.attackLeft,wasAttacking=previousAttackLeft>0;
    this.skillCooldown=Math.max(0,this.skillCooldown-dt);
    this.heavyCooldown=Math.max(0,this.heavyCooldown-dt);
    if(!this.riteActive&&this.attackHeld&&!this.heavyHoldSpent&&this.time-this.attackHoldAt>.35&&!this.air&&this.heavyCooldown<=0){
      this.heavyHoldSpent=true;this.heavyAttack();
    }
    if(this.heavyLeft>0){
      this.heavyLeft=Math.max(0,this.heavyLeft-dt);
      const u=clamp(1-this.heavyLeft/1.05),want=(this.counterMode?3.9:2.2)*ease((u-(this.counterMode?.08:.24))/(this.counterMode?.33:.36));
      let shift=want-this.heavyDepth;
      const aim=this.counterMode?this.counterThreat:this.heavyAim;
      if(aim&&aim.hp>0&&this.enemies.includes(aim)){
        // A close target must not be left behind the forward hit test by
        // a charged or counter lunge. Preserve the clock and distant
        // travel, stopping just short within the committed lane.
        const dx=aim.x-this.x,dz=aim.z-this.z,sa=Math.sin(this.heavyAngle),ca=Math.cos(this.heavyAngle);
        const forward=dx*sa+dz*ca,side=Math.abs(dx*ca-dz*sa);
        if(side<2&&Math.abs(height(aim.x,aim.z)-this.y)<2.5)shift=Math.min(shift,Math.max(0,forward-(this.counterMode?.95:.60)));
      }
      if(shift>0&&dt>0)this.sweep(Math.sin(this.heavyAngle)*shift,Math.cos(this.heavyAngle)*shift);
      this.heavyDepth=want;
      if(!this.heavyHit&&u>=(this.counterMode?.41:.50))this.heavyImpact();
      if(this.heavyLeft<=0){this.counterMode=false;this.counterThreat=undefined;this.heavyAim=undefined;}
    }
    if(this.skillLeft>0){
      this.skillLeft=Math.max(0,this.skillLeft-dt);
      if(this.skillLeft<=.65&&!this.skillHit)this.castSkillImpact();
    }
    this.attackLeft=Math.max(0,this.attackLeft-dt);
    if(wasAttacking&&this.attackLeft===0&&this.dashLeft<=0)this.movementRecoverAt=this.time-Math.max(0,dt-previousAttackLeft);
    if(this.ultimateLeft>0){
      this.ultimateLeft=Math.max(0,this.ultimateLeft-dt);
      if(this.ultimateLeft<ULT_DURATION-ULT_IMPACT&&!this.ultimateHit){
        this.ultimateHit=true;
        const origin=[...this.fxEvents].reverse().find(e=>e.kind==='ultimate');
        if(origin)this.emitFx('burst',origin.angle,origin.x,origin.y,origin.z);else this.emitFx('burst');
        for(const e of this.enemies){
          const ox=e.x-(origin?.x??this.x),oz=e.z-(origin?.z??this.z),a=origin?.angle??this.face;
          const forward=ox*Math.sin(a)+oz*Math.cos(a),cross=ox*Math.cos(a)-oz*Math.sin(a);
          if(!this.attackable(e)||forward<-.8||forward>22||Math.abs(cross)>3.6||Math.abs(height(e.x,e.z)-this.y)>4)continue;
          e.hp=0;e.flash=this.time;this.emitFx('hit',this.face,e.x,height(e.x,e.z),e.z);this.recordDefeat(e);
        }
      }
    }
    this.dashLeft=Math.max(0,this.dashLeft-dt);
    if(this.counterQueued&&this.dashLeft<=0){this.counterQueued=false;this.startCounter();}
    this.dashCooldown=Math.max(0,this.dashCooldown-dt);
    this.slideCooldown=Math.max(0,this.slideCooldown-dt);
    this.rollCooldown=Math.max(0,this.rollCooldown-dt);
    this.invulnerable=Math.max(0,this.invulnerable-dt);
    const d=this.direction(), sprint=this.run||this.keys.has('ShiftLeft')||this.keys.has('ShiftRight');
    // Contact uses actual finite wall surfaces, with a normal local to
    // each face/rim. A neutral release can re-grip only the same surface.
    const supportedWall=()=>this.air&&this.stamina>0&&!this.inCurrent&&!this.wallJumpUsed&&this.interactionFree&&
      this.y>height(this.x,this.z)+.18?
      wallContact(this.x,this.y,this.z,this.wallRunning||this.wallReentryUntil>=this.time?this.wallSurfaceId:undefined):null;
    const checkWall=()=>{
      const c=supportedWall();
      const relative=c?d.angle-c.normal:0;
      // Ordinary forward jumps reach their natural apex before the
      // automatic sideways run takes over. Explicit side entry is immediate.
      // Directional entry removes only the automatic perpendicular fallback.
      // Explicit tangent input and already-established wall runs keep the
      // very same control, stamina and collision path in either mode.
      const fallback=this.wallRunning?this.wallDirection:this.wallRunControl==='auto'&&this.vy<=1?c?.fallback??0:0;
      const tangent=c?wallTangent(relative,d.len,fallback):0;
      return {c,tangent,away:d.len>.25&&Math.cos(relative)>.23};
    };
    const updateWallRelease=()=>{
      const {c,tangent,away}=checkWall();
      if(this.wallRunning&&(!c||!tangent))this.endWall(c&&!away?this.time+.13:-5);
      if(this.wallReentryUntil>=this.time&&(!c||away))this.endWall();
    };
    const tryWallEntry=()=>{
      const {c,tangent}=checkWall();
      if(!this.wallRunning&&(!this.wallBlocked||this.wallReentryUntil>=this.time)&&c&&tangent){
        const next=this.alignWall(c);if(!next)return;
        this.wallRunning=true;this.wallBlocked=false;this.wallReentryUntil=-5;
        this.wallSurfaceId=c.id;this.wallStarted=this.time;this.wallDirection=tangent;this.face=this.wallNormalAngle+tangent*Math.PI/2;
      }else if(this.wallRunning&&c&&tangent){this.wallDirection=tangent;this.wallNormalAngle=c.normal;}
    };
    updateWallRelease();tryWallEntry();
    const pushStep=Math.min(this.wallPushLeft,dt);
    if(pushStep>0){this.wallPushLeft-=pushStep;if(!this.interactionFree)this.wallPushLeft=0;}
    const pushing=pushStep>0&&this.interactionFree;
    const returnScale=attackReturnScale(this.attackLeft>0?-this.attackLeft:this.time-this.movementRecoverAt);
    const holdGlider=this.gliderControl==='toggle'?this.gliderLatched:this.jumpHeld||this.keys.has('Space');
    // Do not use the preceding frame's glide movement after release.
    const glideMovement=this.gliding&&holdGlider&&this.stamina>0;
    let speed=yellowStep||this.ultimateLeft>0||this.skillLeft>0||this.heavyLeft>0||this.plungeActive||this.time-this.plungeLandAt<.25?0:this.dashLeft>0?22:this.attackLeft>.06?0:clamp((d.len-.08)/.92)*(glideMovement?GLIDE_SPEED:sprint?9:5.25)*returnScale;
    if(speed>0&&this.flowerWindActive)speed*=1+this.flowerWindBoost;
    // Ground slide has a committed, decaying forward momentum, independent
    // of ordinary locomotion. Integrate the linear speed curve exactly for
    // this step and allow limited steering, never an instantaneous reversal.
    if(this.air||this.inCurrent||this.attackLeft>0||this.dashLeft>0||this.skillLeft>0||this.heavyLeft>0||this.ultimateLeft>0||this.plungeActive){this.endSlide();this.endRoll();}
    const sliding=this.slideLeft>0&&dt>0;
    if(sliding){
      const step=Math.min(this.slideLeft,dt),next=Math.max(0,this.slideLeft-step);
      if(d.len>.18){
        const diff=Math.atan2(Math.sin(d.angle-this.slideAngle),Math.cos(d.angle-this.slideAngle));
        this.slideAngle+=clamp(diff,-2.8*step,2.8*step);
      }
      const average=SLIDE_END_SPEED+(SLIDE_START_SPEED-SLIDE_END_SPEED)*(this.slideLeft+next)/(2*SLIDE_DURATION);
      speed=average*step/dt;
      this.slideLeft=next;
    }
    const rolling=this.rollLeft>0&&dt>0;
    if(rolling){
      const step=Math.min(this.rollLeft,dt),next=Math.max(0,this.rollLeft-step);
      speed=(ROLL_END_SPEED+(ROLL_START_SPEED-ROLL_END_SPEED)*(this.rollLeft+next)/(2*ROLL_DURATION))*step/dt;
      this.rollLeft=next;
    }
    const wallTravel=this.wallRunning?Math.min(dt,this.stamina/WALL_DRAIN):0;
    if(this.wallRunning&&dt>0)speed=WALL_SPEED*wallTravel/dt;
    else if(pushing&&dt>0)speed=WALL_JUMP_PUSH_SPEED*pushStep/dt;
    this.pace+=(speed-this.pace)*(1-Math.exp(-dt*14));
    this.stride+=dt*(4+this.pace*1.35);
    if(speed) {
      const angle=this.wallRunning?this.wallNormalAngle+this.wallDirection*Math.PI/2:pushing?this.wallPushAngle:rolling?this.rollAngle:sliding?this.slideAngle:this.dashLeft>0?this.dashAngle:d.angle;
      const oldX=this.x,oldZ=this.z;
      const diff=angle-this.face;
      if(this.wallRunning)this.face=angle;else if(this.attackLeft<=.1) this.face+=Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-dt*18));
      // Small substeps prevent tunnelling during the wind dash.
      const n=Math.max(1,Math.ceil(speed*dt/.17));
      for(let i=0;i<n;i++){
        if(!this.wallRunning){this.move(angle,speed,dt/n);continue;}
        const here=wallContact(this.x,this.y,this.z,this.wallSurfaceId);
        if(!here){this.endWall();break;}
        const room=(this.wallDirection>0?here.positiveRoom:here.negativeRoom)-.005;
        if(room<=.001){this.endWall();break;}
        const distance=Math.min(speed*dt/n,room);
        this.move(this.wallNormalAngle+this.wallDirection*Math.PI/2,distance,1);
        const c=wallContact(this.x,this.y,this.z,this.wallSurfaceId);
        if(!c||!this.alignWall(c)){this.endWall();break;}
        this.face=this.wallNormalAngle+this.wallDirection*Math.PI/2;
        // Leave the actual edge available for one input frame even on
        // narrow faces; the next continued movement will release.
        if(distance>=room-1e-6)break;
      }
      if(Math.hypot(this.x-oldX,this.z-oldZ)<speed*dt*.22){if(sliding)this.endSlide();if(rolling)this.endRoll();}
    }
    if(this.riteActive&&!this.coopTraining)this.rite.updateStride(this.time,this.face,d,dt,this.stride);
    if(wasAttacking && this.dashLeft<=0 && dt>0){
      const dur=attackDuration(this.combo), u=clamp(1-this.attackLeft/dur);
      const facing=this.attackAngle-this.face;this.face+=Math.atan2(Math.sin(facing),Math.cos(facing))*(1-Math.exp(-dt*13));
      const path=strokeMotion(this.combo,u);
      const lateral=path.lateral-this.attackMotion,forward=path.depth-this.attackDepth;
      this.sweep(lateral*Math.sin(this.attackSideAngle)+forward*Math.sin(this.attackAngle),
        lateral*Math.cos(this.attackSideAngle)+forward*Math.cos(this.attackAngle));
      this.attackMotion=path.lateral;this.attackDepth=path.depth;
      if(!this.attackHit&&u>=attackImpactPhase(this.combo))this.strikeImpact();
    }
    if(this.plungeActive){
      const a=this.plungeAngle,difference=a-this.face;
      this.face+=Math.atan2(Math.sin(difference),Math.cos(difference))*(1-Math.exp(-dt*17));
      const next=this.plungeReach*ease((this.plungeElapsed+dt-.025)/.321),step=next-this.plungeDepth;
      this.sweep(Math.sin(a)*step,Math.cos(a)*step);
      this.plungeDepth=next;
    }
    const floor=this.surfaceAt(this.x,this.z,this.y);
    this.supportY=floor;
    if(!this.air && this.y>floor+.12){
      this.air=true;
      // Only a regular walk/run off support, never a dash, attack, roll,
      // slide, wall push, or scripted aerial lift, qualifies.
      this.ledgeGraceUntil=this.interactionFree&&!wasAttacking&&!sliding&&!rolling&&!pushing&&!this.dashUsed&&!this.inCurrent&&this.time-this.hit>.3?this.time+LEDGE_JUMP_GRACE:-5;
    }
    if(!this.interactionFree||this.dashUsed)this.ledgeGraceUntil=-5;
    if(this.air){this.endSlide();this.endRoll();}
    const withinCurrent=(c:typeof stationLift)=>Math.hypot(c.x-this.x,c.z-this.z)<c.r && this.y>=c.base-.25 && this.y<c.top;
    this.inCurrent=currents.some(withinCurrent)||(this.travelZone==='mainland'&&TERRACE_CURRENTS.some(withinCurrent))||(this.stationActive&&withinCurrent(stationLift))||(this.windCacheActive&&withinCurrent(WIND_CACHE_LIFT));
    if(this.inCurrent){this.ledgeGraceUntil=-5;this.endSlide();this.endRoll();}
    if(wallTravel>0){this.stamina=Math.max(0,this.stamina-wallTravel*WALL_DRAIN);this.staminaUsedAt=this.time;if(this.stamina<1e-7){this.stamina=0;this.endWall();}}
    updateWallRelease();
    // Contact can be reached by this frame's ordinary jump movement; the
    // tangent begins immediately, without a second held-jump requirement.
    tryWallEntry();
    if(!this.landingJumpAllowed||!this.landingJumpPending)this.landingJumpUntil=-5;
    const canGlide=this.air&&!yellowStep&&!this.landingJumpPending&&!this.wallRunning&&this.stamina>0&&holdGlider&&this.dashLeft<=0&&this.attackLeft<=0&&this.skillLeft<=0&&this.heavyLeft<=0&&this.ultimateLeft<=0&&!this.plungeActive;
    if(this.ultimateLeft>0){
      this.gliding=false;this.vy=0;
    }else if(this.wallRunning){
      this.gliding=false;this.glideOpen=0;
      // Wind holds the side-on run near its entry height, with a small
      // descent. It cannot provide any positive vertical velocity.
      this.vy=-WALL_DROP;
      if(wallTravel===0&&dt>0){this.stamina=Math.max(0,this.stamina-dt*WALL_DRAIN);this.staminaUsedAt=this.time;if(this.stamina<1e-7){this.stamina=0;this.endWall();}}
    }else if(this.plungeActive){
      this.gliding=false;this.plungeElapsed+=dt;
      // Suspend briefly to make the dive readable, then accelerate continuously.
      if(this.plungeElapsed<.18)this.vy=.30*Math.sin(this.plungeElapsed/.18*Math.PI);
      else this.vy=Math.max(-30,-4-(this.plungeElapsed-.18)*92);
    }
    else if(this.inCurrent) {
      this.gliding=canGlide&&this.gliding;
      this.air=true;
      this.vy=Math.min(8.5,Math.max(this.vy,0)+27*dt);
      this.dashUsed=false;
    } else {
      this.gliding=canGlide&&this.vy<0;
      this.vy-= (this.gliding?3.7:19)*dt;
      if(this.gliding) this.vy=Math.max(this.vy,-GLIDE_FALL_SPEED);
    }
    if(this.dashLeft>0 && this.air) this.vy=Math.max(this.vy,-.65);
    this.y+=this.vy*dt;
    // The sea is rendered at y=0. Check actual water contact, not merely
    // being above the shoreline; a high glide remains controllable.
    if(radius(this.x,this.z)>46&&floor<=.12&&(this.y<=.12||!this.air)){this.recoverShore();return;}
    if(!this.air || (this.vy<=0 && this.y<=floor)){
      if(this.air && this.vy < -.5){this.landAt=this.time;this.landStrength=clamp(-this.vy/9);}
      this.air=false;this.ledgeGraceUntil=-5;this.endWall();this.wallBlocked=false;this.wallJumpUsed=false;this.wallPushLeft=0;this.y=floor;this.vy=0;this.dashUsed=false;this.gliding=false;
      if(this.plungeActive){
        this.plungeActive=false;this.plungeLandAt=this.time;
        this.emitFx('plunge',this.plungeAngle);
        const shadows=this.fxEvents.filter(e=>e.kind==='shadow'&&this.time-e.time<9&&Math.hypot(e.x-this.x,e.z-this.z)<9.5);
        this.fxEvents=this.fxEvents.filter(e=>e.kind!=='plungecharge');
        if(shadows.length){
          this.fxEvents=this.fxEvents.filter(e=>!shadows.includes(e));
          for(const s of shadows)this.releaseEvent({id:++this.fxSerial,kind:'recall',time:this.time,
            x:s.x,y:s.y,z:s.z,angle:Math.atan2(this.x-s.x,this.z-s.z),combo:this.combo,
            variant:s.variant,target:[this.x,this.y,this.z],shadowOrigin:{time:s.time,angle:s.angle}});
          this.emitFx('recallburst',this.face,this.x,this.y,this.z,shadows.length);
        }
        for(const e of this.enemies){
          if(!this.attackable(e)||Math.hypot(e.x-this.x,e.z-this.z)>4.4||Math.abs(height(e.x,e.z)-this.y)>2)continue;
          e.hp=Math.max(0,e.hp-2-Math.min(3,shadows.length));e.flash=this.time;e.stun=.38;e.windup=0;
          this.charge=Math.min(3,this.charge+1);
          this.emitFx('hit',this.face,e.x,height(e.x,e.z),e.z);
          if(!e.hp)this.recordDefeat(e);
        }
      }
    }

    if(this.gliding){
      this.stamina=Math.max(0,this.stamina-GLIDE_DRAIN*dt);this.staminaUsedAt=this.time;
      if(this.stamina===0)this.gliding=false;
    }else if(!this.air&&this.time-this.staminaUsedAt>=STAMINA_RECOVERY_DELAY){
      this.stamina=Math.min(STAMINA_MAX,this.stamina+STAMINA_REGEN*dt);
    }
    // A landing, exhausted stamina, wall grip, current interruption or
    // combat folds an explicitly toggled sail. Never reopen it unexpectedly
    // after that interruption; another deliberate eligible press is needed.
    if(!this.gliding)this.gliderLatched=false;
    this.glideOpen=clamp(this.glideOpen+(this.gliding?9:-11)*dt);
    // In a LAN training room only the host owns progression. The local
    // Game is movement/rendering, not an unsynchronized solo quest ledger.
    if(!this.coopTraining){
      this.updateWindCache();
      if(!this.air&&!this.inCurrent&&this.travelZone==='mainland'){this.eastLanterns=discoverEastLanterns(this.eastLanterns,this.x,this.y,this.z);if(this.x<-63)this.amberQuest=discoverAmberCamp(this.amberQuest,this.x,this.y,this.z);}
    }
    if(this.dashLeft>0||this.plungeActive||this.attackLeft>0||this.skillLeft>0||this.heavyLeft>0||this.ultimateLeft>0)this.glideOpen=0;
    if(!this.coopTraining){
      crystalPositions.forEach((p,i)=>{
        if(this.crystalUnlocked(i)&&(i!==travelCrystalIndex||this.travelZone==='islet')&&!(this.collected&(1<<i)) && Math.hypot(this.x-p.x,this.z-p.z)<1.17 && Math.abs(this.y+1-p.y)<1.3) {
          this.collected|=1<<i;this.flash=this.time;
        }
      });
      this.keeperQuest=questProgress(this.keeperQuest,this.collected);
      this.mechanicQuest=mechanicProgress(this.mechanicQuest,this.stationActive);
      this.currency=collectCoins(this.currency,this.x,this.y,this.z);
      this.updateCombatTrial();this.updateNorth();
    }
    for(const e of this.enemies) {
      if(e.hp<=0 || this.ultimateLeft>0 && ULT_DURATION-this.ultimateLeft>=3.40 && ULT_DURATION-this.ultimateLeft<ULT_IMPACT) continue;
      e.cooldown=Math.max(0,e.cooldown-dt);
      e.stun=Math.max(0,e.stun-dt);
      if(e.stun>0) continue;
      const dx=this.x-e.x,dz=this.z-e.z,dist=Math.hypot(dx,dz);
      // During an optional trial, ordinary spirits keep their original
      // return-home behavior instead of treating its participant as a
      // chase/strike target. Existing cooldown and windup clocks still run.
      const near=(!this.combatTrialActive||e.trialWave!==undefined)&&Math.abs(this.y-height(e.x,e.z))<1.6;
      if(e.kind==='sentry'){
        if(e.windup>0){
          e.windup=Math.max(0,e.windup-dt);
          if(e.windup<=0){
            e.pulseAt=this.time;e.pulseX=e.x;e.pulseZ=e.z;e.cooldown=1.65;
            if(dist<SENTRY_PULSE_RADIUS&&near&&sentrySight(e.x,e.z,this.x,this.z)&&this.invulnerable<=0&&this.dashLeft<=0){
              this.endSlide();this.endRoll();this.endWall();this.ledgeGraceUntil=-5;this.landingJumpUntil=-5;this.takeEnemyDamage();this.hit=this.time;this.invulnerable=1.1;this.followUpUntil=-5;
              if(this.hp<=0){this.respawn();break;}
            }
          }
        }else if(dist<SENTRY_DETECTION&&Math.hypot(this.x-e.homeX,this.z-e.homeZ)<SENTRY_DETECTION&&near){
          const wanted=Math.atan2(dx,dz);e.face+=Math.atan2(Math.sin(wanted-e.face),Math.cos(wanted-e.face))*(1-Math.exp(-dt*8));
          if(dist<SENTRY_REACH&&e.cooldown<=0&&sentrySight(e.x,e.z,this.x,this.z))e.windup=SENTRY_WINDUP;
          else if(dist>3){
            const s=Math.min(dist-2.95,SENTRY_SPEED*dt);
            const [x,z]=enemyRecoil(e.x,e.z,...sentryLeash(e,e.x+dx/dist*s,e.z+dz/dist*s));e.x=x;e.z=z;
          }
        }else{
          const dx=e.homeX-e.x,dz=e.homeZ-e.z,d=Math.hypot(dx,dz);
          if(d>.15){
            const s=Math.min(d,SENTRY_SPEED*dt),[x,z]=enemyRecoil(e.x,e.z,e.x+dx/d*s,e.z+dz/d*s);e.x=x;e.z=z;
          }
        }
        continue;
      }
      if(e.windup>0) {
        e.windup-=dt;
        if(e.windup<=0){
          if(dist<2.1 && near && wallBlockFraction(e.x,e.z,this.x,this.z,0)===1 && this.invulnerable<=0 && this.dashLeft<=0){
            this.endSlide();this.endRoll();this.endWall();this.ledgeGraceUntil=-5;this.landingJumpUntil=-5;this.takeEnemyDamage();this.hit=this.time;this.invulnerable=1.1;this.followUpUntil=-5;
            if(this.hp<=0){this.respawn();break;}
          }
          e.cooldown=1.35;
        }
      } else if(dist<12 && near){
        const wanted=Math.atan2(dx,dz);e.face+=Math.atan2(Math.sin(wanted-e.face),Math.cos(wanted-e.face))*(1-Math.exp(-dt*12));
        if(dist<1.65 && e.cooldown<=0 && wallBlockFraction(e.x,e.z,this.x,this.z,0)===1) e.windup=.58;
        else if(dist>1.3) {
          const s=Math.min(dist-1.25,2.7*dt);
          const x=e.x+dx/dist*s,z=e.z+dz/dist*s;
          if((radius(x,z)<48||(eastRangeDry(x,z)||northTerraceDry(x,z)||westValleyDry(x,z)||northMoorDry(x,z))) && !obstacles.some(([a,b,r])=>Math.hypot(x-a,z-b)<r+.4)) {const f=wallBlockFraction(e.x,e.z,x,z);e.x+=(x-e.x)*f;e.z+=(z-e.z)*f;}
        }
      } else {
        const dx=e.homeX-e.x,dz=e.homeZ-e.z,d=Math.hypot(dx,dz);
        if(d>.15){const sx=dx/d*Math.min(d,2*dt),sz=dz/d*Math.min(d,2*dt),f=wallBlockFraction(e.x,e.z,e.x+sx,e.z+sz);e.x+=sx*f;e.z+=sz*f;}
      }
    }
    this.rememberShore();
    if(!this.coopTraining)this.updateTrial();
    const chainWindow=this.attackHit&&this.time-this.lastAttack>=attackChainAt(this.combo);
    // A deliberately queued heavy strike can enter the same safe
    // follow-through window as a normal combo. Never cut the hit or
    // consume an early transition when the heavy cannot actually begin.
    const canHeavyChain=chainWindow&&this.heavyQueued&&this.heavyCooldown<=0&&
      !this.air&&!this.plungeActive&&this.skillLeft<=0&&this.heavyLeft<=0;
    const canChain=canHeavyChain||chainWindow&&this.attackQueued&&!this.heavyQueued;
    if(wasAttacking&&(this.attackLeft<=0||canChain)&&this.ultimateLeft<=0&&this.dashLeft<=0){
      if(this.heavyQueued){
        if(canHeavyChain)this.attackLeft=0;
        this.heavyQueued=false;this.heavyAttack();
      }
      else if(this.attackQueued){
        // A queued normal input must choose the same move as a fresh tap
        // at the actual chain boundary. After a jump during follow-through,
        // this is an aerial plunge, not a second ground swing in mid-air.
        // Preserve the committed hit and ordinary grounded chain timing.
        if(this.air&&this.y-this.surfaceAt(this.x,this.z,this.y)>.65){
          this.attackLeft=0;this.attackQueued=false;this.attack();
        }else this.startAttack();
      }
    }
    if(this.landingJumpPending&&!this.air&&this.landingJumpAllowed&&this.followUpUntil<this.time){
      this.startGroundJump();
    }
    if(this.followUpUntil>=0){
      if(this.time>this.followUpUntil)this.followUpUntil=-5;
      else if(this.skillLeft<=0&&this.heavyLeft<=0&&this.ultimateLeft<=0&&this.dashLeft<=0&&
        !this.plungeActive&&this.time-this.plungeLandAt>=.25&&this.attackLeft<=0){
        const next=this.followUpAction;
        this.followUpUntil=-5;
        // The last valid deliberate tap wins. Re-check the actual
        // ability's own cooldown and movement constraints at execution.
        if(next==='heavy')this.heavyAttack();
        else if(next==='skill')this.skill();
        else if(next==='ultimate')this.ultimate();
        else if(next==='jump')this.jump();
        else if(next==='dash')this.dash(this.bufferedDashAngle);
        else this.attack();
      }
    }
    if(this.trailHintRead>=0&&this.trailHintRead!==this.trailHintNear)this.dismissTrailHint();
  }
  respawn(){
    this.routeEpoch++;
    this.dismissTrailHint();this.resetFlowerWind();this.resetTideStone();this.failTrial('death');this.failCombatTrial('death');this.resetWindCacheAir();this.travelZone='mainland';this.travelArrivalAt=-5;
    this.x=0;this.z=startZ;this.y=height(0,startZ);this.vy=0;this.air=false;this.gliding=false;
    this.safeShore=[this.x,this.y,this.z];this.safeSince=-1;this.shoreRecoveryAt=-5;
    this.rite.reset();this.hp=5;this.stamina=STAMINA_MAX;this.staminaUsedAt=-5;this.glideOpen=0;this.fxEvents=[];this.movementRecoverAt=this.time-5;this.landAt=-5;this.jumpAt=-5;this.dashLeft=0;this.dashUsed=false;this.attackLeft=0;this.attackQueued=false;this.ultimateLeft=0;this.plungeActive=false;this.plungeElapsed=0;this.plungeStarted=-5;this.plungeLandAt=-5;this.plungeDepth=0;this.plungeReach=0;this.supportY=this.y;this.skillLeft=0;this.skillCooldown=0;this.skillHit=false;this.heavyLeft=0;this.heavyCooldown=0;this.heavyQueued=false;this.attackHeld=false;this.counterUntil=-5;this.counterQueued=false;this.counterMode=false;this.counterThreat=undefined;this.heavyAim=undefined;this.invulnerable=2;
    this.clear();this.wallBlocked=false;this.wallStarted=-5;this.wallJumpUsed=false;this.wallJumpAt=-5;this.wallPushLeft=0;this.slideCooldown=0;this.slideStarted=-5;this.rollCooldown=0;this.rollStarted=-5;
    this.enemies.forEach(e=>{e.x=e.homeX;e.z=e.homeZ;e.windup=0;e.stun=0;e.cooldown=1;if(e.kind==='sentry'){e.pulseAt=undefined;e.pulseX=undefined;e.pulseZ=undefined;}});
  }
}
