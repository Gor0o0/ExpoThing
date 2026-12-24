import { TRAVEL_COOLDOWN,travelGateNearby,travelArrival,travelBounds,travelDryGround,travelCrystalUnlocked,travelCrystalIndex,travelCrystalBit,type TravelZone } from './travel';
import { validateObservation,leiaNearby,observationPostNearby,acceptOrReturnObservation,observePost,type ObservationQuest } from './observation';
import { TRIAL_COUNT,TRIAL_SECONDS,validateTrial,trialStartNearby,trialGateOccupied,type TrialStatus,type TrialFailure } from './traversal-trial';
import { PUZZLE_ALL,validatePuzzle,puzzleRewardBit,puzzleCrystalUnlocked,nearbyPuzzleMechanism,chargedWindHitsPuzzle } from './wind-puzzle';
import { chargedWindHitsStation } from './station-strike';
import { mechanicNearby, mechanicProgress, talkMechanic, validateMechanic, type MechanicQuest } from './mechanic';
import { MAIN_MASK, mainCrystalCount, mainReady, shrineNearby, validateMain } from './objective';
import { crystalPositions, currents, enemySpawns, height, obstacles, platforms, radius, startZ, windRuin, windStation, stationLift, platformBodyDepth, platformBodyRadius, windPuzzle, puzzleMechanisms } from './island';
import { clamp, type Point } from './mesh';
import { attackDuration, attackImpactPhase, attackReturnScale, attackChainAt, strokeMotion, ULT_DURATION, ULT_IMPACT } from './animation';
import { effectLifetime, type WindEvent } from './effects';
import { prepareAt } from './duel';
import { keeperNearby, questProgress, interactKeeper, questCrystalBit, type KeeperQuest } from './quest';
import { freshCurrency, coinBalance, collectCoins, spiritId, dropSpiritCoin, validateCollected, type Progress } from './currency';
import { WALL_SPEED, WALL_DRAIN, WALL_DROP, WALL_JUMP_VY, WALL_JUMP_PUSH, WALL_JUMP_PUSH_SPEED, wallFaceZ, wallTangent, wallCollision, wallContact, wallTop, wallBlockFraction } from './wall-run';
import { defaultFormation,validateFormation,isHero,type HeroId,type Formation,type PartyBlocked } from './party';
import { STAMINA_MAX, GLIDE_DRAIN, STAMINA_REGEN, STAMINA_RECOVERY_DELAY, GLIDE_SPEED, GLIDE_FALL_SPEED } from './glider';

