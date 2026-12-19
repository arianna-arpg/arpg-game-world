import { CAMPAIGN_RELICS, type FallenSign, type AtlasMark, type CampaignRelic, type OdysseyAtlas } from '../../data/odysseyAtlas';
import type { EffectVoiceFlash } from './effectVoice';
import { ease, oval, panel, thread } from './odysseyBrush';

type Brush = CanvasRenderingContext2D;
const tau = 2*Math.PI;
const ink='#393633', gold='#d9b779', bone='#e8d8ac', brass='#a28253', iron='#7c8b89';
function rim(c:Brush,x:number,y:number,r:number,color:string,width:number) {
  c.beginPath();c.arc(x,y,r,0,tau);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}

// The root stays on the fallen leader. Leave the lower, central part
// of the footprint clear as the loot reaches the ground.
export function paintFallenSign(c:Brush,f:EffectVoiceFlash,t:number,form:FallenSign) {
  const u=ease((t-.08)/.62), burst=Math.sin(Math.PI*u),rise=ease(t/.25);
  c.save();c.translate(f.pos.x,f.pos.y-7-18*rise+6*u);
  const scale=Math.max(.88,Math.min(1.32,f.radius/23))*(.71+.29*rise);
  c.scale(scale,scale);
  c.globalAlpha*=ease(t/.12)*(1-ease((t-.65)/.35));
  c.lineCap=c.lineJoin='round';
  oval(c,0,13,20+12*u,4,'rgba(20,16,23,.4)');
  for(const s of [-1,1]){
    c.save();c.scale(s,1);
    switch(form){
      case 'fallen_keystone':{
        c.translate(11*u,5*u);c.rotate(.39*u);
        panel(c,[0,-5,17,-5,17,9,2,9,4,3], '#734633',ink);
        panel(c,[1,-6,18,-6,18,-3,1,-3],brass,ink,.8);
        panel(c,[12,-5,15,-5,15,9,12,9],gold,ink,.8);
        c.save();c.translate(16,-6);c.rotate(1.5*u);
        panel(c,[-15,-7,-4,-7,1,0,-16,0],iron,ink);
        thread(c,-14,-5,-7,-6,-3,-5,gold,1.5);c.restore();
        for(let i=0;i<3;i++){
          const x=-11+u*(10+8*i),y=2-(12+i*3)*burst;
          oval(c,x,y,3.2,3.2,ink);oval(c,x-.6,y-.6,2.3,2.3,gold);
        }
        break;
      }
      case 'fallen_dispatch':{
        c.translate(15*u,-6*burst);c.rotate(u*.64);
        panel(c,[0,-12,15,-12,15,9,0,10,3,4,0,2,3,-3],bone,ink);
        for(let j=-7;j<=4;j+=4)thread(c,5,j,8,j-2,13,j,'#885841',.9);
        panel(c,[13,-14,17,-14,17,12,13,12],gold,ink,.9);
        panel(c,[0,-4,4,-3,5,0,3,4,0,4,2,1],'#b13e28',ink,.7);break;
      }
      case 'fallen_antler':{
        c.translate(7*u,11*u);c.rotate(u*.76);
        for(const [tone,width] of [[ink,5],[bone,3]] as const){
          thread(c,0,5,17,2,17,-17,tone,width);
          for(let i=0;i<3;i++)thread(c,6+i*4,3-3*i,6+i*5,-4-3*i,3+5*i,-8-5*i,tone,width*.65);
        }
        for(let i=0;i<3;i++)thread(c,i,2,i+2,6,i+4,8,gold,1.5);
        break;
      }
      case 'fallen_crucible':{
        c.save();c.translate(u*10,5*u);c.rotate(.7*u);
        panel(c,[0,-9,16,-10,13,4,6,8,0,9,5,1],'#464352',ink);
        panel(c,[0,-12,18,-12,17,-7,1,-7],'#935041',ink);
        thread(c,2,-10,9,-12,16,-10,'#ffba59',2);
        thread(c,4,-9,9,-1,3,6,'#f88039',2);c.restore();
        thread(c,0,-6,3,13,26*u,11,'#bc4329',3.4);
        thread(c,0,-6,3,11,26*u,11,'#ffd274',1.5);
        for(let j=0;j<4;j++)oval(c,3+j*5,-4-(10+j%3*6)*burst,1.2,2,'#ffbc52');
        break;
      }
      case 'fallen_burl':{
        c.translate(12*u,4*u);c.rotate(.38*u);
        panel(c,[0,8,2,1,0,-10,9,-4,16,-15,14,2,10,9],'#7a5036',ink);
        thread(c,3,-5,9,9,12,-4,'#dd9d6a',1.5);
        for(let j=0;j<3;j++){
          thread(c,8,5,22-15*u,6+4*j,16+8*u,15-3*j,'#b1784e',1.8);
          oval(c,2+j*6+7*u,-12-4*j*burst+16*u,4,1.8,'#bed578',j-u*4);
        }
        break;
      }
      case 'fallen_amber':{
        c.translate(u*19,9*u);c.rotate(u*1.12);
        panel(c,[0,-16,8,-11,13,-3,11,6,3,12,0,2],'#c97026',ink);
        panel(c,[1,-14,7,-9,11,-2,5,-6],'#ffe18c','#a45b25',.65);
        for(let j=0;j<3;j++)thread(c,1,j*4-4,7,j*4,11,j*3-2,'#643d30',1.4);
        for(let j=0;j<4;j++){
          const x=-2-j*3*u,y=12-j*5-10*burst;
          panel(c,[x,y,x+3,y-2,x+4,y+3],'#ffd982','#824724',.6);
        }
        break;
      }
      case 'fallen_horn':{
        c.translate(10*u,10*u);c.rotate(-u*.68);
        panel(c,[0,0,10,-4,21,-16,18,-3,10,5,0,8,3,4],bone,ink);
        thread(c,9,-4,11,0,15,1,brass,3);
        thread(c,11,-7,14,-2,17,-2,ink,1.5);
        for(let j=0;j<2;j++){
          const dx=23+j*4+6*u;c.save();c.globalAlpha*=burst;
          thread(c,dx,-17,dx+6,-12,dx,-7,gold,1.6);c.restore();
        }
        break;
      }
    }
    c.restore();
  }
  c.restore();
}

