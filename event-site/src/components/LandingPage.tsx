"use client";

import { useState } from "react";
import { ArrowUpRight, ArrowUp, ArrowDown, Menu, X, Plus, MapPin, Clock3, Users, Layers3, Pause, Play, RotateCcw } from "lucide-react";
import { ThemeSwitcher } from "./ThemeProvider";
import { Hardware } from "./3d/Hardware";
import { Opening } from "./3d/Opening";
import { HeroScene } from "./3d/HeroScene";
import { FeePanel } from "./FeePanel";
import type { PublicEventData } from "@/lib/public-data";

const nav=[["About","about"],["Tracks","tracks"],["Schedule","timeline"],["Awards","prizes"],["Fees","registration"],["FAQ","faq"]];
const sessions=[["Opening",0,7],["Phase 1",7,10],["Phase 2",10,15],["Phase 3",15,19],["Finals",19,24]] as const;
function Brand(){
  return <a className="brand" href="#home" aria-label="VISTARAX home">
    <svg width="39" height="32" viewBox="0 0 43 34" fill="currentColor" aria-hidden="true">
      <path d="M0 2h10l13 20L33 2h10L25 33h-6z"/><path fill="var(--accent-1)" d="M15 2h10l18 31H33zM10 23l5 8-1 2H4z"/>
    </svg>VISTARAX</a>
}
function Title({chapter,title}:{chapter:string;title:string}){
  return <div><span className="eyebrow">{chapter}</span><h2>{title}</h2></div>
}
export function LandingPage({data}:{data:PublicEventData}){
  const {settings,registrationUrl,tracks,timeline,faqs,sponsors,prizes}=data;
  const [menu,setMenu]=useState(false),[track,setTrack]=useState(0),[phase,setPhase]=useState(0),[pause,setPause]=useState(false);
  const [replay,setReplay]=useState(0);
  const [,from,to]=sessions[phase];
  return <><Opening replay={replay}/><div className="venue" id="home">
    <header className="mast">
      <div className="wrap mastBar">
        <Brand/>
        <nav id="navigation" className={menu?"expanded":""} aria-label="Main">
          {nav.map(([label,id])=><a key={id} onClick={()=>setMenu(false)} href={"#"+id}>{label}</a>)}
        </nav>
        <div className="tools">
          <ThemeSwitcher/>
          <a href={registrationUrl||"#registration"} className="outlineBtn" onClick={()=>setMenu(false)}>{registrationUrl?"Register":"View fees"} <ArrowUpRight size={16}/></a>
          <button className="navBtn" aria-label={menu?"Close menu":"Open menu"} aria-controls="navigation" aria-expanded={menu} onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}</button>
        </div>
      </div>
    </header>
    <main>
      <section className="hero">
        <div className="wrap heroInner">
          <div className="heroCopy">
            <span className="eyebrow"><i/> Tech Titans presents</span>
            <h1>VISTARA<span>X</span> <em>2K26</em></h1>
            <div className="mobileEvent">24-hour<br/>hackathon</div>
            <p className="heroIntro">Build a working prototype in 24 hours. Join the hackathon at Dhanalakshmi Srinivasan University, Trichy.</p>
            <p className="mobileVenue"><MapPin size={19} aria-hidden="true"/>Dhanalakshmi Srinivasan University, Trichy</p>
            <div className="actions">
              <a className="cta" href={registrationUrl||"#registration"}>{registrationUrl?"Register now":"View fees"}<ArrowUpRight size={20}/></a>
              <a href="#timeline" className="plainBtn"><span>View schedule</span> <ArrowDown size={17}/></a>
            </div>
          </div>
          <div className="stage">
            <div className="dial" aria-hidden="true"><i/><i/><i/><i/></div>
            <HeroScene paused={pause}/>
            <button onClick={()=>setPause(!pause)} aria-label={pause?"Play animation":"Pause animation"}>{pause?<Play size={14}/>:<Pause size={14}/>}</button>
          </div>
        </div>
        <div className="wrap facts">
          <div><Clock3/><span>Duration<b>24 hours</b></span></div>
          <div><Users/><span>Team size<b>1–4 students</b></span></div>
          <div><Layers3/><span>Entry fee<b>₹300 per person</b></span></div>
          <div><MapPin/><span>Venue<b>DSU, Trichy</b></span></div>
        </div>
      </section>
      <div className="wrap">
        <section id="about" className="block split">
          <Title chapter="01 / The challenge" title="From idea to demo."/>
          <div className="story"><p>{settings.aboutVision} Work through four development phases, get feedback at each review and show the judges what you built.</p>
            <p>{settings.aboutWhoCanJoin}</p><a href="#tracks" className="tinyLink">Explore all seven tracks <ArrowDown size={15}/></a></div>
        </section>
        <section id="tracks" className="block split">
          <div className="trackLead">
            <Title chapter="02 / Focus areas" title="Choose your track."/>
            <p className="note">Pick one track for your whole team.</p>
            <Hardware kind="chip" index={track} paused={pause}/>
          </div>
          <div className="rows">
            {tracks.map((item,i)=><div className="trackRow" key={item.id}>
              <button aria-expanded={track===i} onClick={()=>setTrack(track===i?-1:i)}>
                <small>0{i+1}</small>{item.title}<Plus size={19}/></button>
              {track===i&&<p>{item.description}</p>}
            </div>)}
          </div>
        </section>
        <section id="timeline" className="block">
          <Title chapter="03 / On campus" title="Event schedule"/>
          <p className="note">Provisional timings in IST. Tech Titans will announce the event dates and hall.</p>
          <div className="phases" role="group" aria-label="Event stages">{sessions.map(([label],i)=><button key={label} aria-pressed={phase===i} onClick={()=>setPhase(i)}>{label}</button>)}</div>
          <div className="agenda">{timeline.slice(from,to).map(slot=><article key={slot.id}><span>{slot.dateLabel}</span><div><h3>{slot.title.replace(/^Phase \d – /,"")}</h3><p>{slot.description}</p></div></article>)}</div>
        </section>
        <section id="prizes" className="block split">
          <div><Title chapter="04 / Judging" title="Awards"/><p className="note">Judges score each project on {settings.evaluationCriteria.toLowerCase().replace(", presentation"," and presentation")}.</p></div>
          <div className="awards">{prizes.map((p,i)=><div key={p.id}><Hardware kind="medal" index={i} paused={pause}/><div><small>{p.rankLabel}</small><h3>{p.title}</h3></div></div>)}</div>
        </section>
        <section id="registration" className="block enroll">
          <Title chapter="05 / Registration" title="Plan your entry"/>
          <FeePanel portal={registrationUrl}/>
          <div className="actions">
            {registrationUrl?<a className="cta" href={registrationUrl}>Register or check status <ArrowUpRight size={18}/></a>:<p>Registration is currently closed</p>}
          </div>
        </section>
        <section id="faq" className="block split">
          <Title chapter="06 / FAQ" title="Questions"/>
          <div className="rows">{faqs.map(item=><details key={item.id}><summary>{item.question}<Plus size={19}/></summary><p>{item.answer}</p></details>)}</div>
        </section>
        <section className="block" id="sponsors">
          <span className="eyebrow">Hosted by</span>
          <div className="hosts">{sponsors.map(item=><div key={item.id}><h3>{item.name}</h3><p>{item.description}</p></div>)}</div>
        </section>
      </div>
    </main>
    <footer><div className="wrap foot">
      <Brand/><a href="mailto:techtitan@gmail.com">techtitan@gmail.com</a>
      <a href="tel:+919791557351">+91 97915 57351</a>
      <button type="button" className="replayIntro" onClick={()=>setReplay(n=>n+1)}><RotateCcw size={16}/> Replay intro</button>
      <a href="#home">Back to top <ArrowUp size={16}/></a>
    </div></footer>
  </div></>
}
