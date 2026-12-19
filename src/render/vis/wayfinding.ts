import type { BearingArt, WayfindingArt } from '../../data/wayfinding';
import type { EffectVoiceFlash } from './effectVoice';
import { type Brush, arc, bone, brass, cos, dusk, ember, frond, glint, oval, pale, panel, pearl, pi, pose, ramp, sides, silver, sin, tau, thread, wine } from './callingBrush';

const fire='#ff5237', cold='#72f3e3', oak='#79473a', scarlet='#ee3656';
function halo(c:Brush,x:number,y:number,r:number,ink:string){
  if(r<.3)return;
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,ink+'a8');g.addColorStop(1,ink+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
function bar(c:Brush,x:number,y:number,a:number,b:number,col:string,w=2){
  thread(c,x,y,(x+a)/2,(y+b)/2,a,b,dusk,w+2);
  thread(c,x,y,(x+a)/2,(y+b)/2,a,b,col,w);
}
function curl(c:Brush,x:number,y:number,t:number,color:string){
  for(let j=0;j<4;j++){
    const v=(t*2.1+.25*j+1)%1;
    pose(c,x+5*sin(v*6+t*4),y-24*v,0,.82*sin(pi*v));
    oval(c,0,0,2+v*4,2+v*5,color);c.restore();
  }
}
function flame(c:Brush,x:number,y:number,t:number,color:string,size=1){
  pose(c,x,y);
  c.scale(size,size*(1+.18*cos(t*27)));
  halo(c,0,-4,13,color);
  panel(c,[-5,-4,-4,-11,-1,-8,sin(t*17)*3,-16,4,-8,5,-3,2,0,-2,0],color,dusk,1.1);
  oval(c,0,-4,2.2,4,pale,-.2);c.restore();
}
function bell(c:Brush,x:number,y:number,t:number,s:number){
  pose(c,x,y,.34*sin(18*t));c.scale(s,s);
  for(const side of sides){
    const v=(t*3)%1;
    pose(c,side*(11+6*v),9,0,sin(pi*v));c.scale(side,1);
    thread(c,0,-6,6,0,0,6,bone,1.8);c.restore();
  }
  pearl(c,-4*sin(18*t),17,3,brass);
  panel(c,[-11,15,-8,10,-7,4,-3,0,3,0,7,4,8,10,11,15],brass,dusk,2);
  thread(c,-5,10,-5,3,-1,3,bone,2);bar(c,-10,15,10,15,bone,2);c.restore();
}
function lantern(c:Brush,x:number,y:number,t:number,s:number){
  pose(c,x,y,.19*sin(14*t));c.scale(s,s);
  arc(c,0,0,4,5,pi,2*pi,brass,2);
  panel(c,[-7,4,0,-2,7,4,5,18,-5,18],brass,dusk,2);
  panel(c,[-6,5,6,5,4,16,-4,16],ember);
  halo(c,0,10,14+2*cos(t*19),ember);glint(c,0,10,7);
  bar(c,-6,18,6,18,brass);c.restore();
}
function gull(c:Brush,x:number,y:number,t:number,s:number){
  pose(c,x,y,.28*sin(t*9));c.scale(s,s);
  for(const side of sides){
    const lift=7*sin(17*t);
    for(const w of [6,3]){
      thread(c,0,0,side*5,-10,side*15,-4-lift,w===6?dusk:pale,w);
    }
  }
  oval(c,0,0,3,2.5,bone); c.restore();
}
function surf(c:Brush,t:number,y:number){
  for(let j=0;j<2;j++){
    const h=y+j*5,a=j?1:-1;
    pose(c,2*sin(12*t+j),h);c.scale(a,1);
    for(const w of [5,2.5]){
      const ink=w===5?dusk:j?'#54acd4':silver;
      thread(c,-19,0,-12,-5,0,0,ink,w);thread(c,0,0,12,5,19,-2,ink,w);
    }
    c.restore();
  }
}
function siege(c:Brush,mark:'flags'|'lantern'|'bell',t:number,u:number){
  const stone='#858096';
  curl(c,-11,-2,t,'#c49080');
  for(const s of sides){
    const h=7*u;
    panel(c,[s*5,12,s*18,12,s*18,-h,s*14,-h,s*14,1,s*10,1,s*10,-h,s*5,-h],stone,dusk,1.7);
    thread(c,6*s,6,11*s,7,17*s,6,silver,1.4);
  }
  if(mark==='lantern'){
    bar(c,-14,8,-14,-16,oak,4);bar(c,-16,-15,7,-15,brass,3);
    lantern(c,1,-10,t,1.15);
  }else if(mark==='bell'){
    for(const s of sides)bar(c,10*s,-12,10*s,11,stone,4);
    panel(c,[-15,-10,0,-22,15,-10],wine,dusk,2);
    bell(c,0,-10,t,.85);
  }else{
    panel(c,[-9,2,9,2,9,12,-9,12],stone);arc(c,0,11,4,6,pi,tau,dusk,3.5);
    for(const s of sides){
      pose(c,0,9,s*.3);c.scale(s,1);
      bar(c,0,0,0,-29,brass);
      const fly=sin(19*t+s)*3;
      panel(c,[0,-27,9,-29,18,-27+fly,13,-21+fly,17,-15+fly,8,-17,0,-15],s===1?scarlet:wine);
      thread(c,2,-24,8,-27,14,-23+fly,bone,1.6);c.restore();
    }
  }
  flame(c,-12,5,t,fire,.92*u);flame(c,15,10,t+.18,ember,.66*u);
}

// A source's small silhouette stays upright even when its bearing points south.
export function paintBearingSign(c:Brush,mark:BearingArt,t:number,u:number){
  switch(mark){
    case 'miasma': {
      for(const s of sides)curl(c,12*s,9,t+s*.13,'#bce765');
      panel(c,[-12,1,-14,-6,-8,-14,3,-14,10,-9,11,-3,20,4,8,4,-1,10,-8,9],bone,dusk,2);
      panel(c,[1,-2,20,3,22,12,15,8,0,8],brass);
      panel(c,[-15,-11,-11,-18,3,-18,9,-13,14,-11,-18,-9],'#463d3a',brass,1.4);
      pearl(c,4,-5,5,'#91b541');bar(c,-15,-5,-1,-4,oak);
      for(let i=0;i<3;i++)oval(c,1+i*3,4,1,1,dusk);
      for(let j=0;j<5;j++){
        const a=t*6+j*1.3;pearl(c,17*cos(a),13*sin(a),1.6,'#cbf169');
      }
      break;
    }
    case 'adrenal': {
      const beat=Math.pow(.5+.5*cos(10*pi*t),5);
      halo(c,0,0,17+beat*12,scarlet);
      pose(c,0,0);c.scale(1+.16*beat,1+.11*beat);
      for(const s of sides)bar(c,s*5,-5,s*9,-16,scarlet,3);
      panel(c,[0,14,-13,0,-14,-7,-10,-12,-4,-12,0,-7,4,-12,11,-11,14,-5,12,1],wine,dusk,2);
      const line=[-20,1,-8,1,-4,-5,1,6,6,-3,9,1,20,1];
      for(let j=0;j<line.length-2;j+=2)thread(c,line[j],line[j+1],line[j],line[j+1],line[j+2],line[j+3],bone,2.2);
      c.restore();break;
    }
    case 'mutant': {
      for(let j=0;j<6;j++){
        pose(c,0,0,j*pi/3+t);
        const y=6*sin(16*t+j),len=11+9*u;
        thread(c,0,0,12,-y,len,y,dusk,6);thread(c,0,0,12,-y,len,y,'#cd72cb',3.5);
        pearl(c,len,y,1.7,'#e494e9');c.restore();
      }
      oval(c,0,0,13,10,dusk);oval(c,0,0,11,8,'#9c498f');
      for(const s of sides){
        const h=s===1?ramp(t,.24,.48):u;
        oval(c,5*s,-2*s,4,5*h,bone);oval(c,5*s+sin(t*10),-2*s,1.7,3*h,dusk);
      }
      break;
    }
    case 'drove': {
      for(const s of sides){
        bar(c,15*s,-5,15*s,14,brass,3);
        for(const j of [0,7])bar(c,20*s,j,4*s,j+u*7,oak,3);
      }
      const leap=ramp(t,.1,.76),hop=sin(pi*leap);
      pose(c,-10+20*leap,1-11*hop,-.35*cos(leap*pi));
      for(const s of sides)bar(c,5*s,2,7*s-4*hop,9-hop*4,dusk,2);
      for(let i=-1;i<2;i++)oval(c,i*5,0,7,7,dusk);
      for(let i=-1;i<2;i++)oval(c,i*5,-1,6,5.5,pale);
      oval(c,9,-2,5,6,dusk);oval(c,7,-7,4,2,dusk,.5);oval(c,11,-3,1.3,1.3,pale);
      c.restore();break;
    }
    case 'haunt': {
      pose(c,0,5-10*u+3*sin(11*t));
      const drift=5*cos(10*t);
      panel(c,[-16,16,-13,-4,-10,-11,-2,-16,6,-14,12,-8,16+drift,15,6,9,drift,18,-6,10],silver,dusk,2);
      oval(c,0,-3,9,10,dusk);
      for(const s of sides){
        oval(c,s*4,-4,1.6,3,pale,-s*.35);
        const k=(t*2.6+s*.13+1)%1;
        glint(c,s*4,-1+k*13,3*sin(pi*k),cold);
        thread(c,s*10,-6,s*14,2,s*11+drift,10,pale,1.7);
      }
      c.restore();break;
    }
    case 'coach': {
      pose(c,-6+12*u,1+1.2*sin(27*t));
      panel(c,[-17,6,-13,0,-15,-12,-10,-16,10,-16,15,-12,12,0,17,6],wine,dusk,2);
      panel(c,[-10,-10,10,-10,8,0,-8,0],dusk,brass,1.5);
      bar(c,0,-11,0,1,brass);
      for(const s of sides){
        pose(c,s*10,8,t*11);
        oval(c,0,0,7.5,7.5,dusk);arc(c,0,0,5.8,5.8,0,tau,brass,1.6);
        for(let j=0;j<3;j++){c.rotate(pi/3);thread(c,-5,0,0,0,5,0,brass,1.1);}
        pearl(c,0,0,1.8,bone);c.restore();
      }
      lantern(c,17,-12,t,.58);c.restore();break;
    }
    case 'court': {
      for(const s of sides){
        pose(c,0,-4,-s*(.26+.34*sin(t*13)));
        c.scale(s*(.4+.6*u),1);
        panel(c,[4,0,12,-11,24,-14,20,-6,20,3,14,1,10,8,5,6],'#633458',dusk,2);
        thread(c,6,1,9,-7,21,-11,scarlet,1.8);
        thread(c,13,-7,17,-5,18,0,wine,1.6);c.restore();
      }
      bar(c,0,1,0,13,brass,3);bar(c,-7,13,7,13,brass);
      panel(c,[-10,-8,10,-8,8,0,3,5,-3,5,-8,0],brass,dusk,2);
      oval(c,0,-7,9,3,dusk);oval(c,0,-7,8*u,2.5,scarlet);
      const drop=(2*t)%1;oval(c,0,-19+11*drop,2,3*sin(pi*drop),scarlet);break;
    }
    case 'stray': {
      for(const s of sides){
        pose(c,0,-7);c.scale(s,1);
        for(const w of [7,4])arc(c,11,0,7,7,-2.6,3.3,w===7?dusk:bone,w);
        arc(c,11,-1,3,3,pi,2.3*pi,brass,2);
        c.restore();
      }
      bar(c,-5,-11,5,-11,wine,4);bell(c,0,-8,t,1.05);break;
    }
    case 'wisp': {
      surf(c,t,12);
      for(const s of sides)for(let j=0;j<3;j++){
        const x=s*(8+j*4),tip=x+s*5+3*sin(11*t+j);
        thread(c,x,12,x,4,tip,-1-4*j,'#72b98b',2.2);
        oval(c,tip,-2-4*j,1.8,4,brass,s*.42);
      }
      for(let i=-1;i<=1;i++){
        const a=13*t+i*1.7;
        flame(c,i*10+3*sin(a),i===0?1+cos(a)*4:5+cos(a)*3,t+i*.13,cold,i===0?1.1:.62);
      }break;
    }
    case 'lantern': case 'bell': case 'flags': siege(c,mark,t,u);break;
    case 'writ': {
      pose(c,0,0,-.24+.08*sin(t*7));
      panel(c,[-13,-17,11,-17,14,9,12,16,4,14,0,17,-4,14,-11,17],bone,dusk,2);
      bar(c,-14,-16,12,-16,brass,3);
      for(let j=0;j<3;j++)thread(c,-7,-10+j*4,-1,-11+j*4,j===1?4:7,-10+j*4,oak,1.6);
      const k=ramp(t,.12,.4);
      pose(c,5,6-9*(1-k),0,k);
      panel(c,[-6,4,-4,14,0,10,5,14,6,5],'#412e62');
      oval(c,0,0,8,8,dusk);oval(c,0,0,6.6,6.6,'#694098');
      glint(c,0,0,5,bone);c.restore();c.restore();break;
    }
    case 'harbor': {
      pose(c,0,-11+9*u,.14*sin(t*9));
      arc(c,0,-11,4.5,4.5,0,tau,dusk,5);arc(c,0,-11,4.5,4.5,0,tau,bone,2.6);
      bar(c,0,-6,0,12,silver,4);bar(c,-9,-3,9,-3,brass,2.5);
      for(const s of sides){
        thread(c,0,12,s*11,10,s*14,1,dusk,6);thread(c,0,12,s*11,10,s*14,1,silver,3);
        panel(c,[s*10,2,s*17,-3,s*17,6],silver);
      }
      c.restore();surf(c,t,10);break;
    }
    case 'gulls':
      gull(c,-10+13*u,-7+sin(7*t)*2,t,1);gull(c,10-7*u,4,t+.18,.62);
      surf(c,t,12);break;
    case 'island': {
      oval(c,0,9,17,6,dusk);oval(c,0,8,15,5,bone);
      thread(c,-4,8,0,-10,6,-10,dusk,7);thread(c,-4,8,0,-10,6,-10,brass,4);
      for(let j=-2;j<=2;j++){
        pose(c,5,-9,-pi/2+j*.91+.13*sin(12*t+j));
        frond(c,(j===0?11:18)*(.4+.6*u),8,j*2,'#53c87e','#caf19a');c.restore();
      }
      pearl(c,6,-8,2.5,oak);surf(c,t,12);break;
    }
    case 'rootway': {
      const mouth=5+8*u;
      oval(c,0,4,mouth,14,dusk);
      for(const s of sides){
        pose(c,0,0);c.scale(s,1);
        for(const w of [8,5,2])thread(c,0,-11,mouth+10,-9,mouth,13,w===8?dusk:w===5?oak:brass,w);
        thread(c,mouth,4,16,11,21,13,brass,2.8);
        thread(c,mouth-5,-6,mouth-8,-4,mouth-9,6*u,brass,1.5);
        oval(c,6,-14,9*u,4,'#99c956',-.6);c.restore();
      }
      glint(c,0,5,4+2*sin(15*t),cold);break;
    }
    case 'lodestone':
      for(let i=0;i<4;i++){
        c.rotate(pi/2);panel(c,[-5,0,0,-17*u,5,0],i===3?scarlet:bone);
      }
      pearl(c,0,0,4,brass);break;
  }
}

// The chart grows beneath the subject, then the pin lands. All three folds
// close together at the end so the pin cannot hang in empty space.
function chart(c:Brush,t:number){
  const open=ramp(t,.17,.44)*(1-ramp(t,.83,1));
  if(open<.01)return;
  pose(c,0,13,0,open);c.scale(.2+.8*open,.4+.6*open);
  panel(c,[-24,-4,-8,-9,8,-5,24,-10,24,8,8,13,-8,9,-24,14],bone,dusk,2);
  panel(c,[-8,-9,8,-5,8,13,-8,9],'#bf935f',oak,1);
  thread(c,-22,8,-2,-2,9,6,'#428b91',2);
  for(let i=0;i<5;i++)oval(c,-14+i*7,1+sin(i*1.3)*3,1.2,1.2,oak);
  const pin=ramp(t,.42,.54);
  pose(c,16,3-12*(1-pin),.28,pin);
  oval(c,0,0,4,2,oak);bar(c,0,0,0,-8,dusk,2);
  pearl(c,0,-10,5,scarlet);glint(c,0,-10,10*sin(pi*pin));c.restore();
  c.restore();
}

export function paintWayfinding(c:Brush,f:EffectVoiceFlash,t:number,art:WayfindingArt){
  const enter=ramp(t,0,.19),leave=ramp(t,.78,1),u=ramp(t,.06,.36);
  if(enter<=0||leave>=1)return;
  const mapped=art.mapped?ramp(t,.12,.38):0;
  pose(c,f.pos.x,f.pos.y,0,enter*(1-leave));
  c.lineCap=c.lineJoin='round';
  if(f.chartBearing!==undefined){
    // The glints travel along the open space between the listener and the
    // subject. Keep even the innermost light clear of the hero's silhouette.
    const a=f.chartBearing;
    pose(c,0,0,a);
    const n=Math.round((f.radius-22)/5);
    const bend=6*sin(t*8+.4),wave=ramp(t,0,.21),end=-51+34*wave;
    pose(c,0,0,0,.61*wave);
    thread(c,-51,0,(-51+end)/2,bend,end,0,dusk,3);
    thread(c,-51,0,(-51+end)/2,bend,end,0,f.color,1.6);
    c.restore();
    for(let j=0;j<n;j++){
      const k=(t*2.05+j/n)%1,x=-51+34*k,y=2*bend*k*(1-k);
      pose(c,x,y,0,sin(pi*k)**.55);
      halo(c,0,0,6,bone);
      glint(c,0,0,4.9,pale);c.restore();
    }
    c.restore();
    const slide=-10*(1-enter)+7*leave;
    c.translate(slide*cos(a),slide*sin(a));
  }
  const size=.71+.4*enter-.19*leave;
  c.scale(size,size);
  halo(c,0,0,30,'#171320');
  if(art.mapped)chart(c,t);
  pose(c,0,-10*mapped+1.6*sin(10*t));
  c.scale(1-.12*mapped,1-.12*mapped);
  paintBearingSign(c,art.mark,t,u);
  c.restore();c.restore();
}
