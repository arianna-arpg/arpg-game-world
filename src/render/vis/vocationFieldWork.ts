import { journeyProofs } from './vocationJourneyWork';
import type { FieldWork, WorkLandmark } from '../../data/vocationWorkArt';
import { ease, oval, panel, quartermasterCottage, thread } from './odysseyBrush';
import { ink, steel, shine, brass, wood, bone, shadow, moss, coal, tau, local, rod, arc, gem, leaf, blade, cog, horn, struck, type Brush, type Paint } from './vocationBrush';

const water='#87c2c6', ember='#f2a263', chalk='#dbd5bc', rust='#a77b58';
function drop(c:Brush,x:number,y:number,r:number,color:string){
  c.beginPath();c.moveTo(x,y-r*1.8);c.bezierCurveTo(x+r*.3,y-r*.4,x+r*1.1,y,x+r*.9,y+r*.48);
  c.bezierCurveTo(x+r*.65,y+r*1.3,x-r,y+r*1.1,x-r,y+r*.2);c.quadraticCurveTo(x-r,y-.2*r,x,y-r*1.8);
  c.fillStyle=color;c.fill();c.strokeStyle=ink;c.lineWidth=.85;c.stroke();oval(c,x-r*.3,y,r*.20,r*.32,shine);
}
function pebble(c:Brush,x:number,y:number,r:number,color:string,rot=0){
  local(c,x,y,rot,()=>{panel(c,[-r,0,-r*.5,-r*.55,.3*r,-r*.7,r,0,.56*r,.52*r,-.53*r,.49*r],color,ink,.85);
    thread(c,-r*.65,-r*.14,-r*.30,-r*.37,r*.18,-r*.44,shine,.72);});
}
function track(c:Brush,x:number,y:number,rot:number,size:number,tint:string){
  local(c,x,y,rot,()=>{oval(c,0,.5,size*.60,size*.68,tint);
    for(let i=-1;i<=1;i++)oval(c,i*size*.57,-size*(.8+.25*(1-Math.abs(i))),size*.24,size*.43,tint,i*.25);});
}
function beam(c:Brush,x:number,y:number,ex:number,ey:number,width:number,tint:string){
  rod(c,x,y,ex,ey,tint,width);
  thread(c,x-1,y-.5,(x+ex)/2-1,(y+ey)/2-.45,ex-.7,ey-.4,shine,.8);
}
function reed(c:Brush,x:number,y:number,rot:number,height:number){
  local(c,x,y,rot,()=>{thread(c,0,0,-2,-height*.42,0,-height,moss,1.4);
    oval(c,0,-height,1.5,2.9,'#b7926b');leaf(c,1,-height*.42,-.9,3,moss);});
}
function curl(c:Brush,x:number,y:number,t:number,color:string){
  const lift=Math.sin(Math.PI*t);
  c.save();c.globalAlpha*=lift;
  thread(c,x,y,x-4,y-4-3*t,x+1,y-6-6*t,color,1.5);c.restore();
}
function openDoor(c:Brush){
  panel(c,[-10,7,-9,-2,-6,-8,1,-11,7,-8,10,-2,11,7],wood);
  panel(c,[-6,7,-6,-1,-3,-5,2,-6,6,-2,6,7],shadow,brass,1);
}

// The return panel is a miniature of the named giver's site. A field where
// the authored prompt simply asks for a return can still use the town cottage.
export function paintWorkLandmark(c:Brush,landmark:WorkLandmark){
  switch(landmark){
    case 'basin':panel(c,[-10,0,9,0,7,6,3,8,-4,8,-8,5],steel);oval(c,0,0,9,3.2,brass);oval(c,0,0,7.4,2.1,water);arc(c,0,0,3,1,0,tau,shine,.8);break;
    case 'cottage':quartermasterCottage(c);break;
    case 'heartwood':beam(c,0,8,1,-8,4,wood);beam(c,0,0,-6,-5,2,wood);leaf(c,-5,-6,.35,5,moss);leaf(c,4,-8,-.64,5,moss);break;
    case 'menhir':panel(c,[-6,8,-5,-7,0,-12,5,-8,7,8],'#a6ada6');thread(c,-2,3,1,0,-1,-5,shine,1.7);break;
    case 'mooring':pebble(c,0,5,10,steel);rod(c,0,4,0,-7,wood,3);arc(c,0,-2,6,2.3,0,tau,brass,1.7);break;
    case 'packstone':pebble(c,0,1,12,'#909982');track(c,0,0,-.1,3.8,ink);break;
    case 'barrow':openDoor(c);break;
    case 'wreck':pebble(c,0,5,11,shadow);cog(c,-1,-2,6.5,.25);break;
    case 'broodheart':for(const side of [-1,1])leaf(c,side*4,-1,-side,8,'#a5a965');gem(c,0,0,4,7,'#d8af63');break;
  }
}

