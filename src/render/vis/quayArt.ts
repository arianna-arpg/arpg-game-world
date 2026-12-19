import type { QuaySignal } from '../../engine/quaySignal';
import { MONSTERS } from '../../data/monsters';
import { portraitSubjectOf, portraitTile } from './portrait';
import { paintBearingSign } from './wayfinding';
import {
  type Brush, arc, bone, brass, cos, dusk, ember, glint, oval, pale, panel, pearl, pi,
  pose, ramp, sea, sides, silver, sin, tau, thread, wine,
} from './callingBrush';

export const quayMs=2100;
const ink='#101623',teal='#15435a',gold='#ffdb85',foam='#a7f6ef',wood='#935138',red='#ff6955';
const gleam=(t:number,a:number,b:number)=>sin(pi*ramp(t,a,b));

function compass(c:Brush,a:number,t:number){
  const swing=ramp(t,.28,1.03),settle=gleam(t,.94,1.22);
  const angle=a-(1-swing)*2.6+.09*settle;
  oval(c,0,1,25,25,ink);oval(c,0,0,23.5,23.5,brass);oval(c,0,0,21,21,ink);
  arc(c,0,0,22,22,pi,1.7*pi,gold,1.6);
  for(let i=0;i<16;i++){
    pose(c,0,0,i*tau/16);
    if(i%2===0)panel(c,[2,0,14,3,i%4===0?20:17,0,14,-3],i%4?teal:'#8f7247',dusk,.7);
    else thread(c,17,0,18,0,19,0,bone,1.2);
    c.restore();
  }
  pose(c,0,0,angle);
  panel(c,[-16,0,0,-4,1,4],silver);
  panel(c,[21,0,-3,-6,0,0,-3,6],red,dusk,1.6);
  panel(c,[20,0,-1,-4,0,0],gold,red,.6);
  pearl(c,0,0,3.7,brass);
  glint(c,21,0,8*settle);
  c.restore();
}

function purchased(c:Brush,cue:Extract<QuaySignal,{kind:'chart'}>,t:number){
  const u=ramp(t,0,.56),mark=ramp(t,.34,.87),pin=ramp(t,.89,1.23);
  // The compass is independent of the destination painting. Rotating
  // both would turn a southern lighthouse upside down.
  pose(c,0,0,0,u);c.scale(.14+.86*u,1);
  panel(c,[-50,-22,-25,-18,1,-24,24,-20,53,-25,53,18,25,23,0,19,-26,25,-50,21],bone,dusk,2);
  panel(c,[0,-23,25,-19,25,22,0,18],'#cea76b',brass,.8);
  panel(c,[4,-13,15,-17,23,-13,31,-16,49,-19,50,12,25,18,5,13,11,7,4,0,9,-5],'#317079',teal,1);
  for(let j=0;j<3;j++)thread(c,17,8+j*3,25,11+j*3,42,5+j*3,sea,1.4);
  for(let j=0;j<7;j++)oval(c,-9+j*3,9-4*sin(j*.72),1.15,1.15,wood);
  c.restore();
  pose(c,-10-19*u,0,0,ramp(t,0,.24));compass(c,cue.angle,t);c.restore();
  pose(c,28,-2-4*mark,0,mark);c.scale(.6+.47*mark,.6+.47*mark);
  paintBearingSign(c,cue.mark,Math.min(1,t/2.1),mark);c.restore();
  pose(c,47,13-21*(1-pin),.34,pin);
  oval(c,0,0,4,2,dusk);thread(c,0,0,0,-5,0,-10,ink,3);
  thread(c,-.5,0,-.5,-5,-.5,-10,silver,1.1);pearl(c,0,-11,5,wine);
  glint(c,-2,-13,10*gleam(t,1.12,1.58));c.restore();
}

/** The rumor stays on a tied roll. The vial shows the actual fraction of
 * the asking price on hand, without a map pin or direction of travel. */
