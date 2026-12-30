"use client";

import { useEffect, useRef } from "react";
import { drawCollar, smooth } from "./Machinery";
import { useTheme } from "../ThemeProvider";

type Point = [number,number];
type Paint = CanvasGradient|string|CanvasPattern;
const pi = Math.PI;
const outline: Point[] = [
  [-198,-209],[-74,-209],[0,-98],[74,-209],[198,-209],[64,0],
  [198,209],[74,209],[0,98],[-74,209],[-198,209],[-64,0]
];
// Parallel offset of each machined rim, with small chamfers at the corners.
function contour(d:number): Point[] {
  const normals = outline.map(([x,y],i): Point=>{
    const [u,v]=outline[(i+1)%outline.length],len=Math.hypot(u-x,v-y);
    return [(y-v)/len,(u-x)/len];
  });
  const inset=outline.map(([x,y],i): Point=>{
    const [u,v]=normals[i], [a,b]=normals[(i+11)%12];
    const t=d/(1+u*a+v*b);
    return [x+t*(u+a),y+t*(v+b)];
  });
  return inset.flatMap(([x,y],i)=>[11,1].map((offset):Point=>{
    const [u,v]=inset[(i+offset)%12],r=(i%3===2?5:8)/Math.hypot(x-u,y-v);
    return [x+(u-x)*r,y+(v-y)*r];
  }));
}

