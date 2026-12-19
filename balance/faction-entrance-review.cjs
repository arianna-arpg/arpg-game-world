// Native scene and War Below captures. Both sides use the same terrain, roll,
// formation and camera. Only rendered gallery output is kept after review.
const batch=require('./combat-popup-batch.cjs'),road=require('./road-approach-review.cjs');
exports.buildPlugins=road.buildPlugins;
exports.entry=road.entry+`
import {HellWarField as EntryWar} from './packages/overlays/hellWar';
import {lordDef as entryLord} from './packages/lords';
window.entryReview={EntryWar,entryLord};`;
const rows=[
  {
    "faction": "undead",
    "art": "barrowHands",
    "monster": "zombie",
    "cue": "Pale hands break through a split in the road, curl into the soil, and haul the dead upward.",
    "id": "entry-undead",
    "kind": "road",
    "name": "The unnumbered dead · underworld hands",
    "caption": "something risen drags itself from the ditch…"
  },
  {
    "faction": "demon",
    "art": "pitBrand",
    "monster": "imp",
    "cue": "Three ember brands draw inward as a translucent demon condenses above the scorched seam.",
    "id": "entry-demon",
    "kind": "road",
    "name": "The pit host · pit rite",
    "caption": "something small and burning claws out of the dark…"
  },
  {
    "faction": "goblin",
    "art": "grassBlind",
    "monster": "goblin_skirmisher",
    "cue": "Tall grassy stalks part around a crouching skirmisher, then spring back as its outline resolves.",
    "id": "entry-goblin",
    "kind": "road",
    "name": "Goblinkin · grass blind",
    "caption": "a goblin skulks out of the grass…"
  },
  {
    "faction": "beastkin",
    "art": "perchBound",
    "monster": "beastkin_chaser",
    "cue": "A runner drops from a broken perch, lands on its hooves, and kicks up two fans of grit.",
    "id": "entry-beastkin",
    "kind": "road",
    "name": "The Horned Tribes · perch leap",
    "caption": "a horned shape breaks from the treeline…"
  },
  {
    "faction": "carven",
    "art": "gourdRoot",
    "monster": "gourdling",
    "cue": "Split earth peels around a wriggling gourd, trailing coiled roots and pumpkin leaves.",
    "id": "entry-carven",
    "kind": "road",
    "name": "The walking harvest · root bed",
    "caption": "something grins in the field-rows…"
  },
  {
    "faction": "chitin",
    "art": "broodFlight",
    "monster": "chitin_skimmer",
    "cue": "Translucent veined wings beat on a banking descent and fold against the shell on landing.",
    "id": "entry-chitin",
    "kind": "road",
    "name": "The Seethe · brood flight",
    "caption": "something clicks low in the grass…"
  },
  {
    "faction": "gnoll",
    "art": "packScramble",
    "monster": "gnoll_prowler",
    "cue": "A low, sideways bound carries the prowler out of a dark den over a trail of fresh pad marks.",
    "id": "entry-gnoll",
    "kind": "road",
    "name": "The laughing packs · den bound",
    "caption": "laughter, low and wrong, out in the dark…"
  },
  {
    "id": "below-surtash-front",
    "name": "Surtash · the marshal",
    "lord": "surtash",
    "kind": "front",
    "art": "kilnMarch",
    "cue": "Coal tongs open around a traveling ember.",
    "monster": "marshal_surtash"
  },
  {
    "id": "below-surtash-court",
    "name": "Surtash · the throne",
    "lord": "surtash",
    "kind": "court",
    "art": "pyreDais",
    "cue": "A stepped pyre builds upward and its coals kindle from base to crown.",
    "monster": "lord_surtash"
  },
  {
    "id": "below-vormaul-front",
    "name": "Vormaul · the marshal",
    "lord": "vormaul",
    "kind": "front",
    "art": "capstan",
    "cue": "A ratcheting capstan winds in a pair of slack chains.",
    "monster": "marshal_vormaul"
  },
  {
    "id": "below-vormaul-court",
    "name": "Vormaul · the throne",
    "lord": "vormaul",
    "kind": "court",
    "art": "chainYoke",
    "cue": "Two iron uprights rise and draw a heavy chain taut behind the Chainfather.",
    "monster": "lord_vormaul"
  },
  {
    "id": "below-morgrath-front",
    "name": "Morgrath · the marshal",
    "lord": "morgrath",
    "kind": "front",
    "art": "carrionHook",
    "cue": "A hooked carrion gambrel swings from a butcher’s line.",
    "monster": "marshal_morgrath"
  },
  {
    "id": "below-morgrath-court",
    "name": "Morgrath · the throne",
    "lord": "morgrath",
    "kind": "court",
    "art": "middenRibs",
    "cue": "Scavenger ribs lever out of a midden to form a crooked seat.",
    "monster": "lord_morgrath"
  },
  {
    "id": "below-vethriss-front",
    "name": "Vethriss · the marshal",
    "lord": "vethriss",
    "kind": "front",
    "art": "turnkey",
    "cue": "A divided brass key turns its wards in a violet keyway.",
    "monster": "marshal_vethriss"
  },
  {
    "id": "below-vethriss-court",
    "name": "Vethriss · the throne",
    "lord": "vethriss",
    "kind": "court",
    "art": "manyDoors",
    "cue": "Three nested doorframes open inward in succession.",
    "monster": "lord_vethriss"
  },
  {
    "id": "below-ozrimoth-front",
    "name": "Ozrimoth · the marshal",
    "lord": "ozrimoth",
    "kind": "front",
    "art": "writSeal",
    "cue": "A brass stamp descends and leaves an impression in wax.",
    "monster": "marshal_ozrimoth"
  },
  {
    "id": "below-ozrimoth-court",
    "name": "Ozrimoth · the throne",
    "lord": "ozrimoth",
    "kind": "court",
    "art": "lastLectern",
    "cue": "A gilt lectern unfolds and its final parchment unrolls.",
    "monster": "lord_ozrimoth"
  },
  {
    "id": "below-nyxara-front",
    "name": "Nyxara · the marshal",
    "lord": "nyxara",
    "kind": "front",
    "art": "muteChime",
    "cue": "A slipping ribbon binds the tongue of a swinging chime.",
    "monster": "marshal_nyxara"
  },
  {
    "id": "below-nyxara-court",
    "name": "Nyxara · the throne",
    "lord": "nyxara",
    "kind": "court",
    "art": "hushCurtain",
    "cue": "Heavy teal curtains draw apart onto a dark throne alcove.",
    "monster": "lord_nyxara"
  },
  {
    "id": "below-bhorog-front",
    "name": "Bhorog · the marshal",
    "lord": "bhorog",
    "kind": "front",
    "art": "drivenWedge",
    "cue": "A ram drives a steel wedge between two timber braces.",
    "monster": "marshal_bhorog"
  },
  {
    "id": "below-bhorog-court",
    "name": "Bhorog · the throne",
    "lord": "bhorog",
    "kind": "court",
    "art": "siegeGantry",
    "cue": "Two hinged siege frames rise, then a crossbeam seats across them.",
    "monster": "lord_bhorog"
  },
  {
    "id": "below-molochai-front",
    "name": "Molochai · the marshal",
    "lord": "molochai",
    "kind": "front",
    "art": "debtAbacus",
    "cue": "Counters slide across the marshal’s brass tally frame.",
    "monster": "marshal_molochai"
  },
  {
    "id": "below-molochai-court",
    "name": "Molochai · the throne",
    "lord": "molochai",
    "kind": "court",
    "art": "vaultTeeth",
    "cue": "Locking dogs withdraw and two coin-studded vault leaves draw apart.",
    "monster": "lord_molochai"
  }
];

