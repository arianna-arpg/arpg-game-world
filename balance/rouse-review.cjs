// Paired native captures of a damaging hit rousing a dormant actor and its eligible kin.
const batch=require('./combat-popup-batch.cjs'),prior=require('./reinforcement-review.cjs');
exports.buildPlugins=prior.buildPlugins;
exports.entry=prior.entry+`
import {CONCLAVE} from './packages/defs/conclave';
import {MIGRATION} from './packages/defs/migration';
import {HOLDFAST} from './packages/defs/holdfast';
import {serializeSnapshot as rouseSnapshot} from './net/snapshot';
window.rouseReview={CONCLAVE,MIGRATION,HOLDFAST,rouseSnapshot};`;
const cases=[
  {
    "id": "rouse-ritual",
    "key": "ritual",
    "name": "Conclave cultist",
    "tag": "ritual_cultist",
    "monster": "conclave_cultist",
    "art": "brokenVotive",
    "caption": "The cultist turns on you!",
    "cue": "A ritual candle tips out of its wax cup; the wick gutters and a red blade comes up."
  },
  {
    "id": "rouse-herd",
    "key": "herd",
    "name": "Aurochs · adult",
    "tag": "migrant",
    "monster": "migration_aurochs",
    "art": "goreBrace",
    "caption": "The herd turns — the adults charge!",
    "cue": "The horns dip together and the forehooves scrape back through the dust."
  },
  {
    "id": "rouse-calf",
    "key": "calf",
    "name": "Aurochs · calf",
    "tag": "migrant",
    "monster": "migration_aurochs",
    "art": "calfKick",
    "caption": "The herd turns — the adults charge!",
    "cue": "The calf kicks a staggered pair of light divots behind it as it flees."
  },
  {
    "id": "rouse-hunter",
    "key": "hunter",
    "name": "Wayfarer hunter",
    "tag": "wayfarer",
    "monster": "wayfarer_hunter",
    "art": "nockedYew",
    "caption": "The wayfarers cry out!",
    "cue": "A nocked arrow draws back against a bending yew bow."
  },
  {
    "id": "rouse-pilgrim",
    "key": "pilgrim",
    "name": "Wayfarer pilgrim",
    "tag": "wayfarer",
    "monster": "wayfarer_pilgrim",
    "art": "pilgrimSatchel",
    "caption": "The wayfarers cry out!",
    "cue": "A travel satchel swings back and its loose straps stream behind the fleeing pilgrim."
  },
  {
    "id": "rouse-leaver",
    "key": "leaver",
    "name": "Wary extraction leaver",
    "tag": "extraction_leaver",
    "monster": "marrow_moth",
    "art": "heelFurrow",
    "caption": "It rounds on you!",
    "cue": "A hooked heel furrow and two braking cuts mark the leaver turning back into the fight."
  },
  {
    "id": "rouse-watch",
    "key": "watch",
    "name": "Freehold watch",
    "tag": "freehold_watch",
    "monster": "village_warden",
    "art": "watchBuckler",
    "caption": "The watch turns out!",
    "cue": "The watch swings a town-painted buckler out from the shoulder and braces behind it."
  },
  {
    "id": "rouse-camp",
    "key": "camp",
    "name": "Siege-camp watch",
    "tag": "hold_camp",
    "monster": "drowned_oarsman",
    "art": "tidalConch",
    "caption": "The camp stirs!",
    "cue": "A barnacled conch rocks forward and two beads of brine shiver free at its lip."
  },
  {
    "id": "rouse-toll",
    "key": "toll",
    "name": "Roadwarden Toll",
    "tag": "toll_bandit",
    "monster": "bandit_keeper",
    "art": "tollSteel",
    "caption": "The wardens draw steel!",
    "cue": "A blade slides clear of its leather scabbard and turns its edge toward the attacker."
  },
  {
    "id": "rouse-tithe",
    "key": "tithe",
    "name": "Durance Tithe-Gate",
    "tag": "toll_fiend",
    "monster": "brimstone_cantor",
    "art": "titheBrand",
    "caption": "The wardens draw steel!",
    "cue": "The jaws of a hot tithe iron open and close around an ember."
  },
  {
    "id": "rouse-sphinx",
    "key": "sphinx",
    "name": "Vault Sphinx",
    "tag": "vault_warden",
    "monster": "vault_sphinx",
    "art": "sphinxKeystone",
    "caption": "The stone remembers how to move.",
    "cue": "A sandstone brow shifts on its joints, sifting grit as its turquoise eye opens."
  },
  {
    "id": "rouse-kiln",
    "key": "kiln",
    "name": "Urnfather · waking coils",
    "tag": "kiln_sleeper",
    "monster": "urnfather",
    "art": "hoardScutes",
    "caption": "The hoard shifts. The coils were never stone.",
    "cue": "Overlapping clay scutes roll apart in sequence, exposing hot seams under the hoard."
  },
  {
    "id": "rouse-rime",
    "key": "rime",
    "name": "Rimeclad Elder",
    "tag": "rime_sleeper",
    "monster": "rimeclad_elder",
    "art": "rimeShoulders",
    "caption": "The ice CRACKS. The mountain under it turns.",
    "cue": "Cracks run out across the shoulder crust before two plates of ice slide free."
  },
  {
    "id": "rouse-sap",
    "key": "sap",
    "name": "Sap Sleeper",
    "tag": "sap_sleeper",
    "monster": "sap_sleeper",
    "art": "resinLids",
    "caption": "The sap-drunk thing unseals its eyes.",
    "cue": "Amber lids pull apart in sticky threads and the dark eyes catch the light."
  }
];

