// Render matched panels and the field camera at the same transaction time.
// stage() supplies the real action, the panel's animation and capture anchor.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
async function film(rect,a,b,backdrops=[]){
  const {w,p,cam,focus,draw,check,prior,row,anchor,captions,note}=window.panelComparison.live;
  const r=__game.renderer;
  const load=async src=>{const v=new Image();v.src=src;await v.decode();return v;};
  const first=await load(a),last=await load(b);
  const animated=await Promise.all(backdrops.map(load));
  const tiles=[],frames=[],hit=5,stop=49,ink=new Set();
  const {events,motion,selector,match}=window.panelComparison.live,where=anchor();
  let original,active=0;
  for(let i=0;i<=stop;i++){
    const tile=document.createElement('canvas');tile.width=480;tile.height=300;
    const g=tile.getContext('2d'),t=(i-hit)*50;
    const strip=draw(i);
    const paintNotice=window.panelComparison.live.paintNotice;
    if(prior&&i>=hit&&paintNotice)paintNotice(strip.getContext('2d'),ink);
    else if(prior&&i>=hit){
      const g=strip.getContext('2d'),ff=g.fillText;
      g.save();g.translate(240-focus.x,53-focus.y);
      g.fillText=function(msg,...args){ink.add(msg);return ff.call(this,msg,...args);};
      const view=Object.create(r);view.ctx=g;
      try{view.drawTexts({...w,player:p,texts:w.texts.filter(v=>captions.includes(v.text))});}
      finally{g.restore();g.fillText=ff;}
    }
    g.drawImage(strip,0,0);
    g.fillStyle='#b18a50';g.fillRect(0,106,480,2);
    const hud=window.panelComparison.live.hud;
    if(hud){
      if(hud(tile,i))active++;
    }else g.drawImage(i<hit?first:(animated[i-hit]??last),0,108,480,192);
    if(!hud&&!prior&&t>=0){
      motion.frame(t);
      const canvas=document.querySelector(selector);
      if(canvas){
        const box=canvas.getBoundingClientRect(),z=480/rect.width;
        const x=box.left-rect.x,y=box.top-rect.y;
        const bytes=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
        // At the edge of the viewport a transparent canvas gutter can
        // extend past the crop. Require every painted pixel to be inside.
        const edge=x<0||y<0||x+box.width>rect.width||y+box.height>rect.height;
        let opaque=0;
        for(let j=3;j<bytes.length;j+=4){
          if(bytes[j]>80)opaque++;
          if(edge&&bytes[j]){
            const px=x+((j>>2)%canvas.width+.5)*box.width/canvas.width;
            const py=y+(Math.floor((j>>2)/canvas.width)+.5)*box.height/canvas.height;
            if(px<0||py<0||px>=rect.width||py>=rect.height)check(false,'paint clipped '+[px,py,x,y,where.x,where.y]);
          }
        }
        if(opaque>180)active++;
        // A populated effect canvas alone doesn't prove the cue made it
        // into the clip. A leaked transform can leave stale pixels behind.
        const ctx=canvas.getContext('2d'),matrix=ctx.getTransform();
        check(matrix.e===0&&matrix.f===0&&matrix.b===0&&matrix.c===0,'unbalanced panel transform');
        const under=i===hit+16?g.getImageData(0,108,480,192).data:null;
        g.drawImage(canvas,x*z,108+y*z,box.width*z,box.height*z);
        if(under){
          const over=g.getImageData(0,108,480,192).data;
          let changed=0;
          for(let j=0;j<over.length;j+=4)if(Math.abs(under[j]-over[j])+Math.abs(under[j+1]-over[j+1])+Math.abs(under[j+2]-over[j+2])>85)changed++;
          check(changed>115,'effect absent from clip '+changed);
        }
      }
    }
    if(prior&&i===hit+1)original=cam.still('Original popup',captions.join(' / '),tile);
    const sample=[hit-1,hit+8,hit+18,hit+28,stop].indexOf(i);
    if(sample>=0)frames.push(cam.still(['Before','Carving','Contact','Resonance','Settled'][sample],note,tile));
    tiles.push({tile});
    if(i>=hit)for(let j=0;j<3;j++)w.update(1/60);
  }
  if(prior)check(captions.every(c=>ink.has(c)),'unseen '+JSON.stringify([...ink]));
  else check(active>=14&&!document.querySelector(selector),'motion lifetime '+active);
  // Some panels have different amounts of permanent copy across versions.
  // Compare the exact position of the button in the resulting viewport.
  const contact=window.panelComparison.live.relativeContact
    ? {x:where.x-rect.x,y:where.y-rect.y} : where;
  const pairing={zone:w.zone.id,...match,caption:captions,where:contact};
  const motionClip=window.pairedCombat.camera(w,r,prior,480,300).pack(tiles,[{label:row.name,seconds:hit/20}]);
  if(prior)return {original,originalMotion:motionClip,pairing};
  const sites=events.map(line=>({file:'src/engine/world.ts',line}));
  return {id:row.id,name:row.name,note,frames,defaultFrame:2,pairing,motion:motionClip,previousCaption:captions[0],
    relatedCaptions:captions.slice(1),archiveOwner:row.id,recordedAt:sites,archiveSites:sites};
}

