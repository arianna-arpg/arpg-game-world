import type { InlayReceipt } from '../../engine/inlay';
import { VESTIGES } from '../../data/vestiges';
import {
  type Brush, arc, bone, brass, cos, dusk, ember, frond, glint, oval, pale, panel,
  pearl, pi, pose, ramp, sea, sides, silver, sin, tau, thread,
} from './callingBrush';

const ink = '#10121d', red = '#d34945', aqua = '#65d1f5', gold = '#ffcd62', jade = '#83d5ad';
type Carving = (c: Brush, open: number, time: number, color: string) => void;

function wings(c: Brush, open: number, tint: string, reach = 30) {
  for (const s of sides) {
    pose(c,s*4,-1,-s*open*.22);
    c.scale(s,1);
    for (let i=3;i>=0;i--) {
      pose(c,0,i*2,-.5+(.42-open*.17)*i);
      frond(c,(reach-i*3)*(.4+.6*open),6,5,(i%2?brass:tint),pale);
      c.restore();
    }
    c.restore();
  }
}

function fire(c: Brush, t: number, tint: string) {
  const wind = sin(t*11)*4;
  for (const s of sides) {
    pose(c,s*6,9,s*.17);
    panel(c,[-6,1,-7,-9,s*3+wind,-21,4,-13,8,-8,6,1,0,5],red,ink,.8);
    c.restore();
  }
  panel(c,[-7,9,-9,-4,-4,0,-5,-10,wind+3,-21,3,-9,8,-5,9,6,4,13,-3,13],tint,red);
  panel(c,[-4,11,-4,4,0,-5,4,5,4,10,0,14],pale,gold);
}

function shield(c: Brush, tint: string, inset: string) {
  panel(c,[-15,-11,0,-16,15,-11,12,6,0,18,-12,6],ink,tint,2);
  panel(c,[-11,-8,0,-12,11,-8,9,5,0,13,-9,5],inset,brass);
  panel(c,[0,-12,11,-8,9,5,0,13],tint,bone,.65);
  for(const s of sides) pearl(c,s*11,-8,1.35,pale);
}

function skull(c: Brush, t: number, tint: string) {
  oval(c,0,-4,13,12,ink);
  oval(c,0,-4,11.5,10.5,bone);
  panel(c,[-7,1,7,1,5,9,-5,9],bone,bone);
  for(const s of sides) {
    oval(c,s*5,-3,4,4.7,ink,s*.45);
    oval(c,s*5,-2,1.85,2.4,tint);
  }
  panel(c,[0,0,-2,4,2,4],ink);
  const y=11+sin(t*11)*1.6;
  panel(c,[-6,y,6,y,4,y+4,-4,y+4],bone,ink);
  for(let x=-3;x<=3;x+=3) thread(c,x,6,x,8,x,9,ink,1);
}

function sun(c: Brush, open: number, time: number, tint: string) {
  pose(c,0,0,time*.39);
  for(let i=0;i<12;i++) {
    c.rotate(tau/12);
    const len=10+(i%2?6:12)*open;
    panel(c,[-2,-9,0,-len,2,-9],i%2?tint:pale,brass,.8);
  }
  c.restore();
  pearl(c,0,0,10,tint);
  oval(c,1,1,5,5,pale);
}

function pool(c: Brush, x: number, y: number, width: number, tint: string) {
  oval(c,x,y+3,width,5,brass);
  oval(c,x,y,width,5,bone);
  oval(c,x,y,width-2,3.5,tint);
  arc(c,x,y,width*.7,2.3,pi,pi*1.6,pale,1.4);
}

