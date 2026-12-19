import { type Brush, pose, arc, pale, pi, tau, sides, sin, cos, ramp } from './keeperBrush';
import { panel, thread, oval } from './odysseyBrush';
import { gold, line, night, gleam } from './waymarkBrush';
import { etchings, type Motion, type Illustration } from './ultimateIllustrations';

export interface UltimateIllustration {
  design: Illustration;
  art?: HTMLCanvasElement;
  quiet: boolean;
  fade: number;
}

const paths=new Map<string,Path2D>();
function emblem(c:Brush,key:Illustration[1],ink:string){
  const d=etchings[key];
  let path=paths.get(d);
  if(!path){path=new Path2D(d);paths.set(d,path);}
  oval(c,0,0,14,14,night);
  arc(c,0,0,13,13,0,tau,gold,1.4);
  arc(c,0,0,11,11,0,tau,ink,.7);
  c.strokeStyle=pale;c.lineWidth=1.65;c.stroke(path);
}

function accents(c:Brush,kind:Motion,t:number,ink:string,rise:number){
  // A 100-unit square keeps the markings legible across the six cuts.
  // All paths use the pane clock, including during a time hold.
  const beat=sin(pi*t);
  for(const side of sides){
    pose(c,0,0);c.scale(side,1);
    switch(kind){
      case 'wings': case 'antlers': case 'bough': {
        const leaf=kind==='bough',wing=kind==='wings';
        const x=42+14*rise;
        thread(c,29,36,x+6,19,x,-43,ink,3);
        for(let i=0;i<6;i++){
          const h=32-11*i,dx=46+rise*(i-2)*2;
          const len=(9+2*i)*rise;
          pose(c,dx,h,.23*sin(t*4+i*.5));
          if(wing){
            panel(c,[-8,4,len,-len-6,len*.45,-1,-5,9],i%2?ink:night,pale,1.15);
            line(c,-6,4,len*.65,-len*.7,gold,.9);
          }else if(leaf){
            oval(c,3,-4,len*.69,4,i%2?'#87b861':ink,-.65);
            line(c,-4,1,len*.64,-10,pale,.9);
          }else{
            panel(c,[-4,4,3,-6,len*.8,-23,7,-5,15,-10,5,1],ink,pale,1.15);
          }
          c.restore();
        }
        break;
      }
      case 'forks': case 'cracks': case 'cuts': {
        const bolt=kind==='forks';
        for(let i=0;i<3;i++){
          const h=-40+i*30,dx=45+(kind==='cuts'?4:10)*rise;
          pose(c,dx,h,-.4+i*.2);
          if(kind==='cuts'){
            const k=sin(pi*ramp(t,.08*i,.68+.1*i));
            c.translate(5*k,-5*k);
            panel(c,[-28,30,-8,2,21,-32,1,0],ink,pale,1+k);
            if(k>0)gleam(c,17*k,-26*k,3*k,pale);
          }else{
            panel(c,[11,-24,-8,0,0,0,-14,22,9,-5,1,-4],bolt?pale:night,ink,1.4);
            line(c,3,-6,18,-4,ink,1.4);line(c,18,-4,21,4,pale,1);
          }
          c.restore();
        }
        break;
      }
      case 'well':case 'vortex':case 'sound':case 'clock':case 'aegis': {
        for(let i=0;i<3;i++){
          const phase=(t*1.5+i/3)%1;
          const a=(kind==='well'?1-phase:phase);
          const r=kind==='clock'?58+i*4:44+24*a;
          pose(c,0,0,kind==='vortex'?side*t*3.8:0,kind==='clock'?.65:sin(phase*pi));
          arc(c,0,0,r,kind==='sound'?r*.75:r,-1.37,1.37,ink,3.1);
          arc(c,0,0,r-1,kind==='sound'?r*.75-1:r-1,-1.32,1.32,pale,1);
          c.restore();
        }
        if(kind==='clock'||kind==='aegis'){
          for(let i=-6;i<=6;i++){
            pose(c,0,0,i*.2);
            line(c,51,0,i%3?57:62,0,i%3?ink:gold,2);c.restore();
          }
          pose(c,0,0,kind==='clock'?-1.3+t*2.7:0);
          panel(c,[43,-3,70,0,43,3],ink,pale);c.restore();
        }
        break;
      }
      case 'spires':case 'wall':case 'mandible': {
        for(let j=0;j<4;j++){
          const y=38-j*20;
          pose(c,40+j*3,y+12*(1-rise),j*.13);
          if(kind==='wall'){
            panel(c,[-7,-9,12,-9,14,8,-7,8],night,ink,1.8);
            line(c,-6,-6,9,-6,pale,1.2);
          }else if(kind==='spires'){
            panel(c,[-9,12,16,-36,11,8],ink,pale);
            panel(c,[0,10,16,-36,6,6],night,ink);
          }else panel(c,[-9,-10,19,-15,21,-5,10,11,9,-1,-8,5],night,ink,2);
          c.restore();
        }
        break;
      }
      case 'volley':case 'arrows':case 'charge':case 'beam': {
        for(let j=0;j<4;j++){
          const travel=(t*1.5+j*.34)%1;
          const falling=kind==='volley';
          const a=falling?1.72:kind==='charge'?-.55:0;
          pose(c,falling?56:46,(j-1.5)*16,a,sin(pi*travel));
          c.translate(falling?54*travel-21:25*travel-9,0);
          line(c,-44,0,0,0,ink,3.7);line(c,-31,0,4,0,pale,1.3);
          if(kind==='beam')gleam(c,2,0,7,pale);
          else panel(c,[-4,-5,12,0,-4,5,-1,0],ink,pale);
          c.restore();
        }
        break;
      }
      case 'souls':case 'flames':case 'stars':{
        for(let j=0;j<7;j++){
          const p=(t+j*.284)%1,x=45+sin(p*6+j)*13,y=51-107*p;
          pose(c,x,y,.32*sin(p*8),sin(p*pi));
          if(kind==='stars')gleam(c,0,0,5+2*sin(j),pale);
          else if(kind==='flames'){
            panel(c,[-7,8,-4,-10,0,-3,5,-27,8,5,0,13],ink,'#ffcf80',1);
            oval(c,0,5,3,7,pale);
          }else{
            thread(c,-1,23,11,13,0,0,ink,2.3);
            oval(c,0,0,4,6,ink);oval(c,0,0,2,3,pale);
          }
          c.restore();
        }
        break;
      }
      case 'strings':case 'chains':{
        for(let j=0;j<2;j++){
          pose(c,48+j*8,0,.16*cos(5*t+j));
          if(kind==='strings'){
            line(c,0,-74,0,51,ink,1.6);gleam(c,0,43-65*t,4,pale);
            panel(c,[0,33,4,41,0,52,-4,41],night,ink,1.6);
          }else for(let i=-4;i<=4;i++)arc(c,0,i*13+6*beat,i%2?4:2,8,0,tau,i%2?gold:ink,2.2);
          c.restore();
        }
        break;
      }
      case 'cards':case 'pages':case 'standard': {
        for(let j=0;j<3;j++){
          pose(c,34+4*j,22-j*23,(-.7+.55*j)*rise);
          if(kind==='standard'){
            const flutter=5*sin(10*t-j);
            const length=17+12*rise;
            panel(c,[0,-11,length,-12+flutter,length-8,flutter,length,9+flutter,0,12],ink,gold,1.4);
            line(c,2,1,length-10,flutter,night,1.6);
            line(c,8,-15,8,15,gold,2);
            gleam(c,8,-15,3,pale);
          }else{
            panel(c,[0,-17,23,-17,23,16,0,16],night,ink,1.7);
            if(kind==='cards')panel(c,[12,-9,18,0,12,9,6,0],ink,pale);
            else for(let i=-2;i<=2;i++)line(c,5,i*5,16-i,i*5,i?gold:pale,1.2);
          }
          c.restore();
        }
        break;
      }
      case 'sun':
        for(let i=-7;i<=7;i++){
          pose(c,0,0,i*.18+.03*beat);
          panel(c,[42,-3,55+(i%2?6:19)*rise,0,42,3],ink,pale,.85);
          c.restore();
        }
        break;
    }
    c.restore();
  }
}

