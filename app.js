
const $=s=>document.querySelector(s);
const S0={scan:null,streak:0,last:'',xp:0,badges:{},checks:{},saved:[],rem:{am:'08:00',pm:'21:30',on:false},sun:0};
let S;try{S={...S0,...JSON.parse(localStorage.getItem('lumo')||'{}')}}catch(e){S={...S0}}
const save=()=>{try{localStorage.setItem('lumo',JSON.stringify(S))}catch(e){}};
const today=()=>new Date().toISOString().slice(0,10);
let tab='today',qi=0,ans={},uv=null,prods=null,pq='';

const BADGES=[
 ['scan','🔬','First Scan','Complete the skin analyzer'],
 ['first','✨','First Step','Tick off a routine step'],
 ['am','🌅','Dawn Patrol','Finish a full AM routine'],
 ['pm','🌙','Night Shift','Finish a full PM routine'],
 ['s3','🔥','3-Day Streak','3 days in a row'],
 ['s7','⚡','Week Warrior','7 days in a row'],
 ['rem','⏰','Reminder Set','Turn reminders on'],
 ['prod','🧴','Shelf Starter','Save a real product'],
 ['uv','☀️','UV Aware','Check the live UV index'],
 ['face','😎','Face Mapped','Complete a face scan']];
function award(id){if(S.badges[id])return;S.badges[id]=today();S.xp+=50;toast('🏅 Badge unlocked: '+BADGES.find(b=>b[0]==id)[2]);save()}
function toast(m){const t=document.createElement('div');t.className='toast';t.textContent=m;document.body.append(t);setTimeout(()=>t.remove(),3200)}
const lvl=()=>Math.floor(S.xp/100)+1;

// ---------- Analyzer ----------
const Q=[
 ['How does your skin feel 2 hrs after washing?',[['Tight / flaky','dry'],['Shiny all over','oily'],['Shiny only T‑zone','combo'],['Comfortable','normal']]],
 ['Main concern right now?',[['Breakouts','acne'],['Dark spots / dullness','pigment'],['Fine lines','aging'],['Redness / stinging','sens']]],
 ['How often do you wear SPF?',[['Daily','a'],['Sometimes','b'],['Rarely','c'],['Never','d']]],
 ['Sleep & water on a normal day?',[['Great','a'],['Okay','b'],['Poor','c']]],
 ['How much time for skincare?',[['2 min — minimal','min'],['5 min — balanced','mid'],['10+ min — full ritual','full']]]];
function result(){
 const [t,c,spf,life,time]=Object.values(ans);
 let sc=70+({a:12,b:4,c:-6,d:-14}[spf]||0)+({a:8,b:2,c:-6}[life]||0)+(t=='normal'?6:0)-(c=='sens'?4:0);
 return{type:t,concern:c,score:Math.max(30,Math.min(98,sc)),time};
}
function plan(){
 const r=S.scan;if(!r)return null;
 const am=[['Gentle cleanser','💧'],[{acne:'Niacinamide serum',pigment:'Vitamin C serum',aging:'Vitamin C serum',sens:'Centella / calming serum'}[r.concern],'🧪'],[r.type=='oily'?'Gel moisturiser':'Barrier cream','🧴'],['SPF 30+ sunscreen','☀️']];
 const pm=[['Cleanser','💧'],[{acne:'Salicylic acid (2–3×/wk)',pigment:'Azelaic acid / tranexamic',aging:'Retinoid (start 2×/wk)',sens:'Ceramide serum'}[r.concern],'🧪'],['Moisturiser','🧴']];
 if(r.time=='min'){am.splice(1,1);pm.splice(1,1)}
 if(r.time=='full'){am.splice(1,0,['Hydrating toner','🌿']);pm.splice(0,0,['Oil cleanse first','🫧'])}
 return{am,pm};
}
function done(k,i){return S.checks[today()+k+i]}
function toggle(k,i){
 const key=today()+k+i;S.checks[key]=!S.checks[key];
 if(S.checks[key]){S.xp+=10;award('first');
  const p=plan()[k];if(p.every((_,j)=>S.checks[today()+k+j])){award(k);S.xp+=20}
  if(S.last!=today()){const y=new Date(Date.now()-864e5).toISOString().slice(0,10);S.streak=S.last==y?S.streak+1:1;S.last=today();if(S.streak>=3)award('s3');if(S.streak>=7)award('s7')}}
 save();render()}

