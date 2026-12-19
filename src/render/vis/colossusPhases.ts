import type { ColossusPart } from '../../data/colossusPhases';
import { ink, plate, sides, type Brush } from './arrivalBrush';

type Painting = (c:Brush,t:number,facing:number,opening:number)=>void;
type Pigments = readonly [string,string,string];
const ice: Pigments=['#426c80','#81b0bd','#daeeee'];
const glass: Pigments=['#48597a','#86b4cf','#e3eff4'];
const storm: Pigments=['#504658','#847185','#dac1df'];
const shell: Pigments=['#38483d','#6c8051','#bcc384'];
const crag: Pigments=['#544c43','#95856d','#d0b492'];

function at(c:Brush,x:number,y:number,a:number,draw:()=>void) {
  c.save(); c.translate(x,y); c.rotate(a); draw(); c.restore();
}
function oval(c:Brush,x:number,y:number,rx:number,ry:number,fill:string) {
  c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*Math.PI);c.fill();
}
function wash(c:Brush,x:number,y:number,rx:number,ry:number,color:string,alpha:number) {
  c.save();c.translate(x,y);c.scale(rx,ry);
  const light=c.createRadialGradient(0,0,0,0,0,1);
  light.addColorStop(0,color);light.addColorStop(1,color+'00');
  c.fillStyle=light;c.globalAlpha*=alpha;c.fillRect(-1,-1,2,2);c.restore();
}
function paired(c:Brush,draw:()=>void) {
  for(const side of sides){c.save();c.scale(1,side);draw();c.restore();}
}
function facet(c:Brush,path:string,ridge:string,p:Pigments) {
  plate(c,path,p[1],p[0],.79);ink(c,ridge,p[2],.82);
}

// Cindergait's roof is sintered shut during compression. The lip rolls
// away in recovery, revealing the coals under the same three clinker plates.
function furnace(c:Brush,t:number,open:number,spent:boolean) {
  const breath=.5+.5*Math.sin(t*(spent?2:4.8));
  // Dark clinker is the actor's rind. The heat travels in its connected
  // fissures; the crown of the plug never becomes a separate badge.
  wash(c,-1,0,15,9,'#8f4936',.68);
  const seam='M-14 2 L-9 .9 -6 -1.9 -2 -.4 1 -2.4 4 -1 8 -3 12 -2.2 M-6 -1.9 L-8 -5 -10 -5.8 M1 -2.4 L1 -6 3 -8 M4 -1 L6 2.7 10 4 M-2 -.4 L-3 3.6 -6 6.3';
  ink(c,seam,spent?'#a45a3a':'#b45a32',2.25);
  ink(c,seam,spent?'#dc8a46':'#ffc36d',.85);
  if(spent){
    plate(c,'M-10 1 Q-8 -3 -3 -3 L1 -4 6 -2 9 -.8 6 1.7 2 3 -4 2.1 -7 3Z','#a95031','#724833',.47);
    wash(c,-.7,0,6.5,2.9,'#ef9446',.70+.15*breath);
    ink(c,'M-7 .9 L-4 -.8 -1 -.2 2 -1.4 5 -.8','#ffd589',.72);
  } else {
    wash(c,.5,-1,7.8,4.6,'#ffb251',.45+.27*breath);
  }
  const shell: Pigments=['#6a493a','#965d43','#cc8b58'];
  at(c,-5,-2.6-(spent?2.9:breath*.48),spent?-.18:.03,()=>{
    facet(c,'M-7 .8 L-5 -1 -4 -3 0 -4.1 5 -2.2 7 .4 3 .1 .6 1.9 -3 .4 -5 2Z',
      'M-5 -1 L-3.2 -2.3 0 -2.8 3.8 -1.4',shell);
  });
  at(c,5.8,-1.8-(spent?3.3:breath*.7),spent?.32:-.06,()=>{
    facet(c,'M-5 -1.2 L-2.9 -4 1 -4.6 3 -2.7 6 -2.1 5 .8 2 .1 -.3 1.6 -2 .8Z',
      'M-2.8 -3 L.6 -3.7 3 -2',shell);
  });
  at(c,-.4,2.4+(spent?2.9:0),spent?-.15:.03,()=>{
    facet(c,'M-12 .1 L-8 -1.1 -5 .4 -2 -1.6 2 -.8 5 -2.6 10 -2.2 12 -.3 8 2.6 4 2.7 1 4 -3 3 -6 3.7 -10 2Z',
      'M-9 -.2 L-5 1 -1 -.7 2 -.2 5.4 -1.8 9 -1.5',shell);
  });
  if(!spent)for(let i=0;i<6;i++){
    const u=(t*.75+i*.211)%1;c.save();c.globalAlpha*=Math.sin(u*Math.PI);
    oval(c,-7+i*2.35-u*2.7,Math.sin(i*2)*2-u*(4+i%3),.58,.35,'#ffe19d');c.restore();
  }
}

