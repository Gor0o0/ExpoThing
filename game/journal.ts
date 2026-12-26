import {validateAmberQuest,AMBER_CAMP,type AmberQuest} from './amber-camp';
import { NORTH_WATCH,northCount,type NorthQuest } from './northern-watch';
import type { KeeperQuest } from './quest';
import type { MechanicQuest } from './mechanic';
import { observationCount, type ObservationQuest } from './observation';

export type SideTrack='auto'|'keeper'|'mechanic'|'observation'|'none';
export type JournalQuest='main'|'keeper'|'mechanic'|'observation'|'north-watch'|'amber-camp';
export const TRACK_OPTIONS:readonly {id:SideTrack;label:string}[]=[{id:'auto',label:'Авто'},{id:'keeper',label:'Аля'},{id:'mechanic',label:'Миро'},{id:'observation',label:'Лея'},{id:'none',label:'Нет'}];
export function validateTrack(raw:unknown):SideTrack{return raw==='keeper'||raw==='mechanic'||raw==='observation'||raw==='none'||raw==='auto'?raw:'auto';}
export function trackedSide(track:SideTrack,id:'keeper'|'mechanic'|'observation',stage:KeeperQuest|MechanicQuest|ObservationQuest){
  return (track==='auto'||track===id)&&(stage==='seeking'||stage==='return');
}
export type JournalProgress={mainCount:number;mainComplete:boolean;keeperQuest:KeeperQuest;mechanicQuest:MechanicQuest;observationQuest?:ObservationQuest;observationMask?:number;northQuest?:NorthQuest;northMask?:number;amberQuest?:AmberQuest};
export type JournalPhase='offered'|'active'|'return'|'done';
export type JournalFilter='all'|'current'|'available'|'completed';
export const JOURNAL_FILTERS:readonly {id:JournalFilter;label:string;empty:string}[]=[
  {id:'all',label:'Все',empty:'Нет известных заданий.'},
  {id:'current',label:'В работе',empty:'Нет принятых незавершённых заданий.'},
  {id:'available',label:'Доступно',empty:'Нет известных непринятых заданий.'},
  {id:'completed',label:'Выполнено',empty:'Нет выполненных заданий.'},
];
export type JournalEntry={id:JournalQuest;title:string;kind:string;status:string;hint:string;done:boolean;phase:JournalPhase};
const phase=(stage:KeeperQuest|MechanicQuest|ObservationQuest|NorthQuest):JournalPhase=>
  stage==='offered'?'offered':stage==='complete'?'done':stage==='return'?'return':'active';
export function journalFilterCounts(entries:readonly JournalEntry[]):Record<JournalFilter,number>{
  const counts={all:entries.length,current:0,available:0,completed:0};
  for(const entry of entries){
    if(entry.phase==='done')counts.completed++;
    else if(entry.phase==='offered')counts.available++;
    else counts.current++;
  }
  return counts;
}
export function filterJournal(entries:readonly JournalEntry[],filter:JournalFilter):readonly JournalEntry[]{
  if(filter==='available')return entries.filter(e=>e.phase==='offered');
  if(filter==='completed')return entries.filter(e=>e.phase==='done');
  // Return-ready tasks come first only in this explicit view. The default
  // keeps authored order; neither view can expose a hidden journal entry.
  if(filter==='current')return [...entries.filter(e=>e.phase==='return'),...entries.filter(e=>e.phase==='active')];
  return entries;
}
// State labels contain only the objective already communicated in play.
// Route/location advice is separate and displayed only after requesting a hint.
export function journalEntries(p:JournalProgress):JournalEntry[]{
  const side=(stage:KeeperQuest|MechanicQuest)=>stage==='offered'?'Не принято':stage==='seeking'?'В процессе · 0/1':stage==='return'?'Можно сдать · 1/1':'Выполнено';
  const observation=p.observationQuest??'offered',mask=p.observationMask??0;
  const entries:JournalEntry[]=[
    {id:'main',title:'Святилище ветра',kind:'Основная цель',status:p.mainComplete?'Выполнено':p.mainCount===3?'Активируй святилище · 3/3':`Кристаллы · ${p.mainCount}/3`,hint:p.mainComplete?'':p.mainCount===3?'Святилище — ромб на севере острова. Подойди и активируй.':'Ищи три синих ромба на миникарте; остальные кристаллы необязательны.',done:p.mainComplete,phase:p.mainComplete?'done':'active'},
    {id:'keeper',title:'Кристалл для Али',kind:'Побочная · +25 ◉',status:side(p.keeperQuest),hint:p.keeperQuest==='offered'?'Аля стоит у начальной тропы, слева от места появления.':p.keeperQuest==='seeking'?'Первый кристалл на тропе к каменным платформам.':p.keeperQuest==='return'?'Вернись к Але у начальной тропы за наградой.':'',done:p.keeperQuest==='complete',phase:phase(p.keeperQuest)},
    {id:'mechanic',title:'Ветер для Миро',kind:'Побочная · +15 ◉',status:side(p.mechanicQuest),hint:p.mechanicQuest==='offered'?'Миро ждёт у западной беседки.':p.mechanicQuest==='seeking'?'Следуй по указателям от беседки к ветряной станции.':p.mechanicQuest==='return'?'Вернись в западную беседку к Миро.':'',done:p.mechanicQuest==='complete',phase:phase(p.mechanicQuest)},
    {id:'observation',title:'Наблюдения за ветром',kind:'Побочная · +18 ◉',status:observation==='offered'?'Не принято':observation==='seeking'?`В процессе · ${observationCount(mask)}/2`:observation==='return'?'Можно сдать · 2/2':'Выполнено',hint:observation==='offered'?'Лея ждёт на центральной площади, у западного выхода.':observation==='seeking'?'Иди через западные ворота к двум флажкам. Подойди и нажми «Осмотреть».':observation==='return'?'Вернись к Лее на центральную площадь.':'',done:observation==='complete',phase:phase(observation)},
  ];
  if(observation==='complete'){
    const north=p.northQuest??'offered',n=p.northMask??0;
    entries.push({id:'north-watch',title:NORTH_WATCH.title,kind:`Побочная · +${NORTH_WATCH.reward} ◉`,
      status:north==='offered'?'Не принято':north==='seeking'?`В процессе · ${northCount(n)}/2`:north==='return'?'Можно сдать · 2/2':'Выполнено',
      hint:north==='offered'?'Лея на центральной площади предлагает проверить север острова.':north==='seeking'?'Победи ветряного стража (бирюзовый ромб) и пройди испытание духов (скрещённые клинки) на севере. Порядок любой.':north==='return'?'Вернись к Лее на центральную площадь.':'',done:north==='complete',phase:phase(north)});
  }
  const amber=validateAmberQuest(p.amberQuest);
  if(amber!=='hidden')entries.push({id:'amber-camp',title:'Потерянная сумка',kind:'Побочная · +'+AMBER_CAMP.reward+' ◉',status:side(amber),hint:amber==='offered'?'Орин находится в ветровом лагере Янтарной долины.':amber==='seeking'?'Орин обронил сумку на северном повороте кольцевой тропы. Подойди и забери её.':amber==='return'?'Вернись к Орину в ветровой лагерь.':'',done:amber==='complete',phase:phase(amber)});
  return entries;
}
