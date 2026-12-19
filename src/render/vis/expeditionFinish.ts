import type { ExpeditionFinish } from '../../data/expeditionFinish';
import { type Brush, type Motif, pi,tau,sin,cos,sides,ramp,dusk,bone,pale,brass,ember,
  pose,arc,frond,vapour,dust } from './keeperBrush';
import { oval, panel, thread } from './odysseyBrush';

const lilac='#dfc8ff', mint='#b2eed4', slate='#444457', iron='#87889a';

// Slightly staggered arcs let small fragments settle without popping at the floor.
function tumble(c:Brush,t:number,x:number,y:number,dx:number,height:number,turn:number,floor=17) {
  const q=ramp(t,0,.56),bounce=Math.abs(sin(pi*1.96*q))*(1-q);
  pose(c,x+dx*q,y+(floor-y)*q-height*bounce,turn*q);
}
function glint(c:Brush,x:number,y:number,r:number,color:string){
  panel(c,[x,y-r,x+r*.24,y-r*.2,x+r*.79,y,x+r*.19,y+r*.23,x,y+r,x-r*.19,y+r*.23,x-r*.79,y,x-r*.24,y-r*.2],color,color,.4);
}
function sparkFlight(c:Brush,t:number,x:number,y:number,s:number) {
  for(let i=0;i<6;i++){
    const q=ramp(t,.023*i,.33+.033*i),dx=s*(6+i*3);
    pose(c,x+q*dx,y-(8+i*2)*sin(pi*q),q*2*s,sin(pi*q));
    thread(c,0,0,1,-1,1,-4,ember,1.5);oval(c,0,0,1,1,bone);c.restore();
  }
}
function shade(c:Brush,x:number,y:number,a:number,k:number){
  pose(c,x,y,a);c.scale(k,k);
  // A shroud pulls taut at the shoulders and frays behind each departing face.
  c.beginPath();c.moveTo(-5,3);
  c.bezierCurveTo(-10,-11,8,-12,5,2);
  c.bezierCurveTo(4,10,-3,8,0,17);c.quadraticCurveTo(-6,14,-4,7);
  c.lineTo(-8,12);c.closePath();c.fillStyle='#8b7bac';c.fill();
  oval(c,0,-1,4,5,'#44344d');
  thread(c,-4,0,0,-10,4,0,lilac,1.6);
  for(const s of sides)oval(c,s*1.9,-1,.94,1.7,pale,s*.39);
  thread(c,3,3,5,9,3,11,'#c1aadf',1);
  c.restore();
}

