import { SKILLS } from '../src/data/skills';
import { fieldMarkCount } from '../src/data/skillFlightVisuals';
import { fieldProfile } from '../src/data/skillAreaVisuals';
import { makeSkillInstance } from '../src/engine/skills';
import { mod } from '../src/engine/stats';

/** Same bearer, floor, lighting, camera scale and animation phase across each row. */
export function visualStrengthStudy() {
  __game.account().ledger.prologue_lived=1;
  __game.devStartRun('warrior'); __game.ui.hideAll(); __game.hold(true);
  const w=__game.world(), p=w.player, r=__game.renderer;
  w.loadZone('crossroads');
  const enemy=w.createMonster('brute',4,'enemy');
  enemy.pos=w.findFreeSpot({x:p.pos.x+110,y:p.pos.y+50},enemy.radius,p.tier);
  enemy.tier=p.tier;enemy.spawnedAt=-100;enemy.brain=undefined;
  w.actors=[p,enemy];w.flashes=[];w.texts=[];
  const sheet=document.createElement('canvas');sheet.width=870;sheet.height=670;
  const ctx=sheet.getContext('2d');ctx.fillStyle='#15191c';ctx.fillRect(0,0,870,670);
  const beforeCamera=r.directorFocus,beforeMode=r.worldOnly;
  const previousClock=Object.getOwnPropertyDescriptor(performance,'now');
  function crop(center,span) {
    r.directorFocus=center;r.render(w);
    const src=r.ctx.canvas,at=r.toScreen(center),size=span*r.zoom;
    const frame=document.createElement('canvas');frame.width=260;frame.height=142;
    frame.getContext('2d').drawImage(src,at.x-size*260/142/2,at.y-size/2,size*260/142,size,0,0,260,142);
    return frame;
  }
  function place(frame,column,row,label) {
    const x=23+column*281,y=50+row*207;
    ctx.drawImage(frame,x,y);
    ctx.font='15px system-ui';ctx.fillStyle='#e7ddcc';ctx.fillText(label,x,y+163);
  }
  function heading(label,row) {
    ctx.font='bold 18px system-ui';ctx.fillStyle='#f3e8d8';ctx.fillText(label,23,34+row*207);
  }
  function energy(frame,control){
    const rgba=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    const a=rgba(frame),b=rgba(control);let total=0;
    for(let i=0;i<a.length;i+=4)total+=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);
    return total;
  }
  try {
    Object.defineProperty(performance,'now',{configurable:true,value:()=>3200});
    r.worldOnly=true;
    // Put the fork on its active beat for all three shots.
    w.time=20*.94+.15-enemy.id*.731;
    while(w.time<0)w.time+=.94;
    const bodyCenter={x:enemy.pos.x,y:enemy.pos.y-3};
    const bodySpan=enemy.radius*4.2;
    crop(bodyCenter,bodySpan);const control=crop(bodyCenter,bodySpan);
    for(const [row,id,inputs] of [[0,'shock',[.25,1,2]],[1,'burn',[.1,.5,1.05]]]){
      heading(row===0?'Shock · damage taken':'Ignite · damage over the full burn',row);
      const energyLevels=[];
      for(const [i,input] of inputs.entries()){
        enemy.endStatus(id);
        const dps=id==='burn'?input*enemy.life/4:0;
        if(!enemy.applyStatus(id,dps,1,'visual encounter',{power:id==='shock'?input:1}))throw Error('Ailment refused');
        const frame=crop(bodyCenter,bodySpan);energyLevels.push(energy(frame,control));
        place(frame,i,row,id==='shock'?'+'+Math.round(20*input)+'% damage taken':Math.round(input*100)+'% of starting life');
      }
      if(!(energyLevels[0]>0 && energyLevels[1]>energyLevels[0] && energyLevels[2]>energyLevels[1]))
        throw Error(id+' did not visibly increase across the three combat frames: '+energyLevels.join(', '));
      enemy.endStatus(id);
    }
    heading('Iron Resolve · effective aura radius',2);
    const skill=makeSkillInstance(SKILLS.determination);
    p.sheet.setSource('visual-study-mana',[mod('mana','override',1000)]);p.fillResources();
    for(const [i,multiplier] of [.5,1,2].entries()){
      w.deactivateAura(p,skill.def.id);p.sheet.setSource('visual-study-radius',[mod('aoeRadius','override',multiplier)]);
      w.executeSkill(p,skill,p.pos);
      const aura=[...p.activeAuras.values()].find(a=>a.inst===skill);
      if(!aura||Math.abs(aura.radius-125*multiplier)>.01)throw Error('Aura disagrees with the effective radius');
      place(crop(p.pos,540),i,2,aura.radius+' units · '+fieldMarkCount(fieldProfile('determination'),aura.radius)+' shield marks');
    }
    return {image:sheet.toDataURL('image/png'),summary:'Shock and Ignite visibly increased across three gameplay strengths. Iron Resolve drew three resolved aura radii.'};
  } finally {
    r.directorFocus=beforeCamera;r.worldOnly=beforeMode;
    if(previousClock)Object.defineProperty(performance,'now',previousClock);else delete performance.now;
  }
}
