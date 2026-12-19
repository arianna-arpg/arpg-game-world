import type { Actor } from '../../engine/actor';
import { GLASS, glassFace, type MirrorPane } from '../../engine/optics';
import { shade, withAlpha } from './color';
import { drawSkillMark } from './skillBurstVoice';

type Brush = CanvasRenderingContext2D;
const TAU = Math.PI * 2, silver='#e1fbff', shadow='#0b1724', brass='#e0b671';
const bands = ['#ffb366','#78ebea','#cd9dff'] as const;

/** The local Y axis runs along the collision face, X along its normal. */
function outline(c:Brush, m:MirrorPane) {
  const w=m.span,d=m.depth;
  c.beginPath();
  if (m.kind==='prism') {
    c.moveTo(-d,-w); c.lineTo(d,0); c.lineTo(-d,w);
  } else if (m.kind==='lens'||m.kind==='witness') {
    c.ellipse(0,0,d,w,0,0,TAU);
  } else {
    c.moveTo(-d,-w*.75); c.lineTo(-d*.54,-w); c.lineTo(d*.6,-w);
    c.lineTo(d,-w*.78); c.lineTo(d,w*.75); c.lineTo(d*.54,w);
    c.lineTo(-d*.6,w); c.lineTo(-d,w*.78);
  }
  c.closePath();
}

function jewel(c:Brush,x:number,y:number,size:number,tint:string,angle=0) {
  c.save(); c.translate(x,y); c.rotate(angle); c.lineWidth=1.4;
  c.fillStyle=shade(tint,-.55); c.strokeStyle=tint; drawSkillMark(c,'facets',size,.27);
  c.fillStyle=silver; c.strokeStyle=silver; drawSkillMark(c,'rays',size*.49,.27); c.restore();
}

function stripe(c:Brush,x:number,h:number,width:number,col:string) {
  c.beginPath(); c.moveTo(x-width-h*.54,-h); c.lineTo(x-h*.54,-h);
  c.lineTo(x+h*.54,h); c.lineTo(x-width+h*.54,h);
  c.fillStyle=col; c.fill();
}

function line(c:Brush, x:number,y:number, X:number,Y:number, color:string, width:number) {
  c.beginPath(); c.moveTo(x,y); c.lineTo(X,Y); c.strokeStyle=color; c.lineWidth=width; c.stroke();
}

/** The two end caps locate the finite face even on a triangular prism. */
function caps(c:Brush,m:MirrorPane,tint:string) {
  const w=m.span,d=m.depth,locked=m.prisoner!==undefined;
  for (const side of [-1,1]) {
    c.save(); c.scale(1,side); c.translate(0,w);
    c.beginPath(); c.moveTo(-d*.52,-w*.15); c.lineTo(0,-w*.04);
    c.lineTo(d*.52,-w*.15); c.lineTo(d*.34,0); c.lineTo(0,w*.1); c.lineTo(-d*.34,0); c.closePath();
    c.fillStyle=locked?'#883f32':'#594536'; c.fill(); c.strokeStyle=locked?'#ffc38b':brass; c.lineWidth=1.2; c.stroke();
    // While occupied the central inlay gives way to the captive. Keep
    // the pane's identifying cut on the crown, clear of the hold timer.
    const r=Math.min(5.6,d*.31);
    if (!locked || side===1 || m.kind==='speculum') {
      jewel(c,0,0,r,locked&&side===1?'#e3967c':tint,Math.PI/2);
    } else {
      c.fillStyle=shadow; c.strokeStyle=tint; c.lineWidth=1.4; c.beginPath();
      if (m.kind==='witness') {
        c.moveTo(-1.45*r,0); c.quadraticCurveTo(0,-1.5*r,1.45*r,0);
        c.quadraticCurveTo(0,1.5*r,-1.45*r,0);
      } else if (m.kind==='prism') {
        c.moveTo(0,r); c.lineTo(-r,-r*.62); c.lineTo(r,-r*.62);
      } else c.arc(0,0,r*.83,0,TAU);
      c.closePath(); c.fill(); c.stroke();
      c.fillStyle=tint;
      if (m.kind==='witness') {
        c.beginPath(); c.ellipse(0,0,r*.3,r*.57,0,0,TAU); c.fill();
      } else if (m.kind==='focus') drawSkillMark(c,'rays',r*1.28,.27);
      else if (m.kind==='prism') jewel(c,0,0,r*.52,tint);
    }
    c.restore();
  }
}

