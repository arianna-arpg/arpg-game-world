import type { SurfaceMaterial, WorldMomentProfile } from '../../data/worldMoments';
import { hash01, shade } from './color';
import { drawSkillMark } from './skillBurstVoice';
import { knuckledBone } from './terrainProps';

type Surface = Extract<WorldMomentProfile,{kind:'surface'}>;
const turn = Math.PI*2;

function surfaceFragment(ctx: CanvasRenderingContext2D, material: Exclude<SurfaceMaterial,'chains'>,
  size: number, age: number, color: string): void {
  if (material === 'boneChips') {
    knuckledBone(ctx, Math.max(5,size*3.7), shade(color,.22));
  } else if (material === 'splinters' || material === 'thorns') {
    ctx.fillStyle=color; ctx.beginPath(); ctx.moveTo(-size*1.6,size*.40);
    if(material==='thorns')ctx.quadraticCurveTo(0,size*.68,size*1.1,-size*1.3);
    else ctx.lineTo(size*1.8,-size*.63);
    ctx.lineTo(size*.43,size*.47); ctx.lineTo(-size*.72,size*.74);
    ctx.closePath(); ctx.fill(); ctx.strokeStyle=shade(color,.40); ctx.lineWidth=.85;
    ctx.beginPath(); ctx.moveTo(-size*1.3,size*.38); ctx.lineTo(size*.62,-size*.21); ctx.stroke();
  } else {
    drawSkillMark(ctx,material,size,age);
  }
}

/** Local material responding at the issuer's position. reach is the maximum
 * art extent in world units, including on sites whose gameplay radius is large. */
export function drawSurfaceReaction(ctx: CanvasRenderingContext2D, art: Surface,
  radius: number, seed: number, color: string, age: number): void {
  const r = Math.min(radius,art.reach);
  if (r <= 0) return;
  // Workshop and field props emit from the working surface above their base.
  if (art.lift) ctx.translate(0,-art.lift);
  const light = shade(color,.37), fade = Math.min(1,(1-age)*3);
  ctx.globalAlpha *= fade;
  if (art.movement === 'unshackle') {
    // The inner links begin outside the bound body. Each pair tears apart
    // along a spoke, with a dark lip that reads against pale monster art.
    const size = Math.min(5,radius*.085);
    const flight = Math.sin(Math.min(1,age*1.4)*Math.PI*.5);
    const body = Math.max(0,radius-art.reach);
    for (let i=0;i<art.count;i++) {
      const a=turn*(i+.5)/art.count+seed*.013;
      ctx.save();ctx.rotate(a);
      ctx.translate(Math.max(0,Math.min(radius*.90-size*2.3,body+art.reach*(.24+.29*flight))),0);
      for(const side of [-1,1]){
        ctx.save();ctx.translate(side*size*(.48+flight*.7),side*size*flight*.72);
        ctx.rotate(side*(.45+age*1.3));
        ctx.beginPath();ctx.ellipse(0,0,size,size*.6,0,.65,turn-.28);
        ctx.strokeStyle='#3a281e';ctx.lineWidth=2.8;ctx.stroke();
        ctx.strokeStyle=side>0?light:color;ctx.lineWidth=1.45;ctx.stroke();ctx.restore();
      }
      ctx.restore();
    }
    return;
  }
  if (art.movement === 'ripple' || art.movement === 'drain') {
    ctx.lineWidth = 1.25; ctx.strokeStyle = color;
    for(let i=0;i<art.count;i++) {
      const wave = (age*.74 + i/art.count)%1;
      const width = r*(.14+.78*(art.movement==='drain' ? 1-wave : wave));
      ctx.beginPath();ctx.ellipse(0,0,width,width*.66,0,.18,turn-.2);
      ctx.stroke();
    }
    ctx.fillStyle=light;ctx.beginPath();ctx.ellipse(-r*.22,-r*.21,2,.78,-.32,0,turn);ctx.fill();
    if (art.material!=='chimes' && art.material!=='chains') {
      ctx.translate(r*.20,-r*.18);ctx.rotate(-1.2);
      surfaceFragment(ctx,art.material,r*.17,age,color);
    }
    return;
  }
  if (art.movement === 'inlay') {
    // Light runs along fixed channels cut into the stone, in its own plane.
    ctx.lineWidth=1.6;
    for(let i=0;i<art.count;i++) {
      const a=turn*i/art.count-Math.PI/2;
      ctx.save();ctx.rotate(a);
      ctx.strokeStyle=color;ctx.beginPath();
      const front=r*(.61+age*.29), offset=art.material==='rays'?0:-r*.10;
      ctx.moveTo(r*.19,0);ctx.lineTo(r*.43,0);
      if (art.material==='arcs') ctx.lineTo(r*.37,-r*.15);
      ctx.lineTo(r*.56,offset);ctx.lineTo(front,offset);
      ctx.stroke();ctx.fillStyle=light;ctx.fillRect(front-1,offset-1,2,2);
      ctx.restore();
    }
    return;
  }
  const lift = art.movement==='embers'||art.movement==='vapor';
  for(let i=0;i<art.count;i++){
    const jitter=hash01(i,seed+17), a=turn*(i+jitter*.55)/art.count;
    const u=art.movement==='draw'?1-age:age;
    const d=r*(.18+(.52+.20*jitter)*u);
    const x=lift?r*((jitter-.5)*.78+Math.sin(i+age*3)*age*.16):Math.cos(a)*d;
    const y=lift?-r*(.15+age*(.57+.40*jitter)):Math.sin(a)*d*.75-Math.sin(Math.PI*u)*r*.19;
    const size=Math.max(1.15,r*(.08+.035*jitter));
    ctx.save();ctx.translate(x,y);ctx.rotate(lift?-.95+.5*jitter:a+age*.65);
    ctx.fillStyle=i%3?color:light;ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=1.25;
    if(art.material==='chains'){
      ctx.beginPath();ctx.ellipse(0,0,size*1.25,size*.58,0,.45,turn-.06);ctx.stroke();
    }else if(art.material==='sparks'){
      ctx.fillRect(-size,0,size*1.9,1.2);
    }else{
      surfaceFragment(ctx,art.material,size,age,i%3?color:light);
    }
    ctx.restore();
  }
}
