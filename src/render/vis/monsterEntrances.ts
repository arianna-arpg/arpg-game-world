import { BURROW_SURFACES, type BurrowSurface, type BurrowBeat, type EntryArt, type MonsterEntrance } from '../../data/monsterEntrances';
import type { EffectVoiceFlash } from './effectVoice';
import { ease, oval, panel, thread } from './odysseyBrush';

type Pen = CanvasRenderingContext2D;
const tau=Math.PI*2, ink='#20191e', bone='#ffedc2';
const ramp=(t:number,from:number,to:number)=>ease((t-from)/(to-from));
const bell=(t:number)=>Math.sin(Math.PI*Math.min(1,Math.max(0,t)));

function arc(c:Pen,x:number,y:number,r:number,start:number,end:number,color:string,width:number) {
  c.beginPath();c.arc(x,y,r,start,end);
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}

// A cross section through a patch. Positive y points into the broken face.
// The warning and release reuse the same lips, so the seam survives impact.
function bank(c:Pen,surface:BurrowSurface,h:number,step:number) {
  const {ground,bank,light}=BURROW_SURFACES[surface];
  const tilt=(step%3-1)*.22;
  c.save();c.rotate(tilt);
  switch(surface){
    case 'dune':
      for(let i=0;i<3;i++){
        const y=2+i*3;
        thread(c,-8+i,y,0,y-6-h,8-i,y-1,ground,2.9);
        thread(c,-8+i,y-1,1,y-7-h,7-i,y-2,i?bank:light,1.35);
      }
      for(let i=0;i<4;i++)oval(c,-5+3*i,-5-h*(1+i%2),.8,.7,light);
      break;
    case 'mire':
      for(const j of [-1,0,1]){
        const x=j*5,y=3-(1-Math.abs(j)*.6)*h;
        oval(c,x,y,5,4,ground);
        oval(c,x,y-1,3.4,2.5,bank);
        oval(c,x-1,y-2,1.35,.65,light);
      }
      oval(c,4,-4-2*h,1.6,2.5,bank,.35);
      break;
    case 'peat':
      for(const j of [-1,1]){
        const r=j<0?4.5:3, y=1-h*(j<0?1:1.65);
        oval(c,j*3,y,r,r,ground);
        arc(c,j*3,y,r-.6,-2.9,1.25,bank,1.7);
        arc(c,j*3,y,r-1.2,-2.5,-1.5,light,1);
        oval(c,j*6,-5-h*2,.95,1.45,light);
      }
      break;
    case 'reed':
      for(const j of [-1,0,1]){
        const x=(6+h*.5)*j,y=-6-h+Math.abs(j)*5;
        panel(c,[j*2-2,5,x,y,j*2+2,4],bank,ground,.9);
        thread(c,j*2,4,j*4,1,x,y,light,.75);
        if(!j)oval(c,0,y-2,1.65,3,'#c5975c');
      }
      break;
    case 'magma':
      panel(c,[-9,4,-5,-h,0,-4-h,8,-h*.55,9,4],ground,bank,1.2);
      thread(c,-6,4,0,3,-2,-h*.55,bank,3.5);
      thread(c,-2,-h*.55,1,-h*.4,5,-2-h,light,1.5);
      oval(c,2,-6-h*2,1.1,2,light,-.3);
      break;
    case 'powder':
      for(let j=-1;j<=1;j++){
        const y=2-h+Math.abs(j)*3;
        oval(c,5*j,y,5.4,4.6,ground);
        oval(c,5*j,y-2,5.4,4.6,bank);
        oval(c,5*j,y-4,4,2.7,light);
        oval(c,6*j,y-9-h*.46,1.4,1.5,light);
      }
      break;
    case 'glacier':
      for(const j of [-1,1]){
        const x=j*(6+h*.4),y=-4-h*(j<0?.55:1.4);
        panel(c,[-4,4,x,y,5,1],bank,ground,1);
        panel(c,[0,3,x,y,3,1],light,bank,.4);
      }
      break;
  }
  c.restore();
}

