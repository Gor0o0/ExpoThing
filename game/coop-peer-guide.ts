// Local navigation only: no position, combat or room messages are generated.
import type {CoopPeer} from './coop';
const arrows=['↓','↘','→','↗','↑','↖','←','↙'];
const TAU=Math.PI*2;
const norm=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
type Point={x:number;y:number;z:number};
type Partner=Pick<CoopPeer,'connected'|'x'|'y'|'z'>;
export type CoopPeerGuide={label:string;focusYaw:number|null};
export function coopPeerGuide(peer:Partner|null,pose:Point,yaw:number):CoopPeerGuide|null{
 if(!peer?.connected||![peer.x,peer.y,peer.z,pose.x,pose.y,pose.z,yaw].every(Number.isFinite))return null;
 const dx=peer.x-pose.x,dz=peer.z-pose.z,dy=peer.y-pose.y,d=Math.hypot(dx,dz);
 const vertical=dy>=1.5?' · выше':dy<=-1.5?' · ниже':'';
 if(d<.5)return {label:'Рядом'+vertical,focusYaw:null};
 // The input camera views along -Z at yaw=0. Quantized arrows indicate
 // screen-relative heading; preserve pitch and only request a yaw turn.
 const bearing=Math.atan2(dx,dz),arrow=arrows[((Math.round((bearing+yaw)/(TAU/8))%8)+8)%8];
 return {label:arrow+' '+Math.round(d)+' м'+vertical,focusYaw:norm(Math.PI-bearing)};
}
