// Matched gameplay, camera and inputs for shrines and standing fields.
// Run the same world rules for both versions. Only the drawing changes.
const batch=require('./combat-popup-batch.cjs');
exports.entry=require('./cadencehud-review.cjs').entry+`
import { SHRINES as gifts, ALTARS as fields } from './data/shrines';
window.votiveReview={gifts,fields};`;
const titles={"approach":"Approach","drink":"First touch","pass":"Pass unclaimed","enter":"Enter the field","contest":"Both sides inside","leave":"Leave the field","close":"At the slab"};
const keys=["swiftness","wrath","stoneskin","barrage","renewal","wrath_altar","haste_altar","bulwark_altar","blood_altar","storm_altar","gilded_altar","mending_altar","still_altar"];
const cases=keys.flatMap(key=>{
  const altar=key.endsWith('_altar');
  const stages=altar?['enter','contest','leave','close']:['approach','drink','pass'];
  return stages.map(stage=>({stage,altar,key,id:'votive-'+key.replaceAll('_','-')+'-'+stage}));
});
const notes={
  "swiftness": "A turquoise flight feather stirs over the stone. Its blessing speeds movement, attacks and casting.",
  "wrath": "A blade set alight marks a temporary increase to damage.",
  "stoneskin": "The two granite plates lock together over a shield. Taking the gift raises armour and reduces damage taken.",
  "barrage": "A sheaf of arrows fans open. The next volleys gain an extra projectile and travel faster.",
  "renewal": "Two leaves cradle a blue drop. The blessing restores life and mana over time.",
  "wrath_altar": "The blades cross when the field has occupants. Everyone inside deals and takes more damage.",
  "haste_altar": "Winged brass opens over the slab. Both sides move, attack and cast faster in reach of the stones.",
  "bulwark_altar": "Two plates close round the boss. The field gives everyone armour at the cost of movement speed.",
  "blood_altar": "Blood runs into a chalice. The field grants leech and stops life regeneration.",
  "storm_altar": "The tips of two conductors brighten before the field calls down lightning. The strike marker shows where it will land.",
  "gilded_altar": "A sovereign turns over a pile of gold. The field increases incoming damage and kills can spill extra loot.",
  "mending_altar": "A leaf-wreathed cross pulses as the altar heals. Allies and enemies share the same pulse.",
  "still_altar": "Sand runs through a turning hourglass. Movement, attacks and casting all slow inside this field."
};
// Recreate the orb, pulse and original labels only in the comparison build.
exports.buildPlugins=mode=>[{
 name:'votive-reference',enforce:'pre',transform(source,id){
   const file=id.split('?')[0].replaceAll('\\','/');
   if(!mode.endsWith('-before'))return;
   if(file.endsWith('/src/render/renderer.ts')){
     const code=source.replace('const relic = s.def.relic;', 'const relic = undefined;')
       .replace('const kind = votiveKind(al);','const kind = undefined;');
     if(code===source)throw Error('Missing votive painters');
     return {code,map:null};
   }
   if(file.endsWith('/src/engine/world.ts'))return {
     code:source.replace("if (!s.def.relic) this.flashes.push({ fx: worldMoment('shrineBlessing')","this.flashes.push({ fx: worldMoment('shrineBlessing')"),map:null
   };
 }
}];
exports.cases=cases;
exports.inspectBatches=async(win,dir,refresh)=>{
 const ids=process.env.POPUP_REVIEW_CASE?.split(',');
 const rows=cases.filter(c=>!ids||ids.includes(c.id));
 if(!rows.length)throw Error('No matching shrine or altar');
 const takes=rows.map((row,i)=>({...row,note:notes[row.key],keys:i===0?keys:null,label:titles[row.stage]}));
 return batch.captureEncounters(win,dir,refresh,process.argv.includes('--votive-before'),takes,encounter);
};

