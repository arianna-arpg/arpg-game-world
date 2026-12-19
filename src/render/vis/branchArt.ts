import type { TreeBlock } from '../../engine/skills';
import { type Brush, arc, brass, bone, frond, glint, oval, pale, panel, pearl, pi, pose, ramp, sides, sin, tau, thread } from './callingBrush';

export const BRANCH_CUE = { duration: 1640, reduced: 1020, radius: 24, flash: 680, paper: 1060 };
export function isFieldBlock(block:TreeBlock) { return block.reason==='hot'||block.reason==='foe'; }
export function isBranchLock(block:TreeBlock) { return block.reason==='fork'||block.reason==='sealed'; }

/** A refused control keeps its own silhouette. A sealed page uses only
 * the edge of the parchment, leaving the chart to explain the choice. */
export function paintBranchContact(c:Brush,block:TreeBlock,at:BranchPoint,button:DOMRect|null,ms:number,quiet:boolean,film?:HTMLCanvasElement) {
  const field=isFieldBlock(block), t=quiet ? .25 : ms/(field ? BRANCH_CUE.flash : BRANCH_CUE.paper);
  const strength=quiet ? .85 : ramp(t,0,.09)*(1-ramp(t,.28,1));
  const color=field ? '#ff493f' : '#d8be8a';
  c.save();
  c.globalAlpha=strength;
  c.translate(at.x,at.y);
  if (button) {
    const w=button.width,h=button.height;
    c.translate(-w/2,-h/2);
    c.beginPath();
    c.roundRect(1,1,w-2,h-2,4);
    c.lineWidth=2;
    c.strokeStyle=color;
    c.shadowColor=color;
    c.shadowBlur=13;
    c.stroke();
    c.clip();
    c.shadowBlur=0;
    c.globalAlpha*=field ? .17 : .35;
    if (film) c.drawImage(film,0,0,w,h);
    else { c.fillStyle=color;c.fill(); }
  } else {
    const r=at.r;
    light(c,0,0,r+16,color,.78);
    c.shadowColor=color;
    c.shadowBlur=8;
    arc(c,0,0,r+1.3,r+1.3,0,tau,field?'#ff9684':bone,2.2);
    if(field) oval(c,0,0,r,r,'#fe3a30');
  }
  c.restore();
}
export interface BranchPoint { x:number; y:number; r:number }
export interface BranchMarks {
  at:BranchPoint;
  path:BranchPoint[];
  guides:BranchPoint[];
  milestones:BranchPoint[];
  color:string;
  budget:number;
  button:boolean;
}

const red='#ff725e', wine='#953742', coal='#100e1a', gold='#ffce75', ice='#90edff', mint='#8cf0ab';
function light(c:Brush,x:number,y:number,r:number,color:string,strength=.5){
  const wash=c.createRadialGradient(x,y,0,x,y,r);
  wash.addColorStop(0,color);wash.addColorStop(1,'transparent');
  c.save();c.globalAlpha*=strength;c.fillStyle=wash;c.fillRect(x-r,y-r,2*r,2*r);c.restore();
}
function inlay(c:Brush,x:number,y:number,u:number,v:number,color:string,w=1.5){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=w;c.stroke();
}

