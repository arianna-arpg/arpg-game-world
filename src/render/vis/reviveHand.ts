import type { World, ReviveTarget } from '../../engine/world';

type Brush = CanvasRenderingContext2D;
function curve(c:Brush,points:[number,number,number,number,number,number,number,number],dye:string,width:number):void {
  c.beginPath();c.moveTo(points[0],points[1]);c.bezierCurveTo(points[2],points[3],points[4],points[5],points[6],points[7]);c.strokeStyle=dye;c.lineWidth=width;c.stroke();
}
/** One offered hand for the nearest reachable body. On a change of ground the
 * old offering retires immediately; within a room its last pose fades out. */
export class TendingHand {
  private world?:World;
  private zone?:string;
  private hand?:ReviveTarget;
  private opacity=0;
  private clock=0;
  private born=0;
  paint(c:Brush,w:World):void{
    const now=w.time,offer=w.reviveHint();
    if(this.world!==w||this.zone!==w.zone.id||now<this.clock){
      this.world=w;this.zone=w.zone.id;this.hand=undefined;this.opacity=0;this.clock=now;
    }
    const dt=Math.max(0,now-this.clock);this.clock=now;
    if(offer){
      if(this.hand?.id!==offer.id){this.opacity=0;this.born=now;}
      this.hand=offer;this.opacity=Math.min(1,this.opacity+dt/.12);
    }else this.opacity=Math.max(0,this.opacity-dt/.15);
    if(!this.hand||this.opacity<=0){if(!offer)this.hand=undefined;return;}
    const {pos,radius,frac,kind}=this.hand,pet=kind==='revive:companion';
    const lift=frac*frac*(3-2*frac);
    // Leave the empty health bar and the top stroke of the progress ring clear.
    c.save();c.translate(pos.x-radius*.65-5,pos.y-radius-24);c.scale(1.15,1.15);c.lineCap='round';c.lineJoin='round';
    c.globalAlpha*=this.opacity;
    // The patient's hand (or paw) settles into the linen sling as the actual dwell fills.
    c.save();c.translate(0,3*lift);c.rotate(-.17+.15*lift);
    c.fillStyle=pet?'#bca288':'#dbbd9c';c.strokeStyle='#413b3e';c.lineWidth=1.2;
    c.beginPath();
    if(pet){c.ellipse(0,-4,3.7,2.8,0,0,Math.PI*2);c.fill();c.stroke();
      for(const [x,y] of [[-3.5,-7],[-.5,-8.5],[2.8,-7.6]]){
        c.beginPath();c.ellipse(x,y,1.45,1.85,0,0,Math.PI*2);c.fill();c.stroke();
      }
    }else{
      c.moveTo(-6,-8);c.lineTo(-1,-7);c.lineTo(4,-6);c.quadraticCurveTo(7,-4,4,-3);
      c.lineTo(0,-4);c.lineTo(2,-2);c.quadraticCurveTo(2,0,0,-1);c.lineTo(-4,-3);c.lineTo(-7,-4);c.closePath();c.fill();c.stroke();
    }c.restore();
    c.save();c.translate(0,2*(1-lift)+.5*Math.sin((now-this.born)*4)*(1-lift));
    c.fillStyle='#b2c9a6';c.strokeStyle='#35423c';c.lineWidth=1.25;
    c.beginPath();c.moveTo(-8,7);c.lineTo(-5,3);c.lineTo(-3,1);c.quadraticCurveTo(-2,-1,0,0);
    c.lineTo(3,1);c.lineTo(7,-3);c.quadraticCurveTo(9,-5,9,-2);c.lineTo(6,3);c.lineTo(2,5);c.lineTo(-2,6);c.lineTo(-5,9);c.closePath();c.fill();c.stroke();
    curve(c,[-6,5,-4,5,-3,6,-3,7],'#658778',2);
    if(lift>0){c.globalAlpha*=Math.min(1,lift*4);curve(c,[-4,0,-4,3,1,5,4,2],'#f5e4bc',1.4);
      curve(c,[-2,-1,-1,1,2,3,5,0],'#ebd4a6',1.25);}
    c.restore();c.restore();
  }
}
