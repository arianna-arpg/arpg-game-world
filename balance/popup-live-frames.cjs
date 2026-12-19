// Capture real emitted field text on the frame when the shipped renderer paints it.
const fs=require('node:fs'),path=require('node:path');
const art=require('./combat-popup-review.cjs'),places=require('./popup-field-samples.cjs');
const {inventoryKey,samplesFor}=require('./popup-review-data.cjs');
exports.entry=places.entry;exports.buildPlugins=art.buildPlugins;
function arm(ids) {
  const pending=new Map(),wanted=new Set(ids),out=window.popupFrames={},trace=window.__tracePopup;
  window.__tracePopup=(id,value)=>{
    if(window.popupScene && wanted.has(id) && !out[id] && typeof value==='string')
      pending.set(id,{value,scene:window.popupScene});
    return trace(id,value);
  };
  window.reviewFrame=(w,r)=>{
    if(!pending.size)return;
    for(const [id,v] of pending){
      if(v.scene!==window.popupScene || out[id]){pending.delete(id);continue;}
      const text=w.texts.find(t=>t.text===v.value && t.life>0);
      if(!text)continue;
      const shown=r.resolveText(text.text),proto=CanvasRenderingContext2D.prototype,orig=proto.fillText;
      const canvas=document.getElementById('game');let mark;
      proto.fillText=function(str,x,y){
        if(str===shown && this.canvas===canvas && this.globalAlpha>.05){
          const point=new DOMPoint(x,y).matrixTransform(this.getTransform());
          if(point.x>0&&point.x<canvas.width&&point.y>0&&point.y<canvas.height)mark=point;
        }
        return orig.apply(this,arguments);
      };
      try{r.directorFocus=text.pos;r.render(w);}finally{proto.fillText=orig;}
      if(!mark)continue;
      const img=document.createElement('canvas');img.width=600;img.height=205;
      const sx=Math.max(0,Math.min(canvas.width-img.width,mark.x-img.width/2)),sy=Math.max(0,Math.min(canvas.height-img.height,mark.y-93));
      img.getContext('2d').drawImage(canvas,sx,sy,img.width,img.height,0,0,img.width,img.height);
      out[id]={...v,image:img.toDataURL('image/webp',.94)};pending.delete(id);
    }
  };
}
exports.arm=arm;
exports.inspectBatches=async(win,base,refresh)=>{
  const root=path.join(base,'combat-popup-review'),read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
  const rows=read(path.join(base,'gameplay-text-audit','inventory.json')).rows;
  const arts=read(path.join(root,'encounters.json')),zones=read(path.join(root,'zones.json')),key=inventoryKey(rows);
  if(arts.key!==key||zones.key!==key)throw Error('Refresh encounter evidence before capturing frames');
  const merged=samplesFor(arts.observed,zones.observed),ids=rows.flatMap((r,i)=>r.category==='floater'&&merged[i]?[i]:[]);
  const scenes=[...new Set(ids.flatMap(i=>merged[i].map(x=>x.scene)))];
  const js=(f,arg)=>win.webContents.executeJavaScript('('+f.toString()+')('+JSON.stringify(arg??null)+')');
  await win.webContents.executeJavaScript('__game.hydrated()');await js(art.begin);await js(arm,ids);
  const picks=await js(names=>{
    const w=__game.world();
    return {zones:Object.keys(w.zoneMap).filter(id=>names.includes('Zone · '+w.zoneMap[id].name)),
      enemies:Object.keys(window.reviewMonsters).filter(id=>names.includes('Enemy · '+window.reviewMonsters[id].name)),
      arts:Object.keys(window.familyReview.SKILLS).filter(id=>names.includes(window.familyReview.SKILLS[id].name))};
  },scenes);
  for(const [fn,list] of [[places.tour,picks.zones],[places.playMonsters,picks.enemies],[art.playStages,picks.arts]]){
    for(let i=0;i<list.length;i+=5){refresh();await js(fn,list.slice(i,i+5));}
  }
  const frames={...await js(()=>window.popupFrames),...zones.frames};
  fs.writeFileSync(path.join(root,'live-frames.json'),JSON.stringify({key,frames}));
  console.log(Object.keys(frames).length+' actual battlefield popup frames across '+ids.length+' observed field emitters.');
};