function unpaid(c:Brush,cue:Extract<QuaySignal,{kind:'short'}>,t:number){
  const enter=ramp(t,0,.4),tighten=ramp(t,.45,.94);
  const fill=Math.max(0,Math.min(1,cue.carried/cue.price));
  pose(c,12,2,0,enter);c.scale(.9,.9);
  // A small moving vignette in the same hand as the rumor itself.
  pose(c,1,-6-4*enter,0,enter);
  c.scale(.84,.84);
  paintBearingSign(c,cue.mark,Math.min(1,t/2.1),enter);
  c.restore();
  pose(c,0,7,-.12*(1-enter));
  const w=24+5*sin(pi*tighten);
  panel(c,[-w,-6,w,-6,w,5,-w,5],'#b58c55',ink,2);
  panel(c,[-w,-5,w,-5,w,0,-w,0],bone);
  for(const d of sides){
    oval(c,d*w,0,3,6.3,brass);oval(c,d*w,0,1.6,4.2,wood);
    thread(c,d*7,-6,d*4,0,d*7,5,wine,3);
  }
  pose(c,0,-8+8*tighten,0,tighten);
  pearl(c,0,0,7,wine);thread(c,-3,0,0,0,3,0,'#ffd0aa',2.1);
  c.restore();c.restore();c.restore();

  pose(c,-28,-3+7*(1-enter),-.27*sin(pi*tighten),enter);
  // Stop below the red price notch even one unit short.
  const level=fill*17*ramp(t,.12,.72);
  panel(c,[-6,-11,6,-11,10,-5,10,10,6,14,-6,14,-10,10,-10,-5],ink,brass,1.8);
  if(level>0){
    const y=11-level;
    panel(c,[-7,y,7,y,7,9,5,11,-5,11,-7,9],teal);
    c.fillStyle='#42bad4';c.fillRect(-6,y,12,level);
    thread(c,-6,y,0,y-1,6,y,foam,1.5);
  }
  thread(c,-9,-8,0,-8,9,-8,red,2.2);
  thread(c,-5,-13,0,-13,5,-13,bone,3);
  thread(c,-7,-3,-8,0,-7,6,silver,1.2);
  if(!fill)thread(c,-4,6,0,6,4,6,red,2.1);
  glint(c,8,-8,5*gleam(t,.53,1.14),red);
  c.restore();
}

function likeness(c:Brush,id:string,r:number){
  const def=MONSTERS[id];
  // Pick a contrasting paper ground from the creature's authored pigment.
  const rgb=def && /^#[\da-f]{6}$/i.test(def.color) ? Number.parseInt(def.color.slice(1),16) : 0xffffff;
  const dark=(rgb>>16)*3+((rgb>>8)&255)*6+(rgb&255)<870;
  oval(c,0,0,r+1.6,r+1.6,wood);oval(c,0,0,r,r,dark?'#e7cfa3':ink);
  if(def){
    const tile=portraitTile(portraitSubjectOf(def,{resolvePart:key=>MONSTERS[key]}),{size:48});
    c.drawImage(tile,-r,-r,2*r,2*r);
  }else{
    // A modded or anonymous actor may have no bestiary entry.
    oval(c,0,4,6,4,bone);
    for(let i=-1;i<=1;i++)oval(c,i*6,-5+Math.abs(i)*2,2,3,bone);
  }
}

function posters(c:Brush,ids:readonly string[],t:number){
  const n=Math.min(ids.length,3);
  const width=n===3?18:23;
  // The standing coast budget is three hooks.
  for(let i=0;i<n;i++){
    const drop=ramp(t,.03+i*.14,.51+i*.14),nail=ramp(t,.52+i*.14,.79+i*.14);
    const x=(i-(n-1)/2)*(2*width+4);
    pose(c,x,18*(1-drop), (i-(n-1)/2)*.06+(.22-.39*(i%2))*(1-drop),drop);
    c.scale(.74+.26*drop,.36+.64*drop);
    const w=width;
    panel(c,[-w,-29,w,-29,w-1,23,w-5,22,w-9,26,-4,24,-w+6,27,-w,25],'#e1bd7b',dusk,2);
    c.strokeStyle=wood;c.lineWidth=1;c.strokeRect(3-w,-25,w*2-6,44);
    for(const s of sides)thread(c,s*(w-4),-21,s*(w-7),-21,s*(w-7),-24,wood,1.4);
    const r=width-4;
    likeness(c,ids[i],r);
    // Strike the tack first, then press the wax.
    pose(c,0,-24-9*(1-nail),0,nail);
    oval(c,0,2,5,3,dusk);pearl(c,0,0,4,brass);
    glint(c,-1,-1,8*gleam(t,.67+i*.14,1.02+i*.14));c.restore();
    const stamp=ramp(t,.84+i*.13,1.11+i*.13);
    pose(c,w-6,18,-.4,stamp);c.scale(1.7-.7*stamp,1.7-.7*stamp);
    oval(c,0,0,7,7,dusk);oval(c,0,0,6,6,wine);
    thread(c,-4,2,0,-6,4,2,gold,2);c.restore();
    c.restore();
  }
}