export const workProofs:Record<FieldWork,Paint>={
  ...journeyProofs,
  musterDrum(c,p,t,a){
    panel(c,[-10,-3,10,-3,9,7,5,10,-6,9,-9,6],wood);
    for(let j=0;j<4;j++)thread(c,-8+j*4.5,-1,-6+j*4.2,8,-4+j*4,0,brass,1.1);
    oval(c,0,-4,11,5,brass);oval(c,0,-4,9.5,3.6,'#dcb889');
    c.save();c.globalAlpha*=p;
    panel(c,[-8,-5,-3,-5,-1,-7,1,-4,6,-5,8,-3,3,-3,1,-1,-2,-4,-6,-3],ink,ink,.5);
    thread(c,-7,-5,-4,-4,-1,-6,bone,.85);c.restore();
    for(const side of [-1,1])local(c,side*(3+7*p),-8+13*p,side*(.75+.48*p),()=>{
      rod(c,0,6,0,-5,wood,1.6);oval(c,0,-6,2,2.3,a);
    });
  },
  burialSlab(c,p,t,a){
    oval(c,0,5,13,5,wood);oval(c,0,4,11.6,3.9,ink);
    local(c,-3-5*p,-6+11*p,-.22+.16*p,()=>{
      panel(c,[-9,-3,-5,-5,6,-5,10,-1,9,5,6,7,-7,6,-10,3],'#858c82');
      panel(c,[-9,-3,-5,-6,6,-6,10,-2,6,3,-7,2,-10,0],'#b4b09b');
      thread(c,-6,-2,-3,-5,-2,-3,shine,1.15);thread(c,-1,-1,3,-4,6,-2,a,1.1);
    });
    c.save();c.globalAlpha*=1-ease((p-.68)/.32);
    local(c,6+2*p,2+5*p,.17+.39*p,()=>{
      panel(c,[-3,2,-3,-1,-1,-4,2,-4,3,-1,2,2],bone,ink,.65);
      for(let j=0;j<3;j++){const x=-1.7+j*1.65,y=-6-(j%2)*2;
        rod(c,x,-2,x+.5,y,bone,1.05);rod(c,x+.5,y,x-.4,y-1.4,bone,.95);}
      rod(c,-2,0,-4,-3,bone,1);
    });c.restore();
  },
  altarOssuary(c,p,t,a){
    pebble(c,0,8,10,'#7b7569');
    for(const side of [-1,1])local(c,side*(5+2*p),6+2*p,side*.95*p,()=>{
      rod(c,0,0,0,-13,bone,2.8);for(const x of [-1.3,1.3])oval(c,x,-13,1.6,1.6,bone);
      arc(c,0,-5,2,1.1,0,tau,a,1.1);
    });
    local(c,-2,-8+13*p,.48*p,()=>pebble(c,0,0,7.2,chalk));
    c.save();c.globalAlpha*=struck(t,.24,.39);for(let j=0;j<5;j++)oval(c,(j-2)*(1+4*p),5-6*Math.sin(p*Math.PI)+j%2,1,.7,chalk);c.restore();
  },
  woodlandSpoor(c,p,t,a){
    for(let j=0;j<3;j++){c.save();c.globalAlpha*=1-.80*p*(1-j*.21);track(c,-8+j*6,6-j*4,-.55,2.5-j*.3,'#d7b882');c.restore();}
    for(const side of [-1,1])local(c,side*10,9,-side*(.07+.61*p),()=>{
      thread(c,0,0,side*2,-7,0,-15,moss,1.4);
      for(let j=0;j<3;j++)leaf(c,side*(j%2?1.6:-1.6),-4-j*3,-side*(j%2?.68:-.68),2.8+.45*p,a);
    });
  },
  leyKnot(c,p,t,a){
    for(let j=0;j<3;j++){const angle=j*tau/3-.7,x=Math.cos(angle),y=Math.sin(angle);
      local(c,x*(6+5*p),y*(4+3*p),angle+Math.PI/2+p*.6,()=>{rod(c,0,2,0,-3,brass,1.7);gem(c,0,-4,2.6,4,a);});
      c.save();c.globalAlpha*=1-.84*p;thread(c,-x*3,-y*3,y*(9-7*p),-x*(9-7*p),x*(5+4*p),y*(4+3*p),j===1?shine:a,1.35);c.restore();
    }
  },
  fenFilter(c,p,t,a){
    reed(c,-9,9,-.18,16);reed(c,9,9,.26,12);
    drop(c,0,1,5,water);
    for(let j=0;j<5;j++){const x=(j%3-1)*1.8,y=1+j%2;oval(c,x+p*(j-2)*1.25,y+p*(6+j%2),1.1,.8,wood);}
    arc(c,0,9,7+4*p,1.7,.03,Math.PI-.05,a,1.1);
  },
  altarCenser(c,p,t,a){
    pebble(c,0,9,11,shadow);
    local(c,1,-12,-.64+.99*p,()=>{
      thread(c,0,0,-1,5,-5,11,brass,1.2);thread(c,0,0,2,5,5,11,brass,1.2);
      panel(c,[-6,10,6,10,5,14,1,16,-4,14],brass);
      arc(c,0,10,5.4,1.2,0,tau,shine,1);
    });
    c.save();c.globalAlpha*=1-p;gem(c,-4,1,2.8,5,'#b194cd');c.restore();
    curl(c,4,1,ease((t-.33)/.47),a);
  },
  groveSnare(c,p,t,a){
    rod(c,-9,9,-8,3,wood,3);
    thread(c,7,10,9,-3,1+8*p,-4-7*p,wood,3);
    leaf(c,3+8*p,-4-6*p,-.68,4.1,moss);
    thread(c,-8,4,-3,6+6*p,2+2*p,-3+12*p,brass,1.5);
    arc(c,1+2*p,-3+11*p,2+2.5*p,2.4-p,0,tau,'#c3a778',1.15);
  },
  rotGraft(c,p,t,a){
    beam(c,-11,7,9,-7,5.4,wood);local(c,1,-2,-.58,()=>{oval(c,0,0,5.5,1.8,moss);thread(c,-4,0,-1,-1,3,-.5,shine,.9);});
    local(c,1+4*p,-4+10*p,-.55+.98*p,()=>{
      panel(c,[-7,0,-3,-3,1,-4,5,-2,7,.4,4,2,-5,2],coal);thread(c,-5,.4,0,-2,5,.3,'#bb9a84',1.1);
    });leaf(c,-7,1,-.65,2+p*1.8,a);
  },
  plagueTally(c,p,t,a){
    local(c,0,1,-.19,()=>{
      rod(c,-14,0,14,0,wood,2.1);
      for(const side of [-1,1]){rod(c,side*12,-3,side*12,3,brass,2);oval(c,side*13,0,1.6,2.1,wood);}
      for(let j=0;j<4;j++){
        const u=ease((p-(3-j)*.13)/.59),x=-9+j*4.7+u*(7.5-j*.75);
        local(c,x,0,-.1+u*.16,()=>{
          panel(c,[-2,-2,-1.1,-3.5,1.4,-3.3,2,-2,1.4,0,2,2.3,.7,3.4,-1.5,3,-1.4,1,-2,0],bone,ink,.65);
          oval(c,0,-1,1.15,.85,shadow);rod(c,-1.3,1.4,1,1.1,a,.7);
        });
      }
    });
  },
  blightSiphon(c,p,t,a){
    panel(c,[-13,-5,-3,-6,-3,2,-6,6,-12,4],shadow);oval(c,-8,-5,5,1.8,brass);
    thread(c,-8,-5,-5,-15,0,-8,steel,2.6);thread(c,0,-8,2,-4,6,-4,steel,2.6);
    panel(c,[4,-4,8,-4,8,0,12,4,11,10,2,10,1,5,4,0],'#78949a');
    panel(c,[2.5,9-5*p,10.8,9-5*p,10,9,3,9],a,ink,.55);
    panel(c,[4,-11+6*p,8,-11+6*p,7.6,-8+6*p,4.4,-8+6*p],wood);
  },
  tollChain(c,p,t,a){
    for(const side of [-1,1]){
      beam(c,side*11,8,side*11,-6,3.1,wood);
      for(let j=0;j<4;j++){const u=(j+1)/4;
        arc(c,side*(11-(10-4*p)*u),-3+u*(2+11*p),2.1,1.2,0,tau,j===3?a:steel,1.45,side*(.18+u*p));}
    }
  },
  cinderTongs(c,p,t,a){
    for(let j=0;j<4;j++)pebble(c,-8+5*j,7-j%2,3,j===2?ember:'#ba744e');
    local(c,-2,-1+2*p,.18+1.8*p,()=>{
      pebble(c,0,0,5.3,coal);thread(c,-3,1,-1,-1,3,1,ember,1.45);
    });
    for(const side of [-1,1])thread(c,11,-9+side*2,6,-6+side*1.6,-2+side*3,-1+2*p,steel,1.8);
  },
  windVane(c,p,t,a){
    rod(c,-2,10,-2,-10,wood,2.2);
    local(c,-2,-5,-.63+.68*p,()=>{
      rod(c,-10,0,9,0,brass,1.5);panel(c,[5,-3,11,0,5,3],brass);
      panel(c,[-10,-3,-6,-1,-6,1,-10,4,-9,0],steel);
    });local(c,1+10*p,-7-3*Math.sin(p*Math.PI),.9*p,()=>panel(c,[-3,-2,4,-3,6,-1,2,0,4,2,-3,1],a));
  },
  cadenceBow(c,p,t,a){
    local(c,-2,1,.33,()=>{
      c.beginPath();c.moveTo(-2,-7);c.bezierCurveTo(-7,-9,-9,-4,-6,-1);
      c.quadraticCurveTo(-2,1,-6,4);c.bezierCurveTo(-12,12,7,15,6,7);
      c.bezierCurveTo(6,4,2,3,4,0);c.bezierCurveTo(9,-6,4,-8,1,-7);c.closePath();
      c.fillStyle=rust;c.fill();c.strokeStyle=ink;c.lineWidth=1.2;c.stroke();
      rod(c,0,-5,0,-12,wood,2.8);oval(c,0,-13,2.8,2.4,wood);
      rod(c,-3,-10,3,-11,brass,1);rod(c,-3,4,3,4,bone,1.8);panel(c,[-2,10,-1,6,2,6,2,10],shadow,ink,.5);
      for(let j=-1;j<=1;j++)thread(c,j,-10,j+Math.sin(t*57)*struck(t,.19+(j+1)*.065,.24)*1.6,0,j*1.25,7,j===0?a:shine,.85);
      thread(c,-5,1,-2,-1,-4,-3,ink,1);thread(c,3,1,1,4,3,5,ink,.8);
    });
    local(c,-4+8*p,1-2*p,-.49,()=>{
      thread(c,-11,1,-1,-2,11,0,wood,1.6);rod(c,-10,2,10,1,bone,.8);rod(c,7,.5,10,1,shadow,2);
    });
  },
  riftMortar(c,p,t,a){
    panel(c,[-12,7,-9,4,7,3,12,6,10,10,-9,10],steel);
    local(c,-2,3,-.48,()=>{
      panel(c,[-6,-7,5,-7,5,-1,4,3,2,5,-3,5,-6,2],rust);
      oval(c,0,-6,6.4,3.1,brass);oval(c,0,-6,4.8,2,ink);
      c.save();c.globalAlpha*=1-p;oval(c,0,-6,3.6,1.25,ember);c.restore();
      thread(c,-3,-3,-1,-2,-2,0,a,1.25);oval(c,0,3,2,1.7,steel);
      for(const side of [-1,1])local(c,side*4,-6,side*(1.17-.98*p),()=>rod(c,0,1,-side*2.6,-2,steel,2));
    });
    const fall=ease((t-.28)/.29);
    c.save();c.globalAlpha*=struck(t,.19,.54);
    drop(c,1+7*fall,-7+12*fall-3*Math.sin(fall*Math.PI),1.65,ember);c.restore();
    oval(c,8,6,3.5,1,shadow);
  },
  quietCove(c,p,t,a){
    panel(c,[-13,3,-6,5,9,4,13,2,8,9,-7,9],wood);beam(c,-2,4,-2,-12,1.6,wood);
    const y=-9+9*(1-p);panel(c,[-8,-10,6,-9,8,y,-6,y+1],bone);
    rod(c,-10,-10,7,-9,brass,1.6);
    thread(c,-13,10,-6,8-3*(1-p),-.5,10,water,1.4);thread(c,0,10,6,13-3*p,12,10,a,1.3);
  },
  burntWarren(c,p,t,a){
    oval(c,0,4,10,6,ink);for(let j=0;j<7;j++){const theta=Math.PI+j*Math.PI/6,s=Math.sin(theta),x=Math.cos(theta)*10;
      pebble(c,x*(1-.21*p),4+9*s*(1-p),3.5,wood,theta-.5+p*s);}
    for(let j=-1;j<=1;j++){pebble(c,j*4,7-j%2,2.5,ember);curl(c,j*4,4,ease((t-.15-j*.04)/.49),chalk);}
  },
  blindWatch(c,p,t,a){
    beam(c,-6,-10,6,-10,2,wood);rod(c,0,-10,0,-7,brass,1.4);
    panel(c,[-7,2,-4,-1,-4,-5,-1,-8,2,-8,5,-5,5,-1,8,2],brass);
    oval(c,.5,2,7.6,1.9,shadow);
    thread(c,0,2,-1,4,0,4+p,wood,1);
    oval(c,0,3+8*p,1.85,2.3,brass);local(c,-6+11*p,5,.75,()=>blade(c,0,1,.73,9,a));
  },
  altarLancet(c,p,t,a){
    panel(c,[-12,-8,8,-8,10,-5,4,-2,0,-3,-2,-1,-12,-3],bone);
    thread(c,0,-6,2,-3,3,-3,'#9f3540',1.15+p*.65);
    local(c,7+5*p,-8-2*p,.6,()=>blade(c,0,-3,-2.3,8,steel));
    panel(c,[-7,6,11,5,9,9,4,11,-1,10,-5,8],bone);oval(c,2,6,8,1.7,shadow);
    const fall=ease((t-.19)/.34);drop(c,2.4,-3+9*fall,2.3-.9*fall,a);oval(c,2,6,1+4*p,.95,a);
  },
  hillStrata(c,p,t,a){
    // Three faces share one vein once the displaced rock settles.
    local(c,-3*(1-p),2*(1-p),-.16*(1-p),()=>{
      panel(c,[-14,7,-13,2,-10,0,-8,-4,-4,-5,-3,-2,-3,9,-11,9],'#92977c');
      thread(c,-13,4,-9,1,-3,1,brass,1.5);leaf(c,-9,-2,-.65,3,moss);
    });
    local(c,0,-5*(1-p),.13*(1-p),()=>{
      panel(c,[-3,9,-3,-5,0,-9,3,-10,6,-7,5,7,1,9],'#a79c85');
      panel(c,[1,-8,3,-10,6,-7,5,4,3,2,3,-4],shadow,ink,.6);
      thread(c,-3,1,1,-.5,5,-1,brass,1.5);
    });
    local(c,3*(1-p),-1*(1-p),.18*(1-p),()=>{
      panel(c,[5,7,5,-6,8,-4,9,-2,12,-1,14,3,14,6,10,8],'#8a8f79');
      thread(c,5,-1,9,-1,14,3,brass,1.5);thread(c,6,-5,8,-3,9,-2,shine,.85);
    });
  },
  tideWrack(c,p,t,a){
    pebble(c,-7,5,8,steel);pebble(c,1,7,6,'#a69c7e');
    local(c,-3+12*p,1-6*p,-.34+.76*p,()=>{
      panel(c,[-7,0,-4,-2,-1,-2,-2,-5,0,-4,2,-2,6,-3,7,-1,2,1,-4,2],wood,ink,.8);
      thread(c,-4,0,0,-1,5,-2,bone,.9);
      for(let j=0;j<2;j++)thread(c,-2+j*3,-1,-4+j*4,6+j,2+j*3,3-j,moss,1.65);
    });
    const y=3-8*p;thread(c,-14,y-2,-9,y+1,-6,y,water,2.1);
    thread(c,-6,y,-1,y-4,4,y-1,water,2.2);thread(c,4,y-1,11,y+2,14,y-2,shine,1.2);
    for(let j=0;j<3;j++)oval(c,-6+j*4,y+1.2+j%2,.95,.65,shine);
  },
  denTracks(c,p,t,a){
    for(let j=0;j<5;j++){c.save();c.globalAlpha*=1-p;track(c,(j%3-1)*6,-6+4*j,.7-j*.57,1.95,'#b49478');c.restore();}
    for(let j=0;j<4;j++){const u=ease((t-.16-.065*j)/.25);c.save();c.globalAlpha*=u;
      track(c,-8+j*4.8,6-j*3.5+(j%2?1:-1),.61,2.7-j*.18,a);c.restore();}
    thread(c,3,-9,7,-13,12,-10,wood,2.2);
  },
  karstFork(c,p,t,a){
    pebble(c,0,7,9,steel);
    panel(c,[-7,7,-8,-5,-5,-11,-3,-7,-4,5],chalk);
    local(c,4,4,.96*p,()=>panel(c,[-2,2,-2,-10,1,-14,3,-10,2,3],a));
    const ring=(1-p)*Math.sin(t*57);
    for(const side of [-1,1]){c.save();c.globalAlpha*=1-p;arc(c,side*(7+ring),-4,4,6,side<0?2.2:-.9,side<0?4.1:1,water,1.25);c.restore();}
  },
  rubbleCourt(c,p,t,a){
    for(const side of [-1,1]){
      panel(c,[side*12,9,side*7,9,side*7,0,side*11,-2],wood);
      local(c,side*(8-2*p),-1+4*p,side*(-.22+.8*p),()=>panel(c,[-3,-5,2,-6,3,1,-2,2],'#b4a68b'));
      local(c,side*(5-2.1*p),-6+12*p,-side*(.53+p*.76),()=>panel(c,[-3,-4,2,-5,3,1,-2,2],a));
    }
    local(c,0,-8+15*p,.46*p,()=>panel(c,[-3,-3,3,-3,1.8,2,-1.5,2],brass));
  },
  barrowLatch(c,p,t,a){
    openDoor(c);beam(c,-7+9*p,1,3+9*p,0,2.5,brass);
    c.save();c.globalAlpha*=1-.92*p;
    for(const side of [-1,1])blade(c,side*(9+2*p),-6,-side*(1+.24*p),9,a);c.restore();
  },
  brokenGrip(c,p,t,a){
    panel(c,[-9,6,-8,-2,-5,-5,1,-6,6,-1,6,5,0,9],wood);
    for(let j=0;j<3;j++)local(c,-4+j*4,-2-j%2,-.22-.47*p,()=>{
      rod(c,0,1,0,-3-j%2,wood,2.8);rod(c,0,-3-j%2,2.4*(1-p),-3-j%2-3.6*p,a,2);
    });
    for(const side of [-1,1])local(c,2+side*(3+3*p),1+8*p,side*.6*p,()=>rod(c,-2,0,2,0,steel,2.7));
    rod(c,-7,6,-3,8,brass,1.6);
  },
  briarPass(c,p,t,a){
    panel(c,[-8,10,-3,3,0,1,1,-4,4,-9,7,-11,5,-4,4,1,2,5,-1,10],'#afa382',ink,.65);
    pebble(c,-3,8,3.3,chalk,-.34);pebble(c,.5,3,2.3,chalk,-.27);pebble(c,3,-2,1.6,chalk);
    for(const side of [-1,1])local(c,side*9,8,side*.65*p,()=>{
      thread(c,side*2,2,-side*3,-5,-side*7,-15,wood,2.9);
      thread(c,side,-1,side*6,-6,side*2,-12,wood,1.8);
      horn(c,-side,-3,side*.4,3.4,a);horn(c,-side*4,-8,-side*.8,3.4,a);
      horn(c,side*3,-6,.35,2.1,a);leaf(c,-side*5,-12,side*.7,3.1,moss);
    });
  },
  lanceRank(c,p,t,a){
    for(let j=0;j<3;j++)local(c,-8+j*7,9-j%2,-.19+j*.11,()=>{
      rod(c,0,0,0,-12,wood,1.9);
      local(c,p*(j%2?-2:3),-13+8*p,-p*(1.1+j*.3),()=>{gem(c,0,-2,2.3,4.8,a);rod(c,-1.5,1,1.5,1,brass,1);});
    });
  },
  emptyPod(c,p,t,a){
    beam(c,0,11,0,4,2.4,wood);
    for(const side of [-1,1])local(c,0,5+2*p,side*.88*p,()=>{
      panel(c,[0,-14,side*5,-11,side*8,-6,side*7,0,side*2,4,0,3,side*2,-3],a);
      thread(c,side,-11,side*6,-5,side*3,0,shine,1);
    });
    local(c,-10+9*p,3-3*p,1.37,()=>{rod(c,0,6,0,-1,wood,1.9);panel(c,[-2.4,-1,0,-9,2.4,-1],steel);});
    c.save();c.globalAlpha*=p;thread(c,-5,3,-4,11,4,5,bone,1.35);c.restore();
  },
  salvageTray(c,p,t,a){
    panel(c,[-13,0,12,-1,14,8,10,10,-12,10],wood);panel(c,[-11,1,11,.5,11,6,-10,7],shadow);
    for(let j=0;j<2;j++)rod(c,-3+j*7,1,-3+j*7,7,brass,.95);
    cog(c,-8,4-12*(1-p),3.6,p*1.3);
    local(c,0,4-16*(1-p),-.33+.34*p,()=>{for(let j=0;j<3;j++)arc(c,0,-2+j*1.4,2.2,1.2,.16,5.85,steel,1.1,-.2);});
    local(c,7,4-10*(1-p),.8-p*.52,()=>{rod(c,0,-2,0,2,steel,1.6);oval(c,0,-2,2,1.1,a);});
  },
  lastVoice(c,p,t,a){
    for(const side of [-1,1])thread(c,0,9,side*14,7,side*10,-10,brass,2.8);
    rod(c,-10,-8,10,-8,wood,2);
    for(const side of [-1,1]){
      thread(c,side*5,-7,side*(6+4*p),-2+5*p,side*(4+3*p),2+2*p,bone,1.15);
      thread(c,side*4,7,side*(4+4*p),5,side*(4+4*p),2+4*p,bone,.95);
    }
    thread(c,0,-8,Math.sin(t*48)*struck(t,.19,.56)*3,0,0,8,a,1.6);
  },
  courtMasks(c,p,t,a){
    for(const side of [-1,1]){const x=side*6;beam(c,x,9,x,-6,1.8,brass);
      local(c,x+side*3*p,-5+9*p,side*.62*p,()=>{
        c.scale(1-.54*p,1);panel(c,[-5,-4,1,-6,5,-4,5,0,1,6,-2,5,-5,1],side<0?a:bone);
        rod(c,-3.5,-1,-1.5,0,ink,1);rod(c,1.4,0,3.2,-1,ink,1);});
    }
    thread(c,-8,10,0,11,8,10,wood,1.7);
  },
  oneInstant(c,p,t,a){
    arc(c,0,1,10,10,-2.7,1.7,brass,1.5);
    for(let j=0;j<3;j++)local(c,0,1,-.12+(j-1)*1.05*(1-p),()=>{
      panel(c,[-1,1,-1.2,-6,0,-11,1.4,-6,1,1],j===1?a:j===2?steel:bone);
    });oval(c,0,1,2.2,2.2,brass);rod(c,-5,9,5,9,wood,1.8);
  },
  trueHour(c,p,t,a){
    cog(c,-4,-3,7.3,.33+1.54*ease((t-.28)/.52));
    rod(c,-3,-11,8,-11,wood,1.8);thread(c,7,-11,8,-3,7,0+2*p,brass,1.15);
    local(c,7,2+7*p,.52*p,()=>{pebble(c,0,0,4.8,a);rod(c,-2,-1,1,1,ink,1.15);});
    local(c,-4,-3,Math.sin((t-.28)*15)*p*.52,()=>{rod(c,0,2,0,12,brass,1.1);oval(c,0,13,2.7,2,steel);});
  },
  hiveHusks(c,p,t,a){
    for(let j=0;j<3;j++){
      const x=(j-1)*7,y=j===1?-3:2;
      panel(c,[x-4,y-2,x-1,y-5,x+3,y-3,x+4,y+1,x+1,y+4,x-3,y+3],shadow,wood,1.45);
      for(const side of [-1,1])local(c,x+side*(.8+2*p),y+2+2*p,side*(.3+.99*p),()=>{
        leaf(c,0,-2,-1.32,3.6,j===1?a:'#af9966');});
    }
  },
};
