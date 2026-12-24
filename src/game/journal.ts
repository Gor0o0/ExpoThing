import type { KeeperQuest } from './quest';
import type { MechanicQuest } from './mechanic';
import { observationCount, type ObservationQuest } from './observation';

export type SideTrack='auto'|'keeper'|'mechanic'|'observation'|'none';
export type JournalQuest='main'|'keeper'|'mechanic'|'observation';
export const TRACK_OPTIONS:readonly {id:SideTrack;label:string}[]=[{id:'auto',label:'Авто'},{id:'keeper',label:'Аля'},{id:'mechanic',label:'Миро'},{id:'observation',label:'Лея'},{id:'none',label:'Нет'}];
export function validateTrack(raw:unknown):SideTrack{return raw==='keeper'||raw==='mechanic'||raw==='observation'||raw==='none'||raw==='auto'?raw:'auto';}
export function trackedSide(track:SideTrack,id:'keeper'|'mechanic'|'observation',stage:KeeperQuest|MechanicQuest|ObservationQuest){
  return (track==='auto'||track===id)&&(stage==='seeking'||stage==='return');
}
export type JournalProgress={mainCount:number;mainComplete:boolean;keeperQuest:KeeperQuest;mechanicQuest:MechanicQuest;observationQuest?:ObservationQuest;observationMask?:number};
export type JournalEntry={id:JournalQuest;title:string;kind:string;status:string;hint:string;done:boolean};
// State labels contain only the objective already communicated in play.
// Route/location advice is separate and displayed only after requesting a hint.
export function journalEntries(p:JournalProgress):JournalEntry[]{
  const side=(stage:KeeperQuest|MechanicQuest)=>stage==='offered'?'Не принято':stage==='seeking'?'В процессе · 0/1':stage==='return'?'Можно сдать · 1/1':'Выполнено';
  const observation=p.observationQuest??'offered',mask=p.observationMask??0;
  return [
    {id:'main',title:'Святилище ветра',kind:'Основная цель',status:p.mainComplete?'Выполнено':p.mainCount===3?'Активируй святилище · 3/3':`Кристаллы · ${p.mainCount}/3`,hint:p.mainComplete?'':p.mainCount===3?'Святилище — ромб на севере острова. Подойди и активируй.':'Ищи три синих ромба на миникарте; остальные кристаллы необязательны.',done:p.mainComplete},
    {id:'keeper',title:'Кристалл для Али',kind:'Побочная · +25 ◉',status:side(p.keeperQuest),hint:p.keeperQuest==='offered'?'Аля стоит у начальной тропы, слева от места появления.':p.keeperQuest==='seeking'?'Первый кристалл на тропе к каменным платформам.':p.keeperQuest==='return'?'Вернись к Але у начальной тропы за наградой.':'',done:p.keeperQuest==='complete'},
    {id:'mechanic',title:'Ветер для Миро',kind:'Побочная · +15 ◉',status:side(p.mechanicQuest),hint:p.mechanicQuest==='offered'?'Миро ждёт у западной беседки.':p.mechanicQuest==='seeking'?'Следуй по указателям от беседки к ветряной станции.':p.mechanicQuest==='return'?'Вернись в западную беседку к Миро.':'',done:p.mechanicQuest==='complete'},
    {id:'observation',title:'Наблюдения за ветром',kind:'Побочная · +18 ◉',status:observation==='offered'?'Не принято':observation==='seeking'?`В процессе · ${observationCount(mask)}/2`:observation==='return'?'Можно сдать · 2/2':'Выполнено',hint:observation==='offered'?'Лея ждёт на центральной площади, у западного выхода.':observation==='seeking'?'Иди через западные ворота к двум флажкам. Подойди и нажми «Осмотреть».':observation==='return'?'Вернись к Лее на центральную площадь.':'',done:observation==='complete'},
  ];
}
