// Real settlements and generated terrain, including the roofs and canopy.
exports.entry = `import {makeSimWorld} from './sim/arena';
import {placeZoneAt} from './engine/worldgen';
import {VIS_CFG} from './render/vis/visConfig';
window.habitatCourse={makeSimWorld,placeZoneAt,VIS_CFG};`;

exports.inspect = function inspectHabitats() {
  __game.hold(true);
  const {makeSimWorld,placeZoneAt,VIS_CFG}=window.habitatCourse;
  const w=makeSimWorld('warrior',6471), renderer=__game.renderer;
  const cases=[
    ['The Waking House','lastlight',['bed']],
    ['The inn at Lastlight','lastlight',['tavern_table']],
    ['The settled fields','farmland',['wheat','barley','corn_stand','flax']],
    ['The Aetherial shelf','aether',['harp_pillar']],
  ];
  const sheet=document.createElement('canvas'), width=400,height=232,caption=27;
  sheet.width=width*2;sheet.height=(height+caption)*2;
  const c=sheet.getContext('2d'), terrain=VIS_CFG.ground;
  const saved={worldOnly:renderer.worldOnly,directorFocus:renderer.directorFocus};
  const budget=terrain.bakeBudgetMs,upload=terrain.asyncUpload;
  try {
    renderer.worldOnly=true;terrain.bakeBudgetMs=Infinity;terrain.asyncUpload=false;
    for(const [i,[name,tileset,kinds]] of cases.entries()) {
      let target;
      for(let seed=0;seed<5&&!target;seed++){
        let id='lastlight';
        if(tileset!=='lastlight'){
          const zone=placeZoneAt({x:21+seed,y:17+i},w.zoneMap.crossroads,w.zoneMap,
            82+i+seed*41,{tileset,noWeave:true});
          w.zoneMap[zone.id]=zone;id=zone.id;
        }
        w.loadZone(id);
        const matches=w.doodads.filter(d=>!d.gone&&kinds.includes(d.kind));
        if(tileset==='lastlight' && kinds[0]==='bed') matches.sort((a,b)=>
          Math.hypot(a.pos.x-210,a.pos.y-180)-Math.hypot(b.pos.x-210,b.pos.y-180));
        target=matches[Math.floor(tileset==='lastlight'?0:matches.length/2)];
      }
      if(!target)throw Error('No generated '+kinds.join('/')+' in '+tileset);
      const pos=target.pos;
      const room=w.roofedStructureAt(pos);
      const stand=[[-37,23],[40,22],[0,26],[-24,0],[18,0],[0,0]]
        .map(([dx,dy])=>w.clampPos({x:pos.x+dx,y:pos.y+dy},w.player.radius))
        .find(p=>(!room || w.roofedStructureAt(p)===room) && (!w.walk || w.walk.isWalkable(p.x,p.y)));
      if(!stand)throw Error('No viewing position for '+name);
      w.player.pos=stand;
      renderer.directorFocus={...pos};
      // Let the ordinary interior reveal settle, as it would after entering the room.
      for(let frame=0;frame<22;frame++){w.update(.075);renderer.render(w);}
      if(room && (renderer.roofFade.get(room.id) ?? 1)>.3)throw Error('Roof still obscures '+name);
      const center=renderer.toScreen(pos), scale=renderer.zoom;
      const x=i%2*width,y=Math.floor(i/2)*(height+caption);
      const view=tileset==='aether'?288:232, high=view*height/width;
      c.drawImage(renderer.canvas,center.x-view*scale/2,center.y-high*scale/2,
        view*scale,high*scale,x,y,width,height);
      c.fillStyle='#202522';c.fillRect(x,y+height,width,caption);
      c.fillStyle='#eee8dc';c.font='16px Georgia';c.fillText(name,x+10,y+height+19);
    }
  } finally {Object.assign(renderer,saved);terrain.bakeBudgetMs=budget;terrain.asyncUpload=upload;}
  return {count:cases.length,failures:[],samples:sheet.toDataURL(),fatal:__game.crash().fatal};
};
