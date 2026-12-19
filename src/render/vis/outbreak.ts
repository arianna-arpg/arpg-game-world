import type { OutbreakArt } from '../../data/outbreakArt';
import type { EffectVoiceFlash } from './effectVoice';

type Brush = CanvasRenderingContext2D;
const tau = Math.PI * 2;
function smooth(t:number, a:number, b:number):number {
  const x=Math.max(0,Math.min(1,(t-a)/(b-a)));
  return x*x*(3-2*x);
}
function oval(c:Brush,x:number,y:number,rx:number,ry:number,ink:string,angle=0):void {
  c.beginPath();c.ellipse(x,y,Math.max(.04,rx),Math.max(.04,ry),angle,0,tau);c.fillStyle=ink;c.fill();
}
function pipe(c:Brush,ink:string,width:number):void {
  c.strokeStyle=ink;c.lineWidth=width;c.stroke();
}
function skin(c:Brush,fill:string,edge:string):void {
  c.fillStyle=fill;c.fill();pipe(c,edge,1.3);
}

/** Gas is a folding sheet above a split, translucent reservoir. The hem curls back into the plume. */
function blister(c:Brush,open:number,breath:number,t:number,accent:string,spent:boolean):void {
  const h=3+open*9;
  c.beginPath();c.moveTo(-10,1);c.bezierCurveTo(-10,-h*.6,-5,-h-1,-2,-h);
  c.bezierCurveTo(6,-h*1.3,10,-h*.38,11,1);c.quadraticCurveTo(2,4,-10,1);
  skin(c,spent?'#71694c':'#79804c','#403e35');
  c.beginPath();c.moveTo(-7,0);c.quadraticCurveTo(-6,-h*.8,-2,-h*.82);pipe(c,'#d1c688',1.75);
  c.beginPath();c.moveTo(0,-h*.75);c.quadraticCurveTo(2,-h*.36,5,0);pipe(c,'#514734',1.6);
  oval(c,4,-h*.45,1.6,1.05,spent?'#a19670':accent);
  const reach=breath*(16+4*Math.sin(t*7)),sway=5*Math.sin(t*6.5);
  if(reach<.14)return;
  // A low, scalloped bank drifts *sideways*. Lamination and space between the
  // rolling lobes distinguish gas from stalks, especially at combat zoom.
  c.save();c.globalAlpha*=.65*breath;
  for(let j=0;j<2;j++){
    const phase=(t*.88+j*.52)%1, drift=(9+phase*19)*breath, lift=(-5-6*phase)*breath;
    c.save();c.translate(drift,-h+lift);c.scale((.8+.5*phase)*breath,.52+.18*phase);
    c.globalAlpha*=Math.sin(Math.PI*phase)*.8;
    c.beginPath();c.moveTo(-12,2);c.bezierCurveTo(-17,-4,-10,-9,-5,-6);
    c.bezierCurveTo(-4,-13,6,-13,8,-6);c.bezierCurveTo(15,-9,20,-2,16,1);
    c.bezierCurveTo(20,6,7,4,4,5);c.bezierCurveTo(-2,7,-13,6,-12,2);
    c.fillStyle=spent?'#aaa68e':'#b6c786';c.fill();
    c.beginPath();c.moveTo(-10,0);c.bezierCurveTo(-8,-5,-5,-3,-3,-5);c.bezierCurveTo(1,-9,6,-7,8,-4);
    pipe(c,'#e4e7b8',1.9);c.restore();
  }
  c.restore();
  c.save();c.globalAlpha*=.53*breath;
  c.beginPath();c.moveTo(-4,-h+2);c.bezierCurveTo(2,-h-10,10,-h-12,19,-h-10);
  c.bezierCurveTo(27,-h-13,32,-h-9,34,-h-6);c.bezierCurveTo(21,-h-10,12,-h+3,-4,-h+2);
  c.fillStyle=spent?'#959d89':'#a8ba86';c.fill();c.restore();
  c.save();c.globalAlpha*=.22+.1*breath;
  c.beginPath();c.moveTo(-2,-h*.8);c.bezierCurveTo(-9,-h-reach*.25,10+sway,-h-reach*.64,2+sway,-h-reach);
  c.bezierCurveTo(18+sway,-h-reach*.73,4,-h-reach*.38,3,-h-reach*.12);
  c.quadraticCurveTo(7,-h*.7,-2,-h*.8);c.fillStyle=spent?'#a8a486':'#d4db9b';c.fill();
  c.beginPath();c.moveTo(1,-h);c.bezierCurveTo(-3,-h-reach*.38,12+sway,-h-reach*.57,7+sway,-h-reach*.78);
  pipe(c,'#edf1bb',1.3);c.restore();
}
/** A traveling double beat shortens the belly of a tendon and catches its lighter fibres. */
function sinew(c:Brush,open:number,pulse:number,t:number,accent:string,spent:boolean):void {
  const hump=2.7+open*6.7+pulse*4.6, drop=(1-open)*4;
  for(const s of [-1,1]){
    c.beginPath();c.moveTo(s*4,0);c.bezierCurveTo(s*9,-4+drop,s*10,5+drop,s*19,1+drop);
    pipe(c,'#4c3e33',3.8);pipe(c,spent?'#a18b6b':'#c8aa68',1.7);
    c.beginPath();c.moveTo(s*12,2+drop);c.quadraticCurveTo(s*15,5+drop,s*17,7+drop);pipe(c,'#a78b68',1.1);
  }
  c.beginPath();c.moveTo(-12,1);c.bezierCurveTo(-7,-hump-1,-2,-hump*1.1,1,-hump*.78);
  c.bezierCurveTo(5,-hump-1,10,-hump*.6,13,1);c.bezierCurveTo(5,hump*.54,-7,hump*.8,-12,1);
  skin(c,spent?'#80735c':'#aa7048','#503634');
  for(let j=-1;j<=1;j++){
    const x=j*4.3;c.beginPath();c.moveTo(x-2,2);c.quadraticCurveTo(x+3,-hump*.35,x+3.3,-hump*.67);pipe(c,spent?'#b0a082':'#f0c980',1.2);
  }
  if(pulse>.02){
    c.save();c.globalAlpha*=pulse;c.beginPath();c.moveTo(-11,1);c.quadraticCurveTo(0,-hump*.63,12,0);pipe(c,accent,3.2);
    const x=-8+16*((t%1+1)%1);
    oval(c,x,-2,4.3,2.2,'#dce270');oval(c,x+.6,-2.5,2.3,1.2,'#ffffda');c.restore();
  }
}
/** A bifurcated sheath bends at successive joints; a torn web hangs between the lower spurs. */
function sheath(c:Brush,open:number,t:number,accent:string,spent:boolean):void {
  const dx=2*Math.sin(t*6),rise=open;
  for(const side of [-1,1]){
    const x=side;
    const elbowX=x*(10+2*rise),elbowY=-1-rise*(side<0?11:8);
    const kneeX=x*(14-4*rise)+dx,kneeY=-3-rise*(side<0?20:15);
    const tipX=kneeX-x*(3+4*rise),tipY=kneeY+1+rise*4;
    c.beginPath();c.moveTo(-x*1.5,2);c.bezierCurveTo(x*2,-4,elbowX-x*3,elbowY+4,elbowX-x*1.7,elbowY);
    c.quadraticCurveTo(kneeX-x*1.6,kneeY-3,tipX,tipY);
    c.quadraticCurveTo(kneeX+x*3,kneeY-5,kneeX+x*1.8,kneeY+1);
    c.quadraticCurveTo(elbowX+x*2,elbowY+5,x*4,2);c.closePath();
    skin(c,spent?'#826e74':'#885375','#473645');
    c.beginPath();c.moveTo(x*4,0);c.quadraticCurveTo(x*9,-3,elbowX,elbowY+1);
    pipe(c,spent?'#bda79c':accent,1.8);
    c.beginPath();c.moveTo(elbowX,elbowY-1);c.quadraticCurveTo(kneeX,kneeY-3,tipX,tipY);
    pipe(c,'#e9cdbd',1.8);oval(c,elbowX,elbowY,2,1.3,'#bba09c');
    if(side<0){
      c.beginPath();c.moveTo(elbowX+2,elbowY+4);c.quadraticCurveTo(elbowX-7,elbowY+2,elbowX-6,elbowY-4-rise*3);
      c.quadraticCurveTo(elbowX-4,elbowY,elbowX+2,elbowY+1);skin(c,'#ac7796','#563e55');
    }
  }
  c.save();c.globalAlpha*=.58;
  c.beginPath();c.moveTo(-10,-2-rise*8);c.quadraticCurveTo(-1,3,10,-1-rise*6);
  c.quadraticCurveTo(4,1,2,4);c.quadraticCurveTo(-4,2,-10,-2-rise*8);c.fillStyle=spent?'#8c7b7e':'#bb82ac';c.fill();c.restore();
}
function organism(c:Brush,art:OutbreakArt,open:number,emission:number,t:number,accent:string,spent:boolean):void {
  if(art.form==='miasma')blister(c,open,emission,t,accent,spent);
  else if(art.form==='adrenal'){
    const phase=(t*2.45)%1;
    const pulse=Math.exp(-Math.pow((phase-.2)/.1,2))+.67*Math.exp(-Math.pow((phase-.52)/.09,2));
    sinew(c,open,pulse*emission,t,accent,spent);
  }else sheath(c,open,t,accent,spent);
}
export function paintOutbreak(c:Brush,f:EffectVoiceFlash,t:number,art:OutbreakArt):void {
  const {beat}=art,worn=art.worn,cut=beat==='cut',wane=beat==='wane',spent=cut||wane;
  c.save();c.translate(f.pos.x,f.pos.y);c.lineCap='round';c.lineJoin='round';
  c.globalAlpha*=smooth(t,0,.105)*(1-smooth(t,.75,1));
  if(beat==='bearing'){
    // A short trail travels only toward the real host; the last mark points down the bearing.
    c.rotate(f.facing??0);
    for(let i=0;i<3;i++){
      const k=smooth(t,.04+i*.09,.31+i*.09)*(1-smooth(t,.54+i*.07,.79+i*.07));
      c.save();c.globalAlpha*=k;c.translate(i*10-7,(1-i%2)*2);c.rotate(Math.PI*.49);c.scale(.28+i*.055,.32+i*.09);
      organism(c,art,k,k,t+i*.1,f.color,false);c.restore();
    }
  }else if(beat==='plant'){
    // The spill goes into the growing green skin. Its forks follow behind the
    // native damaging edge and never draw an independent hazard boundary.
    for(let i=0;i<4;i++){
      const angle=[-.38,1.06,2.85,4.15][i], k=smooth(t,.04+i*.038,.53+i*.058);
      c.save();c.rotate(angle);c.scale(1,.74);
      const reach=(22+i*2)*k;
      c.beginPath();c.moveTo(2,0);c.bezierCurveTo(reach*.48,-4,reach*.6,5,reach,1);
      pipe(c,'#424c2f',3.6);pipe(c,'#aec473',1.45);
      c.beginPath();c.moveTo(reach*.53,0);c.quadraticCurveTo(reach*.77,-1,reach*.84,-5*k);pipe(c,'#b3c775',1.3);
      if(i%2===0){c.translate(reach*.74,-1);c.scale(.52,.55);organism(c,art,1-k,k*.65,t,f.color,false);}
      c.restore();
    }
  }else{
    const density=Math.max(0,Math.min(1,(f.radius-26)/26));
    const count=worn?3:cut?5:2+Math.round(density*3);
    for(let i=0;i<count;i++){
      const offset=i-(count-1)/2,side=i%2===0?-1:1;
      const start=.015+.16*i/Math.max(1,count-1);
      const up=smooth(t,start,start+.24),end=smooth(t,.20+i*.045,.65+i*.038);
      const open=spent?(wane?.42:.99)*(1-end):up;
      const emission=spent?(wane?.36:.98)*(1-end):up;
      c.save();let scale=1;
      if(worn){
        // Shoulders and back share the actor's own turn, its animation and its sight fade.
        const flank=i===2?0:i===0?-1:1,walk=beat==='walk'?1-smooth(t,start,.56+i*.035):0;
        c.translate(flank*f.radius*(.75+.20*walk),f.radius*(i===2?.66:.34)+walk*23);
        c.rotate(flank*(.54+.25*walk)+Math.PI);scale=(i===2?.74:.98)*f.radius/27;
      }else{
        // A broken diagonal crosses the near side of the player's ground.
        // Keep the first pockets outside the body's shadow, even in faint zones.
        const spread=cut?21:24;
        const x=offset*spread+side*(count<3?13:4),y=20+(i%3)*4-offset*4+side*6;
        c.translate(x,y);c.rotate(side*.18+(spent?side*.26*end:0));scale=.87+.13*(i%3)+.12*density;
        oval(c,0,1,10*scale,2.3*scale,'rgba(48,39,38,.39)');
      }
      c.scale(!worn && art.form==='miasma' && offset<0?-scale:scale,scale);
      organism(c,art,open,emission,t+start,f.color,spent);
      c.restore();
    }
  }
  c.restore();
}