function keels(c:Brush,t:number,open:number,spent:boolean) {
  paired(c,()=>{for(const [j,x] of [-8,-1,6].entries()){
    at(c,x,spent?3.2:4.7,(spent?.65:-.10)*open+.035*Math.sin(t*3+j),()=>{
      facet(c,'M-5 1 Q-3 -1 1 -1 L6 0 2 4 -5 11 -4 5Z','M-4 8 L1 2 5 .5',ice);
      plate(c,'M-4 8 L-.3 2 1 2 -3 6Z','#7ebbc9','#6698a9',.36);
    });
  }});
  if(spent){
    plate(c,'M-11 .5 L-5 -2 -.8 -.6 4 -2 10 0 6 1.1 1 .8 -3 2Z','#78b7c8','#416e81',.9);
    ink(c,'M-8 0 L-4 -.7 -.8 .5 3 -.6 7 .2','#d6edeb',.88);
  }else for(let i=0;i<5;i++){
    const u=(t*.77+i*.217)%1;
    at(c,-6-u*10,(i%2?-1:1)*(7+.5*i+u*2),-.14,()=>{
      c.globalAlpha*=Math.sin(u*Math.PI)*.82;ink(c,'M0 0 Q-2 .2 -4 1.2','#dbedf0',.65);
    });
  }
}

function coronet(c:Brush,t:number,open:number,spent:boolean) {
  const beat=(1+Math.sin(t*3.4))*.5;
  if(spent)wash(c,-1,0,9,7,'#77d6da',.46+.20*beat);
  at(c,-1,0,0,()=>{
    c.scale((spent?1:.62)*(.88+beat*.12),(spent?1:.62)*(.88+beat*.12));
    plate(c,'M-6 -1 L-2 -4 3 -3 6 0 2 4 -3 3Z',spent?'#83d1d9':'#668da6','#486778',.84);
    ink(c,'M-4 -.6 L-1 -2.1 2 -1.5','#defff4',.93);
  });
  for(let j=0;j<7;j++){
    const a=j*2*Math.PI/7+.20;
    at(c,Math.cos(a)*(spent?8.8:6.9),Math.sin(a)*(spent?7.8:5.5),a,()=>{
      c.rotate((spent?.63:-.15)*open);
      facet(c,'M-1 -2.4 L3 -2.8 8 -.8 10 0 7 1.5 2 2.5 -1 1.2Z','M.4 -1.5 L3 -.9 8.5 -.2',glass);
      ink(c,'M3 -.8 L2.1 1.7','#648397',.52);
    });
  }
}

function antlers(c:Brush,t:number,open:number,spent:boolean) {
  paired(c,()=>at(c,-5,4.5,(spent?.44:-.21)*open,()=>{
    facet(c,'M-4 -.6 Q0 -2 3 .5 L8 4 13 6 17 5 13 8 9 8 9 11 7 13 7 8 3 5 -1 4 -4 2Z',
      'M-2 0 Q1 0 4 2.8 L9 6 13 6.8',storm);
    ink(c,'M3 3 L5 6 5 9','#ba95c1',.69);
  }));
  if(!spent){
    const pulse=.45+.55*Math.sin(t*7)**2;
    wash(c,8,0,4.7,9,'#d9baff',.28+.25*pulse);
    c.save();c.globalAlpha*=pulse;
    const path=Math.sin(t*11)>0?'M10 -8 L7 -4 10 -3 5 1 9 2 8 6 11 8':'M10 -8 L11 -5 6 -2 10 -.2 7 3 10 5 11 8';
    ink(c,path,'#b58ace',2.4);ink(c,path,'#fff3ff',1.02);c.restore();
  }else paired(c,()=> {
    const u=(t*.78)%1;
    c.save();c.globalAlpha*=Math.sin(Math.PI*u);
    oval(c,7-11*u,7-3*u,1.5,.8,'#e5c2ec');c.restore();
  });
}