function relic(c:Brush, id:CampaignRelic, t:number) {
  const open=ease((t-.08)/.72), color=CAMPAIGN_RELICS[id];
  switch(id) {
    case 'keystone': {
      for(const side of [-1,1]) {
        c.save();c.translate(side*2.7*open,open);c.rotate(side*.20*open);
        panel(c,[0,-9,side*4,-9,side*5,-6,side*8,-5,side*12,6,side*10,8,0,8,side*2,3,0,1,side*2,-4],'#846c54');
        panel(c,[side*2,-5,side*6,-5,side*9,1,side*2,1],'#b39068',ink,.8);
        panel(c,[side,2,side*10,2,side*11,5,side,5],'#737875',ink,.75);
        oval(c,side*8,3.5,1,1,bone);
        thread(c,side*3,-5,side*2,-2,side*3,0,'#ffc979',1.4);
        c.restore();
      } break;
    }
    case 'dispatch': {
      c.rotate(-.25);
      panel(c,[-10,-5,8,-5,11,-2,10,5,-10,5],'#e7cf9f');
      oval(c,-10,0,2.4,5,'#9f815b');oval(c,-10,0,1,2.9,ink);
      const reach=3+open*8;
      panel(c,[-5,3,6,3,7+open,reach,3,reach-1,0,reach+1,-5,reach-1],bone);
      thread(c,-3,5,0,5,3,5,'#91774f',.9);
      for(const side of [-1,1]) thread(c,0,1,side*(1+8*open),4,side*(2+9*open),5+4*open,'#9e443a',1.6);
      oval(c,0,-1,3.1,2.9,'#a84b38');oval(c,-.7,-1.8,.8,.8,color);break;
    }
    case 'chime': {
      const swing=Math.sin(t*8.7)*open*(1-.6*t);
      c.rotate(.35*swing);
      rim(c,0,-10,2.6,iron,1.6);
      c.beginPath();c.moveTo(-9,5);c.quadraticCurveTo(-6,1,-5,-5);c.bezierCurveTo(-5,-10,5,-10,5,-5);
      c.quadraticCurveTo(6,2,9,5);c.closePath();c.fillStyle='#729492';c.fill();c.strokeStyle=ink;c.lineWidth=1.3;c.stroke();
      oval(c,0,5,8.7,2.2,'#415758');thread(c,-7,4,0,6,7,4,color,1.25);
      thread(c,0,-6,-3,-4,-3,0,'#d2ded0',1.35);
      oval(c,2*swing,6+open*5,2.4,2.9,'#b9d0ba');break;
    }
    case 'antler': {
      for(const side of [-1,1]) {
        c.save();c.rotate(side*open*.28);
        thread(c,0,8,side*6,3,side*10,-8,ink,4.4);thread(c,0,8,side*6,3,side*10,-8,bone,2.7);
        thread(c,side*4,3,side*2,-1,side*3,-7,color,1.9);
        thread(c,side*7,-2,side*5,-5,side*6,-10,bone,1.65);c.restore();
      }
      for(let i=0;i<2;i++)thread(c,-2,5+2*i,open,7+2*i,2+4*open,6+2*i,'#a57750',1.5);break;
    }
    case 'crucible': {
      c.rotate(.65*open);
      panel(c,[-10,-5,-7,3,-3,8,4,8,8,3,10,-5],'#655e59');
      oval(c,0,-5,10.4,3.1,ink);oval(c,0,-4.8,7.9,1.55,'#eb925a');
      thread(c,-8,-1,-5,1,-4,5,color,1.55);
      panel(c,[6,-5,12,-6,10,-2,7,-1],iron);
      if(open>.03){oval(c,10+open*3,-3+open*7,1.9,2.7,color);oval(c,10+open*3,-4+open*7,1,1.45,'#ffe49b');}
      break;
    }
    case 'burl': {
      for(const side of [-1,1]){
        c.save();c.translate(side*3*open,0);c.rotate(side*.18*open);
        panel(c,[0,-5,side*5,-7,side*8,-3,side*9,3,side*12,7,side*6,6,side*3,9,0,6,side*2,1],'#836849');
        thread(c,side*4,5,side*6,9,side*11,8,'#b19c62',1.65);
        thread(c,side*2,-5,side*12,-1,side*3,5,'#d7b377',1.2);
        thread(c,side*2,-2,side*8,0,side*3,2,'#b39867',1.25);
        if(side<0){
          thread(c,-3,-4,-3,-10,1,-13,'#796c42',2);
          oval(c,-4.7,-10,4.2,2.1,color,.55);oval(c,1,-13,3.6,1.85,'#8da56d',-.48);
        }c.restore();
      }break;
    }
    case 'amber': {
      for(const side of [-1,1]){
        c.save();c.translate(side*3*open,-open);c.rotate(side*.17*open);
        panel(c,[0,-13,side*6,-6,side*6,5,0,13,side*1.5,1],'#bc833a');
        panel(c,[0,-12,side*5.6,-6,side*2.5,-4],color,'#a97b44',.65);
        panel(c,[side*2.5,-4,side*5.6,-6,side*5.6,4,side*2.5,6],side<0?'#f8ce60':'#d59f42','#ac813d',.65);
        thread(c,side*2.5,6,side,9,0,11,'#fbe0a0',1.1);
        if(side>0) panel(c,[5,3,10,-3,10,3,6,9],color,'#825f36',.85);c.restore();
      }
      oval(c,0,1+open*4,2,3.1,'#79472d',-.25);break;
    }
    case 'horn': {
      c.rotate(.36*open);
      c.beginPath();c.moveTo(-11,-3);c.bezierCurveTo(-4,1,1,6,5,-6);
      c.lineTo(12,-2);c.bezierCurveTo(9,12,-4,12,-11,-3);c.closePath();
      c.fillStyle='#d6bd91';c.fill();c.strokeStyle=ink;c.lineWidth=1.3;c.stroke();
      oval(c,8.4,-4.1,4.4,1.9,brass,.42);oval(c,8.4,-4.1,3,1,ink,.42);
      thread(c,-3,3,-3,5,-4,6,'#945b42',2);thread(c,0,3,-.3,6,-1,7,'#945b42',1.5);
      c.save();c.globalAlpha*=Math.sin(Math.PI*open);
      thread(c,9,-7,7,-10,12+4*open,-11-3*open,bone,1.3);c.restore();break;
    }
  }
}
function stamp(c:Brush,mark:AtlasMark,x:number,y:number,size:number,t:number) {
  c.save();c.translate(x,y);c.scale(size,size);relic(c,mark.relic,t);c.restore();
}
function mapSheet(c:Brush,w:number,h:number) {
  panel(c,[-w-1,-h+2,-w*.45,-h-1,1,-h+1,w-1,-h-1,w+1,h-1,4,h+1,-w*.43,h-1,-w,h+1],'#c0ab7d','#4e493a',1.45);
  thread(c,-w*.42,-h,-w*.42,-1,-w*.42,h-1,'#9a8865',.85);
  thread(c,3,-h+1,2,0,4,h,'#dfcba1',.85);
  for(let i=0;i<3;i++)thread(c,-w+2,2+i*2,-w*.7,-1+i,-w*.55,1+i,'#a49b78',.75);
  thread(c,w*.23,-h+2,w*.66,-h*.45,w*.92,-h*.55,'#a79d7b',.85);
  thread(c,w*.35,h-1,w*.48,h*.54,w*.91,h*.7,'#998f72',.9);
  thread(c,-w+1,-h+2,-w+.6,0,-w+1,h,'#ddc797',1.2);
}
function mapNeedle(c:Brush,bearing:number|undefined,length:number,t:number) {
  if(bearing===undefined){
    thread(c,-2,-2,0,0,2,2,'#935641',1.7);
    thread(c,2,-2,0,0,-2,2,'#935641',1.7);return;
  }
  c.rotate(bearing);
  const tip=2+(length-2)*ease(t);
  thread(c,0,0,tip*.5,-.7,tip,0,ink,1.9);
  panel(c,[tip+1.6,0,tip-2.1,-2.2,tip-1.7,2.1],'#f1d28d',ink,.85);oval(c,0,0,1.3,1.3,brass);
}
function leadSlot(i:number,count:number) {
  if(count===1) return {x:-9,y:0,scale:.88,needle:18,reach:8.4};
  return {x:(i%2)*22-13,y:count>2?Math.floor(i/2)*14-7:0,scale:.52,needle:10,reach:5.2};
}
function leads(c:Brush,marks:AtlasMark[],age:number) {
  const latest=Math.max(...marks.map(m=>m.enteredAt??0));
  const earlier=marks.filter(m=>(m.enteredAt??0)<latest-.025).length;
  const slide=earlier?ease((age-latest)/.40):1;
  const blend=(a:number,b:number)=>a+(b-a)*slide;
  const unfold=ease(age/.75);
  const w=blend(earlier>1?23:21,marks.length>1?23:21);
  const h=blend(earlier>2?16:12,marks.length>2?16:12);
  c.save();c.scale(.27+.73*unfold,.83+.17*unfold);mapSheet(c,w,h);
  for(let i=0;i<marks.length;i++){
    const m=marks[i],elapsed=age-(m.enteredAt??0);
    const a=leadSlot(i,i<earlier?earlier:marks.length),b=leadSlot(i,marks.length);
    const x=blend(a.x,b.x),y=blend(a.y,b.y), scale=blend(a.scale,b.scale);
    const reveal=ease((elapsed-.12)/.40);
    c.save();c.globalAlpha*=reveal;
    stamp(c,m,x,y-3*(1-reveal),scale*(1+.15*Math.sin(reveal*Math.PI)),0);
    c.translate(x+blend(a.needle,b.needle),y);
    if(m.bearing!==undefined || m.atSite)mapNeedle(c,m.bearing,blend(a.reach,b.reach),(elapsed-.41-i*.085)/.72);
    c.restore();
  }
  c.restore();
}
function shard(c:Brush,x:number,y:number,angle:number,color:string,scale=1){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);
  panel(c,[0,-5,3.8,1,1.4,3.7,-2.8,2.7,-3.5,0],color,ink,.95);
  thread(c,-1.9,.2,0,-2,0,-3,'#f3dfb0',.85);c.restore();
}
function seat(i:number){const a=-Math.PI/2+i*Math.PI/2;return {x:7.4*Math.cos(a),y:7.4*Math.sin(a),a:a+Math.PI/2};}
function compass(c:Brush,x:number,y:number,marks:AtlasMark[],filled:number) {
  c.save();c.translate(x,y);
  oval(c,0,1.2,12.2,12.2,ink);rim(c,0,0,11.7,brass,1.7);rim(c,0,0,9.7,'#746d58',.75);
  for(let i=0;i<4;i++){const s=seat(i);shard(c,s.x,s.y,s.a,i<filled?CAMPAIGN_RELICS[marks[i].relic]:'#837f70',.77);}
  oval(c,0,0,2.5,2.5,'#b49c69');c.restore();
}
function roadClaims(c:Brush,t:number,count:number) {
  const spread=ease((t-.40)/.38);
  c.save();c.globalAlpha*=spread;c.translate(-17,8);
  thread(c,-2,9,1,3,-2,-5,'#c9b68b',1.9);
  for(let i=0;i<count;i++){
    const place=(i+.5)/count,p=ease((spread-place*.42)/.46);
    c.save();c.globalAlpha*=p;c.translate(i%2===0?-3:1,8-place*13);
    thread(c,0,1,0,-1,0,-3.2,ink,1);
    panel(c,[0,-3,4,-3.6,3,-1,0,-1.1],'#ad5140',ink,.65);c.restore();
  }
  c.restore();
}
function victory(c:Brush,cue:OdysseyAtlas,t:number) {
  const marks=cue.marks, n=marks.length, latest=marks[n-1], fall=ease((t-.34)/.41);
  const s=seat((n-1)%4), cx=6,cy=8;
  // The object releases a single shard. Its destination is the next unoccupied socket.
  c.save();c.globalAlpha*=1-.78*ease((t-.44)/.31);
  stamp(c,latest,-7,-9,1.04-.25*fall,ease(t/.55));c.restore();
  c.save();c.globalAlpha*=ease((t-.12)/.32);compass(c,cx,cy,marks,fall===1?n:n-1);c.restore();
  c.save();c.globalAlpha*=ease((t-.24)/.15);
  if(fall<1)shard(c,-6+(cx+s.x+6)*fall,-6+(cy+s.y+6)*fall-7*Math.sin(Math.PI*fall),s.a*fall,CAMPAIGN_RELICS[latest.relic],.7+.07*fall);
  c.restore();
  if(n===4 && cue.surveyBearing!==undefined) {
    c.save();c.translate(cx,cy);c.globalAlpha*=ease((t-.66)/.17);
    mapNeedle(c,cue.surveyBearing,12,(t-.66)/.20);c.restore();
  }
  if(cue.claims)roadClaims(c,t,cue.claims);
}
function survey(c:Brush,marks:AtlasMark[],t:number){
  const close=ease((t-.17)/.49),sight=ease((t-.48)/.32);
  // Three hinged legs lower onto the survey ground as the four lenses converge.
  for(const x of [-12,0,12])thread(c,0,4,x*.43,8,x*(.55+.45*close),15+2*(x===0?1:0),brass,2.2);
  c.save();c.translate(0,-2);
  rim(c,0,0,10,ink,3);rim(c,0,0,10,gold,1.25);
  for(let i=0;i<marks.length;i++){
    const s=seat(i),k=1+.95*(1-close);shard(c,s.x*k,s.y*k,s.a+.4*(1-close),CAMPAIGN_RELICS[marks[i].relic],.85);
  }
  c.save();c.rotate(-.85+.65*sight);
  panel(c,[-9,-1.6,10,-1.6,10,1.6,-9,1.6],brass);
  for(const x of [-8,9]){thread(c,x,1,x,-1,x,-4,ink,2.4);oval(c,x,-3.6,1.45,1.55,bone);}
  c.restore();oval(c,0,0,2.6,2.6,'#9ccec4');c.restore();
}
export function paintOdysseyAtlas(c:Brush,f:EffectVoiceFlash,t:number,cue:OdysseyAtlas):void {
  if(!cue.marks.length)return;
  c.save();c.translate(f.pos.x,f.pos.y);const s=f.radius/38;c.scale(s,s);
  const age=f.maxLife-f.life;
  c.lineJoin='round';c.lineCap='round';c.globalAlpha*=ease(age/.26)*ease(f.life/.43);
  switch(cue.kind){
    case 'lead':leads(c,cue.marks,age);break;
    case 'victory':victory(c,cue,t);break;
    case 'survey':survey(c,cue.marks,t);break;
  }
  c.restore();
}
