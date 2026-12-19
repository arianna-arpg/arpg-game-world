// Shared native camera and atlas for time-aligned combat comparisons.
function clearing(world,player,ring,landmarks=[],edge=0){
  const open=(x,y)=>!world.pointInSolid(x,y,20,player.tier) && (!world.walk||world.walk.isWalkable(x,y));
  const others=world.actors.filter(a=>a!==player&&!a.dead);
  let best,score=-Infinity;
  const insetX=Math.max(235,edge),insetY=Math.max(210,edge);
  for(let y=insetY;y<world.arena.h-insetY;y+=60)for(let x=insetX;x<world.arena.w-insetX;x+=60){
    const at={x,y},approach={x:x-90,y:y+18};
    if(!open(x,y)||!open(approach.x,approach.y)||!world.lineOfSight(at,approach,player.tier,player.tier))continue;
    let free=0;
    for(let i=0;i<16;i++){
      const angle=i*Math.PI/8;
      if(open(x+ring*Math.cos(angle),y+ring*Math.sin(angle)))free++;
    }
    const room=Math.min(450,...others.map(a=>Math.hypot(x-a.pos.x,y-a.pos.y)));
    const margin=landmarks.length?Math.min(320,...landmarks.map(p=>Math.hypot(x-p.x,y-p.y))):0;
    const s=free*250+room+margin*3;
    if(s>score){score=s;best=at;}
  }
  return best;
}

function camera(world,renderer,before,width=480,height=300,hideFloaters=!before){
  const game=document.getElementById('game');
  function render(at,span){
    renderer.directorFocus=at;
    const saved=world.texts;
    try{if(hideFloaters)world.texts=[];renderer.render(world);}finally{world.texts=saved;}
    const tile=document.createElement('canvas');tile.width=width;tile.height=height;
    const point=renderer.toScreen(at),ww=span*renderer.zoom,hh=ww*height/width;
    tile.getContext('2d').drawImage(game,point.x-ww/2,point.y-hh/2,ww,hh,0,0,width,height);
    return tile;
  }
  const still=(title,cue,tile)=>({title,cue,image:tile.toDataURL('image/webp',.94)});
  function pack(tiles,markers){
    const cols=6,fps=20,atlas=document.createElement('canvas');
    atlas.width=cols*width;atlas.height=Math.ceil(tiles.length/cols)*height;
    const ink=atlas.getContext('2d');
    tiles.forEach(({tile},i)=>ink.drawImage(tile,i%cols*width,Math.floor(i/cols)*height));
    return {width,height,cols,fps,count:tiles.length,image:atlas.toDataURL('image/webp',.89),markers};
  }
  return {render,still,pack};
}

function originalCaption(r,settings,w,tile,focus,span,isNotice,text,ink){
  const p=w.player;
  // Preserve the native feed's actual type, wrapping and style in the camera excerpt.
  const g=tile.getContext('2d');
  if(isNotice){
    const strip=document.createElement('canvas');strip.width=1280;strip.height=96;
    const brush=strip.getContext('2d'),fill=brush.fillText.bind(brush);let lineWidth=1,baseline=52;
    brush.fillText=(s,x,y,...args)=>{ink.add(s);lineWidth=brush.measureText(s).width+10;baseline=y;fill(s,x,y,...args);};
    r.drawNoticeFeed.call({ctx:brush,uiW:strip.width,uiH:200,getSettings:()=>({...settings,noticeAnchor:'top',noticeSec:4})},{time:w.time,notices:w.notices.filter(n=>n.text===text)});
    const scale=Math.min(1,464/lineWidth),dest=lineWidth*scale;
    g.fillStyle='rgba(22,18,16,.84)';g.fillRect(0,2,480,25);
    g.drawImage(strip,(strip.width-lineWidth)/2,baseline-21,lineWidth,28,(480-dest)/2,15-14*scale,dest,28*scale);
  }
  if(!isNotice){
    const row=w.texts.find(x=>x.text===text);
    if(row){
      // Draw the real floating-text row with its native lifetime and rim.
      // Scale only when it would otherwise be clipped by the excerpt.
      g.save();g.font='bold '+row.size+'px Verdana';
      const size=Math.min(480/span,456/Math.max(1,g.measureText(text).width+6));
      const x=Math.max(230,Math.min(250,240+(row.pos.x-focus.x)*480/span));
      const y=Math.max(20,Math.min(280,150+(row.pos.y-focus.y)*480/span));
      g.translate(x,y);g.scale(size,size);g.translate(-row.pos.x,-row.pos.y);
      const reader=Object.create(r);reader.ctx=g;reader.getSettings=()=>({...settings,floatingTextAvoidance:false,damageEffectLabels:false});
      const brushFill=g.fillText.bind(g);g.fillText=(s,...args)=>{ink.add(s);brushFill(s,...args);};
      try{reader.drawTexts({...w,player:p,texts:[row]});}finally{g.fillText=brushFill;g.restore();}
    }
  }

}

function arenaStage(w){
  // Score actual walk- and arena-confined spots; an elliptical boundary can
  // bisect a rectangle that looks open to a doodad-only sight check.
  let at,best=-Infinity;
  for(let y=200;y<w.arena.h-190;y+=90)for(let x=200;x<w.arena.w-190;x+=90){
    const center=w.clampPos({x,y},20);
    if(Math.hypot(center.x-x,center.y-y)>2)continue;
    let clear=0;
    for(let j=0;j<16;j++){
      const a=j*Math.PI/8,s={x:x+105*Math.cos(a),y:y+85*Math.sin(a)},v=w.clampPos(s,16);
      if(Math.hypot(v.x-s.x,v.y-s.y)<2&&w.lineOfSight(center,s,0,0))clear++;
    }
    const score=clear*1000-Math.hypot(x-w.arena.w*.51,y-w.arena.h*.54);
    if(score>best){best=score;at=center;}
  }
  if(!at)throw Error('no walkable encounter stage');
  return at;
}

exports.entry='window.pairedCombat={clearing:'+clearing.toString()+',camera:'+camera.toString()+',arenaStage:'+arenaStage.toString()+',originalCaption:'+originalCaption.toString()+'};';