// Each stone has its own silhouette and internal motion. Tint comes from the
// same definition as the physical glyph left behind on the inventory tile.
export const stoneCarvings: Record<string, Carving> = {
  kessa(c,u,t,tint) {
    const beat = Math.pow(.5+.5*cos(12*t),3);
    c.scale(.91+.12*beat,.94+.11*beat);
    for(const s of sides) {
      thread(c,s*6,-3,s*(12+7*u),-4,s*20,-14*u,tint,2);
      thread(c,s*13,-6,s*18,-2,s*23,0,tint,1.4);
    }
    c.beginPath(); c.moveTo(0,17);
    c.bezierCurveTo(-30,-4,-10,-22,0,-9);
    c.bezierCurveTo(10,-22,30,-4,0,17);
    c.fillStyle=tint;c.fill();c.lineWidth=1.5;c.strokeStyle='#ff9c85';c.stroke();
    thread(c,-10,-3,-11,-11,-5,-9,pale,2);
    thread(c,1,10,8,0,10,-4,'#8c2539',3);
  },
  orra(c,u,t,tint) {
    c.scale(1,.2+.8*u);
    for(let i=-2;i<=2;i++) {
      const y=-10+Math.abs(i)*3;
      thread(c,8*i,y,9*i,y-4,10*i,y-7+Math.abs(i),brass,1.8);
    }
    c.beginPath();c.moveTo(-21,0);c.quadraticCurveTo(0,-23,21,0);c.quadraticCurveTo(0,23,-21,0);
    c.fillStyle=bone;c.fill();c.strokeStyle=brass;c.lineWidth=2;c.stroke();
    const x=sin(t*6)*3;
    pearl(c,x,0,9,tint);oval(c,x,0,3.2,8,ink);glint(c,x-3,-4,3);
  },
  dur(c,u,_t,tint) {
    shield(c,tint,'#574336');
    for(const s of sides) {
      pose(c,s*(14-6*u),0);
      panel(c,[-4,-5,4,-5,4,2,0,8,-4,2],'#684c3f',bone);
      c.restore();
    }
    pearl(c,0,0,4.5,brass);
  },
  thal(c,u,t,tint) {
    c.scale(1,.55+.45*u);fire(c,t,tint);
    for(const s of sides) thread(c,s*13,8,s*9,18,0,15,brass,3);
  },
  morren(c,u,t,tint) {
    const curl=sin(t*6)*2;
    c.beginPath();c.moveTo(-21,10);c.bezierCurveTo(-9,7,-8,-21,12,-13+curl);
    c.bezierCurveTo(-1,-13+curl,-1,8,19,7);c.quadraticCurveTo(4,18,-21,10);
    c.fillStyle=tint;c.fill();c.strokeStyle=pale;c.lineWidth=1.8;c.stroke();
    thread(c,-12,8,-4,2,-5,-2,'#315777',3);
    for(let i=0;i<4;i++)pearl(c,7+i*4*u,-10+curl+i*i,2-i*.21,pale);
  },
  sylph(c,u,t,tint) {
    pose(c,-15,12,-.92+sin(t*4)*.13);
    for(let i=0;i<7;i++)for(const s of sides) {
      pose(c,i*4,0);
      frond(c,(15-i)*u,4,s*(9-i),s===1?tint:sea,pale);c.restore();
    }
    thread(c,-5,0,16,1,37,0,bone,1.8);c.restore();
    thread(c,1,9,14,12,22,2,tint,1.6);
  },
  aurel:sun,
  noct(c,u,t,tint) {
    for(let i=0;i<3;i++) {
      pose(c,0,0,t*1.3+i*tau/3);
      arc(c,0,0,17,17,0,1.5,tint,2);glint(c,17,0,3,pale);c.restore();
    }
    oval(c,0,0,13,13,tint);oval(c,5*u,-4,11,11,ink);
    glint(c,5,-3,4+sin(t*6),bone);
  },
  grim(c,u,t,tint) {
    for(const s of sides) {
      pose(c,s*13,5,-pi*.5+s*.33);
      frond(c,23*u,6,s*6,tint,pale);c.restore();
    }
    skull(c,t,tint);
  },
  sinter(c,u,t,tint) {
    for(const s of sides) for(let i=0;i<3;i++) {
      pose(c,s*(4+7*i+(1-u)*6),4*i, s*(i*.43));
      panel(c,[-5,9,-6,-7,0,-17+4*i,5,-8,5,9],tint,brass);
      panel(c,[0,-16+4*i,4,-7,5,8,0,7],'#916850',brass);
      thread(c,-6,5,-2,0,0,2,ember,1+sin(t*4)*.5);
      c.restore();
    }
  },
  travertine(c,u,t,tint) {
    for(let i=0;i<3;i++) {
      const y=9-i*10*u;
      pool(c,-4+i*4,y,19-i*3,i===2?sea:tint);
      if(i>0)thread(c,12,y+1,13+sin(t*7),y+5,10,y+9,sea,2);
    }
  },
  sulphur(c,u,t,tint) {
    for(const s of sides) {
      pose(c,s*9,2,s*.66);
      panel(c,[-5,5,-5,-9,1,-17,6,-7,6,4],tint,brass);
      c.restore();
    }
    pool(c,0,7,19,ember);
    for(let i=0;i<4;i++) {
      const f=(t*.92+i*.25)%1;
      pearl(c,sin(3*i+f)*7,6-25*f*u,3.8*(1-f),tint);
    }
  },
  vitriol(c,u,t,tint) {
    panel(c,[-5,-15,5,-15,5,-6,14,7,10,15,-10,15,-14,7,-5,-6],ink,silver,2);
    panel(c,[-10,6,-7,1,6,1+sin(t*10)*2,11,7,8,12,-8,12],tint,tint);
    for(let i=0;i<3;i++)pearl(c,(i-1)*3,9-18*((t+i/3)%1)*u,1.6,pale);
    thread(c,-7,-15,0,-16,7,-15,bone,3);
  },
  seraphiel(c,u,t,tint) {
    wings(c,u,tint,25);
    arc(c,0,-14+sin(t*5),10,3.5,0,tau,gold,2);
    panel(c,[0,-10,7,0,0,17,-7,0],bone,brass);
    glint(c,0,0,6,pale);
  },
};

