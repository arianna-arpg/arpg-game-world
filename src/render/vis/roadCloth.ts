/** Sun-bleached canvas over the convoy's existing load. Facing +X. */
export function sunFly(c:CanvasRenderingContext2D,r:number):void {
  c.save();c.scale(r/50,r/50);c.lineJoin=c.lineCap='round';
  const ink='#311e27';
  function stitch(d:string,color:string,w:number,fill?:string){
    const path=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(path)}
    c.strokeStyle=color;c.lineWidth=w;c.stroke(path);
  }
  const sail=c.createLinearGradient(0,-36,0,38);
  ['#a85633','#efb967','#ffe6a6','#efd496','#ca914f','#89422c'].forEach((v,i)=>sail.addColorStop(i/5,v));
  const cloth='M-43 -29 Q-37 -36 -19 -34 Q9 -30 32 -35 Q45 -19 41 7 L44 28 Q29 38 4 32 L-41 34 Q-49 13 -43 -29Z';
  c.fillStyle=sail;c.fill(new Path2D(cloth));stitch(cloth,ink,3.7);
  stitch('M-39 -23 Q-12 -18 33 -26 M-41 21 Q-7 16 39 23','#a34832',3.4);
  stitch('M-41 -7 Q-18 -14 29 -10 M-38 12 Q-21 7 22 12','#fff1bc',1.8);
  for(const x of [-25,15]){
    const seam='M'+x+' -39 q8 37 1 78';
    stitch(seam,ink,6);stitch(seam,'#885133',3);
    for(const y of [-34,33]){c.fillStyle='#eed38a';c.fillRect(x-2,y-2,6,4)}
  }
  c.restore();
}

/** An opened dorsal seam, with dry lips and exposed cross ribs. */
export function castSeam(c:CanvasRenderingContext2D,r:number):void {
  c.save();c.scale(r/50,r/50);
  const lip=new Path2D('M-42 -1 L-25 -10 L-15 -7 L-6 -15 L13 -6 L27 0 L9 7 L-4 13 L-18 8 L-31 9Z');
  c.fillStyle='#412a26';c.fill(lip);c.strokeStyle='#ffdea3';c.lineWidth=3.4;c.stroke(lip);
  c.lineWidth=2.2;c.strokeStyle='#b37d48';
  for(let i=-2;i<=2;i++){
    c.beginPath();c.moveTo(i*8,-7);c.quadraticCurveTo(i*8-6,0,i*8,7);c.stroke();
  }
  c.restore();
}
