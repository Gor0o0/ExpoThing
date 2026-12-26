import type { WindEvent } from './effects';
import type { UltimateAudioPort } from './ultimate-audio';

// Natural release tails overlap a following combo attack; canceled
// preparations still stop immediately. Durations match the authored MP3s.
export const STROKE_SOUND_DURATION=[.86,.72,1.53,1.34] as const;
export const CHARGED_SOUND_DURATION=[.60,.98] as const;
// Temporary audio for the remaining real combat event types. Keep the
// original six slots and their exact durations intact. The recall group
// emits one sound even if three swords return at once.
export const SPECIAL_SOUND_SPECS=[
  ['skill',.68],['skillburst',1.04],['plungecharge',.78],['plunge',.92],
  ['recallburst',.86],['counter',.46],['counterstrike',.88],['perfectdodge',.36],
] as const satisfies readonly (readonly [WindEvent['kind'],number])[];
const duration=[...STROKE_SOUND_DURATION,...CHARGED_SOUND_DURATION,...SPECIAL_SOUND_SPECS.map(v=>v[1])];
const eventKind=(i:number):WindEvent['kind']=>i<4?'slash':i===4?'heavy':i===5?'heavystrike':SPECIAL_SOUND_SPECS[i-6][0];
type Slot={event?:WindEvent;active:boolean;pending:boolean;generation:number;volume:number;lastId:number;lastCheck:number};
const slot=():Slot=>({active:false,pending:false,generation:0,volume:-1,lastId:-Infinity,lastCheck:-1});

// Each normal attack uses its own player. For 1/2, actual slash events
// trigger the sound. For 3/4, the captured geometric formation shares
// the same event id before and after release, so its early pulses are audible.
export class StrokeAudio {
  private slots=duration.map(()=>slot());
  private lastTime=-1;
  private stopSlot(player:UltimateAudioPort|null,s:Slot){
    if(s.active||s.pending){s.active=false;s.pending=false;s.lastCheck=-1;s.generation++;
      try{player?.pause();}catch{/* Audio is optional. */}
    }
  }
  stop(players:readonly (UltimateAudioPort|null)[]){
    this.slots.forEach((s,i)=>this.stopSlot(players[i]??null,s));
  }
  update(players:readonly (UltimateAudioPort|null)[],events:readonly WindEvent[],now:number,paused:boolean,level:number,windup?:WindEvent){
    if(now<this.lastTime-.001){
      this.stop(players);this.slots=duration.map(()=>slot());
    }
    this.lastTime=now;
    this.slots.forEach((s,i)=>{
      const player=players[i];if(!player)return;
      let released:WindEvent|undefined;
      for(let j=events.length-1;j>=0;j--){const candidate=events[j];if(candidate.kind===eventKind(i)&&(i>=4||candidate.combo===i+1)&&candidate.time<=now){released=candidate;break;}}
      const prepared=i>=2&&i<4&&windup?.combo===i+1&&windup.preparedAt!==undefined&&windup.preparedAt<=now?windup:undefined;
      const e=prepared&&(!released||prepared.id>released.id)?prepared:released;
      if(e&&e.id>s.lastId){this.stopSlot(player,s);s.event=e;s.lastId=e.id;}
      else if(e&&s.event?.id===e.id)s.event=e;
      // If the player interrupts a preparation before the matching actual
      // slash release, immediately stop it; there must be no phantom chime.
      if(i>=2&&i<4&&s.event&&s.event.preparedAt!==undefined&&s.event.id!==prepared?.id&&
          !events.some(v=>v.kind==='slash'&&v.id===s.event?.id)){
        this.stopSlot(player,s);s.event=undefined;
      }
      // Separately committed preparations and releases stop when their
      // actual event disappears (respawn or the plunge's landing).
      // Generic hit markers and individual recall swords never trigger
      // duplicate sounds. Each distinct event kind has its own slot.
      if(i>=4&&s.event&&!events.some(v=>v.id===s.event?.id&&v.kind===s.event.kind)){
        this.stopSlot(player,s);s.event=undefined;
      }
      const age=s.event?now-(i>=2&&i<4?s.event.preparedAt??s.event.time:s.event.time):Infinity;
      const desired=age>=0&&age<duration[i]&&!paused&&level>0;
      if(!desired){this.stopSlot(player,s);return;}
      try{
        const volume=Math.max(0,Math.min(1,level))*.64;
        if(volume!==s.volume){player.volume=volume;s.volume=volume;}
        if(!player.isLoaded||s.pending)return;
        if(!s.active){
          s.active=true;s.lastCheck=age;
          this.seek(player,s,age,true);
        }else if(age-s.lastCheck>=.10){
          s.lastCheck=age;
          // Rendering can be slower than wall clock (e.g. software GL).
          // Keep the release tail aligned to gameplay, without constant seeks
          // when a phone is running at normal speed. Never replay a hit:
          // correction resumes at the existing event's current elapsed age.
          if(age<duration[i]-.07&&(!player.playing||Math.abs(player.currentTime-age)>.15))
            this.seek(player,s,age,!player.playing);
        }
      }catch{this.stopSlot(player,s);}
    });
  }
  private seek(player:UltimateAudioPort,s:Slot,age:number,play:boolean){
    const id=++s.generation;s.pending=true;
    Promise.resolve(player.seekTo(age)).then(()=>{
      if(id!==s.generation||!s.active)return;
      s.pending=false;
      if(play)player.play();
    }).catch(()=>{if(id===s.generation){s.pending=false;s.active=false;}});
  }
}
