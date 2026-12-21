// The centre is a small watch fire. Two staggered wings cover the approaches
// while the broad lower opening and the rear cut remain passable.
export function picketPlan(court: boolean, x:number, y:number, span:number, angle:number, flip:number) {
  const rows = court
    ? [[-118,54],[-132,-8],[-116,-76],[-65,-112],[50,-120],[106,-91],[130,-30],[113,46],[75,86]]
    : [[-160,-5],[-104,-18],[-50,-13],[33,11],[90,15],[152,4]];
  const stakes = rows.map(([u,v],i)=>{
    const len = Math.hypot(u,v);
    const dx = court ? u/len : 0, dy = court ? v/len : (i%3 ? flip : -flip);
    const distance = 41 + (i%3)*6, side = i%2 ? -17 : 14;
    return [u+dx*distance+dy*side,v+dy*distance-dx*side]
  });
  const k=span/(court?175:390), c=k*Math.cos(angle),s=k*Math.sin(angle);
  return [...rows,...stakes,...(court?[[0,-10],[-61,18],[54,-46],[-42,-49]]:[])].map(([a,b])=>({
    x:x+c*a-s*b,y:y+s*a+c*b
  }));
}
