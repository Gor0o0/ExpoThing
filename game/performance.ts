import { effectLifetime,type WindEvent } from './effects';

// Local, opt-in measurement of the actual JavaScript game frame intervals.
// This is not a GPU/display-present timing API. It never uses the capped
// simulation dt, never reports a paused/background gap as a slow frame,
// and only publishes a compact summary after a full one-second window.
export type FrameStats = Readonly<{rate:number;p95:number;slow:number;count:number}>;
export const LISSA_FRAME_ACTIVITIES=['exploration','normal','charge','seal','ultimate','mixed'] as const;
export const YUKI_FRAME_ACTIVITIES=['yuki-exploration','yuki-normal','yuki-red','yuki-yellow','yuki-blue','yuki-prayer','yuki-domain','yuki-mixed'] as const;
export const FRAME_ACTIVITIES=[...LISSA_FRAME_ACTIVITIES,...YUKI_FRAME_ACTIVITIES] as const;
export type FrameActivity=typeof FRAME_ACTIVITIES[number];
export type ActivityStats=Readonly<Partial<Record<FrameActivity,FrameStats>>>;
type ActivityState={time:number;attackLeft:number;heavyLeft:number;skillLeft:number;ultimateLeft:number;counterMode:boolean;plungeActive:boolean;fxEvents:readonly WindEvent[];riteActive?:boolean;rite?:{phase:string;action:string}};

// Label the rendered frame, including the short world-space effects after
// an ability's animation finishes. Long-lived sword shadows are ambient.
// During the dedicated ultimate cinematic other effects are not drawn.
export function frameActivity(g:ActivityState):FrameActivity{
  if(g.riteActive)return yukiFrameActivity(g);
  return lissaFrameActivity(g);
}
function lissaFrameActivity(g:ActivityState):FrameActivity{
  if(g.ultimateLeft>0)return 'ultimate';
  let mask=0;
  if(g.heavyLeft>0)mask|=g.counterMode?1:2;
  if(g.skillLeft>0)mask|=4;
  if(g.attackLeft>0||g.plungeActive)mask|=1;
  for(const e of g.fxEvents){
    const age=g.time-e.time;if(age<0||age>=effectLifetime(e))continue;
    if(e.kind==='heavy'||e.kind==='heavystrike')mask|=2;
    else if(e.kind==='skill'||e.kind==='skillburst')mask|=4;
    else if(e.kind==='ultimate'||e.kind==='burst')mask|=8;
    else if(e.kind==='slash'||e.kind==='plunge'||e.kind==='plungecharge'||e.kind==='counter'||e.kind==='counterstrike'||e.kind==='perfectdodge'||e.kind==='recall'||e.kind==='recallburst')mask|=1;
  }
  return mask===0?'exploration':mask===1?'normal':mask===2?'charge':mask===4?'seal':mask===8?'ultimate':'mixed';
}

// Yuki's committed actions are world-space Empyrea effects, not the
// Lissa attackLeft/skillLeft counters. Keep her measurements independent,
// including active ritual film and effect tails, not merely cooldown.
function yukiFrameActivity(g:ActivityState):FrameActivity{
  const phase=g.rite?.phase,action=g.rite?.action;
  if(phase==='domain'||phase==='finish'&&action==='oath')return 'yuki-domain';
  if(phase==='prayer'||phase==='finish'&&(action==='purity'||action==='chaos'))return 'yuki-prayer';
  let mask=0;
  for(const e of g.fxEvents){
    const age=g.time-e.time;if(age<0||age>=effectLifetime(e)||!e.rite)continue;
    const k=e.rite.type;
    if(k==='beam')mask|=1;
    else if(k==='red')mask|=2;
    else if(k==='yellow')mask|=4;
    else if(k==='blue')mask|=8;
    else if(k==='domain'||k==='oath'||k==='ripple'&&e.rite.domainChoice)mask|=32;
    else if(k==='prayer'||k==='ripple'||k==='purity'||k==='chaos')mask|=16;
  }
  // Old Lissa world-space attacks can still be visible after a switch.
  // Never report their load as free exploration or a single Yuki skill.
  if(lissaFrameActivity(g)!=='exploration')return 'yuki-mixed';
  return mask===0?'yuki-exploration':mask===1?'yuki-normal':mask===2?'yuki-red':mask===4?'yuki-yellow':mask===8?'yuki-blue':mask===16?'yuki-prayer':mask===32?'yuki-domain':'yuki-mixed';
}

const SESSION_BIN_MAX=1000;
type Bucket={count:number;sum:number;slow:number;bins:Uint32Array};
// Bounded one-millisecond bins avoid retaining thousands of frame records.
// A stall >=1000 ms is retained in the mean/slow count; the panel marks
// an overflowing P95 bin as >=1000 ms instead of claiming exact precision.
export class FrameMeter {
  private last:number|null=null;
  private lastActivity:FrameActivity|undefined;
  private intervals:number[]=[];
  private sum=0;
  private activities:Partial<Record<FrameActivity,Bucket>>={};
  // Pause only the clock. Session statistics survive opening settings.
  pause(){this.last=null;this.lastActivity=undefined;this.intervals.length=0;this.sum=0;}
  reset(){this.pause();this.activities={};}
  activityStats():ActivityStats{
    const out:Partial<Record<FrameActivity,FrameStats>>={};
    for(const activity of FRAME_ACTIVITIES){
      const b=this.activities[activity];if(!b||!b.count)continue;
      let p95=0,sum=0;const target=Math.ceil(b.count*.95);
      for(;p95<SESSION_BIN_MAX;p95++){sum+=b.bins[p95];if(sum>=target)break;}
      out[activity]={rate:Math.round(1000*b.count/b.sum),p95,slow:b.slow,count:b.count};
    }
    return out;
  }
  frame(now:number,activity?:FrameActivity):FrameStats|undefined{
    if(!Number.isFinite(now)){this.pause();return;}
    if(this.last===null){this.last=now;this.lastActivity=activity;return;}
    const dt=now-this.last,previous=this.lastActivity;this.last=now;this.lastActivity=activity;
    if(dt<=0){this.pause();this.last=now;this.lastActivity=activity;return;}
    // RAF timestamps describe the interval since the PREVIOUS rendered
    // frame, not the action which happens to begin in the new frame.
    if(previous!==undefined){
      let b=this.activities[previous];
      if(!b)b=this.activities[previous]={count:0,sum:0,slow:0,bins:new Uint32Array(SESSION_BIN_MAX+1)};
      b.count++;b.sum+=dt;if(dt>50)b.slow++;
      b.bins[Math.min(SESSION_BIN_MAX,Math.round(dt))]++;
    }
    // Large active-frame stalls should count as stalls, not disappear.
    // The pause handler separately resets the clock for background gaps.
    this.intervals.push(dt);this.sum+=dt;
    if(this.sum<1000&&this.intervals.length<240)return;
    const count=this.intervals.length;
    const sorted=this.intervals.slice().sort((a,b)=>a-b);
    const stats={rate:Math.round(1000*count/this.sum),p95:Math.round(sorted[Math.max(0,Math.ceil(count*.95)-1)]),slow:sorted.filter(x=>x>50).length,count};
    this.intervals.length=0;this.sum=0;
    return stats;
  }
}
