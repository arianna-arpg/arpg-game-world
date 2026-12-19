const batch=require('./combat-popup-batch.cjs');
exports.entry=require('./field-dispatch-review.cjs').entry+`
import {regionKind as quenchRegion} from './world/regions';
window.quenchRegion=quenchRegion;`;
const previousWriter="    if (lifted && row.text) {\n      this.text(vec(a.pos.x, a.pos.y - a.radius - 6), row.text, row.color ?? DOUSE_CFG.color, 12);\n    }";
const visualWriter="    if (lifted && row.quenchArt) {\n      const form = row.quenchArt;\n      if (row.showRecoveryArt) this.stagedMoment(quenchKey(form, surge), a.pos, a.radius, row.color ?? DOUSE_CFG.color,\n        QUENCH_CUES[form].seconds, a.facing, a.tier);\n      if (row.text) void rand(-10, 10); // Retain the former floater's seeded jitter draw.\n    } else if (lifted && row.text) {\n      this.text(vec(a.pos.x, a.pos.y - a.radius - 6), row.text, row.color ?? DOUSE_CFG.color, 12);\n    }";
exports.buildPlugins=mode=>mode.endsWith('-before')?[{name:'original-water-relief',enforce:'pre',transform(src,id){
  if(!id.split('?')[0].replaceAll('\\','/').endsWith('/src/engine/world.ts'))return;
  if(!src.includes(visualWriter))throw Error('Water recovery writer moved');
  return src.replace(visualWriter,previousWriter);
}}]:[];
const water=[
  [
    "pool",
    "water",
    "Fresh water",
    "meadow",
    "Two curls of steam slip off the hot surface while droplets fall back between them.",
    712
  ],
  [
    "soul",
    "soul_water",
    "River of Souls",
    "river_of_souls",
    "Pale reflections stretch below the surface and carry the last glint of heat away.",
    728
  ],
  [
    "tide",
    "tide_pool",
    "Tide pool",
    "brine_flats",
    "A broken line of sea foam washes across the embers and draws back into beads.",
    759
  ],
  [
    "depth",
    "deep_water",
    "Deep sea",
    "deepsea",
    "Silver bubbles carry warm cores up from the seabed. The cores cool as the bubbles ascend.",
    1066
  ],
  [
    "shelf",
    "lake_shallows",
    "Lake shelf",
    "meadow",
    "Low overlapping wavelets sweep through the heat, then spread thin across the shelf.",
    1084
  ]
];
const cases=water.flatMap(([form,region,label,terrain,note,line])=>['scorch','stroke'].map(heat=>({
  id:'quench-'+form+'-'+heat,form,region,terrain,line,heat,note,
  name:label+(heat==='scorch'?' · the last scorch fades':' · heatstroke breaks'),
})));

