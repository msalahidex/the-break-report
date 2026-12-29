(function(){
const $=s=>document.querySelector(s);
const sb=window.supabase.createClient(window.SB_URL,window.SB_KEY);
const L=$("#login"),A=$("#app"),msg=(t,bad)=>{const m=$("#lm");m.style.display=t?"block":"none";m.textContent=t||"";m.style.borderLeftColor=bad?"#c0392b":"#bb8257"};
let mode="in",started=false;
function showLogin(m){A.style.display="none";L.style.display="flex";mode="in";$("#lt").textContent="Sign in";$("#lpl").style.display="block";$("#le").parentElement.style.display="block";$("#lnw").style.display="none";$("#lb").textContent="Sign in";$("#lp").required=true;msg(m||"",!!m)}
function showChange(){L.style.display="flex";A.style.display="none";mode="chg";$("#lt").textContent="Set your own password";$("#lpl").style.display="none";$("#lp").required=false;$("#le").parentElement.style.display="none";$("#lnw").style.display="block";$("#lb").textContent="Save password and continue";msg("This is your first sign-in. Please choose a new password.")}
async function load(){
 const {data:{user}}=await sb.auth.getUser(); if(!user){showLogin();return}
 const {data:me,error}=await sb.from("profiles").select("*").eq("id",user.id).single();
 if(error||!me||!me.active){await sb.auth.signOut();showLogin("Your access has been removed or is not set up. Contact the Finance Department.");return}
 if(me.must_change){window.__ME=me;showChange();return}
 const keys=["data","daily","purchases"],out={};
 const r=await sb.from("report_data").select("key,payload").in("key",keys);
 if(r.error||!r.data||r.data.length<3){showLogin("Could not load report data: "+(r.error?r.error.message:"missing data"));return}
 r.data.forEach(x=>out[x.key]=x.payload);
 window.__DATA=out;window.__SB=sb;window.__ME=me;L.style.display="none";A.style.display="block";
 if(!started){started=true;const s=document.createElement("script");s.src="app.js?v="+Date.now();document.body.appendChild(s)}
}
$("#lf").onsubmit=async e=>{e.preventDefault();const b=$("#lb");b.disabled=true;
 try{
 if(mode=="in"){const {error}=await sb.auth.signInWithPassword({email:$("#le").value.trim().toLowerCase(),password:$("#lp").value});if(error)msg("Wrong email or password.",true);else{$("#lp").value="";await load()}}
 else{const a=$("#ln1").value,c=$("#ln2").value;if(a.length<8)msg("Use at least 8 characters.",true);else if(a=="123456"||a!=c)msg(a=="123456"?"Choose a different password.":"The two passwords do not match.",true);
  else{const {error}=await sb.auth.updateUser({password:a});if(error)msg(error.message,true);else{await sb.rpc("mark_password_changed");$("#ln1").value=$("#ln2").value="";await load()}}}
 }finally{b.disabled=false}};
$("#so").onclick=async()=>{await sb.auth.signOut();location.reload()};
load();
})();
