// Real objective clock, native HUD layer and the same camera for each side.
// The first surge uses a walkable camera mark so its arrival is visible in the crop.
const batch=require('./combat-popup-batch.cjs');
exports.entry=require('./assault-finish-review.cjs').entry+`
import {sidezoneOf as musterPocket} from './data/sidezones';
import {islandAtCell as musterIsland} from './world/voyage';
window.musterCourse={musterPocket,musterIsland};`;
exports.buildPlugins=mode=>mode.endsWith('-before')?[{name:'previous-wave-countdown',enforce:'pre',
  transform(src,id){
    if(!id.split('?')[0].replaceAll('\\','/').endsWith('/src/render/renderer.ts'))return;
    const now="    drawAssaultStandard(ctx, w / 2, world, world.party.strip.length > 1);",original="    if (world.zone.objective.kind === 'waves' && !world.objectiveDone\n      && !world.waveActive && !world.gameOver) {\n      ctx.textAlign = 'center';\n      ctx.font = 'bold 22px Verdana';\n      ctx.fillStyle = '#c8a84b';\n      ctx.fillText(`Wave ${world.wave + 1} in ${Math.ceil(world.waveTimer)}...`, w / 2, 110);\n    }";
    if(!src.replaceAll('\r','').includes(original)&&!src.includes(now))throw Error('Wave countdown moved');
    return src.replace(now,()=>original);
  }
}]:[];

const grounds=[["deepwood","Deepwood"],
  ["metropolis","Metropolis"],
  ["forest","Forest"],
  ["gloamwood","Gloamwood"],
  ["hallowfield","Hallowfield"],
  ["taiga","Taiga"],
  ["tundra","Tundra"],
  ["cinderlands","Cinderlands"],
  ["desert","Desert"],
  ["sandsea","Sandsea"],
  ["saltflat","Saltflat"],
  ["hivesands","Hivesands"],
  ["tableland","Tableland"],
  ["courtland","Courtland"],
  ["jungle","Jungle"],
  ["mire","Mire"],
  ["wasteland","Wasteland"],
  ["grindfields","Grindfields"],
  ["siegefront","Siegefront"],
  ["hell_steppes","Hell Steppes"],
  ["caul","Caul"],
  ["river_of_flame","River Of Flame"],
  ["durance","Durance"],
  ["crypt","Crypt"],
  ["beach","Beach"],
  ["meadow","Meadow"],
  ["glimmervale","Glimmervale"],
  ["tendersrows","Tendersrows"],
  ["mulchreach","Mulchreach"],
  ["strand","Strand"],
  ["brine_flats","Brine Flats"],
  ["mangrove_tangle","Mangrove Tangle"],
  ["drowned_margin","Drowned Margin"],
  ["marsh","Marsh"]];
const vows=[["warbringer_2","wasteland"],
  ["archmage_2","crystal"],
  ["spellblade_2","highland"],
  ["bloodreaver_1","highland"],
  ["stormweaver_2","crystal"],
  ["bastion_1","highland"],
  ["ashborn_2","volcanic"],
  ["stonewrought_2","volcanic"],
  ["packwarden_2","taiga"],
  ["pitfighter_1","grand_arena"],
  ["thornwall_2","mournstead"],
  ["bannerlord_2","grassland"],
  ["warchanter_1","mournstead"],
  ["stillmind_2","snowcrown"],
  ["swarmlord_2","mire"],
  ["harborwarden_2","downs"]];