function scutes(c:Brush,t:number,open:number,spent:boolean) {
  plate(c,'M-13 0 Q-6 -5 3 -4 L13 -.5 Q3 5 -6 3Z',spent?'#ba8d57':'#696446','#564d3c',.8);
  if(spent)ink(c,'M-9 .2 Q-4 -1 1 1 T9 -.5','#e8c987',1.1);
  paired(c,()=>{for(const [j,x] of [-9,-3,3,8].entries()){
    at(c,x,spent?3.6+1.8*open:1.2+.32*Math.sin(t*3+j),(spent?.50:-.16)*open,()=>{
      facet(c,'M-3 .6 L-.7 -1.9 4 -2.7 5 0 1.4 4.4 -4 5.7 -2.6 3.1Z','M-2.1 .4 L1 -.9 3.5 -1.6',shell);
    });
  }});
}

function bellows(c:Brush,t:number,open:number,spent:boolean) {
  const breathe=.5+.5*Math.sin(t*(spent?2.3:3.9));
  const spread=(spent?2.3+1.15*breathe:4.5+2.7*breathe)*open;
  // Two fans of ribs take their roots from the neck. Warm intercostal tissue
  // appears only in the pleats between them and blends back into the hide.
  wash(c,-1,0,13,8,'#8d8853',.35);
  for(const side of sides){
    c.save();c.scale(1,side);
    for(let j=0;j<5;j++) {
      const x=-10+j*4.05, arch=Math.sin(Math.PI*(j+.6)/5.4);
      const h=1.4+arch*spread, root=2+.75*Math.cos(j);
      at(c,x,root,-.22+.085*j,()=>{
        c.fillStyle=spent?'#a49463':'#9ca566';c.beginPath();
        c.moveTo(-1.9,0);c.bezierCurveTo(-3.4,h*.38,-2.4,h-.1,1.6,h+1.1);
        c.bezierCurveTo(.7,h,2,h*.65,1,.25);c.closePath();c.fill();
        c.lineWidth=spent?.74:1.04;c.strokeStyle=spent?'#736e51':'#64794a';c.beginPath();
        c.moveTo(-1.7,.12);c.quadraticCurveTo(-3,h*.66,.95,h+.85);c.stroke();
        c.strokeStyle=spent?'#d3bc87':'#cad292';c.lineWidth=.56;c.beginPath();
        c.moveTo(-.8,h*.32);c.quadraticCurveTo(-1.5,h*.67,.9,h+.3);c.stroke();
      });
    }
    c.restore();
  }
  if(spent)ink(c,'M-11 .5 Q-6 -1.1 -2 .3 T5 .3 Q8 -.3 10 .5','#bba477',.85);
}

function fangs(c:Brush,t:number,open:number,spent:boolean) {
  paired(c,()=>{for(const [x,y,k] of [[-6,4,1],[1,5,.78]]){
    at(c,x,y,(spent?.62:-.46)*open+.06*Math.sin(t*3.9+x),()=>{
      c.scale(k,k);oval(c,.2,1.1,3.5,2.7,spent?'#bb885c':'#607453');
      plate(c,'M-2 0 Q1 -2 4 .8 Q8 3 12 -.3 L15 -4 Q15 2 11 5 Q5 8 -1 4Z','#c6baa1','#645e45',.88);
      ink(c,'M1 0 Q7 4 11 1.4','#e9dfb5',.86);
    });
  }});
}

function shoulders(c:Brush,t:number,open:number,spent:boolean) {
  paired(c,()=>at(c,0,8,(spent?.29:-.14)*open,()=>{
    oval(c,-1.2,-.5,5.4,3.9,spent?'#634b3a':'#635848');
    oval(c,-1,-.5,3.4,2.4,spent?'#bf9464':'#aa9675');
    for(const [x,angle] of [[-4,-.36],[3,.2]])at(c,x,spent?3.8:1.3,angle+(spent?.26:0),()=>{
      facet(c,'M-5 -1 L-2 -3 4 -2.4 6 .2 3 3.5 -3 4 -5 2Z','M-4 -.6 L-1 -1.8 3 -1.7',crag);
    });
    if(!spent)ink(c,'M-5 .4 L-1 -.6 4 -.4','#ecd19a',.79);
    else at(c,-1,2.4+.45*Math.sin(t*2.2),0,()=>ink(c,'M-3 -.5 Q-1 1.4 1.5 .7','#e4c796',.85));
  }));
}

