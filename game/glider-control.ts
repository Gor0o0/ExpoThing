export type GliderControl='hold'|'toggle';
export const DEFAULT_GLIDER_CONTROL:GliderControl='hold';
export const GLIDER_CONTROL_LABEL:Record<GliderControl,string>={hold:'Держать',toggle:'Нажать'};
export const validateGliderControl=(value:unknown):GliderControl=>value==='toggle'?'toggle':DEFAULT_GLIDER_CONTROL;
export const nextGliderControl=(value:GliderControl):GliderControl=>value==='hold'?'toggle':'hold';
