// Atmospheric detail, in renderer pixels. All movement comes from the
// front clock, integrated displacement and a repeatable per-slot phase.
// No simulation RNG or state shared between cameras.
import type { WeatherFxDef } from './weatherFx';
import { baked } from './sprites';

type Ink = CanvasRenderingContext2D;
const { sin, cos, PI, abs, min, floor } = Math;
const tau = 2 * PI;
const frac = (x: number) => x - floor(x);
const wrap = (x: number, span: number) => x - floor(x / span) * span;
function grain(i: number) {
  let k = Math.imul(i ^ 0x16ad3, 0x45d9f3b);
  k = Math.imul(k ^ k >>> 16, 0x45d9f3b);
  return ((k ^ k >>> 16) >>> 0) / 4294967296;
}

function dot(g: Ink, x: number, y: number, r: number, color: string) {
  g.fillStyle = color;
  g.beginPath(); g.arc(x, y, r, 0, tau); g.fill();
}
function thread(g: Ink, x: number, y: number, u: number, v: number, width: number, color: string) {
  g.strokeStyle = color; g.lineWidth = width;
  g.beginPath(); g.moveTo(x, y); g.lineTo(u, v); g.stroke();
}
function shine(g: Ink, x: number, y: number, r: number, color: string) {
  const glow = baked('sky-glow|' + color, 40, 40, c => {
    const light = c.createRadialGradient(0, 0, 0, 0, 0, 20);
    light.addColorStop(0, color + 'ce'); light.addColorStop(.28, color + '57');
    light.addColorStop(1, color + '00'); c.fillStyle = light; c.fillRect(-20, -20, 40, 40);
  });
  g.drawImage(glow, x-r, y-r, 2*r, 2*r);
}

// Cache a few small wisps made of overlapping ellipses. Broken edges,
// curled updrafts and holes in the vapour keep the terrain legible.
function vapour(color: string, variant: number) {
  return baked('sky-plume|' + color + variant, 352, 176, c => {
    c.scale(1, .71);
    for (let j=0; j<78; j++) {
      const k=variant*431+j*4, u=grain(k), x=216*u-108;
      const y=sin(6*u+variant*3)*21+sin(13*u+variant)*9+(grain(k+1)-.5)*47;
      const r=8+grain(k+2)*49;
      const fog=c.createRadialGradient(x,y,0,x,y,r);
      fog.addColorStop(0, color+'44'); fog.addColorStop(.48, color+'20'); fog.addColorStop(1,color+'00');
      c.fillStyle=fog; c.fillRect(x-r,y-r,2*r,2*r);
    }
  });
}

// Downwind ribbons for blowing grains, stratified fog and low scald.
// The sprite's entire bounds clear the frame before wrapping.
function banks(g: Ink, kind: string, color: string, count: number, alpha: number, w: number, h: number,
    t: number, dx: number, dy: number, ox: number, oy: number) {
  const surge=kind==='scald_surge_steam', mist=kind==='scald_mist';
  const flat=kind==='blizzard'||kind==='sandstorm'||kind==='storm';
  for(let i=0; i<count; i++) {
    const seed=grain(868+i), speed=.55+.63*seed, phase=t*.27+i*2.8;
    const pulse=.5+.5*sin(phase);
    const width=(flat?710:surge?390:620)*(.72+.52*grain(i+721));
    const full=width*(flat ? .27:surge ? .86:mist ? .42:.51);
    const height=full*(.86+.14*pulse);
    const q=frac(t*.115+grain(i+612));
    const lift=surge?208*q:0;
    const x=wrap(grain(i+33)*(w+width)+speed*dx-ox+sin(phase)*31,w+width)-width/2;
    const y=wrap(grain(i+55)*(h+full)+speed*dy-oy+cos(phase)*19-lift,h+full)-full/2;
    g.globalAlpha=alpha*(.72+.28*pulse)*(surge?sin(PI*q):1);
    const cloud=vapour(color,i%3);
    g.drawImage(cloud,x-width/2,y-height/2,width,height);
    if (surge||mist) {
      g.globalAlpha*=.64;
      const x2=x+cos(phase)*width*.11, y2=y+.19*height;
      g.drawImage(cloud,x2-width*.31,y2-height*.15,width*.62,height*.30);
    }
  }
}

