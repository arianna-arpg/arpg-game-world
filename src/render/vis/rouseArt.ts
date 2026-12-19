import { ease, ink, plate, sides, type Animation, type Brush } from './arrivalBrush';
import type { RouseMotif } from '../../data/worldMoments';

// In body space +X follows the face. Each drawing lives on the equipment,
// footing or anatomy that actually moves when this actor answers the wound.
function pose(c: Brush,x:number,y:number,angle:number,draw:()=>void):void {
  c.save(); c.translate(x,y); c.rotate(angle); draw(); c.restore();
}
function oval(c: Brush,x:number,y:number,rx:number,ry:number,fill:string):void {
  c.beginPath(); c.ellipse(x,y,rx,ry,0,0,Math.PI*2); c.fillStyle=fill; c.fill();
}
function trail(c:Brush,x:number,y:number,dx:number,dy:number,t:number,color:string):void {
  const v=ease(t);
  pose(c,x+dx*v,y+dy*v-3*Math.sin(v*Math.PI),v*.7,()=>{
    c.globalAlpha*=Math.sin(v*Math.PI);
    plate(c,'M-2 0 L-.5 -1.5 2 -1 1.4 1Z',color,'#594e45',.55);
  });
}

export const rouseArt:Record<RouseMotif,Animation>={
  brokenVotive(c,t){
    pose(c,1,9,-.12+1.05*ease(t/.47),()=>{
      plate(c,'M-5 2 H5 L3 5 H-3Z','#aa825c','#514138',1);
      plate(c,'M-2 2 L-2 -10 0 -12 2 -10 V2Z','#e6cb9d','#786046',.8);
      const flame=1-ease((t-.13)/.34);
      if(flame>.01)pose(c,0,-10,0,()=>{c.scale(1,flame);plate(c,'M-1 1 Q-5 -3 0 -9 Q1 -5 2 -4 Q5 0 1 1Z','#ffb55b','#b96c41',.65);});
    });
    pose(c,4,-8,-1.35+1.03*ease((t-.16)/.45),()=>{
      plate(c,'M-5 2 L0 1 Q8 0 13 -7 Q12 3 1 5 L-4 4Z','#b46b71','#502f40',1.1);
      ink(c,'M1 3 Q9 1 12 -4','#f0c0ab',1);ink(c,'M-2 0 V6','#d5ac77',2);});
  },
  goreBrace(c,t){
    const lean=ease(t/.53);
    for(const s of sides)pose(c,3+2*lean,s*8,s*(.38-.46*lean),()=>{
      c.scale(1,s);
      plate(c,'M-3 -2 Q2 -6 8 -4 Q15 -3 17 -9 Q19 0 11 3 Q5 5 -3 2Z','#c3a47b','#5a493f',1.15);
      ink(c,'M1 -2 Q9 -4 13 -3 M-1 1 L2 -2','#ebd6ae',1.1);});
    for(const s of sides)trail(c,2,s*10,-14,s*4,(t-.27)/.55,'#b09974');
  },
  calfKick(c,t){
    for(const s of sides)pose(c,-7,s*7,s*.37,()=>{
      const beat=Math.max(0,(t-(s+1)*.1)/.7),kick=Math.sin(Math.min(1,beat)*Math.PI);
      pose(c,-5*kick,0,s*.45*kick,()=>{
        plate(c,'M4 -2 Q0 -5 -4 -2 L-7 0 -10 -2 -12 1 -8 5 -4 4 1 1Z','#997952','#514335',1.05);
        plate(c,'M-8 0 L-11 -3 -14 -2 -14 0 -11 1 -14 2 -13 4 -10 4 -7 2Z','#c0a47c','#524637',.85);});
      const push=ease((t-(s+1)*.08)/.45);c.translate(-6-9*push,0);
      ink(c,'M-4 -1 Q1 -3 5 -1 M-6 2 Q0 0 2 2','#665243',2.3);
      ink(c,'M-6 0 Q-1 -2 3 -1','#c6b699',1.0);
      for(let j=0;j<3;j++)trail(c,-1,0,-7-4*j,(j-1)*4,(t-j*.07)/.66,'#ccb694');});
  },
  nockedYew(c,t){
    const pull=ease(t/.58);
    pose(c,6+2*pull,3,-.68+.67*pull,()=>{
      ink(c,'M-3 -13 Q5 -11 6 0 Q5 11 -3 13','#473d33',3.1);
      ink(c,'M-3 -13 Q5 -11 6 0 Q5 11 -3 13','#c6a36f',1.6);
      c.beginPath();c.moveTo(-3,-13);c.lineTo(-3-8*pull,0);c.lineTo(-3,13);c.strokeStyle='#e0d6b4';c.lineWidth=.9;c.stroke();
      c.translate(-6*pull,0);ink(c,'M-6 0 H16','#6b503a',2);ink(c,'M-5 -.4 H15','#e8c997',.8);
      plate(c,'M14 -2.5 L20 0 14 2.5 15 0Z','#b6c6c0','#526264',.8);
      plate(c,'M-8 -2 L-4 -2 -1 0 -4 2 -8 2 -5 0Z','#876b54','#544537',.65);});
  },
  pilgrimSatchel(c,t){
    const swing=ease(t/.36),flutter=Math.sin(17*t)*(1-.5*t);
    pose(c,-6-3*swing,8,.12-.64*swing+.11*flutter,()=>{
      ink(c,'M2 -6 Q7 -13 13 -8','#574636',2.6);ink(c,'M2 -6 Q7 -12 13 -8','#ceb383',1);
      plate(c,'M-7 -5 Q0 -8 6 -4 L7 4 Q3 10 -7 7 L-9 1Z','#956b4a','#483c32',1.25);
      plate(c,'M-7 -4 Q-1 -7 6 -4 L4 0 -5 2Z','#c29460','#6c5039',.9);
      plate(c,'M-1 -2 H2 V2 H-1Z','#e2bd75','#66503a',.75);
      for(const s of sides)pose(c,-6,s*2,s*.19*flutter,()=>{ink(c,'M0 0 Q-5 2 -10 -2 T-16 -3','#dfbd84',1.65);});});
  },
  heelFurrow(c,t){
    const skid=ease(t/.55);
    pose(c,-7,9,-.60,()=>{
      c.scale(.1+.9*skid,1);
      ink(c,'M-17 4 Q-3 6 4 3 Q12 0 9 -7 M-12 8 Q-2 10 5 6','#56483d',3.4);
      ink(c,'M-16 3 Q0 5 5 1 Q11 -2 9 -7 M-11 7 Q-3 8 3 6','#d2bb93',1.7);
      ink(c,'M-12 4 L-15 6 M5 3 L8 5 M8 -5 L12 -6','#b2946f',1.25);
      for(let i=0;i<4;i++)trail(c,6,1,4+i*2,i*2-5,(t-i*.06)/.7,'#c6a17a');});
  },
  watchBuckler(c,t){
    const brace=ease(t/.48);pose(c,2+6*brace,6-3*brace,-.8+.85*brace,()=>{
      plate(c,'M-6 -10 L4 -11 10 -5 9 6 1 12 -6 8 -9 0Z','#526e65','#423e35',1.25);
      ink(c,'M-5 -8 L4 -9 7 -5 M7 4 L1 9 -4 6','#d2bc8b',1.25);
      plate(c,'M-5 1 L0 -4 5 0 4 1 4 5 H-3 V1Z','#d7b36d','#66573d',.85);
      ink(c,'M-1 4 V1 H1 V4','#745e3b',.9);});
  },
  tidalConch(c,t){
    const blow=ease(t/.50);
    pose(c,3+4*blow,7,-.65+.72*blow+.08*Math.sin(20*t),()=>{
      plate(c,'M-10 2 L-12 1 -10 -2 -6 -3 Q-4 -11 3 -9 L5 -12 7 -7 10 -8 10 -3 14 -4 11 2 13 4 8 7 Q3 12 -3 7Z','#ba927c','#514945',1.15);
      ink(c,'M-4 3 Q-7 -4 -1 -6 Q6 -8 7 -2 Q8 4 3 5 Q-1 6 -2 2 Q-2 -1 1 -1 Q4 -2 3 1','#f1ccb0',1.45);
      ink(c,'M8 -3 L10 -5 M7 3 L10 1 M6 6 L8 5','#837563',1.1);
      for(let i=0;i<3;i++)trail(c,10,0,5+2*i,-3-i*2,(t-.25-i*.07)/.58,'#9bcec6');});
  },
  tollSteel(c,t){
    const draw=ease(t/.54);
    pose(c,-2,7,-.27,()=>{
      plate(c,'M-12 -2 L2 -2 3 2 -10 3 -13 1Z','#815d44','#463c35',1);
      ink(c,'M-10 0 H0','#c89868',1);ink(c,'M1 -3 V3','#dabf80',2);
      pose(c,-9+14*draw,0,-.48*draw,()=>{
        if(draw>.01){c.save();c.scale(draw,1);plate(c,'M-2 -1.5 L12 -2 19 -1 13 2 -2 1.5Z','#9eacb3','#424955',1);ink(c,'M0 .5 L15 -.5','#f5e5cd',1);c.restore();}
        ink(c,'M-6 0 H-1','#a77750',2.4);ink(c,'M-1 -3 V3','#d7b372',1.9);});});
  },
  titheBrand(c,t){
    const bite=ease(t/.52);pose(c,2,-7,-.52+.43*bite,()=>{
      ink(c,'M-11 0 H1','#554440',3.5);ink(c,'M-9 -.5 H1','#c88f63',1.4);
      for(const s of sides)pose(c,0,0,s*(.48-.42*bite),()=>{
        c.scale(1,s);plate(c,'M-1 -2 Q3 -7 10 -6 L13 -9 12 -2 9 0 8 -3 4 -3 1 0Z','#985344','#513c40',1);
        ink(c,'M2 -3 Q6 -6 10 -4 L12 -6','#ffbb77',1.2);});
      oval(c,8,0,2+bite,2.1,'#f1a154');});
  },
  sphinxKeystone(c,t){
    const open=ease((t-.10)/.52);
    pose(c,7,0,0,()=>{
      for(const s of sides)pose(c,0,s*(1+3*open),0,()=>{
        c.scale(1,s);plate(c,'M-8 0 L-4 -4 2 -6 9 -2 10 1 2 -1 -4 2Z','#b89a74','#514b40',.9);
        ink(c,'M-5 -1 L2 -4 7 -2','#ebd4a2',1);});
      pose(c,0,0,0,()=>{c.scale(1,.12+.88*open);plate(c,'M-6 0 Q0 -7 7 0 Q1 6 -6 0Z','#82c3ae','#4d6259',1);oval(c,1,0,1.25,2.5,'#393d35');});
      for(let i=0;i<3;i++)trail(c,-4+i*3,3,-2+i,7+i,(t-i*.09)/.63,'#d5ba88');});
  },
  hoardScutes(c,t){
    for(let i=0;i<4;i++)pose(c,3-i*4,1-i%2,.12,()=>{
      const lift=ease((t-i*.095)/.4);
      ink(c,'M-4 -5 Q0 -7 4 -4 M-4 5 Q0 7 4 4','#ed9356',1.5);
      for(const s of sides)pose(c,-i*.3,s*lift*3,s*lift*.26,()=>{
        c.scale(1,s);plate(c,'M-4 0 Q-5 -4 -2 -8 L3 -9 5 -5 3 -1Z','#96513e','#583c34',1);
        ink(c,'M-2 -6 L2 -7 4 -5','#d59270',.9);
        if(lift>.03){c.globalAlpha*=lift;ink(c,'M-3 -2 Q0 -3 3 -2','#ffab68',1.6);}});
      trail(c,-3,5,-5,5,(t-i*.095-.12)/.62,'#d49d69');});
  },
  rimeShoulders(c,t){
    const crack=ease(t/.36),shed=ease((t-.30)/.56);
    for(const s of sides)pose(c,-3-shed*(s<0?5:3),s*(8+(s<0?8:5)*shed),s*(.08+.40*shed),()=>{
      c.scale(s<0?.89:.78,s*.84);plate(c,'M-10 -2 L-4 -7 3 -6 9 -2 8 2 4 5 -2 3 -8 5Z','#9db9c6','#526a7e',1);
      ink(c,'M-8 -2 L-3 -5 3 -4 6 -2','#e9f2e9',1.25);
      c.scale(.15+.85*crack,1);ink(c,'M-9 1 L-3 -1 -1 1 3 -3 5 -1 8 -2','#506a83',1.55);
      trail(c,-5,2,-3,7,(t-.32)/.65,'#c9e3e6');});
  },
  resinLids(c,t){
    const open=ease((t-.08)/.49);
    for(const s of sides)pose(c,6,s*6,s*.30,()=>{
      c.scale(1,s);oval(c,0,0,6,1+3*open,'#544232');
      oval(c,1,0,2.5,.5+2.6*open,'#c7a54e');oval(c,1.5,.15,1.35,.4+1.8*open,'#352d23');oval(c,2,-.8,.7,.7,'#ffedb1');
      pose(c,-1,-3*open,-.25*open,()=>{plate(c,'M-6 0 Q-5 -5 1 -5 Q6 -4 7 0 L3 .5 0 -.5 -3 1Z','#ad853e','#604d35',.9);ink(c,'M-3 -3 Q1 -5 4 -3','#efd38a',1);});
      if(t<.77){c.globalAlpha*=1-ease((t-.45)/.32);ink(c,'M-2 -2 Q-3 0 -2 3 M4 -2 Q3 0 4 2','#e8ba61',1);}});
  },
};
