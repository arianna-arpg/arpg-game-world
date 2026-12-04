exports.entry = `import { makeSimWorld } from '../src/sim/arena';
import { ELITE_AFFIXES } from '../src/data/eliteAffixes';
window.rushTrial={makeSimWorld,cycle:ELITE_AFFIXES.bull_rush.cycle};`;

exports.inspect = function inspectRush() {
  __game.hold(true);
  const {makeSimWorld, cycle}=window.rushTrial, w=makeSimWorld('warrior',6471), r=__game.renderer;
  w.zoneMap.rush_field={...w.zoneMap.crossroads,id:'rush_field',seed:31337};
  w.loadZone('rush_field');
  const p=w.player, a=w.createMonster('skeleton_warrior',40,'enemy');
  for (let i=0; i<16; i++) {
    const theta=i*Math.PI/8, pt={x:p.pos.x-150*Math.cos(theta),y:p.pos.y-150*Math.sin(theta)};
    const end=w.clipShot(p.pos,pt,p.tier);
    if (Math.hypot(end.x-pt.x,end.y-pt.y)<1 && !w.pointInSolid(pt.x,pt.y,a.radius,p.tier)) {
      a.pos=pt; break;
    }
    if(i===15)throw Error('No straight charge lane on generated ground');
  }
  a.tier=p.tier; w.actors=[p,a]; w.promoteMonster(a,'rare',1,{affixes:['bull_rush']});
  const start={...a.pos}, original={focus:r.directorFocus,worldOnly:r.worldOnly};
  const sheet=document.createElement('canvas'); sheet.width=840; sheet.height=490;
  const ctx=sheet.getContext('2d');ctx.fillStyle='#192226';ctx.fillRect(0,0,sheet.width,sheet.height);
  const failures=[], labels=['Wind-up begins','Halfway','Just before impact','Rush released'];
  try {
    r.directorFocus={x:(a.pos.x+p.pos.x)/2,y:(a.pos.y+p.pos.y)/2};r.worldOnly=true;
    r.render(w);
    for (const [i,dt] of [cycle.initialDelay+.1,cycle.warning*.5,cycle.warning*.47,cycle.warning*.031].entries()) {
      w.time+=dt;w.refreshEliteAffixes(dt);
      const mark=w.eliteEffects.find(row=>row.sub==='rush');
      if(i<3 && (!mark || Math.abs(mark.progress-[0,.5,.97][i])>1e-4))failures.push(labels[i]+' clock');
      if(i===3 && (mark || Math.hypot(a.pos.x-start.x,a.pos.y-start.y)<20))failures.push('release');
      r.render(w);
      const center=r.toScreen(r.directorFocus);
      const sw=Math.min(r.canvas.width,Math.round(345*r.zoom)),sh=Math.min(r.canvas.height,Math.round(175*r.zoom));
      const sx=Math.max(0,Math.min(r.canvas.width-sw,Math.round(center.x-sw/2)));
      const sy=Math.max(0,Math.min(r.canvas.height-sh,Math.round(center.y-sh/2)));
      const x=10+(i%2)*415,y=10+Math.floor(i/2)*240;
      ctx.drawImage(r.canvas,sx,sy,sw,sh,x,y,405,205);
      ctx.fillStyle='#ede2c8';ctx.font='16px Georgia';ctx.fillText(labels[i],x,y+226);
      if(mark){
        // Subtract this exact mark from the same frozen encounter. This also
        // exercises the real floor and camera visibility gates before painting.
        const live=r.ctx.getImageData(sx,sy,sw,sh).data, rows=w.eliteEffects;
        try{w.eliteEffects=rows.filter(v=>v!==mark);r.render(w);}finally{w.eliteEffects=rows;}
        const quiet=r.ctx.getImageData(sx,sy,sw,sh).data;
        let n=0;
        for(let j=0;j<live.length;j+=4) if(Math.abs(live[j]-quiet[j])+Math.abs(live[j+1]-quiet[j+1])+Math.abs(live[j+2]-quiet[j+2])>32)n++;
        if(n<48)failures.push(labels[i]+' missing in the combat frame');
      }
    }
  } finally {r.directorFocus=original.focus;r.worldOnly=original.worldOnly;}
  return {count:labels.length, failures, samples:sheet.toDataURL('image/png'), fatal:__game.crash().fatal};
};