const ease=(t:number)=>{const u=clamp(t);return u*u*(3-2*u);};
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
  if(radius(tx,tz)>=48)return [x,z];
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
export type Enemy = { x: number; z: number; homeX: number; homeZ: number; hp: number; stun: number; windup: number; cooldown: number; flash: number; face: number; push?: {time:number;x:number;z:number}; kind?:'sentry'; pulseAt?:number; pulseX?:number; pulseZ?:number };
export class Game {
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
  wallRunning=false;
  wallStarted=-5;
  wallBlocked=false;
  wallDirection=1;
  wallJumpUsed=false;
  wallJumpAt=-5;
  private wallPushLeft=0;
  get wallJumpReady(){return this.air&&!this.wallJumpUsed&&!this.inCurrent&&this.interactionFree&&
    this.y>height(this.x,this.z)+.18&&this.y<windRuin.topY-.065&&wallContact(this.x,this.y,this.z);}
  get wallHint(){return !this.air&&this.x>=windRuin.minX&&this.x<=windRuin.maxX&&this.z>=windRuin.maxZ&&this.z<=windRuin.maxZ+2.6&&this.y<windRuin.topY-.1;}
  get wallBlend(){return this.wallRunning?ease((this.time-this.wallStarted)/.12):0;}
  private endWall(){if(this.wallRunning){this.wallRunning=false;this.wallBlocked=true;}}
  glideOpen = 0;
  stamina = STAMINA_MAX;
  private staminaUsedAt=-5;
  get staminaPercent(){return Math.round(this.stamina/STAMINA_MAX*100);}
  inCurrent = false;
  travelZone:TravelZone='mainland';
  travelCount=0;
  travelArrivalAt=-5;
  get travelNear(){return !this.air&&travelGateNearby(this.travelZone,this.x,this.y,this.z);}
  get travelNotice(){return this.time-this.travelArrivalAt<2.1;}
  get travelBlocked(){
    if(this.travelZone==='mainland'&&!this.mainComplete)return 'locked';
    if(this.time-this.travelArrivalAt<TRAVEL_COOLDOWN)return 'cooldown';
    if(this.trialActive)return 'trial';
    if(!this.interactionFree||this.air||this.inCurrent)return 'busy';
    if(this.time-this.hit<1.1||this.enemies.some(e=>e.hp>0&&Math.abs(height(e.x,e.z)-this.y)<1.8&&Math.hypot(e.x-this.x,e.z-this.z)<(e.windup>0?4.8:3.2)))return 'combat';
    return null;
  }
  get canTravel(){return this.travelNear&&this.travelBlocked===null;}
  travel(){
    if(!this.canTravel)return false;
    const zone:TravelZone=this.travelZone==='mainland'?'islet':'mainland',arrival=travelArrival(zone);
    this.travelZone=zone;this.x=arrival.x;this.z=arrival.z;this.y=arrival.y;this.supportY=this.y;
    // Transfer is not a death, healing, cooldown reset or save. Only
    // locomotion/queued input is cleared; world-space effects, enemies,
    // resources, and committed cooldowns continue normally.
    this.clear();this.vy=0;this.pace=0;this.air=false;this.inCurrent=false;this.wallBlocked=false;this.wallStarted=-5;this.wallJumpUsed=false;this.wallJumpAt=-5;
    this.dashUsed=false;this.landAt=-5;this.jumpAt=-5;this.jumpOrigin=[this.x,this.y,this.z];this.face=0;this.jumpFace=this.face;this.combo=0;this.lastAttack=-5;this.movementRecoverAt=this.time-5;
    this.counterUntil=-5;this.counterThreat=undefined;this.counterMode=false;this.heavyAim=undefined;this.formation=undefined;
    this.safeShore=[this.x,this.y,this.z];this.safeSince=-1;this.shoreRecoveryAt=-5;this.travelArrivalAt=this.time;this.travelCount++;
    return true;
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
    if([...currents,...(this.stationActive?[stationLift]:[])].some(c=>Math.hypot(x-c.x,z-c.z)<c.r+.6&&y>=c.base-.35&&y<c.top))return false;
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
    this.failTrial('fall');
    const [x,y,z]=this.safeShore;
    const safe=this.shoreSafe(x,y,z),fallback=this.travelZone==='islet'?travelArrival('islet'):{x:0,z:startZ},sx=safe?x:fallback.x,sz=safe?z:fallback.z;
    this.x=sx;this.z=sz;this.y=height(sx,sz);this.supportY=this.y;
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
  hero = 0;
  party:readonly HeroId[]=defaultFormation().members;
  partyPauseBlock:PartyBlocked=null;
  get formationParty():Formation{return {members:this.party,active:isHero(this.hero)&&this.party.includes(this.hero)?this.hero:this.party[0]};}
  restoreParty(formation:unknown){const v=validateFormation(formation);this.party=v.members;this.hero=v.active;}
  get nextHero(){return this.party.length===2?this.party.find(id=>id!==this.hero):undefined;}
  get partyBlocked():PartyBlocked{
    if(this.paused&&this.partyPauseBlock)return this.partyPauseBlock;
    if(this.ultimateLeft>0||this.attackLeft>0||this.skillLeft>0||this.heavyLeft>0||this.plungeActive||
      this.time-this.hit<3||this.time-this.lastAttack<2||this.enemies.some(e=>e.hp>0&&Math.abs(height(e.x,e.z)-this.y)<2.4&&Math.hypot(e.x-this.x,e.z-this.z)<(e.windup>0?7.5:6.5)))return 'combat';
    if(this.air||this.inCurrent||this.wallRunning||this.gliding||this.dashLeft>0||this.slideLeft>0||this.rollLeft>0||this.trialActive||this.shoreRecoveryNotice||this.time-this.travelArrivalAt<.5)return 'movement';
    return null;
  }
  switchHero(){
    const next=this.nextHero;
    if(this.paused||this.ultimateLeft>0||next===undefined)return false;
    this.hero=next;return true;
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
    if(!isHero(this.hero)||!this.party.includes(this.hero))this.hero=this.party[0];
    return true;
  }
  selectPartyLead(id:HeroId){
    if(!this.paused||this.partyBlocked||!this.party.includes(id)||this.hero===id)return false;
    this.hero=id;return true;
  }
  paused = false;
  quality: 'high' | 'balanced' = 'high';
  collected = 0;
  keeperQuest:KeeperQuest='offered';
  mechanicQuest:MechanicQuest='offered';
  get mechanicNear(){return !this.air&&mechanicNearby(this.x,this.y,this.z);}
  get canTalkMechanic(){return this.mechanicNear&&this.interactionFree;}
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
  trialStatus:TrialStatus='idle';
  trialFailure:TrialFailure=null;
  trialCompleted=false;
  trialRewardedNow=false;
  trialNext=0;
  trialStarted=-5;
  trialEnded=-5;
  get trialActive(){return this.trialStatus==='running';}
  get trialNear(){return !this.air&&trialStartNearby(this.x,this.y,this.z);}
  get canStartTrial(){return !this.trialActive&&this.trialNear&&this.interactionFree;}
  get trialArea(){return this.trialActive||this.trialNear||this.trialStatus!=='idle'&&this.time-this.trialEnded<3.5;}
  get trialElapsed(){return this.trialStatus==='idle'?0:clamp((this.trialActive?this.time:this.trialEnded)-this.trialStarted,0,TRIAL_SECONDS);}
  get trialTimeLeft(){return Math.max(0,TRIAL_SECONDS-this.trialElapsed);}
  get trialRemaining(){return Math.ceil(this.trialTimeLeft);}
  startTrial(){if(!this.canStartTrial)return false;this.trialStatus='running';this.trialFailure=null;this.trialNext=0;this.trialStarted=this.time;this.trialEnded=-5;this.trialRewardedNow=false;return true;}
  cancelTrial(){return this.failTrial('cancel');}
  private failTrial(reason:TrialFailure){if(!this.trialActive)return false;this.trialStatus='failed';this.trialFailure=reason;this.trialEnded=this.time;this.trialRewardedNow=false;return true;}
  private updateTrial(){
    if(!this.trialActive)return;
    if(this.trialTimeLeft<=0){this.failTrial('time');return;}
    if(!trialGateOccupied(this.trialNext,this.x,this.y,this.z))return;
    this.trialNext++;
    if(this.trialNext>=TRIAL_COUNT){this.trialStatus='won';this.trialEnded=this.time;this.trialRewardedNow=!this.trialCompleted;this.trialCompleted=true;}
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
  private get interactionFree(){return !this.paused&&this.ultimateLeft<=0&&this.attackLeft<=0&&this.skillLeft<=0&&this.heavyLeft<=0&&this.dashLeft<=0&&this.slideLeft<=0&&this.rollLeft<=0&&!this.plungeActive;}
  get coins(){return coinBalance(this.keeperQuest,this.currency,this.mechanicQuest,this.trialCompleted,{stage:this.observationQuest,mask:this.observationMask});}
  restoreProgress(progress:Progress){this.restoreKeeperQuest(progress.keeper);this.currency=progress.currency;const main=validateMain(progress.main);this.collected|=main.crystals|validateCollected(progress.collected);this.keeperQuest=questProgress(this.keeperQuest,this.collected);this.mainComplete=main.complete;if(!this.mainComplete)this.collected&=~travelCrystalBit;this.stationActive=progress.station===true;this.stationStarted=this.stationActive?this.time-5:-5;this.mechanicQuest=validateMechanic(progress.mechanic,this.stationActive);this.puzzleMask=validatePuzzle(progress.puzzle);this.puzzleStarted=[-5,-5];this.puzzleFlashAt=-5;if(this.puzzleMask!==PUZZLE_ALL)this.collected&=~puzzleRewardBit();this.trialCompleted=validateTrial(progress.trial);this.trialStatus='idle';this.trialNext=0;this.trialStarted=this.trialEnded=-5;this.trialFailure=null;this.trialRewardedNow=false;const observation=validateObservation(progress.observation);this.observationQuest=observation.stage;this.observationMask=observation.mask;}
  private recordDefeat(e:Enemy){
    this.defeated++;
    this.currency=dropSpiritCoin(this.currency,spiritId(e.homeX,e.homeZ),e.x,e.z);
  }
  get keeperNear(){return !this.air&&keeperNearby(this.x,this.y,this.z);}
  get canTalk(){return this.keeperNear&&this.interactionFree;}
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
      const protectedEvent=(e:WindEvent)=>(e.kind==='shadow'&&this.time-e.time<9)||(e.kind==='ultimate'&&this.ultimateLeft>0)||(e.kind==='burst'&&this.time-e.time<2.4);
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
    this.keys.clear();
    this.stickX = this.stickY = 0;
    this.run = this.jumpHeld = this.gliding = false;
    this.glideOpen=0;this.endSlide();this.endRoll();this.endWall();this.wallPushLeft=0;
    this.attackQueued=false;this.attackHeld=false;this.heavyQueued=false;this.heavyHoldSpent=false;this.counterQueued=false;this.followUpUntil=-5;
  }
  private lateSpecialRecovery(){
    return (this.skillLeft>0&&this.skillHit&&this.skillLeft<=.34)||
      (this.heavyLeft>0&&!this.counterMode&&this.heavyHit&&this.heavyLeft<=.34);
  }
  jump() {
    if(this.paused||this.ultimateLeft>0)return;
    if(this.air){
      if(!this.wallJumpReady)return;
      this.endWall();this.wallBlocked=true;this.wallJumpUsed=true;this.wallJumpAt=this.time;this.wallPushLeft=WALL_JUMP_PUSH;
      this.followUpUntil=-5;this.gliding=false;this.glideOpen=0;this.vy=WALL_JUMP_VY;
      this.jumpAt=this.time;this.jumpOrigin=[this.x,this.y,this.z];this.jumpFace=this.face;
      return;
    }
    if(this.skillLeft>0||this.heavyLeft>0){
      if(this.lateSpecialRecovery()){this.followUpAction='jump';this.followUpUntil=this.time+.38;}
      return;
    }
    this.followUpUntil=-5;this.endSlide();this.endRoll();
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
    this.endSlide();this.endRoll();this.endWall();
    this.dashAngle = d.len > .12 ? d.angle : bufferedAngle??this.face;
    this.attackLeft=0;this.attackQueued=false;this.heavyQueued=false;this.followUpUntil=-5;
    this.dashLeft = .29;
    this.gliding=false;this.glideOpen=0;
    // A dodge is perfect only against a nearby enemy about to strike.
    // Trigger once on the dash input, not simply every dash through empty space.
    const threat=this.enemies.filter(e=>e.hp>0&&e.windup>0&&e.windup<=.22&&(e.kind==='sentry'?Math.hypot(e.x-this.x,e.z-this.z)<SENTRY_PULSE_RADIUS&&sentrySight(e.x,e.z,this.x,this.z):Math.hypot(e.x-this.x,e.z-this.z)<2.65)&&Math.abs(height(e.x,e.z)-this.y)<1.6)
      .sort((a,b)=>a.windup-b.windup||Math.hypot(a.x-this.x,a.z-this.z)-Math.hypot(b.x-this.x,b.z-this.z))[0];
    if(threat&&!this.air&&this.invulnerable<=0){this.counterThreat=threat;this.counterUntil=this.time+1.25;this.emitFx('perfectdodge',this.dashAngle);}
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
    if(radius(px,pz)<49){x=px;z=pz;}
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
    if(this.paused||this.heavyCooldown>0||this.heavyLeft>0||this.ultimateLeft>0||this.air||this.plungeActive)return;
    if(this.dashLeft>0){this.queueDashCast('heavy');return;}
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
    const target=this.enemies.filter(e=>e.hp>0&&Math.hypot(e.x-this.x,e.z-this.z)<6.6&&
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
    const reachable=this.enemies.filter(e=>e.hp>0&&Math.hypot(e.x-this.x,e.z-this.z)<8.7&&Math.abs(height(e.x,e.z)-this.y)<2.5)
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
    if(radius(x,z)>49){x=this.x;z=this.z;}
    if(!this.counterMode)this.summonShadow(1,a,x,z);
    for(const e of this.enemies){
      const vx=e.x-this.x,vz=e.z-this.z,forward=vx*dx+vz*dz,cross=vx*dz-vz*dx;
      if(e.hp<=0||forward<-.6||forward>6.2||Math.abs(cross)>2.0||Math.abs(height(e.x,e.z)-this.y)>2.5)continue;
      e.hp=Math.max(0,e.hp-2);e.flash=this.time;e.stun=.48;e.windup=0;
      this.charge=Math.min(3,this.charge+1);this.emitFx('hit',a,e.x,height(e.x,e.z),e.z);
      if(!e.hp)this.recordDefeat(e);
    }
  }
  attack() {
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
    if(this.air && this.y-supportAt(this.x,this.z,this.y)>.65){
      this.plungeActive=true;this.plungeElapsed=0;this.plungeStarted=this.time;this.vy=0;this.jumpHeld=false;this.gliding=false;this.glideOpen=0;this.attackQueued=false;
      // Commit to one short aerial line. Aim with the stick, otherwise
      // close the remaining gap to a nearby foe without homing afterwards.
      const d=this.direction();
      let nearest:Enemy|undefined,range=5.35;
      if(d.len<=.20){
        for(const e of this.enemies){
          const distance=Math.hypot(e.x-this.x,e.z-this.z);
          if(e.hp>0&&distance<range&&height(e.x,e.z)<=this.y+.45){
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
    const target = this.enemies.filter(e => e.hp > 0 && Math.hypot(e.x-this.x,e.z-this.z) < 4.2 && Math.abs(height(e.x,e.z)-this.y)<2.4)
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
      this.summonShadow(2,a,radius(x,z)<49?x:this.x,radius(x,z)<49?z:this.z);
    }
    const range = this.combo === 4 ? 6.1 : this.combo === 3 ? 5.1 : 4.0;
    for (const e of this.enemies) {
      const dx=e.x-this.x,dz=e.z-this.z,dist=Math.hypot(dx,dz);
      const ox=e.x-this.attackOriginX,oz=e.z-this.attackOriginZ;
      // The visible swept arc covers both the wind-up origin and lunge trajectory.
      if(e.hp<=0)continue;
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
        const [x,z]=enemyRecoil(e.x,e.z,...(e.kind==='sentry'?sentryLeash(e,...dest):dest));
        if(x!==e.x||z!==e.z) {
          e.push={time:this.time,x:e.x,z:e.z};
          e.x=x;e.z=z;
        }
      }
      if (!e.hp) this.recordDefeat(e);
    }
  }
  skill(){
    if(this.paused||this.skillCooldown>0||this.skillLeft>0||this.ultimateLeft>0||this.plungeActive)return;
    if(this.dashLeft>0){this.queueDashCast('skill');return;}
    if(this.heavyLeft>0){
      if(!this.counterMode&&this.heavyHit&&this.heavyLeft<=.34){this.followUpAction='skill';this.followUpUntil=this.time+.38;}
      return;
    }
    const target=this.enemies.filter(e=>e.hp>0&&Math.hypot(e.x-this.x,e.z-this.z)<8.7&&Math.abs(height(e.x,e.z)-this.y)<4)
      .sort((a,b)=>Math.hypot(a.x-this.x,a.z-this.z)-Math.hypot(b.x-this.x,b.z-this.z))[0];
    const a=target?Math.atan2(target.x-this.x,target.z-this.z):this.face;
    let x=target?.x??this.x+Math.sin(a)*3.8,z=target?.z??this.z+Math.cos(a)*3.8;
    if(radius(x,z)>49){x=this.x;z=this.z;}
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
      if(e.hp<=0||Math.hypot(e.x-x,e.z-z)>3.7||Math.abs(height(e.x,e.z)-y)>2.6)continue;
      e.hp=Math.max(0,e.hp-2);e.flash=this.time;e.stun=.62;e.windup=0;
      this.charge=Math.min(3,this.charge+1);
      this.emitFx('hit',a,e.x,height(e.x,e.z),e.z);
      if(!e.hp)this.recordDefeat(e);
    }
  }
  ultimate(){
    if(this.paused||this.charge<3||this.ultimateLeft>0||this.plungeActive)return;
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
    const target=this.enemies.filter(e=>e.hp>0&&Math.hypot(e.x-this.x,e.z-this.z)<19&&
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
    if(this.paused) return;
    this.time += dt;
    if(this.time>this.counterUntil&&!this.counterMode)this.counterThreat=undefined;
    this.fxEvents=this.fxEvents.filter(e=>this.time-e.time<12);
    const previousAttackLeft=this.attackLeft,wasAttacking=previousAttackLeft>0;
    this.skillCooldown=Math.max(0,this.skillCooldown-dt);
    this.heavyCooldown=Math.max(0,this.heavyCooldown-dt);
    if(this.attackHeld&&!this.heavyHoldSpent&&this.time-this.attackHoldAt>.35&&!this.air&&this.heavyCooldown<=0){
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
          if(e.hp<=0||forward<-.8||forward>22||Math.abs(cross)>3.6||Math.abs(height(e.x,e.z)-this.y)>4)continue;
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
    const tangent=wallTangent(d.angle,d.len);
    const wallMotionAllowed=()=>this.air&&this.stamina>0&&tangent!==0&&!this.inCurrent&&!this.wallJumpUsed&&this.interactionFree&&
      this.y>height(this.x,this.z)+.18&&this.y<windRuin.topY-.065&&wallContact(this.x,this.y,this.z);
    if(this.wallRunning&&!wallMotionAllowed())this.endWall();
    if(!this.wallRunning&&!this.wallBlocked&&wallMotionAllowed()){this.move(Math.PI,Math.max(0,this.z-wallFaceZ),1);this.wallRunning=true;this.wallStarted=this.time;this.wallDirection=tangent;}
    if(this.wallRunning)this.wallDirection=tangent;
    const pushStep=Math.min(this.wallPushLeft,dt);
    if(pushStep>0){this.wallPushLeft-=pushStep;if(!this.interactionFree)this.wallPushLeft=0;}
    const pushing=pushStep>0&&this.interactionFree;
    const returnScale=attackReturnScale(this.attackLeft>0?-this.attackLeft:this.time-this.movementRecoverAt);
    let speed=this.ultimateLeft>0||this.skillLeft>0||this.heavyLeft>0||this.plungeActive||this.time-this.plungeLandAt<.25?0:this.dashLeft>0?22:this.attackLeft>.06?0:clamp((d.len-.08)/.92)*(this.gliding?GLIDE_SPEED:sprint?9:5.25)*returnScale;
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
      const angle=this.wallRunning?this.wallDirection*Math.PI/2:pushing?0:rolling?this.rollAngle:sliding?this.slideAngle:this.dashLeft>0?this.dashAngle:d.angle;
      const oldX=this.x,oldZ=this.z;
      const diff=angle-this.face;
      if(this.wallRunning)this.face=angle;else if(this.attackLeft<=.1) this.face+=Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-dt*18));
      // Small substeps prevent tunnelling during the wind dash.
      const n=Math.max(1,Math.ceil(speed*dt/.17));
      for(let i=0;i<n;i++) this.move(angle,speed,dt/n);
      if(Math.hypot(this.x-oldX,this.z-oldZ)<speed*dt*.22){if(sliding)this.endSlide();if(rolling)this.endRoll();}
    }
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
    const floor=supportAt(this.x,this.z,this.y);
    this.supportY=floor;
    if(!this.air && this.y>floor+.12) this.air=true;
    if(this.air){this.endSlide();this.endRoll();}
    const withinCurrent=(c:typeof stationLift)=>Math.hypot(c.x-this.x,c.z-this.z)<c.r && this.y>=c.base-.25 && this.y<c.top;
    this.inCurrent=currents.some(withinCurrent)||(this.stationActive&&withinCurrent(stationLift));
    if(this.inCurrent){this.endSlide();this.endRoll();}
    const holdGlider=this.jumpHeld||this.keys.has('Space');
    if(wallTravel>0){this.stamina=Math.max(0,this.stamina-wallTravel*WALL_DRAIN);this.staminaUsedAt=this.time;if(this.stamina<1e-7){this.stamina=0;this.endWall();}}
    if(this.wallRunning&&!wallMotionAllowed())this.endWall();
    // Contact can be reached by this frame's ordinary jump movement; the
    // tangent begins immediately, without a second held-jump requirement.
    if(!this.wallRunning&&!this.wallBlocked&&wallMotionAllowed()){this.move(Math.PI,Math.max(0,this.z-wallFaceZ),1);this.wallRunning=true;this.wallStarted=this.time;this.wallDirection=tangent;this.face=tangent*Math.PI/2;}
    const canGlide=this.air&&!this.wallRunning&&this.stamina>0&&holdGlider&&this.dashLeft<=0&&this.attackLeft<=0&&this.skillLeft<=0&&this.heavyLeft<=0&&this.ultimateLeft<=0&&!this.plungeActive;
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
      this.air=false;this.endWall();this.wallBlocked=false;this.wallJumpUsed=false;this.wallPushLeft=0;this.y=floor;this.vy=0;this.dashUsed=false;this.gliding=false;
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
          if(e.hp<=0||Math.hypot(e.x-this.x,e.z-this.z)>4.4||Math.abs(height(e.x,e.z)-this.y)>2)continue;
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
    this.glideOpen=clamp(this.glideOpen+(this.gliding?9:-11)*dt);
    if(this.dashLeft>0||this.plungeActive||this.attackLeft>0||this.skillLeft>0||this.heavyLeft>0||this.ultimateLeft>0)this.glideOpen=0;

    crystalPositions.forEach((p,i)=>{
      if(this.crystalUnlocked(i)&&(i!==travelCrystalIndex||this.travelZone==='islet')&&!(this.collected&(1<<i)) && Math.hypot(this.x-p.x,this.z-p.z)<1.17 && Math.abs(this.y+1-p.y)<1.3) {
        this.collected|=1<<i;this.flash=this.time;
      }
    });
    this.keeperQuest=questProgress(this.keeperQuest,this.collected);
    this.mechanicQuest=mechanicProgress(this.mechanicQuest,this.stationActive);
    this.currency=collectCoins(this.currency,this.x,this.y,this.z);
    for(const e of this.enemies) {
      if(e.hp<=0 || this.ultimateLeft>0 && ULT_DURATION-this.ultimateLeft>=3.40 && ULT_DURATION-this.ultimateLeft<ULT_IMPACT) continue;
      e.cooldown=Math.max(0,e.cooldown-dt);
      e.stun=Math.max(0,e.stun-dt);
      if(e.stun>0) continue;
      const dx=this.x-e.x,dz=this.z-e.z,dist=Math.hypot(dx,dz);
      const near=Math.abs(this.y-height(e.x,e.z))<1.6;
      if(e.kind==='sentry'){
        if(e.windup>0){
          e.windup=Math.max(0,e.windup-dt);
          if(e.windup<=0){
            e.pulseAt=this.time;e.pulseX=e.x;e.pulseZ=e.z;e.cooldown=1.65;
            if(dist<SENTRY_PULSE_RADIUS&&near&&sentrySight(e.x,e.z,this.x,this.z)&&this.invulnerable<=0&&this.dashLeft<=0){
              this.endSlide();this.endRoll();this.endWall();this.hp--;this.hit=this.time;this.invulnerable=1.1;this.followUpUntil=-5;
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
            this.endSlide();this.endRoll();this.endWall();this.hp--;this.hit=this.time;this.invulnerable=1.1;this.followUpUntil=-5;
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
          if(radius(x,z)<48 && !obstacles.some(([a,b,r])=>Math.hypot(x-a,z-b)<r+.4)) {const f=wallBlockFraction(e.x,e.z,x,z);e.x+=(x-e.x)*f;e.z+=(z-e.z)*f;}
        }
      } else {
        const dx=e.homeX-e.x,dz=e.homeZ-e.z,d=Math.hypot(dx,dz);
        if(d>.15){const sx=dx/d*Math.min(d,2*dt),sz=dz/d*Math.min(d,2*dt),f=wallBlockFraction(e.x,e.z,e.x+sx,e.z+sz);e.x+=sx*f;e.z+=sz*f;}
      }
    }
    this.rememberShore();
    this.updateTrial();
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
        if(this.air&&this.y-supportAt(this.x,this.z,this.y)>.65){
          this.attackLeft=0;this.attackQueued=false;this.attack();
        }else this.startAttack();
      }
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
  }
  respawn(){
    this.failTrial('death');this.travelZone='mainland';this.travelArrivalAt=-5;
    this.x=0;this.z=startZ;this.y=height(0,startZ);this.vy=0;this.air=false;this.gliding=false;
    this.safeShore=[this.x,this.y,this.z];this.safeSince=-1;this.shoreRecoveryAt=-5;
    this.hp=5;this.stamina=STAMINA_MAX;this.staminaUsedAt=-5;this.glideOpen=0;this.fxEvents=[];this.movementRecoverAt=this.time-5;this.landAt=-5;this.jumpAt=-5;this.dashLeft=0;this.dashUsed=false;this.attackLeft=0;this.attackQueued=false;this.ultimateLeft=0;this.plungeActive=false;this.plungeElapsed=0;this.plungeStarted=-5;this.plungeLandAt=-5;this.plungeDepth=0;this.plungeReach=0;this.supportY=this.y;this.skillLeft=0;this.skillCooldown=0;this.skillHit=false;this.heavyLeft=0;this.heavyCooldown=0;this.heavyQueued=false;this.attackHeld=false;this.counterUntil=-5;this.counterQueued=false;this.counterMode=false;this.counterThreat=undefined;this.heavyAim=undefined;this.invulnerable=2;
    this.clear();this.wallBlocked=false;this.wallStarted=-5;this.wallJumpUsed=false;this.wallJumpAt=-5;this.wallPushLeft=0;this.slideCooldown=0;this.slideStarted=-5;this.rollCooldown=0;this.rollStarted=-5;
    this.enemies.forEach(e=>{e.x=e.homeX;e.z=e.homeZ;e.windup=0;e.stun=0;e.cooldown=1;if(e.kind==='sentry'){e.pulseAt=undefined;e.pulseX=undefined;e.pulseZ=undefined;}});
  }
}
