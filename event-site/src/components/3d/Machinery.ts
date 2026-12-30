// Shared studio lighting and machining details. Coordinates are in model space.
export type Context=CanvasRenderingContext2D;
export type XY=[number,number];
export const tau=2*Math.PI;
export function smooth(a:number,b:number,v:number){
  const x=Math.max(0,Math.min(1,(v-a)/(b-a)));
  return x*x*(3-2*x);
}
export function surface(c:Context,points:XY[],fill:string|CanvasGradient,edge?:string|CanvasGradient,width=1){
  c.beginPath();
  points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  c.closePath();c.fillStyle=fill;c.fill();
  if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}
}
export function ramp(c:Context,from:XY,to:XY,colors:string[]){
  const g=c.createLinearGradient(...from,...to);
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
  return g;
}
export function bloom(c:Context,x:number,y:number,rx:number,ry:number,color:string){
  c.save();c.translate(x,y);c.scale(rx,ry);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+"00");
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
export const steel=["#0e1115","#66707e","#f2f7ff","#6b7783","#1d2229","#0b0d14","#454f58","#acb5c3","#202633"];
// Tilted, segmented aperture. Each annular section has an outer wall, a
// tapered edge and an inset face, all projected through the same lens.
export function drawCollar(c:Context,accent:string,phase:number){
  const tilt=.55*(1-smooth(0,.65,phase))+.10;
  const spin=.95*smooth(0,.76,phase);
  function polar(a:number,r:number,z:number):XY{
    const x=Math.cos(a)*r,y=Math.sin(a)*r;
    const d=1320/(1320+Math.sin(tilt)*x-z);
    return [(Math.cos(tilt)*x+z*Math.sin(tilt))*d,y*d];
  }
  const arc=(start:number,len:number,r1:number,r2:number,z1:number,z2:number,paint:string|CanvasGradient)=>{
    const pts:XY[]=[],n=Math.ceil(len*23);
    for(let i=0;i<=n;i++)pts.push(polar(start+len*i/n,r1,z1));
    for(let i=n;i>=0;i--)pts.push(polar(start+len*i/n,r2,z2));
    surface(c,pts,paint);
  };
  const polished=ramp(c,[-230,-230],[240,220],steel);
  const brushed=ramp(c,[-30,-300],[60,288],["#333940","#12151a","#515964","#242932","#0d1013"]);
  bloom(c,0,0,330,330,accent+"34");
  arc(0,tau,300,300,-22,0,polished);
  arc(0,tau,300,294,0,6,polished);
  arc(0,tau,294,261,6,6,"#080b0e");
  arc(0,tau,261,257,6,2,polished);
  arc(0,tau,257,257,2,-18,brushed);
  for(let i=0;i<12;i++){
    const start=spin+tau*i/12,angle=tau/12-.025;
    arc(start,angle,291,270,6,6,brushed);
    arc(start,angle,291,289,6,8,polished);
    arc(start,angle,270,273,6,8,polished);
    arc(start+.016,.023,287,275,8,8,i%3?"#05070b":accent);
    arc(start+.046,.005,287,275,8,8,"#c6cbd1");
    for(let j=0;j<6;j++){
      const a=start+.09+j*.066;
      arc(a,.032,285,277,8,8,"#080a0d");
      arc(a,.032,278,277,9,9,"#7a8086");
    }
  }
  arc(-tau/4,tau*Math.max(.002,smooth(0,.77,phase)),267,264,5,5,accent);
  for(let i=0;i<3;i++){
    const start=-spin*1.5+i*tau/3;
    arc(start,1.84,249,246,-8,-8,polished);
    arc(start,1.1,244,242,-8,-8,accent);
    const [x,y]=polar(start,245,-8);
    bloom(c,x,y,25,25,accent+"9f");
  }
}
