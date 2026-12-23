// Local, opt-in measurement of the actual JavaScript game frame intervals.
// This is not a GPU/display-present timing API. It never uses the capped
// simulation dt, never reports a paused/background gap as a slow frame,
// and only publishes a compact summary after a full one-second window.
export type FrameStats = Readonly<{rate:number;p95:number;slow:number;count:number}>;
export class FrameMeter {
  private last:number|null=null;
  private intervals:number[]=[];
  private sum=0;
  reset(){this.last=null;this.intervals.length=0;this.sum=0;}
  frame(now:number):FrameStats|undefined{
    if(!Number.isFinite(now)){this.reset();return;}
    if(this.last===null){this.last=now;return;}
    const dt=now-this.last;this.last=now;
    if(dt<=0){this.reset();this.last=now;return;}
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