// A tapered stroke with its sharp end following the actual motion.
// Star trails carry no impact rings or strike cues.
function streak(g: Ink, kind: string, x: number, y: number, nx: number, ny: number,
    len: number, r: number, c: string, k: number, phase: number) {
  const a=x-nx*len, b=y-ny*len;
  if (kind==='gale') {
    const bow=sin(phase)*r*9;
    g.lineWidth=r*1.47; g.strokeStyle=c;
    g.beginPath();g.moveTo(a,b);
    g.bezierCurveTo(a+.36*len*nx-bow*ny,b+.36*len*ny+bow*nx,
      x-.42*len*nx+bow*ny,y-.42*len*ny-bow*nx,x,y);
    g.stroke();
    if(k%3===0)thread(g,x+ny*4,y-nx*4,x+ny*3-nx*len*.34,y-nx*3-ny*len*.34,.94,'#e6f0da');
    return;
  }
  const star=kind==='starfall', blood=kind==='hemorrhage', prism=kind==='mineral_rain';
  const fire=kind==='cinderwind', snow=kind==='blizzard', grainy=kind==='sandstorm';
  if (fire||prism||star) shine(g,x,y,r*(star?11:6),c);
  const width=r*(blood?2.38:star?1.9:prism?1.63:1.18);
  // A warm shadow on blown sand and ice carries their direction over
  // pale ground. The stroke is shorter than the sunward facet.
  if (snow||grainy)thread(g,x+ny*1.24,y-nx*1.24,a+ny,b-nx,r*1.63,grainy?'#955229':'#6b8fa9');
  g.fillStyle=c;
  g.beginPath();g.moveTo(a,b);g.lineTo(x+ny*width,y-nx*width);g.lineTo(x-ny*width,y+nx*width);
  g.closePath();g.fill();
  if (blood) {
    dot(g,x,y,width,'#9e2637');dot(g,x-.6*r,y-r,r*.76,'#ff9790');
    dot(g,a-nx*4,b-ny*4,r*.85,'#cd5553');
  } else if (star||prism) {
    const d=star?4.49*r:2.83*r;
    thread(g,x-d,y,x+d,y,.93,prism?'#82fed4':'#f6ffff');
    thread(g,x,y-d*1.4,x,y+d*1.4,1.1,'#e9ffff');
    dot(g,x,y,r*1.23,'#fffeea');
    if (prism)thread(g,x+ny*1.3,y-nx*1.3,x+ny*1.3-nx*len*.56,y-nx*1.3-ny*len*.56,.84,'#d595ff');
  } else if (fire) {
    dot(g,x,y,r*1.42,'#ffdc83');
    thread(g,x,y,x-nx*len*.54,y-ny*len*.54,r,'#ffae45');
  } else if (snow||grainy) {
    dot(g,x,y,r*(snow?1.85:1.31),snow?'#fdffff':'#ffd996');
    if(k%3===0)dot(g,a-ny*5,b+nx*5,r,'#fff3d9');
  } else {
    thread(g,x,y,x-nx*len*.29,y-ny*len*.29,r*1.25,'#dfedf6');
  }
}