/** An etched folding ray stays on the glass. Its moving point runs
 * down the incident leg, catches the seam and leaves at the same angle. */
function bankInlay(c:Brush, run:number, rise:number, phase:number, tint:string) {
  const x=run*Math.abs(phase*2-1), y=rise*(phase*2-1);
  c.beginPath(); c.moveTo(run,-rise); c.lineTo(0,0); c.lineTo(run,rise);
  c.strokeStyle=withAlpha(shadow,.91); c.lineWidth=3.2; c.stroke();
  c.strokeStyle=withAlpha(tint,.9); c.lineWidth=1.35; c.stroke();
  c.save(); c.translate(x,y); c.rotate(Math.atan2(rise,phase<.5?-run:run));
  c.beginPath(); c.moveTo(3.5,0); c.lineTo(-2.8,-2.9); c.lineTo(-1.2,0); c.lineTo(-2.8,2.9); c.closePath();
  c.fillStyle=silver; c.strokeStyle=shadow; c.lineWidth=1.3;
  c.stroke(); c.fill(); c.restore();
}

function interior(c:Brush, m:MirrorPane, color:string, now:number) {
  const w=m.span,d=m.depth;
  if (m.prisoner!==undefined) return;
  if (m.kind==='speculum') {
    // A moving silver backing, a fine central contact edge and two opposed
    // bevels. No predicted destination is drawn on an untargeted pane.
    line(c,0,-w,0,w,withAlpha(color,.62),Math.min(5,d*.27));
    line(c,0,-w,0,w,silver,1.3);
    // Keep the live trajectory dominant over the demonstration.
    const contactAge=(now-(m.contactAt??-Infinity))/GLASS.contactLife;
    if (contactAge>=0 && contactAge<1) c.globalAlpha*=contactAge**3;
    const u=(now*.87)%1;
    bankInlay(c,d*.76,w*.47,u,silver);
    c.save(); c.scale(-1,-1);
    bankInlay(c,d*.76,w*.47,(u+.5)%1,color);
    c.restore();
    const flare=1-Math.abs((2*u)%1-.5)*2;
    jewel(c,0,0,2.8+3.6*flare**4,silver,Math.PI/2);
  } else if (m.kind==='prism') {
    for (let i=0;i<3;i++) {
      const y=(i-1)*w*.68, tint=bands[i];
      c.beginPath(); c.moveTo(-d,y-w*.24); c.lineTo(d,0); c.lineTo(-d,y+w*.24); c.closePath();
      c.fillStyle=withAlpha(tint,.36); c.fill(); line(c,-d,y,d,0,tint,1.2);
      const u=(now*.82)%1;
      jewel(c,d*(1-2*u),y*u,2.3,tint);
    }
    line(c,-d,-w,d*.12,0,silver,.85); line(c,-d,w,d*.12,0,silver,.85);
  } else if (m.kind==='lens') {
    c.save(); c.scale(d,w);
    for(let i=0;i<3;i++){
      const a=now*1.45+i*TAU/3;
      c.beginPath(); c.arc(0,0,.81,a,a+1.36);
      c.quadraticCurveTo(.24*Math.cos(a+2.9),.24*Math.sin(a+2.9),0,0);
      c.quadraticCurveTo(.5*Math.cos(a+1),.5*Math.sin(a+1),.81*Math.cos(a),.81*Math.sin(a));
      c.fillStyle=withAlpha(color,.51); c.fill();
    }
    c.beginPath(); c.arc(0,0,.35,0,TAU); c.fillStyle=shadow; c.fill();
    c.lineWidth=.05; c.strokeStyle=silver; c.stroke(); c.restore();
    for (let i=0;i<2;i++) {
      const u=(now*.9+i*.5)%1;
      c.beginPath(); c.ellipse(d*u*.58,0,d*(.36-u*.18),w*(.38-u*.2),0,0,TAU);
      c.strokeStyle=withAlpha(silver,1-u); c.lineWidth=1.3; c.stroke();
    }
  } else if (m.kind==='witness') {
    c.save(); c.scale(d,w);
    c.beginPath(); c.moveTo(0,-.86); c.quadraticCurveTo(1.65,0,0,.86);
    c.quadraticCurveTo(-1.65,0,0,-.86); c.closePath();
    c.fillStyle='#162130'; c.fill(); c.strokeStyle=brass; c.lineWidth=.075; c.stroke();
    c.beginPath(); c.ellipse(.1,0,.53,.39,0,0,TAU); c.fillStyle=color; c.fill();
    c.beginPath(); c.ellipse(.14,0,.29,.27,0,0,TAU); c.fillStyle=shadow; c.fill(); c.restore();
    jewel(c,d*.32,-w*.14,3.4,silver);
  } else {
    const charge=1-Math.min(1,Math.max(0,((m.fireAt??now)-now)/GLASS.focusDelay));
    for (const s of [-1,1]) {
      const reach=w*(.8-charge*.64);
      line(c,d*.7,s*reach,-d*.61,0,color,2.2);
      line(c,-d*.61,0,d*.7,-s*reach,silver,.85);
      jewel(c,d*.68,s*reach,3.4,color);
    }
    jewel(c,-d*.61,0,2.4+charge*4,color);
  }
}

