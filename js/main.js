/* A. Anil Chary Jewellers – site behaviour.
   Sections: rate settings, product data, slider, categories, collections, products,
   premium edit, lookbook, live rates, calculator, dropdowns. */
{
/* ===== RATE SETTINGS ===== */
/* Today's Hyderabad board rate (Rs per gram) and the world market price at that time are
   loaded from data/rates.json, which scripts/update_rates.py refreshes every morning.
   The values below are only a fallback if that file can't be loaded. */
let HYD={date:"2026-11-28",g24:12786,g22:11720,g18:9589,ag:170};
let BASE_SPOT={au:339362.765,ag:4019.357};   /* gold-api.com INR per troy ounce when HYD rate was taken */
/* LIVE RATE: every 5 seconds (only while the page is on screen) the site reads the dP Gold (dpgold.com) bullion feed:
   24K = "GOLD IMPORTED 999" (Rs per gram), silver = "SILVER 1 KG Bar" (Rs per kg / 1000).
   22K and 18K are worked out from 24K by purity (PURITY below).
   If dP Gold can't be reached, it falls back to HYD moved by the world spot price (gold-api.com). */
const DP_URL="https://statewisebcast.dpgold.in:7768/VOTSBroadcastStreaming/Services/xml/GetLiveRateByTemplateID/dpgold";
const PURITY={g22:0.916,g18:0.75};
const LIVE_URL={au:"https://api.gold-api.com/price/XAU/INR",ag:"https://api.gold-api.com/price/XAG/INR"};
const RATES_URL="data/rates.json";
const REFRESH_MS=5000;        /* dP Gold: every 5 seconds while the page is visible */
const FALLBACK_MS=60000;      /* backup source (gold-api.com): at most once a minute */
const WA="919393180059";
const IMG_V="20261130";  /* change this after replacing photos so browsers load the new ones */
/* ====================================== */

const inr=n=>"₹"+Math.round(n).toLocaleString("en-IN");
const inr2=n=>"₹"+(+n).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});
const R={...HYD};let prev=null,live=false,lastAt=null,nextAt=Date.now()+REFRESH_MS;

/* ---------- data ---------- */
const ITEMS=[
 {n:"Lakshmi temple haram",te:"Haaram",c:"Necklaces",w:48,p:"g22",tag:"Bestseller"},
 {n:"Ruby choker",te:"Kante",c:"Necklaces",w:28,p:"g22"},
 {n:"Emerald necklace",te:"Pachala haram",c:"Necklaces",w:36,p:"g22"},
 {n:"Temple jhumkas",te:"Buttalu",c:"Earrings",w:12,p:"g22",tag:"New"},
 {n:"Ruby studs",te:"Kammalu",c:"Earrings",w:6,p:"g22"},
 {n:"Bangle set of 4",te:"Gajulu",c:"Bangles",w:32,p:"g22"},
 {n:"Stone kada",te:"Kadiyam",c:"Bangles",w:22,p:"g22"},
 {n:"Ladies ruby ring",te:"Ungaram",c:"Rings",w:4,p:"g22"},
 {n:"Gents emerald ring",te:"Ungaram",c:"Rings",w:8,p:"g22"},
 {n:"Daily-wear chain",te:"Golusu",c:"Chains",w:15,p:"g22"},
 {n:"Mangalsutra",te:"Nallapusalu",c:"Chains",w:18,p:"g22",tag:"Bestseller"},
 {n:"Maang tikka",te:"Papidi billa",c:"Bridal",w:8,p:"g22"},
 {n:"Vaddanam",te:"Waist belt",c:"Bridal",w:80,p:"g22",tag:"Bridal"},
 {n:"Silver payal",te:"Pattilu",c:"Silver",w:60,p:"ag"},
 {n:"Kamakshi deepam",te:"Pooja lamp",c:"Silver",w:150,p:"ag"},
 {n:"Silver pooja coin",te:"Velli nanem",c:"Silver",w:20,p:"ag"}
];
const CATS=["All","Necklaces","Earrings","Bangles","Rings","Chains","Bridal","Silver"];
let cat="All",query="";
let wish=new Set();try{wish=new Set(JSON.parse(localStorage.getItem("aac-wish")||"[]"))}catch(e){}
const saveWish=()=>{try{localStorage.setItem("aac-wish",JSON.stringify([...wish]))}catch(e){}document.getElementById("wishCount").textContent=wish.size||"";};

