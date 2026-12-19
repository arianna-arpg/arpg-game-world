// Staged promotions. Identity, pack rules, Nemesis manifestation, player
// visibility and all the actual painters come from the running game.
const batch=require('./combat-popup-batch.cjs');
exports.entry=require('./saga-review.cjs').entry+`
import { MAGIC_PACKS as insigniaPacks } from './data/magicPacks';
window.insigniaPacks=insigniaPacks;`;
const roster=[
 ["abyssal","abyssal_foldwright","Abyssal"],
 ["amalgam","seam_ripper","Amalgam"],
 ["bandit","wayward_vanguard","Bandit"],
 ["beast","migration_aurochs","Beast"],
 ["beastkin","beastkin_gorer","Horned Tribes"],
 ["bloomkin","petal_dancer","Bloomkin"],
 ["breach","breach_spawn","Breach"],
 ["carven","gourdling","Carven Court"],
 ["caulborn","caul_tick","Caulborn"],
 ["chattel","broken_ewe","Chattel"],
 ["chitin","chitin_lancer","Chitin"],
 ["coilborn","marsh_adder","Coilborn"],
 ["compact","hired_blade","Gilded Compact"],
 ["coven","cistern_crone","Coven"],
 ["crusade","crusade_footman","Crusade"],
 ["deep","deep_thresher","Deep"],
 ["demon","imp","Infernal Legion"],
 ["depthkin","depthkin_crawler","Depthkin"],
 ["eldritch","conclave_blood_demon","Eldritch"],
 ["elemental","ember_elemental","Unbound Elements"],
 ["emberkin","ashling","Emberkin"],
 ["flesh","lesser_ooze","Glut"],
 ["formic","formic_soldier","Formic Colony"],
 ["freehold","village_warden","Freeholds"],
 ["fungal","fungal_sporeling","Fungal"],
 ["galekin","cirrus_fingerling","Galekin"],
 ["geyserkin","vent_shaman","Geyserkin"],
 ["glimmerkin","glimmerling","Glimmerkin"],
 ["gloamborn","snuffwick","Gloamborn"],
 ["gnoll","gnoll_prowler","Gnoll Packs"],
 ["goblin","goblin_brute","Goblin Warband"],
 ["hollowborn","hollow_vanguard","Hollowborn"],
 ["jotun","yeti","Jotun"],
 ["junglekin","fern_stalker","Junglekin"],
 ["magpie","magpie_snatch","Magpie Kin"],
 ["marrowdrawn","marrow_moth","Marrowdrawn"],
 ["merefolk","mere_wisp","Merefolk"],
 ["mirrorkin","mirror_husk","Mirrorkin"],
 ["nightkin","vampire_thrall","Night Court"],
 ["occult","conclave_cultist","Occult"],
 ["plague","plague_carrier","Plague"],
 ["predator","veilstalker","Predator"],
 ["primeval","bell_keeper","Primeval"],
 ["rimebound","rime_hound","Rimebound"],
 ["riverbound","lorn_shade","Riverbound"],
 ["rootwild","rootwild_burrling","Rootwild"],
 ["sarcophate","sarcophate_legionary","Sand Sarcophate"],
 ["seraphic","cherub_wisp","Seraphic"],
 ["sirocco","mirage_dancer","Sirocco Court"],
 ["smoulder","smoulderling","Smoulderkin"],
 ["starfall","starfall_shardling","Starfall Court"],
 ["sylvan","sylvan_warden","Sylvan Court"],
 ["umbral","umbral_footpad","Umbral"],
 ["unaffiliated","hive_royal_guard","Unaffiliated"],
 ["undead","skeleton_warrior","Risen Host"],
 ["unrusted","brass_sentinel","Unrusted"],
 ["vacant","vacant_shell","Vacant"],
 ["vermin","gutter_rat","Vermin"],
 ["vesperkin","lumen_moth","Vesperkin"],
 ["wax","wax_footman","Wax"],
 ["wild","spitting_horror","Wilds"],
 ["wyrmkin","drake_wingspan","Wyrmkin"],
 ["zephyrid","mistwing_shrike","Zephyrid"]
];
const ranks=['marked','risen','dreaded','tyrant','deathless'];
const squads=['rallyheart','skirmishers','breachbearers','shifting_breach','siphon','lantern_bearers','vendetta','wardbound','arclink'];
const cases=[
 ...ranks.flatMap((k,rank)=>[false,true].map(royal=>({id:'insignia-'+k+(royal?'-returned':'-hunt'),rank,royal}))),
 ...roster.map(([family,monster,title])=>({id:'insignia-rank-'+family,family,monster,title})),
 ...squads.map(pack=>({id:'insignia-pack-'+pack.replaceAll('_','-'),pack}))
];
// Reference build only. Keep the previous canvas cache and chess symbol out of the live client.
exports.buildPlugins=mode=>!mode.endsWith('-before')?[]:[{
 name:'insignia-reference',enforce:'pre',transform(src,id){
   const path=id.split('?')[0].replaceAll('\\','/');
   const cut=(code,a,b,replacement)=>{
     const i=code.indexOf(a),j=code.indexOf(b,i+a.length);
     if(i<0||j<0)throw Error('Previous rank painter needs an update at '+a);
     return code.slice(0,i)+replacement+code.slice(j);
   };
   if(path.endsWith('/src/render/vis/saga.ts'))return cut(src,'  // Recognition passes through','  c.restore();','');
   if(!path.endsWith('/src/render/renderer.ts'))return;
   const oldSprite="function rarityRingSprite(radius: number, ring: string): HTMLCanvasElement {\n  const rq = Math.round((radius + 4) * 2) / 2;\n  const half = Math.ceil(rq + 22);\n  return baked(`rarityRing|${ring}|${rq}`, half * 2, half * 2, c => {\n    c.strokeStyle = ring;\n    c.lineWidth = 2.5;\n    c.shadowColor = ring;\n    c.shadowBlur = 8;\n    c.beginPath();\n    c.arc(0, 0, rq, 0, Math.PI * 2);\n    c.stroke();\n  });\n}\n\nfunction crownedGlyphSprite(fontPx: number, ring: string): HTMLCanvasElement {\n  const half = Math.ceil(fontPx + 12);\n  return baked(`crownedGlyph|${ring}|${fontPx}`, half * 2, half * 2, c => {\n    c.shadowColor = ring;\n    c.shadowBlur = 4;\n    c.fillStyle = ring;\n    c.font = `bold ${fontPx}px Verdana`;\n    c.textAlign = 'center';\n    c.textBaseline = 'alphabetic';\n    c.fillText('♛', 0, 0);\n  });\n}\n\n";
   const previous="    // Elite rarity: a glowing outline ring (colour by tier) + a crown for the\n    // apex Crowned champions — both baked via sprites.ts so live frames pay a\n    // single drawImage instead of per-actor Skia Gaussian blur shaders.\n    if (a.rarity) {\n      const ring = RARITY_DEFS[a.rarity].ring;\n      if (ring) {\n        if (typeof document !== 'undefined') {\n          const ringSpr = rarityRingSprite(a.radius, ring);\n          ctx.drawImage(ringSpr, -ringSpr.width / 2, -ringSpr.height / 2);\n          if (a.magicPack) {\n            drawMagicPackRole(ctx, a, world.time);\n            // The magicPack combat fold owns these pips, including co-op snapshots.\n            // A broken bond loses its pip; a Vendetta survivor gains up to three.\n            if (a.magicPackPower > 0) {\n              const tell = ({pipRadius:2.5,rimOffset:8,angleStep:.4});\n              const pipCol = MAGIC_PACKS[a.magicPack.mechanic]?.color ?? ring;\n              const pipSpr = rarityPipSprite(tell.pipRadius, pipCol, ring);\n              const pw = pipSpr.width / 2, ph = pipSpr.height / 2;\n              const distR = a.radius + tell.rimOffset;\n              for (let i = 0; i < a.magicPackPower; i++) {\n                const angle = -Math.PI / 2 + (i - (a.magicPackPower - 1) / 2) * tell.angleStep;\n                ctx.drawImage(pipSpr, Math.cos(angle) * distR - pw, Math.sin(angle) * distR - ph);\n              }\n            }\n          }\n          if (a.rarity === 'crowned') {\n            const fontPx = Math.round(a.radius * 1.15);\n            const cSpr = crownedGlyphSprite(fontPx, ring);\n            ctx.drawImage(cSpr, -cSpr.width / 2, -a.radius - 6 - cSpr.height / 2);\n          }\n        } else {\n          ctx.save();\n          ctx.strokeStyle = ring;\n          ctx.lineWidth = 2.5;\n          ctx.beginPath();\n          ctx.arc(0, 0, a.radius + 4, 0, Math.PI * 2);\n          ctx.stroke();\n          if (a.magicPack) drawMagicPackRole(ctx, a, world.time);\n          if (a.magicPack && a.magicPackPower > 0) {\n            const tell = ({pipRadius:2.5,rimOffset:8,angleStep:.4});\n            ctx.fillStyle = MAGIC_PACKS[a.magicPack.mechanic]?.color ?? ring;\n            for (let i = 0; i < a.magicPackPower; i++) {\n              const angle = -Math.PI / 2 + (i - (a.magicPackPower - 1) / 2) * tell.angleStep;\n              ctx.beginPath();\n              ctx.arc(Math.cos(angle) * (a.radius + tell.rimOffset), Math.sin(angle) * (a.radius + tell.rimOffset), tell.pipRadius, 0, Math.PI * 2);\n              ctx.fill();\n            }\n          }\n          if (a.rarity === 'crowned') {\n            ctx.fillStyle = ring;\n            ctx.font = `bold ${Math.round(a.radius * 1.15)}px Verdana`;\n            ctx.textAlign = 'center';\n            ctx.fillText('♛', 0, -a.radius - 6);\n          }\n          ctx.restore();\n        }\n      }\n    }\n\n";
   const oldPip="function rarityPipSprite(pipRadius: number, fillCol: string, shadowCol: string): HTMLCanvasElement {\n  const rq = Math.round(pipRadius * 2) / 2;\n  const half = Math.ceil(rq + 18);\n  return baked(`rarityPip|${fillCol}|${shadowCol}|${rq}`, half * 2, half * 2, c => {\n    c.fillStyle = fillCol;\n    c.shadowColor = shadowCol;\n    c.shadowBlur = 8;\n    c.beginPath();\n    c.arc(0, 0, rq, 0, Math.PI * 2);\n    c.fill();\n  });\n}\n\n";
   let code=cut(src.replaceAll('\r\n','\n'),'function rarityPipSprite(','type RemnantMark',oldSprite+oldPip);
   code=cut(code,'    // The insignia sits below','    // (The skeleton',"    const rankMode='crests' as string;\n"+previous);
   return cut(code,'    // Holding Inspect intentionally', '\n  }', "    this.queueLabel(a, `☠ ${a.name}`, tint, 16, { font: 'bold 12px Verdana', stroke: false });");
 }
}];
exports.cases=cases;
exports.inspectBatches=(win,dir,refresh)=>{
 const ids=process.env.POPUP_REVIEW_CASE?.split(',');
 const rows=cases.filter(c=>!ids||ids.includes(c.id));
 if(!rows.length)throw Error('No matching ranks');
 return batch.captureEncounters(win,dir,refresh,process.argv.includes('--insignia-before'),rows.map((x,i)=>({...x,first:i===0})),encounter);
};

