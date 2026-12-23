(function(){
"use strict";
var $=function(id){return document.getElementById(id)};
var TYPE_LABELS={link:"Link / Text QR",wifi:"Wi-Fi QR",upi:"UPI Payment QR",contact:"Contact Card QR",email:"Email QR",sms:"SMS / Call QR"};
var SWATCHES=[
  {name:"Ink on white",fg:"#17201a",bg:"#ffffff"},
  {name:"Forest",fg:"#0a5c44",bg:"#eef6ee"},
  {name:"Marigold",fg:"#7c4a03",bg:"#fdf3df"},
  {name:"Brick",fg:"#8c2b12",bg:"#fdf0e9"},
  {name:"Navy ink",fg:"#1d3557",bg:"#eef3fa"},
  {name:"Plum",fg:"#5b2150",bg:"#faeef6"},
  {name:"Charcoal cream",fg:"#2b2b26",bg:"#f4eee1"}
];
var state={type:"link",payload:"",label:"",valid:false};
var store={made:0,downloads:0,saved:[]};
try{
  var raw=localStorage.getItem("qrforge-v1");
  if(raw){var p=JSON.parse(raw);store.made=p.made||0;store.downloads=p.downloads||0;store.saved=p.saved||[];}
}catch(e){}
function persist(){try{localStorage.setItem("qrforge-v1",JSON.stringify(store))}catch(e){}}
var toastTimer=null;
function toast(msg){
  var t=$("toast");t.textContent=msg;t.hidden=false;
  clearTimeout(toastTimer);toastTimer=setTimeout(function(){t.hidden=true},2600);
}
function escWifi(s){return s.replace(/([\\;,:"])/g,"\\$1")}
function cleanPhone(s){return s.replace(/[\s()-]/g,"")}
function isEmail(s){return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)}

function buildPayload(){
  var t=state.type;
  if(t==="link"){
    var v=$("f-link").value.trim();
    if(!v)return{error:"Pehle link ya text likho."};
    if(/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(v)&&v.indexOf(" ")<0)v="https://"+v;
    return{payload:v,label:v.replace(/^https?:\/\//,"").slice(0,42)};
  }
  if(t==="wifi"){
    var ssid=$("f-ssid").value.trim(),pass=$("f-wpass").value,sec=$("f-wsec").value;
    if(!ssid)return{error:"Wi-Fi ka naam (SSID) likho."};
    if(sec!=="nopass"&&pass.length<1)return{error:"Password likho, ya security mein “Khula” chuno."};
    var p="WIFI:T:"+sec+";S:"+escWifi(ssid)+";";
    if(sec!=="nopass")p+="P:"+escWifi(pass)+";";
    if($("f-whidden").checked)p+="H:true;";
    return{payload:p+";",label:"Wi-Fi · "+ssid};
  }
  if(t==="upi"){
    var id=$("f-upi").value.trim(),name=$("f-upiname").value.trim();
    var amt=$("f-amount").value.trim(),note=$("f-note").value.trim();
    if(!/^[\w.\-]{2,}@[a-zA-Z]{2,}/.test(id))return{error:"Sahi UPI ID likho — jaise naam@okhdfcbank."};
    if(amt&&!(parseFloat(amt)>0))return{error:"Amount sahi likho, ya khali chhod do."};
    var q="upi://pay?pa="+encodeURIComponent(id);
    if(name)q+="&pn="+encodeURIComponent(name);
    if(amt)q+="&am="+parseFloat(amt).toFixed(2);
    q+="&cu=INR";
    if(note)q+="&tn="+encodeURIComponent(note);
    return{payload:q,label:(name||id)+(amt?" · ₹"+amt:"")};
  }
  if(t==="contact"){
    var n=$("f-cname").value.trim(),ph=cleanPhone($("f-cphone").value.trim());
    var em=$("f-cemail").value.trim(),org=$("f-corg").value.trim(),url=$("f-curl").value.trim();
    if(!n)return{error:"Contact ka naam likho."};
    if(ph.replace(/\D/g,"").length<7)return{error:"Sahi phone number likho."};
    if(em&&!isEmail(em))return{error:"Email sahi nahi lag raha — check karo ya khali chhod do."};
    var lines=["BEGIN:VCARD","VERSION:3.0","FN:"+n,"TEL;TYPE=CELL:"+ph];
    if(em)lines.push("EMAIL:"+em);
    if(org)lines.push("ORG:"+org);
    if(url)lines.push("URL:"+url);
    lines.push("END:VCARD");
    return{payload:lines.join("\n"),label:n};
  }
  if(t==="email"){
    var e=$("f-email").value.trim(),sub=$("f-subject").value.trim(),body=$("f-ebody").value.trim();
    if(!isEmail(e))return{error:"Sahi email address likho."};
    var m="mailto:"+e,qs=[];
    if(sub)qs.push("subject="+encodeURIComponent(sub));
    if(body)qs.push("body="+encodeURIComponent(body));
    if(qs.length)m+="?"+qs.join("&");
    return{payload:m,label:e};
  }
  var sp=cleanPhone($("f-sphone").value.trim()),msg=$("f-smsg").value.trim();
  if(sp.replace(/\D/g,"").length<7)return{error:"Sahi phone number likho."};
  if(msg)return{payload:"SMSTO:"+sp+":"+msg,label:"SMS · "+sp};
  return{payload:"tel:"+sp,label:"Call · "+sp};
}

function renderStats(){
  $("statMade").textContent=store.made;
  $("statDownloads").textContent=store.downloads;
  $("statSaved").textContent=store.saved.length;
}
function countUp(el,target){
  var start=performance.now(),dur=700;
  function tick(now){
    var k=Math.min(1,(now-start)/dur);
    el.textContent=Math.round(target*(1-Math.pow(1-k,3)));
    if(k<1)requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

function renderQR(){
  var box=$("qrCode"),err=$("formError");
  var res=buildPayload();
  if(res.error){
    state.valid=false;state.payload="";
    err.textContent="⚠ "+res.error;err.hidden=false;
    box.innerHTML="";$("payloadText").textContent="—";
    $("densityLabel").textContent="—";$("densityFill").style.width="0%";
    $("densityHint").textContent="Data poora karo, QR yahin ban jayega.";
    return;
  }
  err.hidden=true;
  var changed=res.payload!==state.payload;
  state.payload=res.payload;state.label=res.label;state.valid=true;
  if(typeof QRCode==="undefined"){
    err.textContent="⚠ QR library load nahi hui — internet check karke page refresh karo.";
    err.hidden=false;state.valid=false;return;
  }
  box.innerHTML="";
  var ecc=$("eccSel").value;
  try{
    new QRCode(box,{text:res.payload,width:512,height:512,
      colorDark:$("fgColor").value,colorLight:$("bgColor").value,
      correctLevel:QRCode.CorrectLevel[ecc]});
  }catch(e){
    state.valid=false;
    err.textContent="⚠ Data bahut zyada hai is QR ke liye — chhota karo ya error correction Low rakho.";
    err.hidden=false;return;
  }
  var cv=box.querySelector("canvas"),img=box.querySelector("img");
  if(cv){cv.style.width="272px";cv.style.maxWidth="100%";cv.style.height="auto";}
  if(img){img.style.width="272px";img.style.maxWidth="100%";img.style.height="auto";img.alt="QR code: "+res.label;}
  $("payloadText").textContent=res.payload;
  $("posterSub").textContent=TYPE_LABELS[state.type]+" · "+res.label;
  var bytes=new Blob([res.payload]).size;
  var pct=Math.min(100,Math.round(bytes/900*100));
  var fill=$("densityFill");
  fill.style.width=Math.max(4,pct)+"%";
  fill.className="density-fill"+(pct>65?" high":pct>35?" mid":"");
  $("densityLabel").textContent=bytes+" bytes · "+(pct>65?"ghana":pct>35?"medium":"saaf");
  $("densityHint").textContent=pct>65
    ?"QR kaafi ghana hai — print bada rakho, warna scan mushkil hoga."
    :pct>35?"Theek hai, bas print mein chhota mat karna."
    :"Saaf QR — chhote size mein bhi aaram se scan hoga.";
  if(changed&&res.payload){store.made++;persist();renderStats();}
}

function applyStyle(){
  var frame=$("frameSel").value,poster=$("poster");
  poster.className="poster frame-"+frame;
  poster.style.background=frame==="plain"?"transparent":$("bgColor").value;
  $("posterCaption").textContent=$("caption").value.trim()||"Scan karo 📷";
  var badge=$("badge").value.trim(),b=$("qrBadge");
  b.hidden=!badge;b.textContent=badge;
  if(badge&&$("eccSel").value==="L")toast("Badge ke liye error correction High rakho, scan safe rahega.");
}

function setType(type){
  state.type=type;
  var tabs=$("typeTabs").querySelectorAll("button");
  tabs.forEach(function(btn){btn.setAttribute("aria-selected",btn.dataset.type===type?"true":"false")});
  document.querySelectorAll("[data-fields]").forEach(function(f){
    f.hidden=f.dataset.fields!==type;
  });
  renderQR();
}

function downloadPNG(){
  if(!state.valid){toast("Pehle sahi data bharo, phir download karo.");return;}
  var src=$("qrCode").querySelector("canvas");
  if(!src){toast("QR abhi tayyaar nahi — ek pal ruko.");return;}
  var size=parseInt($("sizeSel").value,10);
  var frame=$("frameSel").value;
  var pad=frame==="plain"?Math.round(size*0.04):Math.round(size*0.09);
  var captionH=frame==="poster"?Math.round(size*0.17):0;
  var out=document.createElement("canvas");
  out.width=size;out.height=size+captionH;
  var ctx=out.getContext("2d");
  ctx.fillStyle=$("bgColor").value;ctx.fillRect(0,0,out.width,out.height);
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(src,pad,pad,size-pad*2,size-pad*2);
  var badge=$("badge").value.trim();
  if(badge){
    var bs=Math.round(size*0.16),bx=(size-bs)/2,by=(size-bs)/2,r=Math.round(bs*0.24);
    ctx.fillStyle="#ffffff";
    ctx.beginPath();if(ctx.roundRect)ctx.roundRect(bx-8,by-8,bs+16,bs+16,r+8);else ctx.rect(bx-8,by-8,bs+16,bs+16);ctx.fill();
    ctx.fillStyle="#e8a13a";
    ctx.beginPath();if(ctx.roundRect)ctx.roundRect(bx,by,bs,bs,r);else ctx.rect(bx,by,bs,bs);ctx.fill();
    ctx.fillStyle="#17201a";
    ctx.font="900 "+Math.round(bs*0.52)+"px Verdana, sans-serif";
    ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.fillText(badge,size/2,by+bs/2+2);
  }
  if(frame==="poster"){
    ctx.fillStyle=$("fgColor").value;
    ctx.font="700 "+Math.round(size*0.062)+"px Georgia, serif";
    ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.fillText($("caption").value.trim()||"Scan karo",size/2,size+captionH*0.36);
    ctx.globalAlpha=0.65;
    ctx.font="italic "+Math.round(size*0.036)+"px Georgia, serif";
    ctx.fillText(TYPE_LABELS[state.type]+" · "+state.label,size/2,size+captionH*0.72);
    ctx.globalAlpha=1;
  }
  var a=document.createElement("a");
  a.download="qrforge-"+state.type+"-"+Date.now()+".png";
  a.href=out.toDataURL("image/png");
  a.click();
  store.downloads++;persist();renderStats();
  toast("PNG download ho gaya ⬇ Print se pehle scan-test kar lena.");
}

function snapshotFields(){
  var ids=["f-link","f-ssid","f-wpass","f-wsec","f-upi","f-upiname","f-amount","f-note",
    "f-cname","f-cphone","f-cemail","f-corg","f-curl","f-email","f-subject","f-ebody",
    "f-sphone","f-smsg","fgColor","bgColor","frameSel","caption","badge","eccSel"];
  var snap={type:state.type};
  ids.forEach(function(id){snap[id]=$(id).value});
  snap["f-whidden"]=$("f-whidden").checked;
  return snap;
}
function restoreFields(snap){
  Object.keys(snap).forEach(function(id){
    if(id==="type")return;
    var el=$(id);if(!el)return;
    if(el.type==="checkbox")el.checked=!!snap[id];else el.value=snap[id];
  });
  markSwatch();applyStyle();setType(snap.type||"link");
}
function renderHistory(){
  var grid=$("historyGrid"),empty=$("historyEmpty");
  grid.innerHTML="";
  empty.hidden=store.saved.length>0;
  $("clearHistory").hidden=store.saved.length===0;
  store.saved.forEach(function(item,idx){
    var card=document.createElement("div");card.className="history-card";
    var d=new Date(item.ts);
    card.innerHTML='<span class="hc-type"></span><span class="hc-label"></span><span class="hc-date"></span>'+
      '<span class="hc-actions"><button type="button" data-act="load">Builder mein kholo</button>'+
      '<button type="button" data-act="del">Hatao</button></span>';
    card.querySelector(".hc-type").textContent=TYPE_LABELS[item.type]||item.type;
    card.querySelector(".hc-label").textContent=item.label;
    card.querySelector(".hc-date").textContent=d.toLocaleDateString("en-IN",{day:"numeric",month:"short"})+
      " · "+d.toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit"});
    card.querySelector('[data-act="load"]').addEventListener("click",function(){
      restoreFields(item.snap);
      window.scrollTo({top:0,behavior:"smooth"});
      toast("Saved QR builder mein aa gaya ✓");
    });
    card.querySelector('[data-act="del"]').addEventListener("click",function(){
      store.saved.splice(idx,1);persist();renderStats();renderHistory();
      toast("Saved QR hata diya.");
    });
    grid.appendChild(card);
  });
}
function saveCurrent(){
  if(!state.valid){toast("Pehle sahi data bharo, phir save karo.");return;}
  var dup=store.saved.some(function(s){return s.payload===state.payload});
  if(dup){toast("Ye QR pehle se saved hai ★");return;}
  store.saved.unshift({type:state.type,label:state.label,payload:state.payload,
    ts:Date.now(),snap:snapshotFields()});
  if(store.saved.length>24)store.saved=store.saved.slice(0,24);
  persist();renderStats();renderHistory();
  toast("Save ho gaya ★ Neeche list mein mil jayega.");
}

var PRESETS={
  portfolio:function(){setType("link");$("f-link").value="https://siddhesh3586.github.io/";$("caption").value="Mera portfolio dekho 🚀";},
  wifi:function(){setType("wifi");$("f-ssid").value="Sample_Ghar_WiFi";$("f-wpass").value="sample-password-123";$("caption").value="Wi-Fi ke liye scan karo 📶";},
  upi:function(){setType("upi");$("f-upi").value="sample.dukaan@okhdfcbank";$("f-upiname").value="Sample Dukaan";$("f-amount").value="";$("f-note").value="";$("caption").value="UPI se payment karo ₹";},
  contact:function(){setType("contact");$("f-cname").value="Sample Naam";$("f-cphone").value="+91 98765 43210";$("f-corg").value="Web Developer";$("caption").value="Contact save karo 👤";}
};

/* swatches */
var swWrap=$("swatches");
SWATCHES.forEach(function(s,i){
  var b=document.createElement("button");
  b.type="button";b.className="swatch"+(i===0?" active":"");
  b.style.background=s.fg;b.style.setProperty("--bgc",s.bg);
  b.title=s.name;b.setAttribute("aria-label","Colour preset: "+s.name);
  b.addEventListener("click",function(){
    $("fgColor").value=s.fg;$("bgColor").value=s.bg;
    markSwatch();applyStyle();renderQR();
  });
  swWrap.appendChild(b);
});
function markSwatch(){
  var fg=$("fgColor").value.toLowerCase(),bg=$("bgColor").value.toLowerCase();
  swWrap.querySelectorAll(".swatch").forEach(function(b,i){
    b.classList.toggle("active",SWATCHES[i].fg===fg&&SWATCHES[i].bg===bg);
  });
}

/* events */
$("typeTabs").addEventListener("click",function(e){
  var btn=e.target.closest("button[data-type]");if(!btn)return;
  setType(btn.dataset.type);
});
var debounce=null;
$("qrForm").addEventListener("input",function(){
  clearTimeout(debounce);
  debounce=setTimeout(function(){markSwatch();applyStyle();renderQR();},180);
});
$("qrForm").addEventListener("change",function(){markSwatch();applyStyle();renderQR();});
$("qrForm").addEventListener("submit",function(e){e.preventDefault();renderQR();});
document.querySelectorAll("[data-preset]").forEach(function(btn){
  btn.addEventListener("click",function(){
    PRESETS[btn.dataset.preset]();applyStyle();renderQR();
    toast("Sample bhar diya — apna data daal ke use karo.");
  });
});
$("downloadBtn").addEventListener("click",downloadPNG);
$("saveBtn").addEventListener("click",saveCurrent);
$("copyBtn").addEventListener("click",function(){
  if(!state.payload){toast("Payload abhi khali hai.");return;}
  function done(){toast("Payload copy ho gaya 📋")}
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(state.payload).then(done,function(){toast("Copy nahi hua — payload neeche se select kar lo.");});
  }else toast("Copy nahi hua — payload neeche se select kar lo.");
});
$("clearHistory").addEventListener("click",function(){
  store.saved=[];persist();renderStats();renderHistory();
  toast("Saved list saaf ho gayi.");
});
$("printBtn").addEventListener("click",function(){
  if(!state.valid){toast("Pehle sahi QR banao, phir print karo.");return;}
  window.print();
});

/* init */
renderStats();
countUp($("statMade"),store.made);
countUp($("statDownloads"),store.downloads);
countUp($("statSaved"),store.saved.length);
applyStyle();renderQR();renderHistory();
})();