/** Real incident and outgoing directions, recorded only after a contact.
 * Travel through a portal is discontinuous. Never join the two mouths. */
function glint(c:Brush, pane:Actor, now:number) {
  const m=pane.mirror!;
  const u=(now-(m.contactAt??-Infinity))/GLASS.contactLife;
  if (u<0||u>=1) return;
  c.save(); c.translate((m.contactX??pane.pos.x)-pane.pos.x,(m.contactY??pane.pos.y)-pane.pos.y);
  c.globalAlpha*=1-u*u;
  const reach=Math.min(34,m.span*1.12);
  if (m.incoming!==undefined) {
    const x=-reach*Math.cos(m.incoming),y=-reach*Math.sin(m.incoming);
    line(c,0,0,x,y,shadow,3.2);
    line(c,0,0,x,y,silver,1.45);
  }
  if (m.outgoing!==undefined) {
    const n=m.outputCount??1;
    for (let i=0;i<n;i++) {
      const dir=m.outgoing+i*(m.outputStep??0);
      const x=reach*Math.cos(dir), y=reach*Math.sin(dir), col=n>1?bands[i%3]:pane.color;
      line(c,0,0,x,y,shadow,3.6);
      line(c,0,0,x,y,col,2.1);
      const travel=.23+u*.77;
      c.save(); c.translate(x*travel,y*travel); c.rotate(dir);
      c.beginPath(); c.moveTo(4.4,0); c.lineTo(-3,-3); c.lineTo(-1.8,0); c.lineTo(-3,3); c.closePath();
      c.strokeStyle=shadow; c.lineWidth=1.45; c.stroke(); c.fillStyle=n>1?col:silver; c.fill(); c.restore();
    }
  }
  jewel(c,0,0,7,silver,now); c.restore();
}

