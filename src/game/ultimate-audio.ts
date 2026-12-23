import { ULT_DURATION } from './animation';

export type UltimateAudioPort = {
  isLoaded:boolean; currentTime:number; playing:boolean; volume:number;
  play():void; pause():void; seekTo(seconds:number):Promise<void>;
};

// Audio follows the *simulation* clock, rather than a menu animation. A
// generation token prevents a queued seek from starting sound after pause,
// reset, mute or component disposal.
export class UltimateAudio {
  private active=false;
  private generation=0;
  private pending=false;
  private lastCheck=-1;
  private volume=-1;
  private lastElapsed=-1;
  stop(player:UltimateAudioPort){
    if(this.active||this.pending){
      this.active=false;
      this.pending=false;
      this.generation++;
      try{player.pause();}catch{/* Audio unavailable; gameplay is unaffected. */}
    }
    this.lastCheck=-1;
    this.lastElapsed=-1;
  }
  update(player:UltimateAudioPort,left:number,paused:boolean,level:number){
    const shouldPlay=left>0&&!paused&&level>0;
    if(!shouldPlay){this.stop(player);return;}
    const elapsed=Math.max(0,ULT_DURATION-left);
    if(this.lastElapsed>=0&&elapsed<this.lastElapsed-.15)this.stop(player);
    this.lastElapsed=elapsed;
    try{
      const volume=Math.max(0,Math.min(1,level))*.72;
      if(volume!==this.volume){player.volume=volume;this.volume=volume;}
      if(!player.isLoaded||this.pending)return;
      if(!this.active){
        this.active=true;
        this.lastCheck=elapsed;
        this.seek(player,elapsed,true);
      }else if(elapsed-this.lastCheck>=.35){
        this.lastCheck=elapsed;
        // Correct only substantial drift; never seek every frame.
        // Leave the last short tail alone as the player completes.
        if(elapsed<ULT_DURATION-.20&&Math.abs(player.currentTime-elapsed)>.30)
          this.seek(player,elapsed,!player.playing);
      }
    }catch{/* No audio module, asset or device must block the game. */}
  }
  private seek(player:UltimateAudioPort,time:number,play:boolean){
    const id=++this.generation;
    this.pending=true;
    Promise.resolve(player.seekTo(time)).then(()=>{
      if(id!==this.generation||!this.active)return;
      this.pending=false;
      if(play)player.play();
    }).catch(()=>{
      if(id===this.generation){this.pending=false;this.active=false;}
    });
  }
}
