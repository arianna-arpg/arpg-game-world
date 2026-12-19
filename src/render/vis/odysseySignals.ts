import { ease, thread, panel, oval } from './odysseyBrush';
import type { OdysseyArt } from '../../data/odysseySignals';
import type { EffectVoiceFlash } from './effectVoice';

type Brush = CanvasRenderingContext2D;
const tau = 2 * Math.PI;
const ink = '#342c29', brass = '#d6ab67', edge = '#f4db9f', wood = '#856448';
const paper = '#e6cba3', wax = '#a74538', iron = '#73878a', bone = '#e5d7b5';
function tube(c: Brush, shift: number) {
  panel(c,[-15,-5,12,-5,16,-2,16,3,12,5,-15,5],paper);
  oval(c,-14,0,3.2,5.1,'#a4815d'); oval(c,-14,0,1.35,3.1,ink);
  thread(c,-9,-3,0,-4,11,-3,'#fff0c6',1.3);
  panel(c,[-1,-5,3,-5,3,5,-1,5],wood);
  oval(c,2,2+shift,3.4,2.8,wax); oval(c,1,1+shift,1.1,.8,'#ffb47a');
}
function dispatch(c: Brush, f: EffectVoiceFlash, t: number, beat: 'spotted' | 'escaped' | 'intercept') {
  if (beat==='intercept') {
    const split=ease((t-.20)/.53);
    c.rotate(-.30);
    panel(c,[-15,-3,-4,-5,1,-3,5+8*split,-6-6*split,15+5*split,-4-5*split,13+5*split,5,3+8*split,2+3*split,-2,6,-16,5],paper);
    for(let i=0;i<2;i++) thread(c,-12,-1+3*i,-4,-3+3*i,0,-2+3*i,'#897256',.9);
    for(const side of [-1,1]) {
      c.save(); c.translate(side*6*split,5+7*split); c.rotate(side*.65*split);
      panel(c,[0,-3,side*3,-3,side*5,0,side*3,3,0,3,side*1.8,.5],wax);
      c.restore();
    }
    return;
  }
  c.rotate(f.facing ?? 0);
  if (beat==='escaped') {
    const fly=ease((t-.16)/.65); c.translate(-17+34*fly, -5*Math.sin(Math.PI*fly));
    for(const side of [-1,1]) thread(c,-9,side*2,-16,side*(3+6*Math.sin(3*t+side)),-19-7*fly,side*4,wax,2);
    tube(c,0); return;
  }
  c.scale(.78+.22*ease(t/.18),1);
  tube(c,0);
  // The lit end approaches the mouth throughout the actual remaining warning.
  const x=-10+22*t;
  thread(c,-11,-7,0,-10,12,-7,ink,3.1);
  thread(c,x,-7-1.4*Math.sin(t*Math.PI),x+(12-x)/2,-9,12,-7,edge,2.0);
  const emberY=-7.5-1.4*Math.sin(t*Math.PI);
  oval(c,x,emberY,3.2,2.8,'#c85e30'); oval(c,x,emberY,1.85,1.65,'#ffefad');
  for(const side of [-1,1]){
    const u=(t*4+(side+1)*.24)%1;
    c.save(); c.globalAlpha*=Math.sin(Math.PI*u);
    thread(c,x+side*(2+2*u),emberY-1-u*3,x+side*(3+2*u),emberY-2-u*3,x+side*(3+3*u),emberY-3-3*u,'#ffc975',1.1); c.restore();
  }
  panel(c,[13,-6,20,0,13,6,15,0],brass);
}
function chest(c: Brush, t: number, secured: boolean) {
  const move=ease((t-.18)/.48), close=secured ? 1-move : move;
  const lip=-9+8*close;
  panel(c,[-15,-1,-12,-8,12,-8,15,-1,13,11,-13,11],wood);
  panel(c,[-13,-3,-11,-8,11,-8,13,-3,11,0,-12,0],'#352e25');
  for (let i=0;i<4;i++) oval(c,-8+i*5,-4,3.7,2.5,['#dbb060','#9a9f65'][i%2],-.25);
  panel(c,[-15,lip,-13,lip-5,11,lip-5,15,lip,14,lip+3,-15,lip+3],'#aa7c4d');
  for(const side of [-1,1]) {
    thread(c,side*10,lip-4,side*11,lip,side*10,lip+2,brass,2);
    thread(c,side*10,1,side*10,5,side*9,10,brass,2);
  }
  const drop=secured?6*move:0, swing=secured?8*move:0;
  thread(c,swing-2,4+drop,swing-2,-4+drop,swing+3,3+drop,secured?'#c4c29c':'#d1b6a5',1.8);
  panel(c,[swing-4,3+drop,swing+4,3+drop,swing+4,8+drop,swing,10+drop,swing-4,8+drop],secured?brass:wax);
  oval(c,swing,6+drop,1,1.5,ink);
}
function fire(c: Brush, x: number, y: number, height: number, t: number) {
  if(height<.3) return;
  const flick=Math.sin(22*t+x)*2;
  c.beginPath(); c.moveTo(x-3.8,y); c.quadraticCurveTo(x-5,y-height*.45,x+flick,y-height);
  c.quadraticCurveTo(x+1,y-height*.5,x+3,y-height*.65); c.quadraticCurveTo(x+6,y+1,x-3.8,y);
  c.fillStyle='#e8773f'; c.fill(); oval(c,x,y-1.2,2.1,Math.max(.6,height*.29),'#ffd687');
}
function cartWheel(c: Brush, t: number) {
  const fall=ease((t-.25)/.58);
  c.save(); c.rotate(.27*fall);
  panel(c,[-17,-6,14,-6,11,2,-13,2],wood);
  for(let i=0;i<3;i++) {
    c.save(); c.translate(-10+8*i+i*fall*2,-9+fall*(i===2?14:1)); c.rotate(.52*fall*i);
    panel(c,[-3,-4,3,-4,4,3,-4,3],'#b59465');
    thread(c,0,-4,1,0,0,3,ink,1); c.restore();
  }
  c.restore(); c.save(); c.translate(-3-10*fall,3+5*fall); c.rotate(-fall*1.7);
  oval(c,0,0,8,8,ink); oval(c,0,0,6,6,'#85775c');
  for(let i=0;i<4;i++) { c.rotate(Math.PI/4); thread(c,0,-6,0,0,0,6,'#dac294',1.25); }
  oval(c,0,0,2.1,2.1,iron); c.restore();
}
export function paintOdysseySignal(c: Brush, f: EffectVoiceFlash, t: number, art: OdysseyArt): void {
  const open=ease(t/.46), move=ease((t-.22)/.5);
  c.save(); c.translate(f.pos.x,f.pos.y); c.lineCap='round'; c.lineJoin='round';
  const release=art.beat==='spotted' ? .94 : .76;
  c.globalAlpha*=ease(t/.12)*(1-ease((t-release)/(1-release)));
  if(art.bearing) {
    c.globalAlpha*=f.omenAlpha??1;
    c.save(); c.rotate(f.chartBearing??0);
    panel(c,[17,-3.5,25,0,17,3.5],edge); c.restore();
    const compact=art.beat==='wave' ? .90 : .70; c.scale(compact,compact);
  } else { const s=f.radius/36; c.scale(s,s); }
  switch(art.beat) {
    case 'spotted': case 'escaped': case 'intercept':
      dispatch(c,f,t,art.beat); break;
    case 'hunt': {
      const free=ease((t-.22)/.55);
      thread(c,-19,8,-17,1,-16,-2,wood,3);
      thread(c,-17,4,-13,-2,-9+7*free,3+5*free,brass,1.7);
      c.beginPath(); c.ellipse(3,1,11+2*free,8-6*free,-.38+free*.4,.2+1.2*free,tau-.03-.6*free);
      c.strokeStyle=ink; c.lineWidth=3.5; c.stroke(); c.strokeStyle='#d6c6a5'; c.lineWidth=1.65; c.stroke();
      thread(c,13,1,17,4+6*free,19,3+8*free,'#d6c6a5',1.65);
      break;
    }
    case 'march': {
      thread(c,-13,11,-14,-2,-13,-14,wood,3); thread(c,13,11,14,-2,13,-14,wood,3);
      thread(c,-16,-14,0,-16,16,-14,brass,2.6);
      c.translate(0,-13); c.rotate(.57*Math.sin(t*15)*Math.sin(Math.PI*t));
      oval(c,0,17,2.5,2.5,'#f1d099');
      c.beginPath(); c.moveTo(-8.5,14); c.quadraticCurveTo(-5,12,-5,7); c.bezierCurveTo(-5,-1,5,-1,5,7);
      c.quadraticCurveTo(5.5,12,8.5,14); c.closePath(); c.fillStyle=brass; c.fill(); c.strokeStyle=ink; c.lineWidth=1.1; c.stroke();
      thread(c,-8,14,0,16,8,14,edge,1.8); break;
    }
    case 'assault': {
      const hit=ease((t-.25)/.20)-.47*ease((t-.46)/.16)+.47*ease((t-.65)/.16);
      c.save(); c.translate(1.6*Math.sin(33*t)*hit,0);
      for(let i=0;i<5;i++){const x=-4+i*3.6; panel(c,[x,10,x,-8,x+1.6,-12,x+3.4,-8,x+3.4,10],i%2?'#947754':'#735e48');}
      thread(c,-5,-4,5,-4,14,-4,iron,2); thread(c,-5,6,5,6,14,6,iron,2); c.restore();
      c.translate(-7+10*hit,0);
      panel(c,[-16,-2,2,-2,5,1,2,4,-16,4],wood);
      panel(c,[-2,-3,2,-3,6,0,5,3,2,5,-2,4],'#b6b8ac');
      thread(c,-12,-1,-10,-10,-8,-14,'#c6aa83',1.4); break;
    }
    case 'raided': case 'secure': chest(c,t,art.beat==='secure'); break;
    case 'wave': {
      const wave=f.harborWave??{current:1,total:1}, rise=ease(t/.40), fold=Math.sin(12*t)*1.4;
      c.translate(art.bearing ? 0 : -15,8-13*rise);
      thread(c,-10,15,-10,-2,-10,-17,ink,4); thread(c,-10,15,-10,-2,-10,-17,brass,1.9);
      panel(c,[-13,-16,-10,-22,-7,-16],bone);
      const reach=5+21*rise;
      panel(c,[-9,-15,reach-12,-16+fold,reach-9,-14+fold,reach-13,-8,reach-9,-2,reach-17,-4,reach-19,0,-9,-2], '#934939');
      const slots=Math.max(1,Math.min(8,wave.total)), count=Math.ceil(slots*wave.current/Math.max(1,wave.total));
      const width=Math.max(1,reach-10), pitch=width/slots;
      for(let i=0;i<slots;i++){
        const x=-8+(i+.5)*pitch, half=Math.min(2.1,pitch*.39);
        panel(c,[x-half,-12,x+half,-12,x+half,-8,x,-5.7,x-half,-8],i<count?edge:'#68413a',i<count?'#573f30':'#bd8970',.65);
      }
      break;
    }
    case 'stores': {
      for(let i=0;i<4;i++){c.save();c.translate(1.8*i,-7+3.7*i+move*(i===0?4:1));c.rotate(-.20+i*.07+move*.07*i);
        thread(c,-16,0,-3,0,10,0,wood,3.6); panel(c,[9,-2.5,15,0,9,2.5],'#a8b3a9');c.restore();}
      thread(c,-4,-9,-7,0,-3-4*move,7,brass,2);
      for(let i=0;i<3;i++) fire(c,-10+5*i,1+i%2,open*(9+3*i)*(1-.5*move),t+i*.17); break;
    }
    case 'ledger': {
      const leaf=14*Math.cos(Math.PI*move), lift=4*Math.sin(Math.PI*move);
      panel(c,[-15,-7,-3,-10,1,-7,1,10,-15,9],'#684f40');
      panel(c,[-13,-6,-4,-8,0,-6,0,8,-13,6],paper);
      for(let i=0;i<4;i++)thread(c,-11,-4+i*2.5,-6,-5+i*2.5,-3,-5+i*2.5,'#88745f',.85);
      panel(c,[0,-7,leaf,-9-lift,leaf,7-lift,0,9],move>.5?'#825b43':'#d8be91');
      if (move>.5) thread(c,leaf+1,-7-lift,leaf+1,0,leaf+1,5-lift,brass,.9);
      thread(c,1,-7,1,0,1,8,brass,1.2);
      if(move>.1){c.save();c.globalAlpha*=move;panel(c,[-12,-1,-5,-1,-5,3,-12,3],brass);oval(c,-7,1,1,1,ink);c.restore();}
      break;
    }
    case 'crypt': {
      panel(c,[-14,10,-14,-4,-11,-11,-4,-15,4,-15,11,-11,14,-4,14,10],'#66706a');
      panel(c,[-9,9,-9,-4,-5,-10,0,-12,6,-9,9,-4,9,9],'#242d30');
      for(let i=0;i<3;i++) {const x=-5+5*i;thread(c,x,7,x,-2,x,-7,'#9bdaca',1.7);}
      c.save();c.beginPath();c.rect(-11,-12,22,22);c.clip();
      const y=-30+24*move;
      panel(c,[-9,y,-4,y-5,4,y-5,9,y,9,y+17,-9,y+17],'#808b85');
      thread(c,-6,y+4,0,y+2,7,y+4,'#a9b5a9',1.4);c.restore();
      thread(c,-16,10,0,11,16,10,'#b1b8a8',2.3); break;
    }
    case 'convoy': cartWheel(c,t); break;
    case 'furnace': {
      panel(c,[-14,9,-12,-3,-8,-10,-6,-10,-6,-16,4,-16,4,-10,9,-8,13,0,14,9],'#66594f');
      panel(c,[-9,7,-9,0,-5,-5,4,-5,9,0,9,7],ink);
      for(let i=0;i<3;i++) fire(c,-5+5*i,5,9*(1-move),t+i);
      for(let i=0;i<3;i++)thread(c,-5+5*i,6,-5+5*i,0,-5+5*i,-3,iron,1.2);
      for(let i=0;i<4;i++){const u=(t*1.7+i/4)%1;
        c.save();c.globalAlpha*=move*Math.sin(Math.PI*u)*.85;
        oval(c,-2+u*(4+i)+2*Math.sin(u*4+i),-16-11*u,1.4+u*3,1.2+u*2.7,'#d5ded2');c.restore();}
      break;
    }
    case 'tithe': {
      for(const side of [-1,1]) {
        const x=side*(1+6*move), y=4-5*move;
        thread(c,side*17,7,side*13,-7,x,y,'#493e32',5);
        thread(c,side*17,7,side*13,-7,x,y,'#a58a62',2.7);
        thread(c,side*13,0,side*12,6,side*9,8,'#c3a478',1.35);
        thread(c,side*13,0,side*14,-6,side*18,-8,'#b0bd81',1.4);
        oval(c,side*18,-8,3.7,1.5,'#9eae73',-side*.5);
        oval(c,x,y,1.25,2.4,'#e3cc91',side*.5);
      }
      c.save();c.translate(move*2,8*move);c.rotate(move*.9);
      for(let i=0;i<3;i++)thread(c,-3+i*2,0,-1+i*2,4,-3+i*2,6,brass,1.4);c.restore();break;
    }
    case 'brood': {
      for(const side of [-1,1]) {
        c.save();c.translate(side*4*move,3*move);c.rotate(side*.25*move);
        panel(c,[0,-11,side*8,-10,side*13,-3,side*11,7,side*5,11,0,10,side*2,4,0,0,side*2,-5],'#c1803b');
        panel(c,[side*3,-7,side*8,-6,side*10,-2,side*6,1,side*3,-1],'#f6c265');
        panel(c,[side*3,3,side*7,1,side*10,3,side*7,7,side*3,8],'#815039');c.restore();
      }
      for(let i=0;i<3;i++){const u=(t*2+i/3)%1;c.save();c.globalAlpha*=move*Math.sin(u*Math.PI);
        oval(c,-3+i*3,7+9*u,1.3,2.4,'#ffcf73');c.restore();}break;
    }
    case 'feast': {
      for(const x of [-13,13]) { thread(c,x,10,x,-2,x,-6,wood,2.7);thread(c,x-3,-9,x,-2,x+3,-9,brass,1.5); }
      c.save();c.translate(3*move,5*move);c.rotate(.46*move); thread(c,-18,-7,0,-7,17,-7,bone,2);
      oval(c,0,-7,8.6,5.8,'#925339',.18);
      for(let i=0;i<3;i++)thread(c,-5+4*i,-10,-4+4*i,-8,-3+4*i,-6,'#d79c69',1.1);
      c.restore();
      for(let i=0;i<2;i++){c.save();c.translate(3+i*3+move*(5+i*3),-6+move*(14-i*2));c.rotate(move*(1+i*.7));
        thread(c,-3,0,0,0,3,0,bone,1.9);oval(c,-3,-.5,1.4,1.5,bone);oval(c,3,.5,1.4,1.4,bone);c.restore();}break;
    }
  }
  c.restore();
}