// A bead follows the actual graph edges from the attempted node to its
// blocking ancestor. No arrows or invented links across different limbs.
function trail(c:Brush,marks:BranchMarks,t:number,color:string){
  const n=marks.path.length,travel=ramp(t,.08,.57);
  let p=marks.at;
  for(let i=0;i<n;i++){
    const q=marks.path[i],s=Math.min(1,Math.max(0,n*travel-i));
    const x=p.x+(q.x-p.x)*s,y=p.y+(q.y-p.y)*s;
    if(s>0){
      inlay(c,p.x,p.y,x,y,coal,4);
      inlay(c,p.x,p.y,x,y,color,1.8);
      if(s<1){
        light(c,x,y,12,color,.9);glint(c,x,y,5);
        for(let j=1;j<=3;j++){
          const k=Math.max(0,s-.08*j);oval(c,p.x+(q.x-p.x)*k,p.y+(q.y-p.y)*k,2-j*.4,2-j*.4,pale);
        }
      }
    }
    p=q;
  }
}
function catchLight(c:Brush,p:BranchPoint,t:number,color:string){
  const k=ramp(t,.32,.6),r=p.r+4+2*sin(pi*k);
  pose(c,p.x,p.y,0,k);
  light(c,0,0,r*1.65,color,.58);
  for(const d of sides){
    const a=d*pi/2;
    arc(c,0,0,r,r,a-1.36*k,a+1.36*k,coal,4);
    arc(c,0,0,r,r,a-1.36*k,a+1.36*k,color,1.8);
  }
  glint(c,0,-r,3+3*sin(k*pi),pale);c.restore();
}
function steps(c:Brush,t:number){
  for(let i=0;i<4;i++){
    const x=-14+9*i,y=10-i*6,k=ramp(t,.05*i,.23+.05*i);
    if(i<3){
      panel(c,[x-5,y,x+4,y,x+4,14,x-5,14],'#63443a',coal);
      inlay(c,x-4,y,x+4,y,brass,2.5);
      if(k>0)inlay(c,x-4,y,x-4+8*k,y,bone,1.5);
    }else{
      inlay(c,x-4,y,x+4,y,red,2);inlay(c,x,y-1,x,y-11,brass);
      panel(c,[x,y-12,x+9,y-9,x+1,y-6],red,coal,.8);
    }
  }
  const u=ramp(t,.08,.48),fall=ramp(t,.49,.69);
  pearl(c,-14+24*u-6*fall,5-17*u+5*fall-5*Math.abs(sin(3*pi*u)),3,gold);
}
function nextPoint(c:Brush,t:number){
  // The light almost reaches the empty place, then slips back.
  for(const d of sides){
    pose(c,0,0);c.scale(d,1);
    panel(c,[0,11,8,9,13,2,12,-6,9,0,4,5,0,6],'#724230',brass,1.5);
    pearl(c,12,-5,2,gold);c.restore();
  }
  arc(c,0,-2,5,5,0,tau,ice,1.1);
  const u=ramp(t,.05,.4)-.76*ramp(t,.42,.65);
  glint(c,0,-17+u*8,4+u*2,ice);
  for(const d of sides)inlay(c,d*3,9,d*9,14,brass,1.8);
}
function spent(c:Brush,t:number,budget:number){
  const n=Math.min(8,Math.max(1,budget));
  for(let i=0;i<n;i++){
    const y=10-16*i/n;
    oval(c,0,y,10,4,coal);oval(c,0,y-2,9,3,brass);oval(c,0,y-3,8,2.5,gold);
  }
  for(const d of sides){
    pose(c,d*(17-8*ramp(t,.12,.43)),0);c.scale(d,1);
    panel(c,[-9,-11,4,-11,5,11,-1,13,-1,-6,-9,-6],wine,coal,1.4);
    inlay(c,-8,-10,2,-10,red,1.7);pearl(c,2,4,1.6,bone);c.restore();
  }
  glint(c,0,-9,6*sin(pi*ramp(t,.36,.56)));
}
function sprout(c:Brush,t:number){
  const u=ramp(t,.05,.46);
  thread(c,0,11,-5,-1,2,-13,'#244f42',4);
  thread(c,0,11,-5,-1,2,-13,mint,1.5);
  for(const d of sides){
    pose(c,-1,d*3,d>0?-.64:pi+.5);
    frond(c,4+13*u,7*u,-2,'#398962',mint);c.restore();
  }
  for(let i=0;i<3;i++)thread(c,0,7,0,10,(i-1)*10,13,mint,1.4);
  glint(c,2,-12,3+2*sin(pi*u),pale);
}
function veiled(c:Brush,t:number){
  const k=ramp(t,.13,.47),h=10*(1-k)+1;
  oval(c,0,0,14,h,'#4d335f');oval(c,0,0,5,h*.8,'#c4a7ff');
  for(const d of sides)thread(c,-16,0,0,d*2*h,16,0,d===1?'#ba88e9':bone,2.1);
  for(let i=-2;i<=2;i++){
    const x=i*5;
    inlay(c,x,1,x+i*2,2+k*(9-Math.abs(i)*2),'#d8b4ff',1.8);
  }
  glint(c,0,-7,3*k,pale);
}
function links(c:Brush,t:number){
  for(let j=0;j<3;j++){
    const rise=ramp(t,.04+j*.085,.28+j*.085);
    pose(c,8-8*j,6-j*6-7*(1-rise),.72,rise);
    arc(c,0,0,3.9,7,0,tau,coal,5);arc(c,0,0,3.9,7,0,tau,j===2?gold:ice,2);c.restore();
  }
}

export function paintTreeBlock(c:Brush,block:TreeBlock,m:BranchMarks,ms:number,quiet:boolean){
  const t=quiet ? .64:ms/BRANCH_CUE.duration;
  const opacity=quiet?1:ramp(t,0,.13)*(1-ramp(t,.72,1));
  const {reason}=block;
  const color=reason==='path'?ice:reason==='passive'?mint:reason==='next'||reason==='level'?gold:reason==='dormant'?'#d5a4ff':red;
  c.save();c.lineCap=c.lineJoin='round';c.globalAlpha=opacity;
  trail(c,m,t,color);
  for(const p of m.guides)catchLight(c,p,t,color);
  for(let i=0;i<m.milestones.length;i++){
    const p=m.milestones[i],k=ramp(t,.13+.04*i,.4+.04*i);
    light(c,p.x,p.y,p.r*1.55,color,.42*k);
    inlay(c,p.x-p.r*k,p.y+8,p.x+p.r*k,p.y+8,color,2);
  }
  const origin=m.at,u=ramp(t,0,.24);
  pose(c,origin.x,origin.y);
  if(m.button){
    // Mount a small brass end cap across the outer edge, clear of the copy.
    const radius=18*(.65+.35*u);
    oval(c,0,0,radius,radius,coal);
    arc(c,0,0,radius,radius,0,tau,brass,1.6);
    arc(c,0,0,radius-2,radius-2,-.8,.8,color,1.4);
    c.scale(.72,.72);
  }else{
    const r=origin.r+3;
    arc(c,0,0,r,r,.42,pi-.42,m.color,1.9);
    inlay(c,0,-origin.r,0,-origin.r-6*u,color,1.6);
    c.translate(0,-(13+Math.min(14,origin.r))*u);
  }
  const scale=.65+.35*u;
  c.scale(scale,scale);
  light(c,0,0,23,coal,.96);light(c,0,0,21,color,.22);
  switch(reason){
    case 'path':links(c,t);break;
    case 'fork':case 'sealed':case 'hot':case 'foe':break; // painted on the control
    case 'level':steps(c,t);break;
    case 'next':nextPoint(c,t);break;
    case 'full':spent(c,t,m.budget);break;
    case 'passive':sprout(c,t);break;
    case 'dormant':case 'unknown':veiled(c,t);break;
    default: reason satisfies never;
  }
  c.restore();c.restore();
}