function keystone(c:Brush,t:number,open:number,spent:boolean) {
  const lift=spent?0:open*(3.3+.43*Math.sin(t*3.3));
  wash(c,-1,0,15,9,'#695444',.62);
  ink(c,'M-12 5 L-9 2 -4 2 -1 -1 5 0 9 -2 13 -2 M-4 2 L-5 5 -9 8 M5 0 L7 3 11 5','#79644d',1.2);
  if(spent) {
    plate(c,'M-7 .4 L-4 -2.2 .4 -2.5 5 -.6 6 1.2 1.3 3 -3.4 2.3Z','#886844','#685541',.61);
    ink(c,'M-4 1 L-2 -1 1 -.9 3.5 .2','#d7b27b',.83);
  }
  for(const [x,y,rot] of [[-8,4,-.24],[7,1.6,.32],[-5,-4,-.07]]) {
    at(c,x,y,rot,()=>facet(c,'M-4 2 L-3 0 0 -2.2 3 -.8 4 1.4 1 2.5Z','M-2 .2 L0 -1.3 2 -.5',crag));
  }
  at(c,spent?-6.4*open:-.7,spent?3.3*open:-lift,spent?-.85*open:-.12,()=>{
    facet(c,'M-5.5 3.8 L-4 .8 -2.7 -5 1.1 -7 4.2 -4.6 4.4 -1.8 6.4 1.4 3.4 4.9 -.5 5.5Z',
      'M-4 1.7 L-2 -4.6 .9 -5.9 3.3 -4.3',crag);
    plate(c,'M1.1 -6.4 L3.9 -4.5 4.1 -1.6 6 1.5 3.2 4.5 .8 1.1Z','#736554','#695947',.45);
    ink(c,'M-4.3 2.8 L-1.1 3.6 2.8 2.7','#bb9b74',.68);
  });
}

function strata(c:Brush,t:number,open:number,spent:boolean) {
  const wobble=.18*Math.sin(t*2.5);
  for(let j=0;j<4;j++){
    const y=(j-1.5)*(spent?4.5:2.9);
    at(c,(j%2?1:-1)*(spent?2.1:.8),y+(spent?wobble:0),(j-1.5)*(spent?.13:.055)*open,()=>{
      plate(c,'M-13 1 L-10 -.6 -6 -.9 -3 -3 2 -1.4 7 -2.9 12 -.6 9 1.6 4 1.4 0 2.8 -4 1.6 -8 2.2Z',
        j%2?'#957e61':'#ad9674','#574b3e',.88);
      ink(c,'M-10 -.1 L-6 -.5 -3 -2 1.5 -.55 6.7 -1.8 10 -.6',spent?'#e1bd88':'#d7c09b',.82);
    });
  }
}

type Shape = (c:Brush,t:number,open:number,spent:boolean)=>void;
function stance(shape:Shape, spent=false):Painting {
  return (c,t,_bearing,open)=>shape(c,t,open,spent);
}
export const COLOSSUS_PHASE_ART:Record<ColossusPart,Painting>={
  magmaPressure:stance(furnace),bankedFurnace:stance(furnace,true),
  windKeels:stance(keels),spentKeels:stance(keels,true),
  raisedCoronet:stance(coronet),partedHeart:stance(coronet,true),
  stormAntlers:stance(antlers),spentAntlers:stance(antlers,true),
  faultScutes:stance(scutes),softScutes:stance(scutes,true),
  liftingRibs:stance(bellows),sunkenFlank:stance(bellows,true),
  shearFangs:stance(fangs),unhingedFangs:stance(fangs,true),
  bracedShoulders:stance(shoulders),looseSockets:stance(shoulders,true),
  liftingKeystone:stance(keystone),vacantKeystone:stance(keystone,true),
  risingStrata:stance(strata),fallenStrata:stance(strata,true),
};