const cases=[
  ...grounds.flatMap(([key,title],i)=>['open','last'].map(stage=>({
    id:'wayleave-'+stage+'-'+key.replaceAll('_','-'),key,title,stage,seed:68560+113*i,
  }))),
  ...vows.map(([v,key],i)=>({id:'wayleave-'+v.split('_')[0],key,quest:'voc_'+v,
    title:v[0].toUpperCase()+v.slice(1,-2),stage:i%2===0?'last':'second',seed:71991+i})),
  {id:'wayleave-recital',key:'mournstead',quest:'voc_warchanter_1',title:'Warchanter recital',stage:'second'},
  {id:'wayleave-siren',key:'tundra',island:true,title:'Siren’s Expanse',stage:'second'},
  ...[1,2,5].map(pit=>({id:'wayleave-pit-'+pit,title:'The Pit',stage:'endless',pit})),
];
function encounter({id,key,title,stage,seed=7234,quest,pit,island,before}){
  const {assaultZone,assaultTiles}=window.assaultCourse;
  const {musterPocket,musterIsland}=window.musterCourse;
  const {makeSimWorld,seedGlobalRandom}=window.familyReview;
  const {clearing,arenaStage,camera}=window.pairedCombat;
  const {QUESTS,START_ZONE,campaignPacket}=window.odysseyCourse;
  const r=__game.renderer,opt=__game.settings(),undo=seedGlobalRandom(seed);
  const saved=[r.directorFocus,r.directorCinematic,r.worldOnly,opt.noticeChannels,opt.floatKinds];
  const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
  try{
    const w=makeSimWorld('warrior',seed),p=w.player;
    p.invulnerable=true;w.meta.xpNeeded=1e8;
    if(pit||quest||island)w.loadZone(START_ZONE);
    if(pit){
      const z='review_pit_chamber';
      w.zoneMap[z]=musterPocket('pit_entrance').mint({parent:w.zone,id:z,seed,playerLevel:8});
      w.loadZone(z);
    }else if(quest){
      const q=QUESTS[quest];w.enrollOdysseyQuest(q,true);
      w.loadZone(w.activeQuests.find(row=>row.questId===q.id).zoneId);
    }else if(island){
      let spot;
      for(let ring=0;ring<=120&&!spot;ring++)for(let y=-ring;y<=ring&&!spot;y++)for(let x=-ring;x<=ring;x++){
        if(Math.max(Math.abs(x),Math.abs(y))!==ring)continue;
        const cell=musterIsland(x,y,w.sim.biomeField.fieldSeed);
        if(cell?.def.id==='sirens_expanse'){spot=cell;break;}
      }
      check(spot&&spot.def.tileset===key,'missing beach');w.loadZone(w.mintIslandZone(spot).id);
    }else{
      const anchor=w.zone,dimension=assaultTiles[key].realm;
      const zone=assaultZone({x:anchor.map.x+4,y:anchor.map.y+1},anchor,w.zoneMap,w.nextGenId++,{
        tileset:key,seed,level:12,objectivePool:['waves'],...(dimension?{dimension,noBackEdge:true}:{}),
      });
      w.zoneMap[zone.id]=zone;w.devMintedZones.add(zone.id);w.loadZone(zone.id);
    }
    const obj=w.zone.objective,total=obj.waves,target=pit||(stage==='open'?1:stage==='last'?total:2);
    check(obj.kind==='waves'&&(pit?total===0:(island?total===4:w.zone.tileset===key)&&total>=target),'incorrect ground '+w.zone.tileset);
    const boss=!!(obj.bossEveryWaves&&obj.bossId&&target%obj.bossEveryWaves===0),waves=[];
    for(let n=1;n<target;n++){
      w.updateObjective(w.waveTimer+.01);
      check(w.wave===n&&w.waveActive&&w.countedEnemies().length,'wave '+n);
      waves.push(w.countedEnemies().map(a=>a.defId));
      for(let j=0;j<15&&w.countedEnemies().length;j++)for(const a of w.countedEnemies())w.kill(a,false,p);
      w.updateObjective(.001);
      check(!w.waveActive&&!w.objectiveDone,'early ending');
    }
    // A walkable-looking point can still be outside the arena's curved bounds.
    // Keep both the player and the first cluster in the same open pocket.
    const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
    const clear=at=>distance(w.clampPos(at,26),at)<1&&!w.pointInSolid(at.x,at.y,24,0)
      &&(!w.walk||w.walk.isWalkable(at.x,at.y));
    let mark=clearing(w,p,66,w.exits.map(e=>e.pos))??arenaStage(w);
    if(!clear(mark)||!clear({x:mark.x-90,y:mark.y+18})){
      let best=-Infinity;
      for(let x=250;x<w.arena.w-190;x+=85)for(let y=220;y<w.arena.h-180;y+=85){
        const a={x,y},b={x:x-90,y:y+18};
        if(!clear(a)||!clear(b)||!w.lineOfSight(a,b,0,0))continue;
        let score=-Math.hypot(x-w.arena.w/2,y-w.arena.h/2);
        for(let i=0;i<12;i++)if(clear({x:x+75*Math.cos(i*.524),y:y+75*Math.sin(i*.524)}))score+=5000;
        if(score>best){mark=a;best=score;}
      }
    }
    p.pos=w.findFreeSpot({x:mark.x-90,y:mark.y+18},p.radius,p.tier);p.facing=p.facingPrev=0;
    const point=w.spawnPoint,spawn=w.spawnWave.bind(w);
    w.spawnWave=()=>{
      let anchors=0;
      w.spawnPoint=(...a)=>{const pos=point.apply(w,a);return anchors++===0?{...mark}:pos;};
      try{spawn();}finally{w.spawnPoint=point;}
    };
    const focus={x:mark.x-15,y:mark.y-32},span=266,zone=w.zone.id;
    const caption='Wave '+target+' in '+Math.ceil(w.waveTimer)+'...';
    const name=title+' / '+(boss?'Boss approaching':stage==='open'?'Opening ranks':stage==='last'?'Final ranks':pit?'Endless ranks':'Regroup')+' · '+target+(total?' of '+total:'');
    const note=(boss?'The crown warns of the '+(pit?'Pit Lord':'Banshee')+'. ':'')+
      (pit?'The unbroken loop signals endless waves. ':target===total?'The final mark completes the row. ':'The raised mark is the incoming wave. ')+
      'Each length of the two converging threads takes one second. They meet as the attackers arrive.';
    opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    opt.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,before]));
    r.directorCinematic=true;r.worldOnly=true;r.setBaseZoom(2);
    const cam=camera(w,r,before,480,300,true);
    w.texts=[];w.notices=[];w.flashes=[];
    // Keep the native top-centre HUD at its real offset at 1.35x review magnification.
    const reader=Object.create(r);reader.uiW=1280;reader.uiH=720;
    const draw=i=>{const restore=seedGlobalRandom(22931+i);try{return cam.render(focus,span);}finally{restore();}};
    for(let i=0;i<5;i++)draw(i);
    const frames=[],tiles=[];let birth=-1,original,seen=0,attacks;
    for(let i=0;i<225;i++){
      const restore=seedGlobalRandom(11211+i);
      try{w.update(1/60);}finally{restore();}
      check(w.zone.id===zone&&!w.objectiveDone,'left the arena');
      if(w.waveActive&&birth<0){
        birth=i;
        attacks=w.countedEnemies().map(a=>[a.defId,a.pos.x,a.pos.y]);
        check(w.wave===target&&attacks.length&&Math.abs(i-(target===1?120:180))<=2,'wrong arrival '+i);
        check(Math.abs(p.pos.x-focus.x)<127&&Math.abs(p.pos.y-focus.y)<77&&
          attacks.some(([,x,y])=>Math.abs(x-focus.x)<122&&Math.abs(y-focus.y)<75),'missed the action '+JSON.stringify({focus,hero:p.pos,group:attacks.slice(0,2)}));
        if(boss)check(attacks.some(([k])=>k===obj.bossId),'missing lord');
      }
      if(i%3)continue;
      const tile=draw(i),c=tile.getContext('2d'),ink=[],fill=c.fillText;
      const pixels=()=>c.getImageData(40,6,400,108).data;
      const base=pixels();
      c.fillText=function(s,...args){ink.push(s);return fill.call(this,s,...args);};
      reader.ctx=c;c.save();c.translate(240,-55);c.scale(1.35,1.35);c.translate(-640,0);
      try{reader.drawHudTail(w);}finally{c.restore();c.fillText=fill;}
      if(before){
        check(w.waveActive||ink.includes('Wave '+target+' in '+Math.ceil(w.waveTimer)+'...'),'old HUD '+ink);
        if(i===18)original=cam.still('Original countdown',caption,tile);
      }else{
        check(!ink.some(s=>/^Wave \d+ in /.test(s)),'old caption');
        if(i===54){
          const cue=campaignPacket(w,1).assaultStandard;
          check(cue&&cue.next===target&&cue.total===total&&cue.boss===boss,'bad co-op clock '+JSON.stringify(cue));
        }
        if(!w.waveActive){
          const b=pixels();let n=0;
          for(let j=0;j<b.length;j+=4)if(Math.max(Math.abs(base[j]-b[j]),Math.abs(base[j+1]-b[j+1]),Math.abs(base[j+2]-b[j+2]))>25)n++;
          if(n>680)seen++;
        }
      }
      const end=target===1?120:180;
      const label=i===18?'Gathering':i===end/2?'Closing in':i===end-9?'Imminent':i===end+6?'Release':i===222?'In combat':null;
      if(label)frames.push(cam.still(label,note,tile));
      tiles.push({tile});
    }
    check(birth>0&&(before?original:seen>birth/3-6),'visibility '+seen+' birth '+birth);
    const pairing={seed,zone,waves,target,total,birth,attacks,mark,focus,span,boss},motion=cam.pack(tiles,[{label:name,seconds:birth/60}]);
    if(before)return {id,paired:true,pairing,motion,original};
    const sites=[{file:'src/render/renderer.ts',line:10067}];
    return {id,paired:true,pairing,motion,name,note,frames,defaultFrame:1,previousCaption:caption,recordedAt:sites,archiveSites:sites,archiveOwner:id};
  }finally{[r.directorFocus,r.directorCinematic,r.worldOnly,opt.noticeChannels,opt.floatKinds]=saved;undo();}
}
exports.inspectBatches=(win,dir,refresh)=>{
  const ids=process.env.POPUP_REVIEW_CASE?.split(',');
  return batch.captureEncounters(win,dir,refresh,process.argv.includes('--wayleave-before'),
    cases.filter(c=>!ids||ids.includes(c.id)),encounter);
};

