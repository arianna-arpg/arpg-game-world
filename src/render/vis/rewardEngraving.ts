import { ICON_SUBJECTS, type IconLayer, type IconSubject } from '../skillIconArt';
import { type Brush, bone, dusk, pale } from './keeperBrush';

// Lazy so headless simulation never needs a browser. A single cache serves
// class signatures and the matching vocation emblems, independent of tint.
const engraving=new Map<string,Path2D>();
export function drawEngraving(c:Brush,subject:IconSubject,color:string,brightLines=false) {
  c.save();
  const layers:IconLayer[]=ICON_SUBJECTS[subject];
  const inks={tint:color,ink:dusk,shade:bone};
  c.translate(-12,-12);
  for(const layer of layers) {
    c.save();
    if(layer.transform)c.transform(...layer.transform);
    let path=engraving.get(layer.path);
    if(!path){path=new Path2D(layer.path);engraving.set(layer.path,path);}
    // Fine line subjects need a light core as well as a dark rim.
    if(!layer.fill && layer.stroke && layers.length===1 && brightLines){
      c.strokeStyle=dusk;c.lineWidth=(layer.width??1.65)+2;c.stroke(path);
      c.strokeStyle=color;c.lineWidth=(layer.width??1.65)+.5;c.stroke(path);
      c.strokeStyle=pale;c.lineWidth=1;c.stroke(path);
      c.restore();continue;
    }
    if(layer.fill || layers.length===1){
      c.lineWidth=3.1;c.strokeStyle=pale;c.stroke(path);
    }
    if(layer.fill){c.fillStyle=inks[layer.fill];c.fill(path);}
    if(layer.stroke){c.strokeStyle=inks[layer.stroke];c.lineWidth=layer.width??1.4;c.stroke(path);}
    c.restore();
  }
  c.restore();
}
