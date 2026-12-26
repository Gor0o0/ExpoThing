import {COOP_LOOKOUT,COOP_SOUTH_LOOKOUT,coopLookoutNear,coopSouthLookoutNear} from './coopRoom';
import type {CoopLookout,CoopPeer} from './coop';
const arrows=['↓','↘','→','↗','↑','↖','←','↙'];
// Target guidance is derived from the accepted host snapshot, never a local
// quest flag. Completion only appears after the host commits both intents.
export function coopLookoutGuide(state:CoopLookout|null,own:CoopPeer|null,peer:CoopPeer|null,yaw:number,south=false){
 if(!state||!own||state.visited)return null;
 const target=south?COOP_SOUTH_LOOKOUT:COOP_LOOKOUT,dx=target.x-own.x,dz=target.z-own.z,distance=Math.hypot(dx,dz);
 const bearing=Math.atan2(dx,dz)+(Number.isFinite(yaw)?yaw:0);
 const arrow=arrows[((Math.round(bearing/(Math.PI/4))%8)+8)%8];
 const near=!!peer?.connected&&peer.hp>0&&own.hp>0&&!own.combat&&!own.menu&&!own.blocked&&own.pace<.8&&!own.casting&&!own.striking&&!own.jump&&!own.motion&&!own.prayer&&(south?coopSouthLookoutNear(own):coopLookoutNear(own));
 return {arrow,distance,near};
}