function underground(c:Pen,s:BurrowSurface,b:BurrowBeat,t:number,r:number) {
  const palette=BURROW_SURFACES[s];
  if(b==='trail'){
    c.globalAlpha*=bell(t);
    for(const side of [-1,1]){
      c.save();c.translate(-r*t,side*r*(.18+t*.65));c.rotate(side*2.15);
      c.scale(r/24,r/24);bank(c,s,4*bell(t),0);c.restore();
    }
    return;
  }
  const diving=b==='dive',warning=b==='rise',burst=b==='break';
  const lift=burst?1-ramp(t,.22,1):diving?bell(t):ease(t);
  const travel=burst?1-(1-t)**3:0;
  const count=diving?7:14;
  const fade=diving?bell(t):burst?1-ramp(t,.45,1):.72+.28*ease(t/.18);
  c.globalAlpha*=fade;
  if(warning){
    // The outer edge is the damage radius for the entire escape window.
    // A widening lit seam and converging teeth are driven by the same clock.
    oval(c,0,0,r,r,'rgba(56,16,13,.17)');
    arc(c,0,0,r-1.4,0,tau,ink,3);
    arc(c,0,0,r-1.3,0,tau,'#e68a56',1.45);
    for(const side of [-1,1]){
      const a=side<0?-Math.PI/2:Math.PI/2;
      arc(c,0,0,r-1.5,a,a+Math.PI*t,bone,2.5);
    }
  }
  const jaw=diving?r*(1-ease(t)):r*(.19+.25*lift+.52*travel);
  // Release the earth in pieces rather than leaving a second pit where
  // the live body has resurfaced. The opening stays inside the debris.
  const hole=burst?jaw*(1-ramp(t,0,.50)):jaw;
  c.save();c.globalAlpha*=.76;
  oval(c,0,1,hole,hole*.77,palette.ground);
  oval(c,0,0,hole*.79,hole*.6,ink);
  c.restore();
  for(let j=0;j<count;j++){
    const angle=tau*j/count;
    c.save();c.rotate(angle);
    if(warning&&j%2===0){
      const edge=r-5;
      panel(c,[-4,-edge,0,-edge+5+6*lift,4,-edge],bone,'#883a25',1);
      thread(c,0,-edge+10,4,-r*.55,0,-jaw,palette.ground,2.8);
      thread(c,0,-edge+10,4,-r*.55,0,-jaw,palette.light,1);
    }
    const size=(.55+.55*lift)*(1+Math.sin(j*23)*.12);
    c.translate(0,-jaw*(.97+.08*Math.sin(j*13))-(burst?bell(t)*12:0));
    c.rotate(burst?(j%2?1:-1)*travel*1.3:0);c.scale(size,size);
    bank(c,s,2+lift*(4+j%3),j);
    c.restore();
  }
  if(burst)arc(c,0,0,r-1,0,tau,palette.light,.2+1.8*(1-t));
}