// Thin returning highlights, fixed in world space while the rain moves.
// Broken arcs read as water glints, well below the size of combat circles.
function flecks(g:Ink, kind:string, n:number, alpha:number, w:number, h:number,
    t:number, ox:number, oy:number, exposed?: (x:number,y:number)=>boolean) {
  const storm=kind==='storm', blood=kind==='hemorrhage', prism=kind==='mineral_rain';
  for(let i=0; i<n; i++) {
    const clock=t*(storm?1.93:1.37)+grain(411+i), q=frac(clock);
    const key=i*41+floor(clock)*317;
    const x=wrap(grain(key+151)*(w+26)-ox,w+26)-13;
    const y=wrap(grain(key+777)*(h+26)-oy,h+26)-13;
    if(exposed&&!exposed(x,y))continue;
    const r=(2+8*q)*(blood ? .66:1);
    g.globalAlpha=alpha*(1-q)*.92;
    g.strokeStyle=prism?'#b7fff4':blood?'#f67b73':'#d6e7f4';g.lineWidth=.95;
    g.beginPath();g.ellipse(x,y,r,r*.45,.04,.2,2.73);
    g.stroke();g.beginPath();g.ellipse(x,y,r,r*.45,.04,3.38,5.64);g.stroke();
    if(q<.52) {
      const v=sin(q*6)*5;
      dot(g,x-4*q,y-v,1,g.strokeStyle);
      dot(g,x+7*q,y-v*.64,.92,g.strokeStyle);
    }
  }
}

// A petal rolls around its vein. Its lit and shadow faces exchange as
// it turns edge-on. A cinder tumbles with a harder, broken silhouette.
function flake(g: Ink, kind:string, x:number, y:number, r:number, angle:number, i:number, c:string) {
  const roll=cos(angle*1.64);
  g.save();g.translate(x,y);g.rotate(angle);g.scale(r,r*(.18+.82*abs(roll)));
  if(kind==='petalfall') {
    const pale=i%4===1;
    g.fillStyle=roll<0?'#ac5368':pale?'#ffeedd':'#eba1b5';
    g.beginPath();g.moveTo(-1.36,0);g.bezierCurveTo(-.42,-.99,1.1,-1.25,1.24,-.43);
    g.quadraticCurveTo(1.28,-.19,.95,-.08);g.quadraticCurveTo(1.52,.39,.86,.7);
    g.quadraticCurveTo(-.16,1.01,-1.36,0);g.fill();
    g.fillStyle=roll<0?'#ef91a6':pale?'#fffbf1':'#ffdee4';
    g.beginPath();g.moveTo(-1.36,0);g.bezierCurveTo(-.45,-.96,1.3,-1.3,1.2,-.26);
    g.quadraticCurveTo(.25,-.45,-1.36,0);g.fill();
    thread(g,-.96,.04,.62,.18,.16,'#b75d6b');
  } else {
    g.fillStyle=roll<0?'#55423d':c;
    g.beginPath();g.moveTo(-1.1,0);g.lineTo(-.48,-.82);g.lineTo(.34,-.33);
    g.lineTo(1.17,-.56);g.lineTo(.57,.81);g.lineTo(-.6,.5);g.fill();
    thread(g,-.87,.13,.49,.5,.32,kind==='ashfall'?'#edd0a9':'#ffb063');
  }
  g.restore();
}

