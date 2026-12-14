import { INSCRIPTION_COMBAT_CUES } from '../src/data/inscriptionMotion';
import { SUPPORTS } from '../src/data/supports';
import { SKILLS } from '../src/data/skills';
import { makeSkillGem } from '../src/engine/skills';
import { auditSupports } from '../scripts/hotbar-study/supportCoverage';
import { supportMarks, supportRoles } from '../src/engine/supportPresentation';
import { drawInscriptionMotion } from '../src/render/vis/inscriptionMotion';
import { GLASS, reflectedBearing } from '../src/engine/optics';
import { drawSupportRail } from '../src/render/vis/supportRail';

export function inspect(){
  window.requestAnimationFrame=()=>0;
  __game.account().ledger.prologue_lived=1;
  __game.devStartRun('warrior'); __game.ui.hideAll(); __game.step(180); __game.hold(true);
  const world=__game.world(), r=__game.renderer, rows=[], failures=[];
  const pos={...world.player.pos}, tier=world.player.tier;
  const body=world.createMonster('zombie',1,'enemy');
  body.pos={...pos}; body.facing=body.facingPrev=.25; body.brain=undefined; body.spawnedAt=-30;
  body.mirrorHeldBy=998; body.skills=[]; world.actors.push(body);
  const time=world.time, original=r.ctx;
  const tile=document.createElement('canvas'), frames=16, width=252, height=166;
  tile.width=frames*width; tile.height=height;
  const ctx=tile.getContext('2d',{willReadFrequently:true});
  function strip(id,label,description,paint){
    ctx.clearRect(0,0,tile.width,height);
    for(let frame=0;frame<frames;frame++){
      const t=frame/frames;
      world.time=time+t;
      ctx.save(); ctx.beginPath(); ctx.rect(frame*width,0,width,height); ctx.clip();
      ctx.translate(frame*width+width/2,height/2);
      paint(t); ctx.restore();
    }
    const sample=ctx.getImageData(0,0,width*frames,height).data;
    if(!sample.some((v,i)=>i%4===3&&v>16)) failures.push(id+' blank');
    rows.push({id,label,description,image:tile.toDataURL('image/webp',.97)});
  }
  const pane={pos,tier,radius:16,facing:-.19,color:'#94deed',id:998,owner:world.player};
  function scene(id,title,note,kind,color,extra={}){
    strip(id,title,note,t=>{
      const held=extra.held;
      const m=pane.mirror={kind,depth:19,span:32,fireAt:time+.95,...(held?{prisoner:body.id,releaseAt:time+GLASS.holdTime}:{})};
      if (!held && (kind==='speculum'||kind==='prism') && t>=.375) {
        const incoming=.34, split=kind==='prism';
        Object.assign(m,{contactAt:time+.375,contactX:pos.x,contactY:pos.y,incoming,
          outgoing:reflectedBearing(incoming,pane.facing)-(split ? .19 : 0),outputStep:.19,outputCount:split?3:1});
      }
      const clock=held?t*(kind==='focus'?GLASS.focusDelay:GLASS.holdTime):t;
      world.time=time+clock;
      pane.color=color;
      body.mirrorDepth=Math.min(1,t*5);
      ctx.scale(2,2); ctx.translate(-pos.x,-pos.y);
      r.drawMirrorPane(pane,world);
      if(held){
        ctx.save(); ctx.translate(pos.x,pos.y);
        ctx.scale(1-.21*body.mirrorDepth,1-.16*body.mirrorDepth);
        ctx.translate(-pos.x,-pos.y); ctx.globalAlpha*=1-.22*body.mirrorDepth;
        r.drawActor(body,world,true); ctx.restore();
        r.drawPrisonGlass?.(pane,world,body.mirrorDepth);
      }
    });
  }
  let checks=0, levels=0;
  try {
    r.ctx=ctx;
    scene('speculum','Silvered Speculum','A glint turns at the silver seam. A hit traces the actual bounce.','speculum','#90e8ff');
    scene('prism','Achromatic Prism','The fan of colors shows where a mixed shot can separate.','prism','#ddafff');
    scene('lens','Passage Glass','The open throat sends a shot through another available pane.','lens','#8fede9');
    scene('witness','Witness Glass','The pupil turns with the tracking pane.','witness','#e7c981');
    scene('focus','Focal Convergence','The moving edges close in as the stored beam approaches release.','focus','#fedc84');
    scene('held','Enemy in glass','Chains hold the enemy until the amber strips run out. A shot can break the glass.','speculum','#90e8ff',{held:true});
    for (const [kind,label,color] of [
      ['prism','Prism','#ddafff'],['lens','Passage Glass','#8fede9'],
      ['witness','Witness Glass','#e7c981'],['focus','Focal Convergence','#fedc84'],
    ]) scene('held_'+kind,label+' · captive',kind==='prism'
      ? 'The chains narrow to fit the prism. The angled amber edges show the remaining hold.'
      : 'The chains close over the captive and the amber edge drains toward release.',kind,color,{held:true});
    pane.mirror=undefined;
    const fixture=(id,title,desc,glass)=>strip(id,title,desc,t=>{
      pane.glass=glass;ctx.scale(2.25,2.25);ctx.translate(-pos.x,-pos.y);
      r.drawGlassFixture(pane,world);
    });
    fixture('polish','Polished Quicksilver','The projection on the fixture catches an incoming projectile from one side.',{face:-.32});
    fixture('spent','Spent silver','The face recharges before it can turn another projectile.',{face:-.32,dullUntil:time+.75});
    fixture('ember','Solar Aperture','A second crossing can ignite the ember before it expires.',{ember:{pos,angle:-.2,until:time+1.1}});
    strip('array','Observatory Array','A dashed sightline turns solid when a foe crosses it. The two gold crystals pulse together while the mark lasts.',t=>{
      const other={x:pos.x+46,y:pos.y-8};
      ctx.scale(2.2,2.2);ctx.translate(-pos.x,-pos.y);
      r.drawGlassFixture({...pane,pos:{x:pos.x-46,y:pos.y+8},glass:{
        partner:other,...(t>=.35?{marked:body.id,markUntil:time+1.6}:{})
      }},world);
    });
    for (const remote of [false,true]) strip(remote?'guide_lens':'guide',
      remote?'Catoptric Ricochet · passage':'Catoptric Ricochet · bank',
      remote?'The outgoing guide starts at the far pane.':'The pale line approaches the bank. Gold travels along the new bearing.',()=>{
        ctx.scale(4,4);ctx.translate(-pos.x,-pos.y);
        const hit={x:pos.x-(remote?10:0),y:pos.y+7};
        const origin=remote?{x:pos.x+6,y:pos.y+3}:hit;
        r.drawGlassFixture({...pane,glass:undefined,bankSight:[{approach:{x:hit.x-10,y:hit.y-7},hit,origin,
          exit:{x:origin.x+13,y:origin.y-13}}]},world);
      });
    const skin={rail:'#192529',trim:'#dfb974'};
    function mark(id){
      const d=SUPPORTS[id],roles=supportRoles(d);
      return {id,name:d.name,color:d.color,serving:true,graft:false,role:roles[0],roles,fired:true,pulse:{at:time+.0625}};
    }
    for(const id of ['cast_on_crit','process_wire','birefringent_cut','polished_quicksilver','verge_escapement','overcharged_filament','runner_rhizome','double_indictment','observatory_array','solar_aperture','glint_transom','collimated_beam']){
      const m=mark(id);
      strip(id,m.name,SUPPORTS[id].description,t=>{
        const linked=[mark('fevered_clause'),m,mark('twin_strings')];
        linked[0].fired=linked[2].fired=false;
        m.fired=t>=.0625&&t<.6125;
        ctx.scale(2.35,2.35);
        if (m.fired && INSCRIPTION_COMBAT_CUES.has(m.id)) {
          ctx.save(); ctx.translate(0,-14);
          drawInscriptionMotion(ctx,m,world.time,10,false); ctx.restore();
        }
        drawSupportRail(ctx,linked,-26,25,52,skin,'engraved',2.35,world.time);
      });
    }
    // Exercise the actual canvas path for every registered socket, including
    // passive designs. This audits the art independently of trigger eligibility.
    const pad=document.createElement('canvas');
    pad.width=pad.height=64;
    const c=pad.getContext('2d',{willReadFrequently:true});
    c.translate(32,32);
    const defs=Object.values(SUPPORTS).map(d=>d.rollBase?{...d,rollBase:{...d.rollBase,forceEnabled:true}}:d);
    // Use the actual level, resolved rolls and linked prerequisites. Merely
    // passing a different rolled key can still select the default cut.
    for(const [index,row] of auditSupports(defs).entries()){
      const id=row.id, def=defs[index], shapes=new Set();
      for(const v of row.variants){
        let signature='';
        for(const trial of v.levels){
          const inst=makeSkillGem(SKILLS[trial.host],1,'legendary');
          trial.links.forEach((key,i)=>inst.sockets[i]={def:SUPPORTS[key],level:1});
          inst.sockets[trial.links.length]={def,rolled:v.rolled,level:trial.level};
          const fitted=supportMarks(world,world.player,inst).find(m=>m.id===id && m.serving);
          if (!fitted) throw Error('Missing fit '+id);
          const at=time+.0625, m={...fitted,fired:true,pulse:{at}};
          if(!signature)inspectRail(m,at);
          signature=inspectMotion(m,at);
          levels++;
        }
        if (def.rollBase && shapes.has(signature)) failures.push(id+' indistinguishable cut '+JSON.stringify(v.rolled));
        shapes.add(signature);
        checks++;
      }
    }
    // Audit the in-game rail separately from the unrestricted art study.
    // The region above the socket should only receive Index engravings.
    function inspectRail(m,at){
      const raised=mark=>{
        c.clearRect(-32,-32,64,64);
        drawSupportRail(c,[mark],-26,12,52,skin,'engraved',1,at+.12);
        return c.getImageData(0,0,64,31).data.some((v,i)=>i%4===3&&v>16);
      };
      if(raised(m)!==INSCRIPTION_COMBAT_CUES.has(m.id) || raised({...m,fired:false,useAt:at}))
        failures.push(m.id+' incorrect engraving');
    }
    function inspectMotion(m,at){
      const {id}=m;
      function paint(dt){
        c.clearRect(-32,-32,64,64);
        if (!drawInscriptionMotion(c,m,at+dt,15)) failures.push(id+' cue missing');
        const data=c.getImageData(0,0,64,64).data;
        if(!data.some((v,i)=>i%4===3&&v>32)) failures.push(id+' blank');
        return data;
      }
      const a=paint(.12), b=paint(.36);
      if(!a.some((v,i)=>v!==b[i])) failures.push(id+' static');
      if(drawInscriptionMotion(c,m,at-1,15)||drawInscriptionMotion(c,m,at+.56,15)
        ||drawInscriptionMotion(c,{...m,serving:false},at+.2,15)
        ||drawInscriptionMotion(c,{...m,fired:false},at+.2,15)) failures.push(id+' false cue');
      let hash=2166136261;
      for (const bytes of [a,b]) for(let i=0;i<bytes.length;i++) hash=Math.imul(hash^bytes[i],16777619);
      return hash;
    }
  } finally { r.ctx=original; world.time=time; }
  return {rows,failures,checks,levels};
}
