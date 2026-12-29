"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, LockKeyhole, RefreshCw } from "lucide-react";
import config from "../../../registration.json";
import { ThemeSwitcher } from "@/components/ThemeProvider";
import styles from "./registration.module.css";

const home = "/VISTARAX-2K26-/";
const endpoint = config.deploymentId && "https://script.google.com/macros/s/" + config.deploymentId + "/exec";
const contact = "9791557351";
const price = (n: number) => "₹" + n.toLocaleString("en-IN");
const years = ["1st year","2nd year","3rd year","4th year","5th year","Postgraduate","Other"];
const token = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2,"0")).join("");
type Challenge = {emailOtp?: boolean; id: string; mode: string; image: string; fee: number; tracks: string[]};
type Entry = {id: string; status: string; mode: string; size: number; total: number};
type SessionEntry = Entry & {session: string};
type Payment = {image: string; name: string; vpa: string; total: number; pin: string};
type Panel = "apply" | "check" | "entry";
const expectedQR = "c9c21a2b61a4a9f1a84a581edcf254f40acdd2972046517baaa0ab18079c854e";
const payee = "Sudalai S";
const upi = "sankarank1977-1@okaxis";

async function verifyPayment(p: Payment, e: Entry) {
  if(p.name!==payee || p.vpa!==upi || p.total!==e.total || !/^data:image\/webp;base64,/.test(p.image))
    throw Error("Payment details do not match. Stop and contact Tech Titans.");
  const bytes=Uint8Array.from(atob(p.image.split(",")[1]), x=>x.charCodeAt(0));
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)), x=>x.toString(16).padStart(2,"0")).join("");
  if(hash!==expectedQR) throw Error("QR verification failed. Do not pay. Please call Tech Titans.");
}

async function receipt(file: File) {
  if (!file || !file.size || file.size>6*1024*1024 || !["image/png","image/jpeg"].includes(file.type))
    throw Error("Choose a PNG or JPEG screenshot up to 6 MB.");
  const image=await createImageBitmap(file).catch(()=>{throw Error("This image could not be opened. Please select another screenshot.");});
  const scale=Math.min(1,1600/Math.max(image.width,image.height)),canvas=document.createElement("canvas");
  canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale);
  const ctx=canvas.getContext("2d");
  if(!ctx){image.close();throw Error("Image processing is unavailable in this browser.");}
  ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);image.close();
  const result=canvas.toDataURL("image/jpeg",.84).split(",")[1];
  if(!result||result.length>2097152)throw Error("Please crop your receipt and try again.");
  return result;
}