export function makeEmblem(c:CanvasRenderingContext2D,accent:string,lightTheme=false) {
  const grain=document.createElement("canvas");
  grain.width=grain.height=256;
  const g=grain.getContext("2d")!;
  let seed=19;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let i=0;i<5500;i++){
    g.fillStyle=rand()>.5?"#ffffff24":"#00000030";
    g.fillRect(rand()*256,rand()*256,rand()*63,rand()*.85);
  }
  const brush=c.createPattern(grain,"repeat");
  const shape=new Map<number,Point[]>();
  return (t:number,px:number,py:number,scroll:number,assembly=1)=>{
    // Each machined plate starts on a separate plane, then slides onto the core.
    const open=1-smooth(.06,.70,assembly);
    const retract=1-smooth(.76,1,assembly);
    const front=64+164*open;
    const turn=smooth(.0,.65,assembly);
    const yaw=-.43+.24*Math.sin(.73*t)+px*.23-.48*scroll
      -.72*(1-turn)+.53*Math.sin(turn*pi*.82)*retract;
    const pitch=.19+.125*Math.cos(.89*t)-py*.18-.48*open;
    const roll=-.125+.07*Math.sin(.52*t)+scroll*.34-.18*open;
    const cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll);
    const project=(x:number,y:number,z:number):Point=>{
      const u=x*cy+z*sy,v=z*cy-x*sy,w=y*cx-v*sx;
      const zoom=1050/(1050-(v*cx+y*sx));
      return [(u*cr-w*sr)*zoom,(u*sr+w*cr)*zoom];
    };
    const ring=(inset:number,z:number)=>{
      if(!shape.has(inset))shape.set(inset,contour(inset));
      return shape.get(inset)!.map(([x,y])=>project(x,y,z));
    };
    const path=(a:Point[])=>{
      c.beginPath();a.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
    };
    const poly=(a:Point[],paint:Paint,edge?:Paint,w=1)=>{
      path(a);c.fillStyle=paint;c.fill();
      if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke()}
    };
    const gradient=(p:Point,q:Point,stops:string[])=>{
      const grad=c.createLinearGradient(...p,...q);
      stops.forEach((s,i)=>grad.addColorStop(i/(stops.length-1),s));
      return grad;
    };
    const scale=c.canvas.width/670;
    c.setTransform(scale,0,0,scale,c.canvas.width/2,c.canvas.height/2);
    c.clearRect(-335,-335,670,670);
    c.lineJoin="round";
    const halo=(x:number,y:number,rx:number,ry:number,color:string)=>{
      c.save();c.translate(x,y);c.scale(rx,ry);
      const glow=c.createRadialGradient(0,0,0,0,0,1);
      glow.addColorStop(0,color);glow.addColorStop(1,color.slice(0,7)+"00");
      c.fillStyle=glow;c.fillRect(-1,-1,2,2);c.restore();
    };
    if(retract>0){
      c.save();c.globalAlpha=retract;
      drawCollar(c,accent,assembly);
      c.restore();
    }
    c.globalAlpha=1-retract;
    halo(30,258,267,37,lightTheme?"#00000042":"#000000ed");
    halo(55,258,240,16,accent+"46");
    halo(70,253,160,3,accent+"95");
    c.globalAlpha=1;
    const size=1-.28*retract-.11*open;
    c.scale(size,size);
    c.translate(0,(-18+Math.sin(t*1.13)*10)*(1-retract));
    halo(25,25,302,302,accent+"3a");
    const sweep=100*Math.sin(t*.8)+px*65+retract*(smooth(.32,.77,assembly)-.5)*295;
    const metal=(dark:boolean,offset:number)=>{
      const stops=dark?["#151719","#a4b0ba","#525b64","#171a21","#06070a","#59636f","#111216","#adb7bf","#3d434b","#060709"]:
        ["#565e67","#eff4ff","#8b969c","#fafafa","#a2aab4","#47505b","#181d26","#98a3b3","#f5faff","#8794a3","#242c34","#b7c2ce"];
      return gradient([-120+offset,-272+sweep],[110+offset,285+sweep],stops);
    };
    // Project every side wall independently. The face normal determines the
    // polished edge response as it passes each of the studio strip lights.
    const wall=(a:Point[],b:Point[],bright:number,light=false)=>{
      a.forEach(([x,y],i)=>{
        const j=(i+1)%a.length,[x2,y2]=a[j];
        const angle=Math.atan2(y2-y,x2-x);
        const gloss=Math.pow(Math.abs(Math.cos(angle+yaw*1.3-pitch+.27)),8);
        const lum=Math.round(15+bright*(22+gloss*60+12*Math.cos(angle-.5)));
        const paint=light?gradient(a[i],a[j],[accent,"#fff7da",accent]):
          gradient(a[i],a[j],["hsl(212 9% "+Math.min(lum,97)+"%)","hsl(212 12% "+lum*.42+"%)","hsl(214 8% "+Math.min(97,lum*1.24)+"%)"]);
        poly([a[i],a[j],b[j],b[i]],paint,paint,.68);
      });
    };
    const layers=[-69-open*172,-50-open*172,-34-open*172,-20,-5,12,front-35,front-11];
    let back=ring(3,layers[0]);
    poly(back,"#20232b","#99a2aa",1);
    layers.slice(1).forEach((z,i)=>{
      const led=i===1||i===4,top=ring(led?3:0,z);
      if(led){
        c.shadowColor=accent;c.shadowBlur=13*scale;
        poly(top,accent,accent,3);c.shadowBlur=0;
      }
      if(open>.018&&(i===2||i===5)){
        c.shadowColor="#03060bcc";c.shadowBlur=22*scale;c.shadowOffsetX=8*scale;
        poly(top,"#14171c","#d7dce5",1.2);
        c.shadowBlur=0;c.shadowOffsetX=0;
      }else wall(back,top,i%2?.54:.86,led);
      poly(top,led?accent:metal(true,0),led?"#fff2ca":"#dce1eb90",1.4);
      back=top;
    });
    const bevel=ring(10,front);
    wall(back,bevel,1.24);
    poly(bevel,metal(false,0),"#f6fbff",1.3);
    poly(ring(15,front),metal(true,-45),"#262e3a",1.5);
    poly(ring(18,front),metal(false,8),"#f4f9ffb5",1);
    if(brush){c.save();path(ring(18,front));c.clip();c.globalAlpha=.52;c.rotate(roll);c.fillStyle=brush;c.fillRect(-330,-330,660,660);c.restore()}
    // Engraved vents, flush fasteners and orange ceramic inlays.
    for(const a of [-1,1])for(const b of [-1,1]){
      const quad=(x:number,y:number,w:number,h:number,fill:Paint)=>{
        const pt=(x:number,y:number)=>project(a*x,b*y,front);
        poly([pt(x,y),pt(x+w,y),pt(x+w+h*.64,y+h),pt(x+h*.64,y+h)],fill);
      };
      for(let i=0;i<8;i++)quad(68+i*3.5,126+i*5.4,43,2.4,"#11151cbd");
      quad(95,168,43,6,accent);
      for(const x of [91,149]){
        const hub=project(x*a,181*b,front);
        const circle=(r:number,fill:Paint)=>{
          c.beginPath();c.ellipse(...hub,r*cy,r,roll,0,2*pi);c.fillStyle=fill;c.fill();
        };
        circle(4.8,"#edf0f5");circle(4,"#252930");circle(2.9,"#87919c");circle(1.7,"#14181e");
      }
    }
    if(assembly>.45&&assembly<.84){
      const beam=-410+820*smooth(.45,.84,assembly);
      c.save();path(bevel);c.clip();
      poly(bevel,gradient([beam-74,-28],[beam+74,28],["#ffffff00","#ffffff0c","#ffffff9c","#ffffff1c","#ffffff00"]));
      c.restore();
    }
    const [u,v]=project(-123,200,front-26);
    halo(u,v,70,36,accent+"7a");
    const tip=project(150,-197,front-1);
    halo(...tip,60,15,"#e6f2ff58");halo(...tip,50,1.5,"#ffffff9e");
  };
}

