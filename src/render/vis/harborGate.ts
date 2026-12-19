import type { GateMoment,GateRig } from '../../data/harborGateArt';
import type { EffectVoiceFlash } from './effectVoice';

type Ink=CanvasRenderingContext2D;
const dark='#38332e',oak='#946b49',hemp='#b59361',brass='#c8a061',iron='#596263',gold='#e2c48b';
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
function ease(x:number){const t=clamp(x);return t*t*(3-2*t);}
function oval(c:Ink,x:number,y:number,rx:number,ry:number,color:string,angle=0){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,angle,0,Math.PI*2);c.fill();
}
function line(c:Ink,coords:number[],color:string,width=1.3){
  c.beginPath();c.moveTo(coords[0],coords[1]);
  for(let i=2;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1]);
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function plate(c:Ink,coords:number[],color:string,edge=dark){
  c.beginPath();c.moveTo(coords[0],coords[1]);for(let i=2;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1]);c.closePath();
  c.fillStyle=color;c.fill();c.strokeStyle=edge;c.lineWidth=1;c.stroke();
}
function timber(c:Ink,x:number,y:number,xx:number,yy:number,width:number){
  line(c,[x,y,xx,yy],dark,width+1.5);line(c,[x,y,xx,yy],oak,width);
  line(c,[x-.4,y-.6,xx-.4,yy-.6],'#bd9463',.85);
}
/** The world prop and its moving suspension use the same mounting dimensions. */
export function musterHorn(c:Ink,r:number){
  c.save();c.scale(r/15,r/15);c.lineJoin='round';c.lineCap='round';
  oval(c,-1,5,14.8,5.5,'rgba(37,30,25,.34)',-.17);
  timber(c,-11,6,7,2,4.1);timber(c,-8,3,-8,-4,3.6);timber(c,5,3,5,-6,3.6);
  c.beginPath();c.moveTo(-13,0);c.bezierCurveTo(-10,6,-1,7,6,1);
  c.bezierCurveTo(9,-1,12,-3,14,-4);c.lineTo(8,-12);
  c.bezierCurveTo(7,-8,5,-5,2,-2);c.bezierCurveTo(-2,2,-7,3,-11,-1);c.closePath();
  const metal=c.createLinearGradient(0,-8,3,6);metal.addColorStop(0,'#76563e');metal.addColorStop(.40,'#d2ae70');metal.addColorStop(.66,'#a5804f');metal.addColorStop(1,'#765b43');
  c.fillStyle=metal;c.fill();c.strokeStyle=dark;c.lineWidth=1.15;c.stroke();
  oval(c,10.8,-8,5.8,2.65,brass,.94);oval(c,11.3,-8.4,4.6,1.65,'#433b32',.94);
  line(c,[-12,-.4,-13.8,-1.2],'#dfc79a',1.9);
  line(c,[-6,2.2,-5.4,5.1],brass,1.8);line(c,[2,-1.8,4.2,2.1],dark,1.55);line(c,[2.8,-2.4,5,1.5],gold,1.15);
  line(c,[-8.3,4.5,-8,7.5,-4.3,9.1,.4,8.2,3.6,4.1],'#704d34',1.45);
  c.restore();
}
function sound(c:Ink,t:number){
  for(let i=0;i<3;i++){
    const u=clamp((t-i*.14)/.6);if(u<=0||u>=1)continue;
    c.save();c.globalAlpha*=Math.sin(Math.PI*u)*.85;c.translate(11+12*u,-9-8*u);c.rotate(-.58);
    c.beginPath();c.moveTo(0,-3-u*3);c.quadraticCurveTo(2+u*3,0,0,3+u*3);c.strokeStyle=i===0?gold:brass;c.lineWidth=1.1;c.stroke();c.restore();
  }
}
function link(c:Ink,x:number,y:number,rx:number,ry:number,angle:number){
  c.beginPath();c.ellipse(x,y+.28,rx,ry,angle,0,Math.PI*2);c.strokeStyle='#303936';c.lineWidth=2.3;c.stroke();
  c.beginPath();c.ellipse(x,y,rx,ry,angle,0,Math.PI*2);c.strokeStyle='#80908c';c.lineWidth=1.5;c.stroke();
  c.beginPath();c.ellipse(x-.1,y-.15,rx,ry,angle,Math.PI*1.06,Math.PI*1.85);c.strokeStyle='#c9c7a9';c.lineWidth=.67;c.stroke();
}
function tackle(c:Ink,rig:GateRig,x:number,y:number,endX:number,endY:number){
  const len=Math.hypot(endX-x,endY-y);if(len<.6)return;
  c.save();c.translate(x,y);c.rotate(Math.atan2(endY-y,endX-x));
  if(rig==='hawser'){
    line(c,[0,0,len,0],dark,3.7);line(c,[0,0,len,0],hemp,2.65);
    for(let a=1;a<len-1;a+=3.9)line(c,[a-.6,.8,a+1.3,-.9],'#735437',.85);
    if(len>13){const mid=len*.55;oval(c,mid,0,2.8,1.8,'#c8a37b');line(c,[mid-.4,-1.6,mid-.4,1.6],'#755d43',.8);}
  }else if(rig==='chain'){
    const n=Math.max(1,Math.round(len/4.6)),step=len/n;
    for(let i=0;i<n;i++)link(c,(i+.5)*step,0,step*.58,i%2?1.55:.68,0);
  }else{
    timber(c,0,0,len,0,4.1);
    for(let a=5;a<len-1;a+=8.3)line(c,[a-1,1.6,a+.5,-1.7],a%2>1?'#e4cda3':'#ad6951',2.2);
  }
  c.restore();
}
function footing(c:Ink,rig:GateRig,x:number){
  if(rig==='hawser'){
    oval(c,x,0,3.4,2.6,'#554337');oval(c,x-.45,-1.2,2.5,2.1,'#a77b50');line(c,[x-2,.2,x+1.8,.8],hemp,1.2);
  }else if(rig==='chain'){
    plate(c,[x-3,-3,x+3,-3,x+3,2.8,x-3,2.8],iron);link(c,x,0,1.8,2.1,.2);
  }else{
    plate(c,[x-3.4,-3.3,x+2.8,-3.3,x+3.3,3.4,x-3,3.4],'#6d6c5a');
    for(const a of [-1.7,1.7])oval(c,x+a,1.8, .65,.65,gold);
  }
}
function flecks(c:Ink,t:number,hot:boolean){
  for(let i=0;i<9;i++){
    const u=clamp((t-.06-(i%4)*.047)/.65);if(!u||u>=1)continue;
    c.save();c.globalAlpha*=Math.sin(Math.PI*u);
    const x=Math.sin(i*2.3)*(3+10*u)+3*u,y=2-u*(4+i*1.8);
    oval(c,x,y,1+i%3*.32,.6+i%2*.25,hot&&i%3!==0?'#df9857':'#998c79',u+i);c.restore();
  }
}
function fastening(c:Ink,rig:GateRig,t:number,mode:'bar'|'ash'|'burn'|'restore'|'rebuild'){
  const burned=mode==='burn',ash=mode==='ash',repair=mode==='restore'||mode==='rebuild';
  const split=burned?ease((t-.15)/.46):ash?.70+.15*ease(t/.6):repair?1-ease((t-.19)/.52):1-ease(t/.48);
  for(const s of [-1,1]){
    const hinge=s*20;
    footing(c,rig,hinge);
    const mid=s*(.4+split*(ash||burned?6.5:3.6));
    const sag=split*(rig==='boom'?6:8);
    tackle(c,rig,hinge,0,mid,sag);
    if((burned||ash)&&split>.25){
      strokeEnds(c,rig,mid,sag,s,split);
    }
  }
  if(ash||burned){if(burned)scorching(c,t);flecks(c,t,burned);return;}
  const closing=1-split;
  if(closing>.02){
    c.save();c.globalAlpha*=closing;
    if(rig==='hawser'){for(let i=-2;i<=2;i++)line(c,[i-1,2.4,i+1,-2.4],i%2?hemp:gold,1.25);}
    else if(rig==='chain'){link(c,0,0,2.9,1.65,0);line(c,[1.3,-3.2,1.3,.5],brass,1.35);}
    else {plate(c,[-3,-2.7,3,-2.7,3,2.7,-3,2.7],iron);for(const x of [-1.6,1.6])oval(c,x,0,.75,.75,brass);}
    c.restore();
  }
  if(repair){
    const join=ease((t-.23)/.45);
    if(mode==='rebuild'){
      c.save();c.globalAlpha*=ease((t-.08)/.15)*ease((.90-t)/.18);
      if(rig==='hawser'){
        // A tapered marlinspike opens the lay and withdraws as the splice grips.
        const thread=Math.sin(Math.PI*join);
        c.translate(4.8-4*thread,-2.6+3*thread);
        plate(c,[-3,1.5,2,-3.4,4,-4.2,3.2,-2,-2.6,2.1],'#a9aaa0');
        line(c,[-2,1.6,-4,3.1,-4.5,4.7],hemp,.9);
      }else{
        // Two blows land at the joint. On the boom each blow seats a separate pin.
        const beat=clamp((t-.19)/.49)*2;
        const lift=Math.abs(Math.sin(Math.PI*beat));
        c.translate(rig==='boom'?(beat<1?-1.8:1.8):0,-.8-5*lift);
        c.rotate(-.4*lift);
        timber(c,.2,-.4,5.2,-6.1,1.45);
        plate(c,[-1.7,-1.9,.2,-2.6,2.1,-.5,.1,.9,-1.1,.7],rig==='boom'?'#bc8e5e':'#b5b6a2');
        if(lift<.35){line(c,[-1.5,.4,-2.7,1.2],gold,.65);line(c,[1.7,.6,2.7,1.1],gold,.65);}
      }
      c.restore();
    }else{
      c.save();c.globalAlpha*=ease((t-.06)/.16)*ease((.75-t)/.22);
      c.translate(-9.2,8.8);c.rotate(.32);
      plate(c,[-2.2,-1.6,-3.2,.3,-2.7,2.3,-1.4,3.1,2,2.5,2.6,.4,1.6,-1.8],'#956449');
      oval(c,-.15,-1.65,2.1,.75,'#433b31');line(c,[-2,-1.2,1.7,-.9],brass,.65);c.restore();
      const arrive=ease((t-.07)/.5);
      for(let i=0;i<3;i++){const u=clamp(arrive*1.5-i*.19);if(!u||u>=1)continue;
        shard(c,-9+i*3+9*u,10*(1-u)-4*Math.sin(Math.PI*u),1.15);}
    }
  }
}
function strokeEnds(c:Ink,rig:GateRig,x:number,y:number,s:number,k:number){
  if(rig==='hawser'){for(const i of [-1,0,1])line(c,[x,y,x-s*(2+k),y+i*1.5],hemp,.85);}
  else if(rig==='chain')line(c,[x,y,x-s*1.1,y-1.6],'#bdc0ae',1.1);
  else for(let i=0;i<3;i++)line(c,[x,y-1.4+i*1.3,x-s*(1.5+i%2),y+i-1.2],'#d4b58b',.9);
}
function shard(c:Ink,x:number,y:number,s:number){
  c.save();c.translate(x,y);c.scale(s,s);plate(c,[0,-2.8,2.1,-.6,1.2,2,-1.5,2.1,-2.2,-.8],'#ac8876');
  line(c,[0,-2,0,.5,1,1.4],'#f3d7ab',.75);c.restore();
}
function paymentCheck(c:Ink,t:number,fraction:number){
  const offer=ease((t-.09)/.29)*(1-ease((t-.61)/.26));
  const ratio=clamp(fraction),tip=.32-.24*ratio*offer;
  oval(c,0,6.7,11,2.4,'rgba(32,27,24,.27)');
  timber(c,0,5.6,0,-3.5,1.8);line(c,[-3,5.7,3,5.7],iron,1.6);
  const beam=(x:number)=>-3+x*tip;
  line(c,[-7,beam(-7),7,beam(7)],brass,1.35);
  for(const side of [-1,1]){
    const x=side*6.5,y=beam(x);
    line(c,[x-2.7,y+4,x,y,x+2.7,y+4],hemp,.65);
    oval(c,x,y+4,3.2,1.15,brass);
  }
  plate(c,[4.7,beam(6.5)+3.5,5.2,beam(6.5)+.9,7.7,beam(6.5)+.8,8.2,beam(6.5)+3.7],iron);
  c.save();c.translate(-11,3);c.rotate(offer*.53);
  plate(c,[-2.6,-2.8,-4,-.4,-4,2.5,-2.5,4.3,2,4.4,3.5,2,2.5,-.1,1.7,-2.6],'#946249');
  oval(c,-.4,-2.7,2.55,1.1,'#493c33');line(c,[-2.4,-1.8,1.8,-1.5,3.5,-.5],gold,.85);c.restore();
  if(ratio>0&&offer>0){
    const amount=Math.ceil(ratio*3);
    for(let i=0;i<amount;i++){
      const u=clamp(offer*1.3-i*.14);
      shard(c,-11+(4.5+i*.6)*u,(1-u)*.5+(beam(-6.5)+3-i*.5)*u-4*Math.sin(u*Math.PI),.58);
    }
  }
}
function scorching(c:Ink,t:number){
  for(let i=0;i<11;i++){
    const x=(i-5)*3.7;
    const u=clamp((t-.05-(5-Math.abs(i-5))*.044)/.63);
    if(!u||u>=1)continue;
    const strength=Math.sin(Math.PI*u),lean=Math.sin(i*2.13+9*u)*1.1;
    c.save();c.globalAlpha*=strength;
    const y=2+ease((t-.16)/.47)*(7-Math.abs(x)*.28);
    line(c,[x-1.8,y,x+1.8,y+.3],'#cc6633',2.2);
    c.beginPath();c.moveTo(x-1.5,y);c.quadraticCurveTo(x-2.4+lean,y-3.8,x+lean,y-3.5-strength*(3+i%3));
    c.quadraticCurveTo(x+.4,y-3.3,x+1.65,y);c.fillStyle='#e99d51';c.fill();
    oval(c,x+.05,y-.6,.85,1.45,'#f3c987');
    oval(c,x+lean+u*2,y-5-6*u,1.1+1.3*u,1.7+1.45*u,'rgba(127,117,100,.47)',.3);c.restore();
  }
}
function distantTackle(c:Ink,rig:GateRig,beat:'siegeBearing'|'burnBearing'|'rebuildBearing',t:number){
  const e=ease((t-.12)/.53);
  c.translate(4*(1-e),0);
  if(beat==='siegeBearing'){
    tackle(c,rig,-9,3.4-3*e,4,0);
    c.save();c.translate(4,0);c.rotate(-.34+.49*e);
    line(c,[-1,0,5,0,7,-3,5.7,-5],iron,2);line(c,[3.4,0,4.8,2.1,7,1.3],brass,1.25);c.restore();
  }else{
    const gap=beat==='burnBearing'?e:1-e;
    for(const s of [-1,1]){tackle(c,rig,s*10,0,s*(.2+3.2*gap),gap*2);if(gap>.24)strokeEnds(c,rig,s*(.2+3.2*gap),gap*2,s,gap);}
    if(beat==='burnBearing')flecks(c,t,true);
    else if(e>.15){c.save();c.globalAlpha*=e;line(c,[-1,-2,1,2,-.8,2,.7,-2],gold,1.45);c.restore();}
  }
}
function foothooks(c:Ink,rig:GateRig,t:number){
  const pull=ease((t-.09)/.52),tug=Math.sin(Math.PI*pull);
  for(const s of [-1,1]){
    const x=s*19;footing(c,rig,x);
    const y=1+(1-pull)*6;
    tackle(c,rig,x,y,x+s*(6+2*pull),11+2*tug);
    c.save();c.translate(x,y);c.rotate(s*(-.62+.48*pull));
    if(rig==='hawser'){
      timber(c,0,2,s*1.4,-4.5,1.35);
      line(c,[s*1.4,-4.5,-s,-4.8,-s*2.3,-2.5],brass,1.1);
    }else if(rig==='chain'){
      link(c,0,0,2,1.2,s*.4);line(c,[0,0,-s*2,-3,-s,-5,s*.9,-5.3],iron,2.1);
      line(c,[-s*1.7,-3.2,-s,-4.6],gold,.85);
    }else{
      line(c,[0,2.2,0,-4.8],iron,2.4);line(c,[-3.2,-1.4,3.2,-1.4],brass,1.35);
      plate(c,[-3.5,-4.9,-1.9,-4.4,0,-5,2.1,-4.5,3.5,-5,3.1,-2.6,0,-3.4,-2.9,-2.6],iron);
    }
    c.restore();
  }
}
export function paintHarborGate(c:Ink,f:EffectVoiceFlash,t:number,a:GateMoment){
  c.save();c.translate(f.pos.x,f.pos.y);c.rotate(f.facing??0);c.lineCap='round';c.lineJoin='round';
  c.globalAlpha*=ease(t/.12)*ease((1-t)/.24);
  if(a.beat==='call'){
    c.scale(f.radius/15,f.radius/15);sound(c,t);
  }else if(a.beat==='trail'){
    const pull=ease(t/.67);
    c.scale(f.radius/16,f.radius/16);c.translate(3*pull,0);
    tackle(c,a.rig,-6,3*Math.sin(pull*Math.PI),3+8*pull,0);
    footing(c,a.rig,4+8*pull);
  }else if(a.beat==='refuse'){
    c.scale(f.radius/15,f.radius/15);paymentCheck(c,t,f.harborOffer??0);
  }else if(a.beat==='siegeBearing'||a.beat==='burnBearing'||a.beat==='rebuildBearing'){
    c.scale(f.radius/15,f.radius/15);distantTackle(c,a.rig,a.beat,t);
  }else{
    c.scale(f.radius/22,f.radius/22);
    if(a.beat==='siege')foothooks(c,a.rig,t);
    else fastening(c,a.rig,t,a.beat);
  }
  c.restore();
}