function mote(g: Ink, kind: string, x:number, y:number, r:number, c:string, i:number, a:number) {
  switch(kind) {
    case 'snow': {
      if(i%4===1)shine(g,x,y,r*2.6,'#d1ecff');
      dot(g,x,y,r*.69,c);
      if(i%3===2)for(let j=0;j<3;j++) {
        const dx=cos(a*.5+j*PI/3)*r*1.41,dy=sin(a*.5+j*PI/3)*r*1.41;
        thread(g,x-dx,y-dy,x+dx,y+dy,.84,'#f6fcff');
      }
      break;
    }
    case 'bloodmoon': {
      shine(g,x,y,r*4.7,'#e74049');
      // A thin crescent across the larger translucent red beads.
      dot(g,x,y,r*.93,'#ae2437');
      g.beginPath();g.arc(x,y,r,.51,3.66);
      g.strokeStyle='#ff9d87';g.lineWidth=1;g.stroke();
      if(i%3===1)thread(g,x,y+r,x+cos(a)*2,y+r*3,.91,'#e96163');
      break;
    }
    case 'hellsear':
    case 'demonstorm':
    case 'volcanic_eruption': {
      const green=kind==='hellsear', hot=kind==='volcanic_eruption';
      shine(g,x,y,r*(green?6:4),green?'#7ccd31':'#ff631f');
      const curl=sin(a)*r*1.86, tail=r*(hot?-4:green?6:3.7);
      g.fillStyle=green?'#86ed4b':'#ff802e';
      g.beginPath();g.moveTo(x-r,y);
      g.quadraticCurveTo(x+curl,y+tail*.52,x+curl*.42,y+tail);
      g.quadraticCurveTo(x+curl+r,y+tail*.4,x+r,y);g.fill();
      dot(g,x,y,r*.84,green?'#e8ffc0':'#ffdf7e');
      if(i%3===1)dot(g,x-curl,y+tail*1.12,r*.52,c);
      break;
    }
    case 'quickened_air': {
      const dx=r*1.21*sin(a),dy=r*5.4;
      shine(g,x,y,r*4.8,c);
      thread(g,x,y,x-dx,y+dy,.94,c);
      thread(g,x+3,y+dy*.35,x+3-dx,y+dy*1.25,.78,'#efaf4c');
      dot(g,x,y,r*.88,'#fff4bd');dot(g,x-dx,y+dy,r*.54,'#ffe582');
      break;
    }
    case 'spored_air':
    case 'eldritch_pall': {
      const bloom=kind==='spored_air';
      shine(g,x,y,r*4,bloom?'#b58af6':'#9aca5b');
      dot(g,x,y,r,bloom?'#9660c8':'#61833f');
      g.strokeStyle=c;g.lineWidth=.96;g.beginPath();g.arc(x,y,r,.2,5.24);g.stroke();
      dot(g,x-r*.24,y-r*.3,.45*r,bloom?'#f3dfff':'#efffc8');
      if(bloom) {
        dot(g,x+cos(a)*r*1.54,y+sin(a)*r*1.54,r*.47,c);
        if(i%3===1)dot(g,x-r*1.49,y+r*.26,r*.39,c);
      } else {
        g.beginPath();g.moveTo(x,y+r);g.bezierCurveTo(x+sin(a)*6,y+6,x-6,y+9,x+cos(a)*4,y+13);
        g.lineWidth=.91;g.stroke();
      }
      break;
    }
    case 'hunt_spoor': {
      const dx=cos(a)*r*1.82, dy=sin(a)*r*1.82;
      g.beginPath();g.moveTo(x-dx,y-dy);g.quadraticCurveTo(x+dy*.85,y-dx*.85,x+dx,y+dy);
      g.strokeStyle='#67432a';g.lineWidth=1.78;g.stroke();
      thread(g,x-dx,y-dy,x+dx,y+dy,1.1,'#ffdfa0');
      for(let j=0;j<3;j++)thread(g,x+dx*.61,y+dy*.61,x+dx-dy*(j-1)*.52,y+dy+dx*(j-1)*.52,.97,'#f2dcad');
      break;
    }
    case 'hunt_nest': {
      const wing=abs(sin(a*6))*r;
      for (const s of [-1,1]) {
        g.beginPath();g.ellipse(x+s*1.41,y-1.3,wing*1.27,1.42,-s*.65,0,tau);
        g.fillStyle='#fff1bc';g.fill();
      }
      dot(g,x,y,r*.8,'#271d21');dot(g,x+.55,y+.58,.84,'#d19452');
      break;
    }
    default:dot(g,x,y,r,c);
  }
}