/* ---------- hero slider ---------- */
const SLIDES=[
 {photo:"images/models/model-slide-bridal.jpg",alt:"South Indian bride in a red silk saree wearing a gold temple haram, jhumkas and maang tikka",it:"The Bridal Edit",h:"Heirlooms for her big day",p:"Temple harams, vaddanams and bridal sets, handcrafted in our Begum Bazar workshop.",cta:["Explore bridal","Bridal"]},
 {photo:"images/slide1.jpg",alt:"Lakshmi temple haram with rubies, emeralds and pearls on a velvet bust",bg:"vMar",it:"Temple Collection",h:"Lakshmi harams, made by hand",p:"Rubies, emeralds and pearl drops, crafted the traditional way.",cta:["Shop necklaces","Necklaces"]},
 {photo:"images/models/model-slide-office.jpg",alt:"Woman in a cream blazer wearing a minimal gold pendant and small hoops",it:"The Premium Edit",h:"Gold that goes to work",p:"Minimal pendants, hoops and rings for everyday office wear.",cta:["Shop office wear","#premium"],pf:"Women",po:"Office"},
 {photo:"images/slide2.jpg",alt:"Lakshmi temple jhumkas with ruby studs and pearl drops in a gold temple arch",bg:"vNavy",it:"Temple Jhumkas",h:"Jhumkas that dance with you",p:"Classic South Indian temple jhumkas with rubies, emeralds and pearl drops.",cta:["Shop earrings","Earrings"]},
 {photo:"images/models/model-slide-men.jpg",alt:"Man in a navy suit wearing a gold chain, bracelet and signet ring",it:"For Him",h:"Bold gold, quietly confident",p:"Chains, kadas, signet rings and cufflinks for men.",cta:["Shop for men","#premium"],pf:"Men"},
 {img:true,photo:"images/slide4.jpg",alt:"Our jewellery showroom counter with gold ornaments on display",it:"Begum Bazar, Hyderabad",h:"Visit our showroom",p:"Gold &amp; ornaments maker. Made to order. Old gold is also purchased.",cta:["Get directions","#visit"]}
];
const slidesEl=document.getElementById("slides"),dotsEl=document.getElementById("dots");
slidesEl.innerHTML=SLIDES.map((s,i)=>{
 const pic=s.photo?`<img src="${s.photo}" alt="${s.alt}"${i?' loading="lazy"':""}>`:"";
 const href=s.cta[1].startsWith("#")?s.cta[1]:"#designs";
 const H=i===0?"h1":"h2";
 return `<div class="slide${s.img?" light":""}" style="background:${s.bg==="vMar"?"#1d050b":"#12040a"}" role="group" aria-roledescription="slide" aria-label="${i+1} of ${SLIDES.length}">${pic}<div class="cap"${s.img?' style="max-width:380px"':""}><div class="it">${s.it}</div><${H}>${s.h}</${H}><p>${s.p}</p><a class="btn solid" href="${href}" data-c="${s.cta[1].startsWith("#")?"":s.cta[1]}"${s.pf?` data-pf="${s.pf}"${s.po?` data-po="${s.po}"`:""}`:""}>${s.cta[0]}</a></div></div>`;}).join("");
dotsEl.innerHTML=SLIDES.map((_,i)=>`<button aria-label="Go to slide ${i+1}" data-i="${i}"></button>`).join("");
let cur=0,timer=null;
const go=i=>{cur=(i+SLIDES.length)%SLIDES.length;slidesEl.scrollTo({left:cur*slidesEl.clientWidth,behavior:"smooth"});};
const markDot=()=>{cur=Math.round(slidesEl.scrollLeft/Math.max(1,slidesEl.clientWidth));[...dotsEl.children].forEach((d,i)=>d.setAttribute("aria-current",i===cur));};
slidesEl.addEventListener("scroll",()=>requestAnimationFrame(markDot));markDot();
document.getElementById("prev").onclick=()=>{go(cur-1);restart();};
document.getElementById("next").onclick=()=>{go(cur+1);restart();};
dotsEl.onclick=e=>{const b=e.target.closest("button");if(b){go(+b.dataset.i);restart();}};
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
function restart(){clearInterval(timer);if(!reduce)timer=setInterval(()=>go(cur+1),5500);}
const heroEl=document.querySelector(".hero");heroEl.addEventListener("mouseenter",()=>clearInterval(timer));heroEl.addEventListener("mouseleave",restart);
document.addEventListener("keydown",e=>{if(e.target.closest("input,select"))return;if(e.key==="ArrowLeft"){go(cur-1);restart();}if(e.key==="ArrowRight"){go(cur+1);restart();}});
restart();

