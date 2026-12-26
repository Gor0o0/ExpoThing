// Independent contact ownership for the two co-op touch surfaces. UI-only:
// no room protocol changes, no solo state, and never an attack/dash intent.
export const COOP_STICK_SIZE=112;
export const COOP_STICK_RADIUS=42;
export const COOP_STICK_TRAVEL=34;
export const COOP_STICK_DEADZONE=.12;
export type CoopStick={kind:'stick';x:number;y:number;knobX:number;knobY:number};
export type CoopLook={kind:'camera';dx:number;dy:number};
export const NEUTRAL_COOP_STICK:CoopStick={kind:'stick',x:0,y:0,knobX:0,knobY:0};
type Contact={id:number;x:number;y:number};
const finite=(...n:number[])=>n.every(Number.isFinite);
export function coopStickVector(dx:number,dy:number):CoopStick{
  if(!finite(dx,dy))return {...NEUTRAL_COOP_STICK};
  const magnitude=Math.hypot(dx,dy);
  if(!magnitude)return {...NEUTRAL_COOP_STICK};
  const ratio=Math.min(1,magnitude/COOP_STICK_RADIUS);
  const strength=Math.max(0,(ratio-COOP_STICK_DEADZONE)/(1-COOP_STICK_DEADZONE));
  const ux=dx/magnitude,uy=dy/magnitude;
  return {kind:'stick',x:ux*strength,y:uy*strength,knobX:ux*ratio*COOP_STICK_TRAVEL,knobY:uy*ratio*COOP_STICK_TRAVEL};
}
export class CoopTouchContacts{
  private stick:Contact|null=null;
  private camera:Contact|null=null;
  hasStick(){return this.stick!==null;}
  beginStick(id:number,x:number,y:number,centerX:number,centerY:number):CoopStick|null{
    if(this.stick||this.camera?.id===id||!finite(id,x,y,centerX,centerY))return null;
    this.stick={id,x:centerX,y:centerY};
    return coopStickVector(x-centerX,y-centerY);
  }
  beginCamera(id:number,x:number,y:number):boolean{
    if(this.camera||this.stick?.id===id||!finite(id,x,y))return false;
    this.camera={id,x,y};return true;
  }
  move(id:number,x:number,y:number):CoopStick|CoopLook|null{
    if(!finite(id,x,y))return null;
    if(this.stick?.id===id)return coopStickVector(x-this.stick.x,y-this.stick.y);
    if(this.camera?.id===id){
      const dx=x-this.camera.x,dy=y-this.camera.y;
      this.camera.x=x;this.camera.y=y;
      return finite(dx,dy)?{kind:'camera',dx,dy}:null;
    }
    return null;
  }
  end(id:number):CoopStick|null{
    if(this.stick?.id===id){this.stick=null;return {...NEUTRAL_COOP_STICK};}
    if(this.camera?.id===id)this.camera=null;
    return null;
  }
  cancelStick(){const held=this.stick!==null;this.stick=null;return held;}
  cancel(){const held=this.cancelStick();this.camera=null;return held;}
}
