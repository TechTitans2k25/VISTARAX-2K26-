"use client";

import { useEffect, useRef } from "react";
import { bloom, ramp, smooth, steel, surface, tau, type Context, type XY } from "./Machinery";

type Finish=string|CanvasGradient;
const brass=["#5a3614","#e7ac60","#fff0c9","#9d6226","#422109","#de9844","#fbdfa2"];
const engraving=["AI","</>","","₹","","",""];
const glyphs=[
  "", "",
  "M0 -31 L27 -21 V-3 Q26 17 0 32 Q-26 17 -27 -3 V-21Z M-11 -1 L-3 8 L13 -10",
  "",
  "M-38 0 H-17 L-7 -25 L5 26 L16 0 H38 M0 -30 V-39 M-5 -35 H5",
  "M-22 22 C-46 -12 -7 -19 28 -30 C30 15 10 37 -22 22 L-33 33 M-22 22 L11 -10 M-8 7 V-8 M-1 0 H14",
  "M0 -31 L30 -13 V16 L0 33 L-30 16 V-13 Z M-30 -13 L0 5 L30 -13 M0 5 V33"
];
function processor(c:Context,t:number,n:number,accent:string,change:number,dx:number,dy:number){
  // Orthographic projection. The engraving, light strips and pins all use
  // the same coordinate frame as the metal package.
  const spin=-.48+.13*Math.sin(t*.68)+dx*.25+change*.28;
  const pitch=.74+.06*Math.sin(t*.8)+dy*.12;
  const u=Math.cos(spin),v=Math.sin(spin),a=Math.cos(pitch),b=Math.sin(pitch);
  const lift=3*Math.sin(t*1.25);
  const point=(x:number,y:number,z:number):XY=>[u*x-v*y,(v*x+u*y)*a-z*b+5-lift];
  const box=(w:number,z:number,r:number)=>[[-w+r,-w],[w-r,-w],[w,-w+r],[w,w-r],[w-r,w],[-w+r,w],[-w,w-r],[-w,-w+r]].map(([x,y])=>point(x,y,z));
  const gold=ramp(c,[-134,-60],[110,96],brass);
  const metal=ramp(c,[-135,-95],[125,78],steel);
  const black=ramp(c,[-90,-94],[134,69],["#44505c","#14191f","#353c47","#141b23","#0b0c10"]);
  function layer(w:number,h:number,z:number,r:number,edge:Finish,top:Finish,inset=0){
    const base=box(w,z,r),face=box(w-inset,z+h,r);
    base.forEach((p,i)=>{
      const j=(i+1)%base.length;
      surface(c,[p,base[j],face[j],face[i]],edge,"#0b0d1166",.55);
    });
    surface(c,face,top,metal,.85);
  }
  bloom(c,0,103,154,28,"#000000b8");
  bloom(c,0,30,165,110,accent+"34");
  // Four banks of bent gold contacts.
  for(let i=0;i<4;i++){
    const cos=Math.cos(tau*i/4),sin=Math.sin(tau*i/4);
    for(let k=-9;k<=9;k++){
      const pin=(x:number,y:number,z:number)=>point(x*cos-y*sin,x*sin+y*cos,z);
      const x=k*9.2;
      const profile=[[88,-13],[100,-13],[105,-24],[114,-24]];
      for(let j=0;j<3;j++){
        const [y,z]=profile[j],[y2,z2]=profile[j+1];
        surface(c,[pin(x-2,y,z),pin(x+2,y,z),pin(x+2,y2,z2),pin(x-2,y2,z2)],j===1?"#936431":gold,"#ffdea6",.45);
      }
    }
  }
  layer(96,13,-20,11,metal,black);
  layer(93,5,-7,10,accent,black);
  layer(97,9,-2,13,black,black);
  layer(97,4,7,13,metal,"#111820",4);
  c.save();
  const origin=point(0,0,11);
  c.transform(u,v*a,-v,u*a,...origin);
  for(let side=0;side<4;side++){
    for(let i=-7;i<8;i++){
      const x=i*9;
      c.lineWidth=1;c.strokeStyle=i%3===0?accent:gold;
      c.beginPath();c.moveTo(x,87);c.lineTo(x,82);c.lineTo(x*.86,75);c.lineTo(x*.86,60);c.stroke();
      c.fillStyle=gold;c.fillRect(x-1.5,85,3,4);
    }
    c.fillStyle=metal;c.beginPath();c.arc(78,78,6,0,tau);c.fill();
    c.strokeStyle="#1c242d";c.lineWidth=2;c.beginPath();c.moveTo(75,81);c.lineTo(81,75);c.stroke();
    c.rotate(Math.PI/2);
  }
  c.restore();
  layer(69,5,11,8,metal,black);
  const raised=16+change*38;
  bloom(c,0,-10,112,78,accent+"65");
  layer(65,5,raised,8,accent,black);
  layer(65,10,raised+5,8,metal,metal,4);
  layer(59,3,raised+15,7,black,"#141a21",2);
  c.save();
  c.transform(u,v*a,-v,u*a,...point(0,0,raised+18));
  const shine=38*Math.sin(t*.9)+dx*30;
  c.fillStyle=ramp(c,[-65+shine,-65],[65+shine,65],["#141924","#313944","#161d27","#080b10"]);
  c.beginPath();c.roundRect(-53,-53,106,106,7);c.fill();
  c.lineWidth=1.6;c.strokeStyle=accent;c.stroke();
  c.lineCap="round";c.lineJoin="round";c.lineWidth=5;
  c.shadowBlur=12;c.shadowColor=accent;c.fillStyle="#fff9ee";c.strokeStyle=accent;
  if(glyphs[n]){
    const path=new Path2D(glyphs[n]);
    c.stroke(path);c.lineWidth=1.5;c.strokeStyle="#fffbec";c.stroke(path);
  }else{
    c.font="bold 53px Arial, sans-serif";c.textAlign="center";c.textBaseline="middle";
    c.fillText(engraving[n]||"X",0,4);
  }
  c.restore();
}

