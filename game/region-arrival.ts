import {regionForPosition,worldDryGround,type TravelZone} from './world-regions';
export const REGION_DWELL=.6,REGION_NOTICE_SECONDS=2.2,REGION_NOTICE_COOLDOWN=3;
export type RegionLocation={x:number;z:number;travelZone:TravelZone;air:boolean;time:number;routeEpoch:number};
type RegionIdentity={id:string;name:string};
// Cosmetic session-only observation. A candidate must remain on dry
// ground in the new region, so border jitter, water and glider flybys
// don't announce a region the player hasn't actually reached.
export class RegionArrival{
  private current:string|null=null;
  private epoch:number|null=null;
  private lastTime=-Infinity;
  private candidate:{region:RegionIdentity;since:number}|null=null;
  private notice:{region:RegionIdentity;until:number}|null=null;
  private lastNotice=-Infinity;
  clear(){this.current=null;this.epoch=null;this.lastTime=-Infinity;this.candidate=null;this.notice=null;this.lastNotice=-Infinity;}
  observe(s:RegionLocation):RegionIdentity|null{
    if(!Number.isFinite(s.x+s.z+s.time+s.routeEpoch)){this.clear();return null;}
    const valid=!s.air&&worldDryGround(s.travelZone,s.x,s.z);
    const region=valid?regionForPosition(s.travelZone,s.x,s.z):null;
    // Spawn, portal, return, defeat and full restart use the established
    // relocation epoch. Their own UI handles arrival; don't duplicate it.
    if(this.epoch!==s.routeEpoch||s.time<this.lastTime){
      this.clear();this.epoch=s.routeEpoch;this.lastTime=s.time;this.current=region?.id??null;return null;
    }
    this.lastTime=s.time;
    if(this.notice&&s.time>=this.notice.until)this.notice=null;
    if(!region){this.candidate=null;return this.notice?.region??null;}
    if(this.current===null){this.current=region.id;this.candidate=null;return null;}
    if(region.id===this.current){this.candidate=null;return this.notice?.region??null;}
    if(this.candidate?.region.id!==region.id){
      this.candidate={region:{id:region.id,name:region.name},since:s.time};return this.notice?.region??null;
    }
    if(s.time-this.candidate.since<REGION_DWELL)return this.notice?.region??null;
    this.current=region.id;this.candidate=null;this.notice=null;
    if(s.time-this.lastNotice>=REGION_NOTICE_COOLDOWN){
      this.notice={region:{id:region.id,name:region.name},until:s.time+REGION_NOTICE_SECONDS};this.lastNotice=s.time;
    }
    return this.notice?.region??null;
  }
}