function wakes(c:Brush,t:number,u:number){
  for(let j=0;j<3;j++){
    const w=(49-j*8)*u,y=9+j*5;
    for(let i=-2;i<2;i++){
      const x=i*w/2,dy=sin(i*pi*.5+t*4+j);
      thread(c,x,y+dy,(i+.5)*w/2,y+4,(i+1)*w/2,y+sin((i+1)*pi*.5+t*4+j),ink,5);
      thread(c,x,y+dy,(i+.5)*w/2,y+4,(i+1)*w/2,y+sin((i+1)*pi*.5+t*4+j),j===0?foam:sea,2);
    }
  }
}

function beacon(c:Brush,t:number,quiet:boolean){
  const u=ramp(t,0,.49),sweep=sin(t*4.8-2)*47;
  pose(c,0,0,0,u);
  if(quiet){
    // The lens scans the shoreline, finds no tracks and folds shut.
    const fold=ramp(t,1.18,1.68);
    wakes(c,t,u);
    pose(c,(1-fold)*sweep*.75,-7-7*sin(t*4),-.39,u);
    panel(c,[-2,8,3,9,4,26,-3,26],wood,bone);
    oval(c,0,0,15,15,ink);oval(c,0,0,13.6,13.6,brass);
    oval(c,0,0,11,11,teal);arc(c,0,0,9,9,3.6,4.58,pale,1.7);
    for(let j=0;j<2;j++)thread(c,-7,1+j*4,0,3+j*4,7,-1+j*4,foam,1.4);
    pose(c,0,0,0,fold);thread(c,-10,-10,0,0,10,10,dusk,5);thread(c,-10,-10,0,0,10,10,red,2.5);c.restore();
    c.restore();
  }else{
    const y=8-u*31;
    panel(c,[-24,11,-13,-1,13,0,24,10],teal);
    panel(c,[-10,7,-5,y,5,y,10,7],bone);
    panel(c,[-7,y+8,7,y+5,8,y+11,-8,y+15],wine);
    const glow=c.createLinearGradient(0,y,sweep||1,y);
    glow.addColorStop(0,'#fff0a1ee');glow.addColorStop(1,'#ffc35b00');
    c.fillStyle=glow;c.beginPath();c.moveTo(0,y);c.lineTo(sweep,y-10);c.lineTo(sweep,y+17);c.fill();
    panel(c,[-8,y+3,-7,y-4,0,y-9,7,y-4,8,y+3],wood);
    pearl(c,0,y,4,gold);glint(c,0,y,6+2*sin(8*t));
    wakes(c,t,u);
    for(const s of sides){
      pose(c,s*(20+14*u),-5,0,ramp(t,.47,.94));c.scale(s,1);
      // Wave fronts travel out, meet and die without a returning beacon.
      const spread=(t*1.4)%1;
      c.globalAlpha*=sin(pi*spread);
      arc(c,4*spread,0,9,14,-1.2,1.2,ink,4);
      arc(c,4*spread,0,9,14,-1.2,1.2,gold,1.6);c.restore();
    }
  }
  c.restore();
}