export function drawPane(c:Brush,pane:Actor,now:number) {
  const m=pane.mirror!, w=m.span,d=m.depth, held=m.prisoner!==undefined;
  const color=held?'#e3967c':pane.color;
  c.save(); c.translate(pane.pos.x,pane.pos.y); c.lineJoin=c.lineCap='round';
  c.save(); c.rotate(pane.facing);
  const ground=c.createLinearGradient(-d,-w,d,w);
  ground.addColorStop(0,shade(color,-.3)); ground.addColorStop(.33,shade(color,-.71));
  ground.addColorStop(.58,shadow); ground.addColorStop(1,shade(color,-.45));
  outline(c,m); c.fillStyle=ground; c.fill(); c.strokeStyle=shadow; c.lineWidth=5; c.stroke();
  const edge=c.createLinearGradient(-d,w*.75,d,-w);
  edge.addColorStop(0,silver); edge.addColorStop(.24,shade(color,-.23));
  edge.addColorStop(.52,color); edge.addColorStop(.72,silver); edge.addColorStop(1,shade(color,-.18));
  c.strokeStyle=edge; c.lineWidth=2.65; c.stroke();
  c.save(); c.clip();
  stripe(c,-d*.21,w,d*.55,withAlpha(color,.23));
  stripe(c,d*.44,w,d*.11,withAlpha(silver,.4));
  const sweep=(((now*.37+pane.id*.17)%1)*2-1)*(d+w*.6)*1.3;
  stripe(c,sweep,w,d*.32,withAlpha(silver,held?.09:.32));
  stripe(c,sweep+d*.14,w,d*.055,withAlpha(silver,.68));
  c.save(); c.scale(.84,.9); outline(c,m); c.lineWidth=.95; c.strokeStyle=withAlpha(silver,.57); c.stroke(); c.restore();
  interior(c,m,color,now);
  c.restore();
  if (m.kind==='prism') {
    // The point of contact still spans the full height of the pane.
    // Tie its ends to the bevels instead of leaving two floating caps.
    for (const side of [-1,1]) {
      line(c,-d,side*w,0,side*w,shadow,3.2);
      line(c,-d,side*w,0,side*w,color,1.3);
      line(c,0,side*w,0,side*w*.47,withAlpha(color,.76),1.2);
    }
  }
  caps(c,m,pane.color);
  c.restore();
  if (!held) glint(c,pane,now);
  c.restore();
}

/** Top glaze and lockwork are drawn after the actual captive. Keep the
 * center open so silhouette, pose and health stay visible. */
export function drawPrison(c:Brush,pane:Actor,now:number,depth:number) {
  const m=pane.mirror!, w=m.span,d=m.depth;
  if (m.prisoner===undefined || m.apparatus) return;
  const left=Math.max(0,Math.min(1,((m.releaseAt??now)-now)/GLASS.holdTime));
  c.save(); c.translate(pane.pos.x,pane.pos.y); c.rotate(pane.facing); c.lineJoin='round';
  c.save(); outline(c,m); c.clip();
  stripe(c,d*.48,w,d*.23,withAlpha('#dbf6ff',.16+depth*.14));
  stripe(c,-d*.3,w,d*.08,withAlpha(silver,.49));
  c.restore();
  for (const side of [-1,1]) {
    c.save(); c.scale(1,side); c.translate(0,w*(.69+.18*(1-depth)));
    const half=m.kind==='prism'?d*.43:d*.8;
    if(m.kind==='prism') c.translate(-d*.57,0);
    for(let i=-2;i<=2;i++){
      c.beginPath(); c.ellipse(i*half*.44,0,half*.29,i%2?1.45:2.9,.14*i,0,TAU);
      c.strokeStyle=shadow; c.lineWidth=3.4; c.stroke();
      c.lineWidth=1.4; c.strokeStyle=i%2?'#ffca86':'#ffe6ba'; c.stroke();
    }
    jewel(c,0,0,4.5,'#ff9b66',Math.PI/2);
    c.restore();
  }
  for(const side of [-1,1]){
    const x=side*d;
    if (m.kind==='prism' && side===1) {
      for (const s of [-1,1]) {
        line(c,x,0,-x*.1,s*w*.55,shadow,3.6);
        line(c,x,0,x*(1-1.1*left),s*w*.55*left,'#ffbc7e',1.8);
      }
    } else {
      line(c,x,-w*.55,x,w*.55,shadow,3.6);
      line(c,x,-w*.55*left,x,w*.55*left,'#ffbc7e',1.8);
    }
  }
  c.restore();
}

