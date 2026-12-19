import { attributeRequirementText, type AttributeId, type Attributes } from '../../engine/stats';
import { type Brush, arc, bone, brass, glint, oval, panel, pearl, pose, ramp, sides, silver, thread } from './callingBrush';

// Miniature versions of the motifs on the character sheet. Keep the socket
// lane and key legend free, even on a split requirement.
const ruby='#ff6558', dark='#281724', frost='#83dbff', gold='#ffd383';
const marks:Record<AttributeId,(c:Brush)=>void>={
  strength(c){
    for (const d of sides) {
      pose(c,0,0,d*.75);
      panel(c,[-2,4,-2,-9,0,-13,2,-9,2,4],silver,bone);
      thread(c,0,4,0,7,0,11,brass,3);
      thread(c,-5,5,0,3,5,5,gold,2);
      c.restore();
    }
  },
  fortitude(c){
    panel(c,[-10,-7,0,-11,10,-7,8,4,0,11,-8,4], '#85503c',gold,2);
    panel(c,[0,-8,7,-5,5,3,0,8],bone,brass);
  },
  prowess(c){
    thread(c,-7,10,0,0,7,-10,gold,3);
    panel(c,[-7,-6,3,-7,5,-10,10,-5,11,3,6,6,0,-2,-7,-1],silver,bone);
    arc(c,0,0,11,11,3,4.3,ruby,1.6);
  },
  dexterity(c){
    thread(c,-6,-11,12,0,-6,11,gold,2.7);
    panel(c,[-6,-10,-10,0,-6,10],dark,silver);
    thread(c,-10,0,0,0,11,0,bone,2);
    panel(c,[6,-3,12,0,6,3],bone,bone);
  },
  finesse(c){
    for(const d of sides) thread(c,-11,5*d,-8,3*d,-6,3*d,silver,1.4);
    panel(c,[-9,0,2,-3,12,0,2,3],silver,bone);
    thread(c,-3,-5,0,0,-3,5,brass,2.6);
    glint(c,7,-6,4,frost);
  },
  charisma(c){
    thread(c,-7,-10,-7,1,-7,11,gold,2.6);
    panel(c,[-6,-8,0,-9,5,-6,11,-6,7,-1,10,5,4,5,0,2,-6,3], '#be3748',bone);
    glint(c,0,-3,5,bone);
  },
  intelligence(c){
    thread(c,-6,11,-3,5,0,-1,brass,3);
    arc(c,2,-5,7,6,-.25,3.6,bone,2);
    pearl(c,3,-6,4.3,frost);
    glint(c,-8,-5,4,bone);
  },
  wisdom(c){
    for(const d of sides)thread(c,0,8,13*d,4,8*d,-5,frost,1.8);
    panel(c,[-5,-6,0,-11,5,-6,3,0,0,5,-3,0],frost,silver);
    oval(c,0,-5,1.6,2.5,dark);
    arc(c,0,8,9,2,0,Math.PI*2,bone,1.6);
  },
  willpower(c){
    for(const d of sides)thread(c,0,-11,20*d,0,0,11,frost,2);
    glint(c,0,0,8,bone);
  },
  vitality(c){
    panel(c,[0,10,-10,0,-10,-6,-6,-9,-2,-8,0,-5,3,-8,7,-9,10,-5,10,0], '#bd2845',bone,1.8);
    thread(c,-7,-4,-5,-8,-3,-5,bone,2);
  },
};

/** A single line travels with the bar, not the actor. Split only at
 * requirement boundaries if a narrow co-op seat cannot fit both names. */
export function drawAttributeMessage(c:Brush, req:Partial<Attributes>|undefined, missing:readonly AttributeId[],
  cx:number, bottom:number, left:number, width:number, t:number, quiet:boolean) {
  const text=attributeRequirementText(req,missing);
  if (!text || width<45 || t<0 || t>=1) return;
  const enter=ramp(t,0,.075);
  pose(c,0,0,0,quiet ? 1 : enter*(1-ramp(t,.76,1)));
  c.font='bold 12px Verdana';
  c.textAlign='center';
  c.textBaseline='middle';
  const limit=width-18, lines:string[]=[];
  let line='';
  for (const part of text.split(/ (?=and )|(?<=,) (?=\d)/)) {
    const next=line ? line+' '+part : part;
    if (line && c.measureText(next).width>limit) { lines.push(line); line=part; }
    else line=next;
  }
  if (line) lines.push(line);
  const w=Math.min(width,18+Math.ceil(Math.max(...lines.map(row=>c.measureText(row).width))));
  const h=8+15*lines.length;
  const x=Math.round(Math.max(left,Math.min(left+width-w,cx-w/2)));
  const y=Math.max(2,Math.round(bottom-h+(quiet ? 0 : 3*(1-enter))));
  c.beginPath(); c.roundRect(x+.5,y+.5,w-1,h-1,5);
  c.fillStyle='rgba(23,15,20,.97)'; c.fill();
  c.strokeStyle='#a05248'; c.lineWidth=1; c.stroke();
  c.fillStyle='#ffead4';
  lines.forEach((row,i)=>c.fillText(row,x+w/2,y+12+i*15,w-14));
  c.restore();
}

export function drawAttributeBlock(c:Brush, missing:readonly AttributeId[], x:number, y:number, size:number, t:number) {
  const arrive=ramp(t,0,.13), depart=ramp(t,.56,1);
  pose(c,x+size/2,y+size/2,0,arrive*(1-depart));
  const unit=size/48;
  c.scale(unit,unit);
  c.lineCap=c.lineJoin='round';
  c.beginPath();c.roundRect(-22,-22,44,44,6);
  c.fillStyle='#180e18dd';c.fill();
  c.lineWidth=2;c.strokeStyle=ruby;c.stroke();
  // A single shared closure. Paired marks pack side by side and larger
  // combinations wrap within the same face.
  const cols=Math.ceil(Math.sqrt(missing.length)),rows=Math.ceil(missing.length/cols);
  const cell=40/cols,scale=Math.min(1.14,cell/28)*(.78+.22*arrive);
  missing.forEach((key,i)=>{
    const col=i%cols,row=Math.floor(i/cols);
    const count=Math.min(cols,missing.length-row*cols);
    pose(c,(col-(count-1)/2)*cell,(row-(rows-1)/2)*cell-1+4*(1-arrive));
    c.scale(scale,scale);
    marks[key]?.(c);
    c.restore();
  });
  for(const d of sides){
    const end=d*(15-13*ramp(t,.1,.28));
    thread(c,16*d,15,11*d,16,end,16,ruby,2.8);
    pearl(c,end,16,1.4,bone);
  }
  c.restore();
}
