import type { SeetheBeat } from '../../data/seetheArt';
import type { EffectVoiceFlash } from './effectVoice';

type C=CanvasRenderingContext2D;
type P=[number,number];
const dark='#3e3130',rim='#957355',horn='#c09a69',tip='#f3d49a',resin='#cb7a31',honey='#ffc869',wing='#cfb888';
function ease(t:number,a:number,b:number):number{const n=Math.min(1,Math.max(0,(t-a)/(b-a)));return n*n*(3-2*n);}
function oval(c:C,x:number,y:number,rx:number,ry:number,fill:string,tilt=0):void{
  c.beginPath();c.ellipse(x,y,Math.max(.03,rx),Math.max(.03,ry),tilt,0,Math.PI*2);c.fillStyle=fill;c.fill();
}
function path(c:C,p:P[],color:string,edge=dark):void{
  c.beginPath();c.moveTo(...p[0]);for(let i=1;i<p.length;i++)c.lineTo(...p[i]);c.closePath();c.fillStyle=color;c.fill();c.lineWidth=.9;c.strokeStyle=edge;c.stroke();
}
function silk(c:C,a:P,k:P,b:P,color:string,width:number):void{
  c.beginPath();c.moveTo(...a);c.quadraticCurveTo(...k,...b);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
/** A horn lip seen in section, with a dark lumen rather than a circular aura. */
function flute(c:C,x:number,y:number,h:number,spread:number,tilt:number):void{
  c.save();c.translate(x,y);c.rotate(tilt);
  const s=spread;
  path(c,[[-s*.62,1],[-s*.46,-h*.5],[-s,-h*.88],[-s*.9,-h],[s*.9,-h],[s,-h*.87],[s*.42,-h*.54],[s*.61,1]],horn);
  oval(c,0,-h*.94,s,2.25,dark);silk(c,[-s,-h*.94],[0,-h+4],[s,-h*.94],tip,1.3);
  silk(c,[-s*.32,0],[-s*.18,-h*.52],[-s*.69,-h*.75],rim,1.25);c.restore();
}
function throat(c:C,f:EffectVoiceFlash,t:number):void{
  const r=f.radius,load=Math.min(1,Math.max(0,f.seetheCue?.load??.4)),open=ease(t,.01,.41);
  const breath=.5+.5*Math.sin(t*(9+load*9));
  // A breathing slit in the shell connects the outer pipes to a single living organ.
  const y0=r*.27,w=r*(.29+.11*load),mouth=(1.6+load*3.2+breath*2.1)*open;
  oval(c,0,y0,w+1,mouth+2,rim,-.08);
  oval(c,0,y0,w,mouth,dark,-.08);
  for(const side of [-1,1]){
    const y=y0+side*(mouth+1.3);
    silk(c,[-w,y0],[-w*.12,y+side*4],[w,y0],side>0?horn:tip,2.35);
    for(let j=0;j<3;j++){const x=(j-1)*w*.54;
      silk(c,[x,y],[x+side*2,y+side*3],[x+side*3,y+side*5],rim,1.3);}
  }
  oval(c,w*.2,y0,w*.35,mouth*.46,resin);
  for(const side of [-1,1])for(let j=0;j<2;j++){
    const k=ease(t,.035+j*.09,.4+j*.07),x=side*(r*.60+j*3.6),y=r*.46-j*4;
    oval(c,x,y+1,5,2.2,'#554332');
    flute(c,x,y,3+k*(6+load*8+j*3),2.4+open*(.8+load)+breath*.8,side*(.28+.12*j));
    if(k>.55){const d=((t*1.55+j*.31+(side+1)*.12)%1);
      c.save();c.globalAlpha*=Math.sin(Math.PI*d)*k;oval(c,x+side*(4+d*6),y-8-d*(9+load*9),1.2+load,.85,honey);c.restore();}
  }
}
function bead(c:C,x:number,y:number,s:number):void{
  oval(c,x,y,s,s*.79,'#ae6228');oval(c,x-.3,y-.6,s*.82,s*.62,'#edaa4d');
  oval(c,x-s*.24,y-s*.31,s*.32,s*.16,'#ffdf98',-.25);
}
function cache(c:C,f:EffectVoiceFlash,t:number,split:boolean):void{
  const r=f.radius,k=ease(t,.05,.65),y=r*.54,wide=r*.66;
  for(const side of [-1,1]){
    const x=side*(wide+(split?8*k:0));
    c.save();c.translate(x,y);c.rotate(side*(.15+k*(split?.85:.29)));
    path(c,[[0,4],[-4,1],[-5,-5],[-1,-12],[4,-9],[6,-3],[4,1]],'#997044',rim);
    silk(c,[-3,-4],[-.3,-3],[3,-8],tip,1.3);c.restore();
    if(split)for(let i=0;i<3;i++){
      const n=ease(t,.09+i*.055,.66+i*.045);
      bead(c,side*(3+(i*4+7)*n),y+4+n*(i+2)-Math.sin(n*Math.PI)*(4+i),1.7+.45*i);
    }
  }
  if(!split){
    // One heavy meniscus pulls free of the cracked skin; the viscous neck stays attached.
    const top=y-5,end=y+2+9*k,x=wide*.16;
    silk(c,[-wide*.62,top-1],[0,top+5],[wide*.62,top-2],dark,3);
    c.beginPath();c.moveTo(-wide*.60,top);c.bezierCurveTo(-3,y+1,x-1,end-5,x-3,end-1);
    c.bezierCurveTo(x-6,end+5,x+6,end+5,x+3,end-1);c.bezierCurveTo(x+1,end-5,3,y+1,wide*.62,top-2);
    c.quadraticCurveTo(0,top+3,-wide*.60,top);c.fillStyle='#cc842f';c.fill();c.strokeStyle='#986638';c.lineWidth=.85;c.stroke();
    silk(c,[-wide*.32,top+1],[x,y+1],[x-.7,end-2],honey,1.55);oval(c,x-1,end+.2,1.45,.8,tip);
    oval(c,-wide*.55,y+1,2,2.8,'#dc9c42');
  }else{oval(c,0,y+6,2+9*k,1+2*k,'#a76b37');}
}
function stamp(c:C,f:EffectVoiceFlash,t:number,beat:'pinch'|'sealed'|'spent'):void{
  const k=ease(t,.03,.67),r=f.radius,reach=beat==='spent'?1.28:1;
  for(const side of [-1,1]){
    const x=side*(r*.83+5),y=9;
    c.save();c.translate(x,y);c.rotate(side*(.12+1.16*k));
    flute(c,0,0,13-3*k,4.3-2*k,0);c.restore();
    for(let j=0;j<3;j++){
      const n=ease(t,.08+j*.05,.7+j*.03),dx=x+side*(j*3+6)*n;
      path(c,[[dx,9+j],[dx+side*3,9+j-n*3],[dx+side*4,10+j]],horn);
    }
    if(beat!=='pinch'){
      const lip=x+side*(6+13*k)*reach;
      silk(c,[x,12],[lip,14+4*k],[lip+side*4,11+k],dark,3);
      silk(c,[x,11],[lip,13+4*k],[lip+side*4,10+k],rim,1.1);
    }
  }
  // The open socket progressively closes as the last living throat goes quiet.
  const y0=12,rimW=r*(beat==='pinch'?.47:.78);
  oval(c,0,y0+2,rimW+4,4,'#715538');
  oval(c,0,y0,rimW,4.5*(1-.77*k),dark);
  for(const side of [-1,1]){
    const x=side*(rimW+3);
    path(c,[[x,11],[x-side*(3+6*k),8],[x-side*(7+9*k),11+k],[x-side*4,14]],horn);
  }
  if(beat==='sealed'&&f.facing!==undefined){
    const dir=f.facing;
    for(let i=0;i<3;i++){const n=ease(t,.14+i*.10,.51+i*.1),d=r+7+i*8;
      c.save();c.globalAlpha*=n*(1-ease(t,.56+i*.08,.78+i*.06));flute(c,Math.cos(dir)*d,Math.sin(dir)*d+8,4+3*n,2.25,.2*Math.cos(dir));c.restore();}
  }
  if(beat==='pinch'){const u=ease(t,.27,.7);bead(c,-r-7,8-8*Math.sin(u*Math.PI),2*(1-u)+.7);}
  if(beat==='spent')for(let j=-2;j<=2;j++){const n=ease(t,.08+Math.abs(j)*.08,.60+Math.abs(j)*.08),x=j*5.7;
    path(c,[[x-5,13],[x-3,7-3*(1-n)],[x+4,8+2*n],[x+5,13],[x,16]],'#ac8c63');
    silk(c,[x-3,12],[x,10+n],[x+2,10],rim,1);
  }
}
function insect(c:C,x:number,y:number,scale:number,a:number,flap:number,shadow=false):void{
  c.save();c.translate(x,y);c.rotate(a);c.scale(scale,scale);
  for(const side of [-1,1]){
    const h=(4.5+2*flap)*side;
    path(c,[[-1,0],[-4,h*.65],[-9,h],[-7,h*1.24],[-1,h*.91],[2,1.6*side]],shadow?'#554c4a':wing,shadow?'#514a46':rim);
    if(!shadow)silk(c,[-7,h],[-3,h*.78],[1,side],tip,.9);
  }
  oval(c,0,0,5,1.85,shadow?'#4b4444':dark);if(!shadow){oval(c,2,0,2,1.9,'#ae8042');oval(c,3.2,-.7,.85,.7,honey);}c.restore();
}
function passage(c:C,f:EffectVoiceFlash,t:number,turn:boolean):void{
  const form=f.seetheCue?.form??'braid',load=Math.min(1,Math.max(0,f.seetheCue?.load??.65));
  const n=Math.max(3,Math.min(12,Math.round(2+load*10))),dir=f.facing??0;
  const co=Math.cos(dir),si=Math.sin(dir),span=turn?83:117;
  for(let i=0;i<n;i++){
    const v=ease(t,i/(n*5),.76+i/(n*5)),rank=Math.floor(i/2),side=i%2?1:-1;
    const arc=Math.sin(v*Math.PI),along=(v-.47)*span-(turn?0:rank*5);
    const lane=side*(form==='veil'?15+rank*7:form==='bank'?6+rank*4:9+Math.sin(v*6+rank*.5)*9);
    // The thin veil fans apart, a braid crosses itself, a bank wheels in ranks.
    let cross=lane+Math.sin(i*2.6)*3;
    if(turn){
      if(form==='bank')cross=side*(6+rank*5+arc*11);
      else if(form==='veil')cross=side*(10+v*(19+rank*6)+arc*8);
      else cross=side*(19*Math.cos(v*Math.PI)+arc*(8+rank*3));
    }
    const x=along*co-cross*si,y=along*si+cross*co;
    const a=dir+(turn?side*(1-v)*1.65:side*Math.cos(v*5+rank)*.16);
    const lift=7+7*arc+(i%3)*1.7,s=turn?.92:form==='bank'?.85:.73;
    c.save();c.globalAlpha*=ease(t,0,.13)*(1-ease(v,.87,1));insect(c,x+3,y+4,s*.89,a,0,true);
    insect(c,x,y-lift,s,a,Math.sin(t*31+i*2.6));c.restore();
  }
}
/** A royal alate's paired translucent, vein-ribbed cases. */
function elytra(c:C,r:number,t:number,fall:boolean):void{
  const k=ease(t,.02,.70);
  for(const side of [-1,1]){
    c.save();c.translate(side*(r*.82+(fall?6*k:0)),r*.42+3+(fall?5*k:0));
    c.rotate(side*(.22+(fall?.99*k:.20*Math.sin(t*11))));
    path(c,[[0,2],[side*3,-6],[side*7,-12],[side*11,-13],[side*10,-5],[side*5,0]],'#b99e6c');
    silk(c,[0,2],[side*5,-4],[side*10,-12],tip,1.3);
    silk(c,[side*4,-3],[side*7,-4],[side*9,-7],rim,.95);c.restore();
  }
}
export function paintSeethe(c:C,f:EffectVoiceFlash,t:number,beat:SeetheBeat):void{
  c.save();c.translate(f.pos.x,f.pos.y);c.lineJoin='round';c.lineCap='round';
  c.globalAlpha*=ease(t,0,.11)*(1-ease(t,.74,1));
  if(beat==='throat')throat(c,f,t);
  else if(beat==='cache'||beat==='spill')cache(c,f,t,beat==='spill');
  else if(beat==='pinch'||beat==='sealed'||beat==='spent')stamp(c,f,t,beat);
  else if(beat==='passage')passage(c,f,t,false);
  else if(beat==='tremor'||beat==='nectar'){
    const dir=f.facing??0,sx=Math.cos(dir),sy=Math.sin(dir);
    for(let i=0;i<4;i++){
      const k=ease(t,.035+i*.055,.24+i*.085),d=f.radius+9+i*10;
      if(k<=0)continue;
      const x=sx*d-sy*(i%2?2:-2),y=sy*d+sx*(i%2?2:-2);
      c.save();c.globalAlpha*=k;
      if(beat==='nectar'){bead(c,x,y,1.6+i*.36);silk(c,[x-2*sx,y-2*sy],[x-4*sx,y-3*sy],[x-6*sx,y-6*sy],resin,1.3);}
      else{flute(c,x,y,2+6*k,2.3,.24*sx);oval(c,x+4,y,2.1,1.1,rim);}
      c.restore();
    }
  }else if(beat==='stray'){
    c.save();c.translate(-f.radius*.67,8);c.rotate(-ease(t,.07,.78));elytra(c,3,t,false);c.restore();
  }
  else{elytra(c,f.radius,t,beat!=='alate');if(beat==='wheel')passage(c,f,t,true);}
  c.restore();
}