export const wordCarvings: Record<string, Carving> = {
  wakeward(c,u,t) {
    for(const s of sides) for(let i=0;i<3;i++) {
      pose(c,s*10,-6+i*6,s*(i-1)*.43);
      panel(c,[0,-5,s*(7+20*u-3*i),-7,0,4],silver,brass);
      c.restore();
    }
    shield(c,bone,'#4b3840');
    pearl(c,0,0,6+sin(t*9),red);
  },
  still_waters(c,u,t) {
    const y=5+sin(t*4)*(1-u)*3;
    for(let i=2;i>=0;i--) {
      const span=10+(7+i*10)*u;
      arc(c,0,y,span,3+i*3,0,tau,[pale,aqua,'#427da7'][i],1.6);
    }
    for(const s of sides) {
      pose(c,0,5,-pi*.5);
      frond(c,16,7,s*16*u,sea,silver);c.restore();
    }
    pearl(c,0,-6,8,aqua);glint(c,0,-16,4+sin(t*5));
  },
  pyre_song(c,u,t) {
    for(const s of sides) {
      pose(c,0,0);c.scale(s,1);
      for(let i=0;i<3;i++) thread(c,2,11+i*3,26,12+i*3,40*u,-7+i*4,brass,1.4);
      pose(c,19*u,1+sin(t*9+s)*3,-.8);
      oval(c,0,0,5,3.8,gold);c.restore();
      thread(c,22*u,-1,25*u,-9,24*u,-16,gold,2);
      thread(c,24*u,-16,26*u,-10,31*u,-10,ember,2);
      c.restore();
    }
    fire(c,t,ember);
  },
  gravebound_choir(c,u,t) {
    for(const s of sides) {
      pose(c,s*23*u,4+2*sin(t*6+s),s*.25);
      panel(c,[-13,6,-11,-9,0,-19,11,-9,13,8,0,14],'#48355f','#ae7cd3');
      c.scale(.72,.72);skull(c,t+s,'#94dd59');c.restore();
    }
    skull(c,t,'#bcef63');
    glint(c,0,-17,5,'#c68bf6');
  },
  herald_of_dawn(c,u,t) {
    wings(c,u,bone,37);
    pose(c,0,-4*u);sun(c,u,t,gold);c.restore();
    for(let i=0;i<3;i++) thread(c,-24+i*6,10+i*4,0,7+i*4,24-i*6,10+i*4,[bone,brass,aqua][i],2);
  },
  following_wind(c,u,t) {
    pose(c,-10+u*13,-sin(t*6)*2,-.2);
    for(let i=0;i<3;i++) {
      pose(c,-4,-5+i*5,pi+.3-.22*i);
      frond(c,(34-i*4)*u,6,5,jade,pale);c.restore();
    }
    panel(c,[-10,-14,6,-14,4,2,19,9,19,14,-9,14,-7,1], '#65483d',bone,2);
    thread(c,-9,-9,-3,-7,5,-9,brass,3);
    pearl(c,-4,3,4,jade);c.restore();
    thread(c,-24,13,-8,19,28,15,jade,1.6);
  },
  held_breath(c,u,t) {
    const size=12+u*6+sin(t*5);
    oval(c,0,0,size,size,'#1d4862');arc(c,0,0,size,size,0,tau,aqua,1.6);
    for(const s of sides) {
      pose(c,s*5,0,s*.32);oval(c,0,0,4.5,10,jade);c.restore();
      thread(c,0,-12,0,-1,s*7,2,bone,1.8);
      pearl(c,s*(size+6),-6-sin(t*5+s)*5,3,sea);
    }
    arc(c,0,0,size-3,size-3,pi*1.14,pi*1.4,pale,2);
  },
  wuthering(c,u,t) {
    for(const s of sides) {
      pose(c,0,0,s===1?0:pi);
      thread(c,-38*u,6,4,5,18,-11,jade,3);
      thread(c,-31*u,12,2,9,9,0,pale,1.6);
      pose(c,20,-3,t*4);
      for(let i=0;i<2;i++){
        arc(c,0,0,9,9,0,4,jade,2.6);
        thread(c,9,0,9,7,0,3,pale,1.7);c.scale(.57,.57);
      }
      c.restore();c.restore();
    }
  },
  scalding_grip(c,u,t) {
    for(const s of sides) for(let i=0;i<2;i++) {
      const x=s*(19+8*i);
      thread(c,x,9,x+sin(t*8+i)*12,-3,x-2,-13*u+3*i,i?aqua:bone,2);
    }
    fire(c,t,ember);
    pose(c,0,6*u,.1);
    panel(c,[-11,0,11,0,9,14,-8,14],red,brass);
    for(let i=0;i<4;i++) {
      pose(c,-10+i*6,-11+2*Math.abs(i-2));
      panel(c,[-3,10,-3,1,1,-2,4,1,4,9],brass,bone);c.restore();
    }
    panel(c,[-13,2,-4,-3,5,1,3,6,-5,5,-10,11],ember,bone);c.restore();
  },
  terrace_stair(c,u,t) {
    for(let i=0;i<4;i++) {
      const x=(i-1.5)*12*u, y=(1.5-i)*8*u;
      panel(c,[x-15,y,x-15,y+6,x,y+10,x+15,y+6,x+15,y],brass,dusk);
      panel(c,[x-15,y,x,y-4,x+15,y,x,y+4],bone,brass);
      if(i>0)thread(c,x-8,y,x-6,y+7,x-17,y+9,aqua,2.5);
      glint(c,x,y-2,1.9+sin(t*7-i*1.6)*1.8);
    }
  },
};

