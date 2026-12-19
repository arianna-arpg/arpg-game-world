/** The aim plate borrows its metal, enamel and type from the equipped
 * inventory page. The rank colour is reserved for its seal and lettering. */
import { DEFAULT_INTERFACE_STYLE, interfaceTokensFor, type InterfaceStyle } from '../../ui/interfaceStyleConfig';
import { mixHex } from '../../core/math';
import { type Brush, pose } from './keeperBrush';
import { panel } from './odysseyBrush';
import { line } from './waymarkBrush';

function resolve(style:Readonly<InterfaceStyle>){
  const t=interfaceTokensFor(style);
  const light=t['--inv-light'],edge=t['--inv-edge'],base=t['--inv-surface'];
  return {light,edge,base,raised:t['--inv-raised'],dark:mixHex(base,'#030307',.58),
    shade:mixHex(base,edge,.44),title:mixHex(t['--inv-title'],'#ffffff',.65),
    text:t['--inv-text'],heading:t['--inv-heading-font'],reading:t['--inv-reading-font'],
    frame:style.frame,divider:style.divider,marks:style.marks,finish:style.finish};
}
export type TargetSkin=ReturnType<typeof resolve>;
let last:TargetSkin|undefined;
let previous='';
export function targetSkin(style:Readonly<InterfaceStyle>=DEFAULT_INTERFACE_STYLE){
  const key=[style.frame,style.palette,style.typeface,style.divider,style.marks,style.finish].join('|');
  if(last&&key===previous)return last;
  previous=key;
  return last=resolve(style);
}

/** Engraving stays off the name and the entire playable span of the gauge.
 * Local x=0 is the outer tip, positive x points into the plate. */
function cap(c:Brush,s:TargetSkin){
  const {edge,light,raised,dark,shade}=s;
  if(s.frame==='simple'){
    c.fillStyle=edge;c.fillRect(3,20,4,13);
    c.fillStyle=light;c.fillRect(3,21,4,3);
    return;
  }
  if(s.frame==='astral'){
    c.strokeStyle=edge;c.lineWidth=1;
    c.beginPath();c.arc(5,26,7,1.05,5.21);c.stroke();
    c.beginPath();c.arc(5,26,5.5,0,Math.PI*2);c.fillStyle=dark;c.fill();c.stroke();
    panel(c,[5,17,6.5,24.5,11,26,6.5,27.5,5,35,3.5,27.5,-1,26,3.5,24.5],light,edge,.8);
    return;
  }
  if(s.frame==='relic'){
    panel(c,[0,17,9,20,9,35,1,32,-2,26],edge,dark,1.4);
    line(c,1,19,8,21,light,1);
    line(c,1,31,8,33,shade,1.5);
    c.beginPath();c.arc(4.5,26,3,0,Math.PI*2);
    c.fillStyle=raised;c.fill();c.strokeStyle=light;c.lineWidth=.85;c.stroke();
    line(c,3,27.5,6,24.5,light,1);
    return;
  }
  panel(c,[5,16,11,26,5,36,-3,26],raised,dark,2);
  panel(c,[5,17,10,26,5,35,-2,26],shade,light,.9);
  panel(c,[5,20,8.5,26,5,32,1,26],edge,dark,.9);
  panel(c,[5,21,5,26,1.5,26],light,light,.5);
}

export function targetFrame(c:Brush,s:TargetSkin,b:number,owner?:string,extra=0){
  const {light,edge,dark,base,shade,raised}=s;
  const cut=s.frame==='simple'?1:s.frame==='relic'?5:10;
  const outline=[-b,cut,-b+cut,0,b-cut,0,b,cut,b,36+extra-cut,b-cut,36+extra,-b+cut,36+extra,-b,36+extra-cut];
  c.lineJoin='round';
  panel(c,outline,base,dark,3.5);
  const g=c.createLinearGradient(0,0,0,36+extra);
  g.addColorStop(0,raised);g.addColorStop(.55,base);g.addColorStop(1,dark);
  c.save();c.clip();c.fillStyle=g;c.fillRect(-b,0,b*2,36+extra);
  if(s.finish==='ledger'){
    for(const y of [3,17+extra,34+extra])line(c,-b,y,b,y,shade,.75);
  }else if(s.finish==='atlas'){
    for(const dir of [-1,1])for(const r of [28,30]){
      c.beginPath();c.arc(dir*(b-51),-26,r,0,Math.PI);
      c.strokeStyle=shade;c.lineWidth=.65;c.stroke();
    }
  }
  c.restore();
  c.beginPath();c.moveTo(-b,cut);
  for(let j=2;j<outline.length;j+=2)c.lineTo(outline[j],outline[j+1]);
  c.closePath();c.strokeStyle=edge;c.lineWidth=1.2;c.stroke();
  if(owner)line(c,-b+cut,0,b-cut,0,owner,2.5);
  for(const dir of [-1,1]){
    pose(c,dir*b,0);c.scale(-dir,1);
    if(cut>1){
      line(c,.5,cut,cut,.5,light,1.2);line(c,cut,.5,Math.min(b*.36,58),.5,owner??light,1);
      line(c,10,34+extra,Math.min(b*.45,84),34+extra,shade,1);
    }
    if(s.divider==='runic'){
      for(const x of [12,20,28])line(c,x,2,x+2,4,light,1);
    }else if(s.divider==='crest'){
      line(c,3,7,3,16,light,1);line(c,5,6,5,14,edge,1);
    }
    c.translate(0,extra);cap(c,s);
    c.restore();
  }
  line(c,-b+10,19.5+extra,b-10,19.5+extra,shade,1);
  line(c,-b+10,32.5+extra,b-10,32.5+extra,edge,1);
}
