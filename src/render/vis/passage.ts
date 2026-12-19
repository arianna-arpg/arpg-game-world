import type { PassageForm } from '../../data/passageArt';
import type { EffectVoiceFlash } from './effectVoice';
import { drawCosmeticPortal, cosmeticPortalColor } from './cosmeticEffects';
import { ease, oval, panel, thread } from './odysseyBrush';
import { arc, gem, local, rod, type Brush } from './vocationBrush';

const ink='#312b33', steel='#aab7c2', brass='#e8c47f', wood='#8c6550', paper='#f2d7ab', ember='#ffbc70';
const move=(t:number,at:number,span:number)=>ease((t-at)/span);
const swell=(t:number,at:number,span:number)=>Math.sin(Math.PI*move(t,at,span));
type Sign=(c:Brush,t:number,tint:string)=>void;
function key(c:Brush,x:number,y:number,a:number){
  local(c,x,y,a,()=>{arc(c,-3,0,2.8,2.3,0,Math.PI*2,brass,1.45);rod(c,-.4,0,6,0,brass,1.55);rod(c,4,0,4,2.4,brass,1.35);rod(c,6,0,6,1.9,brass,1.3);});
}
const signs:Record<Exclude<PassageForm,'opened'|'frayed'|'banked'>,Sign>={
  fallen(c,t){
    const fall=move(t,.08,.45);
    local(c,-3,1+1.5*fall,.06+.28*fall,()=>{
      panel(c,[-9,1,-7,-2,-4,-3,0,-1,3,-3,5,-3,7,-1,5,2,1,5,-5,5],steel,ink,.95);
      for(let j=0;j<3;j++)rod(c,-6+j*2,-1,-5+j*2,1,'#707782',.7);
      panel(c,[-9,1,-5,4,-7,7,-11,4],wood,ink,.85);
    });
    key(c,4+4*fall,-7+12*fall,-.5+fall*.8);
  },
  waiting(c,t,tint){
    const turn=move(t,.08,.67);
    arc(c,0,0,6,9,-Math.PI*.95,Math.PI*.82,steel,1.8);
    arc(c,0,0,4,7,-Math.PI/2,-Math.PI/2+turn*5.3,tint,1.9);
    const a=-Math.PI/2+turn*5.3;
    gem(c,Math.cos(a)*4,Math.sin(a)*7,1.6,1.9,paper);
  },
  occupied(c,t){
    const tilt=swell(t,.1,.55);
    local(c,0,0,-.13+tilt*.22,()=>{
      panel(c,[-6,-6,6,-6,3,-1,1,1,5,5,6,7,-6,7,-4,4,-1,1,-3,-1], '#62747b',ink,1);
      const flow=move(t,.13,.59);panel(c,[-4, -4+flow,4,-4+flow,0,-.4],brass,ink,.4);
      panel(c,[-4,6,0,5-3*flow,4,6],brass,ink,.4);rod(c,0,1,0,4,paper,.65);
      for(const s of [-1,1])rod(c,-7,s*7,7,s*7,wood,2.3);
    });
  },
  home(c,t,tint){
    panel(c,[-10,0,-4,-5,2,0,2,6,-10,6], '#80644e');panel(c,[-12,0,-5,-7,-3,-7,4,0,2,1,-4,-4,-10,2],brass,ink,.8);
    panel(c,[-6,6,-6,1,-3,1,-3,6], '#ffe29a',ink,.65);
    const turn=move(t,.09,.62);
    c.save();c.globalAlpha*=turn;thread(c,10,-5,17,0,10,5,tint,1.65);thread(c,10,5,7,7,4,6,tint,1.65);
    panel(c,[4,6,7,3.8,6.5,8.5],tint,ink,.45);c.restore();
  },
  sealed(c,t){
    const drop=move(t,.12,.38);
    arc(c,0,0,8,8,Math.PI,Math.PI*2,'#a69ba8',2.2);rod(c,-8,0,-8,7,steel,2);rod(c,8,0,8,7,steel,2);
    for(let j=-1;j<=1;j++){
      const x=j*4,y=-3+9*drop;rod(c,x,-5.5+Math.abs(j),x,y-1,steel,1.65);
      panel(c,[x-1.25,y-1.3,x+1.25,y-1.3,x,y+1.5],brass,ink,.5);
    }
    rod(c,-6,-4+6*drop,6,-4+6*drop,'#907795',1.55);
  },
  unmoored(c,t){
    // The empty compass bowl keeps searching for a home bearing.
    arc(c,0,.5,8.2,6.7,0,Math.PI*2,brass,2);arc(c,0,.5,5.8,4.4,.5,4.8,steel,.75);
    local(c,0,.5,-2.1+1.9*move(t,.04,.35)-1.2*move(t,.38,.34),()=>{
      panel(c,[-1.6,1,0,-6,1.6,1,0,4.7],paper,ink,.7);oval(c,0,0,1,.85,wood);
    });
    for(const s of [-1,1])rod(c,s*6,-4,s*5,-3,wood,.85);
  },
  severed(c,t){
    const give=move(t,.18,.43);
    for(const s of [-1,1])local(c,s*(6+give*2),-1,-s*give*.6,()=>{
      rod(c,s*5,-7,s*5,5,ink,3);rod(c,s*5,-7,s*5,5,brass,1.55);
      thread(c,s*5,-6,0,-1,-s*4,-4+give*2,paper,1.15);
      rod(c,-4,1,5,1,ink,3.5);
      for(let j=-1;j<=1;j++)panel(c,[j*3-1.3,-1,j*3+1.4,-1,j*3+1.1,3,j*3-1.2,3],j===0?brass:wood,ink,.65);
    });
    local(c,0,1+give*8,.22+give*.95,()=>rod(c,-1.6,-2.4,1.6,2.4,brass,2.1));
  },
  high(c,t,tint){
    for(let i=0;i<4;i++){const u=move(t,.05+i*.075,.31);c.save();c.globalAlpha*=u;
      const x=-12+i*4,y=6-i*3;
      panel(c,[x,y,x+5,y-1.4,x+7,y,x+2,y+2],paper,ink,.85);
      panel(c,[x+2,y+2,x+7,y,x+7,y+2.2,x+2,y+4],steel,ink,.75);c.restore();}
    const curl=swell(t,.22,.69);
    c.beginPath();c.moveTo(1,-4);c.bezierCurveTo(-1,-6,0,-10,4,-9);
    c.bezierCurveTo(5,-14,10,-14,11,-10);c.bezierCurveTo(16+curl,-10,16,-4,12,-4);
    c.quadraticCurveTo(9,-3,6,-4);c.closePath();c.fillStyle=tint;c.fill();c.strokeStyle=ink;c.lineWidth=1.1;c.stroke();
    thread(c,3,-7,4,-10,6,-9,'#eef5f6',1);
  },
  unmade(c,t){
    const draw=move(t,.1,.52);
    panel(c,[-9,0,-10,-6,-5,-3,-2,-9,1,-3,6,-7,6,0,2,3,-5,3], '#594052','#b7717c',1.1);
    gem(c,-2,-.7,1.4,1.9,'#f5b3a5');
    for(const s of [-1,1]){thread(c,s*3,2,s*(6+draw*2),3+draw*4,s*(7+draw*3),6+draw*2,'#d58b8d',1.4);
      panel(c,[s*3,6,s*7,5.6,s*9,6.7,s*5,7.8],steel,ink,.65);}
  },
  hunted(c,t){
    const p=move(t,.08,.44);
    panel(c,[-2,5,-1,-4,1,-7,3,5],steel,ink,.9);rod(c,-4,6,5,6,brass,1);
    for(let i=0;i<4;i++){
      const side=i%2?1:-1,u=move(t,.04+i*.095,.23),x=side*(12-i*.9),y=4-i*2.1;
      c.save();c.globalAlpha*=u;local(c,x-side*p*1.9,y,side*.5,()=>{
        oval(c,0,0,2.45,2.7,ink);oval(c,0,0,1.9,2.1,'#d8956c');
        for(let j=-1;j<=1;j++){oval(c,j*1.7,-2.65+Math.abs(j)*.55,1,1.2,ink);oval(c,j*1.7,-2.9+Math.abs(j)*.55,.7,1,paper);}
      });c.restore();
    }
  },
};
export function passageOpenPose(t:number){
  return {width:.04+.96*move(t,.08,.60),height:.16+.84*move(t,0,.48),alpha:move(t,0,.27)};
}
export function paintBankingTools(c:Brush,at:{x:number;y:number},progress:number,strength:number,cooling:boolean){
  if(cooling||strength<=0)return;
  const stroke=ease(progress);
  c.save();c.translate(at.x,at.y);c.globalAlpha*=strength;
  // Ash rake rests alongside the fire and draws the near coals in on the dwell.
  local(c,-16+stroke*8,9-stroke*5,-.47-stroke*.28,()=>{
    rod(c,-8,1,7,1,ink,2.6);rod(c,-8,1,7,1,wood,1.45);rod(c,6,-1,6,3,steel,1.4);
    for(let i=0;i<3;i++)rod(c,6,-1+i*1.8,8,-.6+i*1.8,steel,1);
  });
  for(let i=0;i<3;i++)oval(c,-10+i*2+stroke*3,6+i%2,1.4,1.05,stroke>.3?ember:'#987e6a');
  c.restore();
}
export function paintPassage(c:Brush,f:EffectVoiceFlash,t:number,form:PassageForm){
  c.save();c.translate(f.pos.x,f.pos.y);
  if(form==='opened'||form==='frayed'){
    const tint=f.portalTrace?cosmeticPortalColor(f.portalTrace.kit):f.color;
    if(form==='frayed'){
      const shrink=move(t,.03,.73);
      c.save();c.scale(1-.96*shrink,1-.8*move(t,.23,.62));c.globalAlpha*=1-move(t,.40,.42);
      drawCosmeticPortal(c,f.portalTrace?.kit,(f.portalTrace?.clock??0)+f.maxLife*t);c.restore();
      for(let i=0;i<7;i++){const u=move(t,.17+i*.045,.42),s=i%2?1:-1;
        c.save();c.globalAlpha*=Math.sin(Math.PI*u);
        thread(c,s*(3+i*.6),-28+i*2,s*(9+u*5),-27+i*2,s*(11+8*u),-31+i*2+6*u,tint,1.35);c.restore();}
    }else{
      const wake=swell(t,.06,.82);c.globalAlpha*=wake;
      for(const s of [-1,1]){const x=s*(2+18*move(t,.05,.57));
        thread(c,0,1,x,1,x,-10-13*move(t,.08,.50),tint,1.45);
        gem(c,x,-11-13*move(t,.08,.50),1.2,2.2,paper);}
    }
  }else if(form==='banked'){
    const release=move(t,0,.32);
    paintBankingTools(c,{x:0,y:0},1-release,1-release,false);
    c.globalAlpha*=move(t,0,.12)*(1-move(t,.76,.24));
    const push=move(t,.06,.47);
    for(let i=0;i<5;i++){
      const x=(i-2)*(5-1.1*push),y=7-Math.abs(i-2)*.9;
      local(c,x,y,(i-2)*.12,()=>{
        panel(c,[-3.4,0,-2,-2.4,1.3,-2.7,3.4,-.3,2.5,1.5,-1.7,2], '#473a36','#8d6854',.75);
        thread(c,-2,-.5,-.6,.8,1.1,-1.3,ember,1.25);
      });
    }
    for(let i=0;i<9;i++){
      const u=move(t,.06+(i%4)*.085,.58),s=i%2?1:-1,x=s*(2+(i%4)*2+u*(6+i%3)),y=-2-u*(15+i%3*6);
      c.save();c.globalAlpha*=Math.sin(Math.PI*u);
      thread(c,x-s*.8,y+2.5,x,y+1,x,y,'#ce7951',1.1);oval(c,x,y,1.25,.9,i%3?ember:paper);c.restore();
    }
  }else{
    c.globalAlpha*=move(t,0,.11)*(1-move(t,.78,.22));signs[form](c,t,f.color);
  }
  c.restore();
}
