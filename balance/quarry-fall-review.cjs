const batch=require('./combat-popup-batch.cjs'),hunt=require('./hunt-retreat-review.cjs');
exports.entry=hunt.entry;
exports.buildPlugins=hunt.buildPlugins;
const cases=Object.entries({
 "gorehorn": [
  "wilds_behemoth",
  "splitHoof",
  "The Gorehorn’s last hoofbeat",
  "A split hoof presses into the earth. Two clods settle on either side of the cleft."
 ],
 "knucker": [
  "hunt_knucker",
  "scaleLoop",
  "The Knucker uncoils",
  "A tapering ribbon of shed scales uncoils in one traveling bend. A final ripple spreads beneath it."
 ],
 "barghest": [
  "hunt_barghest",
  "sootPad",
  "The Barghest goes cold",
  "Embers gutter in a soot-black pad. Five wisps lift from the last print."
 ],
 "wendigo": [
  "hunt_wendigo",
  "longDigits",
  "The Wendigo releases its grip",
  "Four long fingers rake through the litter and open, leaving pale splinters."
 ],
 "roc": [
  "hunt_roc",
  "downwash",
  "The Roc’s last downstroke",
  "A primary feather rocks twice, settles, and stills inside two fading puffs of dust."
 ],
 "chimera": [
  "hunt_chimera",
  "mixedSpoor",
  "The Chimera’s last spoor",
  "Paw, cloven hoof, and scales settle in different directions around one final impact."
 ],
 "draugr": [
  "hunt_draugr",
  "ironHeel",
  "The Draugr’s iron heel falls",
  "An iron greave drops, tips, and sends two fine frost cracks through the ground."
 ]
}).map(([key,[monster,shape,label,detail]])=>({id:'quarry-fall-'+key,monster,shape,label,detail}));
function encounter({id,monster,shape,label,detail,before,reference}){
 const check=(v,m)=>{if(!v)throw Error(id+' '+m);};
 const {camera,originalCaption,arenaStage}=window.pairedCombat,{seedGlobalRandom,makeSkillInstance,SKILLS}=window.familyReview;
 const restore=seedGlobalRandom(72139),r=__game.renderer,opt=__game.settings(),canvas=document.getElementById('game').getContext('2d'),fill=canvas.fillText;
 const saved=[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels];
 try{
   const w=window.startHuntReview(1907),p=w.player,hf=w.sim.huntField,def=hf.surge().beasts.find(b=>b.defId===monster);
   const zone='crossroads';
   hf.restore({seq:1,hunt:{id:'final-pursuit',beastDefId:monster,faction:def.faction,lairZoneId:zone,lairCoord:{x:0,y:0},currentZoneId:zone,revealed:true,tracksTotal:1,tracksFound:1,lifeFrac:1,phaseIdx:-1}});
   w.loadZone(zone);w.spawnHuntBeast(hf.beastIn(zone));
   const quarry=w.huntBeast;check(quarry?.tag==='hunt_beast'&&quarry.defId===monster,'wrong quarry');p.invulnerable=true;w.meta.xpNeeded=10000000;
   const at=reference?.at??arenaStage(w);
   quarry.pos=w.findFreeSpot(w.clampPos(at,quarry.radius),quarry.radius);p.pos=w.findFreeSpot(w.clampPos({x:quarry.pos.x-58,y:quarry.pos.y+15},p.radius),p.radius);p.tier=quarry.tier;
   const observer={...p.pos},birth=24,tiles=[],frames=[],painted=new Set(),cam=camera(w,r,before,480,300,false);
   const caption=quarry.name+' is slain — the hunt is won!',key='world:huntSign_'+shape+'_slain';
   opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));opt.noticeChannels=Object.fromEntries(['events','world','war','civic'].map(k=>[k,before]));
   w.texts=[];w.notices=[];w.flashes=[];canvas.fillText=function(s,...args){painted.add(s);return fill.call(this,s,...args);};
   const prior=w.ledger.hunt_beasts_slain??0;let original,proof,visible=0,deathAt;
   for(let i=0;i<=174;i++){
     const undo=seedGlobalRandom(6711+i);
     try{
       if(i===birth){
         deathAt={...quarry.pos};const skill=makeSkillInstance(SKILLS.cleave,1);
         for(let k=0;k<50&&!quarry.dead;k++)w.resolveHit(p,skill,quarry,1,0,{physical:quarry.maxLife()*800},true);
         check(quarry.dead&&!hf.peek()&&!w.huntBeast&&w.ledger.hunt_beasts_slain===prior+1,'native hunt did not end');
       }
       for(const a of w.actors)if(a!==p&&!a.dead)window.popupBatch.updateAI(a,w,1/60);
       w.update(1/60);
     }finally{undo();}
     if(i===birth){
       if(before)check(w.texts.some(t=>t.text===caption),'original missing '+caption);
       else{
         const fx=w.flashes.find(v=>v.fx===key);
         check(fx&&Math.hypot(fx.pos.x-deathAt.x,fx.pos.y-deathAt.y)<1&&window.quarrySnapshot(w,1).flashes.some(v=>v.fx===key),'wrong death sign or wire');
         check(!w.texts.some(v=>v.text===caption)&&w.newsLog.some(v=>v.text===caption),'history routing');
         r.worldOnly=false;r.directorCinematic=false;painted.clear();r.render(w);check(!painted.has(caption),'announcement painted on HUD');proof=true;
       }
     }
     if(i%3)continue;
     const origin=deathAt??quarry.pos,focus={x:origin.x-4,y:origin.y},span=164;
     r.worldOnly=true;r.directorCinematic=false;r.setBaseZoom(2);painted.clear();
     const shot=()=>{const back=seedGlobalRandom(5531+i);try{return cam.render(focus,span);}finally{back();}};
     const tile=shot();
     if(!before&&[45,69,96,120].includes(i)){
       const flashes=w.flashes;let other;try{w.flashes=flashes.filter(v=>v.fx!==key);other=shot();}finally{w.flashes=flashes;}
       const a=tile.getContext('2d').getImageData(0,0,480,300).data,b=other.getContext('2d').getImageData(0,0,480,300).data;
       let n=0;for(let j=0;j<a.length;j+=4)if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>20)n++;visible=Math.max(visible,n);
     }
     if(before&&w.texts.some(v=>v.text===caption)){
       originalCaption(r,opt,w,tile,focus,span,false,caption,painted);if(!original&&painted.has(caption))original=cam.still('Original hunt victory',caption,tile);
     }
     if(!before)check(!painted.has(caption),'retired victory painted');
     tiles.push({tile});if([0,39,72,108,174].includes(i))frames.push(cam.still(({0:'Before',39:'First movement',72:'Quarry sign',108:'Settlement',174:'Aftermath'})[i],detail,tile));
   }
   check(before?original:proof&&visible>=100&&!w.flashes.some(v=>v.fx===key),'hidden ending '+visible);
   const motion=cam.pack(tiles,[{label,seconds:birth/60}]),pairing={zone,at,monster,birth,observer,deathAt};
   if(before)return {id,paired:true,pairing,motion,original};
   const sites=[{file:'src/engine/world.ts',line:55037},{file:'src/engine/world.ts',line:54912}];
   return {id,paired:true,pairing,motion,frames,defaultFrame:2,name:label,note:detail,previousCaption:caption,recordedAt:sites,archiveSites:sites,archiveOwner:id};
 }finally{canvas.fillText=fill;[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels]=saved;restore();}
}
exports.entry+=`
import {serializeSnapshot as quarrySnapshot} from './net/snapshot';
window.quarrySnapshot=quarrySnapshot;`;
exports.inspectBatches=(win,base,refresh)=>{
 const filter=process.env.POPUP_REVIEW_CASE?.split(','),selected=cases.filter(c=>!filter||filter.includes(c.id)),before=process.argv.includes('--quarry-falls-before');
 if(!selected.length)throw Error('No matching hunt');
 if(!before){
   const fs=require('node:fs'),path=require('node:path');
   for(const c of selected)c.reference=JSON.parse(fs.readFileSync(path.join(base,'combat-popup-review',c.id+'.original.json'),'utf8')).pairing;
 }
 return batch.captureEncounters(win,base,refresh,before,selected,encounter);
};