// Find a genuine contested front or throne in a seeded field. The simulation
// arena normally disables packages, so install that field in this test world.
function seatWar(w, lord, court){
  const {EntryWar}=window.entryReview;
  const gate={active:true,share:1,pressure:1,ignitionMul:1,severityMul:1,concurrencyMul:1};
  const origin={id:'qa-gate',map:{x:0,y:0},name:'Gate'},place={...w.zone,map:{x:0,y:0}};
  const view={nodes:[origin,place],byId:{[origin.id]:origin,[place.id]:place},allNodes:[origin,place],
    terrain:()=> 'land',currentZoneId:origin.id,time:0,census:{},charLevel:30,gates:new Map(),visited:new Set(),surveyed:new Set()};
  for(let seed=1;seed<=160;seed++){
    const war=new EntryWar({seed,gate:()=>gate,biomeSeed:1,dimension:'underworld'});
    if(!war.seatedLords().some(l=>l.id===lord))continue;
    war.update(.51,view);
    if(court){place.map=war.throneOf(lord);if(war.manifestHere(place.id)?.id!==lord)continue;}
    else{
      let found=false;
      for(let y=-440;y<=440&&!found;y+=14)for(let x=-440;x<=440;x+=14){
        const state=war.warAt({x,y});
        if(state?.contested?.by.id!==lord||state.throne)continue;
        place.map={x,y};if(war.frontStage(place.id)?.attacker.id===lord){found=true;break;}
      }
      if(!found)continue;
    }
    war.dimension='underworld'; // WorldSim stamps the package instance when installing it.
    w.sim.hellWarField=war;return;
  }
  throw Error('No live war seat for '+lord);
}
exports.entry+='window.entryReview.seatWar='+seatWar.toString()+';';
function record({id,kind,lord,name,monster,faction,art,cue,caption,before}){
  const {makeSimWorld,seedGlobalRandom}=window.familyReview;
  const check=(v,s)=>{if(!v)throw Error(id+' '+s);},restore=seedGlobalRandom(12398);
  const ink=document.getElementById('game').getContext('2d'),text=ink.fillText;
  try{
    const w=makeSimWorld('warrior',12398),p=w.player,r=__game.renderer,isRoad=kind==='road';
    if(isRoad){
      w.account.ledger[window.roadReview.roadFactionKey(faction)]=1;
      check(window.roadReview.beginRoad(w,'prologue'),'road missing');
      w.scene.stageIx=w.scene.def.stages.findIndex(s=>s.kind==='drill');w.scene.begun=false;w.scene.fadeTarget=0;w.screenFade=0;
    }else{
      w.enterUnderworld();check(w.zone.dimension==='underworld','missing native hell terrain');
      const l=window.entryReview.entryLord(lord);
      caption=kind==='front'?l.short+"'s marshal drives the front!":l.name+' MANIFESTS — this ground is '+l.throne.name+' now. '+l.creed;
    }
    p.invulnerable=true;const dt=1/60;
    w.update(dt);
    // Stage an unobstructed approach on the actual generated terrain. Both
    // builds keep the director's normal actor creation and formation offsets.
    const at=isRoad?{x:p.pos.x+165,y:p.pos.y}:window.pairedCombat.clearing(w,p,100);
    check(at,'no open field');
    if(isRoad)w.swarmEntryPoint=()=>({...at});
    else {p.pos=w.findFreeSpot({x:at.x-172,y:at.y+49},p.radius,p.tier);w.farPoint=()=>({...at});}
    const existed=new Set(w.actors.map(b=>b.id)),spoken=[],painted=new Set(),say=w.text.bind(w);
    w.text=(...a)=>{spoken.push(a[1]);a[7]??=0;return say(...a);};
    ink.fillText=function(s,...args){painted.add(s);return text.call(this,s,...args);};
    __game.settings().floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    r.worldOnly=false;r.directorCinematic=false;
    const cam=window.pairedCombat.camera(w,r,before,480,300,false),tiles=[],frames=[],pairing={camera:[],entries:[]};
    const birth=15,marks=[{label:isRoad?'Scout enters':kind==='front'?'Marshal enters':'Ruler manifests',seconds:birth/60}];
    const total=132;let actor,anchor,record,net=false,original,spawnRoster;
    const roster=()=>w.actors.filter(b=>!existed.has(b.id)&&!b.partLink).map(b=>[b.defId,Math.round(b.pos.x),Math.round(b.pos.y)]);
    const needTag=kind==='front'?'hell_marshal':'hell_lord';
    const stage=()=>w.zoneRuntimes.find(row=>row.id==='underworld_war').enter(w.zone,true);
    for(let i=0;i<=total;i++){
      if(i===birth){
        if(isRoad){w.scene.stageIx=w.scene.def.stages.findIndex(s=>s.kind==='clash');w.scene.begun=false;w.scene.prompt=null;w.scene.bar=null;w.scene.barAt='top';}
        else {window.entryReview.seatWar(w,lord,kind==='court');stage();spawnRoster=roster();}
      }
      for(const b of w.actors)if(b!==p&&!b.dead)window.popupBatch.updateAI(b,w,dt);
      w.update(dt);
      if(i===birth){
        const fresh=w.actors.filter(b=>!existed.has(b.id)&&!b.partLink);
        actor=fresh.find(b=>b.defId===monster&&(isRoad||b.tag===needTag));
        check(actor,'wrong actor: '+JSON.stringify([fresh.map(b=>b.defId),[...w.materializedHellWar],w.sim.hellWarField?.dimension,w.zone.dimension,w.zone.id,spoken]));
        if(!isRoad){const n=fresh.filter(b=>b.faction===actor.faction).length;
          check(kind==='front'?n>=4&&n<=6:n>=7&&n<=10,'wrong court size '+n);stage();
          check(w.actors.filter(b=>b.tag===needTag).length===1,'stage fired twice');}
        pairing.entries=spawnRoster??roster();
        const seat=pairing.entries[isRoad?pairing.entries.findIndex(b=>b[0]===monster):0];anchor={x:seat[1],y:seat[2]};
        if(!before){record=w.emergeOf(actor);check(record?.spec.art===art&&record.held&&actor.untargetable,'missing held entrance '+JSON.stringify(record?.spec));
          net=window.roadReview.roadSnapshot(w,1).recoveryCues.some(e=>e.actorId===actor.id&&e.spec.art===art);}
      }
      if(i%3!==0)continue;
      const since=i-birth;
      const u=Math.min(1,Math.max(0,(since-4)/(isRoad?21:31))),zoom=u*u*(3-2*u);
      const focus=anchor?{x:anchor.x,y:anchor.y-8}:at;
      const wide=Math.max(isRoad?475:470,caption.length*(isRoad?8:10.8));
      const span=wide+((actor?Math.max(isRoad?139:175,actor.radius*6.6):wide)-wide)*zoom;
      pairing.camera.push([i,Math.round(focus.x),Math.round(focus.y),Math.round(span)]);
      function shoot(pos,extent){const back=seedGlobalRandom(31920+i);try{r.setBaseZoom(Math.min(3.4,680/extent));return cam.render(pos,extent);}finally{back();}}
      const tile=shoot(focus,span);tiles.push({tile});
      if(before&&since===6){check(spoken.includes(caption)&&painted.has(caption),'original not painted: '+spoken.slice(-4));original=cam.still('Original arrival',caption,tile);}
      if(!before&&[6,18,30,48,69,111].includes(since)){
        const title=({6:'First sign',18:'Taking shape',30:'Emerging',48:'In motion',69:'Settling',111:'In combat'})[since];
        frames.push(cam.still(title,cue,tile));
        if(since===30){
          check(r.anatomyCueVisible(actor,w)&&r.companionCuePointVisible(record.pos,record.recoveryCueTier,w),'ground cue hidden at birth');
          check(Math.hypot(record.pos.x-actor.pos.x,record.pos.y-actor.pos.y)<actor.radius,'actor displaced from its entrance');
        }
        if(since===48)frames.push(cam.still('Combat scale',cue,shoot({x:(p.pos.x+actor.pos.x)/2,y:(p.pos.y+actor.pos.y)/2},430)));
      }
    }
    check(before?!!original:net&&record&&!w.emergeOf(actor)&&!actor.untargetable&&actor.emergeUntil===undefined&&!spoken.includes(caption)&&!painted.has(caption),'caption, snapshot or release');
    const motion=cam.pack(tiles,marks);
    return before?{id,original,motion,pairing,paired:true}:{id,name,note:cue,previousCaption:caption,frames,defaultFrame:3,motion,pairing,paired:true};
  }finally{ink.fillText=text;restore();}
}
exports.inspectBatches=(win,base,refresh)=>{
  const selected=process.env.POPUP_REVIEW_CASE?.split(',');
  return batch.captureEncounters(win,base,refresh,process.argv.includes('--faction-entrances-before'),rows.filter(r=>!selected||selected.includes(r.id)),record);
};