// The keeper renderer has already drawn the dying body and only its surviving parts.
// Distances below use the same 20-unit radius as that portrait.
export const expeditionMotifs:Record<ExpeditionFinish,Motif>={
  lichUndertow(c,t) {
    const sink=ramp(t,.14,.77);
    pose(c,0,9);
    oval(c,0,0,21-16*sink,7-6*sink,'#1a1527');
    for(let i=0;i<3;i++){
      const a=i*tau/3+t*6, r=19*(1-sink)+2;
      const x=cos(a)*r,y=sin(a)*r*.37;
      thread(c,x,y-27*(1-sink),-x*1.6,y-9,0,0,'#72579c',5*(1-sink)+.6);
      thread(c,x,y-27*(1-sink),-x*1.6,y-9,0,0,'#dbcfff',1.2);
      pose(c,x,y-27*(1-sink),a,1-sink);
      frond(c,12,5,3,'#bda8ec',pale);c.restore();
      arc(c,0,0,r,r*.34,a,a+1.5,lilac,1.3);
    }
    c.restore();
  },
  shroudReign(c,t) {
    for(const s of sides) {
      const q=ramp(t,s<0? .14:.23,.7);
      for(let i=0;i<3;i++){
        const x=s*(14+18*q),y=6*i-8+q*(20-i*3);
        thread(c,0,6*i-7+11*q,x*.58,y+sin(6*q+i)*11,x,y,'#664a37',4.4);
        thread(c,0,6*i-7+11*q,x*.58,y+sin(6*q+i)*11,x,y,'#d9c798',2.8);
      }
      pose(c,s*8*q,14*q,s*.57*q);c.scale(s,1);
      panel(c,[0,-15,9,-12,13,-3,9,8,2,12,0,9,2,3,0,-2],brass,dusk,1.3);
      panel(c,[1,-10,9,-7,8,4,3,10,2,1,1,-2],'#dacc9d','#845a37',.8);
      oval(c,6,-2,4,2,dusk,-.26);
      oval(c,6,-2,3*(1-q),1.4,mint);c.restore();
    }
  },
  coffinClasp(c,t,facing) {
    const recoil=ramp(t,.04,.39),shut=ramp(t,.31,.55);
    pose(c,0,7*shut,facing);
    panel(c,[-20,-8,-10,-13,12,-12,20,-6,20,7,10,12,-12,12,-20,7],'#513338');
    const len=37*(1-recoil);
    thread(c,3,0,10+len*.4,15*(1-recoil),7+len,-3,'#802e44',6);
    thread(c,3,0,10+len*.4,15*(1-recoil),7+len,-3,'#ed8790',2.6);
    oval(c,7+len,-3,3.8*(1-recoil),3*(1-recoil),'#ec95a2',-.6);
    for(const s of sides) {
      pose(c,0,s*8*(1-shut));c.scale(1,s);
      for(let j=0;j<4;j++)panel(c,[j*5-3,1,j*5-1,-4+(j%2),j*5+1,1],bone,dusk,.7);
      panel(c,[-20,0,20,0,18,7,8,11,-15,9],'#93806b');
      thread(c,-16,2,1,3,16,2,bone,1);
      for(const i of [-12,9])thread(c,i,1,i,5,i,9,'#4b4748',3);
      c.restore();
      dust(c,t-.48,7,5*s,s,'#c1b097');
    }
    c.restore();
  },
  sextonLantern(c,t) {
    const fall=ramp(t,.07,.43),out=ramp(t,.31,.72);
    for(const s of sides) {
      const w=7+19*out;
      pose(c,0,0,0,.8*(1-out));
      thread(c,s*3,-16,w*s,-18,w*s,14,'#567e79',5);
      thread(c,s*3,-16,w*s,-18,w*s,14,mint,1.4);c.restore();
      vapour(c,t-.28,10*s,2,9,24,'#8fe9c6');
    }
    pose(c,3+9*fall,-9+17*fall,1.18*fall);
    arc(c,0,-9,4,6,pi,tau,brass,2);
    panel(c,[-7,-8,7,-8,5,9,-5,9],'#35544f',dusk,1.7);
    pose(c,0,0,0,1-out);
    oval(c,0,0,5,7,mint);oval(c,0,1,2,5,pale);c.restore();
    for(const s of sides){
      thread(c,4*s,-7,4*s,0,s*3,9,brass,1.7);
      thread(c,-7,s*8,0,s*8,7,s*8,'#cfab70',2.7);
    }
    c.restore();
  },
  knellFall(c,t) {
    const q=ramp(t,.06,.61);
    pose(c,-5+4*q,-10+18*q,sin(t*17)*(1-q)*.83);
    const a=sin(t*26)*8*(1-ramp(t,.14,.81));
    thread(c,0,-2,a,5,a,12,dusk,2);oval(c,a,12,3,3,brass);
    arc(c,0,-10,3,4,pi,tau,brass,2.3);
    panel(c,[-13,8,-9,2,-7,-8,0,-11,7,-8,9,3,13,8],'#95734a');
    thread(c,-12,6,0,3,12,6,'#f0c874',2);
    thread(c,-5,-5,-7,-2,-6,2,bone,1.6);
    c.restore();
    for(const s of sides){
      dust(c,t-.44,s*9,13,s,bone);
      for(let j=0;j<3;j++){
        const f=ramp(t,.09*j,.48+.12*j);
        pose(c,s*(6+12*f),j*5+5*f,s*f*(.62+j*.31));c.scale(s,1);
        thread(c,0,0,9,3,13,-4,'#695648',4);thread(c,0,0,9,3,13,-4,bone,2.3);
        c.restore();
      }
    }
  },
  boneRanks(c,t) {
    for(let j=-2;j<=2;j++){
      const q=ramp(t,.085*(j+2),.38+.085*(j+2));
      pose(c,j*9,10,1.27*q,1-.6*q);
      thread(c,0,0,0,-9,0,-21,'#d1b798',2);
      panel(c,[-4,-17,4,-17,4,-7,0,-10,-4,-7],'#794778');
      oval(c,0,-19,4,3.6,bone);
      for(const s of sides)oval(c,s*1.6,-18.5,1,1.2,dusk);c.restore();
      pose(c,j*9,-9-q*13,0,1-q);
      glint(c,0,0,3,lilac);c.restore();
    }
  },
  frostPetals(c,t,facing) {
    const sweep=ramp(t,.01,.48);
    pose(c,0,0,facing-.7,1-ramp(t,.25,.58));
    for(let j=0;j<8;j++){
      const a=sweep*3.8-2.1-j*.12;
      arc(c,0,0,27-j*.8,19-j*.4,a-.64,a,j?'#93b5d2':'#f4ffff',2.3-.21*j);
    }
    c.restore();
    for(let j=0;j<12;j++){
      const u=j/12,q=ramp(t,u*.34,.65+u*.33),a=u*3.8-2.8+facing;
      pose(c,cos(a)*(19+q*12)+6*sin(q*6),sin(a)*16+20*q-8*sin(q*pi),a+q*(5+j*.3),ramp(t,u*.34,u*.34+.08));
      frond(c,8,4,2,j%2?'#aacbea':'#d6e9fd',pale);c.restore();
    }
  },
  voidVisor(c,t) {
    const seal=ramp(t,.12,.61);
    pose(c,0,9*seal,.36*seal);
    panel(c,[-14,-7,-8,-14,6,-15,14,-8,10,11,0,17,-11,11],slate);
    for(const s of sides) {
      pose(c,0,0); c.scale(s,1);
      panel(c,[0,-11,13,-7,11,2,0,5],dusk);
      pose(c,0,0,0,1-seal);
      thread(c,1,1,6,0,11,-3,'#ce89ff',3.1);c.restore();
      pose(c,0,0,0,.9);
      panel(c,[0,5-7*seal,12,1-7*seal,11,10,0,16],'#675476');
      thread(c,1,5-7*seal,6,4-7*seal,11,1-7*seal,'#bda6cb',1.4);c.restore();
      for(let j=0;j<3;j++)thread(c,3+3*j,6-j,3+3*j,8-j,3+3*j,10-j,dusk,1.6);
      c.restore();
    }
    c.restore();
    for(const s of sides){
      pose(c,s*(13+11*seal),6+8*seal,s*(.22+seal));
      panel(c,[-5,6,-7,-4,-1,-10,7,-5,9,4],'#594664');c.restore();
    }
  },
  hagBraid(c,t) {
    for(const s of sides){
      for(let i=0;i<10;i++){
        const q=ramp(t,.03*i,.42+.048*i),a=i*.33;
        const x=s*((9+14*q)*cos(a)+3*q*i),y=sin(a)*(17-5*q)-6+12*q;
        pose(c,x,y,s*(a+.94+q*2));
        frond(c,9,5,2,i%2?'#647742':'#94aa63','#e0dda3');c.restore();
      }
    }
    for(let i=-3;i<=3;i++){
      tumble(c,t-.04*Math.abs(i),i*3,2-i*i,i*7,12+(i%2)*6,i);
      oval(c,0,0,3.5,4,dusk);oval(c,0,0,2.7,3.2,i%2?bone:'#e0a754');
      oval(c,0,-1,.9,1,dusk);c.restore();
    }
  },
  hushedKeen(c,t) {
    const silence=ramp(t,.08,.61);
    pose(c,0,6*silence);c.scale(1,1-.74*silence);
    for(const s of sides){
      pose(c,0,0);c.scale(s,1);
      panel(c,[0,-18,9,-12,12,2,19,19,7,12,3,21,-1,8],'#79688e','#3b354d',1.3);
      thread(c,0,-15,10,-11,13,12,'#cabadc',2.4);c.restore();
    }
    panel(c,[0,-12,8,-6,6,6,0,12,-6,6,-8,-6],'#e1d6ea','#a898ce',1.2);
    for(const s of sides)oval(c,s*3.5,-3,2.1,3.1,slate,s*.48);
    oval(c,0,6,2.8,5.4*(1-silence),slate);c.restore();
    for(const s of sides)for(let j=0;j<4;j++){
      const q=ramp(t,.064*j,.62+j*.084);
      pose(c,s*(6+q*25),-3*q,0,sin(pi*q)); c.scale(s,1);
      for(let k=-1;k<=1;k++){
        const a=k*(.53+.34*q);
        arc(c,0,0,6*q+4,10+q*14,a-.3*(1-q),a+.3*(1-q),lilac,2.3);
        oval(c,9*cos(a),sin(a)*(10+q*16),1.3,1.3,pale);
      }
      c.restore();
    }
  },
  duskReins(c,t,facing) {
    pose(c,0,5,facing);
    for(let j=0;j<7;j++){
      const q=ramp(t,j*.042,.58+.067*j);
      pose(c,9-37*q,2*j-10+q*15,pi+.18*(j-4)+sin(q*6)*.35,1-ramp(q,.68,1));
      frond(c,27,7,5*sin(j),j%2?'#535176':'#746ca0',lilac);c.restore();
    }
    for(const s of sides){
      const q=ramp(t,s<0? .04:.19,.64);
      const x=15-q*27,y=9*s+q*11;
      thread(c,x,y,2,19*s+q*14,-18,3*s+q*9,'#c1925b',2);
      arc(c,x,y,4.5,4.5,0,tau,bone,1.8);
    }
    c.restore();
  },
  spentTapers(c,t) {
    for(let j=-1;j<=1;j++){
      // The summoned sentinel can still occupy the feet after the wight is gone.
      const lift=ramp(t,.03,.36),out=ramp(t,.26+j*.13,.48+j*.13);
      const x=(11+9*lift)*j,y=-15+j*j*6+out*5-16*lift;
      pose(c,x,y,.32*j*out);
      panel(c,[-4,0,4,0,4,16,-4,16],'#c6ad79');
      thread(c,-2,1,-2,5,-2,9,pale,2);
      thread(c,0,1,-1,-2,0,-4,dusk,1.4);
      pose(c,0,-3,.17*sin(22*t+j),1-out);
      c.scale(1-.55*out,1-.8*out);
      c.beginPath();c.moveTo(0,2);c.bezierCurveTo(-8,-1,-1,-8,2,-15);
      c.quadraticCurveTo(2,-9,4,-5);c.quadraticCurveTo(6,0,0,2);
      c.fillStyle=ember;c.fill();
      oval(c,0,-3,2.3,4,'#fff1a4');c.restore();
      thread(c,2,0,3,1,2,3+out*6,'#f4e9c1',1.7);
      oval(c,2,3+out*6,1.3,1.8,'#f4e9c1');c.restore();
      const w=ramp(t,.42+j*.13,.85+j*.07);
      pose(c,x,y-3,0,sin(pi*w));
      thread(c,0,0,-9,-8*w,3,-16*w,'#ded8ce',1.55);c.restore();
    }
  },
  goreSubsides(c,t) {
    // The island floor lifts from a central fault in irregular sections.
    const heave=ramp(t,.08,.35),settle=ramp(t,.32,.74);
    pose(c,0,9,0,heave);
    oval(c,0,0,22,8,'#33251c');
    for(let j=0;j<11;j++){
      const a=j*2.4,h=sin(17*j),x=cos(a)*(16+5*h),y=sin(a)*7;
      const lift=(heave-settle)*(5+h*4);
      pose(c,x*heave,y-lift,a*.18+h*.59);
      c.scale(1+.29*h,.69+.19*cos(j*3));
      panel(c,[-6,0,-3,-6,4,-5,7,0,2,5,-5,3],j%2?'#946448':'#80563a');
      panel(c,[-6,0,-3,-6,4,-5,3,-2],j%2?'#cea578':'#b78756','#67432f',.7);
      c.restore();
    }
    c.restore();
    for(const s of sides) {
      dust(c,t-.19,s*15,10,s,'#c9a166');
      vapour(c,t-.24,s*18,12,11,14,'#b58f64');
      pose(c,s*6,3,0,1-settle);
      thread(c,0,4,9*s,-3,14*s,-12,'#472d25',2);
      thread(c,7*s,-3,7*s,-7,5*s,-9,'#472d25',1.3);c.restore();
    }
  },
  fallenColours(c,t) {
    const tilt=ramp(t,.14,.59),wind=1-ramp(t,.08,.51);
    pose(c,-7,14,tilt*1.39);
    thread(c,0,0,0,-18,0,-36,'#533726',4);
    thread(c,1,0,1,-17,1,-35,brass,1.7);
    const tip=5+19*wind,sag=(1-wind)*13+wind*3*sin(18*t);
    panel(c,[1,-33,10,-34,tip,-33+sag,tip-6,-26+sag,tip,-19+sag,9,-18,1,-20],'#a43e32');
    thread(c,2,-31,10,-32,tip-1,-31+sag,bone,1.4);
    oval(c,7,-26,3,3,'#e6be77');
    c.restore();
    dust(c,t-.5,15,8,1,'#d8ac71');
  },
  sinkingGyre(c,t) {
    const sink=ramp(t,.1,.76);
    pose(c,0,5);c.scale(1,.71);
    oval(c,0,0,22-18*sink,19-15*sink,'#103242');
    // Different reaches, bearings and delays keep the limbs from reading as spokes.
    for(let j=0;j<5;j++){
      const q=ramp(t,j*.055,.5+j*.081);
      pose(c,cos(j*8)*7,sin(j*3)*4,[.55,2.11,2.86,4.2,5.09][j]+q*.77,1-ramp(q,.78,1));
      c.scale((1-.78*q)*(.9+.17*cos(j*6.99)),(1-.68*q)*(j%2?-1:1));
      const k=10*sin(j*8+q*3)-4;
      c.beginPath();c.moveTo(-1,-5);
      c.bezierCurveTo(14,k-10,32,k,29,k+13);
      c.bezierCurveTo(26,k+23,16,k+17,22,k+10);
      c.bezierCurveTo(27,k+20,33,k-5,1,6);c.closePath();
      c.fillStyle=j%2?'#2f7680':'#418995';c.fill();c.strokeStyle='#152b3b';c.lineWidth=1.2;c.stroke();
      for(let i=0;i<5;i++)oval(c,4+i*4,k*i*.16+1.4*sin(i*1.5),1.25,1.2,'#a9e6cf');
      c.restore();
    }
    oval(c,0,0,12-9*sink,10-8*sink,'#123849');
    for(let i=0;i<3;i++){
      const q=ramp(t,.12*i,.65+.15*i),a=i*2.2+q*3;
      const r=32-26*q;
      pose(c,0,0,0,sin(pi*q));
      arc(c,0,0,r,r*.83,a,a+1.34,'#7ad8df',2*(1-q)+.7);
      oval(c,r*cos(a),.83*r*sin(a),1.4,1.4,pale);
      c.restore();
    }
    c.restore();
  },
  graveChoir(c,t) {
    for(let j=-1;j<=1;j++){
      const q=ramp(t,.18+.105*j,.65+.1*j);
      pose(c,17*j,13-j*j*5,.21*j);
      oval(c,0,0,11,4,'#382e36');
      c.save();c.beginPath();c.rect(-15,-44,30,45);c.clip();
      c.translate(0,30*q);
      for(const s of sides)thread(c,2*s,0,2*s,-4,2*s,-11,'#b7aa93',2.6);
      oval(c,0,-13,5.5,5,bone);
      for(let i=-2;i<=2;i++){
        const tip=-24+i*i*1.55;
        thread(c,i*2,-14,i*4,-21,i*3,tip+q*3,bone,2.2);
        oval(c,i*3,tip+q*3,1.15,1.15,pale);
      }
      c.restore();
      pose(c,0,0,0,1-q);arc(c,0,-8,7,2.6,0,tau,'#ca8def',1.8);c.restore();
      dust(c,t-.39-j*.1,1,0,j<0?-1:1,'#a58376');
      c.restore();
    }
  },
  lostHours(c,t) {
    const breakAt=ramp(t,.23,.75);
    for(let i=0;i<12;i++){
      const a=i*tau/12-t*2.6,q=ramp(t,.14+.025*i,.51+.034*i);
      pose(c,cos(a)*q*11,(i%2?-7:17)*q,a+q*(i%2?1:-1)*.19,1-q*.67);
      arc(c,0,0,19,19,-.23,.23,'#60426f',4);
      arc(c,0,0,19,19,-.22,.22,'#e7b181',1.4);
      thread(c,14,0,16,0,18,0,lilac,i%3===0?2.3:1);
      c.restore();
    }
    pose(c,0,0,0,1-breakAt);
    for(const speed of [-11,-3]) {
      const a=speed*t;
      thread(c,0,0,6*cos(a),6*sin(a),13*cos(a),13*sin(a),pale,1.8);
    }
    oval(c,0,0,3,3,'#f98bff');c.restore();
    for(let i=0;i<22;i++){
      const f=ramp(t,.21+.017*i,.59+.017*i);
      pose(c,9*sin(i*19)*f*f,-7+23*f,0,sin(pi*f));oval(c,0,0,.86,1.28,bone);c.restore();
    }
  },
  smithsDue(c,t) {
    const snap=ramp(t,0,.31);
    for(const s of sides){
      pose(c,s*5,0,s*snap,1-ramp(t,.34,.65));
      panel(c,[-3,-12,3,-12,5,13,-1,12],'#95522d');
      for(let i=-1;i<=1;i++)oval(c,0,i*6,1,1,brass);c.restore();
    }
    tumble(c,t-.06,0,-6,-18,19,-1.32);
    thread(c,0,7,0,-2,0,-12,'#c28e55',3.6);
    panel(c,[-9,-16,6,-16,9,-12,6,-8,-9,-8],iron);
    thread(c,-8,-15,0,-15,6,-15,pale,1.25);c.restore();
    tumble(c,t-.16,0,-5,13,14,1.85);
    for(const s of sides)thread(c,3*s,9,-1*s,0,4*s,-9,'#bbb6a7',2);
    oval(c,0,0,2,2,brass);c.restore();
    sparkFlight(c,t-.42,-22,11,-1);sparkFlight(c,t-.52,13,12,1);
  },
  hordeYoke(c,t) {
    const release=ramp(t,.09,.54);
    for(const s of sides) {
      pose(c,s*(4+12*release),8*release,s*(.26+release*.8));
      panel(c,[-4,-18,3,-15,5,6,3,17,-5,16,-2,0],'#526431');
      thread(c,-1,-14,1,0,-1,15,'#c1c976',1.3);
      for(const j of [-10,1,12])oval(c,2,j,1.4,1.4,brass);
      c.restore();
      for(let i=0;i<3;i++){
        tumble(c,t-.06*i,s*3,7*i-9,s*(10+7*i),9+i*3,s*5,11+7*sin(i*8+s));
        panel(c,[-2,-2,1,-3,3,1,-1,3],brass,dusk,.8);
        oval(c,0,0,1,1,bone);c.restore();
      }
    }
    const snap=ramp(t,.06,.31);
    pose(c,0,9*snap,.73*snap,1-ramp(t,.4,.74));
    panel(c,[-7,-5,7,-5,7,5,-7,5],'#665538');
    panel(c,[-4,-2,5,-2,5,2,-4,2],dusk,brass,1.5);
    c.restore();
  },
  graveProcession(c,t) {
    const bury=ramp(t,.18,.74);
    pose(c,0,11*bury); c.scale(1,1-.86*bury);
    for(let j=0;j<7;j++){
      pose(c,0,0,pi+j*pi/6);
      panel(c,[11,-2,17,-3,18,3,11,2],j%2?'#918396':'#beb5aa');
      c.restore();
    }
    for(const s of sides){
      thread(c,14*s,0,14*s,5,14*s,12,'#b0a79b',5);
      for(let i=0;i<3;i++)thread(c,15*s,4*i-2,8*s,4*i-3,2*s,4*i+2,bone,1.8);
    }
    c.restore();
    for(let i=-2;i<=2;i++){
      const q=ramp(t,.07*(2+i),.6+.069*(i+2));
      pose(c,i*(2+9*q),5-(25+6*cos(i))*q,0,sin(pi*q));
      shade(c,0,0,i*.18,.7+q*.2);c.restore();
    }
  },
  moultedRack(c,t,facing) {
    // Follow the actual curled horns. Nothing new sprouts from the head.
    const tip=ramp(t,.11,.58);
    pose(c,0,8*tip,facing);
    for(const s of sides) {
      const u=ramp(t,s<0? .08:.2,.76);
      pose(c,13-7*tip-10*u,s*(17-8*tip),s*(.41-.88*u),1-ramp(t,.52,.79));
      c.scale(1,s);
      // Torn hide tied behind the horn. The free end lags the head on impact.
      const tail=-11-13*u,wave=sin(13*u+s)*(1-u)*5;
      c.beginPath();c.moveTo(0,-2.5);
      c.bezierCurveTo(-7,1,-10,5+wave,tail,2+wave);
      c.lineTo(tail+4,6+wave);c.lineTo(tail-1,9+wave);
      c.quadraticCurveTo(-12,8+wave,0,2);c.closePath();
      c.fillStyle='#9b472b';c.fill();c.strokeStyle='#45281c';c.lineWidth=.9;c.stroke();
      thread(c,-2,1,-12,8+wave,tail+4,5+wave,'#eda45e',.95);
      for(let j=0;j<3;j++)thread(c,-j, -2+j*.4,-j-1,0,-j-2,2+j*.4,bone,.82);
      c.restore();
      const impact=s<0? .22:.42;
      dust(c,t-impact,12,s*14,s,'#dbad70');
      vapour(c,t-impact,16,s*17,10,9,'#b19465');
    }
    c.restore();
  },
  pyreSlag(c,t) {
    const smother=ramp(t,.18,.7);
    for(let i=-3;i<=3;i++){
      const h=(25-i*i)*(.83+.13*sin(i+22*t))*(1-smother);
      pose(c,i*4.4,6+smother*5);
      c.beginPath();c.moveTo(-4,0);c.quadraticCurveTo(-6,-h*.42,3*sin(t*19+i),-h);
      c.quadraticCurveTo(5,-h*.44,4,0);c.fillStyle=ember;c.fill();
      oval(c,0,-h*.21,1.9,h*.24,'#ffd678');
      panel(c,[-4,-3,0,-6,4,-4,3,2,-2,3],i%2?'#572d2a':'#423339');
      c.restore();
    }
    for(const s of sides){
      for(let j=0;j<3;j++) {
        const y=7*j-10+7*smother;
        thread(c,s*14,y,s*11,y+5,s*3,y+7,'#422d30',3.8);
        thread(c,s*14,y,s*11,y+5,s*3,y+7,'#b28171',1.4);
      }
      sparkFlight(c,t-.27,s*5,0,s);
    }
    vapour(c,t-.19,0,-7,9,22,'#877978');
  },
  wickerSplit(c,t) {
    for(const s of sides) {
      const split=ramp(t,.05,.56);
      pose(c,0,0,0,1-split);
      oval(c,0,0,9,13,'#eb8b28');oval(c,0,-1,5,9,'#ffe389');c.restore();
      for(let j=0;j<5;j++){
        const q=ramp(t,.06*j,.47+.071*j);
        pose(c,s*(2+6*q),11,s*(.12*j+q*(1+.21*sin(j*14+s))));
        thread(c,0,2,s*(19-j*3),-13,0,-25+2*j,'#593424',4.1);
        thread(c,0,2,s*(19-j*3),-13,0,-25+2*j,j%2?'#d48835':'#e6b643',2.5);
        for(let k=1;k<=4;k++){
          const u=k/5,dx=s*2*(19-j*3)*u*(1-u),dy=(-25+2*j)*u;
          thread(c,dx-2,dy,dx,dy-1,dx+2,dy,j%2?'#613a24':'#ad602e',1.3);
        }
        c.restore();
        tumble(c,t-.07*j,1,-3,s*(8+5*j),10+j*2,s*j,12+8*sin(j+s));
        oval(c,0,0,2.2,1.2,bone);c.restore();
      }
    }
  },
  splitElytra(c,t,facing) {
    pose(c,0,0,facing);
    const part=ramp(t,.08,.57),stop=ramp(t,.22,.72);
    for(const s of sides){
      pose(c,6,3*s,pi-s*(.45+part*.86+.29*(1-stop)*sin(50*t)));
      frond(c,27,10,5*s,'#b7bf94','#f7f7c1');
      for(let j=0;j<4;j++)thread(c,7+j*4,2*s,11+j*3,3*s,13+j*3,6*s,'#778660',.8);
      c.restore();
      pose(c,8-10*part,s*(3+14*part),pi+s*part*.71);
      frond(c,29,14,-3*s,'#648132','#dae996');
      for(let j=0;j<4;j++)oval(c,8+4*j,-4*s,1.2,1,'#253b24');c.restore();
    }
    c.restore();
  },
  quietPack(c,t) {
    const jaw=ramp(t,.06,.57);
    pose(c,0,-3+9*jaw,.19*jaw);
    for(const s of sides) {
      pose(c,s*4,-2,s*(.21+.87*jaw));c.scale(s,1);
      panel(c,[-3,-9,5,-10,8,3,4,13,0,15,1,3],'#976041');
      thread(c,3,-7,7,5,1,12,bone,2.6);c.restore();
    }
    c.restore();
    for(let i=-5;i<=5;i++) {
      const width=Math.abs(i);
      tumble(c,t-.031*(5-width),i*3,10-width*2,3.4*i,11+7*cos(i),i*.69,14+6*sin(i*14));
      panel(c,[-2,-3,2,-3,2,1,-1,6,-2,1],i%2?'#efd093':'#e2cab0',dusk,.74);
      thread(c,-1,-2,0,-1,1,-2,'#905234',1.1);c.restore();
    }
  },
};
