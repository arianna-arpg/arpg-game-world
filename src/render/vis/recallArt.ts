import { drawIllustratedSkillIcon, type SkillIconFace } from '../skillIcons';

type Ink = CanvasRenderingContext2D;
type Point = [number, number];
type Sign = { color:string; path:string };
const veil:Sign={color:'#d7afff',path:'M5 22C-11 8 6-2 14 6C21 13 9 20 7 13C6 9 11 8 12 10 M7 22Q30 17 19 2'};
// Open contours keep each sign legible in silhouette at card scale.
const signs:Record<string,Sign>={
  strength:{color:'#ff9268',path:'M11 21Q1 17 5 7L8 12Q14 9 10 1Q19 6 16 13L20 9Q22 18 14 21 M10 19L13 13L14 18'},
  dexterity:{color:'#7ce7bc',path:'M3 22Q8 11 18 5 M6 16Q6 5 22 2L19 9L13 11L17 12Q15 17 6 18'},
  intelligence:{color:'#8edaff',path:'M1 13Q12 0 23 13Q12 25 1 13 M16 13A4 4 0 1 0 8 13A4 4 0 1 0 16 13 M12 2V4 M5 4L6 6 M19 4L18 6'},
};
export const signOf=(id:string|null)=>id&&Object.hasOwn(signs,id)?signs[id]:veil;
function signSvg(sign:Sign,size:number){
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"
    stroke="${sign.color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${sign.path}"/></svg>`;
}
export const facetMark=(id:string)=>signSvg(signOf(id),23);
export { memoryWisp } from './memoryWisp';
export const RECALL_ART = { choiceMs:810, stepMs:145, driftMs:860, coastMs:290, knownMs:285, lingerMs:700, dissolveMs:410, gateMs:620 };
export interface Impression {
  face:SkillIconFace;
  color:string;
  sockets:number;
  /** A promise is known up front. Only unknown Memories cycle. */
  promised:boolean;
}
const gold='#e8bc78', dark='#181221';
const tau=2*Math.PI;
function ease(x:number) {
  const t=Math.max(0,Math.min(1,x));
  return t*t*(3-2*t);
}
function shape(g:Ink,points:Point[],fill:string,edge?:string) {
  g.beginPath();
  for(const [x,y] of points)g.lineTo(x,y);
  g.closePath();g.fillStyle=fill;g.fill();
  if(edge){g.strokeStyle=edge;g.lineWidth=.8;g.stroke();}
}
function line(g:Ink,points:Point[],color:string,width=1) {
  g.beginPath();for(const [x,y] of points)g.lineTo(x,y);
  g.strokeStyle=color;g.lineWidth=width;g.stroke();
}
function glow(g:Ink,x:number,y:number,r:number,color:string) {
  const v=g.createRadialGradient(x,y,0,x,y,r);
  v.addColorStop(0,color);v.addColorStop(1,'transparent');
  g.fillStyle=v;g.fillRect(x-r,y-r,2*r,2*r);
}
function glint(g:Ink,x:number,y:number,s:number) {
  g.save();g.translate(x,y);g.scale(s,s);
  shape(g,[[0,-7],[1,-1],[5,0],[1,1],[0,7],[-1,1],[-5,0],[-1,-1]],'#fffce2');
  g.restore();
}

function wisp(g:Ink,x:number,y:number,angle:number,r:number,color:string){
  g.save();g.translate(x,y);g.rotate(angle);
  glow(g,0,0,r*1.7,color);
  g.beginPath();
  g.moveTo(0,r*.8);
  g.bezierCurveTo(-r*1.35,r*.26,-r*.6,-r*.55,r*.3,-r*1.9);
  g.bezierCurveTo(-r*.14,-r*.53,r*1.5,r*.08,0,r*.8);
  g.fillStyle=color;g.fill();
  g.beginPath();g.ellipse(0,.23*r,.31*r,.46*r,0,0,tau);
  g.fillStyle='#fcfff5';g.fill();g.restore();
}

function shut(g:Ink,closed:number) {
  // Ashlar arch. The chains ride the stone piers, teeth meet the sill.
  for(const side of [-1,1]){
    g.save();g.scale(side,1);
    shape(g,[[0,-18],[12,-18],[24,-8],[24,16],[18,16],[18,-5],[10,-13],[0,-13]],'#534255','#e5b784');
    for(let i=0;i<3;i++)line(g,[[18,i*7],[24,i*7]],'#26192f',1.7);
    line(g,[[12,-18],[10,-13]],dark,1.5);
    g.fillStyle='#9c6d53';g.fillRect(16,14,11,4);
    g.restore();
  }
  g.save();g.beginPath();g.rect(-17,-13,34,31);g.clip();
  g.translate(0,-31*(1-closed));
  for(let i=-2;i<=2;i++){
    const x=i*7;
    shape(g,[[x-1.5,-14],[x+1.5,-14],[x+1.5,11],[x,16],[x-1.5,11]],'#882c34','#ff9165');
  }
  g.fillStyle='#b44138';g.fillRect(-17,-3,34,5);
  line(g,[[-17,-3],[17,-3]],'#ffaf72');
  shape(g,[[0,-8],[7,-1],[0,7],[-7,-1]],'#5d1e33',gold);
  line(g,[[-3,-1],[3,-1]],'#ffebc0',2);
  g.restore();
}
function packed(g:Ink,t:number,color:string) {
  const fall=ease(t/.43),recoil=ease((t-.43)/.37),impact=Math.sin(Math.PI*ease((t-.38)/.36));
  g.save();g.translate(13+impact*3,3);
  line(g,[[-9,-9],[-7,-17],[6,-17],[9,-9]],'#cd9263',3);
  shape(g,[[-18,-10],[-14,-13],[14,-13],[18,-10],[19,11],[14,15],[-14,15],[-19,11]],'#6e4034','#eeb876');
  shape(g,[[-20,-11],[20,-11],[16,-1],[0,3],[-16,-1]],'#ab5c3c','#ffc685');
  for(const x of [-12,9]){
    g.fillStyle='#412632';g.fillRect(x,-12,4,26);
    g.fillStyle=gold;g.fillRect(x,-3,4,3);
  }
  for(let j=0;j<3;j++)for(let i=0;i<2;i++){
    g.fillStyle='#ff8b62';g.fillRect(j*5-7,i*5+3,4,4);
  }
  g.restore();
  wisp(g,-46+30*fall-21*recoil,-4+8*fall-4*recoil,-.75*fall+recoil*1.15,10,color);
  for(const y of [-1,1])line(g,[[-22,y*10],[-26-impact*6,y*(14+impact*4)]],'#ffbd72',1.6);
  line(g,[[-16,-11],[-16,14]],'#ff6759',2.6);
  if(impact>0)glint(g,-16,0,impact*1.7);
}

// Control-sized cues, local to the disabled action. A batch may be waiting
// at one source while an earlier source still shows its last result.
export function paintBlock(g:Ink,gate:'sealed'|'noRoom',tone:string,ms:number){
  const u=ease(ms/RECALL_ART.gateMs);
  g.save();g.translate(100,40);g.scale(1.8,1.8);
  g.globalAlpha=ease(ms/130);
  if(gate==='sealed'){
    wisp(g,0,4,.24,9,tone);
    shut(g,u);
  }else packed(g,u,tone);
  g.restore();
}

// Trace the control's edge from the sign outwards as the facet settles.
export function paintChoice(g:Ink,id:string,ms:number){
  const {color}=signOf(id),w=g.canvas.width,h=g.canvas.height;
  const t=ease(ms/RECALL_ART.choiceMs),x=38+t*(w-45);
  g.save();g.globalAlpha=Math.sin(Math.PI*t);
  const wash=g.createLinearGradient(x-110,0,x+56,0);
  wash.addColorStop(0,'transparent');wash.addColorStop(.69,color);wash.addColorStop(1,'transparent');
  g.fillStyle=wash;g.save();g.globalAlpha*=.27;g.fillRect(0,0,w,h);g.restore();
  g.lineWidth=3;g.strokeStyle=wash;g.strokeRect(2,2,w-4,h-4);
  for(const side of [-1,1]){
    const y=side<0?6:h-6;
    g.beginPath();g.moveTo(12,h*.52);g.quadraticCurveTo(8,y,x,y);
    g.strokeStyle=wash;g.lineWidth=2;g.stroke();
    glint(g,x,y,1.9);
  }
  g.restore();
}

// Faint, non-item impressions. Never roll a second reward or advertise
// a specific unavailable Art. The only full-color face is the real result.
const echoes=[
  veil.path,
  'M4 16Q3 4 17 3Q9 7 10 14Q13 19 21 14Q17 23 6 20Z',
  'M1 11L8 13Q10 6 21 3L18 10L14 11L17 13L9 18L4 20L6 15Z',
  'M12 23C-3 13 9 10 10 1Q19 8 14 14L19 10Q22 18 12 23 M11 18L12 14',
  'M2 12Q12 0 22 12Q12 23 2 12 M9 12A3 3 0 1 1 15 12A3 3 0 1 1 9 12',
];
const paths=new Map<string,Path2D>();
function shadow(g:Ink,path:string,y:number,a:number,color:string) {
  const glyph=paths.get(path)??new Path2D(path);
  paths.set(path,glyph);
  g.save();g.translate(0,y);g.globalAlpha*=a;
  g.scale(1.16,.86+.3*a);g.translate(-12,-12);
  g.strokeStyle=color;g.shadowBlur=7;g.shadowColor=color;g.lineWidth=1.65;g.stroke(glyph);
  g.restore();
}

export function paintImpression(g:Ink,grant:Impression,facet:string|null,elapsed:number,batch:boolean,quiet:boolean,streamMs:number) {
  const timing=RECALL_ART;
  const wind=grant.promised?timing.knownMs:streamMs?timing.coastMs:timing.driftMs;
  const age=elapsed+streamMs;
  const t=quiet?1:Math.min(1,elapsed/wind);
  const land=quiet?1:batch?0:grant.promised?ease(t):streamMs?ease((t-.15)/.85):ease((t-.69)/.31);
  const fade=batch?1:1-ease((elapsed-wind-timing.lingerMs)/timing.dissolveMs);
  const ink=signOf(facet).color;
  g.save();g.translate(96,96);g.scale(3,3);
  g.globalAlpha=fade*(quiet?1:ease(age/160));
  const light=land>.66?grant.color:ink;
  glow(g,0,0,32,light);
  g.beginPath();g.arc(0,0,21.5,0,tau);g.fillStyle='#100d21ed';g.fill();
  g.save();g.clip();
  if(!grant.promised&&!quiet&&(batch||t<1)) {
    // A reel of passing silhouettes slows as it reaches the real image.
    // Integrate the same speed into a smooth stop when Open all ends.
    const n=echoes.length;
    const scroll=((batch?age:streamMs+wind*t*(1-t/2))/timing.stepMs)%n;
    for(let i=0;i<=n;i++){
      const y=(i-scroll)*28;
      if(Math.abs(y)<30)shadow(g,echoes[i%n],y,(1-land)*(1-ease(Math.abs(y)/30)),ink);
    }
  }
  if(land>0){
    g.save();g.globalAlpha*=land;
    const size=28+9*land;
    // Reuse one high-resolution bake throughout the approach.
    drawIllustratedSkillIcon(g,grant.face,-size/2,-size/2+(1-land)*17,size,false,111/size);
    g.restore();
  }
  g.restore();
  // Eddies contract around the portrait. Their paths come from elapsed
  // time only, so a panel reflow never re-seeds or restarts them.
  const turn=quiet ? .8 : age/340;
  for(let j=0;j<3;j++){
    const a=turn+tau*j/3,r=25-3*land+Math.sin(a*2.3);
    g.save();g.rotate(a);
    const grad=g.createLinearGradient(-r,0,r,0);
    grad.addColorStop(0,'transparent');grad.addColorStop(.8,light);grad.addColorStop(1,'#fff9de');
    g.strokeStyle=grad;g.lineWidth=1.4;
    g.beginPath();g.ellipse(0,0,r,r-2,0,-2.24,0);g.stroke();
    wisp(g,r,0,Math.PI,.9+(1-land)*2.4,light);
    g.restore();
  }
  if(land>0){
    const n=grant.sockets;
    for(let i=0;i<n;i++){
      const a=Math.PI/2+(i-(n-1)/2)*Math.min(.35,2.45/Math.max(1,n-1));
      const x=Math.cos(a)*25,y=Math.sin(a)*25;
      g.beginPath();g.arc(x,y,2.6*land,0,tau);g.fillStyle=dark;g.fill();
      g.lineWidth=1.2;g.strokeStyle=grant.color;g.stroke();
    }
    if(!quiet)glint(g,-12,-11,1.5*Math.sin(land*Math.PI));
  }
  g.restore();
}