async function encounter(row){
 const {id,before,altar,key,stage}=row;
 const {makeSimWorld,seedGlobalRandom}=window.familyReview;
 const {camera,clearing}=window.pairedCombat;
 const {gifts,fields}=window.votiveReview;
 const r=__game.renderer,opt=__game.settings(),check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
 const save=[r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim,r.hudMouse];
 const reset=seedGlobalRandom(8611);
 const method=altar?'drawAltars':'drawShrines';
 const native=r[method],prior=Object.getOwnPropertyDescriptor(r,method);
 const seen=new Set();
 try{
   if(row.keys)check(row.keys.slice().sort().join(',')===[...gifts,...fields].map(d=>d.id).sort().join(','),'catalogue changed');
   opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,false]));
   opt.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,false]));
   const def=(altar?fields:gifts).find(d=>d.id===key);
   const w=makeSimWorld('warrior',32871);w.loadZone('crossroads');
   const p=w.player;
   w.meta.xpNeeded=1e7;w.nextBearingAt=w.classClaimNextAt=Infinity;
   w.actors=[p];w.encounters=[];w.zone.objective={kind:'none'};w.exits=[];
   const at=clearing(w,p,245,[],390);
   check(at,'no clearing');
   const stand={pos:{...at},def,tier:p.tier,...(altar?{affected:new Set()}:{used:false})};
   w.altars=altar?[stand]:[];w.shrines=altar?[]:[stand];
   const contested=stage==='contest',close=stage==='close';
   if(def.mend)stand.mendTimer=.96;
   if(def.bolts)stand.boltTimer=.48;
   p.sheet.setBase('life',10000);p.fillResources();p.life*=.7;
   let foe;
   if(contested){
     foe=w.createMonster('zombie',1,'enemy');foe.tier=p.tier;foe.life*=.65;
     foe.pos={x:at.x+75,y:at.y-33};w.actors.push(foe);
   }
   const locate=t=>{
     const u=t*t*(3-2*t);
     let x,y;
     if(altar){
       const r=def.radius+p.radius;
       x=close?-63:contested?-94+26*u:stage==='enter'?-r-25+105*u:-r+65-103*u;
       y=close?19:contested?32:14;
     }else{
       x=stage==='pass'?-93+186*u:stage==='drink'?-101+77*Math.min(1,u*1.54):-125+72*u;
       y=stage==='pass'?56:stage==='drink'?12:7;
     }
     p.pos={x:at.x+x,y:at.y+y};p.facing=stage==='leave'?Math.PI:0;
   };
   locate(0);
   r.padAim=null;r.hudMouse={x:-999,y:-999};
   r.directorCinematic=false;r.worldOnly=true;r.setBaseZoom(altar&&!close?1.35:2);
   // The review crops away the general HUD. Have this one painter use
   // its live label policy, including the original in-world labels.
   r[method]=function(...args){
     const mode=this.worldOnly,c=this.ctx,fill=c.fillText;
     this.worldOnly=false;
     c.fillText=function(txt,...rest){seen.add(txt);return fill.call(this,txt,...rest);};
     try{return native.apply(this,args);}finally{c.fillText=fill;this.worldOnly=mode;}
   };
   const cam=camera(w,r,before,480,300,true);
   const focus={x:at.x+(altar?(close?-12:contested?0:-75):-18),y:at.y-11};
   const span=altar?(close?202:contested?635:458):252;
   const tiles=[],frames=[],trace=[],name=def.name+' · '+row.label;
   if(row.keys)for(let i=0;i<42;i++){
     cam.render(focus,span);
     if(i%6===0)await new Promise(resolve=>setTimeout(resolve,200));
   }
   let original;
   const entered=new Set(),against=new Set(),buffs=new Set();
   const meter=()=>[w.time,p.pos.x,p.pos.y,stand.used??null,[...(stand.affected||[])],stand.boltTimer??null,stand.mendTimer??null,p.life,foe?.life??null];
   for(let frame=0;frame<48;frame++){
     const restore=seedGlobalRandom(91121+frame);
     try{
       for(let sub=0;sub<2;sub++){
         locate((frame*2+sub)/95);w.update(1/60);
       }
       if(altar){
         const inField=stand.affected.has(p.id);
         entered.add(inField);against.add(!!foe&&stand.affected.has(foe.id));
         check(inField===p.sheet.hasSource('altar:0')||!def.mods.length,'source mismatch');
       }else{
         const active=p.buffs.has('shrine_'+key);buffs.add(active);
         check(active===stand.used,'consumption mismatch');
       }
       trace.push(meter());
       const tile=cam.render(focus,span);
       if(frame===16)original=cam.still('Original label',name,tile);
       if([0,11,16,29,47].includes(frame))frames.push(cam.still(name,(frame/30).toFixed(2)+' s',tile));
       tiles.push({tile});
     }finally{restore();}
   }
   if(altar){
     check(entered.has(true),'missed field');
     if(!close&&!contested)check(entered.has(false)&&stand.affected.has(p.id)===(stage==='enter'),'boundary');
     if(contested)check(against.has(true)&&stand.affected.has(foe.id),'enemy unaffected');
   }else check(buffs.has(false)&&stand.used===(stage==='drink'),'wrong shrine result');
   check(before?seen.has(def.name):!seen.size,'label state '+[...seen]);
   if(!before){
     const press=type=>window.dispatchEvent(new KeyboardEvent(type,{key:opt.keybinds.inspectTooltips,bubbles:true,cancelable:true}));
     try{
       press('keydown');cam.render(focus,span);
       check(seen.has(def.name)===!stand.used,'inspection name mismatch');
     }finally{press('keyup');}
     seen.clear();cam.render(focus,span);
     check(!seen.size,'held label after release');
   }
   const motion=cam.pack(tiles,[{label:name,seconds:16/30}]);motion.fps=30;
   const pairing={trace,span};
   if(before)return {id,paired:true,pairing,motion,original};
   return {id,paired:true,pairing,motion,name,frames,defaultFrame:2,previousCaption:def.name,
     note:row.note};
 }catch(e){return {error:id+' '+e.stack};}
 finally{
   if(prior)Object.defineProperty(r,method,prior);else delete r[method];
   [r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim,r.hudMouse]=save;
   reset();
 }
}

