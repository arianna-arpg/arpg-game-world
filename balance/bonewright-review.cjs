const batch=require('./combat-popup-batch.cjs'),shared=require('./riftwork-review.cjs');
exports.entry=shared.entry+`
import {AMALGAMATION as surgeryPackage} from './packages/defs/amalgamation';
window.surgeryField=()=>surgeryPackage.world.overlay({seed:317,gate:()=>false});`;
exports.buildPlugins=shared.buildPlugins;
const organs=["heart","skull","ribs","claws","maw","legs","eyes","spine","gut","hide","lung","trigger_hand","powder_gut","chambered_eye"];
const builds=[["undying",["heart","ribs","hide"]],["cinder",["skull","gut","powder_gut"]],["pursuit",["claws","legs","eyes"]],["winter",["lung","maw","spine"]],["fusilier",["trigger_hand","chambered_eye","powder_gut","ribs"]]];
const cases=[{id:'bonewright-arrival',mode:'tools',parts:[],label:'The Bonewright unrolls its instruments'},
 ...organs.flatMap((g,i)=>['graft','rise'].map(mode=>({id:'bonewright-'+g.replaceAll('_','-')+'-'+mode,mode,g,i,parts:mode==='rise'?[organs[(i+3)%organs.length],organs[(i+7)%organs.length]]:[],label:mode==='rise'?'The last graft wakes the body':'A specimen is stitched into its grave'}))),
 ...builds.map(([name,parts])=>({id:'bonewright-'+name+'-fall',mode:'fall',parts,label:'The assembled sutures come loose'})),
 {"id":"bonewright-second-offering","mode":"graft","g":"lung","parts":["claws"],"slot":1,"label":"A folded lung reaches the second grave"},
 {"id":"bonewright-third-offering","mode":"graft","g":"maw","parts":["heart","ribs"],"count":4,"slot":2,"label":"The third offering crosses to its grave"},
 {"id":"bonewright-fourth-graft","mode":"rise","g":"chambered_eye","parts":["heart","trigger_hand","spine"],"count":4,"slot":2,"label":"A fourth graft completes the body"},
 {id:'bonewright-farewell',mode:'depart',parts:builds[4][1],label:'The Bonewright packs its instruments'}];
