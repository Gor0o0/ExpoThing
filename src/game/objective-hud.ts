// Display preference only: doesn't alter quest state or map/waypoint controls.
// Older installations have no preference and keep their original HUD.
export function decodeObjectiveHud(value:unknown):boolean{return value!=='false';}
export function objectivePromptTop(top:number,diagnostics:boolean,showObjectives:boolean):number{
  return top+(showObjectives?(diagnostics?86:49):(diagnostics?42:4));
}