const finishes=[
  ["#573006","#9e5610","#eca43b","#ffdf85","#fff7d6"],
  ["#252933","#646d7c","#a8b6c5","#e1e8f3","#ffffff"],
  ["#451808","#864127","#ca754e","#ffb581","#ffe7ca"]
];
function medal(c:Context,t:number,rank:number,dx:number,dy:number){
  const [dark,shade,mid,light,hot]=finishes[rank];
  const yaw=.37*Math.sin(t*.96+rank*1.67+.74)+dx*.48,tilt=.12*Math.cos(t+rank)-dy*.33;
  const x=Math.cos(yaw),z=Math.sin(yaw),y=Math.cos(tilt),s=Math.sin(tilt);
  const point=(angle:number,depth:number):XY=>{
    const u=Math.cos(angle)*82,v=Math.sin(angle)*82;
    return [u*x+z*depth,v*y+(u*z-x*depth)*s];
  };
  bloom(c,0,89,88,17,"#000000b0");
  bloom(c,0,0,109,109,mid+"2a");
  // The reeded side is a cylinder with alternating polished and recessed cuts.
  for(let i=0;i<144;i++){
    const a=i*tau/144,b=(i+1)*tau/144;
    if(Math.cos(a)*z*y-Math.sin(a)*s>0)continue;
    surface(c,[point(a,-12),point(b,-12),point(b,12),point(a,12)],i%2?shade:dark,i%2?mid:dark,.65);
  }
  c.save();c.transform(x,z*s,0,y,z*12,-s*x*12);
  const shift=32*Math.sin(t*1.23+rank)+dx*35;
  const rim=ramp(c,[-69+shift,-65],[65+shift,62],[dark,mid,hot,mid,shade,hot,light,dark,light]);
  const coin=ramp(c,[-60,-70+shift],[50,62+shift],[shade,light,mid,shade,mid]);
  function disk(radius:number,paint:Finish){
    c.beginPath();c.arc(0,0,radius,0,tau);c.fillStyle=paint;c.fill();
  }
  disk(82,dark);disk(81,rim);disk(76,shade);disk(74,hot);disk(73,coin);
  for(let i=0;i<72;i++){
    c.rotate(tau/72);c.fillStyle=i%3?shade:hot;c.fillRect(-.9,65,1.8,5);
  }
  disk(63,rim);disk(59,dark);disk(58,coin);
  for(let i=0;i<19;i++){
    c.beginPath();c.arc(0,0,20+i*2,0,tau);
    c.strokeStyle=dark+"30";c.lineWidth=.55;c.stroke();
  }
  c.font="900 80px Arial, sans-serif";c.textAlign="center";
  for(let j=5;j>=0;j--){
    c.fillStyle=j===0?ramp(c,[-24,-34],[22,28],[hot,light,hot,mid,light]):j===1?light:dark;
    c.fillText(String(rank+1),j*.32,27+j);
  }
  for(const dir of [-1,1]){
    c.save();c.scale(dir,1);
    for(let i=0;i<8;i++){
      c.save();c.rotate((i-3.5)*.19);c.translate(44,0);c.rotate(.6);
      c.fillStyle=i%2===0?light:hot;
      c.beginPath();c.ellipse(0,0,2.5,6,.1,0,tau);c.fill();c.restore();
    }
    c.restore();
  }
  for(let j=-1;j<=1;j++){
    c.save();c.translate(j*13,44-Math.abs(j)*2);
    surface(c,[[0,-5],[1,-1],[5,0],[1,1],[0,5],[-1,1],[-5,0],[-1,-1]],hot);c.restore();
  }
  bloom(c,-32+shift*.45,-68,29,9,hot+"cd");c.restore();
}

