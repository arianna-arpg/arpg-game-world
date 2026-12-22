import {paintGlyph,lookPalette,PART_PAINTERS} from '../vis/parts';
import type {Brush} from './portraitInk';
import {glyphs,kits} from './retained';
import {pasture} from './roadArt';
import {golemStep,pulseAt,swayAt} from './livingMotion';

// The Ossein Lancer's retained bow has four strokes. Draw the nock back
// along the shaft, leaving both ends of the string on the original limbs.
export function osseinBow(d:Brush,r:number,quiver:number){
  const {c,at,cord,oval,l,phase,stride}=d;
  const kit=kits.ossein_lancer,pal=lookPalette(kit.color,kit.material);
  const aim=pulseAt(phase,2.48,5),beat=phase??stride;
  const turn=-.21+.14*swayAt(beat,.41)+.14*aim+.09*swayAt(stride,1.6);
  const x=87+13*aim+6*swayAt(stride,-1.4),y=38-18*aim+8*swayAt(beat,.8);
  const draw=-14-22*aim;
  const ivory='#f6e7ca';
  // Joint endpoints use the same coordinates as the grip and the nock.
  function arm(side:number,reach:number){
    const hx=x+reach*Math.cos(turn),hy=y+reach*Math.sin(turn);
    const elbow=side>0?39+16*aim:54-19*aim;
    const outside=side*(66-15*aim+7*swayAt(stride,side));
    cord(ivory,6,-8,side*20,elbow,outside);
    for(const j of [-1,1])cord(ivory,3,elbow,outside+j*4,hx,hy+j*3);
    oval(ivory,elbow,outside,6);
  }
  for(const p of kit.parts){
    c.save();
    const s=Math.sign(p.y??0);
    if(p.kind==='baseInk_50'||p.kind==='baseInk_51')c.rotate(s*.21*swayAt(beat,1.4+.53*s));
    if(p.kind==='baseInk_52')arm(-1,draw);
    else if(p.kind==='baseInk_53')arm(1,28);
    else if(p.kind==='baseInk_54'){
      const [wood,string,shaft,head]=glyphs[p.kind].ops;
      const [start,,end]=string.pts!,nock=draw/r;
      // Leave a full arrowhead beyond the bow, even at maximum draw.
      const offset=nock+.93-head.pts![1][0];
      at(x,y,turn,()=>{
        paintGlyph(c,r,{...p,x:0,y:0,rot:0},pal,{ops:[wood,
          {...string,smooth:false,pts:[start,[nock,0],end]},
          {...shaft,pts:[[nock,0],[nock+.86,0]]},
          {...head,pts:head.pts!.map(([x,y])=>[x+offset,y])}]});
        for(const grip of [draw,28]){
          oval('#b3a083',grip,0,7,8);
          for(let j=-1;j<=1;j++)l(ivory,2.6,grip-2,j*4,grip+5,j*4);
        }
      });
    }else{
      if(p.kind==='baseInk_55'){
        c.translate(-32,-34);c.rotate(quiver);c.translate(32,34);
      }
      if(p.kind==='skull')c.rotate(-.08+.11*swayAt(beat,1.28)-.14*aim);
      if(glyphs[p.kind])paintGlyph(c,r,p,pal,glyphs[p.kind]);
      else PART_PAINTERS[p.kind](c,r,p,pal);
    }
    c.restore();
  }
}

// These approved silhouettes use native-scale strokes. Only animate the
// existing layers during idle and travel. Signed attack poses use paintKit.
export function paintLivingKit(c:CanvasRenderingContext2D,id:string,r:number,phase?:number,stride?:number){
  if(phase===undefined&&stride===undefined)return false;
  const kit=kits[id],pal=lookPalette(kit.color,kit.material);
  if(id==='broken_ewe'||id==='wool_sheep'||id==='plow_ox'){
    pasture(id==='plow_ox'?'yoke':'wool',id==='broken_ewe',phase,stride)(c,r,kit.parts[0],pal);
    return true;
  }
  if(id!=='maze_bull'&&id!=='starfall_prism')return false;
  const parts=kit.parts;
  function layer(i:number){
    const p=parts[i];
    paintGlyph(c,r,p,pal,glyphs[p.kind]);
  }
  if(id==='starfall_prism'){
    // Each opposing pair opens in turn around the central light.
    for(let i=0;i<parts.length;i++){
      const p=parts[i],side=Math.sign(p.y??0);
      const wave=swayAt(phase,Math.floor(i/2)*1.12);
      c.save();
      if(side){
        c.translate(-.08*r*wave,side*.17*r*wave);
        c.rotate(side*.17*wave);
      }else{
        const flare=pulseAt(phase,2.7+i*.2,6);
        c.rotate((i===4?1:-1)*.18*wave);
        c.scale(1+.22*flare,1+.22*flare);
      }
      layer(i);
      c.restore();
    }
  }else{
    // The feet share one mirrored glyph. Split at the centreline, then
    // hinge the arm, cuff and barred fist together around each shoulder.
    const brace=pulseAt(phase,2.1,5),swing=swayAt(stride,.5);
    for(const s of [-1,1]){
      const step=stride===undefined?null:golemStep(stride,s);
      c.save();
      c.beginPath();c.rect(-2*r,0,4*r,2*r*s);c.clip();
      if(step)c.translate(.21*r*step.reach,-s*.08*r*step.lift);
      layer(0);c.restore();
    }
    layer(1);
    const arm=(i:number)=>{
      const p=parts[i],s=Math.sign(p.y!);
      const step=stride===undefined?null:golemStep(stride,s);
      const reach=step?.swing??-.41*brace;
      c.save();
      c.translate(r*(-.04+.15*reach),r*s*(.4+.05*brace));
      c.rotate(s*(.23*reach+.09*swayAt(phase,s*.4)));
      c.translate(.04*r,-.4*r*s);layer(i);c.restore();
    };
    for(let i=2;i<=5;i++)arm(i);
    c.save();c.translate((-.1*brace+.05*swing)*r,0);
    c.rotate(.12*swayAt(phase,.32)+.065*swing);
    layer(6);c.restore();
    arm(7);arm(8);layer(9);
  }
  return true;
}