export default function Registration() {
  const [panel,setPanel]=useState<Panel>("apply"), [size,setSize]=useState(1);
  const [challenge,setChallenge]=useState<Challenge>(),[entry,setEntry]=useState<Entry>();
  const [payment,setPayment]=useState<Payment>(),[busy,setBusy]=useState(""),[error,setError]=useState("");
  const [code,setCode]=useState("");
  const [legacy,setLegacy]=useState(false);
  const [leadEmail,setLeadEmail]=useState("");
  const browser=useRef(""),lock=useRef(false),started=useRef(false);
  const answer=useRef<HTMLInputElement>(null);
  const [verification,setVerification]=useState<{request:string;email:string;sent:number}>();
  const [seconds,setSeconds]=useState(0);
  const otpField=useRef<HTMLInputElement>(null);
  useEffect(()=>{
    if(!verification)return;
    const tick=()=>setSeconds(Math.max(0,60-Math.floor((Date.now()-verification.sent)/1000)));
    tick();
    const timer=window.setInterval(tick,1000);
    return ()=>window.clearInterval(timer);
  },[verification]);
  useEffect(()=>{if(verification&&!busy)otpField.current?.focus()},[verification,busy]);
  const navigate=(next:Panel)=>{
    if(next!=="entry"){
      if(code.startsWith("s."))void api("endSession",code).catch(()=>{});
      setCode("");setEntry(undefined);setChallenge(undefined);setSize(1);
    }
    setLeadEmail("");setLegacy(false);
    setVerification(undefined);
    setPanel(next); setPayment(undefined);setError("");
    window.scrollTo({top:0,behavior:"instant"});
  };
  async function api<T>(action:string,data?:unknown):Promise<T> {
    if(!endpoint)throw Error("Registration is not connected. Please contact Tech Titans before paying.");
    if(!browser.current)browser.current=token();
    const ctl=new AbortController(),timer=window.setTimeout(()=>ctl.abort(),action.endsWith("Challenge")?20000:55000);
    let reply;
    try {
      const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"text/plain;charset=UTF-8"},
        cache:"no-store",credentials:"omit",redirect:"follow",referrerPolicy:"no-referrer",signal:ctl.signal,
        body:JSON.stringify({version:1,action,browser:browser.current,data})});
      if(!response.ok)throw Error();
      reply=await response.json();
    }catch{
      throw Error("Could not confirm the response from Google. Check your connection and try again. If you paid, keep your receipt and do not pay twice.");
    }finally{window.clearTimeout(timer);}
    if(!reply?.ok||!reply.data)throw Error(reply?.error||"Unexpected response. Contact Tech Titans.");
    return reply.data as T;
  }
  async function run(label:string,fn:()=>Promise<void>){
    if(lock.current)return;
    lock.current=true;setBusy(label);setError("");
    try{await fn()}catch(reason){setError(reason instanceof Error?reason.message:"Could not complete this step. Please retry.")}
    finally{setBusy("");lock.current=false}
  }
  async function load(forStatus=false){
    const c=await api<Challenge>(forStatus?"getStatusChallenge":"getChallenge");
    if(!["LIVE","PRE_REGISTER","CLOSED"].includes(c.mode)) throw Error("Registration availability could not be verified. Please retry.");
    if((forStatus||c.mode!=="CLOSED")&&(c.fee!==300||!c.image?.startsWith("data:image/svg+xml;base64,")||!c.tracks?.length))
      throw Error("Registration settings could not be verified. Contact Tech Titans.");
    setChallenge(c);if(answer.current)answer.current.value="";
  }
  useEffect(()=>{
    if(started.current)return;
    started.current=true; document.title="Register • VISTARAX 2K26";
    if(new URLSearchParams(window.location.search).get("status")==="1"){
      setPanel("check");
      void run("Loading verification…",()=>load(true));
    }else void run("Checking registration…",load);
  },[]);
  function show(r:Entry,key:string){
    if(!["Awaiting payment","Under review","Confirmed"].includes(r.status)||!/^VX-[0-9A-F]{14}$/.test(r.id)||![1,2,3,4].includes(r.size)||r.total!==r.size*300)
      throw Error("Invalid registration response. Contact Tech Titans before paying.");
    setCode(key);setEntry(r);navigate("entry");
  }
  function showSession(r:SessionEntry){
    if(!/^s\.[a-f0-9]{32}$/.test(r.session))throw Error("Select Check status and verify the team lead’s email to continue.");
    show(r,r.session);
  }
  function openStatus(){
    navigate("check");
    void run("Loading verification…",()=>load(true));
  }
  async function requestEmail(form:FormData,email:string,forStatus:boolean){
    try{
      const response=await api<{request:string}>(forStatus?"sendStatusOtp":"sendOtp",{
        email,consent:form.has("consent"),challenge:challenge?.id,answer:form.get("answer")
      });
      if(!/^[a-f0-9]{32}$/.test(response.request))throw Error("Could not send code. Please try again.");
      setSeconds(60);setVerification({email,request:response.request,sent:Date.now()});
    }catch(err){
      await load(forStatus).catch(()=>setChallenge(undefined));
      throw err;
    }
  }
  function submitStatus(ev:FormEvent<HTMLFormElement>){
    ev.preventDefault();
    const form=new FormData(ev.currentTarget);
    if(legacy){void check(String(form.get("legacy")||"").trim().toLowerCase());return}
    if(!verification){
      void run("Requesting email code…",()=>requestEmail(form,leadEmail.trim().toLowerCase(),true));
      return;
    }
    void run("Checking your entry…",async()=>{
      const r=await api<SessionEntry>("verifyStatusOtp",{
        email:verification.email,request:verification.request,otp:form.get("otp")
      });
      showSession(r);
    });
  }
  function submit(ev:FormEvent<HTMLFormElement>){
    ev.preventDefault();const form=new FormData(ev.currentTarget);
    const people=Array.from({length:size},(_,i)=>Object.fromEntries(["name","email","year","mobile","college","dept"].map(k=>[k,String(form.get(k+i)||"").trim()])));
    const email=people[0].email.toLowerCase();
    const sending=!verification;
    void run(sending?"Sending email code…":"Saving your entry…",async()=>{
      if(new Set(people.map(p=>p.email.toLowerCase())).size!==size||new Set(people.map(p=>p.mobile)).size!==size)
        throw Error("Each participant needs a different email and mobile number.");
      if(!verification)return requestEmail(form,email,false);
      if(email!==verification.email)throw Error("The email changed. Request a new code.");
      const r=await api<SessionEntry>("register",{...people[0],members:people.slice(1),team:form.get("team")||"",size,
        track:form.get("track"),consent:form.has("consent"),sessionOnly:true,
        request:verification.request,otp:form.get("otp")});
      showSession(r);
    });
  }
  const check=(key:string)=>run("Checking your entry…",async()=>show(await api<Entry>("lookup",key),key));
  function upload(ev:FormEvent<HTMLFormElement>){
    ev.preventDefault();const form=new FormData(ev.currentTarget);
    void run("Sending your receipt…",async()=>{
      const image=await receipt(form.get("receipt") as File);
      const r=await api<Entry>("submitReceipt",{code,pin:payment?.pin,utr:form.get("utr"),image});
      if(!["Under review","Confirmed"].includes(r.status))throw Error("Receipt not confirmed. Please check your status.");
      show(r,code);
    });
  }
  const waiting=entry?.status==="Awaiting payment",paid=entry?.status==="Confirmed";
  const step=panel==="entry"?waiting?2:3:1;
  const returning=panel==="check";
  const visual=challenge?.image&&<div className={styles.verify}>
    <img src={challenge.image} width="154" height="52" alt="Five-digit verification code"/>
    <button type="button" onClick={()=>run("Refreshing…",()=>load(returning))} aria-label="Refresh verification code"><RefreshCw size={18}/></button>
    <label>Enter the five digits<input ref={answer} type="text" name="answer" autoComplete="off" inputMode="numeric" maxLength={5} pattern="[0-9]{5}" required/></label>
  </div>;
  const otpBox=verification&&<div className={styles.otp}>
    <h2>Check your email</h2>
    <p role="status">{returning?"If this is the registered team lead’s email, we sent a six-digit code to ":"We sent a six-digit code to "}<strong>{verification.email}</strong>. It expires in 10 minutes. Check spam if you don’t see it.</p>
    <label>Six-digit email code<input name="otp" ref={otpField} type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required placeholder="000000"/></label>
    <p>Use only the code from Tech Titans. Never enter a bank or UPI code.</p>
    <button type="button" onClick={()=>run("Refreshing…",async()=>{await load(returning);setVerification(undefined)})}>
      {seconds?"Change email":"Change email or request another code"}</button>
    {seconds>0&&<small>Resend available in {seconds}s. A new visual check is required.</small>}
  </div>;
  return <main className={styles.page}>
    <header className={styles.header}><a href={home}><ArrowLeft size={18}/> VISTARAX <em>2K26</em></a><ThemeSwitcher/></header>
    <div className={styles.layout}>
      <aside className={styles.rail}>
        <p className={styles.kicker}>TECH TITANS • DSU</p>
        <h1>Hackathon<br/><span className="text-gradient-cyber">registration</span></h1>
        <p>24 hours on campus in Trichy. Join solo or bring up to three teammates.</p>
        <ol>{["Your details","UPI payment","Bank review"].map((s,i)=><li key={s} aria-current={step===i+1?"step":undefined}><b>{step>i+1?"✓":i+1}</b>{s}</li>)}</ol>
        <div className={styles.rate}>{panel==="check" ? <><small>Per participant</small><strong>₹300</strong><span>Verify your email for the team total</span></> : <><small>Team fee</small><strong>{price(entry?.total ?? 300*size)}</strong><span>₹300 per participant</span></>}</div>
      </aside>
      <div className={styles.card}>
        <div className={styles.tabs}>
          <button disabled={!!busy} aria-pressed={panel==="apply"} onClick={()=>{if(panel!=="apply"){navigate("apply");void run("Loading…",load)}}}>New entry</button>
          <button disabled={!!busy} aria-pressed={panel!=="apply"} onClick={()=>{if(panel==="apply")openStatus()}}>Check status</button>
        </div>
        {panel==="apply" && (!challenge || challenge.mode==="CLOSED") && <div><h2>{challenge?"Registration closed":"Event registration"}</h2>
          <p>{challenge?"You can still look up a saved entry.":"We’ll check that registration is open before you enter any details."}</p>
          {!busy&&<button className={styles.secondary} onClick={()=>run("Connecting…",load)}>Check availability</button>}</div>}
        {panel==="apply" && challenge && challenge.mode!=="CLOSED" && <form method="post" onSubmit={submit}>
          <h2>Team details</h2>
          <p>Submit one entry for your whole team. All fields are required.</p>
          <fieldset disabled={!!busy}>
            <legend>Participants including the lead</legend>
            <div className={styles.sizes}>{[1,2,3,4].map(n=><button type="button" key={n} aria-pressed={n===size} onClick={()=>setSize(n)}>{n===1?"Solo":n+" people"}<small>{price(300*n)}</small></button>)}</div>
            {size>1&&<label>Team name<input name="team" minLength={2} maxLength={70} required/></label>}
            <label>Innovation track<select name="track" defaultValue="" required><option value="" disabled>Select your track</option>{challenge.tracks.map(t=><option key={t}>{t}</option>)}</select></label>
            {[0,1,2,3].map(i=><fieldset className={styles.person} key={i} disabled={i>=size} hidden={i>=size}>
              <legend>{i===0?size===1?"Your details":"Participant 1 · Team lead":"Participant "+(i+1)}</legend>
              <div className={styles.fields}>
                <label>Full name<input name={"name"+i} autoComplete={i?"off":"name"} minLength={2} maxLength={90} required/></label>
                <label>Year of study<select name={"year"+i} defaultValue="" required><option value="" disabled>Choose year</option>{years.map(y=><option key={y}>{y}</option>)}</select></label>
                <label>Department<input name={"dept"+i} minLength={2} maxLength={80} required/></label>
                <label>College or university<input name={"college"+i} minLength={2} maxLength={140} required/></label>
                <label>Email address<input name={"email"+i} readOnly={i===0&&!!verification} type="email" autoComplete={i?"off":"email"} maxLength={140} required/></label>
                <label>Mobile number<input name={"mobile"+i} type="tel" inputMode="numeric" autoComplete="off" pattern="[6-9][0-9]{9}" title="10-digit Indian mobile number" placeholder="10 digits" maxLength={10} required/></label>
              </div>
            </fieldset>)}
            <label className={styles.consent}><input type="checkbox" name="consent" required/>I have everyone’s permission to share these details and the receipt with Tech Titans for registration, payment checks and event updates. Records are kept in private Google Sheets and Drive.</label>
            {otpBox||<>
              {visual}
              <p>We’ll send a six-digit code to the team lead’s email. The visual check expires in 10 minutes.</p>
            </>}
            <button className={styles.action}>{verification?"Verify email and save":"Send email code"} <ArrowRight size={19}/></button>
          </fieldset>
        </form>}
        {returning&&<form method="post" onSubmit={submitStatus}>
          <fieldset disabled={!!busy}>
            {legacy?<div>
              <h2>Use a saved code</h2>
              <p>For teams that saved a private code before email sign-in was added.</p>
              <label>Previously saved code<input name="legacy" type="password" spellCheck={false} autoComplete="off" autoCapitalize="none" pattern="[a-fA-F0-9]{32}" maxLength={32} required/></label>
              <button className={styles.action}>Check registration <ArrowRight size={19}/></button>
            </div>:verification?<>
              {otpBox}
              <button className={styles.action}>Verify and view status <ArrowRight size={19}/></button>
            </>:<>
              <h2>Check your registration</h2>
              <p>Enter the team lead’s email to see your status or finish payment. Solo participants can use their own registered email.</p>
              <label>Registered email address<input type="email" name="lead" autoComplete="email" maxLength={140} required
                value={leadEmail} onChange={e=>setLeadEmail(e.target.value)}/></label>
              {visual}
              {challenge?<button className={styles.action}>Send email code <ArrowRight size={19}/></button>:
                !busy&&<button type="button" className={styles.secondary} onClick={()=>run("Loading…",()=>load(true))}>Retry verification</button>}
            </>}
            {!verification&&<button type="button" className={styles.secondary} onClick={()=>{
              setLegacy(!legacy);setError("");
              if(legacy)void run("Loading verification…",()=>load(true));
            }}>{legacy?"Use email instead":"I have an old access code"}</button>}
          </fieldset>
        </form>}
        {panel==="entry"&&entry&&<section>
          <p className={styles.kicker}>{entry.id} · {entry.size} {entry.size===1?"PERSON":"PEOPLE"}</p>
          <h2>{waiting?"Registration saved":paid?"Registration confirmed":"Receipt submitted"}</h2>
          <p>{waiting?"Return any time with the team lead’s email under Check status. If you already paid, submit the existing receipt.":paid?"Tech Titans verified your payment. Save your registration ID for check-in.":"Tech Titans will verify the bank credit. Use the team lead’s email to check back. Do not pay again."}</p>
          {waiting && entry.mode==="LIVE" && !payment && <button className={styles.action} disabled={!!busy} onClick={()=>run("Verifying QR…",async()=>{const p=await api<Payment>("getPayment",code);await verifyPayment(p,entry);setPayment(p)})}>View QR and submit receipt <ArrowRight size={18}/></button>}
          {waiting&&entry.mode!=="LIVE"&&<p>Payments are paused. Contact Tech Titans with your registration ID if you have already paid.</p>}
          {payment&&waiting&&<form method="post" onSubmit={upload}>
            <div className={styles.pay}><h2>Pay {price(entry.total)} once</h2><p>Verify <strong>{payee}</strong> and <strong>{upi}</strong> in your payment app. If either differs, stop and call us.</p>
            <img src={payment.image} width="320" height="444" alt="Event QR for Sudalai S at sankarank1977-1@okaxis"/><a download="VISTARAX-UPI.webp" href={payment.image}>Save QR image</a></div>
            <p>Enter the exact amount shown above in your UPI app. Already paid? Submit your existing receipt. Never pay twice or share a PIN or OTP.</p>
            <label>12-digit UTR or bank reference<input name="utr" inputMode="numeric" pattern="[0-9]{12}" maxLength={12} autoComplete="off" required/></label>
            <label>Payment screenshot<input name="receipt" type="file" accept="image/jpeg,image/png" required/></label>
            <p>PNG or JPEG up to 6 MB. Include the amount, UTR and receiver. Hide your balance and account details.</p>
            <button disabled={!!busy} className={styles.action}>Submit for bank review</button>
          </form>}
          <button disabled={!!busy} className={styles.secondary} onClick={()=>check(code)}>Refresh status</button>
          <button disabled={!!busy} className={styles.secondary} onClick={openStatus}>Sign out</button>
        </section>}
        {busy&&<div className={styles.feedback} role="status">{busy}</div>}
        {error&&<div className={styles.feedback} role="alert">{error}
          {panel==="apply"&&verification&&<p>If you lost the connection after saving, use Check status with the team lead’s email before trying again.</p>}
        </div>}
        <footer><LockKeyhole size={16}/> Registration help <a href={"tel:+91"+contact}>{contact}</a> <a href="mailto:techtitan@gmail.com">techtitan@gmail.com</a></footer>
      </div>
    </div>
  </main>;
}