/* ---------- category roundels & collections ---------- */
document.getElementById("round").innerHTML=CATS.slice(1).map(c=>`<a href="#designs" data-c="${c}"><div class="c"><img src="images/categories/cat-${c.toLowerCase()}.jpg" alt="" loading="lazy"></div>${c}</a>`).join("")+`<a href="#oldgold"><div class="c"><img src="images/categories/cat-oldgold.jpg" alt="" loading="lazy"></div>Old gold</a>`;
const COLL=[["bridal","Bridal","For the bride"],["earrings","Earrings","Temple jhumkas"],["bangles","Bangles","Gajulu & kadas"],["silver","Silver","Silver & pooja"],["rings","Rings","Rings for every hand"]];
document.getElementById("coll").innerHTML=COLL.map(([f,c,t])=>`<a class="co" href="#designs" data-c="${c}"><img src="images/collections/collection-${f}.jpg" alt="${c} collection" loading="lazy"><div class="t"><div class="it">${t}</div><h3>${c}</h3></div></a>`).join("");

/* ---------- products ---------- */
const chipsEl=document.getElementById("chips"),gridEl=document.getElementById("grid");
function renderChips(){chipsEl.innerHTML=CATS.map(c=>`<button class="chip" type="button" data-f="${c}" aria-pressed="${c===cat}">${c}</button>`).join("");}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function renderGrid(){
 const q=query.trim().toLowerCase();
 const list=ITEMS.filter(i=>(cat==="All"||i.c===cat)&&(!q||(i.n+" "+i.te+" "+i.c).toLowerCase().includes(q)));
 document.getElementById("dTitle").textContent=q?`Results for “${query.trim()}”`:cat==="All"?"Trending designs":cat;
 gridEl.innerHTML=list.length?list.map(i=>{
  const metal=i.p==="ag"?"Silver":"22K gold",val=i.w*R[i.p],id=ITEMS.indexOf(i);
  const msg=encodeURIComponent(`Hello, I am interested in the ${i.n} (${metal}, about ${i.w} g). Please share details and price.`);
  return `<article class="card"><div class="tray${i.p==="ag"?" ag":""}">${i.tag?`<span class="tag">${i.tag}</span>`:""}<button class="heart" type="button" data-w="${id}" aria-pressed="${wish.has(id)}" aria-label="Save ${i.n} to wishlist"><svg viewBox="0 0 24 24"><path d="M12 20 C4 14 3 10 5 7 C7 4 11 5 12 8 C13 5 17 4 19 7 C21 10 20 14 12 20 Z"/></svg></button><img class="o" src="images/products/product${String(id+1).padStart(2,"0")}.jpg" alt="${i.n}" loading="lazy"></div>
  <div class="body"><h3>${i.n}</h3><div class="te">${i.te}</div><div class="meta">${metal} · about ${i.w} g</div>
  <div class="price" data-v="${id}">${inr(val)}<small>metal value at live rate</small></div>
  <a class="btn ghost" href="https://wa.me/${WA}?text=${msg}">Enquire on WhatsApp</a></div></article>`;}).join(""):`<div class="empty">No designs match “${esc(query)}”. We can make it to order — <a href="https://wa.me/${WA}">send us a photo</a>.</div>`;}
function updatePrices(){document.querySelectorAll(".price[data-v]").forEach(el=>{const i=ITEMS[+el.dataset.v];el.firstChild.textContent=inr(i.w*R[i.p]);});document.querySelectorAll("[data-pv]").forEach(el=>{const x=PREM[+el.dataset.pv];el.firstChild.textContent=inr(pVal(x));});}
chipsEl.addEventListener("click",e=>{const b=e.target.closest(".chip");if(!b)return;cat=b.dataset.f;query="";document.getElementById("q").value="";renderChips();renderGrid();});
gridEl.addEventListener("click",e=>{const b=e.target.closest(".heart");if(!b)return;const id=+b.dataset.w;wish.has(id)?wish.delete(id):wish.add(id);b.setAttribute("aria-pressed",wish.has(id));saveWish();});
document.addEventListener("click",e=>{const a=e.target.closest("a[data-c]");if(a&&a.dataset.c){cat=a.dataset.c;query="";document.getElementById("q").value="";renderChips();renderGrid();}});
const qEl=document.getElementById("q");
qEl.addEventListener("input",()=>{query=qEl.value;cat="All";renderChips();renderGrid();});
document.getElementById("searchForm").addEventListener("submit",e=>{e.preventDefault();document.getElementById("designs").scrollIntoView();});
document.getElementById("wishBtn").addEventListener("click",()=>{if(wish.size){cat="All";query="";renderChips();gridEl.innerHTML="";renderGrid();gridEl.querySelectorAll(".card").forEach(c=>{if(c.querySelector('.heart[aria-pressed="false"]'))c.remove();});document.getElementById("dTitle").textContent="Your wishlist";}});
renderChips();renderGrid();saveWish();

