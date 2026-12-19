// Field the actual authored lane twice on the same terrain. A dry placement pass
// locates the rim before recording so the original call and the moving surface share a camera.
const batch=require('./combat-popup-batch.cjs'), prior=require('./reinforcement-review.cjs');
exports.buildPlugins=prior.buildPlugins;
exports.entry=prior.entry+`
import {TILESETS as frontTiles} from './data/tilesets';
import {CreepField as FilmField, crestPoint as filmCrest} from './engine/creep';
import {Rng as FilmRng} from './core/rng';
import {serializeSnapshot as filmSnapshot} from './net/snapshot';
import {drawCreepLayer as filmSurface} from './render/vis/creepLayer';
window.frontFilm={tiles:frontTiles,Field:FilmField,Rng:FilmRng,crest:filmCrest,snapshot:filmSnapshot,surface:filmSurface};`;
const cases=[
  {
    "tile": "strand",
    "art": "shoreBreak",
    "name": "Shore break",
    "cue": "Low green swells break into connected patches of foam from the shoal to the leading edge.",
    "id": "front-shore-break",
    "archiveLine": 7193,
    "caption": "the sea rises!"
  },
  {
    "tile": "strand",
    "art": "stormSpindrift",
    "name": "Storm spindrift",
    "cue": "Wind strips mist and fine spray from several breaking crests across the storm tide.",
    "id": "front-storm-spindrift",
    "archiveLine": 7202,
    "caption": "the storm drives the sea ashore!"
  },
  {
    "tile": "brine_flats",
    "art": "brineFans",
    "name": "Returning brine",
    "cue": "Shallow brine runs in pale, branching fingers between salt ridges.",
    "id": "front-brine-fans",
    "archiveLine": 7315,
    "caption": "the sea returns!"
  },
  {
    "tile": "brine_flats",
    "art": "saltScour",
    "name": "Storm scour",
    "cue": "A dark surge lifts pale chips of salt crust into its foaming backwash.",
    "id": "front-salt-scour",
    "archiveLine": 7321,
    "caption": "the storm drives the sea ashore!"
  },
  {
    "tile": "drowned_margin",
    "art": "kelpRoll",
    "name": "Kelp roller",
    "cue": "Olive kelp fronds twist at their stems and roll between the green-grey swells.",
    "id": "front-kelp-roll",
    "archiveLine": 7551,
    "caption": "the sea rises!"
  },
  {
    "tile": "drowned_margin",
    "art": "wreckSurge",
    "name": "Wreck surge",
    "cue": "Waterlogged spars pitch at different angles through the breaking water.",
    "id": "front-wreck-surge",
    "archiveLine": 7557,
    "caption": "the storm drives the sea ashore!"
  },
  {
    "tile": "overpass",
    "art": "screeSkip",
    "name": "Loose scree",
    "cue": "Loose scree skips across the full slide in a low bed of grit.",
    "id": "front-scree-skip",
    "archiveLine": 9216,
    "caption": "the mountainside lets go!"
  },
  {
    "tile": "snowcrown",
    "art": "rimeSpall",
    "name": "Icebound rockfall",
    "cue": "Cold-faced slabs tip and shed splinters into a run of blue-grey grit.",
    "id": "front-rime-spall",
    "archiveLine": 9372,
    "caption": "the mountainside lets go!"
  },
  {
    "tile": "snowcrown",
    "art": "powderFold",
    "name": "Avalanche",
    "cue": "Fractured snow slabs tumble through overlapping banks of powder across the whole slide.",
    "id": "front-powder-fold",
    "archiveLine": 9381,
    "caption": "the crown sheds: avalanche!"
  },
  {
    "tile": "stonecrown",
    "art": "basaltTumble",
    "name": "Crown rockfall",
    "cue": "Dark, heavy blocks roll at different rates through smaller stones and dust.",
    "id": "front-basalt-tumble",
    "archiveLine": 9515,
    "caption": "the mountainside lets go!"
  },
  {
    "tile": "char_reach",
    "art": "scrubKindle",
    "name": "Scrub fire",
    "cue": "Orange flames catch along clusters of thorn stems across a bed of scorched scrub.",
    "id": "front-scrub-kindle",
    "archiveLine": 10070,
    "caption": "the scrub catches!"
  },
  {
    "tile": "char_reach",
    "art": "cinderStream",
    "name": "Cinderwind",
    "cue": "Low sheets of flame lean together and carry embers ahead on the wind.",
    "id": "front-cinder-stream",
    "archiveLine": 10077,
    "caption": "the cinderwind drives the fire!"
  },
  {
    "tile": "sanguine",
    "art": "arteryPulse",
    "name": "Vessel surge",
    "cue": "Paired valves open along the vessel banks as a stream of red cells passes between them.",
    "id": "front-artery-pulse",
    "archiveLine": 10477,
    "caption": "the vessel surges!"
  },
  {
    "tile": "gutworks",
    "art": "gutPleats",
    "name": "Tract contraction",
    "cue": "Broad folds roll across the tract in sequence, pressing the bolus forward.",
    "id": "front-gut-pleats",
    "archiveLine": 10606,
    "caption": "the tract clenches!"
  }
];
function record({tile,art,id,name,cue,caption,archiveLine,before,initialSeed=7}) {
  const {makeSimWorld,seedGlobalRandom}=window.familyReview,{tiles,Field,Rng,crest,snapshot}=window.frontFilm;
  const save=seedGlobalRandom(78193),ink=document.getElementById('game').getContext('2d'),nativeText=ink.fillText;
  const check=(ok,why)=>{if(!ok)throw Error(id+' '+why);};
  try {
    const w=makeSimWorld('warrior',78193),p=w.player,theme=tiles[tile].theme;
    const row=theme.creep.fronts.find(r=>r.announce?.text===caption);check(row,'missing authored lane');
    const key='front_study_'+tile;
    w.zoneMap[key]={...w.zoneMap.crossroads,id:key,name:tile,tileset:tile,biome:tiles[tile].biome,layoutType:tiles[tile].forceLayout??(tiles[tile].biome==='flesh'?'flesh':'plains'),layoutParams:tiles[tile].biome==='flesh'?tiles[tile].layoutParams:undefined,layout:[...tiles[tile].layout,...(tiles[tile].common??[])],size:{w:tiles[tile].sizeW[0],h:tiles[tile].sizeH[0]},theme:{...theme,creep:undefined},objective:{kind:'none'},seed:5195};
    w.loadZone(key);w.actors=[p];p.invulnerable=true;
    // The tract takes the hero toward the entrance. Keep the viewing seat in
    // this encounter while retaining the generated passage and its working doors.
    if(tile==='gutworks') { w.zone.exits=[]; w.exits=[]; }
    if(row.when?.weather){const weather=row.when.weather[0];w.skyFront=()=>({kind:weather,pos:{x:0,y:0},vel:{x:1,y:0},radius:1000,intensity:.78,age:50,life:200});}
    check(!row.when || w.radianceCondHeld(row.when),'weather gate closed');
    const lane={...row,chance:1,delay:[.30,.30]};
    function install(seed){const f=new Field(new Rng(seed),w.arena.w,w.arena.h);w.installCreepFront(f);f.installLanes([lane]);return f;}
    let seed,seat,guide,stand;
    for(seed=initialSeed;seed<initialSeed+160&&!guide;seed++){
      const scout=install(seed);scout.terrain={...scout.terrain,announce:()=>{},frontArrival:()=>{}};scout.lanes[0].pending=false;scout.spawnWave(scout.lanes[0]);
      const starts=scout.sources.map(s=>({s,a:crest(s,0,.91),dx:s.front.dx,dy:s.front.dy}));
      if(tiles[tile].biome==='flesh'){
        // A confined wave can strand at the rim. Follow the real flow before selecting a take.
        scout.terrain={...scout.terrain,stamp:()=>{},consume:()=>{}};
        for(let k=0;k<135;k++)scout.update(1/60,w.time+k/60,[]);
      }
      for(let j=0;j<starts.length;j++){
        const {s,a,dx,dy}=starts[j], shoulder=row.id==='landslide'?47:0;
        const to={x:a.x+dx*38-dy*shoulder,y:a.y+dy*38+dx*shoulder};
        if(!scout.sources.includes(s)||s.state==='recede'||(tiles[tile].biome==='flesh'&&s.front.traveled<48))continue;
        if(a.x<10||a.y<10||a.x>w.arena.w-10||a.y>w.arena.h-10)continue;
        const at=[to,...[0,1,2,3,4,5,6,7].map(k=>({x:a.x+45*Math.cos(k*Math.PI/4),y:a.y+45*Math.sin(k*Math.PI/4)}))]
          .map(pos=>w.findFreeSpot(pos,p.radius,0)).find(pos=>Math.hypot(pos.x-a.x,pos.y-a.y)<105&&w.lineOfSight(a,pos,0,0));
        if(!at)continue;
        guide=a;stand=at;seat=j;break;
      }
    }
    check(guide,'no walkable viewing position');const f=install(seed-1);w.creep=f;
    p.pos={...stand};p.tier=0;p.facing=Math.atan2(guide.y-p.pos.y,guide.x-p.pos.x);
    const r=__game.renderer;r.worldOnly=false;r.directorCinematic=false;
    __game.settings().floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    const cam=window.pairedCombat.camera(w,r,before,480,300,false),spoken=[],painted=new Set();
    const say=w.text.bind(w);w.text=(...args)=>{spoken.push(args[1]);args[7]??=0;return say(...args);};
    ink.fillText=function(s,...a){painted.add(s);return nativeText.call(this,s,...a);};
    let overview;
    const frames=[],tilesOut=[],pairing={route:[]};let first,at,original,wire=false,front,advanced=0;
    for(let tick=0;tick<=141;tick++){
      w.update(1/60);
      if(first===undefined && f.sources.some(s=>s.front)){
        first=tick;front=f.sources.filter(s=>s.front)[seat];check(front,'missing section');
        pairing.field=f.sources.filter(s=>s.front).map(s=>[Math.round(s.pos.x),Math.round(s.pos.y),Math.round(s.front.bearing*1000)]);
        if(!before){check(front.front.arrival===art,'wrong material');const fx=w.flashes.find(g=>g.fx==='world:'+art&&Math.hypot(g.pos.x-guide.x,g.pos.y-guide.y)<8);check(fx,'missing material at the real crest');wire=snapshot(w,1).flashes.some(g=>g.fx===fx.fx);}
      }
      if(front){at=crest(front,0,.91);advanced=Math.max(advanced,front.front.traveled);}
      if(tick%3)continue;
      const age=tick-(first??18),u=Math.min(1,Math.max(0,(age-9)/27)),out=Math.min(1,Math.max(0,(age-65)/25));
      const zoom=u*u*(3-2*u),nose=at??guide,mid={x:(stand.x+guide.x)/2,y:(stand.y+guide.y)/2-8};
      const focus={x:mid.x+(nose.x-mid.x)*zoom,y:mid.y+(nose.y-mid.y)*zoom};
      const wide=Math.max(380,caption.length*11.2),span=wide+(164-wide)*zoom+138*out;
      function take(width){const back=seedGlobalRandom(4531+tick);try{r.setBaseZoom(Math.min(3.5,680/width));return cam.render(focus,width);}finally{back();}}
      const pic=take(span);
      if(!before && tick===141){
        // Hold this real section in place and advance only its material clock.
        // Inspect the wake, middle and nose independently of travel or camera.
        const n=192, pad=front.bound+4, k=n/(2*pad);
        const canvas=document.createElement('canvas');canvas.width=canvas.height=n;
        const ink=canvas.getContext('2d',{willReadFrequently:true});
        const field={sources:[front],flowOpen:s=>f.flowOpen(s)};
        function surface(time) {
          ink.resetTransform();ink.clearRect(0,0,n,n);ink.translate(n/2,n/2);ink.scale(k,k);ink.translate(-front.pos.x,-front.pos.y);
          window.frontFilm.surface(ink,field,time,front.pos.x-pad,front.pos.y-pad,2*pad,2*pad);
          return ink.getImageData(0,0,n,n).data;
        }
        const base=surface(w.time), later=surface(w.time+.43), area=[0,0,0], changing=[0,0,0];
        for(let y=0;y<n;y++)for(let x=0;x<n;x++){
          const j=4*(x+y*n);if(base[j+3]<45)continue;
          const depth=((x+.5-n/2)*front.front.dx+(y+.5-n/2)*front.front.dy)/(k*front.cur*front.front.elong);
          const bin=depth<-.17?0:depth>.17?2:1;area[bin]++;
          if(Math.abs(base[j]-later[j])+Math.abs(base[j+1]-later[j+1])+Math.abs(base[j+2]-later[j+2])>9)changing[bin]++;
        }
        check(area.every((v,i)=>v>15 && changing[i]>v*.012),'material fails to move across the section: '+JSON.stringify({area,changing}));
        if(front.def.front?.yieldWays) {
          const old=front.front.nearWays, r=front.cur*.22;
          try {
            front.front.nearWays=[{x:front.pos.x-r*.38,y:front.pos.y,r},{x:front.pos.x+r*.38,y:front.pos.y,r}];
            const dry=surface(w.time);
            for(const offset of [-.88,0,.88]){
              const at=4*(n*n/2+Math.floor(n/2+offset*r*k));
              check(base[at+3]>45 && dry[at+3]===0,'paint crossed a dry causeway');
            }
          } finally {front.front.nearWays=old;}
        }
        const wideSpan=Math.max(410,front.bound*2.4,front.bound*2.25*480/300);
        const back=seedGlobalRandom(4531+tick);
        const originalWorldOnly=r.worldOnly, originalCamera=w.zone.camera;
        const settings=__game.settings(), originalFalter=settings.statusFalter;
        try {
          // A rim-side section can be half outside the playable map. Center
          // the review camera on it even when ordinary play clamps to the zone.
          // Falter can deliberately hold the previously presented frame after
          // changing zoom. Only this extra still needs a fresh camera draw.
          settings.statusFalter=false; w.zone.camera='hero'; r.worldOnly=true; r.setBaseZoom(Math.min(2,680/wideSpan));
          const view=cam.render(front.pos,wideSpan);
          const center=r.toScreen(front.pos), game=document.getElementById('game');
          check(Math.abs(center.x-game.width/2)<4 && Math.abs(center.y-game.height/2)<4,
            'overview camera missed the section: '+JSON.stringify({center,width:game.width,height:game.height,worldOnly:r.worldOnly,falter:r.falterArmed,zoom:r.zoom,mode:w.zone.camera,focus:r.directorFocus,pos:front.pos}));
          overview=cam.still('Whole moving section',cue,view);
        } finally { settings.statusFalter=originalFalter; w.zone.camera=originalCamera; r.worldOnly=originalWorldOnly; back(); }
      }
      tilesOut.push({tile:pic});pairing.route.push([tick,Math.round(nose.x),Math.round(nose.y)]);
      if(first!==undefined&&before&&!original&&age>=3){check(spoken.includes(caption)&&painted.has(caption),'original caption not visible');original=cam.still('Original arrival warning',caption,pic);}
      if(!before && [12,24,36,54,75,99,138].includes(tick))frames.push(cam.still(({12:'Before the front',24:'First movement',36:'The crest takes shape',54:'At the leading edge',75:'Crossing the ground',99:'Combat scale',138:'After the warning'})[tick],cue,pic));
    }
    if(!before) { check(overview,'missing full-section view'); frames.push(overview); }
    check(w.zone.id===key,'the viewing seat left the encounter');
    check(first!==undefined && advanced>16 && f.sources.includes(front) && front.state!=='recede','front was lost before the moving-crest comparison: '+JSON.stringify({seed:seed-1,advanced,first,state:front?.state,alive:f.sources.includes(front),at,pos:p.pos,zone:w.zone.id}));
    check(before?!!original:wire&&!spoken.includes(caption)&&!painted.has(caption),'wire or text check');
    const markers=[{label:'Front fields',seconds:first/60},{label:'Moving crest',seconds:1.25}],motion=cam.pack(tilesOut,markers);
    return before?{id,original,motion,pairing,paired:true}:{id,name:tile.replaceAll('_',' ').replace(/\b\w/g,l=>l.toUpperCase())+' · '+name,note:cue,previousCaption:caption,archiveOwner:tile,archiveSites:[{file:'src/data/tilesets.ts',line:archiveLine}],frames,defaultFrame:3,motion,pairing,paired:true};
  }finally{ink.fillText=nativeText;save();}
}
exports.inspectBatches=(win,base,refresh)=>{const ids=process.env.POPUP_REVIEW_CASE?.split(',');return batch.captureEncounters(win,base,refresh,process.argv.includes('--front-arrival-before'),cases.filter(c=>!ids||ids.includes(c.id)).map(c=>({...c,initialSeed:c.tile==='gutworks'?79:7})),record);};
