import type { PopulationFinish } from '../../data/populationFinish';
import type { EffectVoiceFlash } from './effectVoice';
import { bodySprite, bodyTracksFacing, lookOf, spriteHalf } from './body';
import { ease, oval, panel, thread } from './odysseyBrush';

type Brush=CanvasRenderingContext2D;
type Body=()=>void;
const tau=Math.PI*2;
const ramp=(t:number,a:number,b:number)=>ease((t-a)/(b-a));
function stroke(c:Brush,p:number[],color:string,width:number) {
  c.beginPath();c.moveTo(p[0],p[1]);for(let j=2;j<p.length;j+=2)c.lineTo(p[j],p[j+1]);
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
/** Clip the native portrait in its original pose before moving a loose piece. */
function piece(c:Brush,body:Body,clip:number[],x:number,y:number,angle:number) {
  c.save();c.translate(x,y);c.rotate(angle);c.beginPath();c.moveTo(clip[0],clip[1]);
  for(let j=2;j<clip.length;j+=2)c.lineTo(clip[j],clip[j+1]);
  c.closePath();c.clip();body();c.restore();
}
function split(c:Brush,body:Body,t:number,ice:boolean) {
  const spread=ramp(t,.06,.69),tilt=ramp(t,.15,.84);
  const cut=[-2,-45,1,-12,-2,-3,2,2,-1,9,2,45];
  for(const side of [-1,1]){
    const clip=[side*55,-45,...cut,side*55,45];
    piece(c,body,clip,side*spread*(ice?8:5),tilt*(ice?5:3),side*tilt*(ice?.47:.23));
  }
  for(let i=0;i<(ice?5:4);i++){
    const u=ramp(t,.07+i*.038,.7+i*.03),side=i%2?1:-1;
    const x=side*(4+i*1.8+(3+i)*u),y=6+3*u-Math.sin(u*Math.PI)*(5+i);
    c.save();c.globalAlpha*=ramp(t,0,.25);
    if(ice)panel(c,[x-3,y,x-1,y-6,x+3,y-3,x+2,y+1],'#99c6d3','#527c94',.9);
    else panel(c,[x-1.5,y-2,x+2,y-2,x+1.4,y+2,x-.6,y+3],'#d9d1ae','#806e59',.8);
    c.restore();
  }
}
function cinders(c:Brush,t:number,body:Body) {
  const close=ramp(t,.04,.70);
  c.save();c.scale(1-.24*close,1-.79*close);body();c.restore();
  for(let i=0;i<6;i++){
    const x=(i-2.5)*3.4,u=ramp(t,.05+i*.02,.73+i*.03),h=(12+6*Math.sin(i*2))*(1-u);
    c.save();c.globalAlpha*=ramp(t,0,.18);
    c.beginPath();c.moveTo(x-2,3);c.quadraticCurveTo(x-5,-h*.55,x+3*Math.sin(i+t*6),-h);
    c.quadraticCurveTo(x+1,-h*.48,x+2.6,3);c.fillStyle=i%2?'#e78937':'#ffc36b';c.fill();
    oval(c,x,4+Math.sin(i)*1.3,2.8,1.25,u>.83?'#8d4b30':'#c57841');c.restore();
  }
}
function scar(c:Brush,t:number,body:Body) {
  const close=ramp(t,.02,.82);
  c.save();c.scale(1-.12*close,1-.92*close);body();c.restore();
  c.save();c.globalAlpha*=ramp(t,.01,.27);
  for(let i=0;i<6;i++){
    const x=-15+i*6,y=Math.sin(i*1.9)*1.2,zip=ramp(t,.08+i*.065,.36+i*.07);
    for(const s of [-1,1]){
      const h=(1-zip)*7+.7;
      stroke(c,[x-3,y+s*h,x-1,y+s*h*.45,x+1,y+s*.6],zip>.86?'#66674f':'#b0db74',1.45);
    }
  }
  c.restore();
}
function sling(c:Brush,t:number,body:Body,pose:NonNullable<EffectVoiceFlash['apparitionBody']>,heading:number) {
  const drop=ramp(t,.03,.71),slack=ramp(t,.18,.85),scale=pose.radius/18;
  // The skids splay under their own weight even when the arm was broken earlier.
  const bare=!pose.parts?.length;
  for(const side of [-1,1]){
    const x=bare?side*3.3*drop:0,y=side*(bare?-4.5:2.6)*drop,angle=side*(bare?.32:.09)*drop;
    piece(c,body,[-50,0,50,0,50,50*side,-50,50*side],x,y,angle);
  }
  if(bare){
    c.save();c.globalAlpha*=ramp(t,.09,.29);
    const u=ramp(t,.16,.77);linePin(c,8*u,9*u-5*Math.sin(Math.PI*u),1.7);c.restore();
  }
  for(const part of pose.parts??[]){
    const dx=(part.dx*Math.cos(heading)+part.dy*Math.sin(heading))/scale;
    const dy=(part.dy*Math.cos(heading)-part.dx*Math.sin(heading))/scale;
    c.save();c.translate(dx,dy+3*drop);c.rotate(part.facing-heading+drop*.54);
    const half=spriteHalf(part.radius)/scale;
    c.drawImage(bodySprite(part),-half,-half,half*2,half*2);
    if(slack>0){
      const tip=part.radius*2/scale;
      thread(c,tip*.79,0,tip+4,6*slack,tip-2*slack,7*slack,'#c7a47e',1.15);
    }
    c.restore();
  }
}
function linePin(c:Brush,x:number,y:number,r:number){oval(c,x,y,r,r,'#514b43');oval(c,x-.4,y-.7,r*.58,r*.5,'#c3b599');}
function tines(c:Brush,t:number,body:Body) {
  const hush=ramp(t,.05,.81),amp=1-hush;
  c.save();c.scale(1,1-.52*hush);body();c.restore();
  c.save();c.globalAlpha*=ramp(t,0,.25);
  for(let i=0;i<3;i++){
    const x=(i-1)*7,top=-13-i%2*7,tip=x+Math.sin(t*(34+i*9))*4*amp;
    panel(c,[x-3,4,tip-2,top+3,tip,top,tip+2,top+4,x+3,4],i===1?'#b0d9e7':'#86a8c6','#4d647d',.9);
    stroke(c,[x,2,tip,top+2],'#dceff2',1);
    if(amp>.12)thread(c,tip+4,top+1,tip+7+3*amp,top+5,tip+4,top+9,'rgba(176,215,245,.55)',1);
  }
  c.restore();
}
function gills(c:Brush,t:number,body:Body) {
  const sag=ramp(t,.04,.74);
  c.save();c.translate(0,5*sag);c.scale(1+.18*sag,1-.57*sag);body();c.restore();
  c.save();c.globalAlpha*=ramp(t,.02,.29);
  // As the cap sags the underside opens like a fan of real mushroom gills.
  const open=ramp(t,.06,.49),width=15+2*sag,lip=1+sag*3;
  c.beginPath();c.moveTo(-width,lip);c.quadraticCurveTo(0,lip-7*open,width,lip);
  c.quadraticCurveTo(0,lip+12*open,-width,lip);c.fillStyle='#776d4b';c.fill();
  for(let i=-4;i<=4;i++)thread(c,i*width*.225,lip-1, i*2.5,lip+3*open,i*.7,lip+6*open,'#d3c597',1.1);
  for(let i=0;i<7;i++){
    const u=ramp(t,.06+i*.035,.62+i*.043),x=(i-3)*3.3*(1+.56*u),y=-2+9*u-(7+i%3*2)*Math.sin(Math.PI*u);
    oval(c,x,y,1.45,1,'#ccc497');
  }
  c.restore();
}
function clutch(c:Brush,t:number,body:Body) {
  const fall=ramp(t,.08,.73);
  c.save();c.globalAlpha*=1-.72*fall;body();c.restore();
  c.save();c.globalAlpha*=ramp(t,.03,.28);
  for(let i=0;i<3;i++){
    const bx=(i-1)*9,by=i%2?5:-2;
    for(const side of [-1,1]){
      c.save();c.translate(bx+side*3.4*fall,by+fall*2);c.rotate(side*fall*.58);c.scale(side,1);
      c.beginPath();c.moveTo(0,-5);c.bezierCurveTo(5,-6,7,2,3,5);c.lineTo(0,5);c.lineTo(1.6,2);c.lineTo(-.7,.2);c.lineTo(1.1,-2);
      c.closePath();c.fillStyle='#cfbf95';c.fill();c.strokeStyle='#756c4e';c.lineWidth=.9;c.stroke();c.restore();
    }
  }
  c.restore();
}
function wilt(c:Brush,t:number,body:Body) {
  const fold=ramp(t,.08,.79);
  c.save();c.scale(1-.36*fold,1-.48*fold);body();c.restore();
  c.save();c.globalAlpha*=ramp(t,.015,.24);
  for(let i=0;i<7;i++){
    c.save();c.rotate(i*tau/7);
    const tip=18-11*fold,bend=7*fold;
    c.beginPath();c.moveTo(4,-2.7);c.bezierCurveTo(9,-8,tip+2,-5,tip,bend);
    c.bezierCurveTo(tip-3,bend-2,7,5,4,2.2);c.fillStyle=i%2?'#a75756':'#b77668';c.fill();
    thread(c,5,0,tip-3,-3,tip,bend,'#733c48',1.1);c.restore();
  }
  c.restore();
}
function caul(c:Brush,t:number,body:Body) {
  const drain=ramp(t,.06,.76),y=5*drain;
  c.save();c.translate(0,y);c.scale(1+.13*drain,1-.78*drain);body();c.restore();
  c.save();c.globalAlpha*=ramp(t,.02,.27);
  for(let j=-2;j<=2;j++){
    const x=j*4.7,slump=ramp(t,.09+.025*(j+2),.70);
    thread(c,x-2,y-11*(1-drain),x+7*slump,y+3+4*slump,x,y+6*(1-drain),'#a87c94',2);
    thread(c,x-3,y-10*(1-drain),x+4*slump,y+3+4*slump,x-1,y+5*(1-drain),'#d3a6b5',.85);
  }
  for(const side of [-1,1])thread(c,side*9,y,side*(18-4*drain),y+6,side*(20-9*drain),y+4-4*drain,'#805569',2.1);
  c.restore();
}
function well(c:Brush,t:number,body:Body) {
  const drain=ramp(t,.04,.82);
  c.save();c.scale(1-.34*drain,1-.67*drain);c.globalAlpha*=1-.48*drain;body();c.restore();
  c.save();c.globalAlpha*=ramp(t,0,.22)*(1-ramp(t,.68,.94));
  for(let i=0;i<3;i++){
    const a=i*tau/3+3.9*t,rr=17*(1-drain)+2;
    const x=Math.cos(a)*rr,y=Math.sin(a)*rr*.53-7*(1-drain);
    thread(c,x,y,-Math.sin(a)*rr,Math.cos(a)*rr*.5,0,1,'#91d4e0',1.9);
    oval(c,x,y,2.2,1.7,'#d9f5eb');
  }
  c.restore();
}
function ribs(c:Brush,t:number,body:Body) {
  const sink=ramp(t,.05,.81);
  c.save();c.translate(0,3*sink);c.scale(1+.1*sink,1-.58*sink);body();c.restore();
  c.save();c.globalAlpha*=ramp(t,.01,.26);
  for(let j=0;j<6;j++){
    const u=ramp(t,.06+j*.055,.37+j*.065),x=(j-2.5)*4.3;
    thread(c,x,6,x-6+6*u,-8+9*u,x+2+4*u,-11+14*u,'#6a6151',3.4);
    thread(c,x,5,x-6+6*u,-9+9*u,x+2+4*u,-12+14*u,'#d1c8a8',2);
  }
  c.restore();
}
function jar(c:Brush,t:number,body:Body) {
  const slip=ramp(t,.04,.70),gap=ramp(t,.18,.78);
  piece(c,body,[-45,-45,45,-45,45,-9,-45,-9],8*slip,12*slip,.72*slip);
  piece(c,body,[-45,-9,4,-9,0,-2,4,3,-3,12,-3,45,-45,45],-3*gap,2*gap,-.20*gap);
  piece(c,body,[4,-9,45,-9,45,45,-3,45,-3,12,4,3,0,-2],3*gap,2*gap,.16*gap);
}
function tunnel(c:Brush,t:number,body:Body) {
  const bury=ramp(t,.08,.83);
  c.save();c.scale(1-.12*bury,1-.38*bury);c.globalAlpha*=1-.60*bury;body();c.restore();
  c.save();c.globalAlpha*=ramp(t,0,.25);
  for(let j=0;j<16;j++){
    const a=j*2.4,reach=17-(9+j%4)*ramp(t,.04+(j%5)*.06,.59+(j%5)*.06),x=Math.cos(a)*reach,y=Math.sin(a)*reach*.60;
    oval(c,x,y,2.8+j%3,1.8+j%2,['#876245','#9a7854','#694d3e'][j%3],a);
    stroke(c,[x-1.8,y-.7,x+.8,y-1.1],'#b39974',.7);
  }
  c.restore();
}
function comb(c:Brush,t:number,body:Body) {
  const buckle=ramp(t,.10,.78);
  c.save();c.scale(1+.14*buckle,1-.48*buckle);body();c.restore();
  c.save();c.globalAlpha*=ramp(t,.01,.25);
  for(let j=0;j<7;j++){
    const a=(j-1)*tau/6,u=ramp(t,.04+j*.05,.40+j*.045);
    const x=j?Math.cos(a)*8:0,y=(j?Math.sin(a)*8:0)*(1-.53*u);
    const p:number[]=[];
    for(let k=0;k<6;k++){const q=k*tau/6;p.push(x+Math.cos(q)*4.7+Math.sin(q)*1.7*u,y+Math.sin(q)*4.7*(1-.80*u));}
    panel(c,p,'#6f4a2e','#d4a766',1.35);
  }
  c.restore();
}
function tally(c:Brush,t:number,quota:number) {
  const slot=(Math.max(1,Math.floor(quota))-1)%5,cut=ramp(t,.14,.67);
  c.rotate(-.24);
  // Only the active group of five is inscribed. Earlier sticks sit bound underneath.
  const sticks=Math.min(2,Math.floor((quota-1)/5));
  for(let j=sticks;j>0;j--)panel(c,[-16+j,j*2,16+j,j*2-1,16+j,4+j*2,-15+j,5+j*2],'#886b4f','#514438',1);
  panel(c,[-16,-3,-14,-5,16,-5,17,4,13,5,-15,4],'#ad885b','#52463e',1.2);
  for(let j=0;j<slot;j++)stroke(c,[-9+j*5,-3,-10+j*5,2],'#594434',1.8);
  const x=slot===4?-12:-9+slot*5,y=slot===4?3:-3;
  const tipX=x+(slot===4?22:-1)*cut,tipY=y+(slot===4?-7:6)*cut;
  stroke(c,[x,y,tipX,tipY],'#704f36',2.5);stroke(c,[x+.5,y,tipX+.5,tipY],'#f2d9ab',1.15);
  if(cut>0&&cut<1)panel(c,[tipX,tipY,tipX+3,tipY-7,tipX+5,tipY-8],'#d8d5c3','#776d61',.7);
}
function standard(c:Brush,t:number) {
  const rise=ramp(t,.02,.40),unroll=ramp(t,.24,.73),top=7-30*rise;
  stroke(c,[-8,9,-8,top],'#805d41',2.2);
  if(rise>.1){
    const x=-8+19*unroll,b=Math.sin(t*12)*1.7;
    panel(c,[-8,top+2,x,top+3+b,x-4*unroll,top+7,x,top+11+b,-8,top+10],'#c3cec0','#697c73',1.1);
    linePin(c,-8,top,1.7);
  }
}
function writs(c:Brush,t:number) {
  const bind=ramp(t,.12,.62),seal=ramp(t,.47,.78);
  for(let j=2;j>=0;j--){
    c.save();c.translate(j*(5-4*bind),-j*(4-3*bind));c.rotate((j-1)*.28*(1-bind));
    panel(c,[-10,-6,8,-7,10,-4,10,6,-9,7],'#d5bc8c','#705c47',1);
    for(let k=0;k<2;k++)stroke(c,[-6,-3+k*3,4-k*2,-3+k*3],'#9a825f',.9);
    c.restore();
  }
  if(seal>0){oval(c,5,2,3.7*seal,3.3*seal,'#993e42');oval(c,4.4,1.2,1.8*seal,1.3*seal,'#cf8680');}
}

export function paintPopulationFinish(c:Brush,f:EffectVoiceFlash,t:number,form:PopulationFinish) {
  const portrait=f.apparitionBody;
  c.save();c.translate(f.pos.x,f.pos.y);c.lineCap='round';c.lineJoin='round';
  c.globalAlpha*=1-ramp(t,.73,1);
  if(portrait){
    const half=spriteHalf(portrait.radius),r=portrait.radius/18,sprite=bodySprite(portrait);
    const heading=bodyTracksFacing(portrait.shape,lookOf(portrait.look))?portrait.facing:0;
    c.rotate(heading);c.scale(r,r);
    const body=()=>c.drawImage(sprite,-half/r,-half/r,2*half/r,2*half/r);
    switch(form){
      case 'ossuary':split(c,body,t,false);break;
      case 'rime':split(c,body,t,true);break;
      case 'cinders':cinders(c,t,body);break;
      case 'scar':scar(c,t,body);break;
      case 'sling':sling(c,t,body,portrait,heading);break;
      case 'resonance':tines(c,t,body);break;
      case 'gills':gills(c,t,body);break;
      case 'clutch':clutch(c,t,body);break;
      case 'wilt':wilt(c,t,body);break;
      case 'caul':caul(c,t,body);break;
      case 'well':well(c,t,body);break;
      case 'ribs':ribs(c,t,body);break;
      case 'jar':jar(c,t,body);break;
      case 'tunnel':tunnel(c,t,body);break;
      case 'comb':comb(c,t,body);break;
    }
  }else{
    // The contract beat sits beside the footprint; leave the existing mark/loot legible.
    c.globalAlpha*=ramp(t,0,.19);
    c.translate(-Math.min(30,Math.max(12,f.radius))+1,5);
    if(form==='quota')tally(c,t,f.objectiveQuota??1);
    if(form==='allClear')standard(c,t);
    if(form==='writBook')writs(c,t);
  }
  c.restore();
}
