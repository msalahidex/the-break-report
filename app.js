(async function(){
const D=window.__DATA.data,DY=window.__DATA.daily,PU=window.__DATA.purchases,SB=window.__SB,ME=window.__ME;let dsel=DY.asof;
const M=D.months,N=M.length,$=s=>document.querySelector(s);
const f0=v=>v==null||isNaN(v)?"–":Math.round(v).toLocaleString("en-US");
const fn=v=>{if(v==null||isNaN(v))return"–";const r=Math.round(v);return r<0?"("+Math.abs(r).toLocaleString("en-US")+")":r.toLocaleString("en-US")};
const pc=v=>v==null||!isFinite(v)?"–":Math.round(v*100)+"%";
const cls=v=>v>=0?"pos":"neg";
const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const col=i=>css("--c"+(i+1));
Chart.defaults.font.family="system-ui,sans-serif";Chart.defaults.color=css("--mut");Chart.defaults.maintainAspectRatio=false;
const lbl={id:"lbl",afterDatasetsDraw(ch,_a,o){if(!o||!o.fmt)return;const x=ch.ctx;x.save();x.font="600 11px system-ui,sans-serif";ch.data.datasets.forEach((ds,di)=>{const m=ch.getDatasetMeta(di);if(m.hidden)return;m.data.forEach((el,i)=>{const v=ds.data[i];const s=o.fmt(di,i,v);if(!s)return;const p=el.tooltipPosition();if(el.circumference!==undefined){x.fillStyle="#fff";x.textAlign="center";x.textBaseline="middle";x.fillText(s,p.x,p.y)}else{x.fillStyle=css("--ink");if(ch.options.indexAxis=="y"){x.textAlign=v>=0?"left":"right";x.textBaseline="middle";x.fillText(s,el.x+(v>=0?5:-5),el.y)}else{x.textAlign="center";x.textBaseline=v>=0?"bottom":"top";x.fillText(s,el.x,el.y+(v>=0?-3:3))}}})});x.restore()}};
Chart.register(lbl);
const tip=f=>({tooltip:{callbacks:{afterBody:f}}});
const charts={};function mk(id,cfg){if(charts[id])charts[id].destroy();const el=document.getElementById(id);if(!el)return;charts[id]=new Chart(el,cfg)}
$("#asof").textContent="Actuals to "+M[N-1]+" · SAR excl. VAT · updated "+D.updated;
// ---- P&L model
const L=D.lines;const sum=(f,i)=>L.filter(f).reduce((a,l)=>a+l.v[i],0);
const rev=i=>sum(l=>l.t=="Revenue",i),cogs=i=>sum(l=>l.cat=="Cost of Sales",i),dep=i=>sum(l=>l.cat=="Depreciation",i);
const cat=(c,i)=>sum(l=>l.cat==c,i);
const opexCats=[...new Set(L.filter(l=>!["Revenue","Cost of Sales","Depreciation"].includes(l.cat)).map(l=>l.cat))];
const gp=i=>rev(i)-cogs(i),ebitda=i=>gp(i)-opexCats.reduce((a,c)=>a+cat(c,i),0),np=i=>ebitda(i)-dep(i);
const range=(a,b)=>Array.from({length:b-a+1},(_,k)=>a+k);
const ytd=(fn_,y)=>range(y==26?12:0,y==26?N-1:N-13).reduce((a,i)=>a+fn_(i),0);
// ---- tabs
const tabs=[["ov","Overview"],["dy","Daily Sales"],["sa","Sales"],["me","Menu Engineering"],["pu","Purchases"],["pl","P&L"],["fc","Forecast & Breakeven"],...(ME.is_admin?[["st","Settings"]]:[])];
$("#tabs").innerHTML=tabs.map(t=>`<button data-t="${t[0]}">${t[1]}</button>`).join("");
function show(t){document.querySelectorAll("nav button").forEach(b=>b.classList.toggle("on",b.dataset.t==t));document.querySelectorAll("section").forEach(s=>s.classList.toggle("on",s.id=="s-"+t));history.replaceState(null,"","#"+t);render(t)}
{const br=document.querySelector("header .brand");if(br){br.style.cursor="pointer";br.title="Home";br.onclick=()=>show("ov")}}
$("#tabs").onclick=e=>{if(e.target.dataset.t)show(e.target.dataset.t)};
const gm=$("#gm");gm.innerHTML=M.map((m,i)=>`<option value="${i}">${m}</option>`).join("");gm.value=N-1;
gm.onchange=()=>render(current);const gv=$("#gv");gv.onchange=()=>render(current);const single=()=>gv.value=="m";
let current="ov";
const ys=i=>i<12?0:12;const ytdTo=(f_,i)=>range(ys(i),i).reduce((a,k)=>a+f_(k),0);const ytdLY=(f_,i)=>i>=12?range(ys(i)-12,i-12).reduce((a,k)=>a+f_(k),0):null;
function render(t){current=t;({ov,pl,sa,me,fc,dy,pu,st})[t]();document.querySelectorAll("header>div:last-child>label").forEach(l=>l.style.display=(t=="dy"||t=="pu"||t=="st")?"none":"")}
const kpi=(t,v,d)=>`<div class="card kpi"><h3>${t}</h3><div class="v">${v}</div><div class="d">${d}</div></div>`;
const delta=(a,b,inv)=>{if(b==null||b==0)return"";const x=(a-b)/Math.abs(b);return `<span class="${(inv?x<=0:x>=0)?"pos":"neg"}">${x>=0?"▲":"▼"} ${Math.abs(Math.round(x*100))}%</span>`};

// ---- Daily sales
const fd=s=>new Date(s+"T00:00:00").toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"short",year:"numeric"});
const addD=(s,n)=>{const x=new Date(s+"T00:00:00Z");x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
function dy(){const e=DY.days[dsel],c=e&&DY.days[e.cmp];const S=$("#s-dy");
const ctl=`<div class="ctl"><button id="dp">◀ Previous day</button><label>Day <input type="date" id="dd" min="2026-01-01" max="${DY.asof}" value="${dsel}"></label><button id="dn">Next day ▶</button><button id="dl">Latest (${DY.asof})</button></div>`;
const wire=()=>{$("#dd").onchange=ev=>{if(ev.target.value){dsel=ev.target.value<"2026-01-01"?"2026-01-01":ev.target.value>DY.asof?DY.asof:ev.target.value;dy()}};$("#dp").onclick=()=>{if(dsel>"2026-01-01"){dsel=addD(dsel,-1);dy()}};$("#dn").onclick=()=>{if(dsel<DY.asof){dsel=addD(dsel,1);dy()}};$("#dl").onclick=()=>{dsel=DY.asof;dy()}};
if(!e){S.innerHTML=ctl+`<div class="note">No sales were recorded in Foodics for ${fd(dsel)} (no trading day).</div>`;wire();return}
const cmpTxt=c?`${fd(e.cmp)} (ISO week ${e.fb?52:e.wk}${e.fb?"; 2025 has no week "+e.wk+", so the last week is used":""})`:`${fd(e.cmp)} — no sales recorded`;
const avg=x=>x&&x.o?x.n/x.o:null;
const k=(t,v,cv,inv,fmt)=>kpi(t,fmt(v),c?`${fmt(cv)} last year ${delta(v,cv,inv)}`:"No comparison day");
const vq=e.vq;
S.innerHTML=ctl+`<div class="note"><b>${fd(dsel)}</b> · ISO week ${e.wk} · compared with <b>${cmpTxt}</b>. Sales are net of VAT in SAR.</div>
<div class="row k4">${k("Net sales",e.n,c&&c.n,false,f0)}${k("Orders",e.o,c&&c.o,false,f0)}${k("Avg. per order",avg(e),avg(c),false,f0)}${k("Discounts",e.di,c&&c.di,true,f0)}</div>
<div class="row k4">${kpi("Discount rate",pc(e.di/(e.n+e.di||1)),c?"Last year: "+pc(c.di/(c.n+c.di||1)):"")}${kpi("Void transactions",f0(vq)+" items / SAR "+f0(e.va),c?"Last year: "+f0(c.vq)+" items / SAR "+f0(c.va):"")}${kpi("Guests",f0(e.g),c?"Last year: "+f0(c.g)+" "+delta(e.g,c.g):"")}${kpi("Net sales incl. VAT",f0(e.n+e.t),c?"Last year: "+f0(c.n+c.t):"")}</div>
<div class="row g2"><div class="card"><h3>Sales channels — order type</h3><table><tr><th>Type</th><th>Net sales</th><th>Share</th><th>Orders</th><th>Last year</th><th>Change</th></tr>${["Dine In","Pick Up","Delivery","Drive Thru"].filter(x=>e.ot[x]||(c&&c.ot[x])).map(x=>{const a=(e.ot[x]||[0,0]),b=c&&c.ot[x]?c.ot[x]:[0,0];return `<tr><td>${x}</td><td>${f0(a[0])}</td><td>${pc(a[0]/(e.n||1))}</td><td>${a[1]}</td><td>${c?f0(b[0]):"–"}</td><td>${c?delta(a[0],b[0])||"–":"–"}</td></tr>`}).join("")}<tr class="tot"><td>Total</td><td>${f0(e.n)}</td><td>100%</td><td>${e.o}</td><td>${c?f0(c.n):"–"}</td><td>${c?delta(e.n,c.n)||"–":"–"}</td></tr></table></div>
<div class="card"><h3>Payment channels (incl. VAT)</h3>${(()=>{const P=Object.entries(e.pay||{}).sort((a,b)=>b[1][0]-a[1][0]),tp=P.reduce((a,x)=>a+x[1][0],0);return `<table><tr><th>Method</th><th>Amount</th><th>Share</th><th>Txns</th></tr>${P.map(x=>`<tr><td>${x[0]}</td><td>${f0(x[1][0])}</td><td>${pc(x[1][0]/(tp||1))}</td><td>${x[1][1]}</td></tr>`).join("")}<tr class="tot"><td>Total</td><td>${f0(tp)}</td><td>100%</td><td>${P.reduce((a,x)=>a+x[1][1],0)}</td></tr></table>`})()}</div></div>
<div class="row g2"><div class="card"><h3>Best 10 items (by net sales)</h3><table class="tl"><tr><th>#</th><th>Item</th><th>Qty</th><th>Net sales</th><th>Share</th></tr>${(e.top||[]).map((x,i)=>`<tr><td>${i+1}</td><td dir="auto">${x[0]}</td><td>${f0(x[1])}</td><td>${f0(x[2])}</td><td>${pc(x[2]/(e.n||1))}</td></tr>`).join("")}</table></div>
<div class="card"><h3>Last 30 days — net sales</h3><div class="cv"><canvas id="d1"></canvas></div></div></div>
<div class="card"><h3>Void transactions — ${fd(dsel)}</h3>${(e.vl&&e.vl.length)?`<table class="tl"><tr><th>Time</th><th>Item</th><th>Qty</th><th>Amount (incl. VAT)</th><th>Reason</th></tr>${e.vl.map(v=>`<tr><td>${v[4]}</td><td dir="auto">${v[0]}</td><td>${v[1]}</td><td>${f0(v[2])}</td><td>${v[3]}</td></tr>`).join("")}</table>`:`<div class="d" style="color:var(--mut)">No voided items on this day.</div>`}</div>`;
wire();
const ds=Array.from({length:30},(_,i)=>addD(dsel,i-29)).filter(x=>x>="2026-01-01");
mk("d1",{type:"bar",data:{labels:ds.map(x=>x.slice(5)),datasets:[{data:ds.map(x=>DY.days[x]?DY.days[x].n:0),backgroundColor:ds.map(x=>x==dsel?col(1):col(0))}]},options:{plugins:{legend:{display:false},...tip(it=>{const tot=ds.reduce((s,x)=>s+(DY.days[x]?DY.days[x].n:0),0);return "Share of 30-day sales: "+pc((DY.days[ds[it[0].dataIndex]]||{n:0}).n/(tot||1))})}}})}

// ---- Purchases
const pu_state={m:"all",s:"all",q:"",n:60};
const POL={};PU.lines.forEach(l=>(POL[l[0]]=POL[l[0]]||[]).push(l));
const puM=[...new Set(PU.pos.map(p=>p[0].slice(0,7)))].sort();
const puMn=m=>["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][+m.slice(5)-1]+"-"+m.slice(2,4);
const f2=v=>v==null||isNaN(v)?"–":(Math.round(v*100)/100).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
function pu(){const S=$("#s-pu");const sup=[...new Set(PU.pos.map(p=>p[2]))].sort();
const q=pu_state.q.trim().toLowerCase();
const ok=p=>(pu_state.m=="all"||p[0].startsWith(pu_state.m))&&(pu_state.s=="all"||p[2]==pu_state.s)&&(!q||p[1].toLowerCase().includes(q)||p[2].toLowerCase().includes(q)||(POL[p[1]]||[]).some(l=>l[1].toLowerCase().includes(q)));
const F=PU.pos.filter(ok),A=F.filter(p=>p[3]!="Declined");const tot=A.reduce((a,p)=>a+p[4],0);
const nl=A.reduce((a,p)=>a+(POL[p[1]]||[]).length,0);
const bySup={};A.forEach(p=>bySup[p[2]]=(bySup[p[2]]||0)+p[4]);const topS=Object.entries(bySup).sort((a,b)=>b[1]-a[1]).slice(0,10);
const byM={};PU.pos.filter(p=>p[3]!="Declined"&&(pu_state.s=="all"||p[2]==pu_state.s)).forEach(p=>{const m=p[0].slice(0,7);byM[m]=(byM[m]||0)+p[4]});const allM=Object.values(byM).reduce((a,b)=>a+b,0);
S.innerHTML=`<div class="ctl"><label>Month <select id="pm"><option value="all">All months</option>${puM.map(m=>`<option value="${m}">${puMn(m)}</option>`).join("")}</select></label><label>Supplier <select id="ps"><option value="all">All suppliers</option>${sup.map(s=>`<option>${s}</option>`).join("")}</select></label><label>Search <input id="pq" placeholder="Item, supplier or PO no." value="${pu_state.q.replace(/"/g,"&quot;")}"></label></div>
<div class="row k4">${kpi("Total purchases",f0(tot),"SAR, as recorded on purchase orders")}${kpi("Purchase orders",f0(A.length),F.length-A.length?F.length-A.length+" declined (excluded)":"")}${kpi("Item lines",f0(nl),"")}${kpi("Suppliers",f0(Object.keys(bySup).length),"")}</div>
<div class="row g2"><div class="card"><h3>Purchases by month (amount · % of total)</h3><div class="cv"><canvas id="pc1"></canvas></div></div><div class="card"><h3>Top 10 suppliers in selection (amount · % of selection)</h3><div class="cv"><canvas id="pc2"></canvas></div></div></div>
<div class="card"><h3>Purchase transactions</h3><div class="scroll" style="max-height:640px"><table class="pt"><tr><th>Date</th><th>PO</th><th>Supplier / item</th><th>Unit</th><th>Quantity</th><th>Price per unit</th><th>Total cost</th></tr>${F.slice(0,pu_state.n).map(p=>`<tr class="sub" style="background:rgba(187,130,87,.12)"><td>${p[0]}</td><td>${p[1]}</td><td dir="auto" style="text-align:left">${p[2]} ${p[3]=="Closed"?"":`<span class="tag" style="background:var(--c2)">${p[3]}</span>`}</td><td></td><td></td><td></td><td>${f0(p[4])}</td></tr>`+(POL[p[1]]||[]).map(l=>`<tr><td></td><td></td><td dir="auto" style="text-align:left;padding-left:22px">${l[1]}</td><td>${l[2]}</td><td>${(Math.round(l[3]*100)/100).toLocaleString("en-US")}</td><td>${f2(l[4])}</td><td>${f0(l[5])}</td></tr>`).join("")).join("")}</table></div>${F.length>pu_state.n?`<div class="ctl" style="margin:10px 0 0"><button id="pmore">Show more (${F.length-pu_state.n} orders left)</button></div>`:""}<div class="note">Each grey-shaded row is a purchase order with its total cost; the rows under it are its items. Price per unit = line cost ÷ quantity (shown with 2 decimals). Costs follow the VAT note on each order in Foodics.</div></div>`;
$("#pm").value=pu_state.m;$("#ps").value=pu_state.s;
const re=()=>{pu_state.n=60;pu()};$("#pm").onchange=e=>{pu_state.m=e.target.value;re()};$("#ps").onchange=e=>{pu_state.s=e.target.value;re()};$("#pq").onchange=e=>{pu_state.q=e.target.value;re()};if($("#pmore"))$("#pmore").onclick=()=>{pu_state.n+=100;pu()};
const ml=Object.keys(byM).sort();
mk("pc1",{type:"bar",data:{labels:ml.map(puMn),datasets:[{data:ml.map(m=>byM[m]),backgroundColor:ml.map(m=>pu_state.m=="all"||pu_state.m==m?col(1):col(3))}]},options:{layout:{padding:{top:16}},plugins:{legend:{display:false},lbl:{fmt:(d,k,v)=>pc(v/(allM||1))}}}});
mk("pc2",{type:"bar",data:{labels:topS.map(x=>x[0]),datasets:[{data:topS.map(x=>x[1]),backgroundColor:col(0)}]},options:{indexAxis:"y",layout:{padding:{right:120}},plugins:{legend:{display:false},lbl:{fmt:(d,k,v)=>f0(v)+" · "+pc(v/(tot||1))}}}})}

// ---- Settings (admin only)
async function st(){const S=$("#s-st");S.innerHTML='<div class="card">Loading users…</div>';
const {data,error}=await SB.from("profiles").select("*").order("created_at");
if(error){S.innerHTML='<div class="note">Could not load users: '+error.message+'</div>';return}
S.innerHTML=`<div class="card"><h3>User access</h3><table class="us"><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Password</th><th></th></tr>${data.map(u=>`<tr><td>${u.full_name||""}${u.is_admin?' <span class="tag" style="background:var(--c2)">Admin</span>':""}</td><td style="text-align:left">${u.email}</td><td style="text-align:left">${u.job_title||""}</td><td>${u.active?'<span class="pos">Active</span>':'<span class="neg">Access removed</span>'}</td><td>${u.must_change?"Temporary (not changed yet)":"Changed"}</td><td>${u.id==ME.id?"(you)":`<button data-u="${u.id}" data-a="${u.active?0:1}">${u.active?"Remove access":"Restore access"}</button> <button data-r="${u.email}">Reset password</button>`}</td></tr>`).join("")}</table>
<div class="note">Reset password sets the temporary password 123456 and forces the user to choose a new one at next sign-in. Removing access blocks that person from all report data immediately, even if they are signed in. New users are added in Supabase (Authentication > Users); see the setup guide.</div></div>`+`<div class="card" style="margin-top:14px"><h3>Update report data</h3><div class="ctl"><input type="file" id="upf" accept=".json" multiple><button id="upb">Upload selected files</button></div><div id="upm" class="note">Choose data.json, daily.json and/or purchases.json. Each file replaces the matching data set for everyone immediately.</div></div>`;
S.querySelectorAll("button[data-r]").forEach(b=>b.onclick=async()=>{if(!confirm("Reset the password of "+b.dataset.r+" to the temporary password 123456? They must choose a new one at next sign-in."))return;b.disabled=true;const r=await SB.rpc("admin_reset_password",{p_email:b.dataset.r});if(r.error)alert(r.error.message);else alert("Done. Temporary password is 123456 until the user changes it.");st()});
S.querySelectorAll("button[data-u]").forEach(b=>b.onclick=async()=>{const on=b.dataset.a=="1";if(!on&&!confirm("Remove this user's access?"))return;b.disabled=true;const r=await SB.from("profiles").update({active:on}).eq("id",b.dataset.u);if(r.error)alert(r.error.message);st()});
const ub=$("#upb");if(ub)ub.onclick=async()=>{const fs=[...$("#upf").files],m=$("#upm");if(!fs.length){m.textContent="Choose at least one file first.";return}ub.disabled=true;const names={"data.json":"data","daily.json":"daily","purchases.json":"purchases"};let ok=[],bad=[];for(const f of fs){const k=names[f.name.toLowerCase()];if(!k){bad.push(f.name+" (unknown name)");continue}try{const p=JSON.parse(await f.text());const r=await SB.from("report_data").upsert({key:k,payload:p,updated_at:new Date().toISOString()});if(r.error)bad.push(f.name+": "+r.error.message);else ok.push(f.name)}catch(e){bad.push(f.name+": "+e.message)}}m.textContent=(ok.length?"Uploaded: "+ok.join(", ")+". Reload the page to see the new data. ":"")+(bad.length?"Problems: "+bad.join("; "):"");ub.disabled=false};
}
// ---- Overview
function ov(){const i=+gm.value,p=i-1,y=i-12;const metric=(fn_,t,inv)=>kpi(t,fn(fn_(i)),`vs prev. month ${delta(fn_(i),p>=0?fn_(p):null,inv)} · vs ${y>=0?M[y]:"–"} ${y>=0?delta(fn_(i),fn_(y),inv):""}`);
$("#s-ov").innerHTML=`<div class="row k4">${metric(rev,"Revenue (P&L)")}${metric(gp,"Gross profit")}${metric(ebitda,"EBITDA")}${metric(np,"Net profit / (loss)")}</div>
<div class="row k4">${kpi("Gross margin",pc(gp(i)/rev(i)),"Revenue less cost of sales")}${kpi("Cost of sales %",pc(cogs(i)/rev(i)),"of revenue")}${kpi("YTD revenue "+M[i],f0(ytdTo(rev,i)),ytdLY(rev,i)==null?"No prior-year comparison":"Same period last year: "+f0(ytdLY(rev,i))+" "+delta(ytdTo(rev,i),ytdLY(rev,i)))}${kpi("YTD net result "+M[i],fn(ytdTo(np,i)),ytdLY(np,i)==null?"No prior-year comparison":"Same period last year: "+fn(ytdLY(np,i)))}</div>
<div class="row g2"><div class="card"><h3>${single()?"Where the revenue went — "+M[i]+" (amount · % of revenue)":"Revenue and net profit by month"}</h3><div class="cv"><canvas id="c1"></canvas></div></div>
<div class="card"><h3>${single()?M[i]+" vs previous month vs same month last year (labels = % of revenue)":"Revenue vs same month last year"}</h3><div class="cv"><canvas id="c2"></canvas></div></div></div>`;
if(single()){const items=[["Cost of sales",cogs(i)],...opexCats.map(c=>[c,cat(c,i)]),["Depreciation",dep(i)]];mk("c1",{type:"bar",data:{labels:items.map(x=>x[0]),datasets:[{label:"SAR",data:items.map(x=>x[1]),backgroundColor:col(1)}]},options:{indexAxis:"y",layout:{padding:{right:110}},plugins:{legend:{display:false},lbl:{fmt:(d,k,v)=>f0(v)+" · "+pc(v/rev(i))}}}});const ks=[["Revenue",rev],["Gross profit",gp],["EBITDA",ebitda],["Net result",np]];const dm=[[M[i],i,0],["Prev. month",i-1,2],["Same month LY",i-12,4]].filter(d=>d[1]>=0);const mi=dm.map(d=>d[1]);const ds=dm.map(d=>({label:d[0]+(d[0]==M[i]?"":" ("+M[d[1]]+")"),data:ks.map(k=>k[1](d[1])),backgroundColor:col(d[2])}));mk("c2",{type:"bar",data:{labels:ks.map(k=>k[0]),datasets:ds},options:{layout:{padding:{top:16}},plugins:{lbl:{fmt:(d,k,v)=>pc(v/rev(mi[d]))}}}});return}
mk("c1",{type:"bar",data:{labels:M,datasets:[{label:"Revenue",data:M.map((_,k)=>rev(k)),backgroundColor:col(0)},{type:"line",label:"Net profit",data:M.map((_,k)=>np(k)),borderColor:col(1),backgroundColor:col(1),tension:.25}]},options:{plugins:tip(it=>{const k=it[0].dataIndex;return "Net margin: "+pc(np(k)/rev(k))})}});
mk("c2",{type:"bar",data:{labels:M.slice(12),datasets:[{label:"2025",data:range(0,N-13).map(rev),backgroundColor:col(4)},{label:"2026",data:range(12,N-1).map(rev),backgroundColor:col(0)}]},options:{plugins:tip(it=>{const k=it[0].dataIndex;return "Change vs 2025: "+pc(rev(12+k)/rev(k)-1)})}})}
// ---- P&L
function pl(){const i0=+gm.value;const S1=single();const idx=S1?[i0,i0-1,i0-12].filter(x=>x>=0):range(12,N-1);const rows=[];const R=(lab,fn_,cls_)=>rows.push({lab,fn_,cls_});
R("Revenue",rev,"sub");R("Cost of sales",cogs);R("Gross profit",gp,"tot");opexCats.forEach(c=>R(c,i=>cat(c,i)));R("EBITDA",ebitda,"tot");R("Depreciation (non-cash)",dep);R("Net profit / (loss)",np,"tot");
const yA=r=>S1?ytdTo(r,i0):ytd(r,26),yB=r=>S1?ytdLY(r,i0):ytd(r,25);const h=`<tr><th>SAR</th>${idx.map(i=>`<th>${M[i]}</th>`).join("")}${S1&&idx.length>1?"<th>Δ vs prev.</th>":""}<th>YTD ${M[S1?i0:N-1]}</th><th>YTD prior yr</th><th>Change</th></tr>`;
const b=rows.map(r=>{const a=yA(r.fn_),c=yB(r.fn_);return `<tr class="${r.cls_||""}"><td>${r.lab}</td>${idx.map(i=>`<td>${fn(r.fn_(i))}</td>`).join("")}${S1&&idx.length>1?`<td>${fn(r.fn_(idx[0])-r.fn_(idx[1]))}</td>`:""}<td>${fn(a)}</td><td>${c==null?"–":fn(c)}</td><td>${c==null?"–":fn(a-c)}</td></tr>`}).join("");
const det=[...new Set(L.map(l=>l.cat))].map(c=>`<option>${c}</option>`).join("");
$("#s-pl").innerHTML=`<div class="card"><h3>Summary P&L — ${S1?M[i0]+" with comparisons":"2026 by month"}, YTD vs same period last year</h3><div class="scroll"><table>${h}${b}</table></div></div>
<div class="card" style="margin-top:14px"><h3>Line detail</h3><div class="ctl"><select id="plc"><option value="">All categories</option>${det}</select></div><div class="scroll"><table id="pld"></table></div></div>`;
const draw=()=>{const c=$("#plc").value;$("#pld").innerHTML=`<tr><th>Line</th><th>Category</th><th>Type</th>${idx.map(i=>`<th>${M[i]}</th>`).join("")}<th>YTD</th></tr>`+L.filter(l=>!c||l.cat==c).map(l=>`<tr><td>${l.n}</td><td>${l.cat}</td><td>${l.t}</td>${idx.map(i=>`<td>${fn(l.v[i])}</td>`).join("")}<td>${S1?fn(ytdTo(k=>l.v[k],i0)):fn(idx.reduce((a,i)=>a+l.v[i],0))}</td></tr>`).join("")};$("#plc").onchange=draw;draw()}
// ---- Sales
function sa(){const i=+gm.value;const ivo=D.ivo,pay=D.pay;const ci=M[i].split("-");
const cats=D.cats.filter(c=>c.v[i]>0).sort((a,b)=>b.v[i]-a.v[i]).slice(0,12);
const ot=D.ordertype.slice(1,4);
$("#s-sa").innerHTML=`<div class="note">Foodics section sales exclude Pick Up orders (no dining section), and payment groups exclude Bank transfer receipts — both are partial views for mix analysis, not total revenue. Total revenue is the P&L line.</div>
<div class="row g2"><div class="card"><h3>${single()?"Indoor vs outdoor — "+M[i]:"Indoor vs outdoor — net sales by month"}</h3><div class="cv"><canvas id="s1"></canvas></div></div>
<div class="card"><h3>${single()?"Sales by payment group — "+M[i]:"Sales by payment group (excl. VAT)"}</h3><div class="cv"><canvas id="s2"></canvas></div></div></div>
<div class="row g2"><div class="card"><h3>Top categories — ${M[i]} (amount · % of all category sales)</h3><div class="cv tall"><canvas id="s3"></canvas></div></div>
<div class="card"><h3>Order type — Jan-25 to ${M[N-1]}</h3><table><tr><th>Type</th><th>Net sales</th><th>Share</th><th>Orders</th><th>Avg order</th></tr>${ot.map((r,k)=>`<tr class="${k==2?"tot":""}"><td>${r[0]}</td><td>${f0(r[1])}</td><td>${pc(r[2])}</td><td>${f0(r[3])}</td><td>${f0(r[5])}</td></tr>`).join("")}</table>
<h3 style="margin-top:16px">Average net sales per day by weekday</h3><table><tr><th>Weekday</th><th>Indoors</th><th>Outdoor</th><th>Total</th></tr>${D.weekday.slice(1).map(r=>`<tr><td>${r[0]}</td><td>${f0(r[1])}</td><td>${f0(r[2])}</td><td>${f0(r[3])}</td></tr>`).join("")}</table></div></div>`;
const pg=["Cards","Cash","Aggregators","Other"];
if(single()){mk("s1",{type:"doughnut",data:{labels:["Indoors","Outdoor"],datasets:[{data:ivo[i],backgroundColor:[col(0),col(1)]}]},options:{plugins:{lbl:{fmt:(d,k,v)=>pc(v/(ivo[i][0]+ivo[i][1]))}}}});mk("s2",{type:"doughnut",data:{labels:pg,datasets:[{data:pay[i],backgroundColor:[col(0),col(1),col(2),col(4)]}]},options:{plugins:{lbl:{fmt:(d,k,v)=>v/(pay[i].reduce((a,b)=>a+b,0)||1)>=.04?pc(v/pay[i].reduce((a,b)=>a+b,0)):""}}}})}
else{mk("s1",{type:"bar",data:{labels:M,datasets:[{label:"Indoors",data:ivo.map(r=>r[0]),backgroundColor:col(0)},{label:"Outdoor",data:ivo.map(r=>r[1]),backgroundColor:col(1)}]},options:{scales:{x:{stacked:true},y:{stacked:true}},plugins:tip(it=>{const k=it[0].dataIndex;return "Share: "+pc(ivo[k][it[0].datasetIndex]/(ivo[k][0]+ivo[k][1]))})}});
mk("s2",{type:"bar",data:{labels:M,datasets:pg.map((g,k)=>({label:g,data:pay.map(r=>r[k]),backgroundColor:col(k)}))},options:{scales:{x:{stacked:true},y:{stacked:true}},plugins:tip(it=>{const k=it[0].dataIndex;return "Share: "+pc(pay[k][it[0].datasetIndex]/(pay[k].reduce((a,b)=>a+b,0)||1))})}})}
mk("s3",{type:"bar",data:{labels:cats.map(c=>c.n),datasets:[{data:cats.map(c=>c.v[i]),backgroundColor:col(2)}]},options:{indexAxis:"y",layout:{padding:{right:110}},plugins:{legend:{display:false},lbl:{fmt:(d,k,v)=>f0(v)+" · "+pc(v/(D.cats.reduce((a,c)=>a+Math.max(0,c.v[i]),0)||1))}}}})}
// ---- Menu engineering
const MM={group:"Food",basis:"Foodics",thr:.7};
function me(){const mk_=2026+"-"+String(((+gm.value)%12)+1).padStart(2,"0");const yr=2025+Math.floor(+gm.value/12);const key=yr+"-"+String(((+gm.value)%12)+1).padStart(2,"0");
const all=D.menu.filter(r=>r[0]==key);const months=[...new Set(D.menu.map(r=>r[0]))];
if(!all.length){$("#s-me").innerHTML=`<div class="card">No menu data loaded for ${M[+gm.value]}. Menu data is available for: ${months.join(", ")}. Pick one of those months in the selector above.</div>`;return}
const totCost=all.reduce((a,r)=>a+r[6],0);const pcogs=cogs(+gm.value);const factor=MM.basis=="PL"?pcogs/totCost:1;
const it=all.filter(r=>r[1]==MM.group).map(r=>({n:r[2],c:r[3],u:r[4],s:r[5],cost:r[6]*factor}));it.forEach(x=>{x.p=x.s-x.cost;x.ppu=x.p/x.u});
const U=it.reduce((a,x)=>a+x.u,0),P=it.reduce((a,x)=>a+x.p,0);const popLine=MM.thr*U/it.length,profLine=P/U;
it.forEach(x=>x.k=x.u>=popLine?(x.ppu>=profLine?"Star":"Workhorse"):(x.ppu>=profLine?"Puzzle":"Dog"));
const K=["Star","Workhorse","Puzzle","Dog"],desc={Star:"Popular, high profit per unit",Workhorse:"Popular, low profit per unit",Puzzle:"Not popular, high profit per unit",Dog:"Not popular, low profit per unit"};
const sm=K.map(k=>{const g=it.filter(x=>x.k==k);return{k,n:g.length,u:g.reduce((a,x)=>a+x.u,0),s:g.reduce((a,x)=>a+x.s,0),p:g.reduce((a,x)=>a+x.p,0)}});
const tops=K.map(k=>`<div class="card"><h3>${k} — top 10 by profit</h3><table><tr><th>Item</th><th>Units</th><th>Profit/unit</th><th>Profit</th></tr>${it.filter(x=>x.k==k).sort((a,b)=>b.p-a.p).slice(0,10).map(x=>`<tr><td dir="auto">${x.n}</td><td>${f0(x.u)}</td><td>${x.ppu.toFixed(0)}</td><td>${f0(x.p)}</td></tr>`).join("")}</table></div>`).join("");
$("#s-me").innerHTML=`<div class="ctl"><label>Group <select id="mg"><option>Food</option><option>Drinks</option></select></label><label>Cost basis <select id="mb"><option value="Foodics">Foodics recipe cost</option><option value="PL">Adjusted to P&L cost of sales</option></select></label><label>Popularity threshold <input id="mt" type="number" min="10" max="100" step="5" value="${Math.round(MM.thr*100)}" style="width:64px"> %</label><span style="color:var(--mut)">Month: ${M[+gm.value]} (menu data loaded: ${months.join(", ")})</span></div>
<div class="note">Cost adjustment factor ${factor.toFixed(2)} — P&L cost of sales ${f0(pcogs)} vs Foodics recipe cost ${f0(totCost)} for the month. Zero-sales items are excluded. Popularity line ${popLine.toFixed(1)} units; profit-per-unit line SAR ${profLine.toFixed(1)}.</div>
<div class="row g2"><div class="card"><h3>${MM.group} — units sold vs profit per unit</h3><div class="cv tall"><canvas id="m1"></canvas></div></div>
<div class="card"><h3>Quadrant summary</h3><table><tr><th>Class</th><th>Items</th><th>Units</th><th>Sales</th><th>Profit</th><th>% profit</th></tr>${sm.map(r=>`<tr><td><span class="tag" style="background:${col(K.indexOf(r.k))}">${r.k}</span> ${desc[r.k]}</td><td>${r.n}</td><td>${f0(r.u)}</td><td>${f0(r.s)}</td><td>${f0(r.p)}</td><td>${pc(r.p/P)}</td></tr>`).join("")}<tr class="tot"><td>Total</td><td>${it.length}</td><td>${f0(U)}</td><td>${f0(it.reduce((a,x)=>a+x.s,0))}</td><td>${f0(P)}</td><td>100%</td></tr></table></div></div>
<div class="row g2">${tops}</div>`;
$("#mg").value=MM.group;$("#mb").value=MM.basis;
$("#mg").onchange=e=>{MM.group=e.target.value;me()};$("#mb").onchange=e=>{MM.basis=e.target.value;me()};$("#mt").onchange=e=>{MM.thr=Math.max(.1,Math.min(1,e.target.value/100));me()};
mk("m1",{type:"scatter",data:{datasets:K.map((k,j)=>({label:k,data:it.filter(x=>x.k==k).map(x=>({x:x.u,y:x.ppu,n:x.n})),backgroundColor:col(j),pointRadius:5}))},options:{scales:{x:{type:"logarithmic",title:{display:true,text:"Units sold (log)"}},y:{title:{display:true,text:"Profit per unit (SAR)"}}},plugins:{tooltip:{callbacks:{label:c=>`${c.raw.n}: ${f0(c.raw.x)} units, ${c.raw.y.toFixed(1)} SAR/unit`}}}}})}
// ---- Forecast & Breakeven
function fc(){const F=D.fc,B=D.be;const rows=Object.entries(F.rows);const hd=F.hdr;
const t1=`<tr><th>SAR</th>${hd.slice(1,5).map(h=>`<th>${h}</th>`).join("")}</tr>`+rows.map(([n,v])=>`<tr class="${/Net|Rev/.test(n)?"sub":""}"><td>${n}</td>${v.slice(0,4).map(x=>`<td>${fn(x)}</td>`).join("")}</tr>`).join("");
const mon=hd.slice(5,17);
$("#s-fc").innerHTML=`<div class="note">Assumptions: Dec-26 revenue growth vs Dec-25 ${pc(F.g26)} (YTD trend); 2027 revenue growth vs 2026 ${pc(F.g27)}; fixed cost escalation ${pc(F.fx)}. Forecast, not actuals.</div>
<div class="row g2"><div class="card"><h3>FY2026 outlook</h3><div class="scroll"><table>${t1}</table></div></div><div class="card"><h3>FY2027 forecast by month — revenue vs net result</h3><div class="cv"><canvas id="f1"></canvas></div></div></div>
<div class="row g2"><div class="card"><h3>Breakeven — monthly basis (${B.top[0][0]?"Jan–Nov 2026":""})</h3><table><tr><th>SAR per month</th><th>Amount</th><th>% revenue</th></tr>${B.top.map(r=>`<tr><td>${r[0]}</td><td>${fn(r[1])}</td><td>${pc(r[2])}</td></tr>`).join("")}</table>
<table style="margin-top:14px">${B.pt.map(r=>`<tr><td>${String(r[0]).replace('out of 21','out of 23')}</td><td>${typeof r[1]=="number"&&r[1]<1&&r[1]>0?pc(r[1]):fn(r[1])}</td></tr>`).join("")}</table></div>
<div class="card"><h3>Cost base per month by category</h3><table><tr><th>Category</th><th>Fixed</th><th>Variable</th><th>Total</th></tr>${B.cats.map((r,k)=>`<tr class="${k==7?"tot":""}"><td>${r[0]}</td><td>${fn(+r[1])}</td><td>${fn(+r[2])}</td><td>${fn(+r[3])}</td></tr>`).join("")}</table></div></div>`;
mk("f1",{type:"bar",data:{labels:mon,datasets:[{label:"Revenue",data:F.rows["Revenue"].slice(4,16),backgroundColor:col(0)},{type:"line",label:"Net profit / (loss)",data:F.rows["Net Profit / (Loss)"].slice(4,16),borderColor:col(1),backgroundColor:col(1)}]},options:{plugins:tip(it=>{const k=it[0].dataIndex;const r=F.rows["Revenue"][4+k],n=F.rows["Net Profit / (Loss)"][4+k];return r?"Net margin: "+pc(n/r):""})}})}
const h=(location.hash||"#ov").slice(1);show(tabs.some(t=>t[0]==h)?h:"ov");
})();
