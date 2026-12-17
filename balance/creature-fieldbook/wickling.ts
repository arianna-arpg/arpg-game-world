import {mix} from '../../src/render/vis/color';
import type {PartPainter} from '../../src/render/vis/parts';

// Preserve the four-legged candle from the pages 37–40 study in facing
// space. The expansion viewer can be built without the base fieldbook.
export const wickling:PartPainter=(c,r,spec,palette,seconds=0)=>{
  const phase=seconds/1.7;
  const t=phase<.6 ? -Math.sin(Math.PI*phase/.6) : Math.sin(Math.PI*(phase-.6)/.4);
  c.save();c.scale(r/100,r/100);
  const pale='#fff1ca',cream='#efd291',drip='#d29e59',char='#593837',glow='#ffed9c';
  c.lineCap=c.lineJoin='round';
  const tint=(b:string,f=.32)=>mix(b,'#fff1ce',f),shade=(b:string,f=.42)=>mix(b,'#20182a',f);
  function at(x:number,y:number,a:number,paint:()=>void,sx=1,sy=sx){
    c.save();c.translate(x,y);c.rotate(a);c.scale(sx,sy);paint();c.restore();
  }
  function pair(paint:(s:number)=>void){paint(1);at(0,0,0,()=>paint(-1),1,-1)}
  function fill(col:string,edge=0){
    c.fillStyle=col;c.fill();
    if(edge){c.strokeStyle=shade(col,.72);c.lineWidth=edge;c.stroke()}
  }
  function e(col:string,x:number,y:number,u:number,v=u,a=0,edge=0){
    c.beginPath();c.ellipse(x,y,u,v,a,0,Math.PI*2);fill(col,edge);
  }
  function oval(col:string,x:number,y:number,u:number,v=u,a=0){
    at(x,y,a,()=>{
      e(shade(col,.28),0,0,u,v,0,3);
      e(col,-u*.06,-v*.12,u*.93,v*.85);
      e(tint(col,.29),-u*.23,-v*.45,u*.47,v*.235,-.18);
    });
  }
  function path(q:number[],smooth:boolean,closed:boolean){
    const n=q.length;
    c.beginPath();
    if(smooth&&closed)c.moveTo((q[n-2]+q[0])/2,(q[n-1]+q[1])/2);else c.moveTo(q[0],q[1]);
    if(smooth){
      for(let j=closed?0:2;j<n-2;j+=2)c.quadraticCurveTo(q[j],q[j+1],(q[j]+q[j+2])/2,(q[j+1]+q[j+3])/2);
      if(closed)c.quadraticCurveTo(q[n-2],q[n-1],(q[n-2]+q[0])/2,(q[n-1]+q[1])/2);
      else c.lineTo(q[n-2],q[n-1]);
    }else for(let j=2;j<n;j+=2)c.lineTo(q[j],q[j+1]);
    if(closed)c.closePath();
  }
  function b(col:string,...q:number[]){path(q,true,true);fill(col,3)}
  function wash(col:string,...q:number[]){path(q,true,true);fill(col)}
  function l(col:string,w:number,...q:number[]){path(q,true,false);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
  function cord(col:string,w:number,...q:number[]){
    l(shade(col,.65),w+4,...q);l(col,w,...q);l(tint(col),w*.27,...q.map((v,i)=>i%2?v-w*.19:v));
  }
  // Taper a curved stroke from a broad root to a fine end.
  function hook(col:string,w:number,x:number,y:number,u:number,v:number,X:number,Y:number){
    const a=Math.atan2(v-y,u-x),dx=Math.sin(a)*w/2,dy=-Math.cos(a)*w/2;
    c.beginPath();c.moveTo(x+dx,y+dy);c.quadraticCurveTo(u+dx,v+dy,X,Y);
    c.quadraticCurveTo(u-dx,v-dy,x-dx,y-dy);c.closePath();fill(col,2.6);
    c.beginPath();c.moveTo(x+dx*.48,y+dy*.48);c.quadraticCurveTo(u,v,X,Y);
    c.strokeStyle=tint(col,.41);c.lineWidth=Math.max(1.3,w*.12);c.stroke();
  }
  function halo(col:string,x:number,y:number,r:number){
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col+'a8');g.addColorStop(1,col+'00');
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }

  pair(s=>{
    for(const i of [-1,1]){
      const x=i*53+s*11*t;
      cord(cream,10,0,21,x,46,x+4,65);
      hook(pale,9,x+4,64,x,86,x+24,91);
    }
  });
  at(21,0,.05*t,()=>{
    b(cream,-28,-37,27,-40,47,-17,47,29,16,38,-25,35);
    pair(()=>{e(char,36,14,8,7);e(glow,38,14,4)});
    oval(pale,-6,0,33,39);
    for(let j=-1;j<=1;j++)wash(pale,5,j*22-8,41-9*j*j,j*22,9,j*22+7);
    oval(drip,-9,0,21,25);
    l(char,6,-6,1,-29,2);
    halo('#ffb030',-39,0,57+8*t);
    b('#f47c22',-20,0,-38,-24,-56,-10,-86+t*13,-13*t,-53,21,-32,16);
    hook('#fff9ac',19,-31,0,-43,5,-69+13*t,-9*t);
  },1.22);
  c.restore();
};