/* ---------- premium edit ---------- */
const PREM=[
 {n:"Minimal bar pendant",f:"Women",o:["Daily wear","Office","All-rounder"],p:"g18",w:5,tag:"New"},
 {n:"Geometric hoops",f:"Women",o:["Office","Daily wear"],p:"g18",w:5},
 {n:"Sleek open cuff",f:"Women",o:["Office","Party"],p:"g18",w:11},
 {n:"Stackable rings, set of 3",f:"Women",o:["Daily wear","All-rounder"],p:"g18",w:5,tag:"Bestseller"},
 {n:"Solitaire-style pendant",f:"Women",o:["Party","Office"],p:"g18",w:4},
 {n:"Infinity link bracelet",f:"Women",o:["Daily wear","All-rounder"],p:"g18",w:7},
 {n:"Modern drop earrings",f:"Women",o:["Party"],p:"g18",w:6},
 {n:"Layered twin chain",f:"Women",o:["Party","All-rounder"],p:"g22",w:14},
 {n:"Men's curb chain",f:"Men",o:["All-rounder","Daily wear"],p:"g22",w:25,tag:"Bestseller"},
 {n:"Men's link bracelet",f:"Men",o:["Office","Daily wear"],p:"g22",w:20},
 {n:"Matte signet ring",f:"Men",o:["Office","All-rounder"],p:"g22",w:9,tag:"New"},
 {n:"Men's sleek kada",f:"Men",o:["All-rounder"],p:"g22",w:30},
 {n:"Gold cufflinks",f:"Men",o:["Office","Party"],p:"g18",w:8},
 {n:"Brushed band ring",f:"Men",o:["Daily wear","Office"],p:"g22",w:6},
 {n:"Men's rudraksha bracelet",f:"Men",o:["Daily wear","All-rounder"],p:"g22",w:10},
 {n:"Tie pin",f:"Men",o:["Office"],p:"g18",w:4},
 {n:"Sleek silver pendant necklace",f:"Women",o:["Daily wear","Office"],p:"ag",w:8,tag:"New"},
 {n:"Silver stacking rings, set of 3",f:"Women",o:["Daily wear","All-rounder"],p:"ag",w:6},
 {n:"Hammered silver cuff",f:"Women",o:["Office","Party"],p:"ag",w:18},
 {n:"Two-tone hoop earrings",f:"Women",o:["Office","Daily wear"],parts:{g18:2,ag:4},tag:"Gold + silver"},
 {n:"Two-tone twisted bracelet",f:"Women",o:["All-rounder","Party"],parts:{g18:3,ag:6}},
 {n:"Men's silver curb chain",f:"Men",o:["All-rounder","Daily wear"],p:"ag",w:40},
 {n:"Men's silver kada",f:"Men",o:["All-rounder"],p:"ag",w:45},
 {n:"Men's two-tone ring",f:"Men",o:["Office","All-rounder"],parts:{g22:3,ag:8},tag:"Gold + silver"},
 {n:"Men's two-tone link bracelet",f:"Men",o:["Office","Party"],parts:{g22:6,ag:20}}
];
const pVal=x=>x.parts?Object.entries(x.parts).reduce((t,[k,g])=>t+g*R[k],0):x.w*R[x.p];
const pWt=x=>x.parts?Object.values(x.parts).reduce((a,b)=>a+b,0):x.w;
const pMetal=x=>x.parts?"Gold + Silver":x.p==="ag"?"Silver":"Gold";
const pDesc=x=>x.parts?Object.entries(x.parts).map(([k,g])=>`${k==="ag"?"925 silver":KT[k]+" gold"} ${g} g`).join(" + "):`${x.p==="ag"?"925 silver":KT[x.p]+" gold"} · about ${x.w} g`;
const KT={g18:"18K",g22:"22K",g24:"24K"};
const OCC=["All","All-rounder","Daily wear","Office","Party"];
let pFor="All",pOcc="All",pMet="All";
const pGrid=document.getElementById("pGrid"),pOccEl=document.getElementById("pOcc");
const PH=`<svg viewBox="0 0 48 48" aria-hidden="true"><use href="#mono"/></svg>`;
function renderPrem(){
 pOccEl.innerHTML=OCC.map(o=>`<button type="button" data-o="${o}" aria-pressed="${o===pOcc}">${o==="All"?"All occasions":o}</button>`).join("");
 document.querySelectorAll("#pFor button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.f===pFor));
 let list=PREM.map((x,i)=>({...x,i})).filter(x=>(pFor==="All"||x.f===pFor)&&(pOcc==="All"||x.o.includes(pOcc))&&(pMet==="All"||pMetal(x)===pMet));
 document.querySelectorAll("#pMet button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.m===pMet));
 document.getElementById("pCount").textContent=`${list.length} design${list.length===1?"":"s"}${pFor!=="All"?" for "+pFor.toLowerCase():""}${pOcc!=="All"?" · "+pOcc:""}${pMet!=="All"?" · "+pMet:""}`;
 pGrid.innerHTML=list.length?list.map(x=>{const id="p"+x.i,num=String(x.i+1).padStart(2,"0");
  const msg=encodeURIComponent(`Hello, I am interested in the ${x.n} (${pDesc(x)}) from your Premium Edit. Please share details.`);
  return `<article class="pc"><div class="pimg${x.parts||x.p!=="ag"?"":" ag"}">${x.tag?`<span class="pbadge">${x.tag}</span>`:""}<button class="heart" type="button" data-w="${id}" aria-pressed="${wish.has(id)}" aria-label="Save ${x.n} to wishlist"><svg viewBox="0 0 24 24"><path d="M12 20 C4 14 3 10 5 7 C7 4 11 5 12 8 C13 5 17 4 19 7 C21 10 20 14 12 20 Z"/></svg></button>
  <img src="images/premium/premium${num}.jpg?v=${IMG_V}" alt="${x.n}" loading="lazy" onerror="this.parentNode.classList.add('noimg')"><div class="ph"><div>${PH}Photo coming soon</div></div></div>
  <div class="pb"><h3>${x.n}</h3><div class="ptags"><span>${x.f}</span><span class="mt mt-${pMetal(x).length}">${pMetal(x)}</span>${x.o.map(o=>`<span>${o}</span>`).join("")}</div><div class="pmeta">${pDesc(x)}</div>
  <div class="pprice" data-pv="${x.i}">${inr(pVal(x))}<small>metal value at live rate</small></div>
  <a class="btn ghost" href="https://wa.me/${WA}?text=${msg}">Enquire</a></div></article>`;}).join(""):`<div class="pempty">No designs here yet. Tell us what you are looking for on <a href="https://wa.me/${WA}">WhatsApp</a>.</div>`;}
document.getElementById("pFor").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;pFor=b.dataset.f;renderPrem();});
pOccEl.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;pOcc=b.dataset.o;renderPrem();});
document.getElementById("pMet").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;pMet=b.dataset.m;renderPrem();});
pGrid.addEventListener("click",e=>{const b=e.target.closest(".heart");if(!b)return;const id=b.dataset.w;wish.has(id)?wish.delete(id):wish.add(id);b.setAttribute("aria-pressed",wish.has(id));saveWish();});
document.addEventListener("click",e=>{const a=e.target.closest("a[data-pf]");if(a){pFor=a.dataset.pf;pOcc=a.dataset.po||"All";pMet="All";renderPrem();}});
renderPrem();

