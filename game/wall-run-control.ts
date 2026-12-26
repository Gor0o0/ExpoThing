import type {Game} from './play';

export type WallRunControl='auto'|'directional';
export const DEFAULT_WALL_RUN_CONTROL:WallRunControl='auto';
export const WALL_RUN_CONTROL_LABEL:Record<WallRunControl,string>={auto:'Авто',directional:'Вдоль стены'};
export const WALL_RUN_APPROACH_HINT:Record<WallRunControl,string>={
  auto:'Прыгни к стене, удерживай к ней → бег вбок',
  directional:'Прыгни к стене, затем направь движение вдоль неё',
};
export const validateWallRunControl=(value:unknown):WallRunControl=>value==='directional'?'directional':DEFAULT_WALL_RUN_CONTROL;
export const nextWallRunControl=(mode:WallRunControl):WallRunControl=>mode==='auto'?'directional':'auto';

// Suppress only the contextual approach hint during Yuki's authored Oath
// portrait/reveal. This mirrors render.ts's 250 shot gate, not the longer
// effect lifetime or finish phase. It changes no Game input or wall state.
export function authoredOathShotActive(g:Pick<Game,'riteActive'|'coopTraining'|'time'|'paused'|'air'|'dashLeft'|'ultimateLeft'|'fxEvents'|'rite'>):boolean{
  if(!g.riteActive||g.coopTraining||g.paused||g.air||g.dashLeft>0||g.ultimateLeft>0||g.rite.phase==='domain')return false;
  for(let i=g.fxEvents.length-1;i>=0;i--){
    const e=g.fxEvents[i],age=g.time-e.time;
    if(e.rite?.type==='oath'&&age<2.3){
      return e.rite.strength>0&&age>=0&&age<2.18&&(age>=.40||g.rite.phase==='finish');
    }
  }
  return false;
}
