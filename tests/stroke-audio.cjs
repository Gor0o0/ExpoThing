const assert=require('node:assert/strict');
const {StrokeAudio,STROKE_SOUND_DURATION,CHARGED_SOUND_DURATION,SPECIAL_SOUND_SPECS}=require(process.argv[2]+'/stroke-audio.js');
const tick=async()=>{await Promise.resolve();await Promise.resolve();};
const player=()=>({isLoaded:true,currentTime:0,playing:false,volume:0,plays:0,pauses:0,
 play(){this.playing=true;this.plays++;},pause(){this.playing=false;this.pauses++;},
 seekTo(t){this.currentTime=t;return Promise.resolve();}});
const event=(id,combo,time,kind='slash')=>({id,combo,time,kind,x:0,y:0,z:0,angle:0});
async function run(){
 const p=[player(),player()],c=new StrokeAudio();
 c.update(p,[event(1,1,1,'hit'),event(2,3,1)],1,false,1);await tick();
 assert.equal(p[0].plays,0);assert.equal(p[1].plays,0);
 const a=event(3,1,1.1);c.update(p,[a],1.11,false,1);await tick();assert.equal(p[0].plays,1);
 c.update(p,[a],1.2,false,1);await tick();assert.equal(p[0].plays,1);
 c.update(p,[a],1.21,true,1);assert(!p[0].playing);
 c.update(p,[a],1.21,false,.5);await tick();assert.equal(p[0].plays,2);assert.equal(p[0].volume,.32);
 const b=event(4,2,1.45);p[0].currentTime=.35;c.update(p,[a,b],1.46,false,1);await tick();assert(p[0].playing);assert.equal(p[1].plays,1);
 // A released tail may overlap the following slash, but must end on time.
 p[1].currentTime=.52;c.update(p,[a,b],1.97,false,1);assert(!p[0].playing);assert(p[1].playing);
 c.update(p,[b],1.98,false,0);assert(!p[1].playing);
 let resolve;p[0].seekTo=t=>{p[0].currentTime=t;return new Promise(r=>resolve=r);};
 c.update(p,[event(5,1,2)],2.01,false,1);c.update(p,[],2.02,true,1);resolve();await tick();assert.equal(p[0].plays,2);
 c.update(p,[],0,false,1);assert(!p[0].playing&&!p[1].playing);
 const all=[player(),player(),player(),player()],grand=new StrokeAudio();
 const prep={...event(20,3,3.55),preparedAt:3.06};
 grand.update(all,[],3.05,false,1,prep);await tick();assert.equal(all[2].plays,0);
 grand.update(all,[],3.08,false,1,prep);await tick();assert.equal(all[2].plays,1);
 grand.update(all,[],3.13,false,1,undefined);assert(!all[2].playing);
 const prep2={...event(21,3,4.55),preparedAt:4.06};
 grand.update(all,[],4.08,false,1,prep2);await tick();assert.equal(all[2].plays,2);
 all[2].currentTime=.51;grand.update(all,[{...prep2,time:4.56}],4.57,false,1);await tick();assert.equal(all[2].plays,2);
 const prism={...event(22,4,5.55),preparedAt:5.19};
 all[2].currentTime=1.14;grand.update(all,[{...prep2,time:4.56}],5.20,false,1,prism);await tick();assert.equal(all[3].plays,1);assert(all[2].playing);
 all[2].currentTime=1.51;all[3].currentTime=.38;grand.update(all,[{...prep2,time:4.56},{...prism,time:5.55}],5.57,false,1);await tick();assert.equal(all[3].plays,1);assert(all[2].playing);
 grand.update(all,[{...prep2,time:4.56},{...prism,time:5.55}],5.61,false,1);assert(!all[2].playing);
 grand.update(all,[{...prism,time:5.55}],6.55,false,1);assert(!all[3].playing);
 // Slow renderer: audio got ahead. Correct the existing event to the
 // simulation age, without triggering a second attack or stale restart.
 const lag=new StrokeAudio(),lp=[player()];
 const l=event(42,1,7);
 lag.update(lp,[l],7.01,false,1);await tick();
 lp[0].currentTime=.48;
 lag.update(lp,[l],7.19,false,1);await tick();
 assert(Math.abs(lp[0].currentTime-.19)<.001);assert.equal(lp[0].plays,1);
 lp[0].playing=false;lp[0].currentTime=.88;
 lag.update(lp,[l],7.40,false,1);await tick();
 assert(Math.abs(lp[0].currentTime-.40)<.001);assert.equal(lp[0].plays,2);
 lag.update(lp,[l],7.87,false,1);assert(!lp[0].playing);
 const heavy=[player(),player(),player(),player(),player(),player()],h=new StrokeAudio();
 const g=event(101,1,10,'heavy'),strike=event(102,1,10.525,'heavystrike');
 h.update(heavy,[g],10.01,false,1);await tick();assert.equal(heavy[4].plays,1);assert.equal(heavy[5].plays,0);
 h.update(heavy,[g],10.52,false,1);await tick();assert.equal(heavy[5].plays,0);
 heavy[4].currentTime=.53;h.update(heavy,[g,strike],10.54,false,1);await tick();
 assert(heavy[4].playing&&heavy[5].playing);assert.equal(heavy[5].plays,1);
 h.update(heavy,[g,strike],10.55,true,1);assert(!heavy[4].playing&&!heavy[5].playing);
 h.update(heavy,[g,strike],10.56,false,.5);await tick();assert(heavy[4].playing&&heavy[5].playing);assert.equal(heavy[5].volume,.32);
 h.update(heavy,[g,strike],10.57,false,0);assert(!heavy[4].playing&&!heavy[5].playing);
 h.update(heavy,[],10.60,false,1);await tick();assert(!heavy[4].playing&&!heavy[5].playing);
 h.update(heavy,[event(103,0,11,'counter'),event(104,0,11,'counterstrike'),event(105,0,11,'hit')],11.01,false,1);
 await tick();assert(!heavy[4].playing&&!heavy[5].playing);
 assert.deepEqual(CHARGED_SOUND_DURATION,[.60,.98]);
 assert.deepEqual(STROKE_SOUND_DURATION,[.86,.72,1.53,1.34]);
 const extra=Array.from({length:14},player),ex=new StrokeAudio();
 const types=['skill','skillburst','plungecharge','plunge','recallburst','counter','counterstrike','perfectdodge'];
 assert.deepEqual(SPECIAL_SOUND_SPECS.map(v=>v[0]),types);
 // No sound for a future event, ordinary enemy hit, or one of several
 // travelling swords. Their grouped recallburst is the sole sound cue.
 ex.update(extra,[event(1,0,20,'hit'),event(2,0,20,'recall'),event(3,0,22,'skill')],20,false,1);await tick();
 assert(extra.every(p=>p.plays===0));
 let time=23;
 for(let k=0;k<types.length;k++,time+=2){
  const a=event(10+k,0,time,types[k]);
  ex.update(extra,[a],time+.012,false,1);await tick();assert.equal(extra[6+k].plays,1);
  ex.update(extra,[a],time+.03,false,1);await tick();assert.equal(extra[6+k].plays,1);
  assert(extra.slice(0,6).every(p=>p.plays===0));
  assert(extra[6+k].playing&&extra[6+k].volume===.64);
  ex.update(extra,[a],time+.04,true,1);assert(!extra[6+k].playing);
  ex.update(extra,[a],time+.04,false,.5);await tick();assert(extra[6+k].playing&&extra[6+k].volume===.32);
  ex.update(extra,[a],time+.05,false,0);assert(!extra[6+k].playing);
  ex.update(extra,[],time+.07,false,1);await tick();assert(!extra[6+k].playing);
 }
 const dive=event(50,0,42,'plungecharge'),landing=event(51,0,42.31,'plunge'),recall=event(55,0,42.31,'recallburst');
 ex.update(extra,[dive],42.01,false,1);await tick();assert(extra[8].playing);
 const count=extra[10].plays;
 ex.update(extra,[landing,event(52,0,42.31,'recall'),event(53,0,42.31,'recall'),event(54,0,42.31,'recall'),recall],42.32,false,1);await tick();
 assert(!extra[8].playing&&extra[9].playing&&extra[10].playing);assert.equal(extra[10].plays,count+1);
 ex.update(extra,[landing,recall],42.33,false,1);await tick();assert.equal(extra[10].plays,count+1);
 ex.update(extra,[],42.34,false,1);assert(extra.every(p=>!p.playing));
 console.log('PASS: all eight special cues play only for their own actual events; grouped recall, cancel, pause, mute, reset');
 console.log('PASS: independent slash sounds, no generic hit, one trigger per event, pause/mute/reset, prepared release continuity and cancellation');
}
run().catch(e=>{console.error(e);process.exit(1);});