function encounter({id,mode,g,parts,label,before,reference,slot=0,count:requestedCount}){
 const {makeSimWorld,seedGlobalRandom,makeSkillInstance,SKILLS}=window.familyReview;
 const {arenaStage,camera,originalCaption}=window.pairedCombat,r=__game.renderer,opt=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
 const reset=seedGlobalRandom(207317),settings=[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels];
 try{
   const w=makeSimWorld('warrior',2951),p=w.player;p.level=38;w.meta.xpNeeded=10000000;p.invulnerable=true;w.clientActionHook=()=>{};
   const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
   const target=w.devMintTileset('meadow',0,16,{seed:773311}),z=w.zone;
   const field=window.surgeryField();w.sim.amalgamationField=field;
   const picking=mode==='graft'||mode==='rise',dying=mode==='fall'||mode==='depart';
   const registry=field.surge().parts,organ=registry.find(a=>a.id===g),offered=picking?[g,...registry.filter(a=>a.id!==g&&!parts.includes(a.id)).slice(0,2).map(a=>a.id)]:[];
   if(slot)offered.splice(slot,0,offered.shift());
   const count=requestedCount??(dying?parts.length:3);
   field.restore({seq:4,active:{id:'review-operating-field',zoneId:z.id,stage:parts.length,partsNeeded:count,chosenParts:[...parts],offered,
     quest:picking?'choose':dying?'boss':'offer',bossLifeFrac:1}});
   check(field.peek(),'could not restore the encounter');
   const center=reference?.center??arenaStage(w),origFar=w.farPoint.bind(w);
   w.farPoint=(range,...rest)=>range===field.surge().farFrom?{...center}:origFar(range,...rest);
   const start=w.doodads.length;
   if(mode!=='tools')w.placeAmalgamation(z);
   const receiving=slot?w.doodads.slice(start)[parts.length]?.pos:null;
   const spot=picking?w.amalgamPickSpots(center,offered)[slot].pos:null;
   const observer=spot??w.findFreeSpot({x:center.x-76,y:center.y+18},p.radius);p.pos={...observer};
   // The seed starts on the last instant of an actual offering dwell. Advance it at the shared marker.
   const updatePick=w.updateAmalgamation.bind(w);
   if(picking){
     if(!before){
       const seed=field.snapshot(),pending=w.flashes.length;
       w.graftAmalgamPart('missing-from-the-offer');
       check(JSON.stringify(field.snapshot())===JSON.stringify(seed)&&w.flashes.length===pending,'a rejected offering altered the encounter');
       const choices=window.roadReview.roadSnapshot(w,0).boneOfferings;
       check(choices?.length===offered.length&&choices.every((v,j)=>v.art===offered[j]),'remote offering silhouettes');
     }
     w.updateAmalgamation=()=>{};
     for(let j=0;j<35;j++)updatePick(1/60);
   }
   const boss=()=>w.actors.find(a=>!a.dead&&a.tag==='amalgam_boss'),necro=()=>w.actors.find(a=>a.tag==='amalgam_necromancer');
   const previous=dying?boss():null,oldNecro=necro(),at=previous?{...previous.pos}:center;
   const key='world:bonework_'+mode;
   const caption=mode==='tools'?'The Bonewright':picking?organ.label+(mode==='rise'?' grafted — the Amalgamation stirs!':' grafted.'):'The Amalgamation falls — the Bonewright fades, its study complete.';
   const title=organ?.label??(mode==='tools'||mode==='depart'?'The Bonewright':parts.map(id=>field.partById(id).label).join(' · '));
   const detail=mode==='tools'?'The Bonewright lays out its needle, shears and thread.':mode==='graft'?organ.label+' crosses from the selected offering into the waiting grave.':mode==='rise'?'The last graft joins the body. Its accumulated parts stay sewn in as it fights.':mode==='fall'?'The sutures slacken and the parts of this build settle around the fallen body.':'The tools fold into their wrap as their owner fades from the site.';
   const tiles=[],frames=[],rendered=new Set(),cam=camera(w,r,before,480,300,false),birth=24;
   opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
   opt.noticeChannels=Object.fromEntries(['events','world','war','civic'].map(k=>[k,before]));
   w.flashes=[];w.texts=[];w.notices=[];
   ctx.fillText=function(s,...a){rendered.add(s);return fill.call(this,s,...a);};
   let found,original,visiblePixels=0,payout=0;const promised=[];
   const mint=w.dropGemAt.bind(w);w.dropGemAt=(...a)=>{const n=w.drops.length;const result=mint(...a);if(a[5])promised.push(a[5].id);payout+=w.drops.length-n;return result;};
   for(let i=0;i<=174;i++){
     const undo=seedGlobalRandom(552913+i);
     try{
       if(picking&&i<birth)updatePick(1/60);
       if(i===birth){
         if(mode==='tools')w.placeAmalgamation(z);
         else if(picking){
           // Advance in gameplay-sized ticks through dwellReachable and the actual pick.
           for(let step=0;step<66&&field.peek().quest==='choose';step++)updatePick(1/60);
           check(field.peek()?.chosenParts.includes(g),'dwell did not graft '+g);
           check(mode==='rise'?boss()&&field.peek().quest==='boss':!boss()&&field.peek().quest==='offer','wrong stage or boss');
         }else{
           check(previous&&oldNecro,'completed build missing');
           const cleave=makeSkillInstance(SKILLS.cleave,1);
           for(let j=0;j<30&&!previous.dead;j++)w.resolveHit(p,cleave,previous,1,0,{physical:previous.maxLife()*300},true);
           const named=parts.flatMap(id=>{const drop=field.partById(id).drop;return [drop.skill,drop.support].filter(Boolean);});
           check(named.every(gem=>promised.includes(gem)),'missing a chosen part’s promised gem');
           check(previous.dead&&!field.peek()&&!w.amalgamSite&&w.ledger.amalgamations_completed===1&&payout>=2,'boss reward or site teardown');
         }
       }
       w.update(1/60);
     }finally{undo();}
     const matches=v=>v.fx===key||v.departure?.fx===key;
     if(i===birth){
       if(before)check(w.texts.some(v=>v.text===caption),'original caption missing '+caption+' '+w.texts.map(v=>v.text));
       else{
         const fx=w.flashes.find(matches),wire=window.roadReview.roadSnapshot(w,1).flashes.find(matches);
         check(fx&&wire,'missing world or network cue '+key);
         if(mode==='rise'||mode==='fall')check(JSON.stringify(wire.bonework?.parts)===JSON.stringify(mode==='rise'?[...parts,g]:parts),'build mismatch');
         if(mode==='rise')check(fx.arrivalActorId===boss().id,'rise detached from boss');
         if(picking){
           const grave=w.amalgamSite.graves[parts.length];
           const path=w.flashes.find(v=>v.fx==='world:bonework_graft')?.bonework?.target;
           check(path&&Math.hypot(path.x-grave.pos.x,path.y-grave.pos.y)<.01,'thread did not reach the committed grave');
           const remote=window.roadReview.roadSnapshot(w,2);
           check(!remote.boneOfferings?.length&&remote.cn?.some(row=>row.i===grave.curioNetId&&row.k===grave.kind),'remote grave or cleared offering');
         }
         if(mode==='graft')check(fx.bonework?.parts[0]===g&&Math.hypot(fx.pos.x-spot.x,fx.pos.y-spot.y)<.01,'specimen starts at wrong offering');
         if(picking)check(w.amalgamSite.graves[parts.length].kind==='bonewright_grave_spent','committed grave missing');
         if(mode==='depart')check(fx.departure&&Math.hypot(fx.pos.x-oldNecro.pos.x,fx.pos.y-oldNecro.pos.y)<1,'wrong departing figure');
         check(w.newsLog.some(v=>v.text===caption)&&!w.notices.some(v=>v.text===caption)&&!w.texts.some(v=>v.text===caption),'history routing');
         r.worldOnly=false;r.directorCinematic=false;rendered.clear();const restore=seedGlobalRandom(14213);try{r.render(w);}finally{restore();}
         check(!rendered.has(caption),'retired words on HUD');found=true;
       }
     }
     if(i%3)continue;
     const wide=slot&&mode==='graft'&&receiving;
     const focus=wide?{x:(spot.x+receiving.x)/2,y:(spot.y+receiving.y)/2}:mode==='rise'?(boss()?.pos??{x:center.x,y:center.y-44}):mode==='graft'?{x:center.x,y:center.y-69}:mode==='fall'?at:center;
     const span=wide?Math.max(172,Math.abs(spot.x-receiving.x)+74,1.6*Math.abs(spot.y-receiving.y)+85):mode==='graft'?242:mode==='rise'?198:mode==='tools'?190:172;
     r.worldOnly=true;r.directorCinematic=false;r.setBaseZoom(2);rendered.clear();
     const shot=()=>{const restore=seedGlobalRandom(82589+i);try{return cam.render(focus,span);}finally{restore();}};
     const tile=shot();
     if(!before&&mode==='rise'&&i===174){
       const body=boss(),saved=body.boneGrafts;let plain;
       try{body.boneGrafts=undefined;plain=shot();}finally{body.boneGrafts=saved;}
       const a=tile.getContext('2d').getImageData(0,0,480,300).data,b=plain.getContext('2d').getImageData(0,0,480,300).data;
       let pixels=0;for(let j=0;j<a.length;j+=4)if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>20)pixels++;
       check(pixels>=100,'settled parts invisible after the flash expired');
     }
     if(!before&&[45,69,96,120].includes(i)){
       const flashes=w.flashes;let control;try{w.flashes=flashes.filter(v=>!matches(v));control=shot();}finally{w.flashes=flashes;}
       const a=tile.getContext('2d').getImageData(0,0,480,300).data,b=control.getContext('2d').getImageData(0,0,480,300).data;
       let count=0;for(let j=0;j<a.length;j+=4)if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>20)count++;
       visiblePixels=Math.max(visiblePixels,count);
     }
     if(before&&w.texts.some(n=>n.text===caption)){
       originalCaption(r,opt,w,tile,focus,span,false,caption,rendered);
       if(!original&&rendered.has(caption))original=cam.still('Original announcement',caption,tile);
     }
     if(!before)check(!rendered.has(caption),'retired words on camera');
     tiles.push({tile});if([0,39,72,108,174].includes(i))frames.push(cam.still(({0:'Before',39:'First movement',72:'Work in progress',108:'Settlement',174:'Aftermath'})[i],detail,tile));
   }
   check(before?original:found&&visiblePixels>=100&&!w.flashes.some(v=>v.fx===key||v.departure?.fx===key),'missing visible transition, pixels '+visiblePixels);
   if(!before&&mode==='rise'){
     const survivor=boss(),state=window.roadReview.roadSnapshot(w,3);
     check(survivor&&JSON.stringify(survivor.boneGrafts)===JSON.stringify([...parts,g])&&state.actors.some(a=>JSON.stringify(a.boneGrafts)===JSON.stringify([...parts,g])),'settled grafts missing from live or network body');
   }
   const pairing={target,center,observer,parts,mode,birth},motion=cam.pack(tiles,[{label,seconds:birth/60}]);
   if(before)return {id,paired:true,pairing,motion,original};
   const sites=[{file:'src/engine/world.ts',line:mode==='tools'?16733:picking?16885:55149}];
   return {id,paired:true,motion,pairing,frames,defaultFrame:2,name:title+' · '+label,note:detail,previousCaption:caption,recordedAt:sites,archiveSites:sites,archiveOwner:id};
 }finally{ctx.fillText=fill;[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels]=settings;reset();}
}
exports.inspectBatches=(win,base,refresh)=>{
 const filter=process.env.POPUP_REVIEW_CASE?.split(','),selected=cases.filter(c=>!filter||filter.includes(c.id)),before=process.argv.includes('--bonewright-before');
 if(!selected.length)throw Error('No matching bonewright encounter');
 if(!before){
   const fs=require('node:fs'),path=require('node:path');
   for(const c of selected)c.reference=JSON.parse(fs.readFileSync(path.join(base,'combat-popup-review',c.id+'.original.json'),'utf8')).pairing;
 }
 return batch.captureEncounters(win,base,refresh,before,selected,encounter);
};