for (const heat of ['scorch','stroke']) {
  const base=cases.find(c=>c.form==='pool'&&c.heat===heat);
  cases.push({...base,screen:true,id:'quench-screen-'+heat,name:heat==='scorch'?'Scorch recedes from the screen':'Heatstroke clears from the screen'});
}
function encounter({id,form,region,terrain,line,heat,name,before,screen=false}){
  const note=screen?'The full player view follows the active heat through recovery. The water stays quiet when the heat is gone.':'The heat clears from the affected body on the final douse beat. The water keeps its ordinary motion.';
  const {makeSimWorld,seedGlobalRandom}=window.familyReview,{camera,arenaStage,originalCaption}=window.pairedCombat;
  const r=__game.renderer,settings=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
  const saved=[r.directorFocus,r.directorCinematic,r.worldOnly,settings.floatKinds,settings.noticeChannels];
  const undo=seedGlobalRandom(94021), check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
  try {
    const w=makeSimWorld('warrior',94021),p=w.player;p.invulnerable=true;w.meta.xpNeeded=1e8;
    const zid=w.devMintTileset(terrain,0,8,{seed:81442,...(form==='shelf'?{layoutType:'lakeshore'}:{})});check(zid,'no zone');
    const stage=arenaStage(w), grid=form!=='pool'&&form!=='tide';
    let at=stage;
    if(grid){
      let best=Infinity;
      for(let y=90;y<w.arena.h-90;y+=18)for(let x=90;x<w.arena.w-90;x+=18){
        const score=Math.hypot(x-stage.x,y-stage.y);if(score>=best)continue;
        const around=[[0,0],[16,0],[-16,0],[0,16],[0,-16]];
        if(!around.every(([dx,dy])=>w.walk?.regionAt?.(x+dx,y+dy)===region&&!w.groundAt({x:x+dx,y:y+dy})&&!w.pointInSolid({x:x+dx,y:y+dy},8,0)))continue;
        at={x,y};best=score;
      }
      check(Number.isFinite(best),'generated terrain missing '+region+' '+w.zone.layoutType);
    } else {w.addTempGround(at,region,74,60,{shallow:true});w.markDoodadsChanged();}
    const enemy=w.createMonster('yoke_mauler',3,'enemy');enemy.invulnerable=true;
    const severe=heat==='stroke',subject=severe&&!screen?enemy:p,other=subject===p?enemy:p;
    subject.pos={...at};other.pos=w.findFreeSpot(w.clampPos({x:at.x+39,y:at.y+5},other.radius),other.radius);w.actors.push(enemy);
    const wet=window.quenchRegion(region).douses,caption=wet.text;
    const fx='world:quench_'+form+'_'+(severe?'surge':'quiet');
    const issued=[],seen=new Set(),speak=w.text.bind(w);
    w.text=(pos,txt,...args)=>{issued.push(txt);return speak(pos,txt,...args);};
    ctx.fillText=function(txt,...args){seen.add(txt);return fill.call(this,txt,...args);};
    settings.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    settings.noticeChannels=Object.fromEntries(['events','world','war','civic','titans'].map(k=>[k,before]));
    w.flashes=[];w.texts=[];w.notices=[];
    const cam=camera(w,r,before,480,300,true),focus={x:at.x+8,y:at.y-3},span=170;
    r.worldOnly=!screen;r.directorCinematic=true;r.directorFocus=focus;r.setBaseZoom(2);
    const draw=i=>{const restore=seedGlobalRandom(4057+i);try{if(!screen)return cam.render(focus,span);r.render(w);const tile=document.createElement("canvas");tile.width=480;tile.height=300;tile.getContext("2d").drawImage(r.canvas,0,0,480,300);return tile;}finally{restore();}};
    for(let j=0;j<8;j++)draw(j);
    const stills=[],tiles=[];let birth=-1,original,peak=0,sawIntermediate=false,contact,wasHot=false,screenWasHot=false;
    const hot=()=>severe?subject.statuses.some(s=>s.id==='heatstroke'):w.scorchOf(subject)>0;
    for(let i=0;i<=222;i++){
      const restore=seedGlobalRandom(41577+i);
      try{
        if(i===24){
          if(severe)subject.applyStatus('heatstroke',0,1,'combat scorch');
          else w.scorchFeed(subject,screen?8:2.2);
        }
        w.update(1/60);
      }finally{restore();}
      const bar=w.scorchOf(subject);peak=Math.max(peak,bar);
      if(!severe&&peak>2&&bar>0&&bar<1.5)sawIntermediate=true;
      if(hot())wasHot=true;
      const cue=w.flashes.find(f=>f.fx===fx),spoken=issued.includes(caption);
      if(!before)check(!spoken&&!cue,'recovery emitted a caption or flash');
      if(birth<0&&(before?spoken:wasHot&&!hot())){
        birth=i;contact={...subject.pos};
        check((grid?subject.gridRegion:subject.groundKind)===region,'different water resolved');
        check(severe?!subject.statuses.some(s=>s.id==='heatstroke'):sawIntermediate&&bar===0,'cue disagrees with recovery');
        if(!before){
          const packet=window.odysseyCourse.campaignPacket(w,1);
          check(!packet.flashes.some(f=>f.fx===fx),'broadcast a finishing flash');
        }
      }
      if(i%3)continue;
      seen.clear();const tile=draw(i);
      if(screen&&r.frameFx.some(f=>f.id==="sunscorched"||f.id==="heatstroke"))screenWasHot=true;
      if(screen&&birth>=0)check(!r.frameFx.some(f=>f.id==="sunscorched"||f.id==="heatstroke"),"stale heat overlay");
      if(before&&birth>=0){
        if(!screen)originalCaption(r,settings,w,tile,focus,span,false,caption,seen);
        if(!original&&(seen.has(caption)||(screen&&issued.includes(caption)&&w.texts.some(v=>v.text===caption))))original=cam.still('Original recovery message',caption,tile);
      } else if(!before){
        check(!seen.has(caption),'text drawn');
      }
      const age=i-birth;
      const label=i===0?'Before relief':i===222?'Water settles':birth<0?'':age>=9&&age<12?'First contact':age>=24&&age<27?'Heat gives way':age>=51&&age<54?'Cooling':'';
      if(label)stills.push(cam.still(label,note,tile));tiles.push({tile});
    }
    check(birth>24 && wasHot && (!screen||screenWasHot) && (before?original:!hot()),'trigger or visibility '+JSON.stringify({birth,screenWasHot,peak,sawIntermediate,pos:subject.pos,at,ground:subject.groundKind,grid:subject.gridRegion,issued}));
    const pairing={zid,at,focus,birth,contact},motion=cam.pack(tiles,[{label:name,seconds:birth/60}]);
    if(before)return{id,paired:true,pairing,original,motion};
    const sites=[{file:'src/world/regions.ts',line},{file:'src/engine/world.ts',line:64762}];
    return{id,name,note,paired:true,pairing,previousCaption:caption,archiveOwner:id,archiveSites:sites,recordedAt:sites,defaultFrame:2,frames:stills,motion};
  }finally{ctx.fillText=fill;[r.directorFocus,r.directorCinematic,r.worldOnly,settings.floatKinds,settings.noticeChannels]=saved;undo();}
}
exports.inspectBatches=(win,dir,refresh)=>{
  const selected=process.env.POPUP_REVIEW_CASE?.split(',');
  return batch.captureEncounters(win,dir,refresh,process.argv.includes('--water-quench-before'),
    cases.filter(c=>!selected||selected.includes(c.id)),encounter);
};