// ---------- Live APIs (no key needed) ----------
async function loadUV(){
 if(!navigator.geolocation)return toast('Location not available');
 navigator.geolocation.getCurrentPosition(async p=>{
  try{const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${p.coords.latitude}&longitude=${p.coords.longitude}&current=uv_index,temperature_2m&daily=uv_index_max&timezone=auto`);
   const j=await r.json();uv={now:j.current.uv_index,max:j.daily.uv_index_max[0],t:j.current.temperature_2m};award('uv');render()}
  catch(e){toast('Could not reach Open‑Meteo (open this file in a browser with internet)')}
 },()=>toast('Location permission denied'));
}
const FALLBACK=[{product_name:'Gentle foaming cleanser',brands:'Example',image_small_url:''},{product_name:'Niacinamide 10% serum',brands:'Example',image_small_url:''}];
async function searchProducts(q){
 pq=q;prods='loading';render();
 try{const r=await fetch('https://world.openbeautyfacts.org/cgi/search.pl?search_simple=1&json=1&page_size=12&fields=product_name,brands,image_small_url,code&search_terms='+encodeURIComponent(q));
  prods=(await r.json()).products.filter(p=>p.product_name)}
 catch(e){prods=FALLBACK;toast('Offline — showing sample products')}
 render()}
function saveProd(i){const p=prods[i];if(!S.saved.find(x=>x.product_name==p.product_name))S.saved.push({product_name:p.product_name,brands:p.brands,img:p.image_small_url});award('prod');S.xp+=10;save();render()}

// ---------- Reminders ----------
async function toggleRem(){
 S.rem.on=!S.rem.on;
 if(S.rem.on){award('rem');if('Notification' in window&&Notification.permission=='default')await Notification.requestPermission()}
 save();render()}
function setRem(k,v){S.rem[k]=v;save()}
function ping(msg){toast('🔔 '+msg);try{if(Notification.permission=='granted')new Notification('LUMO',{body:msg})}catch(e){}}
setInterval(()=>{if(!S.rem.on)return;const n=new Date(),hm=n.toTimeString().slice(0,5),k=today()+hm;
 if(window._p==k)return;
 if(hm==S.rem.am){window._p=k;ping('AM routine time — keep that streak 🔥')}
 if(hm==S.rem.pm){window._p=k;ping('PM routine time — wind down 🌙')}},20000);

// ---------- Views ----------
function Today(){
 const p=plan(),n=p?[...p.am,...p.pm].length:0,d=p?[...p.am.map((_,i)=>done('am',i)),...p.pm.map((_,i)=>done('pm',i))].filter(Boolean).length:0;
 return `<div class="card hero"><div class="mu">LEVEL ${lvl()} · 🔥 ${S.streak} day streak</div>
 <h2>${S.scan?'Skin score<br><span class="score">'+S.scan.score+'</span>':'Know your skin.<br>Level it up.'}</h2>
 <div class="bar"><i style="width:${S.xp%100}%"></i></div>
 <button class="btn" onclick="go('${S.scan?'routine':'scan'}')">${S.scan?'Open today\'s routine':'Run skin analyzer'}</button></div>
 ${p?`<div class="card"><div class="row sp"><b>Today</b><span class="mu">${d}/${n} steps</span></div><div class="bar"><i style="width:${n?d/n*100:0}%"></i></div></div>`:''}
 <div class="card"><div class="row sp"><b class="d" style="font-size:14px">LIVE UV</b><button class="btn g" style="width:auto;padding:8px 12px" onclick="loadUV()">${uv?'Refresh':'Check my sky'}</button></div>
 ${uv?`<div class="score" style="font-size:40px">${uv.now}</div><div class="mu">Peak today ${uv.max} · ${uv.t}°C — ${uv.max>=3?'SPF is non‑negotiable today.':'Low UV, but SPF still helps.'}</div>`:'<div class="mu" style="margin-top:6px">Pulls real UV data from Open‑Meteo (free, no key).</div>'}</div>`}
function QuizView(){
 if(qi>=Q.length){const r=S.scan;return `<div class="card hero"><div class="mu">YOUR RESULT</div><div class="score">${r.score}</div><h3>${r.type.toUpperCase()} skin</h3><div style="margin:10px 0"><span class="pill">focus: ${r.concern}</span><span class="pill">${r.time} routine</span></div><button class="btn" onclick="go('routine')">See my routine →</button><button class="btn g" style="margin-top:8px" onclick="qi=0;ans={};render()">Retake</button></div><p class="mu">Self‑assessment for lifestyle guidance — not a medical diagnosis. See a dermatologist for persistent skin issues.</p>`}
 const [q,o]=Q[qi];
 return `<div class="mu">QUESTION ${qi+1}/${Q.length}</div><div class="bar"><i style="width:${qi/Q.length*100}%"></i></div><h2 style="font-size:22px;margin:14px 0">${q}</h2>${o.map(x=>`<button class="opt" onclick="pick(${qi},'${x[1]}')">${x[0]}</button>`).join('')}`}
function pick(i,v){ans[i]=v;qi++;if(qi>=Q.length){S.scan=result();S.xp+=40;award('scan');save()}render()}
function Routine(){
 const p=plan();if(!p)return `<div class="card"><h3>No routine yet</h3><p class="mu" style="margin:8px 0 14px">Run the analyzer and LUMO builds your AM/PM plan.</p><button class="btn" onclick="go('scan')">Start analyzer</button></div>`;
 const list=(k,t)=>`<div class="card"><div class="row sp"><b class="d" style="font-size:14px">${t}</b><span class="mu">${S.rem.on?S.rem[k]:''}</span></div>${p[k].map((s,i)=>`<div class="step ${done(k,i)?'done':''}" onclick="toggle('${k}',${i})"><div class="chk">${done(k,i)?'✓':''}</div><span style="font-size:20px">${s[1]}</span><span class="t">${s[0]}</span></div>`).join('')}</div>`;
 return list('am','☀️ MORNING')+list('pm','🌙 NIGHT')+`<div class="card"><div class="row sp"><b>Reminders</b><button class="btn" style="width:auto;padding:8px 16px" onclick="toggleRem()">${S.rem.on?'ON':'OFF'}</button></div>
 <div class="row" style="margin-top:12px"><div style="flex:1"><div class="mu">AM</div><input type="time" value="${S.rem.am}" onchange="setRem('am',this.value)"></div><div style="flex:1"><div class="mu">PM</div><input type="time" value="${S.rem.pm}" onchange="setRem('pm',this.value)"></div></div>
 <p class="mu" style="margin-top:10px">Alerts fire while LUMO is open in a tab (browser notifications if allowed).</p></div>`}
function Shop(){
 return `<div class="row"><input id="q" placeholder="Search real products (e.g. cerave)" value="${pq}" onkeydown="if(event.key=='Enter')searchProducts(this.value)"><button class="btn" style="width:auto" onclick="searchProducts($('#q').value)">Go</button></div>
 <p class="mu" style="margin:8px 0 12px">Live from Open Beauty Facts — free, open, no API key.</p>
 <div class="card">${prods=='loading'?'Searching…':prods?prods.map((p,i)=>`<div class="prod">${p.image_small_url?`<img src="${p.image_small_url}" alt="">`:'<img alt="">'}<div style="flex:1"><b>${p.product_name}</b><div class="mu">${p.brands||''}</div></div><button class="btn g" style="width:auto;padding:6px 10px" onclick="saveProd(${i})">+</button></div>`).join(''):'<span class="mu">Search to begin.</span>'}</div>
 ${S.saved.length?`<h3 style="font-size:14px;margin:16px 0 8px">MY SHELF</h3><div class="card">${S.saved.map(p=>`<div class="prod"><div><b>${p.product_name}</b><div class="mu">${p.brands||''}</div></div></div>`).join('')}</div>`:''}`}
function Badges(){
 return `<h2 style="font-size:22px">Badges</h2><p class="mu" style="margin:4px 0 16px">${Object.keys(S.badges).length}/${BADGES.length} collected · ${S.xp} XP</p><div class="grid">${BADGES.map(b=>`<div class="bd ${S.badges[b[0]]?'':'lock'}"><div class="hex">${b[1]}</div>${b[2]}<div class="mu" style="font-weight:400;font-size:10px">${b[3]}</div></div>`).join('')}</div>`}

const TABS=[['today','◉','Today',Today],['scan','◎','Analyze',Scan],['routine','☰','Routine',Routine],['shop','▣','Shop',Shop],['badges','⬢','Badges',Badges]];
function go(t){if(t!='scan'){stopCam();if(scanMode=='cam')scanMode='menu'}tab=t;render()}
function render(){
 $('#app').innerHTML=`<div class="top"><div class="logo">LUM<i>O</i></div><div class="xp">LVL <b>${lvl()}</b> · ${S.xp} XP</div></div>`+TABS.find(t=>t[0]==tab)[3]();
 $('#nav').innerHTML=TABS.map(t=>`<button class="${t[0]==tab?'on':''}" onclick="go('${t[0]}')"><span>${t[1]}</span>${t[2]}</button>`).join('');if(tab=='scan'&&scanMode=='cam')bind()}


// ================= FACE SCANNER (on-device, nothing uploaded) =================
let scanMode='menu',stream=null,faceRes=null;
const CON={
 sens:{n:'Redness / sensitivity',k:'sens',ing:['Centella (cica)','Ceramides','Azelaic acid','Colloidal oat'],tip:'Keep it gentle: fragrance-free, lukewarm water, no harsh scrubs.',q:'centella'},
 oil:{n:'Shine & breakout risk',k:'acne',ing:['Niacinamide 4–10%','Salicylic acid (BHA)','Light gel moisturiser','Clay mask 1×/wk'],tip:'Don’t skip moisturiser — dehydrated skin makes more oil.',q:'niacinamide'},
 tone:{n:'Uneven tone / dark spots',k:'pigment',ing:['Vitamin C (AM)','Azelaic acid','Tranexamic acid','Daily SPF 50'],tip:'SPF is the #1 spot fader — sun re-darkens everything else.',q:'vitamin c serum'},
 tex:{n:'Texture / fine lines',k:'aging',ing:['Retinoid (PM, build slowly)','Peptides','Hyaluronic acid','Gentle AHA 1–2×/wk'],tip:'Start retinoids 2 nights a week and always pair with SPF.',q:'retinol'},
 dry:{n:'Dryness / dehydration',k:'sens',ing:['Hyaluronic acid on damp skin','Ceramides','Squalane','Glycerin'],tip:'Layer hydrator on damp skin, then seal with a cream.',q:'ceramide'},
 dull:{n:'Dullness',k:'pigment',ing:['Vitamin C','Gentle AHA (lactic)','Niacinamide','Hydrating mask'],tip:'Dullness is often dehydration + dead-cell build-up + sleep.',q:'vitamin c'}};
const clamp=(v,a=0,b=100)=>Math.max(a,Math.min(b,v));

async function startCam(){
 scanMode='cam';render();
 try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:720},height:{ideal:960}},audio:false});bind()}
 catch(e){toast('Camera unavailable — upload a selfie instead');}
}
function bind(){const v=$('#cam');if(v&&stream&&!v.srcObject){v.srcObject=stream;v.play().catch(()=>{})}}
function stopCam(){if(stream)stream.getTracks().forEach(t=>t.stop());stream=null}
function cancelCam(){stopCam();scanMode='menu';render()}
function snap(){const v=$('#cam');if(!v||!v.videoWidth)return toast('Camera not ready yet');runScan(v,v.videoWidth,v.videoHeight)}
function fromFile(inp){const f=inp.files[0];if(!f)return;const im=new Image();im.onload=()=>runScan(im,im.width,im.height);im.src=URL.createObjectURL(f)}
function runScan(src,sw,sh){
 const W=240,H=300,c=document.createElement('canvas');c.width=W;c.height=H;
 const x=c.getContext('2d',{willReadFrequently:true});
 let cw=sw,ch=sw*1.25;if(ch>sh){ch=sh;cw=sh*.8}
 x.drawImage(src,(sw-cw)/2,(sh-ch)/2,cw,ch,0,0,W,H);
 const r=analyze(x.getImageData(0,0,W,H),W,H);
 if(r.err){toast(r.err);return}
 stopCam();faceRes=r;scanMode='face';
 S.scan={type:r.type,concern:CON[r.top[0].id].k,score:r.score,time:(S.scan&&S.scan.time)||'mid',face:true};
 S.xp+=60;award('scan');award('face');save();render();
}
function zoneStats(d,W,z){
 const [x0,y0,x1,y1]=z.map((v,i)=>Math.round(v*(i%2?300:240)));
 let n=0,sumL=0,sumRed=0,sumC=0,tex=0,tn=0;const L=[];
 for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
  const i=(y*W+x)*4,r=d.data[i],g=d.data[i+1],b=d.data[i+2],l=.299*r+.587*g+.114*b;
  L.push(l);n++;sumL+=l;sumRed+=(r-g)/(r+g+b+1)*3;sumC+=Math.max(r,g,b)-Math.min(r,g,b);
  if(x<x1-1&&y<y1-1){const j=i+4,k=i+W*4,l2=.299*d.data[j]+.587*d.data[j+1]+.114*d.data[j+2],l3=.299*d.data[k]+.587*d.data[k+1]+.114*d.data[k+2];tex+=Math.abs(l-l2)+Math.abs(l-l3);tn+=2}}
 const m=sumL/n;let bright=0,dark=0;for(const l of L){if(l>m+26)bright++;if(l<m*.84)dark++}
 return{m,red:sumRed/n,chroma:sumC/n,tex:tex/tn,shine:bright/n,dark:dark/n};
}
function analyze(d,W,H){
 const Z={fh:[.30,.14,.70,.28],cl:[.18,.46,.40,.64],cr:[.60,.46,.82,.64],ns:[.44,.38,.56,.58],ch:[.38,.74,.62,.86]};
 const s={};for(const k in Z)s[k]=zoneStats(d,W,Z[k]);
 const all=Object.values(s),mean=f=>all.reduce((a,z)=>a+f(z),0)/all.length,avg=(ks,f)=>ks.reduce((a,k)=>a+f(s[k]),0)/ks.length;
 const L=mean(z=>z.m);
 if(L<75)return{err:'Too dark — face a window or soft light and retry'};
 if(L>218)return{err:'Too bright / overexposed — step away from direct light'};
 const shineT=avg(['fh','ns'],z=>z.shine),shineC=avg(['cl','cr'],z=>z.shine);
 const redC=avg(['cl','cr'],z=>z.red),tex=avg(['fh','cl','cr'],z=>z.tex),dark=mean(z=>z.dark),chroma=mean(z=>z.chroma);
 const spread=Math.sqrt(all.reduce((a,z)=>a+(z.m-L)**2,0)/all.length)/L;
 const sc={
  sens:clamp((redC-.115)/.07*100),
  oil:clamp(shineT/.22*100),
  tone:clamp(dark/.30*55+spread/.12*45),
  tex:clamp((tex-2.2)/5.5*100),
  dry:clamp((.06-shineT)/.06*45+(tex-2.8)/5*55),
  dull:clamp((52-chroma)/28*100)};
 const top=Object.entries(sc).map(([id,v])=>({id,v:Math.round(v)})).sort((a,b)=>b.v-a.v);
 const type=shineT>.11&&shineC>.07?'oily':shineT>.09&&shineC<.06?'combo':(shineT<.04&&sc.dry>45)?'dry':'normal';
 const score=Math.round(clamp(95-top.slice(0,4).reduce((a,t)=>a+t.v,0)/4*.45,40,95));
 return{type,score,top,all:sc};
}
function setTime(v){S.scan.time=v;save();render()}

function camView(){return `<h2 style="font-size:22px;margin-bottom:12px">Face scan</h2>
 <div class="camwrap"><video id="cam" playsinline muted autoplay></video><div class="oval"></div></div>
 <p class="mu" style="margin:12px 0">Soft front light · no makeup or filters · hair off forehead · neutral face. Analysed on your device — no photo is uploaded or saved.</p>
 <button class="btn" onclick="snap()">Scan my face</button>
 <label class="btn g" style="display:block;text-align:center;margin-top:8px">Upload a selfie instead<input type="file" accept="image/*" capture="user" hidden onchange="fromFile(this)"></label>
 <button class="btn g" style="margin-top:8px" onclick="cancelCam()">Back</button>`}
function faceView(){const r=faceRes,top=r.top.slice(0,3).filter(t=>t.v>=20);
 return `<div class="card hero"><div class="mu">FACE SCAN RESULT</div><div class="score">${r.score}</div><h3>${r.type.toUpperCase()} skin</h3>
 <div style="margin-top:12px" class="mu">Routine length</div><div class="row" style="margin-top:6px">${[['min','2 min'],['mid','5 min'],['full','10 min']].map(t=>`<button class="btn ${S.scan.time==t[0]?'':'g'}" style="padding:9px" onclick="setTime('${t[0]}')">${t[1]}</button>`).join('')}</div></div>
 <div class="card"><b>All signals</b>${r.top.map(t=>`<div style="margin-top:10px"><div class="row sp"><span>${CON[t.id].n}</span><span class="mu">${t.v<25?'low':t.v<55?'moderate':'high'}</span></div><div class="bar"><i style="width:${t.v}%"></i></div></div>`).join('')}</div>
 <h3 style="font-size:14px;margin:18px 0 8px">RECOMMENDED FOR YOU</h3>
 ${top.length?top.map(t=>{const c=CON[t.id];return `<div class="card"><b>${c.n}</b><div style="margin:8px 0">${c.ing.map(i=>`<span class="pill">${i}</span>`).join('')}</div><p class="mu">${c.tip}</p><button class="btn g" style="margin-top:10px" onclick="pq='${c.q}';go('shop');searchProducts('${c.q}')">Find real products →</button></div>`}).join(''):'<div class="card mu">Nothing stands out — your skin looks balanced. Keep it simple: cleanser, moisturiser, SPF.</div>'}
 <button class="btn" onclick="go('routine')">Build my routine →</button>
 <button class="btn g" style="margin-top:8px" onclick="scanMode='menu';render()">Scan again</button>
 <p class="mu" style="margin-top:12px">Cosmetic estimate from lighting and colour in one photo — results vary with light and camera. Not a medical diagnosis; see a dermatologist for moles, persistent acne or any changing spot.</p>`}
function menuView(){return `<h2 style="font-size:24px;margin-bottom:4px">Skin analyzer</h2><p class="mu" style="margin-bottom:14px">Pick how you want to be analysed.</p>
 <div class="card hero"><div style="font-size:30px">📸</div><h3 style="margin:6px 0">Face scan</h3><p class="mu" style="margin-bottom:12px">Camera or selfie → redness, shine, tone, texture, dryness & dullness, with ingredient picks.</p><button class="btn" onclick="startCam()">Start face scan</button></div>
 <div class="card"><div style="font-size:30px">📝</div><h3 style="margin:6px 0">Quick questionnaire</h3><p class="mu" style="margin-bottom:12px">5 questions, no camera.</p><button class="btn g" onclick="scanMode='quiz';qi=0;ans={};render()">Answer questions</button></div>`}

function Scan(){return scanMode=='cam'?camView():scanMode=='face'&&faceRes?faceView():scanMode=='quiz'?QuizView():menuView()}
render();
