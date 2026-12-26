import { Game } from './play';

// The existing full-world reset is deliberately unreachable from an
// unconfirmed or unpaused action. Preserve separate graphics/party settings
// and object identity used by the renderer and input listeners.
export function restartWorld(game:Game,confirmed:boolean){
  if(confirmed!==true||!game.paused)return false;
  const quality=game.quality,gliderControl=game.gliderControl,wallRunControl=game.wallRunControl,party=game.formationParty;
  Object.assign(game,new Game(),{quality,gliderControl,wallRunControl});
  game.restoreParty(party);
  return true;
}