/* ---------- lookbook ---------- */
const LOOKS=[
 {f:"model-bridal-closeup",it:"Bridal",h:"Temple haram & ruby choker",t:["Bridal"],c:"Necklaces"},
 {f:"model-jhumka",it:"Bridal & festive",h:"Temple jhumkas with jasmine",t:["Bridal","Festive"],c:"Earrings"},
 {f:"model-women-office",it:"Office",h:"Solitaire-style pendant & studs",t:["Office"],pf:"Women",po:"Office"},
 {f:"model-men-office",it:"Men · Office",h:"Gold tie bar & cufflinks",t:["Men","Office"],pf:"Men",po:"Office"},
 {f:"model-bangles",it:"Bridal",h:"Gajulu & emerald kada",t:["Bridal"],c:"Bangles"},
 {f:"model-women-daily",it:"Daily wear",h:"Stacking rings & infinity bracelet",t:["Daily"],pf:"Women",po:"Daily wear"},
 {f:"model-men-kada",it:"Men · Daily",h:"Gold kada & rudraksha bracelet",t:["Men","Daily"],pf:"Men",po:"Daily wear"},
 {f:"model-women-party",it:"Party",h:"Drop earrings & layered chain",t:["Party"],pf:"Women",po:"Party"},
 {f:"model-festive-silver",it:"Festive",h:"Silver deepam & payal",t:["Festive"],c:"Silver"},
 {f:"model-men-ring",it:"Men",h:"Signet & brushed band rings",t:["Men","Office"],pf:"Men"}
];
const LF=["All","Bridal","Festive","Office","Daily","Party","Men"];let lf="All";
const lChips=document.getElementById("lChips"),lGrid=document.getElementById("lGrid");
function renderLooks(){
 lChips.innerHTML=LF.map(x=>`<button class="chip" type="button" data-l="${x}" aria-pressed="${x===lf}">${x==="All"?"All looks":x==="Daily"?"Daily wear":x}</button>`).join("");
 lGrid.innerHTML=LOOKS.filter(x=>lf==="All"||x.t.includes(lf)).map(x=>{
  const attrs=x.c?`href="#designs" data-c="${x.c}"`:`href="#premium" data-pf="${x.pf}"${x.po?` data-po="${x.po}"`:""}`;
  return `<a class="lk" ${attrs}><img src="images/models/${x.f}.jpg" alt="${x.h}" loading="lazy"><div class="lt"><span class="it">${x.it}</span><h3>${x.h}</h3><span class="shop">Shop the look →</span></div></a>`;}).join("");}