function record({id,key,name,tag,monster,caption,art,cue,before}){
  const {makeSimWorld,seedGlobalRandom,makeSkillInstance,SKILLS}=window.familyReview;
  const {updateAI,floatKinds}=window.popupBatch, api=window.rouseReview,dt=1/60;
  const check=(v,msg)=>{if(!v)throw Error(id+' '+msg);};
  const restore=seedGlobalRandom(45063),ctx=document.getElementById('game').getContext('2d'),write=ctx.fillText;
  try{
    const w=makeSimWorld('warrior',45063),r=__game.renderer,p=w.player;
    if(key==='tithe')w.enterUnderworld();else w.loadZone('crossroads');
    const at=window.pairedCombat.clearing(w,p,120);check(at,'no combat clearing');
    const packCtx={seed:45063,biomeSeed:1,dimension:w.zone.dimension,gate:()=>({active:true,share:1,pressure:1,ignitionMul:1,severityMul:1,concurrencyMul:1})};
    if(tag==='ritual_cultist')w.sim.conclaveField=api.CONCLAVE.world.overlay(packCtx);
    if(tag==='migrant')w.sim.migrationField=api.MIGRATION.world.overlay(packCtx);
    if(key==='toll'||key==='tithe'){
      w.sim.holdfastField=api.HOLDFAST.world.overlay(packCtx);
      w.holdfastSite={zoneId:w.zone.id,defId:key==='toll'?'bandit_tollgate':'durance_tithegate',lockId:'qa',keeperId:-1,banditIds:[],gateDoodads:[]};
    }
    function seat(def,offset,dy,young){
      let a;
      for(let i=0;i<100;i++){a=w.createMonster(def,12,'enemy');if(young===undefined||(a.brain?.type==='flee')===young)break;}
      check(young===undefined||(a.brain?.type==='flee')===young,'missing age variant');
      a.pos=w.findFreeSpot({x:at.x+offset,y:at.y+dy},a.radius,p.tier)??w.clampPos({x:at.x+offset,y:at.y+dy},a.radius);
      a.tag=tag;a.aiAnchor={...a.pos};a.facing=Math.PI;a.tier=p.tier;w.actors.push(a);return a;
    }
    const a=seat(monster,0,0,tag==='migrant'?key==='calf':undefined);
    const pack=['migrant','wayfarer','freehold_watch','hold_camp','toll_bandit','toll_fiend'].includes(tag);
    const other=key==='pilgrim'?'wayfarer_hunter':key==='hunter'?'wayfarer_pilgrim':key==='toll'?'bandit_cutthroat':key==='tithe'?'hellhound':monster;
    const near=pack||key==='ritual'?seat(other,key==='calf'?-90:82,key==='calf'?-92:-64,tag==='migrant'?key!=='calf':undefined):null;
    const far=pack?seat(other,520,30,tag==='migrant'?false:undefined):null;
    if(w.holdfastSite){w.holdfastSite.keeperId=a.id;w.holdfastSite.banditIds=[a.id,near.id,far.id];}
    p.pos=w.findFreeSpot({x:a.pos.x-a.radius-38,y:a.pos.y+8},p.radius,p.tier);p.invulnerable=true;
    const swing=makeSkillInstance(SKILLS.cleave,1),birth=18,n=120;
    const painted=new Set(),spoken=[],nativeText=w.text.bind(w);
    w.text=(...args)=>{spoken.push(args[1]);args[7]??=0;
      if(args[1]!==caption)return nativeText(...args);
      const undo=seedGlobalRandom(4893);try{return nativeText(...args);}finally{undo();}
    };
    ctx.fillText=function(s,...args){painted.add(s);return write.call(this,s,...args);};
    __game.settings().floatKinds=Object.fromEntries(floatKinds().map(f=>[f.id,before]));
    r.worldOnly=false;r.directorCinematic=false;
    const cam=window.pairedCombat.camera(w,r,before,480,300,false),tiles=[],frames=[];
    const markers=[{label:'Wounding hit',seconds:birth/60}],pairing={camera:[],placement:[p,a,near,far].filter(Boolean).map(b=>[b.defId??'hero',Math.round(b.pos.x),Math.round(b.pos.y)])};
    let original,wire=false;
    const threshold=tag==='ritual_cultist'||key==='toll'||key==='tithe';
    function hit(share){
      const old=a.life;
      for(let j=0;j<20&&a.life===old;j++)w.resolveHit(p,swing,a,1,0,{physical:a.maxLife()*share},true);
      check(a.life<old&&!a.dead,'the wound did not land safely');
    }
    for(let i=0;i<=n;i++){
      if(i===birth-5&&threshold){hit(.045);check(!a.aiAwakened&&!near?.aiAwakened,'glancing hit roused the cohort');}
      if(i===birth){
        check(!a.aiAwakened&&!near?.aiAwakened&&!far?.aiAwakened,'awoke before contact');
        if(threshold)a.life=a.maxLife()*.68;
        hit(threshold?.12:.07);
        check(a.aiAwakened&&!!near?.aiAwakened===pack&&!far?.aiAwakened,'wrong wake radius');
        if(!before){
          const matches=b=>!b?[]:w.flashes.filter(f=>String(f.fx).startsWith('world:')&&(f.arrivalActorId===b.id||
            (key==='leaver'&&f.fx==='world:'+art&&f.arrivalActorId===undefined&&f.pos.x===b.pos.x&&f.pos.y===b.pos.y)));
          check(matches(a).some(f=>f.fx==='world:'+art),'wrong cue '+matches(a).map(f=>f.fx));
          check(matches(near).length===(pack?1:0)&&matches(far).length===0,'unaffected actor marked');
          wire=api.rouseSnapshot(w,1).flashes.some(f=>(key==='leaver'?f.arrivalActorId===undefined:f.arrivalActorId===a.id)&&f.fx==='world:'+art);
          w.rouseOnWound(a);check(matches(a).filter(f=>f.fx==='world:'+art).length===1,'duplicate wake');
        }
      }
      if(i>=birth)for(const b of [a,near])if(b&&!b.dead)updateAI(b,w,dt);
      w.update(dt);
      if(i%3!==0)continue;
      const since=i-birth, t=Math.max(0,Math.min(1,(since-6)/21)),push=t*t*(3-2*t);
      const wide=Math.max(400,caption.length*8.6),span=wide+(Math.max(128,a.radius*5.8)-wide)*push;
      const focus=key==='leaver'?{x:(a.pos.x+at.x)*.5,y:(a.pos.y+at.y)*.5-7}:{x:a.pos.x,y:a.pos.y-7};
      pairing.camera.push([i,Math.round(focus.x),Math.round(focus.y),Math.round(span)]);
      function shoot(pos,size){const undo=seedGlobalRandom(8934+i);try{r.setBaseZoom(Math.min(3.6,660/size));return cam.render(pos,size);}finally{undo();}}
      const tile=shoot(focus,span);tiles.push({tile});
      if(before&&since===6){check(spoken.includes(caption)&&painted.has(caption),'missing original caption '+JSON.stringify(spoken));original=cam.still('Original reaction',caption,tile);}
      if(!before&&[6,18,30,42,60,90].includes(since)){
        frames.push(cam.still(({6:'First response',18:'Taking shape',30:'Fully readable',42:'Follow-through',60:'Settling',90:'In combat'})[since],cue,tile));
        if(since===30)frames.push(cam.still('Group at combat scale',cue,shoot({x:(p.pos.x+a.pos.x+(near??a).pos.x)/3,y:(p.pos.y+a.pos.y+(near??a).pos.y)/3},350)));
      }
    }
    check(before?!!original:wire&&!spoken.includes(caption)&&!painted.has(caption),'caption suppression or multiplayer cue');
    const motion=cam.pack(tiles,markers);
    return before?{id,original,motion,pairing,paired:true}:{id,name,note:cue,previousCaption:caption,frames,defaultFrame:2,motion,pairing,paired:true};
  } finally {ctx.fillText=write;restore();}
}
exports.inspectBatches=(win,base,refresh)=>{
  const selected=process.env.POPUP_REVIEW_CASE?.split(',');
  return batch.captureEncounters(win,base,refresh,process.argv.includes('--rouse-before'),cases.filter(c=>!selected||selected.includes(c.id)),record);
};