// All paired frames fit in a single temporary canvas. No second set of media.
if(process.versions.electron && process.argv.includes('--proof') && process.argv[1].endsWith('votive-review.cjs')){
  const {app,BrowserWindow}=require('electron'),{makeTempDir}=require('../scripts/temp-dir.cjs');
  const path=require('node:path'),fs=require('node:fs');
  app.setPath('userData',makeTempDir('hollow-votive-proof-'));app.disableHardwareAcceleration();
  app.whenReady().then(async()=>{
    const win=new BrowserWindow({show:false});
    try{
      await win.loadURL('about:blank');
      const n=Number(process.argv[process.argv.indexOf('--proof')+1]);
      const list=cases.map(({id})=>{
        const row=JSON.parse(fs.readFileSync(path.join(__dirname,'reports','combat-popup-review',id+'.encounter.json'),'utf8'));
        return (n<0?row.original:row.frames[n]).image;
      });
      async function proof(list){
        const c=document.createElement('canvas'),w=200,h=125;
        c.width=w*5;c.height=h*Math.ceil(list.length/5);
        for(const [i,img] of list.entries()){
          const pic=new Image();pic.src=img;await pic.decode();
          c.getContext('2d').drawImage(pic,i%5*w,Math.floor(i/5)*h,w,h);
        }
        return c.toDataURL('image/jpeg',.94);
      }
      console.log(await win.webContents.executeJavaScript('('+proof.toString()+')('+JSON.stringify(list)+')'));
    }finally{win.destroy();}
  }).then(()=>app.exit(0),err=>{console.error(err);app.exit(1);});
}
