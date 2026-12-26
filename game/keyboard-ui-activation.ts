// Space on a focused UI control is its native/ARIA activation key, not
// a gameplay jump. Keep the actual game surface and body as existing
// jump targets; other gameplay shortcuts are deliberately unchanged.
const UI_ACTIVATION_TARGET='button,a[href],input,textarea,select,[role="button"],[role="switch"],[role="checkbox"],[role="radio"],[role="tab"],[role="menuitem"],[contenteditable]:not([contenteditable="false"])';
type ClosestTarget={closest?:(selector:string)=>unknown};
export function uiOwnsSpace(code:string,defaultPrevented:boolean,target:unknown){
  if(code!=='Space')return false;
  if(defaultPrevented)return true;
  return !!(target as ClosestTarget|null)?.closest?.(UI_ACTIVATION_TARGET);
}

// The menu can have nested layers (save list -> delete confirmation).
// A held Escape is one back gesture, not a series of transitions.
export function menuBackCommand(code:string,repeat:boolean,hasBack:boolean):'ignore'|'consume'|'back'{
  if(code!=='Escape'||!hasBack)return 'ignore';
  return repeat?'consume':'back';
}
