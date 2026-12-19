import type { TitanWarningArt } from '../../data/wildSigns';
import type { Doodad } from '../../engine/levelgen';
import { ease, oval, thread } from './odysseyBrush';

const tau = Math.PI*2;
const palettes = {
  fault: {rim:'#b29a72', shade:'#81674e', light:'#ccb68a'},
  clinker: {rim:'#d59a73', shade:'#a35442', light:'#ffca87'},
  rime: {rim:'#98c7d2', shade:'#789eae', light:'#d6eef2'},
};

/** Draw just the outer arcs of a run of pending discs. Neighbours can overlap
 * heavily. An inner arc is already inside the warning and is no boundary.
 */
type Sector = [number,number];
export const fullCircle: Sector[] = [[0,tau]];
type DiscStamp = {d:Doodad; x:number; y:number; r:number; form?:TitanWarningArt['form']};
const outlineCache=new WeakMap<Doodad,{stamps:DiscStamp[]; outlines:Map<Doodad,Sector[]>}>();

// The renderer reuses its lists. Test their geometry, including the drifting
// storm, before reusing the union; a stationary field does no arc sorting.
export function warningOutlines(group:readonly Doodad[]) {
  if(group.length<2)return;
  const old=outlineCache.get(group[0]);
  if(old && old.stamps.length===group.length && old.stamps.every((p,i)=>{
    const d=group[i];return p.d===d && p.x===d.pos.x && p.y===d.pos.y && p.r===d.radius && p.form===d.titanWarning?.form;
  }))return old.outlines;
  const outlines=new Map<Doodad,Sector[]>();
  const stamps=group.map(d=>{
    if(d.titanWarning)outlines.set(d,exposedSectors(d,group));
    return {d,x:d.pos.x,y:d.pos.y,r:d.radius,form:d.titanWarning?.form};
  });
  outlineCache.set(group[0],{stamps,outlines});return outlines;
}

function exposedSectors(d:Doodad,group:readonly Doodad[]):Sector[] {
  const covered:Sector[]=[];
  for(const n of group) {
    if(n===d || n.titanWarning?.form!==d.titanWarning?.form)continue;
    const dx=n.pos.x-d.pos.x, dy=n.pos.y-d.pos.y, sum=n.radius+d.radius;
    if(Math.abs(dx)>=sum || Math.abs(dy)>=sum)continue;
    const gap=Math.hypot(dx,dy);
    if(gap>=sum || d.radius>=gap+n.radius)continue;
    if(n.radius>=gap+d.radius)return [];
    const axis=(Math.atan2(dy,dx)+tau)%tau;
    const half=Math.acos(Math.max(-1,Math.min(1,(gap*gap+d.radius*d.radius-n.radius*n.radius)/(2*gap*d.radius))));
    const lo=axis-half,hi=axis+half;
    if(lo<0){covered.push([lo+tau,tau],[0,hi]);}
    else if(hi>tau){covered.push([lo,tau],[0,hi-tau]);}
    else covered.push([lo,hi]);
  }
  covered.sort((a,b)=>a[0]-b[0]);
  const open:Sector[]=[];let cursor=0;
  for(const [lo,hi] of covered){if(lo>cursor)open.push([cursor,lo]);cursor=Math.max(cursor,hi);}
  if(cursor<tau)open.push([cursor,tau]);return open;
}

export function paintWakeWarning(c:CanvasRenderingContext2D,d:Doodad,art:TitanWarningArt,time:number,outline:readonly Sector[]){
  const t=ease((time-art.born)/Math.max(.01,art.seconds)), ink=palettes[art.form];
  const r=d.radius, breath=.5+.5*Math.sin((time-art.born)*3);
  c.globalAlpha*=.22+.78*ease((time-art.born)/.24);
  c.rotate(-(d.rot??0));
  c.save();c.globalAlpha*=.055+.065*t;c.fillStyle=ink.shade;
  c.beginPath();c.arc(0,0,r,0,tau);c.fill();c.restore();
  c.save();c.globalAlpha*=.54+.23*t;c.strokeStyle=ink.rim;c.lineWidth=1.4+.65*t;
  for(const [lo,hi] of outline){c.beginPath();c.arc(0,0,r,lo,hi);c.stroke();}
  c.restore();
  c.rotate(art.heading);c.lineCap='round';
  // Fixed seeds bind the details to each moving patch. Only heat, frost growth
  // and the lifting earth animate; no geometry is regenerated with the clock.
  for(let i=0;i<6;i++){
    const a=i*2.39996+art.seed*.37, spread=r*Math.sqrt((i+.42)/6)*.81;
    const x=Math.cos(a)*spread,y=Math.sin(a)*spread,side=i%2?1:-1;
    const height=(2+3*t)*(1+.37*Math.sin(a));
    c.save();c.globalAlpha*=.62+.26*t;
    c.translate(x,y);c.rotate(.43*Math.sin(a+art.seed*.11));c.translate(-x,-y);
    if(art.form==='fault'){
      const span=7+(i%3)*2.6;
      thread(c,x-span,y+1,x-1,y-height,x+5,y-1,ink.shade,2.25);
      thread(c,x-span,y+1,x-span-3,y+2,x-span-6,y-1,'#73624f',.95);
      thread(c,x+1,y-height*.55,x+4,y-height*1.3,x+7,y-height*1.2,ink.light,1.2);
      oval(c,x-4,y+2,2.1,1.15,ink.rim,-.4);
    }else if(art.form==='clinker'){
      const reach=4+t*(5+Math.abs(Math.sin(a))*6);
      thread(c,x-2,y+1,x+reach*.4,y+side*2,x+reach,y-side,ink.shade,.8+1.2*t);
      c.save();c.globalAlpha*=.32*t;oval(c,x,y,7.3+3*t,4.5,'#df7651',-.24);c.restore();
      oval(c,x,y,5.4,2.2,ink.shade,-.24);
      thread(c,x-3,y,x,y-1.7,x+2.5,y-.9,ink.light,1+.7*breath);
      c.globalAlpha*=.4+.32*t;const u=(time-art.born)*2+a;
      thread(c,x,y-1,x+Math.sin(u)*2,y-height-1,x+Math.sin(u+.6)*2,y-height*1.8-1,'#e9c3a2',1.1);
    }else{
      const len=5+5*t;
      thread(c,x-len,y+side*2,x,y,x+len*.65,y-side*2,ink.rim,1.7);
      for(const s of [-1,1])thread(c,x-1,y,x+1,y+s*2,x+len*.48,y+s*height,ink.light,1.1);
    }
    c.restore();
  }
}