lChips.addEventListener("click",e=>{const b=e.target.closest(".chip");if(!b)return;lf=b.dataset.l;renderLooks();});
renderLooks();

/* ---------- live rates ---------- */
const tilesEl=document.getElementById("tiles"),statusEl=document.getElementById("status"),dotEl=document.getElementById("dot");
const TILE=[["g24","24K","999",10,"10 g"],["g22","22K","916",10,"10 g"],["g18","18K","750",10,"10 g"],["ag","Silver","999",1000,"1 kg"]];
function renderRates(){
 tilesEl.innerHTML=TILE.map(([k,n,s,m,u])=>{let ch="";
  if(src==="dp"&&RANGE){const f=k==="ag"?1:k==="g24"?1:PURITY[k],rg=RANGE[k==="ag"?"ag":"g24"];if(rg[0]>0&&rg[1]>0)ch=`<span title="Today's low – high">Day ${inr(rg[0]*f)} – ${inr(rg[1]*f)}</span>`;}
  else{const d=Math.round(R[k]-HYD[k]);if(d)ch=`<span class="${d<0?"dn":"up"}">${d<0?"▼":"▲"} ${inr(Math.abs(d))} today</span>`;}
  return `<div class="tile"><div class="k">${n}<small>${s}</small></div><div class="v" id="v-${k}">${inr2(R[k])}<small> /g</small></div><div class="m"><span>${u}: ${inr(R[k]*m)}</span>${ch}</div></div>`;}).join("");
 const t=`22K <b>${inr(R.g22)}/g</b> · 24K <b>${inr(R.g24)}/g</b> · 18K <b>${inr(R.g18)}/g</b> · Silver <b>${inr(R.ag)}/g</b> · Old gold purchased · Call <b>93931 80059</b>`;
 document.getElementById("tick").innerHTML=`<span>${live?"LIVE":"Today"} · ${t}</span><span>${live?"LIVE":"Today"} · ${t}</span>`;
 updatePrices();calc();}
function setStatus(){
 if(live){dotEl.className="dot on";statusEl.innerHTML=`<b class="livetag">LIVE</b> ${src==="dp"?"dP Gold bullion rate":"Hyderabad market rate"}`;}
 else{dotEl.className="dot";statusEl.textContent=`Hyderabad rate as on ${new Date(HYD.date+"T00:00:00").toLocaleDateString("en-IN",{day:"numeric",month:"long",year:"numeric"})} · reconnecting to live feed`;}}