exports.panelComparison=(key,stage,describeTake,warm)=>async(win,dir,refresh)=>{
  const before=process.argv.includes('--'+key+'-before'),out=path.join(dir,'combat-popup-review');
  const selected=process.env.POPUP_REVIEW_CASE?.split(',');
  const run=(fn,...args)=>win.webContents.executeJavaScript('('+fn.toString()+')(...'+JSON.stringify(args)+')');
  await win.webContents.executeJavaScript("__game.hydrated().then(()=>{window.requestAnimationFrame=()=>0;__game.account().ledger.prologue_lived=1;__game.devStartRun('warrior');__game.ui.hideAll();__game.step(90);__game.hold(true);})");
  if(warm)await warm(win);
  const rows=await run(key=>{
    const api=window.panelComparison=window[key+'Review'];
    return api.roster(api);
  },key);
  let warmed=false;
  for(const row of rows){
    if(selected&&!selected.includes(row.id))continue;
    refresh();
    const wait=()=>new Promise(done=>setTimeout(done,140));
    try{
      await run(stage,row,before);
      // Allow the first panel transition to finish before reading native pixels.
      if(!warmed){await new Promise(done=>setTimeout(done,550));warmed=true;}
      await wait();
      const spot=await run(()=>window.panelComparison.live.anchor());
      const rect={width:320,height:128,x:Math.max(0,Math.min(880,spot.x-160)),y:Math.max(0,Math.min(772,spot.y-(spot.rise??103)))};
      const shot=async()=>{
        const shot=await win.webContents.capturePage(rect);
        assert(!shot.isEmpty(),'empty panel');return shot.toDataURL();
      };
      const reframes=await run(()=>!!window.panelComparison.live.settled);
      const page=reframes?await win.webContents.capturePage():null;
      let first=reframes?null:await shot();
      await run(()=>window.panelComparison.live.act());
      await wait();
      if(page){
        const to=await run(()=>window.panelComparison.live.settled());
        rect.x=Math.max(0,Math.min(880,to.x-160));
        rect.y=Math.max(0,Math.min(772,to.y-(spot.rise??103)));
        first=page.crop(rect).toDataURL();
      }
      const steps=await run(()=>window.panelComparison.live.engraving??0);
      const backdrops=[];
      if(steps>0){
        assert(steps<=45,'panel animation exceeds comparison duration');
        for(let step=0;step<=steps;step++){
          await run(ms=>window.panelComparison.live.scrub(ms),step*50);
          // capturePage reads the last composited frame.
          await new Promise(done=>setTimeout(done,24));
          if(step<steps)backdrops.push(await shot());
        }
      }
      const last=await shot();
      // Check the cue is visible over the real panel in the native compositor,
      // in addition to sampling its clock at deterministic 50 ms intervals.
      if(!before&&!spot.hud){
        await run(()=>window.panelComparison.live.motion.frame(800));
        await wait();
        const onPanel=await shot();
        await run(async(a,b)=>{
          const tile=document.createElement('canvas');tile.width=320;tile.height=128;
          const g=tile.getContext('2d');
          async function read(src){
            const im=new Image();im.src=src;await im.decode();
            g.drawImage(im,0,0,320,128);return g.getImageData(0,0,320,128).data;
          }
          const x=await read(a),y=await read(b);
          let changed=0;
          for(let i=0;i<x.length;i+=4)if(Math.abs(x[i]-y[i])+Math.abs(x[i+1]-y[i+1])+Math.abs(x[i+2]-y[i+2])>85)changed++;
          window.panelComparison.live.check(changed>115,'overlay invisible over panel '+changed);
        },last,onPanel);
      }
      const value=await run(film,rect,first,last,backdrops);
      const file=path.join(out,row.id+'.original.json');
      if(before)fs.writeFileSync(file,JSON.stringify(value));
      else{
        const prior=JSON.parse(fs.readFileSync(file,'utf8'));
        assert.deepEqual(value.pairing,prior.pairing,row.id+' position or action mismatch');
        assert.deepEqual(value.motion.markers,prior.originalMotion.markers);
        assert.equal(value.motion.count,prior.originalMotion.count);
        delete prior.pairing;delete value.pairing;
        fs.writeFileSync(path.join(out,row.id+'.encounter.json'),JSON.stringify(describeTake({...value,...prior})));
      }
      console.log(row.id,value.motion?.count??value.originalMotion.count,'frames');
    }catch(e){console.error(row.id,e.message.slice(0,500));throw e;}
    finally{await run(()=>window.panelComparison.live?.stop());}
  }
};