export function drawWeatherMarks(g: Ink, kind: string, def: WeatherFxDef, color:string, count:number,
    alpha:number, w:number, h:number, time:number, dx:number, dy:number,
    vx:number, vy:number, ox:number, oy:number, exposed?: (x:number,y:number)=>boolean) {
  const bank=def.form==='bank', ray=def.form==='streak', storm=kind==='storm';
  const star=kind==='starfall', sand=kind==='sandstorm', ice=kind==='blizzard';
  const downpour=storm||kind==='rain'||kind==='hemorrhage'||kind==='mineral_rain';
  const speed=Math.hypot(vx,vy);
  if(ray&&!speed)return;
  g.lineCap='round';
  if(bank) {
    banks(g,kind,color,count,alpha*1.96,w,h,time,dx,dy,ox,oy);
    return;
  }
  const spray=downpour?floor(count*.16):0, sheets=sand||ice||storm?min(count,6):0;
  count-=sheets+spray;
  if(sheets)banks(g,kind,sand?'#d7a866':ice?'#d4e8f8':'#778abd',
    sheets,alpha*(storm ? .49:.72),w,h,time,dx*.46,storm?dy*.023:dy*.46,ox,oy);
  if(spray)flecks(g,kind,spray,alpha*1.51,w,h,time,ox,oy,exposed);
  const pad=kind==='gale'?146:star?124:54, width=w+2*pad, height=h+2*pad;
  for(let i=0;i<count;i++) {
    const slot=i*13, z=grain(slot+1), depth=.63+z*.78;
    const phase=grain(slot+2)*tau, a=time*(.73+grain(slot+3)*1.46)+phase;
    let sx=0,sy=0, opacity=.72+.28*sin(a+phase), length=def.len??14;
    let ux=vx,uy=vy;
    const fast=kind==='quickened_air';
    if(star) {
      // Distant fixed stars between short, oblique showers.
      if(i%4!==0) {
        const x=wrap(grain(slot+7)*width-ox,width)-pad,y=wrap(grain(slot+8)*height-oy,height)-pad;
        g.globalAlpha=alpha*(.34+.64*Math.pow(.5+.5*sin(a),3));
        shine(g,x,y,6*depth,color);dot(g,x,y,1.46*depth,'#eefeff');
        continue;
      }
      ux-=146;sx=-146*time*depth;
      opacity=.1+.9*Math.pow(.5+.5*sin(a+phase),1.42);
      length*=1.52;
    } else if(ray) {
      length*=kind==='gale'?3.6:storm?1.41:1.12;
      if(!downpour)length*=min(1,speed/160);
      if(sand||ice)opacity*=.83+.17*sin(i*.51+time*3);
    } else {
      sx=sin(a)*12+sin(a*.49)*13;
      sy=cos(a*.92)*5;
      if(kind==='hunt_nest') {
        sx+=cos(a*2)*11+sin(a*4.1)*4;
        sy+=sin(a*3)*8+sin(a*4.5)*4;
      } else if(kind==='petalfall') {
        sx+=sin(a*1.21)*17;
        sy+=sin(a)*7;
      } else if(fast) {
        sy+=sin(a)*10;opacity*=.6+.4*Math.pow(cos(a),2);
      }
    }
    const x=wrap(grain(slot+7)*width+dx*depth-ox+sx,width)-pad;
    const y=wrap(grain(slot+8)*height+dy*depth-oy+sy,height)-pad;
    // Reserve the region around the player for silhouettes and prompts.
    const centre=min(1,((x-w*.5)**2+(y-h*.5)**2)/12100);
    const lift=kind==='gale'?1.68:downpour?1.26:1.16;
    g.globalAlpha=min(1,alpha*opacity*(.88+z*.56)*lift*(.47+.53*centre));
    if(ray) {
      const mag=star?Math.hypot(ux,uy):speed;
      streak(g,kind,x,y,ux/mag,uy/mag,length*depth,depth,color,i,a);
    } else {
      const r=(def.size??2)*depth*(kind.startsWith('hunt_')?1.31:1.1);
      if(kind==='petalfall'||kind==='ashfall'||(kind==='volcanic_eruption'&&i%3!==1))
        flake(g,kind,x,y,r*(kind==='petalfall'?1.46:1.31),a,i,color);
      else mote(g,kind,x,y,r,color,i,a);
    }
  }
}