const cutSocket: Carving = (c,u,t) => {
  const impact = ramp(u,.3,.65), lift = ramp(u,.7,1);
  const radius = 3+impact*9;
  panel(c,[-25,6,-12,0,12,0,25,6,16,15,-16,15],'#4c535d',silver);
  oval(c,0,7,radius,radius*.59,bone);
  oval(c,0,8,radius*.83,radius*.48,ink);
  pose(c,0,7-(1-impact)*13-lift*8,.61,1-lift);
  panel(c,[-2,0,2,0,4,-24,-4,-24],silver,ink);
  panel(c,[-6,-23,6,-23,6,-27,-6,-27],bone,brass);
  thread(c,0,-5,1,-8,2,-21,pale,1.8);c.restore();
  glint(c,0,6,9*sin(impact*pi),pale);
  for(const s of sides) for(let i=0;i<4;i++) {
    const v=ramp(t,.26+i*.018,.71+i*.03);
    glint(c,s*(6+6*i)*v,6-(18-i*3)*v+4*v*v,3*sin(pi*v),i%2?gold:silver);
  }
};

function carving(c: Brush, stone: string | null, word: string | null, u: number, t: number) {
  const tint = (stone && VESTIGES[stone]?.color) || silver;
  const art = word ? wordCarvings[word] : stone ? stoneCarvings[stone] : cutSocket;
  if (art) art(c,u,t,tint);
  else pearl(c,0,0,11,tint);
}

// A former motif separates along a jagged fault before the new one opens.
function split(c: Brush, cue: InlayReceipt, ms: number, quiet: boolean) {
  const p=ramp(ms,245,690);
  const fade=ramp(ms,0,130)*(1-ramp(ms,320,680));
  if (!fade) return;
  const seam=[1,-28,-4,-8,2,-4,-2,6,3,9,-2,27];
  for (const s of sides) {
    pose(c,quiet?0:s*17*p,quiet?0:8*p*p,quiet?0:s*.29*p,fade);
    c.beginPath();c.moveTo(s*46,-28);
    for(let i=0;i<seam.length;i+=2)c.lineTo(seam[i],seam[i+1]);
    c.lineTo(s*46,28);c.closePath();c.clip();
    carving(c,cue.previous,cue.ended,1,quiet?0:ms/1000);
    if (ms>155) {
      c.globalAlpha*=ramp(ms,155,245)*(1-p);
      c.beginPath();c.moveTo(-1,-17);
      for(let i=2;i<seam.length-2;i+=2)c.lineTo(seam[i],seam[i+1]);
      c.lineTo(0,17);c.strokeStyle=bone;c.lineWidth=2;c.stroke();
    }
    c.restore();
  }
  if (!quiet) for(let i=0;i<9;i++) {
    const a=i*2.4+cue.tilt*.03, d=7+24*p;
    pose(c,cos(a)*d,sin(a)*d*.65+12*p*p,a+p*3,sin(pi*p));
    panel(c,[-2,-1,1,-3,2,2],i%2?brass:bone,ink,.6);c.restore();
  }
}

