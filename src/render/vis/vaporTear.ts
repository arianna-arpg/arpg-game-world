// Soft banks frame a transient view of the sky below. Shape is stationary in
// surface space; only the split, separation and evaporating fibers advance.
type Brush = CanvasRenderingContext2D;
export function vaporTear(c:Brush,x:number,y:number,r:number,progress:number,seed:number,angle:number,opacity=1,billows=9) {
  const p=Math.max(0,Math.min(1,progress)), t=p*p*(3-2*p);
  c.save();c.translate(x,y);c.rotate(angle);c.scale(r,r);c.lineCap='round';
  c.globalAlpha*=opacity;
  const phase=seed*2.39996,reach=.18+.88*t,gap=.032+.21*t;
  const spine=(u:number)=>.066*Math.sin(5*u+phase)+.037*Math.sin(9*u-phase);
  const width=(u:number)=>gap*(1-u*u);
  c.beginPath();
  for(let k=0;k<=14;k++){
    const u=k/7-1,px=u*reach,py=spine(u)-width(u);
    if(k===0)c.moveTo(px,py);else c.lineTo(px,py);
  }
  for(let k=14;k>=0;k--){const u=k/7-1;c.lineTo(u*reach,spine(u)+width(u));}
  c.closePath();c.fillStyle='rgba(61,77,108,.72)';c.fill();
  // The undersides separate first. The bright near lip lifts into filaments.
  for(const side of [-1,1]){
    for(let k=0;k<billows;k++){
      const u=((k+.5)/billows*2-1)+.028*Math.sin(k*2.7+phase+side),noise=.5+.5*Math.sin(k*4.6+side*3+phase);
      const xx=u*reach,yy=spine(u)+side*(width(u)+(.022+.035*noise)*t);
      const size=(1.04+.46*noise)/billows*(1-.25*Math.abs(u)),ry=size*(.42+.3*noise);
      c.beginPath();c.ellipse(xx,yy+.028,size,ry,.18*Math.sin(phase+k),0,2*Math.PI);
      c.fillStyle='rgba(125,148,177,.83)';c.fill();
      c.beginPath();c.ellipse(xx-.009,yy-.018,size,ry,-.14,0,2*Math.PI);
      c.fillStyle=side>0?'#e0eaf4':'#c7d8e7';c.fill();
      if(k%3===1){
        c.beginPath();c.moveTo(xx,yy);c.quadraticCurveTo(xx+.06,yy+side*.13*t,xx+.19*t,yy+side*.12*t);
        c.strokeStyle='rgba(233,246,255,.8)';c.lineWidth=.02;c.stroke();
      }
    }
  }
  c.restore();
}
