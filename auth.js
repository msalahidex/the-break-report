(function(){
const $=s=>document.querySelector(s);
const rm=()=>{try{return localStorage.getItem("tbk_rm")==="1"}catch(e){return false}};
const st={getItem:k=>{try{return sessionStorage.getItem(k)||localStorage.getItem(k)}catch(e){return null}},setItem:k=>{},removeItem:k=>{try{sessionStorage.removeItem(k);localStorage.removeItem(k)}catch(e){}}};
st.setItem=(k,v)=>{try{if(rm()){localStorage.setItem(k,v);sessionStorage.removeItem(k)}else{sessionStorage.setItem(k,v);localStorage.removeItem(k)}}catch(e){}};
const sb=window.supabase.createClient(window.SB_URL,window.SB_KEY,{auth:{storage:st}});
const L=$("#login"),A=$("#app"),msg=(t,bad)=>{const m=$("#lm");m.style.display=t?"block":"none";m.textContent=t||"";m.style.borderLeftColor=bad?"#c0392b":"#bb8257"};
let mode="in",started=false;
function showLogin(m){A.style.display="none";L.style.display="flex";mode="in";$("#lfg").style.display="inline";$("#lback").style.display="none";$("#lrmw").style.display="block";$("#lt").textContent="Sign in";$("#lpl").style.display="block";$("#le").parentElement.style.display="block";$("#lnw").style.display="none";$("#lb").textContent="Sign in";$("#lp").required=true;msg(m||"",!!m)}
function showChange(){L.style.display="flex";A.style.display="none";mode="chg";$("#lrmw").style.display="none";$("#lfg").style.display="none";$("#lback").style.display="inline";$("#lt").textContent="Set your own password";$("#lpl").style.display="none";$("#lp").required=false;$("#le").parentElement.style.display="none";$("#lnw").style.display="block";$("#lb").textContent="Save password and continue";msg("This is your first sign-in. Please choose a new password.")}

function showSetup(have){
 A.style.display="none";L.style.display="flex";
 const have_=have.map(x=>x.key);
 L.innerHTML='<div class="card" style="width:min(460px,92vw);padding:28px"><img src="logo.jpg" alt="The Break" style="height:90px;display:block;margin:0 auto 14px"><h3 style="text-align:center;font-size:15px;color:var(--ink);text-transform:none">First-time setup: load the report data</h3><div class="note">Select data.json, daily.json and purchases.json (all three) from the data folder, then upload.'+(have_.length?" Already loaded: "+have_.join(", ")+".":"")+'</div><input type="file" id="sf" accept=".json" multiple style="width:100%"><br><br><button id="sb" style="width:100%;background:var(--acc);color:#fff;border-color:var(--acc);padding:9px">Upload files</button><div id="sm" class="note" style="display:none"></div></div>';
 document.querySelector("#sb").onclick=async()=>{const fs=[...document.querySelector("#sf").files],m=document.querySelector("#sm");m.style.display="block";if(!fs.length){m.textContent="Choose the files first.";return}
  const names={"data.json":"data","daily.json":"daily","purchases.json":"purchases"};const ok=[],bad=[];
  for(const f of fs){const k=names[f.name.toLowerCase()];if(!k){bad.push(f.name+" (unknown file)");continue}try{const r=await sb.from("report_data").upsert({key:k,payload:JSON.parse(await f.text()),updated_at:new Date().toISOString()});if(r.error)bad.push(f.name+": "+r.error.message);else ok.push(f.name)}catch(e){bad.push(f.name+": "+e.message)}}
  m.textContent=(ok.length?"Uploaded: "+ok.join(", ")+". ":"")+(bad.length?"Problems: "+bad.join("; "):"Reloading…");if(!bad.length)setTimeout(()=>location.reload(),1200)}
}
async function load(){
 const {data:{user}}=await sb.auth.getUser(); if(!user){showLogin();return}
 const {data:me,error}=await sb.from("profiles").select("*").eq("id",user.id).single();
 if(error||!me||!me.active){await sb.auth.signOut();showLogin("Your access has been removed or is not set up. Contact the Finance Department.");return}
 if(me.must_change){window.__ME=me;showChange();return}
 const keys=["data","daily","purchases"],out={};
 const r=await sb.from("report_data").select("key,payload").in("key",keys);
 if(r.error){showLogin("Could not load report data: "+r.error.message);return}
 if(!r.data||r.data.length<3){if(me.is_admin){showSetup(r.data||[]);return}showLogin("The report data has not been loaded yet. Please contact the Finance Department.");return}
 r.data.forEach(x=>out[x.key]=x.payload);
 window.__DATA=out;window.__SB=sb;window.__ME=me;L.style.display="none";A.style.display="block";
 if(!started){started=true;const s=document.createElement("script");s.src="app.js?v="+Date.now();document.body.appendChild(s)}
}
$("#lf").onsubmit=async e=>{e.preventDefault();const b=$("#lb");b.disabled=true;
 try{
 if(mode=="in"){try{localStorage.setItem("tbk_rm",$("#lrm").checked?"1":"0")}catch(e){}const {error}=await sb.auth.signInWithPassword({email:$("#le").value.trim().toLowerCase(),password:$("#lp").value});if(error)msg("Wrong email or password.",true);else{$("#lp").value="";await load()}}
 else{const a=$("#ln1").value,c=$("#ln2").value;if(a.length<8)msg("Use at least 8 characters.",true);else if(a=="123456"||a!=c)msg(a=="123456"?"Choose a different password.":"The two passwords do not match.",true);
  else{const {error}=await sb.auth.updateUser({password:a});const same=error&&/different from the old/i.test(error.message);if(error&&!same)msg(error.message,true);else{const r=await sb.rpc("mark_password_changed");if(r.error)msg("Password saved, but could not finish setup: "+r.error.message,true);else{$("#ln1").value=$("#ln2").value="";await load()}}}}
 }finally{b.disabled=false}};
$("#lfg").onclick=e=>{e.preventDefault();msg("To reset your password, contact the Finance Department (m.salah@idex.sa). Your password will be set to a temporary one and you will choose a new password at your next sign-in.")};
$("#lback").onclick=async e=>{e.preventDefault();await sb.auth.signOut();location.reload()};
$("#so").onclick=async()=>{await sb.auth.signOut();location.reload()};
load();
})();