const delay = (cue: InlayReceipt) => cue.ended || cue.previous ? 490 : 0;
export const inlayLifetime = (cue: InlayReceipt) => delay(cue) + (cue.began ? 1660 : 1210);

/** Local CSS pixels. The tip stays on the changed socket even when the crest
 * has to slide inward at a screen edge or open below a top-row anchor. */
export function paintInlay(c: Brush, cue: InlayReceipt, ms: number, tipX: number, tipY: number, below: boolean, quiet: boolean) {
  const end=inlayLifetime(cue);
  if (ms<=0 || ms>=end) return;
  const x=Math.max(55,Math.min(81,tipX)), y=below?tipY+45:tipY-45;
  const v=ms-delay(cue), time=quiet ? .32 : v/1000;
  const alpha=ramp(ms,0,140)*(1-ramp(ms,end-270,end));
  const u=quiet?1:ramp(v,0,480);
  const drop=quiet?0:ramp(ms,end-390,end);
  const from=cue.previous && v<0 ? cue.previous : cue.next;
  const color=cue.began ? gold : from ? VESTIGES[from]?.color ?? silver : silver;
  pose(c,x,y,0,alpha);
  c.lineCap='round';c.lineJoin='round';
  const light=c.createRadialGradient(0,0,10,0,0,38);
  light.addColorStop(0,'rgba(8,11,17,.99)');light.addColorStop(.55,'rgba(9,12,20,.94)');light.addColorStop(1,'rgba(8,11,17,0)');
  c.save();c.scale(cue.ended||cue.began?1.65:1.19,1);
  c.fillStyle=light;c.fillRect(-38,-38,76,76);c.restore();
  const dx=tipX-x,dy=tipY-y,dir=below?-1:1;
  // A shallow setting under the carving. The socket itself stays exposed.
  const spread = quiet ? 1 : ramp(ms,0,270)*(1-drop);
  pose(c,0,0,0,.9*(1-drop));
  for(const s of sides) {
    const edge = s * (8+12*spread);
    thread(c,edge,dir*12,s*12,dir*24,0,dir*24,ink,3.5);
    thread(c,edge,dir*12,s*12,dir*24,0,dir*24,brass,1.4);
    pearl(c,edge,dir*12,1.65,bone);
  }
  pearl(c,0,dir*24,2.7,color);
  c.restore();
  if (delay(cue)) split(c,cue,ms,quiet);
  if (v>0) {
    const merge=cue.began?ramp(v,390,690):0;
    const size=(.65+.35*u)*(1-.9*drop);
    pose(c,dx*drop,dy*drop+(quiet?0:6*(1-u)*dir),0,ramp(v,0,180));
    c.scale(size,size);
    if (merge<1) {
      pose(c,0,0,0,1-ramp(merge,0,.58));
      if (!quiet) c.scale(1-.75*merge,1-.75*merge);
      carving(c,cue.next,null,u,time);c.restore();
    }
    if (merge>0) {
      pose(c,0,0,0,ramp(merge,.32,1));
      if (!quiet) c.scale(.55+.45*merge,.55+.45*merge);
      carving(c,cue.next,cue.began,quiet?1:ramp(v,400,950),time);
      c.restore();
    }
    if (!quiet && cue.began) glint(c,0,0,12*sin(merge*pi),pale);
    c.restore();
    glint(c,dx,dy,quiet?3:1+6*ramp(v,415,610)*(1-ramp(v,620,890)),color);
    if (!quiet) {
      const travel=ramp(v,250,620);
      for (let i=0;i<3;i++) {
        const p=Math.max(0,travel-.14*i);
        glint(c,dx*p,dir*24+(dy-dir*24)*p,(6-i*1.7)*sin(p*pi),i===0?pale:color);
      }
      for(const s of sides) for(let i=0;i<3;i++) {
        const p=ramp(v,i*54+(cue.began?480:0),i*54+(cue.began?1050:620));
        glint(c,s*((cue.began?32:15)+10*p)+cue.tilt*.1,14-i*9-p*15,3*sin(pi*p),i%2?color:bone);
      }
    }
  }
  c.restore();
}
