import { crystalPositions, currents, enemySpawns, height, obstacles, platforms, radius, startZ } from './island';
import { clamp, type Point } from './mesh';
import { attackDuration, attackImpactPhase, attackReturnScale, attackChainAt, strokeMotion, ULT_DURATION, ULT_IMPACT } from './animation';
import { effectLifetime, type WindEvent } from './effects';
import { prepareAt } from './duel';

const ease=(t:number)=>{const u=clamp(t);return u*u*(3-2*u);};
export function attackSideAt(combo:number,u:number){
  return strokeMotion(combo,u).lateral;
}

// Use exactly the same walkable surface for landing and attack eligibility.
// A roof overhead cannot become support until the body reaches its top.
function supportAt(x:number,z:number,y:number){
  let floor=height(x,z);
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

export type Enemy = { x: number; z: number; homeX: number; homeZ: number; hp: number; stun: number; windup: number; cooldown: number; flash: number; face: number; push?: {time:number;x:number;z:number} };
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
  inCurrent = false;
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
  hero = 0;
  paused = false;
  quality: 'high' | 'balanced' = 'high';
  collected = 0;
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
  counterUntil=-5;counterQueued=false;counterMode=false;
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
  enemies: Enemy[] = enemySpawns.map(([x,z]) => ({x,z,homeX:x,homeZ:z,hp:3,stun:0,windup:0,cooldown:0,flash:-5,face:0}));

  clear() {
    this.keys.clear();
    this.stickX = this.stickY = 0;
    this.run = this.jumpHeld = this.gliding = false;
    this.attackQueued=false;this.attackHeld=false;this.heavyQueued=false;this.heavyHoldSpent=false;this.counterQueued=false;this.followUpUntil=-5;
  }
  private lateSpecialRecovery(){
    return (this.skillLeft>0&&this.skillHit&&this.skillLeft<=.34)||
      (this.heavyLeft>0&&!this.counterMode&&this.heavyHit&&this.heavyLeft<=.34);
  }
  jump() {
    if(this.paused||this.air||this.ultimateLeft>0)return;
    if(this.skillLeft>0||this.heavyLeft>0){
      if(this.lateSpecialRecovery()){this.followUpAction='jump';this.followUpUntil=this.time+.38;}
      return;
    }
    this.followUpUntil=-5;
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
  dash() {
    if (this.paused || this.ultimateLeft>0 || this.plungeActive || this.dashCooldown > 0 || (this.air && this.dashUsed)) return;
    if(this.skillLeft>0||this.heavyLeft>0){
      if(this.lateSpecialRecovery()){this.followUpAction='dash';this.followUpUntil=this.time+.38;}
      return;
    }
    const d = this.direction();
    this.dashAngle = d.len > .12 ? d.angle : this.face;
    this.attackLeft=0;this.attackQueued=false;this.heavyQueued=false;this.followUpUntil=-5;
    this.dashLeft = .29;
    // A dodge is perfect only against a nearby enemy about to strike.
    // Trigger once on the dash input, not simply every dash through empty space.
    const threat=this.enemies.some(e=>e.hp>0&&e.windup>0&&e.windup<=.22&&Math.hypot(e.x-this.x,e.z-this.z)<2.65&&Math.abs(height(e.x,e.z)-this.y)<1.6);
    if(threat&&!this.air&&this.invulnerable<=0){this.counterUntil=this.time+1.25;this.emitFx('perfectdodge',this.dashAngle);}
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
  heavyAttack(){
    if(this.paused||this.heavyCooldown>0||this.heavyLeft>0||this.ultimateLeft>0||this.air||this.plungeActive||this.dashLeft>0)return;
    if(this.skillLeft>0){
      if(this.skillHit&&this.skillLeft<=.34){this.followUpAction='heavy';this.followUpUntil=this.time+.38;}
      return;
    }
    if(this.attackLeft>0){this.heavyQueued=true;return;}
    this.followUpUntil=-5;this.counterMode=false;this.heavyQueued=false;this.attackQueued=false;this.heavyCooldown=1.65;this.heavyLeft=1.05;this.heavyDepth=0;this.heavyHit=false;
    // A ground spirit directly beneath a floating platform is not an aim
    // target for a horizontal charged lunge. Keep the player's facing on
    // elevated supports when no reachable enemy exists. Ordinary slopes
    // retain the original targeting because the lunge can climb/descend.
    const elevated=this.y-height(this.x,this.z)>2.5;
    const target=this.enemies.filter(e=>e.hp>0&&Math.hypot(e.x-this.x,e.z-this.z)<6.6&&
      (!elevated||Math.abs(height(e.x,e.z)-this.y)<=2.5)).sort((a,b)=>Math.hypot(a.x-this.x,a.z-this.z)-Math.hypot(b.x-this.x,b.z-this.z))[0];
    this.heavyAngle=target?Math.atan2(target.x-this.x,target.z-this.z):this.face;
    this.face=this.heavyAngle;this.emitFx('heavy',this.face);
  }
  private startCounter(){
    if(this.time>this.counterUntil||this.air||this.heavyLeft>0||this.skillLeft>0||this.ultimateLeft>0)return;
    this.followUpUntil=-5;this.counterUntil=-5;this.counterQueued=false;this.counterMode=true;
    this.attackLeft=0;this.attackQueued=false;this.heavyQueued=false;this.heavyHoldSpent=true;
    this.heavyLeft=1.05;this.heavyDepth=0;this.heavyHit=false;this.heavyCooldown=Math.max(this.heavyCooldown,1.05);
    const target=this.enemies.filter(e=>e.hp>0&&Math.hypot(e.x-this.x,e.z-this.z)<8.7&&Math.abs(height(e.x,e.z)-this.y)<2.5).sort((a,b)=>Math.hypot(a.x-this.x,a.z-this.z)-Math.hypot(b.x-this.x,b.z-this.z))[0];
    this.heavyAngle=target?Math.atan2(target.x-this.x,target.z-this.z):this.face;
    this.face=this.heavyAngle;this.emitFx('counter',this.face);
  }
  private heavyImpact(){
    this.heavyHit=true;
    const a=this.heavyAngle,dx=Math.sin(a),dz=Math.cos(a);
    this.emitFx(this.counterMode?'counterstrike':'heavystrike',a);
    let x=this.x+dx*3.1,z=this.z+dz*3.1;
    if(radius(x,z)>49){x=this.x;z=this.z;}
    if(!this.counterMode)this.summonShadow(1,a,x,z);
    for(const e of this.enemies){
      const vx=e.x-this.x,vz=e.z-this.z,forward=vx*dx+vz*dz,cross=vx*dz-vz*dx;
      if(e.hp<=0||forward<-.6||forward>6.2||Math.abs(cross)>2.0||Math.abs(height(e.x,e.z)-this.y)>2.5)continue;
      e.hp=Math.max(0,e.hp-2);e.flash=this.time;e.stun=.48;e.windup=0;
      this.charge=Math.min(3,this.charge+1);this.emitFx('hit',a,e.x,height(e.x,e.z),e.z);
      if(!e.hp)this.defeated++;
    }
  }
  attack() {
    if(!this.paused&&this.time<=this.counterUntil&&!this.air&&this.heavyLeft<=0&&this.skillLeft<=0&&this.ultimateLeft<=0){
      if(this.dashLeft>0){this.counterQueued=true;return;}
      this.startCounter();return;
    }
    if (this.paused || this.ultimateLeft>0 || this.plungeActive || this.dashLeft>0) return;
    // A deliberate tap in the final recovery window survives the special.
    // No cast is interrupted and no tap during its wind-up is retained.
    if(this.skillLeft>0||this.heavyLeft>0||this.time-this.plungeLandAt<.25){
      const lateSkill=this.skillLeft>0&&this.skillHit&&this.skillLeft<=.34;
      const lateHeavy=this.heavyLeft>0&&this.heavyHit&&this.heavyLeft<=.34;
      const landing=this.skillLeft<=0&&this.heavyLeft<=0&&this.time-this.plungeLandAt<.25;
      if(lateSkill||lateHeavy||landing){this.followUpAction='normal';this.followUpUntil=this.time+.38;}
      return;
    }
    this.followUpUntil=-5;
    if(this.attackLeft>0){this.attackQueued=true;return;}
    if(this.air && this.y-supportAt(this.x,this.z,this.y)>.65){
      this.plungeActive=true;this.plungeElapsed=0;this.plungeStarted=this.time;this.vy=0;this.jumpHeld=false;this.gliding=false;this.attackQueued=false;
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
        const x=e.x+dx/dist*push,z=e.z+dz/dist*push;
        if(radius(x,z)<48) {
          e.push={time:this.time,x:e.x,z:e.z};
          e.x=x;e.z=z;
        }
      }
      if (!e.hp) this.defeated++;
    }
  }
  skill(){
    if(this.paused||this.skillCooldown>0||this.skillLeft>0||this.ultimateLeft>0||this.dashLeft>0||this.plungeActive)return;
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
    this.skillX=x;this.skillZ=z;this.skillY=y;this.skillAngle=a;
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
      if(!e.hp)this.defeated++;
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
    this.followUpUntil=-5;this.charge=0;this.ultimateLeft=ULT_DURATION;this.ultimateHit=false;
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
    this.gliding=false;this.vy=0;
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
      if (dist<p.r+.3 && dist>.001 && this.y<p.y-.12 && this.y+1.5>p.y-1.25) {
        x=p.x+(x-p.x)*(p.r+.3)/dist; z=p.z+(z-p.z)*(p.r+.3)/dist;
      }
    }
    if (radius(x,z)<50.2) { this.x=x;this.z=z; }
    else if(radius(x,this.z)<50.2) this.x=x;
    else if(radius(this.x,z)<50.2) this.z=z;
  }
  update(dt: number) {
    dt=clamp(dt,0,.05);
    if(this.paused) return;
    this.time += dt;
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
      const shift=want-this.heavyDepth;
      if(shift>0&&dt>0)this.sweep(Math.sin(this.heavyAngle)*shift,Math.cos(this.heavyAngle)*shift);
      this.heavyDepth=want;
      if(!this.heavyHit&&u>=(this.counterMode?.41:.50))this.heavyImpact();
      if(this.heavyLeft<=0)this.counterMode=false;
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
          e.hp=0;e.flash=this.time;this.emitFx('hit',this.face,e.x,height(e.x,e.z),e.z);this.defeated++;
        }
      }
    }
    this.dashLeft=Math.max(0,this.dashLeft-dt);
    if(this.counterQueued&&this.dashLeft<=0){this.counterQueued=false;this.startCounter();}
    this.dashCooldown=Math.max(0,this.dashCooldown-dt);
    this.invulnerable=Math.max(0,this.invulnerable-dt);
    const d=this.direction(), sprint=this.run||this.keys.has('ShiftLeft')||this.keys.has('ShiftRight');
    const returnScale=attackReturnScale(this.attackLeft>0?-this.attackLeft:this.time-this.movementRecoverAt);
    const speed=this.ultimateLeft>0||this.skillLeft>0||this.heavyLeft>0||this.plungeActive||this.time-this.plungeLandAt<.25?0:this.dashLeft>0?22:this.attackLeft>.06?0:clamp((d.len-.08)/.92)*(sprint?9:5.25)*returnScale;
    this.pace+=(speed-this.pace)*(1-Math.exp(-dt*14));
    this.stride+=dt*(4+this.pace*1.35);
    if(speed) {
      const angle=this.dashLeft>0?this.dashAngle:d.angle;
      const diff=angle-this.face;
      if(this.attackLeft<=.1) this.face+=Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-dt*18));
      // Small substeps prevent tunnelling during the wind dash.
      const n=Math.max(1,Math.ceil(speed*dt/.17));
      for(let i=0;i<n;i++) this.move(angle,speed,dt/n);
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
    this.inCurrent=currents.some(c=>Math.hypot(c.x-this.x,c.z-this.z)<c.r && this.y>=c.base-.25 && this.y<c.top);
    if(this.ultimateLeft>0){
      this.gliding=false;this.vy=0;
    }else if(this.plungeActive){
      this.gliding=false;this.plungeElapsed+=dt;
      // Suspend briefly to make the dive readable, then accelerate continuously.
      if(this.plungeElapsed<.18)this.vy=.30*Math.sin(this.plungeElapsed/.18*Math.PI);
      else this.vy=Math.max(-30,-4-(this.plungeElapsed-.18)*92);
    }
    else if(this.inCurrent) {
      this.gliding=false;
      this.air=true;
      this.vy=Math.min(8.5,Math.max(this.vy,0)+27*dt);
      this.dashUsed=false;
    } else {
      this.gliding=this.air && this.ultimateLeft<=0 && this.vy<0 && (this.jumpHeld||this.keys.has('Space'));
      this.vy-= (this.gliding?3.7:19)*dt;
      if(this.gliding) this.vy=Math.max(this.vy,-2.05);
    }
    if(this.dashLeft>0 && this.air) this.vy=Math.max(this.vy,-.65);
    this.y+=this.vy*dt;
    if(!this.air || (this.vy<=0 && this.y<=floor)){
      if(this.air && this.vy < -.5){this.landAt=this.time;this.landStrength=clamp(-this.vy/9);}
      this.air=false;this.y=floor;this.vy=0;this.dashUsed=false;this.gliding=false;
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
          if(!e.hp)this.defeated++;
        }
      }
    }

    crystalPositions.forEach((p,i)=>{
      if(!(this.collected&(1<<i)) && Math.hypot(this.x-p.x,this.z-p.z)<1.17 && Math.abs(this.y+1-p.y)<1.3) {
        this.collected|=1<<i;this.flash=this.time;
      }
    });
    for(const e of this.enemies) {
      if(e.hp<=0 || this.ultimateLeft>0 && ULT_DURATION-this.ultimateLeft>=3.40 && ULT_DURATION-this.ultimateLeft<ULT_IMPACT) continue;
      e.cooldown=Math.max(0,e.cooldown-dt);
      e.stun=Math.max(0,e.stun-dt);
      if(e.stun>0) continue;
      const dx=this.x-e.x,dz=this.z-e.z,dist=Math.hypot(dx,dz);
      const near=Math.abs(this.y-height(e.x,e.z))<1.6;
      if(e.windup>0) {
        e.windup-=dt;
        if(e.windup<=0){
          if(dist<2.1 && near && this.invulnerable<=0 && this.dashLeft<=0){
            this.hp--;this.hit=this.time;this.invulnerable=1.1;this.followUpUntil=-5;
            if(this.hp<=0){this.respawn();break;}
          }
          e.cooldown=1.35;
        }
      } else if(dist<12 && near){
        const wanted=Math.atan2(dx,dz);e.face+=Math.atan2(Math.sin(wanted-e.face),Math.cos(wanted-e.face))*(1-Math.exp(-dt*12));
        if(dist<1.65 && e.cooldown<=0) e.windup=.58;
        else if(dist>1.3) {
          const s=Math.min(dist-1.25,2.7*dt);
          const x=e.x+dx/dist*s,z=e.z+dz/dist*s;
          if(radius(x,z)<48 && !obstacles.some(([a,b,r])=>Math.hypot(x-a,z-b)<r+.4)) {e.x=x;e.z=z;}
        }
      } else {
        const dx=e.homeX-e.x,dz=e.homeZ-e.z,d=Math.hypot(dx,dz);
        if(d>.15){e.x+=dx/d*Math.min(d,2*dt);e.z+=dz/d*Math.min(d,2*dt);}
      }
    }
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
        else if(next==='dash')this.dash();
        else this.attack();
      }
    }
  }
  respawn(){
    this.x=0;this.z=startZ;this.y=height(0,startZ);this.vy=0;this.air=false;this.gliding=false;
    this.hp=5;this.fxEvents=[];this.movementRecoverAt=this.time-5;this.landAt=-5;this.jumpAt=-5;this.dashLeft=0;this.dashUsed=false;this.attackLeft=0;this.attackQueued=false;this.ultimateLeft=0;this.plungeActive=false;this.plungeElapsed=0;this.plungeStarted=-5;this.plungeLandAt=-5;this.plungeDepth=0;this.plungeReach=0;this.supportY=this.y;this.skillLeft=0;this.skillCooldown=0;this.skillHit=false;this.heavyLeft=0;this.heavyCooldown=0;this.heavyQueued=false;this.attackHeld=false;this.counterUntil=-5;this.counterQueued=false;this.counterMode=false;this.invulnerable=2;
    this.clear();
    this.enemies.forEach(e=>{e.x=e.homeX;e.z=e.homeZ;e.windup=0;e.stun=0;e.cooldown=1;});
  }
}
