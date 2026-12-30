"use client";

import { useEffect, useRef } from "react";
import { SkipForward } from "lucide-react";
import { makeEmblem } from "./HeroScene";
import { smooth } from "./Machinery";

export function Opening({replay}:{replay:number}){
  const overlay=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const root=document.documentElement;
    const screen=overlay.current;
    const home=document.getElementById("home");
    const target=home?.querySelector<HTMLElement>(".stage");
    const canvas=screen?.querySelector("canvas");
    const motion=matchMedia("(prefers-reduced-motion: reduce)");
    if(!screen||!home||!canvas||!target||(!replay&&!root.hasAttribute("data-vx-intro")))return;

    const previous=document.activeElement;
    let frame=0,finished=false,timer=0,elapsed=0;
    function finish(){
      if(finished)return;
      finished=true;
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      root.removeAttribute("data-vx-intro");
      home!.inert=false;
      screen!.removeAttribute("style");
      canvas!.removeAttribute("style");
      canvas!.width=canvas!.height=1;
      if(replay&&previous instanceof HTMLElement)previous.focus({preventScroll:true});
      window.removeEventListener("keydown",keys);
      window.removeEventListener("pagehide",finish);
      motion.removeEventListener("change",finish);
      screen!.querySelector("button")?.removeEventListener("click",finish);
    }
    function keys(event:KeyboardEvent){
      if(event.key==="Escape")finish();
      if(event.key==="Tab") {
        event.preventDefault();
        screen!.querySelector("button")?.focus({preventScroll:true});
      }
    }
    const c=canvas.getContext("2d");
    if(!c||motion.matches){finish();return}
    root.setAttribute("data-vx-intro","running");
    home.inert=true;
    const skip=screen.querySelector("button")!;
    skip.addEventListener("click",finish);
    skip.focus({preventScroll:true});
    window.addEventListener("keydown",keys);
    window.addEventListener("pagehide",finish);
    motion.addEventListener("change",finish);
    // Never hold navigation hostage to rendering, network or a sleeping tab.
    timer=window.setTimeout(finish,3350);
    const color=getComputedStyle(root).getPropertyValue("--accent-1").trim();
    const draw=makeEmblem(c,color,root.dataset.theme==="light");
    const size=canvas.clientWidth;
    const pixels=Math.min(1040,Math.round(size*Math.min(devicePixelRatio,2)));
    canvas.width=canvas.height=pixels;
    let last=performance.now();
    let destination:{dx:number;dy:number;scale:number}|undefined;
    function animate(ms:number){
      if(finished)return;
      elapsed+=Math.max(0,ms-last);last=ms;
      const phase=Math.min(1,elapsed/2360);
      if(phase>=1){finish();return}
      const exit=smooth(.765,1,phase);
      const fade=1-smooth(.73,.96,phase);
      if(exit>0&&!destination){
        const a=canvas!.getBoundingClientRect(),b=target!.getBoundingClientRect();
        if(b.top<innerHeight&&b.bottom>0&&!replay){
          destination={dx:b.x+b.width/2-a.x-a.width/2,dy:b.y+b.height/2-a.y-a.height/2,scale:b.width/a.width};
        }else destination={dx:0,dy:0,scale:.92};
      }
      if(destination){
        const {dx,dy,scale}=destination;
        canvas!.style.transform="translate3d("+dx*exit+"px,"+dy*exit+"px,0) scale("+(1+(scale-1)*exit)+")";
        if(replay||scale===.92)canvas!.style.opacity=String(fade);
      }
      screen!.style.setProperty("--fade",String(fade));
      screen!.style.setProperty("--travel",String(smooth(0,.77,phase)));
      draw(0,0,0,0,phase);
      frame=requestAnimationFrame(animate);
    }
    animate(last);
    return finish;
  },[replay]);

  return <div className="introOverlay" role="dialog" aria-modal="true" aria-label="VISTARAX introduction" ref={overlay}>
    <div className="introBackdrop" aria-hidden="true"/>
    <div className="introHeader">
      <span>TECH TITANS <i/> DSU</span>
      <button type="button" data-skip-intro="">Skip intro <SkipForward size={15} aria-hidden="true"/></button>
    </div>
    <div className="introModel">
      <canvas width="1" height="1" aria-hidden="true"/>
    </div>
    <div className="introWord">
      <strong>VISTARA<span>X</span> <em>2K26</em></strong>
      <div className="introLine" role="status" aria-label="Loading VISTARAX"><i/></div>
    </div>
  </div>;
}