// Summon artwork stays at the resolved foothold. The live creature, its
// health bar and its movement remain readable from the first active frame.
function hatch(c:Pen,form:EntryArt,t:number) {
  const open=ramp(t,.05,.58), fall=ramp(t,.44,1), pulse=bell(t);
  const ivory='#ffe1b0',wax='#e7ba6b', ember='#ff802d', blood='#c23649', silk='#edd3c6';
  const dark='#462432';
  const spray=(color:string,n:number,h:number)=>{
    for(let i=0;i<n;i++){
      const q=ramp(t,i%3*.06,.73+i%3*.12),a=i*2.4;
      const x=Math.cos(a)*(5+q*20),y=Math.sin(a)*q*15-h*bell(q);
      oval(c,x,y,1.55*bell(q),2.7*bell(q),color,a);
    }
  };
  const puddle=(body:string,glint:string)=>{
    const w=6+12*open+4*fall;
    oval(c,0,3,w,6,body);
    thread(c,-w,3,-3,11,w,4,glint,1.45);
    for(const j of [-1,1])oval(c,j*w,2+j*3,3*pulse,1.6*pulse,body);
  };
  const reed=(j:number)=>{
    for(const k of [0,1,2]){
      const x=j*(8+4*k),y=4-(11+9*(1-k%2))*open;
      panel(c,[j*12,6,x,y,j*16,5],'#788b43','#283d2b');
      thread(c,j*14,6,x,2,x,y,'#c8d469',.85);
    }
  };
  const wing=(j:number,color:string,web:string)=>{
    c.save();c.scale(j,1);c.rotate(.45-.82*open+.32*fall+.24*Math.sin(13*t));
    const d=18+10*open;
    c.beginPath();c.moveTo(2,2);c.quadraticCurveTo(9,-15,d,-9);
    c.quadraticCurveTo(d-6,-7,d-5,3);c.quadraticCurveTo(14,-1,11,7);
    c.quadraticCurveTo(8,2,2,4);c.fillStyle=color;c.fill();c.strokeStyle=ink;c.lineWidth=1.4;c.stroke();
    for(const [x,y] of [[2,3],[11,6],[d-5,2],[d,-9]])thread(c,10,-7,x-3,y-5,x,y,web,1);
    c.restore();
  };
  const crack=(x:number,y:number,j:number,pigment:string)=>{
    c.save();c.translate(x,y);c.scale(j,1);c.rotate(.75*open);
    c.beginPath();c.moveTo(0,-9);c.bezierCurveTo(13,-6,11,10,0,10);
    c.lineTo(3,3);c.lineTo(-1,0);c.lineTo(3,-4);c.closePath();
    c.fillStyle=pigment;c.fill();c.strokeStyle=dark;c.lineWidth=1.2;c.stroke();
    thread(c,3,-7,11,-1,5,5,ivory,1.35);c.restore();
  };
  switch(form){
    case 'silkPod':
      for(const j of [-1,1]){
        const x=j*(4+10*open);
        for(let k=0;k<3;k++)thread(c,x,5,0,-15+k*7,-x,k*2,silk,.9);
        crack(x,2,j,'#758f3f');
      }
      spray('#d0ed77',5,14);break;
    case 'spinneret':
      for(let i=0;i<9;i++){
        const a=tau*i/9,b=a+tau/9,r=6+16*open;
        thread(c,0,0,11*Math.cos(a),11*Math.sin(a),r*Math.cos(a),r*Math.sin(a),silk,.9);
        for(const q of [.54,.87])thread(c,r*q*Math.cos(a),r*q*Math.sin(a),
          r*q*.64*Math.cos((a+b)/2),r*q*.64*Math.sin((a+b)/2),
          r*q*Math.cos(b),r*q*Math.sin(b),q>.8?'#b39ba7':silk,1.1);
      }
      break;
    case 'ashJaw':
      for(const j of [-1,1]){
        c.save();c.scale(j,1);c.translate(5+6*open,4*fall);
        panel(c,[-3,7,7,3,9,-10,4,-4,1,-15,0,-3,-5,1],'#4d2528',ember);
        thread(c,-5,0,2,3,5,-7,'#ffd05d',1.7);c.restore();
      }
      spray(ember,7,22);break;
    case 'belfry':for(const j of [-1,1])wing(j,'#39293e','#b8a1c6');break;
    case 'redSail':
      for(const j of [-1,1])wing(j,'#8c1537','#fc8675');
      spray(blood,5,7);break;
    case 'gelDrop':
    case 'arcDrop':
    case 'peatDrop':{
      const arcane=form==='arcDrop',peat=form==='peatDrop';
      const body=arcane?'#3853a3':peat?'#636636':'#4b966c',edge=arcane?'#a4faff':peat?'#d1da77':'#c1ffad';
      puddle(body,edge);
      for(const j of [-1,1]){
        const x=j*(5+10*open),y=-pulse*(j===1?14:8);
        thread(c,0,2,x,-14*pulse,x,y,body,5*(1-fall)+.05);
        oval(c,x,y,6*pulse,7*pulse,body);oval(c,x-2,y-2,2*pulse,1.25*pulse,edge);
        if(peat){reed(j);oval(c,x-4*j,y-3,2.1*pulse,2.3*pulse,edge);}
        if(arcane){
          const k=3*Math.sin(12*t);
          panel(c,[x,y,j*5,-15+k,j*8,-6,0,-9,j*6,-12,j*3,-18+k],edge,'#569bee',.85);
        }
      }
      if(peat)spray(edge,5,15);
      break;
    }
    case 'skinPeel':
      for(const j of [-1,1])for(let i=0;i<3;i++){
        const x=j*(8+12*open),y=-9+6*i;
        thread(c,0,3,x,5+i*5,x,y,'#9a455a',3);
        thread(c,0,2,x,4+i*5,x,y,silk,1);
        oval(c,x,y,1.6,2.5,'#eb9595');
      }
      break;
    case 'clutch':
      for(let i=-1;i<=1;i++){
        const q=ramp(t,(i+1)*.11,.6+i*.12);
        c.save();c.translate(12*i,-9+8*Math.abs(i));c.scale(.68,.68);
        for(const j of [-1,1])crack(j*6*q,6*q,j,'#cd7371');
        c.restore();
      }
      spray('#efb69e',6,17);break;
    case 'placenta':
      for(let i=0;i<8;i++){
        c.save();c.rotate(i*tau/8);
        const x=7+14*open;
        thread(c,3,0,8,-8*open,x,1,blood,2.75);
        thread(c,3,0,8,-8*open,x,1,'#ff9890',.9);
        thread(c,x*.73,-2,x,1,x-1,6,'#ff9681',1);
        oval(c,x,1,2,2,'#ef8080');c.restore();
      }
      break;
    case 'umbilical':
      for(const j of [-1,1]){
        const y=j*(14*open-2);
        for(const [tone,width] of [[dark,7],['#dc7488',4],[silk,1.25]] as const)
          thread(c,19*j,6,j*23,-30*pulse,y,-3-8*open,tone,width);
        oval(c,y,-3-8*open,2.7,3,blood);
      }
      break;
    case 'tallow':
    case 'pouredWax':
    case 'crownWax':{
      puddle('#ad713b',bone);
      c.translate(0,-5);
      const n=form==='crownWax'?3:1;
      for(let i=0;i<n;i++){
        c.save();c.translate(n===1?0:(i-1)*12,3);
        c.rotate(form==='pouredWax'?-.38-1.18*open:n===1?0:(i-1)*.26);
        const h=(n>1&&i!==1?15:22)*(1-.77*ramp(t,.24,.95));
        panel(c,[-4,0,-3,-h,3,-h,4,0],wax);
        thread(c,-2,0,-2,-h,-3,-h,ivory,1.9);
        thread(c,0,-h,1,-h-3,0,-h-5,ink,1.6);
        oval(c,0,-h-7,3*(1-open),7*(1-open),ember,.16);
        c.restore();
      }
      if(form==='pouredWax')thread(c,-11,-5,-23,6,3,5,bone,3*pulse+.1);
      if(n===3)panel(c,[-17,-6,-10,0,0,-9,10,0,17,-6,13,6,-13,6],wax,bone,1.15);
      break;
    }
    case 'pinprick':
      oval(c,0,1,9*pulse,5*pulse,'#6d142b');
      for(let j=0;j<6;j++){
        const q=ramp(t,j%3*.05,.78+j%2*.2),h=bell(q),k=Math.cos(j*2.4);
        const x=k*(4+q*19),y=Math.sin(j*2.4)*q*10-h*(6+3*(j%4));
        thread(c,x*.6,y*.6,x*.83,y-2,x,y,blood,2.7*h+.1);
        oval(c,x,y,2.3*h,3.6*h,blood,k*.62);
        oval(c,x-.6,y-1,h,h,'#ffada1');
      }
      break;
    case 'screeFlake':
      for(let i=0;i<8;i++){
        c.save();c.rotate(i*2.4);c.translate(6+16*ramp(t,i*.04,.71+i*.03),0);c.rotate(t*2);
        panel(c,[-7,-2,3,-5,6,-1,4,4,-6,3],'#7c7273');
        panel(c,[-7,-2,3,-5,6,-1,-4,0],'#c4afa0','#554b4c',.75);c.restore();
      }
      break;
    case 'lament':
      for(const j of [-1,1]){
        for(let i=0;i<2;i++){
          const x=(10+7*i+7*open)*j;
          thread(c,x*.5,-14,x*1.4,-2,x*.58,11,i?'#776797':'#c4b6ee',1.6);
        }
      }
      oval(c,0,-2,9,7+7*open,'#baabd7');
      for(const j of [-1,1])oval(c,4*j,-6,1.8,3,ink,j*.5);
      oval(c,0,3,3,2+5*pulse,ink);break;
    case 'snareSet':
      for(const j of [-1,1]){
        c.save();c.scale(1,j);c.scale(1,.14+.86*open);
        arc(c,0,0,17,0,Math.PI,ink,5);
        arc(c,0,0,17,0,Math.PI,'#c59b70',2.5);
        for(let i=0;i<5;i++){
          c.save();c.rotate(Math.PI*(i-2)/5);panel(c,[-3,16,0,9,3,16],'#ead1ac');c.restore();
        }c.restore();
      }
      for(const x of [-17,17])oval(c,x,0,2.8,2.8,'#f1a247');break;
    case 'sarcophagus':
      for(const j of [-1,1]){
        c.save();c.scale(j,1);c.translate(10*open,3*fall);c.rotate(.45*open);
        panel(c,[0,-18,6,-18,11,-11,6,16,0,16,3,1,0,-5],'#b58453');
        for(let i=0;i<3;i++)thread(c,2,8*i-11,6,8*i-7,8,8*i-10,ivory,2);
        c.restore();
        thread(c,j*4,5,j*13,-23*pulse,j*21,3,ivory,1.8);
      }
      break;
    case 'sandGuard':
      for(const j of [-1,1]){
        c.save();c.scale(j,1);c.translate(15,8);c.scale(1,.05+.95*open);
        panel(c,[-3,0,-2,-23,3,-23,4,0],'#c38e55');
        for(const y of [0,-19,-23])panel(c,[-6,y,-5,y-3,6,y-3,6,y],wax);
        thread(c,0,-24,-4,-32,-15,-32,ivory,4);c.restore();
      }
      spray(wax,6,8);break;
    case 'lastGuard':
      c.save();c.translate(0,-5-13*open);
      for(const j of [-1,1])for(let i=0;i<4;i++){
        const x=j*(22-3*i)*open;
        panel(c,[j*3,0,x,-5+i*4,x*.65,i*4,j*4,6],i%2?'#429299':wax);
      }
      oval(c,0,0,6,6,'#fa882f');arc(c,0,0,6,0,tau,ivory,1.6);
      c.restore();spray(wax,5,6);break;
    case 'rooting':
      for(const j of [-1,1]){
        c.save();c.translate(j*(7+10*open),-6*j);c.rotate(.44);
        for(const k of [-1,1]){
          oval(c,3*k,0,2.75,6,ink,k*.3);
          arc(c,k*3,1,4,.25,2.7,'#db956d',1.4);
        }
        bank(c,'mire',3*pulse,1);c.restore();
      }
      break;
    case 'gallery':
      for(let i=0;i<6;i++){
        c.save();c.rotate(i*tau/6);
        const d=6+10*open;
        panel(c,[-8,-d,0,-d-5,8,-d,6,-d+4,-6,-d+4],'#aa5934');
        oval(c,0,-d-3,3,1.4,'#ffb45f');c.restore();
      }
      spray('#d99456',8,10);break;
    case 'shedScale':
      for(const j of [-1,1])reed(j);
      for(let k=0;k<10;k++){
        const q=k/10,angle=q*tau+open*3;
        oval(c,Math.cos(angle)*14,Math.sin(angle)*8-10*q*open,4,3,k%2?'#657e4a':'#d5cc74',angle);
      }
      break;
    case 'quill':
      for(let i=-2;i<=2;i++){
        c.save();c.translate(0,5);c.rotate(i*(.16+.48*open)+.55*fall);
        panel(c,[0,0,-5,-10,-2,-11,-5,-14,-2,-26,4,-19,5,-13,2,-12,4,-9],'#241e36','#9088a7',.95);
        thread(c,0,3,2,-9,-2,-21,'#c9c5cf',1);c.restore();
      }
      break;
    case 'coalSpiral':
      for(let i=0;i<12;i++){
        const q=i/12,angle=11*q+6*open,x=(17-q*8)*Math.cos(angle),y=5-q*22*open+5*Math.sin(angle);
        oval(c,x,y,2.5,6,ember,-.8*Math.sin(angle));
        oval(c,x,y,1.25,4,'#fff59b',-.8*Math.sin(angle));
      }
      spray(ink,6,18);break;
    case 'chalice':
      c.save();c.translate(0,-15*open);
      panel(c,[-10,-5,10,-5,5,3,2,4,2,9,7,11,-7,11,-2,9,-2,4,-6,3],wax);
      oval(c,0,-5,10,3,blood);
      for(const j of [-1,1]){
        thread(c,j*6,-5,j*22,-9,j*17,18*open,blood,4);
        thread(c,j*6,-6,j*20,-9,j*16,18*open,'#ff8d83',1.3);
      }
      c.restore();break;
    case 'seasonBud':
    case 'greenShoot':
      for(const j of [-1,1]){
        for(let i=0;i<3;i++)thread(c,0,3,j*8,-3+5*i,j*(18-i*3)*open,3+4*i,'#be9859',1.7);
        thread(c,0,5,j*8,-8*open,j*16,-14*open,'#789d52',3);
        for(let i=0;i<3;i++)oval(c,j*(6+6*i)*open,-8*open-i*4,6*open,3*open,
          form==='greenShoot'?'#a9d75c':['#cf6849','#ffd26f','#edbc8d'][i],-.67*j);
      }
      if(form==='seasonBud')spray('#ffc47b',7,19);
      break;
    case 'barrow':
      for(const j of [-1,1]){
        c.save();c.translate(j*13,3);c.rotate(.27*j);
        const y=-14*open;
        for(const x of [-2,2])thread(c,x,5,x-2,-5,x,y,bone,1.8);
        oval(c,0,y,4,4,'#c4ae87');
        for(let i=-2;i<=2;i++){
          const x=i*3.6,tip=y-(12-Math.abs(i)*2)*open;
          thread(c,i*1.6,y,x,tip+3,x,tip,bone,1.55);
          oval(c,x,tip,1.1,1.15,'#f0d6a7');
          thread(c,x,tip,x-1,tip-2,x-2,tip+3*fall,bone,1.2);
        }
        bank(c,'mire',1,1);c.restore();
      }
      break;
    case 'faience':
      for(let i=0;i<5;i++){
        c.save();c.translate((i%2?1:-1)*20*(1-open),7-i*6);c.rotate((i-2)*.5*(1-open));
        const w=4+i*1.7;
        panel(c,[-w,-4,0,-1,w,-4,w-2,1,0,4,2-w,1],i%2?'#226283':'#42aea9',wax,1.5);c.restore();
      }
      oval(c,0,-20*open,4,5,wax);break;
    default: { const unreachable:never=form; return unreachable; }
  }
}

export function paintMonsterEntrance(c:Pen,f:EffectVoiceFlash,t:number,art:MonsterEntrance){
  c.save();c.translate(f.pos.x,f.pos.y);c.lineJoin=c.lineCap='round';
  if(art.kind==='underground'){
    if(art.beat==='trail')c.rotate(f.facing??0);
    underground(c,art.surface,art.beat,t,f.radius);
  }else{
    const size=Math.max(.76,Math.min(1.5,f.radius/21))*(.72+.28*ramp(t,0,.32));
    c.scale(size,size);
    c.globalAlpha*=ease(t/.14)*(1-ramp(t,.57,1));
    hatch(c,art.form,t);
  }
  c.restore();
}
