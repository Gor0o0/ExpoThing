'use strict';
const assert=require('node:assert/strict');const dir=process.argv[2];const {coopWindNotice}=require(dir+'/coop-objective-hud.js'),{WIND_PADS}=require(dir+'/coopRoom.js');
const wind={pads:[null,null],openMs:0},at={...WIND_PADS[0],hp:5};
assert(!coopWindNotice(false,null,wind));assert(!coopWindNotice(false,at,null));assert(coopWindNotice(true,null,wind));assert(coopWindNotice(true,{...at,x:42.8,z:-7},wind));
for(const pad of WIND_PADS){assert(coopWindNotice(false,{...pad,hp:5},wind));assert(coopWindNotice(false,{...pad,hp:5},{pads:[0,1],openMs:5000,used:[false,false]}));assert(!coopWindNotice(false,{...pad,hp:0},wind));assert(!coopWindNotice(false,{...pad,hp:5,y:pad.y+2},wind));}
assert(!coopWindNotice(false,{x:42.8,z:-7,y:2.16,hp:5},wind));assert(!coopWindNotice(false,{x:-25,z:29,y:2.15,hp:5},wind));
console.log('PASS default objectives unchanged; hidden mode retains both reachable wind interactions, no distant/unreachable prompts');