// Optional visual QA. Decode the review frames in memory, without exporting
// another set of recordings. Run with Electron and --proof <frame> <offset>.
if(process.versions.electron && process.argv.includes('--proof')){
  const {app,BrowserWindow}=require('electron'),{makeTempDir}=require('../scripts/temp-dir.cjs');
  const path=require('node:path'),fs=require('node:fs');
  app.setPath('userData',makeTempDir('hollow-wave-proof-'));app.disableHardwareAcceleration();
  app.whenReady().then(async()=>{
    const win=new BrowserWindow({show:false});
    try{
      await win.loadURL('about:blank');
      const arg=process.argv.indexOf('--proof'),frame=Number(process.argv[arg+1]),start=Number(process.argv[arg+2]);
      const list=cases.slice(start,start+30).map(({id})=>{
        const row=JSON.parse(fs.readFileSync(path.join(__dirname,'reports','combat-popup-review',id+'.encounter.json'),'utf8'));
        return row.frames[frame].image;
      });
      async function proof(list,detail){
        const c=document.createElement('canvas'),w=detail?224:232,h=detail?122:145;
        c.width=w*5;c.height=h*Math.ceil(list.length/5);
        for(const [i,img] of list.entries()){
          const pic=new Image();pic.src=img;await pic.decode();
          c.getContext('2d').drawImage(pic,detail?128:0,0,detail?224:480,detail?122:300,i%5*w,Math.floor(i/5)*h,w,h);
        }
        return c.toDataURL('image/jpeg',.93);
      }
      console.log(await win.webContents.executeJavaScript('('+proof.toString()+')('+JSON.stringify(list)+','+(frame<3)+')'));
    }finally{win.destroy();}
  }).then(()=>app.exit(0),err=>{console.error(err);app.exit(1);});
}