async function getJSON(u){const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),10000);try{const r=await fetch(u,{signal:ctl.signal,cache:"no-store"});if(!r.ok)throw 0;return await r.json();}finally{clearTimeout(t);}}
async function getDP(){
 const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),10000);
 try{const r=await fetch(DP_URL+"?_="+Date.now(),{signal:ctl.signal,cache:"no-store"});if(!r.ok)throw 0;
  const rows=(await r.text()).split(/\r?\n/).map(l=>l.split("\t").map(c=>c.trim()));
  const row=re=>rows.find(c=>c[2]&&re.test(c[2]));
  const g=row(/GOLD\s*IMP(?:ORTED)?\s*999/i),s=row(/SILVER\s*1\s*KG/i)||row(/SILVER\s*30\s*KG/i);
  if(!g||!s)throw 0;
  const n=v=>parseFloat(String(v).replace(/,/g,""));
  const g24=n(g[4])||n(g[3]),agKg=n(s[4])||n(s[3]);
  if(!(g24>4000&&g24<60000&&agKg>40000&&agKg<600000))throw 0;
  return{g24,ag:agKg/1000,range:{g24:[n(g[6]),n(g[5])],ag:[n(s[6])/1000,n(s[5])/1000]}};
 }finally{clearTimeout(t);}}
let src="",RANGE=null;
let lastFallback=0;
/* flash each rate box green/red and show the change since the last tick */
function markTicks(old){
 tilesEl.querySelectorAll(".tile").forEach((t,i)=>{
  const k=TILE[i][0],d=R[k]-old[k];if(Math.abs(d)<0.005)return;
  t.classList.add(d>0?"tick-up":"tick-dn");
  const m=t.querySelector(".m");if(m){const sp=document.createElement("span");sp.className="tk "+(d>0?"up":"dn");sp.textContent=(d>0?"▲ ":"▼ ")+inr2(Math.abs(d));m.appendChild(sp);}
  setTimeout(()=>t.classList.remove("tick-up","tick-dn"),1400);
 });}
async function refresh(){
 nextAt=Date.now()+REFRESH_MS;
 try{
  const d=await getDP();
  const next={g24:d.g24,g22:d.g24*PURITY.g22,g18:d.g24*PURITY.g18,ag:d.ag};
  const changed=src!=="dp"||next.g24!==R.g24||next.ag!==R.ag||JSON.stringify(d.range)!==JSON.stringify(RANGE);
  lastAt=new Date();
  if(changed){
   const wasDP=src==="dp";prev={...R};Object.assign(R,next);RANGE=d.range;src="dp";live=true;renderRates();
   if(wasDP)markTicks(prev);
  }
  setStatus();return;
 }catch(e){}
 if(Date.now()-lastFallback<FALLBACK_MS){setStatus();return;}
 lastFallback=Date.now();
 try{
  const [au,ag]=await Promise.all([getJSON(LIVE_URL.au),getJSON(LIVE_URL.ag)]);
  const gp=Number(au.price),sp=Number(ag.price);
  if(!(gp>0&&sp>0))throw 0;
  const fa=gp/BASE_SPOT.au,fs=sp/BASE_SPOT.ag;
  if(fa<.8||fa>1.25||fs<.75||fs>1.35)throw 0;
  prev={...R};
  Object.assign(R,{g24:HYD.g24*fa,g22:HYD.g22*fa,g18:HYD.g18*fa,ag:HYD.ag*fs});
  src="spot";RANGE=null;live=true;lastAt=new Date();renderRates();
  tilesEl.querySelectorAll(".v").forEach(v=>{v.classList.add("flash");setTimeout(()=>v.classList.remove("flash"),900);});
 }catch(e){if(!live)renderRates();}
 setStatus();}
renderRates();setStatus();
async function loadDailyRates(){
 try{const j=await getJSON(RATES_URL+"?d="+Date.now());
  const h=j.hyderabad,b=j.base_spot_inr_per_oz;
  if(h&&h.g24>0&&h.g22>0&&h.g18>0&&h.ag>0&&b&&b.au>0&&b.ag>0){HYD={date:j.date,g24:h.g24,g22:h.g22,g18:h.g18,ag:h.ag};BASE_SPOT={au:b.au,ag:b.ag};if(!live)Object.assign(R,HYD);renderRates();setStatus();}
 }catch(e){}}
/* poll every 5 s while visible; pause when the tab is hidden or the phone is locked */
let rateTimer=null;
const loop=async()=>{clearTimeout(rateTimer);if(document.hidden)return;await refresh();rateTimer=setTimeout(loop,REFRESH_MS);};
document.addEventListener("visibilitychange",()=>{if(document.hidden)clearTimeout(rateTimer);else loop();});
loadDailyRates().then(loop);
document.getElementById("fine").textContent="© A. Anil Chary Jewellers, Hyderabad. Live rates are the dP Gold (dpgold.com) bullion rate for 24K (999) gold and 1 kg silver bar, refreshed every 5 seconds; 22K and 18K are worked out by purity. The shop's final rate may differ slightly. Prices shown are metal value only; making charges and GST extra.";
document.getElementById("waOld").href=`https://wa.me/${WA}?text=${encodeURIComponent("Hello, I want to sell / exchange my old gold. Please tell me today's rate.")}`;