function skiff(c:Brush,t:number,dry:boolean){
  const run=ramp(t,.08,.77),ground=ramp(t,.54,.96);
  pose(c,dry?-26+26*run:0,dry?3-10*ground:2*sin(6*t),dry?-.32*ground:.11*sin(5*t));
  thread(c,0,5,0,-11,0,-29,wood,4);
  panel(c,[-2,-28,-2,-4,-22,-4,-10,-15],bone);
  panel(c,[2,-23,19,-7,2,-5],gold);
  panel(c,[-26,-3,-3,0,25,-6,15,8,-15,9],wood,dusk,2);
  thread(c,-22,0,1,6,20,-3,brass,2);c.restore();
}
function passage(c:Brush,cue:Extract<QuaySignal,{kind:'pier'}>,t:number){
  const u=ramp(t,.12,.79);
  const x=33*cos(cue.angle),y=18*sin(cue.angle);
  pose(c,0,0,cue.angle);
  for(let i=0;i<4;i++){
    const v=ramp(t,i*.15,i*.15+.3);
    pose(c,-31+i*10,(-1)**i*4,pi/2,v);
    oval(c,0,-2,3.4,4.8,dusk);oval(c,0,-2,2.4,3.8,gold);oval(c,0,4,2.2,1.7,bone);
    c.restore();
  }
  c.restore();
  pose(c,x,y,0,u);c.scale(.63,.63);
  wakes(c,t,1);skiff(c,t,false);c.restore();
  glint(c,x,y-18,8*gleam(t,.8,1.56));
}

export function paintQuay(c:Brush,cue:QuaySignal,ms:number,quiet:boolean){
  const t=quiet?1.64:ms/1000;
  const opacity=ramp(ms,0,155)*(1-ramp(ms,quayMs-390,quayMs));
  pose(c,0,-4,0,opacity);c.lineCap='round';c.lineJoin='round';
  const g=c.createRadialGradient(0,0,4,0,0,66);
  g.addColorStop(0,'#070a16ee');g.addColorStop(.62,'#101421aa');g.addColorStop(1,'#080e1800');
  if(cue.kind!=='short'){c.fillStyle=g;c.fillRect(-68,-41,136,81);}
  switch(cue.kind){
    case 'chart':purchased(c,cue,t);break;
    case 'short':unpaid(c,cue,t);break;
    case 'writs':posters(c,cue.targets,t);break;
    case 'quiet':beacon(c,t,true);break;
    case 'alone':case 'dry':
      pose(c,0,0,cue.pitch*.003);
      if(cue.kind==='alone')beacon(c,t,false);
      else{
        const rise=ramp(t,.12,.72);
        wakes(c,t,1);
        pose(c,25,15-12*rise,0,rise);
        panel(c,[-25,12,-16,-2,-8,-3,0,-18,9,-24,14,-9,21,-12,27,10],ink);
        panel(c,[-8,0,1,-17,8,-22,4,-8,9,3],'#68788c');
        panel(c,[6,-7,9,-20,13,-7,20,-10,23,5],'#71413d');
        thread(c,-19,6,-11,-10,-6,0,ember,2);
        thread(c,5,-15,5,-26,9,-19,gold,1.6);c.restore();
        skiff(c,t,true);
        for(let i=0;i<6;i++){
          const v=ramp(t,.62,.98+.04*i);
          pose(c,19+4*i*v,-11-(8+i%3*5)*sin(pi*v),0,sin(pi*v));
          oval(c,0,0,1.4,2.4,foam,.66);c.restore();
        }
        glint(c,19,-12,12*gleam(t,.57,.97),gold);
      }
      c.restore();break;
    case 'pier':passage(c,cue,t);break;
    case 'barred':
      skiff(c,t,false);
      for(const s of sides){
        const u=ramp(t,.14,.69);
        pose(c,s*(1-u)*24,1,s*.94,u);
        thread(c,0,-33,0,0,0,33,dusk,8);
        for(let j=-3;j<=3;j++)arc(c,0,j*9,3.1,6,0,tau,j%2===0?red:brass,2.4);
        c.restore();
      }
      pose(c,0,5,0,ramp(t,.46,.91));
      arc(c,0,-4,6,9,pi,tau,gold,3);
      panel(c,[-9,-4,9,-4,9,9,0,12,-9,9],wine,gold);
      oval(c,0,3,2,3,ink);c.restore();
      break;
  }
  c.restore();
}
