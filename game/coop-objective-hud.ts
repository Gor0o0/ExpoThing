import type {CoopPeer,CoopWind} from './coop';
import {windPadNear} from './coopRoom';
// A hidden objective HUD never removes an interaction the player has
// reached. Only the always-on instructions disappear while exploring.
export function coopWindNotice(showObjectives:boolean,own:CoopPeer|null,wind:CoopWind|null){
  if(!wind)return false;
  if(showObjectives)return true;
  return !!own&&own.hp>0&&([0,1] as const).some(i=>windPadNear(own,i));
}
