import { FIELD_DEVICES, RETURN_TOKENS, type ReturnToken, type FieldDevice, type QuestFieldArt } from '../../data/questFieldArt';
import { paintVocationDeed } from './vocationDeeds';
import { STRUCTURES } from '../../data/structures';
import type { EffectVoiceFlash } from './effectVoice';
import { ease, oval, panel, quartermasterCottage, thread } from './odysseyBrush';

type Brush=CanvasRenderingContext2D;
const tau=2*Math.PI, ink='#393330', iron='#859698', brass='#c69e61', bone='#e3d1ab', pale='#f0dbac';
function arc(c:Brush,x:number,y:number,rx:number,ry:number,start:number,end:number,color:string,width:number,tilt=0){
  c.beginPath();c.ellipse(x,y,rx,ry,tilt,start,end);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function linked(c:Brush,x:number,y:number,angle:number,scale=1){
  arc(c,x,y,2.8*scale,1.55*scale,0,tau,ink,2.35*scale,angle);
  arc(c,x,y,2.8*scale,1.55*scale,0,tau,'#b2b7ba',1.1*scale,angle);
}
function cog(c:Brush,x:number,y:number,r:number,turn:number){
  const teeth:number[]=[];
  for(let i=0;i<32;i++){const a=turn+i*tau/32,rad=i%4<2?r:r*.79;teeth.push(x+Math.cos(a)*rad,y+Math.sin(a)*rad);}
  panel(c,teeth,'#a7814e',ink,.9);
  arc(c,x,y,r*.5,r*.5,0,tau,pale,1);oval(c,x,y,r*.19,r*.19,ink);
}
function leaf(c:Brush,x:number,y:number,angle:number,size:number){
  c.save();c.translate(x,y);c.rotate(angle);
  panel(c,[-size,0,0,-size*.45,size,0,0,size*.40],'#a7b177','#655c3e',.65);c.restore();
}
function tooth(c:Brush,x:number,y:number,side:number){
  panel(c,[x,y,x+side*2.8,y-1,x+side*1.8,y-4.5],bone,'#766b54',.7);
}
/** Same local coordinates on the living prisoner and the release flash. */
export function paintQuestBinding(c:Brush,radius:number,device:FieldDevice,progress:number):void{
  const open=ease((progress-.07)/.56),drop=ease((progress-.43)/.40),s=radius/15;
  c.save();c.scale(s,s);c.lineJoin='round';c.lineCap='round';c.globalAlpha*=1-ease((progress-.58)/.26);
  switch(device){
    case 'ratchet': {
      const end=2+open*11;
      for(const side of [-1,1]){
        const x=side*13;
        panel(c,[x-2,0,x+2,-1,x+2,11,x-2,11],'#786046');
        thread(c,x,6,side*8,7+drop*3,side*end,5+drop*5,'#503e33',4);
        thread(c,x,5,side*8,6+drop*3,side*end,4+drop*5,'#c7a071',1.3);
      }
      cog(c,-12,4,5.7,open*2.6);thread(c,-14.5,1,-16,-1,-16+3*open,-4,iron,2.5);
      panel(c,[10,2,15,1,16,6,12,7],iron);break;
    }
    case 'fetters': {
      for(const side of [-1,1]){
        const x=side*(9+open*4),y=3+drop*6;
        arc(c,x,y,4,4.7,-1.5+open*.8,4.65-open*1.5,ink,3,side*.35);
        arc(c,x,y,4,4.7,-1.5+open*.8,4.65-open*1.5,'#b8bbc4',1.6,side*.35);
        for(let j=0;j<3;j++){
          const u=(j+1)/3;linked(c,x-side*(8-6*open)*u,y+3+Math.sin(u*1.8)*(2+drop*5),side*(.15+.7*u+open),.72);
        }
      }break;
    }
    case 'rawhide': {
      for(const side of [-1,1]){
        const x=side*(10+3*open),y=drop*7;
        panel(c,[x-side*2,y+6,x-side*3,y+2,x,y-4,x+side*2,y-7,x+side*2,y-1,x+side,y+6],bone);
        thread(c,x,4+y,side*7,10+6*open,side*(.5+8*open),6+drop*4,'#704d36',2.8);
        thread(c,x,5+y,side*9,-2-open*4,side*(1+7*open),4-drop,'#d1a071',2);
      }
      if(open<.99){c.save();c.globalAlpha*=1-open;for(let j=0;j<3;j++)thread(c,-2+j,4,1+j,6,-1+j,7,brass,1.2);c.restore();}
      break;
    }
    case 'brand': {
      for(const side of [-1,1]){
        c.save();c.translate(side*(2+7*open),4+drop*6);c.rotate(side*open*.45);
        panel(c,[0,-2,side*5,-3,side*10,-8,side*12,-7,side*10,-1,side*6,3,0,3],'#575958');
        thread(c,side,0,side*6,0,side*10,-5,'#e99158',1.3);
        oval(c,side*6,0,1.2,1.1,brass);c.restore();
      }
      c.save();c.globalAlpha*=Math.sin(Math.PI*open);for(let j=0;j<5;j++)oval(c,(j-2)*(1+open*2),4-open*(4+j%3*3),1.2,.7,'#ffd083');c.restore();break;
    }
    case 'briar': {
      for(const side of [-1,1]){
        c.save();c.translate(side*3*open,4+drop*5);c.rotate(side*.5*open);
        thread(c,side*13,-9,side*17,5,side*(1+6*open),7,'#4c4636',4);
        thread(c,side*13,-9,side*17,5,side*(1+6*open),7,'#a68b57',2.1);
        for(let j=0;j<3;j++){const x=side*(12-j*3),y=1+j*1.6;panel(c,[x,y,x+side*3,y-4,x+side*2,y],brass,ink,.65);}
        leaf(c,side*13,-7,side*.5,3.8);c.restore();
      }break;
    }
    case 'husk': {
      for(const side of [-1,1]){
        c.save();c.translate(side*5*open,3+drop*4);c.rotate(side*open*.6);
        c.beginPath();c.moveTo(side*2,-12);c.bezierCurveTo(side*18,-11,side*17,7,side*3,11);
        c.quadraticCurveTo(side*13,0,side*2,-12);c.closePath();c.fillStyle='#9a9b60';c.fill();c.strokeStyle=ink;c.lineWidth=1.15;c.stroke();
        for(let j=0;j<3;j++)thread(c,side*(4+j),-9+j*4,side*12,0+j*2,side*(6+j),8-j,'#e4dcaa',.9);
        c.restore();
      }
      c.save();c.globalAlpha*=(1-open)*.8;
      for(let j=0;j<3;j++)thread(c,-9,3+j*2,0,8+j,10,1+j*2,'#e9e5b4',.85);c.restore();break;
    }
    case 'jaw': {
      for(const side of [-1,1]){
        c.save();c.translate(0,9+drop*6);c.rotate(side*open*.78);
        thread(c,0,0,side*12,0,side*14,-10,'#675e4c',4.8);
        thread(c,0,-.3,side*12,-1,side*14,-10,'#d7bf99',2.9);
        for(let j=0;j<3;j++)tooth(c,side*(4+j*3.1),-1-j*1.3,side);c.restore();
      }oval(c,0,9+drop*6,2.2,2,brass);break;
    }
  }
  c.restore();
}
export { token as paintQuestToken };
function token(c:Brush,device:FieldDevice,t:number){
  const awake=ease(t),color=FIELD_DEVICES[device];
  switch(device){
    case 'ratchet':cog(c,0,0,7.5,.35+awake*.8);thread(c,-6,3,-8,4,-10,2,iron,2.3);break;
    case 'fetters':linked(c,-3,1,-.6,1.65);linked(c,4,-2,-.7,1.55);break;
    case 'rawhide':
      panel(c,[-9,5,-4,-2,-4,-5,-2,-9,0,-4,-1,0,5,-3,9,-8,7,-1,0,5],bone);
      for(let j=0;j<3;j++)thread(c,-5+j,0,-2+j,1,-2+j,4,'#a67951',1.4);break;
    case 'brand':
      c.save();c.rotate(-.35);thread(c,-6,9,-3,4,0,0,iron,2.8);
      panel(c,[-5,-1,1,-8,7,-3,2,3],ink,'#aa7350',1.6);
      thread(c,-2,-1,1,-3,4,-3,color,1.5);c.restore();break;
    case 'briar':
      thread(c,-8,7,-4,3,-2,1,'#9f875e',2.8);thread(c,-2,1,3,-1,5,-8,'#be9e68',2.6);
      leaf(c,5,-6,-.4,4);leaf(c,-3,0,.65,3.6);panel(c,[0,0,4,-1,5,-5],'#bca46f');break;
    case 'husk':
      panel(c,[0,-10,5,-6,7,1,4,7,0,10,-5,5,-6,-3],'#9d9a5d');
      for(const side of [-1,1])thread(c,0,-8,side*8,0,0,8,'#e3d69e',1.35);
      thread(c,0,-8,1,1,0,8,'#756840',1.3);break;
    case 'jaw':
      thread(c,-8,2,0,10,9,-3,'#806b51',4.8);thread(c,-8,1,0,9,9,-4,bone,2.9);
      for(let j=0;j<4;j++)tooth(c,-6+j*3.7,3-Math.abs(j-1.3),1);break;
  }
}
function track(c:Brush,device:FieldDevice,x:number,y:number){
  const color=FIELD_DEVICES[device];c.save();c.translate(x,y);
  switch(device){
    case 'ratchet':panel(c,[-2,-1.7,2,-1.7,2,.8,0,1.7,-2,.8],color,ink,.55);break;
    case 'fetters':linked(c,0,0,-.4,.65);break;
    case 'rawhide':case 'brand':
      for(const side of [-1,1])oval(c,.15,side*1.1,1.9,.75,color,side*(device==='brand'?.65:.18));break;
    case 'briar':leaf(c,0,0,.2,2.6);break;
    case 'husk':for(let j=-1;j<=1;j++)thread(c,-1,j*.6,0,j*.8,2,j*1.5,color,.85);break;
    case 'jaw':oval(c,-.5,0,1.5,1.2,color);for(let j=-1;j<=1;j++)oval(c,1.5,j, .65,.55,color);break;
  }
  c.restore();
}
function trail(c:Brush,f:EffectVoiceFlash,device:FieldDevice,t:number){
  // The light rim establishes a pocket compass. The footprints are in map space.
  const extend=ease((t-.10)/.55);
  arc(c,0,0,12,12,-Math.PI*.77,Math.PI*.62,brass,1.5);
  panel(c,[-2,-12,0,-15,2,-12],pale,ink,.7);
  c.save();c.scale(.85,.85);token(c,device,extend);c.restore();
  if(f.chartBearing===undefined)return;
  c.save();c.rotate(f.chartBearing);
  for(let j=0;j<3;j++){
    const p=ease((extend-j*.23)/.39);if(!p)continue;
    c.save();c.globalAlpha*=p;track(c,device,14+j*3.8,-1.2+j%2*2.2);c.restore();
  }
  c.save();c.globalAlpha*=ease((t-.44)/.20);
  panel(c,[22,-2.8,28,0,22,2.8,23,0],pale,ink,.9);c.restore();c.restore();
}
// Use the same footprint as the player's destination in Lastlight.
const oracleStones=[...(STRUCTURES.oracle_site.props??[])].sort((a,b)=>a.y-b.y);
function stones(c:Brush,x:number,y:number,scale:number){
  c.save();c.translate(x,y);c.scale(scale,scale);
  for(const prop of oracleStones){
    const sx=prop.x*.20,sy=prop.y*.112+3;
    if(prop.anchor){
      panel(c,[sx-4,sy,sx-1,sy-2,sx+4,sy-1,sx+3,sy+1,sx-2,sy+2],'#b8a5be',ink,.7);
    }else if(prop.kind==='tombstone'){
      const lean=-sx*.12,h=(prop.radius??10)*.67;
      panel(c,[sx-2.4,sy,sx-1.8+lean,sy-h,sx+.5+lean,sy-h-1.2,sx+2+lean,sy-h+1,sx+2.4,sy],'#a6a999',ink,.85);
      thread(c,sx-.5,sy-1,sx-1+lean,sy-h*.62,sx+lean,sy-h,'#e4debe',1.05);
    }
  }
  c.restore();
}
function memory(c:Brush,device:FieldDevice,t:number){
  const draw=ease((t-.20)/.50),sink=ease((t-.43)/.35);
  c.save();c.translate(-9-2*sink,-4+3*sink);c.rotate(-.17*sink);c.globalAlpha*=1-.74*sink;
  token(c,device,draw);c.restore();
  c.save();c.globalAlpha*=ease(t/.30);stones(c,9,6,.91);c.restore();
  for(let j=0;j<3;j++){
    const u=ease((t-.18-j*.07)/.38);if(!u||u===1)continue;
    c.save();c.globalAlpha*=Math.sin(Math.PI*u);c.translate(-6+15*u,-4+8*u-6*Math.sin(Math.PI*u));c.scale(.66,.66);
    track(c,device,0,0);c.restore();
  }
  c.save();c.globalAlpha*=ease((t-.35)/.32);c.translate(9,3+2*(1-sink));c.rotate(-.22*(1-sink));
  panel(c,[0,-5.5,4.3,-1,1.4,4.8,-2,4,-4.1,-1],'#363a4b','#cdb6dc',1.4);
  thread(c,-2,-1,.2,-3,1,-3.7,'#ead9e7',.9);c.restore();
}
function turnInLandmark(c:Brush,device:ReturnToken){
  if(RETURN_TOKENS[device].destination==='stones'){stones(c,0,0,.83);return;}
  quartermasterCottage(c);
}
export function paintHandInProof(c:Brush,device:ReturnToken,t:number){
  const draw=ease((t-.13)/.5),settle=ease((t-.39)/.39);
  switch(device){
    case 'gravecall':{
      thread(c,-14,-11,0,-12,13,-12,brass,2.2);c.save();c.translate(0,-10);
      c.rotate(Math.sin(t*13)*.47*(1-settle));
      c.beginPath();c.moveTo(-9,11);c.quadraticCurveTo(-6,8,-6,2);c.bezierCurveTo(-4,-5,4,-5,6,2);
      c.quadraticCurveTo(6,8,9,11);c.closePath();c.fillStyle='#a4a58c';c.fill();c.strokeStyle=ink;c.lineWidth=1.3;c.stroke();
      oval(c,0,11,9,2.3,'#545c54');oval(c,0,12.5,2.1,2.6,brass);c.restore();
      for(const side of [-1,1])thread(c,-2+side*2,4+side*draw*2,-2+side*3,9+settle,-2+side*(2+3*draw),13+side*4*settle,'#cfb58c',1.3);break;
    }
    case 'keepsakes':{
      const lid=-3-8*draw;
      panel(c,[-13,-2,12,-3,14,6,11,10,-11,10],'#89715b');
      panel(c,[-13,lid,-10,lid-4,9,lid-4,12,lid,11,lid+2,-12,lid+2],'#937c78');
      panel(c,[-11,0,10,-1,11,5,-10,6],'#47414b');thread(c,-11,7,0,8,11,7,brass,1.4);
      for(let i=0;i<3;i++){
        const y=3-(5+i%2*2)*Math.sin(Math.PI*draw),x=-7+7*i;
        c.save();c.translate(x,y);c.globalAlpha*=ease((t-.12)/.22);
        arc(c,0,-2,.9,1.3,0,tau,brass,.85);
        if(i===0)oval(c,0,1,2.5,2.6,'#d29578');
        else if(i===1)panel(c,[0,-1,2.4,2,0,4,-2.4,2],'#91c6c4',ink,.65);
        else panel(c,[-2,-1,2,-1,2,2,0,4,-2,2],'#c2abce',ink,.65);c.restore();
      }break;
    }
    case 'depths':{
      for(const side of [-1,1]){
        panel(c,[side*14,-11,side*8,-10,side*9,-4,side*6,-3,side*8,2,side*7,9,side*13,10],'#707f7a');
        thread(c,side*12,-6,side*10,-2,side*12,-1,'#acb4a5',1.1);
      }
      thread(c,0,-13,0,-5,0,-6+15*draw,'#c8ae85',1.3);
      panel(c,[0,-7+15*draw,3,-3+15*draw,0,15*draw,-3,-3+15*draw],iron);
      for(let j=0;j<2;j++){
        const u=ease((t-.32-j*.14)/.35);c.save();c.globalAlpha*=Math.sin(Math.PI*u);
        arc(c,0,8-u*7,3+u*5,1.2+u,0,Math.PI,'#a6c9c5',1);c.restore();
      }break;
    }
    case 'unmade':{
      for(const side of [-1,1]){
        c.save();c.translate(side*4*settle,side*(1+3*settle));c.rotate(side*(.2+.48*settle));
        panel(c,[-8,side*11,8,side*11,7,side*7,1,side*.4,-1,side*.4,-7,side*7],'#668486');
        thread(c,-8,side*11,0,side*12,8,side*11,brass,2.4);
        thread(c,-5,side*7,-3,side*4,-1,side*3,'#c2d4cd',1.25);
        c.restore();
      }
      for(let j=0;j<6;j++){const u=(t*1.5+j/6)%1;c.save();c.globalAlpha*=Math.sin(Math.PI*u)*draw;
        oval(c,(j%3-1)*1.7+u*3,-2+16*u,1.15,.75,'#e9c788');c.restore();}break;
    }
  }
}

function handoff(c:Brush,device:ReturnToken,t:number){
  const returnHome=ease((t-.45)/.33);
  c.save();c.translate(-7*returnHome,-3*returnHome);c.scale(1-.33*returnHome,1-.33*returnHome);
  paintHandInProof(c,device,t);
  c.restore();
  c.save();c.globalAlpha*=returnHome;c.translate(10,6+3*(1-returnHome));
  turnInLandmark(c,device);c.restore();
}
export function paintQuestField(c:Brush,f:EffectVoiceFlash,t:number,art:QuestFieldArt):void{
  c.save();c.translate(f.pos.x,f.pos.y);c.lineCap='round';c.lineJoin='round';
  if(art.stage==='release'&&!art.bearing){
    paintQuestBinding(c,f.radius,art.device,t);
    c.save();c.globalAlpha*=ease((t-.32)/.28)*(1-ease((t-.80)/.20));
    stones(c,f.radius*1.14,-f.radius*1.00,1.05*f.radius/15);c.restore();
  }else{
    const s=art.bearing ? .84 : f.radius/36;
    c.scale(s,s);c.globalAlpha*=ease(t/.12)*(1-ease((t-.8)/.2));
    if(art.stage==='trail')trail(c,f,art.device,t);
    else if(art.stage==='memory')memory(c,art.device,t);
    else if(art.stage==='deed')paintVocationDeed(c,art.device,t,f.color);
    else if(art.stage==='handoff')handoff(c,art.device,t);
    else{
      c.globalAlpha*=f.omenAlpha??1;
      c.save();c.rotate(f.chartBearing??0);panel(c,[11,-3.2,18,0,11,3.2],pale);c.restore();
      token(c,art.device,ease(t/.54));stones(c,-7,7,.53);
    }
  }
  c.restore();
}
