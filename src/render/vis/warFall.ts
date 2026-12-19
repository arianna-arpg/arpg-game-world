import type { WarFallArt, WarHouse } from '../../data/warFallArt';
import type { EffectVoiceFlash } from './effectVoice';

type C = CanvasRenderingContext2D;
type P = [number,number];
type Painter = (c:C,t:number,court:boolean,accent:string)=>void;
const iron='#53606b',silver='#cfdbd8',brass='#be9252',gold='#ffda89',bone='#d6c0a1',paper='#dfcca3';
const ink='#261e25',wood='#805542',char='#423438',red='#b54536',tau=Math.PI*2;
function step(t:number,from:number,to:number):number{
  const u=Math.min(1,Math.max(0,(t-from)/(to-from)));return u*u*(3-2*u);
}
function polygon(c:C,points:P[],color:string,edge=ink):void{
  c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
  c.closePath();c.fillStyle=color;c.fill();c.lineWidth=1.1;c.strokeStyle=edge;c.stroke();
}
function line(c:C,points:P[],color:string,w=1.2):void{
  c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
  c.strokeStyle=color;c.lineWidth=w;c.stroke();
}
function oval(c:C,x:number,y:number,rx:number,ry:number,color:string,rot=0):void{
  c.beginPath();c.ellipse(x,y,Math.max(.05,rx),Math.max(.05,ry),rot,0,tau);c.fillStyle=color;c.fill();
}
function link(c:C,x:number,y:number,w:number,h:number,a:number):void{
  c.beginPath();c.ellipse(x,y,w,h,a,0,tau);c.strokeStyle=ink;c.lineWidth=3.9;c.stroke();c.strokeStyle=silver;c.lineWidth=1.65;c.stroke();
}
function hinge(c:C,x:number,y:number,a:number,draw:()=>void):void{
  c.save();c.translate(x,y);c.rotate(a);draw();c.restore();
}
function wheel(c:C,x:number,y:number,r:number,a:number):void{
  hinge(c,x,y,a,()=>{
    oval(c,0,0,r,r,char);oval(c,0,0,r-1.6,r-1.6,brass);oval(c,0,0,r-3.1,r-3.1,ink);
    for(let j=0;j<6;j++){const v=tau*j/6;line(c,[[0,0],[Math.cos(v)*(r-2),Math.sin(v)*(r-2)]],wood,2.2);}
    oval(c,0,0,2.3,2.3,silver);
  });
}
function flame(c:C,x:number,y:number,h:number,t:number):void{
  if(h<.5)return;
  const flick=Math.sin(t*27+x)*h*.16;
  c.beginPath();c.moveTo(x-3.7,y);c.quadraticCurveTo(x-5,y-h*.4,x+flick,y-h);
  c.quadraticCurveTo(x+1,y-h*.45,x+3.7,y);c.fillStyle='#ef823a';c.fill();
  oval(c,x,y-1,2.1,Math.max(.35,h*.24),'#ffd284',.08);
}
const pyre:Painter=(c,t,court)=>{
  const fall=step(t,.17,.67),heat=1-step(t,.22,.84);
  if(!court){
    hinge(c,-10,5,-.85*fall,()=>{
      polygon(c,[[-12,-7],[11,-7],[7,1],[2,3],[3,9],[-4,9],[-2,2],[-8,1]],iron);
      line(c,[[-11,-6],[10,-6]],brass,2);for(let i=-1;i<=1;i++)flame(c,i*5,-7,(14-Math.abs(i)*4)*heat,t+i);
    });
    for(let i=0;i<4;i++){const v=step(t,.24+i*.045,.60+i*.05),x=-14-v*(9+3*i),y=6+v*3-5*Math.sin(v*Math.PI);
      oval(c,x,y,2.3,1.6,v>.88?char:'#f49a45');}
  }else{
    for(const side of [-1,1])hinge(c,side*13,10,side*fall*.92,()=>{
      polygon(c,[[0,0],[-side*8,-2],[-side*10,-13],[-side*6,-15],[-side*6,-25],[0,-21],[side*6,-25],[side*5,-11],[side*2,-7]],char);
      polygon(c,[[-side*6,-12],[-side*4,-17],[0,-16],[side*2,-19],[side*3,-13],[0,-9]],'#94462f');
      line(c,[[-side*7,-12],[0,-10],[side*4,-12]],brass,2.5);
      for(let i=0;i<3;i++)line(c,[[side*(-5+i*2),-10],[side*(-3+i*2),-3]],i===1?'#f8b15f':'#965238',1.3);
      flame(c,0,-15,(16+3*Math.sin(t*12))*heat,t);
    });
    polygon(c,[[-15,8],[-10,5],[-3,7],[2,5],[10,7],[14,10],[5,11],[-10,10]],char);
    line(c,[[-10,8],[-3,9],[2,7],[6,9]],heat>.27?'#ec8f40':'#9c6042',1.6);
    for(let i=-1;i<=1;i++)flame(c,i*5,8,(1-Math.abs(i)*.41)*15*heat,t+i);
  }
};
const chain:Painter=(c,t,court)=>{
  const k=step(t,.19,.61),sag=step(t,.43,.81);
  for(const side of [-1,1]){
    if(court)hinge(c,side*16,3,side*.79*k,()=>{
      polygon(c,[[-side*16,-18],[side*3,-18],[side*7,-12],[side*4,-5],[-side*3,-5],[-side*4,-10],[-side*11,-9]],iron);
      line(c,[[-side*13,-16],[side*2,-16],[side*4,-12]],silver,1.5);oval(c,0,-9,2.1,2.1,brass);
    });
    const root=court?20:26;
    const point=(q:number):P=>[
      side*(root-q*(court?13:24)+k*q*(court?12:13)),
      (court?-10:-1)+(court?18*q:2*Math.sin(q*Math.PI))+q*(sag*10-5*Math.sin(k*Math.PI)),
    ];
    // Orient the two faces along the catenary. The far/near links share steel at the joint.
    for(let j=0;j<7;j++){
      const [ax,ay]=point(j/7),[bx,by]=point((j+1)/7),a=Math.atan2(by-ay,bx-ax);
      const half=Math.hypot(bx-ax,by-ay)*.5;
      if(j%2===0)link(c,(ax+bx)*.5,(ay+by)*.5,half+1.25,1.9,a);
      else{
        line(c,[[ax,ay],[bx,by]],ink,3.4);line(c,[[ax,ay-.25],[bx,by-.25]],'#a0aeb8',1.85);
      }
    }
  }
};
function pinion(c:C,x:number,y:number,a:number,pulse:number):void{
  hinge(c,x,y,a,()=>{const rise=3+4*pulse;
    polygon(c,[[-8,-rise],[-3,-rise*.72],[0,0],[3,-rise*.65],[8,-rise],[5,-1],[1,2],[-2,2],[-6,-1]],'#39303d','#b68a86');});
}
const carrion:Painter=(c,t,court)=>{
  const k=step(t,.18,.74);
  if(!court){
    line(c,[[-14,11],[-12,-17],[2,-18]],wood,3.7);line(c,[[-12,-17],[2,-18]],bone,1.35);
    hinge(c,3,1+9*k,.77*k,()=>{
      line(c,[[0,-16+11*k],[0,-4],[4,0],[8,-1],[10,-7]],ink,4.1);
      line(c,[[0,-16+11*k],[0,-4],[4,0],[8,-1],[10,-7]],brass,2.25);
    });
  }else{
    for(const side of [-1,1])for(let j=0;j<3;j++)hinge(c,side*(4+j*4),8-j*1.8,side*k*(.82+j*.12),()=>{
      const h=14+j*4;
      c.beginPath();c.moveTo(-side*2,2);c.bezierCurveTo(side*2,1,side*7,-h*.6,-side*3,-h);
      c.bezierCurveTo(side*1,-h*.54,-side*4,-5,-side*3,-1);c.closePath();c.fillStyle=bone;c.fill();c.strokeStyle='#775c52';c.lineWidth=1.15;c.stroke();
      oval(c,-side*1.3,.7,2.7,2.0,'#b09a88');line(c,[[side*.3,-4],[side*1.6,-h*.44],[side*1.1,-h*.61]],'#f1e2c7',1);
    });
  }
  for(let i=0;i<(court?5:3);i++){const v=step(t,.10+i*.045,.73+i*.04),side=i%2?-1:1;
    c.save();c.globalAlpha*=1-step(v,.64,1);pinion(c,side*(7+(15+i*3)*v),-12-15*v-i*1.2,side*.18,Math.sin(v*18+i));c.restore();}
};
const door:Painter=(c,t,court)=>{
  const k=step(t,.18,.74);
  if(!court){
    hinge(c,-7,1,Math.sin(k*Math.PI)*.25-k*.60,()=>{
      link(c,-9,-3,5,5.6,-.3);line(c,[[-5,-3],[9,0]],ink,4.2);line(c,[[-5,-3],[9,0]],gold,2.5);
    });
    hinge(c,9+6*k,1+10*k,k*.8,()=>{
      polygon(c,[[-3,-2],[7,-1],[7,4],[4,4],[4,1],[1,1],[1,4],[-2,3]],brass);
    });
    // A fixed ward-plate holds the keyhole while the sheared teeth fall below it.
    polygon(c,[[11,-11],[17,-8],[18,3],[14,7],[9,3],[8,-6]],'#675871');
    link(c,13,-4,2.5,3.1,-.12);line(c,[[13,-2],[12,3]],ink,1.8);
  }else{
    for(let i=2;i>=0;i--){
      const x=(i-1)*11,y=i*1.8,w=8,h=17-i*1.7,shut=step(t,.12+(2-i)*.13,.52+(2-i)*.13);
      line(c,[[x-w,7],[x-w,7-h],[x-w+3,4-h],[x+w,4-h],[x+w,7]],'#4d365d',3.2);
      line(c,[[x-w,7],[x-w,7-h],[x-w+3,4-h],[x+w,4-h]],'#be99dc',1.5);
      const edge=x-w+1+(w*2-2)*shut;
      polygon(c,[[x-w+1,7-h],[edge,5-h+y*(1-shut)],[edge,7-2*(1-shut)],[x-w+1,7]],'#6a527a');
      if(shut>.24){
        const left=x-w+2,right=edge-1.5;
        polygon(c,[[left,5-h],[right,4-h],[right,-2],[left,-2]],'#4b385a','#9276a1');
        polygon(c,[[left,0],[right,-.5],[right,5],[left,6]],'#5a4267','#9276a1');
        oval(c,edge-2,0,1.1,1.1,gold);
      }
      line(c,[[x-w,8],[x+w,8]],silver,1.3);
    }
  }
};
function page(c:C,x:number,y:number,s:number,w:number,h:number,bend:number):void{
  polygon(c,[[x,y],[x+s*w,y-bend],[x+s*(w+1.5),y+h-bend],[x+s*2,y+h+1]],paper,'#735842');
  for(let i=1;i<=3;i++)line(c,[[x+s*2,y+i*2.6],[x+s*(w-2),y+i*2.6-bend]],i===1?red:'#95816a',.85);
}
const edict:Painter=(c,t,court)=>{
  const k=step(t,.19,.71);
  if(court){
    const y=2+6*k;
    polygon(c,[[-15,y+1],[14,y],[9,y+4],[2,y+5],[1,11],[-4,11],[-5,y+4]],wood);
    for(const side of [-1,1])page(c,0,y-10,side,15-12*k,10,2+9*k);
    const u=step(t,.30,.77);oval(c,9+10*u,y+4*u,2.8,1.7,brass,.32);
  }else{
    for(const side of [-1,1])hinge(c,side*(1+10*k),-4+6*k,side*.41*k,()=>{
      page(c,0,0,side,11,12,4*k);polygon(c,[[0,5],[side*3,6],[side*4,9],[side,11],[0,10]],red);
    });
  }
};
const hush:Painter=(c,t,court)=>{
  const k=step(t,.17,.74);
  if(!court){
    for(const side of [-1,1])hinge(c,side*(3+3*k),-7,side*(.12+.48*k),()=>{
      polygon(c,[[0,-5],[side*4,-3],[side*5,3],[side*8,9],[0,8],[side*1,4]],'#62918b');line(c,[[0,8],[side*8,9]],silver,1.65);
    });
    const u=step(t,.22,.68);oval(c,0,1+13*u-4*Math.sin(u*Math.PI),2.6,3.1,brass);
    for(const side of [-1,1]){c.save();c.globalAlpha*=(1-k)*.7;line(c,[[side*(12+k*6),-6],[side*(14+k*6),0],[side*(13+k*6),4]],'#bedfcd',1.2);c.restore();}
  }else{
    for(const side of [-1,1]){
      const x=side*(2+18*k),top=-21+29*k,foot=12;
      const loose=Math.sin(k*Math.PI)*3,outer=side*25;
      c.beginPath();c.moveTo(outer,-18+26*k);c.quadraticCurveTo(x+side*3,top+2+loose,x,top);
      c.bezierCurveTo(x-side*(3+loose),top+4,x+side*(4+loose),foot-5,x-side*3,foot-2);
      c.quadraticCurveTo(side*(9+15*k),foot+5,side*18,foot+1);c.quadraticCurveTo(side*22,foot-2,side*28,foot);
      c.quadraticCurveTo(outer-side*3,top+7,outer,-18+26*k);c.closePath();c.fillStyle='#416d75';c.fill();c.strokeStyle=ink;c.lineWidth=1.2;c.stroke();
      for(let j=0;j<4;j++){const u=j/3,hem=x*(1-u)+side*26*u;
        const yy=foot+Math.sin(u*Math.PI*2)*1.4;
        line(c,[[hem,yy-1],[hem+side*(1+k),yy+3-2*k]],'#b8c1a6',1.05);
        oval(c,hem+side*(1+k),yy+3-2*k,.9,1.1,brass);
      }
      for(let j=0;j<3;j++){
        const p=j/3;
        line(c,[[x+(side*20-x)*p,top+2],[x+side*(3+j),foot-1],[side*(13+j*4+5*k),foot+1]],j===0?'#c0d8cf':'#77a5a1',1.15);
      }
    }
  }
};
const siege:Painter=(c,t,court)=>{
  const k=step(t,.22,.76);
  if(!court){
    polygon(c,[[-15,7],[-5,1+6*k],[0,8]],wood);
    line(c,[[-17,-3+8*k],[7,-2+8*k]],iron,4);wheel(c,8+18*k,0,9,2.7*k);
    polygon(c,[[13+7*k,8],[20+7*k,4],[24+7*k,10]],brass);
  }else{
    line(c,[[-18,10],[-7,-10+7*k],[5,10]],wood,4);line(c,[[-14,7],[3,7]],brass,1.8);
    hinge(c,-7,-9+7*k,-.65+k*1.04,()=>{
      line(c,[[-9,0],[27,0]],wood,4);line(c,[[-9,-1],[26,-1]],brass,1);
      line(c,[[24,0],[29,4],[32,2]],silver,1.3);
    });
    line(c,[[-16,7],[-7,-3+4*k],[1,8]],'#be9765',1.7);
    oval(c,-7,-9+7*k,2.6,2.6,iron);oval(c,-7.6,-9.6+7*k,1.1,1.1,silver);
    const d=step(t,.13,.53);line(c,[[-18,-6],[-18,-1+d*6]],iron,1.6);
    polygon(c,[[-22,-1+8*d],[-13,0+8*d],[-13,5+8*d],[-21,5+8*d]],iron);
  }
};
const tithe:Painter=(c,t,court)=>{
  const k=step(t,.15,.74),tilt=.02+.33*k+.13*Math.sin(k*Math.PI*3)*(1-k);
  if(!court){
    line(c,[[-19,2],[-16,-5],[-2,-4]],brass,2.6);line(c,[[-15,4],[-1,4]],brass,2);
    line(c,[[3,4+3*k],[16+3*k,5+5*k]],brass,2.1);
    for(let i=0;i<5;i++){const u=step(t,.14+i*.07,.54+i*.07);oval(c,-11+i*4+(9+i*2)*u,3+7*u-4*Math.sin(u*Math.PI),1.9,3.4-1.7*u,i%2?gold:'#d5934d',.2+u);}
  }else{
    line(c,[[0,10],[0,-14]],brass,2.8);polygon(c,[[-9,12],[0,7],[9,12]],brass);
    hinge(c,0,-9,-tilt,()=>line(c,[[-19,0],[18,0]],gold,2.3));
    for(const side of [-1,1]){const x=side*18,y=-8-side*tilt*18;
      line(c,[[x-6,y+11],[x,y],[x+6,y+11]],brass,1.1);
      polygon(c,[[x-7,y+10],[x+7,y+10],[x+4,y+13],[x-3,y+14]],brass);
      if(side===1)for(let i=0;i<4;i++){const u=step(t,.12+i*.06,.57+i*.05);
        oval(c,x+(5+i*2)*u,y+9+(11+i*2)*u-3*Math.sin(u*Math.PI),2,1.1,gold);}
    }
  }
};
const banner:Painter=(c,t,court,accent)=>{
  const k=step(t,.19,.73);
  for(const side of court?[-1,1]:[1])hinge(c,side*9,8,side*.95*k,()=>{
    line(c,[[0,1],[0,-23]],brass,2);
    polygon(c,[[0,-23],[side*11,-21],[side*9,-11],[side,-14]],accent);
  });
};
const painters:Record<WarHouse,Painter>={pyre,chain,carrion,door,edict,hush,siege,tithe,banner};
export function paintWarFall(c:C,f:EffectVoiceFlash,t:number,art:WarFallArt):void{
  const court=art.rank==='lord',scale=Math.min(court?1.57:1.32,Math.max(court?1.26:1.08,f.radius/18));
  c.save();c.translate(f.pos.x,f.pos.y+f.radius*.77+5+step(t,0,.23)*4);
  c.scale(scale,scale);
  c.globalAlpha*=step(t,0,.14)*(1-step(t,.75,1));
  const settle=step(t,.18,.70);
  oval(c,0,8.6,(court?24:18)+4*settle,3.1,'rgba(30,22,25,.48)');
  painters[art.house](c,t,court,f.color);
  c.restore();
}