async function encounter(row){
 const {id,before,rank,royal,monster,family,title,pack}=row,nem=rank!==undefined;
 const {makeSimWorld,seedGlobalRandom}=window.familyReview;
 const {formNemesis,touchSaga,NEMESIS_RANKS}=window.sagaReview;
 const {camera,arenaStage}=window.pairedCombat;
 const r=__game.renderer,opt=__game.settings(),check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
 const save=[r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim,r.hudMouse,r.directorClean,opt.enemyRankStyle];
 opt.enemyRankStyle="crests";
 const reset=seedGlobalRandom(8611);
 const ctx=r.ctx,fill=ctx.fillText;
 const seen=new Set();
 try{
   opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,false]));
   opt.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,false]));
   const w=makeSimWorld('warrior',2951),p=w.player;
   p.level=45;p.invulnerable=true;w.clientActionHook=()=>{};
   w.meta.xpNeeded=1e7;w.nextBearingAt=w.classClaimNextAt=Infinity;
   const zid=w.devMintTileset('meadow',0,16,{seed:773311});check(zid,'no arena');w.update(1/60);
   w.actors=[p];w.encounters=[];w.zone.objective={kind:'none'};w.objectiveDone=false;
   w.exits=[];w.shrines=[];w.altars=[];
   const at=arenaStage(w);p.pos={x:at.x-95,y:at.y+19};
   const enemies=[],levels=['crowned','rare','champion'];
   function mint(def){
     const a=w.createMonster(def,pack?100:26,'enemy');
     a.pos={x:at.x+enemies.length*44,y:at.y};
     w.actors.push(a);enemies.push(a);
   }
   let name,note;
   if(nem){
     const key=rank%2?'goblin_brute':'zombie',clan=rank%2?'goblin':'undead';
     const rec=formNemesis(touchSaga(w.account,w.meta.name),key,clan,'escaped',Math.random,{name:'Vesper Ash-Tooth'});
     rec.rank=rank;
     if(royal){rec.bornRarity='crowned';rec.bornAffixes=['bull_rush'];}
     w.spawnNemesisActor(rec,{name:w.meta.name,role:'self'},w.zone);
     const a=w.actors.find(a=>a.nemesis?.id===rec.id);check(a&&a.nemesis.mask===NEMESIS_RANKS[rank].mask,'manifestation');
     check(!royal||a.rarity==='crowned','lost rarity');
     enemies.push(a);
     name='Nemesis · '+NEMESIS_RANKS[rank].title+(royal?' · Crowned':'');
     note='The shoulder mask identifies the returning hunter. Aim at the hunter or hold Inspect to see the name.'+
       (royal?' The lower crown records the original rarity.':'');
   }else if(pack){
     for(let j=0;j<4;j++)mint('goblin_skirmisher');
     name=window.insigniaPacks[pack].name+' · Magic pack';
     note='The blue clasps mark pack members. The pack’s own links, active roles and earned pips remain separate.';
   }else{
     for(let j=0;j<3;j++)mint(monster);
     check((enemies[0].faction??'unaffiliated')===family,'wrong family '+enemies[0].faction);
     name=title+' · Elite ranks';
     note='Staged rank comparison. The Crowned foe leads, with a Rare above and a Champion below. The last part shows the health bars after injury.';
   }
   const spread=Math.max(1,...enemies.map(a=>a.radius/17));
   const span=(nem?241:pack?316:288)*spread,focus={x:at.x,y:at.y-4};
   const place=u=>{
     let j=0;
     for(const a of enemies){
       const x=nem?19:pack?[4,70,3,73][j]:[-10,63,63][j];
       const y=nem?0:pack?[-37,-39,38,37][j]:[0,-37,37][j];
       a.pos={x:at.x+(x+13-27*u)*spread,y:at.y+(y+4*Math.sin(u*4+j))*spread};
       a.facing=Math.atan2(p.pos.y-a.pos.y,p.pos.x-a.pos.x);j++;
     }
   };
   place(0);
   r.padAim=null;r.hudMouse={x:-999,y:-999};
   r.directorCinematic=false;r.worldOnly=!nem;r.directorClean=false;r.setBaseZoom(2);
   const cam=camera(w,r,before,480,300,true);
   const tiles=[],frames=[],trace=[],peak=34;
   ctx.fillText=function(txt,...args){seen.add(txt);return fill.call(this,txt,...args);};
   if(row.first)for(let i=0;i<42;i++){
     cam.render(focus,span);
     if(i%6===0)await new Promise(resolve=>setTimeout(resolve,180));
   }
   seen.clear();
   let original;
   for(let frame=0;frame<48;frame++){
     const restore=seedGlobalRandom(91121+frame);
     try{
       if(frame===4&&!nem){
         if(pack)check(w.promoteMagicPack(enemies,pack),'promotion refused');
         else enemies.forEach((a,j)=>w.promoteRarity(a,levels[j],{noAffixes:true}));
       }
       if(frame===26)enemies.forEach((a,j)=>{a.life=a.maxLife()*(.57+.09*j);});
       for(let sub=0;sub<2;sub++){
         const t=(frame*2+sub)/95;place(t*t*(3-2*t));w.update(1/60);
       }
       check(enemies.every(a=>!a.dead&&w.actors.includes(a)),'lost target');
       trace.push([w.time,...enemies.map(a=>[a.pos.x,a.pos.y,a.rarity??null,a.radius,a.life,a.magicPackPower??0])]);
       const tile=cam.render(focus,span);
       if(frame===peak)original=cam.still('Previous rank marker',name,tile);
       if([0,9,21,peak,47].includes(frame))frames.push(cam.still(name,(frame/30).toFixed(2)+' s',tile));
       tiles.push({tile});
     }finally{restore();}
   }
   const foe=enemies[0],oldName='☠ '+foe.name;
   if(nem){
     check(before?seen.has(oldName):!seen.has(oldName)&&!seen.has(foe.name),'automatic hunter label '+[...seen].join(' ').slice(-160));
     if(!before){
       const press=type=>window.dispatchEvent(new KeyboardEvent(type,{key:opt.keybinds.inspectTooltips,bubbles:true,cancelable:true}));
       try{press('keydown');cam.render(focus,span);check(seen.has(foe.name),'missing inspection');}finally{press('keyup');}
       seen.clear();cam.render(focus,span);check(!seen.has(foe.name),'inspect held');
       r.padAim={...foe.pos,lockId:foe.id};cam.render(focus,span);check(seen.has(foe.name),'missing aim');
     }
   }else check(enemies.every((a,i)=>a.rarity===(pack?'magic':levels[i])),'rank mismatch');
   const motion=cam.pack(tiles,[{label:name,seconds:peak/30}]);motion.fps=30;
   const pairing={trace,span,focus};
   if(before)return {id,paired:true,pairing,motion,original};
   return {id,paired:true,pairing,motion,name,frames,defaultFrame:3,
    previousCaption:nem?oldName:pack?'Magic rarity ring':'Crown glyph and rarity rings',note};
 }catch(e){return {error:id+' '+e.stack};}
 finally{
   ctx.fillText=fill;
   [r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim,r.hudMouse,r.directorClean,opt.enemyRankStyle]=save;
   reset();
 }
}

