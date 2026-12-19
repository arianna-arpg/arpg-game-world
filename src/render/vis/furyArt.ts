import type { FuryForm, FuryMaterial, FuryProfile } from '../../data/furyArt';
import type { EffectVoiceFlash } from './effectVoice';
import { type Brush, arc, bone, brass, cos, dusk, ember, fly, frond, glint, oval, pale, panel, pearl, pi, pose, ramp, sides, silver, sin, tau, thread, wine } from './callingBrush';

// Two beats on the flanks. The red-hot seam is shared by every berserk
// transition. Each creature's anatomy opens along it and sheds material.
const red='#ff3824', coal='#562329', marrow='#ffd79a';
export function hot(c:Brush,x:number,y:number,r:number,color:string) {
  if(r<.2)return;
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color+'da');g.addColorStop(1,color+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
function spike(c:Brush,x:number,y:number,a:number,len:number,w:number,col:string){
  pose(c,x,y,a);
  panel(c,[0,-w,len,0,1,w,-w*.52,0],col,dusk,1.3);
  panel(c,[0,-w,len,0,w*.35,0,-w*.52,0],pale,pale,.35);
  c.restore();
}
function band(c:Brush,x:number,y:number,m:number,n:number,a:number,b:number,color:string,w=2){
  thread(c,x,y,m,n,a,b,dusk,w+2);thread(c,x,y,m,n,a,b,color,w);
}
function fork(c:Brush,x:number,y:number,r:number,v:number,col:string){
  const list=[x,y,x+r*.5,y-3+v,x+r*.32,y+4+v,x+r,y];
  panel(c,[...list,x+r*.46,y+1+v,x+r*.72,y-6+v],col,dusk,1.25);
}
function plumes(c:Brush,t:number,col:string){
  for(let i=0;i<4;i++){
    const a=(t*2+i*.25)%1;
    const k=sin(pi*a);
    pose(c,i*5,1,1.07+.28*cos(t*25+i),k);
    frond(c,10+11*k,9,5*cos(20*t+i),col,marrow);
    hot(c,0,0,8,red);c.restore();
  }
}

// Local +x points back along the flank. Fan, flex and shed in that frame.
function unfold(c:Brush,form:FuryForm,t:number,k:number,col:string){
  const flex=sin(pi*k), breath=sin(t*16);
  switch(form){
    case 'crown':
      panel(c,[-2,0,2,12,7,6,13,19,17,7,25,12,22,0],brass,dusk,1.8);
      for(let j=0;j<3;j++)pearl(c,4+j*8,j===1?11:6,2.4,col);
      band(c,-1,1,10,0,22,2,bone,2);break;
    case 'tendril':
      for(let i=0;i<3;i++){
        const x=i*7,a=11*t+i*1.5,h=14+6*sin(a);
        band(c,x,0,x+15*cos(a),17,x+10+9*cos(a+1),h,col,3.2);
        pearl(c,x+10+9*cos(a+1),h,2.3,red);
      }break;
    case 'bone':
      for(let j=0;j<3;j++){
        pose(c,3+j*6,0,1.9-.68*j-.22*flex);
        const x=j===1?21:14;
        band(c,0,0,8,1,x,0,bone,4);
        for(const s of sides){oval(c,x,s*2,3,3,dusk);oval(c,x,s*2,2.3,2.3,col);}
        c.restore();
      }break;
    case 'sinew':
      for(let i=0;i<4;i++){
        pose(c,i*5,3+i%2*4,-.35+i*.16);
        const r=6+sin(t*19+i);
        oval(c,0,0,r+1,r+1,dusk);oval(c,0,0,r,r,wine);
        thread(c,-4,0,-3,6,4,3,col,2.2);c.restore();
      }break;
    case 'plate':
      for(let i=2;i>=0;i--){
        pose(c,i*7,i*2,.15+.17*i+.23*flex);
        panel(c,[-5,-3,9,-4,12,6,4,12,-4,7],col,dusk,2);
        thread(c,-3,6,6,3,11,5,pale,1.6);pearl(c,1,3,1.4,brass);c.restore();
      }break;
    case 'fin':
      panel(c,[-5,0,3,12,12,9,22,17,26,0],col);
      for(let j=0;j<3;j++)band(c,j*6-2,0,j*7,8,6+j*9,14+j*2,j===1?pale:silver,1.7);
      break;
    case 'rib':
      for(let i=0;i<4;i++){
        const x=i*6;
        band(c,x,-1,x+13,11,x+1,18-2*i,bone,3);
        oval(c,x+1,18-2*i,2,2,col);
      }break;
    case 'shard': case 'blade':
      for(let i=0;i<3;i++){
        const ice=form==='shard';
        spike(c,i*7,0,(ice?2:1.05)-i*(ice ? .6 : .27),i===1?24:16,ice?5:3,col);
        if(!ice)band(c,i*7-4,4,i*7,2,i*7+4,0,brass,2);
      }break;
    case 'fist':
      pose(c,6+8*flex,6,.2+flex*.22);
      panel(c,[-10,-5,10,-5,12,4,6,10,-8,8,-13,0],col,dusk,2);
      for(let j=-1;j<3;j++){
        const x=j*5-3;
        oval(c,x,7,3.5,5,dusk);oval(c,x,7,2.65,4,col);
        thread(c,x-1,9,x,10,x+1,9,bone,1.4);
      }
      band(c,-11,0,-8,5,-3,3,brass,4);c.restore();break;
    case 'cap':
      for(let j=0;j<3;j++){
        pose(c,2+j*7,0,(1-j)*.48+.1*breath);
        const h=j===1?16:9;
        band(c,0,0,0,h*.5,0,h,bone,3);
        oval(c,0,h,8,4,dusk);oval(c,0,h,7,3,col);
        arc(c,0,h,6.5,4,0,pi,bone,1.5);
        for(const s of sides)oval(c,s*3,h+1,1.25,1,pale);c.restore();
      }break;
    case 'tusk':
      panel(c,[10,-2,7,7,-3,13,-16,11,-22,6,-4,7,-2,-1],bone,dusk,1.8);
      thread(c,7,3,0,15,-17,9,col,2);spike(c,13,0,1.95,11,3,col);break;
    case 'briar': case 'branch': case 'wicker':
      for(let j=0;j<3;j++){
        pose(c,j*7,0,(j-1)*-.41+.22*breath);
        const y=j===1?21:13;
        band(c,0,0,7,y*.7,2,y,form==='wicker'?brass:col,3);
        if(form==='branch'){
          band(c,4,7,1,10,-4,12,col,2);band(c,3,y-6,7,y-3,9,y,col,1.8);
        }else if(form==='briar'){
          for(const s of sides)spike(c,4,7,1.5+s,8,2.5,bone);
        }else for(const s of sides)thread(c,-1,6,3,9+3*s,8,12,bone,1.7);
        c.restore();
      }break;
    case 'banner':
      pose(c,5,0,.35+.15*breath);
      band(c,0,0,0,11,0,22,brass,2);
      panel(c,[0,19,10,21,23,17+breath*3,16,12,22,6+breath*3,8,8,0,6],wine);
      thread(c,1,17,8,20,17,16+breath*3,col,2);glint(c,6,12,4.5);c.restore();break;
    case 'wing':
      panel(c,[0,-1,7,12,15,21,33,22,25,15,27,10,20,10,17,2],wine,dusk,2);
      for(let i=0;i<3;i++)thread(c,2,0,14,18,21+5*i,9+6*i,col,2);
      spike(c,13,16,.86,9,2,bone);break;
    case 'jaw':
      pose(c,18,2,-.29-.26*breath);
      panel(c,[-3,-2,-22,0,-30,6,-17,9,2,6],wine,dusk,2);
      for(let j=0;j<4;j++)spike(c,-4-j*6,5,1.8,j===3?11:6,2.7,bone);
      thread(c,-22,2,-11,6,-4,3,col,2);c.restore();break;
    case 'flame': plumes(c,t,col);break;
    case 'bolt':
      for(let i=0;i<2;i++){
        pose(c,5+i*9,0,i?1:2);fork(c,0,0,22,3*sin(34*t+i),col);
        glint(c,21,0,4);c.restore();
      }break;
    case 'prism':
      for(let i=0;i<3;i++){
        pose(c,i*9,7+(i%2)*7+2*sin(t*14+i),i*.42-.38);
        panel(c,[-5,0,0,9,5,0,0,-9],col);panel(c,[-5,0,0,9,0,-6],pale,silver,.65);c.restore();
      }break;
    case 'stone':
      for(let i=0;i<4;i++){
        pose(c,6*i,6+5*sin(i*1.2+t*4),.65*i+t);
        panel(c,[-5,-6,4,-5,7,0,4,6,-5,6,-7,0],col);
        panel(c,[-5,-5,4,-5,7,0,-6,0],'#6e5344');c.restore();
      }break;
    case 'claw':
      for(let j=0;j<3;j++){
        const x=j*6;
        panel(c,[x+6,-1,x+1,10,x-11,19-j*2,x-4,6,x,-2],col);
        thread(c,x+4,1,x,11,x-9,17-j*2,pale,1.5);
      }break;
    case 'chain':
      for(let j=0;j<5;j++){
        pose(c,j*5,4+j*2+sin(12*t+j)*3,j*.3);
        for(const w of [4,2])arc(c,0,0,5,j%2?2:3,0,tau,w===4?dusk:col,w);c.restore();
      }break;
    case 'crook':
      band(c,5,0,3,7,5,14,brass,4);
      for(const w of [6,3])arc(c,11,14,6,6,-.8,pi,w===6?dusk:col,w);glint(c,14,8,6);break;
    case 'hoof':
      for(const w of [8,5])arc(c,9,9,9,9,-.58,pi+.58,w===8?dusk:col,w);
      for(let j=0;j<3;j++)oval(c,9+9*cos(pi*j/2),9+9*sin(pi*j/2),1.4,1.4,dusk);break;
    case 'horn':
      panel(c,[-5,0,3,12,15,20,29,17,21,13,15,7,12,0],bone,dusk,2);
      for(let j=0;j<3;j++)thread(c,j*6,3+j*4,j*6+6,4+j*4,11+j*4,1+j*5,col,2.5);break;
    case 'shell':
      for(let j=2;j>=0;j--){
        pose(c,j*6,2+j*2,j*.26);
        panel(c,[0,-3,-5,11,10,17,10,8,7,-3],col);
        thread(c,-3,10,4,6,8,8,brass,2);c.restore();
      }break;
    case 'linen':
      for(let j=0;j<3;j++){
        const x=j*6,y=4*sin(t*14+j);
        panel(c,[x,0,x+5,0,x+8+y,9,x+16,14+y,x+12,19+y,x+2+y,12],j===1?col:bone);
      }break;
    case 'coil': case 'curl':
      for(const w of [8,5]){
        const wool=form==='curl';
        const ink=w===8?dusk:wool?bone:col;
        arc(c,10,9,10,9,pi*.85,pi*2.87,ink,w);arc(c,10,9,5,4,pi*.8,2.4*pi,ink,w);
        if(wool)for(let j=0;j<4;j++)oval(c,8*j,6+4*sin(j),4,4,ink);
      }
      if(form==='coil'){oval(c,14,13,6,4,col);pearl(c,15,13,1.5,wine);}
      break;
    case 'feather':
      for(let j=0;j<5;j++){
        pose(c,j*4,0,2-.37*j);
        frond(c,20-j,6,2,col,bone);c.restore();
      }break;
    case 'kiln':
      panel(c,[-5,0,3,12,14,12,24,0],coal,dusk,2);
      oval(c,9,12,7,3,ember);hot(c,9,12,10,red);
      for(let j=0;j<3;j++)thread(c,3+j*5,11,10,5,4+6*j,0,col,2);
      pose(c,5,10);c.scale(.5,.6);plumes(c,t,col);c.restore();break;
    case 'pincer':
      for(const s of sides){
        pose(c,10,0,s*(.4+.3*breath));c.scale(s,1);
        panel(c,[-2,-2,9,7,10,15,2,20,4,11,-1,7],col,dusk,2);
        thread(c,4,4,9,10,7,15,bone,2);c.restore();
      }break;
  }
}

function debris(c:Brush,mat:FuryMaterial,j:number,t:number,col:string){
  switch(mat){
    case 'ash': case 'steam':
      oval(c,0,0,4,5,mat==='ash'?'#b49d96':silver);
      oval(c,3,1,3,4,mat==='ash'?'#645263':pale);break;
    case 'snow':
      for(let i=0;i<3;i++){c.rotate(pi/3);thread(c,-4,0,0,0,4,0,pale,1.4);}break;
    case 'eyes':
      oval(c,0,0,6,4,dusk);oval(c,0,0,5,3,pale);oval(c,sin(t*13),0,1.8,3,wine);break;
    case 'foam': case 'spore': case 'acid': case 'venom':
      pearl(c,0,0,2+j%3,mat==='foam'?silver:mat==='venom'?'#8ede50':col);
      if(mat==='acid'||mat==='venom')oval(c,-5,1,1.5,1.5,'#caff61');break;
    case 'sand': case 'seed': case 'mud':
      for(let i=0;i<3;i++)oval(c,i*3,3*sin(i*2),mat==='sand'?1.4:2,mat==='mud'?3:1.2,mat==='mud'?'#b57742':bone);break;
    case 'coin':
      oval(c,0,0,4,3,brass);arc(c,0,0,3,2,0,tau,bone,1);break;
    case 'cinder': case 'lava': case 'blood':
      hot(c,0,0,6,red);
      frond(c,9,5,1,mat==='blood'?wine:ember,mat==='blood'?red:bone);
      if(mat==='lava')panel(c,[-4,-2,0,-3,3,3,-3,4],coal,ember);break;
    case 'ghost':
      thread(c,-10,0,0,-5,1,0,silver,1.6);hot(c,0,0,6,col);glint(c,0,0,4);break;
    case 'moss': case 'leaf':
      frond(c,11,7,2,mat==='moss'?'#74b749':col,bone);break;
    case 'rift': case 'rune':
      panel(c,[-5,0,0,-6,5,0,0,6],dusk,col,1.6);glint(c,0,0,3);
      if(mat==='rune')thread(c,0,-8,0,0,0,8,bone,1);break;
    case 'moon':arc(c,0,0,4,4,0,pi*1.5,bone,2);break;
    case 'scale':panel(c,[-4,0,1,-4,5,0,2,5],col);break;
    case 'star':hot(c,0,0,8,col);glint(c,0,0,6);break;
    case 'bolt':fork(c,-7,0,14,0,col);break;
    case 'flies':c.scale(.64,.64);fly(c,0,0,0,t);break;
    case 'shale':panel(c,[-5,0,0,-4,5,-1,2,5,-3,3],'#72615b',col);break;
  }
}

export function paintFury(c:Brush,f:EffectVoiceFlash,t:number,p:FuryProfile) {
  const rise=ramp(t,0,.18),fade=ramp(t,.68,1);
  if(!rise||fade>=1)return;
  const r=f.radius,scale=Math.max(.72,Math.min(1.95,r/21));
  // Release the silhouette into the shoulders as fragments drift clear.
  pose(c,f.pos.x,f.pos.y,(f.facing??pi)+pi,rise*(1-fade));
  c.lineJoin=c.lineCap='round';
  for(const side of sides){
    const lift=ramp(t,.04,.31),peak=sin(lift*pi),settle=ramp(t,.48,.91);
    const spread=.28+.72*lift-.6*settle+.1*peak;
    pose(c,0,0);c.scale(1,side);
    const y=r*(.61+.13*spread);
    // A common hot seam on each flank. No radius or danger ring.
    hot(c,-r*.16,y,scale*16,red);
    thread(c,-r*.69,r*.53,0,r*(1+.2*peak),r*.68,r*.58,coal,6*scale);
    thread(c,-r*.69,r*.53,0,r*(1+.2*peak),r*.68,r*.58,red,4*scale);
    thread(c,-r*.56,r*.61,0,r*(.91+.2*peak),r*.43,r*.7,marrow,1.8*scale);
    pose(c,-r*.16,y,-.18-.12*settle,1-ramp(t,.59,.88));
    c.scale(scale*(.7+.3*spread),scale*spread);
    unfold(c,p.form,t,lift,p.light);c.restore();
    for(let j=0;j<5;j++){
      const v=ramp(t,.13+.056*j,.66+.078*j),h=sin(pi*v);
      if(h<.02)continue;
      const x=r*.34+scale*((j-2)*6+v*(13+j*3)),dy=scale*(9+v*(j%2?12:19)+6*h);
      pose(c,x,y+dy,side*(j*.8+3*v),h);
      const k=scale*(.51+.39*h);c.scale(k,k);
      debris(c,p.material,j,t,p.light);c.restore();
    }
    c.restore();
  }
  c.restore();
}