export function HeroScene({paused=false}:{paused?:boolean}) {
  const ref=useRef<HTMLCanvasElement>(null);
  const {meta,theme}=useTheme();
  const pausedRef=useRef(paused);
  const kick=useRef<()=>void>(()=>{});
  useEffect(()=>{pausedRef.current=paused;if(!paused)kick.current()},[paused]);
  useEffect(()=>{
    const el=ref.current, ctx=el?.getContext("2d");
    if(!el||!ctx)return;
    const draw=makeEmblem(ctx,meta.primary,theme==="light");
    const reduced=matchMedia("(prefers-reduced-motion: reduce)");
    let frame=0,tx=0,ty=0,px=0,py=0,visible=true,prev=-100,clock=0;
    const render=(ms:number)=>{
      if(ms-prev<32&&!reduced.matches)return;
      clock+=Math.min(ms-prev,65);prev=ms;
      const t=reduced.matches?0:clock*.001;
      px+=(tx-px)*.072;py+=(ty-py)*.072;
      const scroll=reduced.matches?0:Math.min(1,window.scrollY/window.innerHeight);
      draw(t,px,py,scroll);
    };
    const animate=(now:number)=>{
      if(document.documentElement.hasAttribute("data-vx-intro"))return;
      if(pausedRef.current&&prev>=0)return;
      render(now);if(!reduced.matches&&visible)frame=requestAnimationFrame(animate);
    };
    function restart(){cancelAnimationFrame(frame);prev=-100;if(visible)frame=requestAnimationFrame(animate)}
    const resize=new ResizeObserver(()=>{
      const pixels=Math.min(1280,Math.round(el.clientWidth*Math.min(devicePixelRatio,2)));
      if(pixels&&el.width!==pixels){el.width=el.height=pixels;restart()}
    });
    const observer=new IntersectionObserver(([e])=>{visible=e.isIntersecting;restart()});
    const move=(e:PointerEvent)=>{
      if(!reduced.matches){tx=e.clientX/innerWidth*2-1;ty=e.clientY/innerHeight*2-1}
    };
    const gate=new MutationObserver(restart);
    gate.observe(document.documentElement,{attributes:true,attributeFilter:["data-vx-intro"]});
    kick.current=restart;
    resize.observe(el);observer.observe(el);
    reduced.addEventListener("change",restart);
    window.addEventListener("pointermove",move,{passive:true});
    restart();
    return ()=>{cancelAnimationFrame(frame);observer.disconnect();resize.disconnect();gate.disconnect();window.removeEventListener("pointermove",move);reduced.removeEventListener("change",restart)};
  },[meta,theme]);
  return <canvas ref={ref} aria-hidden="true" width={670} height={670}/>;
}