type ModelProps={kind:"chip"|"medal";index:number;paused:boolean};
export function Hardware({kind,index,paused}:ModelProps){
  const canvas=useRef<HTMLCanvasElement>(null);
  const controls=useRef({index,paused,transition:0,update:()=>{}});
  useEffect(()=>{
    const state=controls.current;
    if(state.index!==index){state.index=index;state.transition=performance.now()}
    state.paused=paused;
    state.update();
  },[index,paused]);

  useEffect(()=>{
    const el=canvas.current,ctx=el?.getContext("2d");
    if(!ctx||!el)return;
    const state=controls.current, motion=matchMedia("(prefers-reduced-motion: reduce)");
    const unit=kind==="chip"?380:210;
    const holder=el.parentElement!;
    let request=0,visible=false,previous=0,seconds=0,dx=0,dy=0,tx=0,ty=0,accent="#ff703c";
    function paint(ms:number){
      if(!visible||document.hidden||document.documentElement.hasAttribute("data-vx-intro"))return;
      const moves=!state.paused&&!motion.matches;
      if(!previous || ms-previous>=32||!moves){
        if(moves){
          seconds+=Math.min(ms-(previous||ms),64)/1000;
          dx+=(tx-dx)*.14;dy+=(ty-dy)*.14;
        }
        previous=ms;
        const c=ctx!,w=el!.width,h=el!.height,k=w/unit;
        c.setTransform(k,0,0,k,w/2,h/2);c.clearRect(-unit/2,-h/(2*k),unit,h/k);
        const change=moves&&state.transition?1-smooth(0,500,ms-state.transition):0;
        if(kind==="chip")processor(c,seconds,state.index,accent,change,dx,dy);
        else medal(c,seconds,state.index,dx,dy);
      }
      if(moves)request=requestAnimationFrame(paint);
    }
    function refresh(){
      cancelAnimationFrame(request);previous=0;
      if(!visible)return;
      const panel=el!,ratio=Math.min(2,devicePixelRatio);
      const w=Math.max(1,Math.round(panel.clientWidth*ratio));
      const h=Math.max(1,Math.round(panel.clientHeight*ratio));
      if(panel.width!==w)panel.width=w;
      if(panel.height!==h)panel.height=h;
      accent=getComputedStyle(panel).getPropertyValue("--accent-1").trim();
      paint(performance.now());
    }
    function move(e:PointerEvent){
      const rect=holder.getBoundingClientRect();
      tx=(e.clientX-rect.x)/rect.width*2-1;
      ty=(e.clientY-rect.y)/rect.height*2-1;
    }
    function reset(){tx=ty=0}
    const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()});
    const ro=new ResizeObserver(refresh);
    const theme=new MutationObserver(refresh);
    theme.observe(document.documentElement,{attributes:true,attributeFilter:["data-theme","data-vx-intro"]});
    state.update=refresh;
    io.observe(el);ro.observe(el);
    document.addEventListener("visibilitychange",refresh);
    motion.addEventListener("change",refresh);
    holder.addEventListener("pointermove",move);holder.addEventListener("pointerleave",reset);
    return ()=>{
      cancelAnimationFrame(request);io.disconnect();ro.disconnect();theme.disconnect();
      holder.removeEventListener("pointermove",move);holder.removeEventListener("pointerleave",reset);
      document.removeEventListener("visibilitychange",refresh);motion.removeEventListener("change",refresh);
      state.update=()=>{};
    };
  },[kind]);
  return <canvas ref={canvas} className={kind==="chip"?"trackChip":"placeMedal"} width={1} height={1} aria-hidden="true"/>;
}