// The painter receives the cut's own unmirrored centre. It inherits the
// slide / drop / clipping of that style without flipping the illustration.
export function drawUltimatePanel(c:Brush,v:UltimateIllustration,t:number,env:number,
    tint:string,hostile:boolean,x:number,y:number,size:number){
  const [motion,key]=v.design;
  const k=v.quiet?.6:t;
  const rise=ramp(k,0,.31);
  const ink=hostile?'#ff897b':tint;
  const scale=size/100*(.86+.14*rise);
  pose(c,x,y);
  c.globalAlpha=env;
  c.lineJoin=c.lineCap='round';
  c.scale(scale,scale);
  const glow=c.createRadialGradient(0,0,18,0,0,76);
  glow.addColorStop(0,tint);glow.addColorStop(1,'rgba(7,9,18,0)');
  c.fillStyle=glow;c.fillRect(-76,-76,152,152);
  accents(c,motion,k,ink,rise);
  // Faceted frame, inset painting and an angled glint passing over the glass.
  const field=[-46,-32,-29,-46,27,-46,46,-33,46,28,25,46,-27,46,-46,31];
  panel(c,field,night,night,8);
  panel(c,field,night,ink,3.3);
  c.save();c.beginPath();
  for(let i=0;i<field.length;i+=2)c.lineTo(field[i],field[i+1]);
  c.closePath();c.clip();
  if(v.art){
    c.globalAlpha=env*v.fade;
    const half=48+3*(1-rise);
    c.drawImage(v.art,-half,-half,2*half,2*half);
    if(!v.quiet&&k<.68){
      const x=210*k-68;
      const glint=c.createLinearGradient(x-16,0,x+16,10);
      glint.addColorStop(0,'rgba(255,249,208,0)');
      glint.addColorStop(.47,'rgba(255,249,208,.24)');
      glint.addColorStop(1,'rgba(255,249,208,0)');
      c.fillStyle=glint;c.fillRect(-50,-50,100,100);
    }
  }
  c.restore();
  // The engraving remains available offline while a painting decodes.
  pose(c,0,-46*v.fade);
  c.scale(2-v.fade,2-v.fade);
  emblem(c,key,ink);c.restore();
  for(const s of sides){
    pose(c,0,0);c.scale(s,1);
    line(c,14,-46,28,-46,gold,1.6);line(c,28,-46,46,-32,pale,1.2);
    line(c,46,30,26,46,gold,1.5);
    line(c,26,46,6,46,ink,1.4);
    if(hostile)panel(c,[5,45,22,45,6,60],ink,'#ffc6a8',1);
    else gleam(c,27,46,2.4+sin(k*pi*2),pale);
    c.restore();
  }
  c.restore();
}