// All paired frames fit in a single temporary canvas. No second set of media.
if(process.versions.electron && process.argv.includes('--proof') && process.argv[1].endsWith('insignia-review.cjs')){
  const {app,BrowserWindow}=require('electron'),{makeTempDir}=require('../scripts/temp-dir.cjs');
  const path=require('node:path'),fs=require('node:fs');
  app.setPath('userData',makeTempDir('hollow-insignia-proof-'));app.disableHardwareAcceleration();
  app.whenReady().then(async()=>{
    const win=new BrowserWindow({show:false});
    try{
      await win.loadURL('about:blank');
      const n=Number(process.argv[process.argv.indexOf('--proof')+1]);
      const offset=Number(process.argv[process.argv.indexOf('--proof')+2]||0);
      const list=cases.slice(offset,offset+36).map(({id})=>{
        const row=JSON.parse(fs.readFileSync(path.join(__dirname,'reports','combat-popup-review',id+'.encounter.json'),'utf8'));
        return (n<0?row.original:row.frames[n]).image;
      });
      async function proof(list){
        const c=document.createElement('canvas'),w=224,h=140;
        c.width=w*6;c.height=h*Math.ceil(list.length/6);
        for(const [i,img] of list.entries()){
          const pic=new Image();pic.src=img;await pic.decode();
          c.getContext('2d').drawImage(pic,i%6*w,Math.floor(i/6)*h,w,h);
        }
        return c.toDataURL('image/jpeg',.94);
      }
      console.log(await win.webContents.executeJavaScript('('+proof.toString()+')('+JSON.stringify(list)+')'));
    }finally{win.destroy();}
  }).then(()=>app.exit(0),err=>{console.error(err);app.exit(1);});
}