/** A separate one-way fixture. Its offset, angle and endpoints use the
 * very same face calculation as the projectile contact test. */
export function drawFixture(c:Brush,a:Actor,now:number) {
  const g=a.glass;
  c.save(); c.lineJoin=c.lineCap='round';
  for (const {approach,hit,origin,exit} of a.bankSight??[]) {
    line(c,approach.x,approach.y,hit.x,hit.y,'#aedcea',1.2);
    const from=origin??hit;
    line(c,from.x,from.y,exit.x,exit.y,'#fff2c3',1.55);
    jewel(c,hit.x,hit.y,3.6,silver);
    const u=(now*1.65)%1;
    jewel(c,from.x+(exit.x-from.x)*u,from.y+(exit.y-from.y)*u,2.8,'#ffe8a0',Math.atan2(exit.y-from.y,exit.x-from.x));
  }
  if (g?.partner) {
    const p=g.partner, live=(g.markUntil??0)>now && g.marked!==undefined;
    c.setLineDash(live?[]:[5,4]); c.lineDashOffset=-now*9;
    line(c,a.pos.x,a.pos.y,p.x,p.y,live?'#fff1b7':'#9cbfdc',live?2:1.2); c.setLineDash([]);
    // Once the wire is tripped the dash motion stops. The two sight
    // crystals beat together until the mark expires or a shot spends it.
    const size=live?4.55+.65*Math.cos(((g.markUntil??now)-now)*12):3;
    for (const u of [.16,.84]) jewel(c,a.pos.x+(p.x-a.pos.x)*u,a.pos.y+(p.y-a.pos.y)*u,size,live?brass:silver);
  }
  if (g?.ember && g.ember.until>now) {
    const e=g.ember;
    c.save(); c.translate(e.pos.x,e.pos.y); c.rotate(e.angle);
    c.fillStyle='#f88a3b'; c.strokeStyle='#ffe18a'; c.lineWidth=1.5;
    drawSkillMark(c,'flame',6+Math.sin(now*7),now);
    c.beginPath(); c.arc(0,0,GLASS.emberCatch,-Math.PI/2,-Math.PI/2+TAU*Math.min(1,(e.until-now)/GLASS.emberLife));
    c.strokeStyle='#ffb957'; c.lineWidth=1.1; c.stroke(); c.restore();
  }
  if (g?.face!==undefined && a.mirror?.prisoner===undefined) {
    const {center,span:s}=glassFace(a.pos,a.radius,g.face);
    const ready=now>=(g.dullUntil??0), fill=ready?1:Math.max(0,1-((g.dullUntil??0)-now)/GLASS.polishRecharge);
    c.translate(center.x,center.y); c.rotate(g.face);
    c.beginPath();c.moveTo(0,-s);c.lineTo(-5,-s*.68);c.lineTo(-5,s*.68);c.lineTo(0,s);c.closePath();
    c.fillStyle=ready?'#4a8398':'#40454e';c.fill();c.strokeStyle=shadow;c.lineWidth=2.3;c.stroke();
    line(c,0,-s,0,s,'#66717a',3.6); line(c,0,s,0,s-2*s*fill,ready?silver:'#a4b7c4',2.5);
    for(const side of [-1,1]) jewel(c,-1,s*side,2.8,ready?brass:'#828485');
    if (ready) bankInlay(c,Math.min(11,s*.88),s*.66,(now*1.1)%1,'#b5f9ff');
  }
  c.restore();
}