/* ---------- calculator ---------- */
function calc(){const cw=document.getElementById("cw"),cp=document.getElementById("cp"),cm=document.getElementById("cm"),cg=document.getElementById("cg");
 const w=Math.max(0,parseFloat(cw.value)||0),r=R[cp.value],m=Math.max(0,parseFloat(cm.value)||0),base=w*r,mk=base*m/100,gst=cg.checked?(base+mk)*.03:0;
 document.getElementById("cTotal").textContent=inr(base+mk+gst);
 document.getElementById("cRows").innerHTML=`<tr><td>Rate</td><td>${inr(r)} /g</td></tr><tr><td>Metal value (${w} g)</td><td>${inr(base)}</td></tr><tr><td>Making (${m}%)</td><td>${inr(mk)}</td></tr><tr><td>GST</td><td>${inr(gst)}</td></tr>`;}
document.getElementById("calcForm").addEventListener("input",calc);
document.getElementById("calcForm").addEventListener("submit",e=>e.preventDefault());
calc();

/* ---------- themed dropdowns ---------- */
function enhanceSelect(sel){
 const wrap=document.createElement("div");wrap.className="dd dd-"+sel.dataset.dd;
 sel.parentNode.insertBefore(wrap,sel);wrap.appendChild(sel);sel.tabIndex=-1;
 const id=sel.id+"-menu";
 const btn=document.createElement("button");btn.type="button";btn.className="dd-btn";btn.setAttribute("aria-haspopup","listbox");btn.setAttribute("aria-expanded","false");btn.setAttribute("aria-controls",id);
 const lbl=sel.getAttribute("aria-labelledby");if(lbl)btn.setAttribute("aria-labelledby",lbl+" "+sel.id+"-val");
 const val=document.createElement("span");val.id=sel.id+"-val";btn.appendChild(val);
 const menu=document.createElement("ul");menu.className="dd-menu";menu.id=id;menu.setAttribute("role","listbox");
 [...sel.options].forEach((o,i)=>{const li=document.createElement("li");li.className="dd-opt";li.setAttribute("role","option");li.dataset.i=i;li.textContent=o.textContent;menu.appendChild(li);});
 wrap.appendChild(btn);wrap.appendChild(menu);
 let act=0;
 const sync=()=>{val.textContent=sel.options[sel.selectedIndex].textContent;[...menu.children].forEach((li,i)=>li.setAttribute("aria-selected",i===sel.selectedIndex));};
 const mark=i=>{act=i;[...menu.children].forEach((li,j)=>li.classList.toggle("act",j===i));};
 const open=()=>{document.querySelectorAll(".dd.open").forEach(d=>d!==wrap&&d.classList.remove("open"));wrap.classList.add("open");btn.setAttribute("aria-expanded","true");mark(sel.selectedIndex);};
 const close=()=>{wrap.classList.remove("open");btn.setAttribute("aria-expanded","false");};
 const pick=i=>{if(sel.selectedIndex!==i){sel.selectedIndex=i;sel.dispatchEvent(new Event("input",{bubbles:true}));sel.dispatchEvent(new Event("change",{bubbles:true}));}sync();close();btn.focus();};
 btn.addEventListener("click",()=>wrap.classList.contains("open")?close():open());
 menu.addEventListener("click",e=>{const li=e.target.closest(".dd-opt");if(li)pick(+li.dataset.i);});
 menu.addEventListener("mousemove",e=>{const li=e.target.closest(".dd-opt");if(li)mark(+li.dataset.i);});
 btn.addEventListener("keydown",e=>{const n=sel.options.length,isOpen=wrap.classList.contains("open");
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();if(!isOpen){open();return;}mark((act+(e.key==="ArrowDown"?1:n-1))%n);}
  else if(e.key==="Enter"||e.key===" "){e.preventDefault();isOpen?pick(act):open();}
  else if(e.key==="Escape"){close();}
  else if(e.key==="Tab"){close();}});
 document.addEventListener("click",e=>{if(!wrap.contains(e.target))close();});
 sync();
}
document.querySelectorAll("select[data-dd]").forEach(enhanceSelect);
}
