
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getDatabase, ref, onValue, push, remove, set, update } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { getStorage, ref as sRef, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";
import { firebaseConfig } from "./firebase-config.js";
import { THEMES } from "./themes.js";
import { awardSVG } from "./icons.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);
const storage = getStorage(app);

const $ = (s)=>document.querySelector(s);

document.addEventListener("DOMContentLoaded", ()=>{
  const localTheme = localStorage.getItem("theme") || "royal";
  const localText = localStorage.getItem("textColor");
  const localPrimary = localStorage.getItem("primaryColor");
  const localBtnColor = localStorage.getItem("btnColor") || localPrimary || "#2150ff";
  const localBtnStyle = localStorage.getItem("btnStyle") || "solid";
  const localShape = localStorage.getItem("shape") || "rounded";
  const localDepth = localStorage.getItem("depth") || "soft";
  const localFont = localStorage.getItem("fontFamily") || "'Tajawal',system-ui,Arial";

  document.documentElement.setAttribute("data-theme", localTheme);
  if (localPrimary) document.documentElement.style.setProperty('--primary', localPrimary);
  if (localText) document.documentElement.style.setProperty('--text-override', localText);
  document.documentElement.style.setProperty('--btn-color', localBtnColor);
  document.body.setAttribute("data-btn-style", localBtnStyle);
  document.body.setAttribute("data-shape", localShape);
  document.body.setAttribute("data-depth", localDepth);
  document.body.style.fontFamily = localFont;

  const tgl = document.getElementById("modeToggle");
  if (tgl){
    tgl.checked = localTheme.includes("dark");
    tgl.addEventListener("change",(e)=>{
      const t = e.target.checked ? "velvet-dark":"royal";
      applyTheme({id:t});
      persistTheme({id:t});
    });
  }
});

function applyTheme(v){
  const id = v.id || 'royal';
  const prim = v.primary || getCSS('--primary') || '#2150ff';
  const text = v.text || getCSS('--text-override') || '';
  const btnColor = v.btnColor || localStorage.getItem("btnColor") || prim;
  const btnStyle = v.btnStyle || localStorage.getItem("btnStyle") || 'solid';
  const shape = v.shape || localStorage.getItem("shape") || 'rounded';
  const depth = v.depth || localStorage.getItem("depth") || 'soft';
  document.documentElement.setAttribute("data-theme", id);
  document.documentElement.style.setProperty('--primary', prim);
  document.documentElement.style.setProperty('--text-override', text);
  document.documentElement.style.setProperty('--btn-color', btnColor);
  document.body.setAttribute("data-btn-style", btnStyle);
  document.body.setAttribute("data-shape", shape);
  document.body.setAttribute("data-depth", depth);
}
function persistTheme(v){
  const id = v.id || localStorage.getItem("theme") || 'royal';
  const prim = v.primary || getCSS('--primary') || '#2150ff';
  const text = v.text ?? getCSS('--text-override') ?? '';
  const btnColor = v.btnColor || getCSS('--btn-color') || prim;
  const btnStyle = v.btnStyle || document.body.getAttribute('data-btn-style') || 'solid';
  const shape = v.shape || document.body.getAttribute('data-shape') || 'rounded';
  const depth = v.depth || document.body.getAttribute('data-depth') || 'soft';
  localStorage.setItem("theme", id);
  localStorage.setItem("primaryColor", prim);
  localStorage.setItem("textColor", text || '');
  localStorage.setItem("btnColor", btnColor);
  localStorage.setItem("btnStyle", btnStyle);
  localStorage.setItem("shape", shape);
  localStorage.setItem("depth", depth);
  set(ref(db,"settings/theme"), {theme:id, primary:prim, text, btnColor, btnStyle, shape, depth});
}
function getCSS(name){ return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }

/* INDEX */
if (location.pathname.endsWith("index.html") || location.pathname.endsWith("/")){
  const linksBox = $("#links");
  const adsSec = $("#adsSec");
  const adsText = $("#adsText");
  const honorsSec = $("#honorsSec");
  const honorGrid = $("#honorGrid");

  onValue(ref(db,"settings/theme"), (snap)=>{
    const v=snap.val(); if(!v) return;
    applyTheme(v); persistTheme(v);
  });

  onValue(ref(db,"links"), (snap)=>{
    linksBox.innerHTML = "";
    const data = snap.val() || {};
    const arr = Object.entries(data).map(([id,v])=>({id,...v})).sort((a,b)=>(a.order||0)-(b.order||0));
    const fallback = [
      {label:"جدول القطاع", url:"#", icon:"🗓️"},
      {label:"حجز الإجازات", url:"#", icon:"🌴"},
      {label:"تبديل المناوبات", url:"#", icon:"🔄"},
      {label:"التشييك اليومي", url:"#", icon:"☀️"},
      {label:"الاقتراحات", url:"#", icon:"💡"}
    ];
    (arr.length?arr:fallback).forEach(v=>{
      const a = document.createElement("a");
      a.className="quick-link"; a.href=v.url; a.target="_blank";
      a.innerHTML = `<span class="quick-icon">${v.icon||"🔗"}</span><span class="quick-label">${v.label}</span>`;
      linksBox.appendChild(a);
    });
  });

  onValue(ref(db,"ads"), (snap)=>{
    const data = snap.val()||{};
    const arr = Object.values(data);
    if (arr.length===0){ adsSec.classList.add("hidden"); return; }
    adsSec.classList.remove("hidden");
    adsText.textContent = " " + arr.map(a=>a.text).join("   •   ");
  });

  onValue(ref(db,"honor"), (snap)=>{
    honorGrid.innerHTML="";
    const data = snap.val()||{};
    const arr = Object.values(data);
    if (arr.length===0){ honorsSec.classList.add("hidden"); return; }
    honorsSec.classList.remove("hidden");
    arr.forEach(h=>{
      const div = document.createElement("div");
      div.className = "honor " + (h.style ? ("honor--"+h.style) : "");
      const clr = h.iconColor || getCSS('--icon-color') || '#ffd36e';
      const imgBlock = h.image ? `<div class="imgwrap"><img src="${h.image}" alt=""></div>` : "";
      div.innerHTML = `<div class="award">${awardSVG(h.badge||'crown', clr)}</div>${imgBlock}
        <div class="title">${h.title||""}</div>
        <div class="sub">${h.center||""}</div>
        <div class="names">${(h.names||[]).join("\n")}</div>`;
      honorGrid.appendChild(div);
    });
  });
}

/* LOGIN */
if (location.pathname.endsWith("login.html")){
  const email=$("#loginEmail"), pass=$("#loginPass"), go=$("#goLogin");
  go.addEventListener("click", ()=>{
    signInWithEmailAndPassword(auth, email.value, pass.value)
      .then(()=> location.href="admin.html")
      .catch(e=>alert("فشل الدخول: "+e.message));
  });
}

/* ADMIN */
if (location.pathname.endsWith("admin.html")){
  onAuthStateChanged(auth, (u)=>{
    if(!u){ location.href="login.html"; }
  });

  const logoutBtn = document.getElementById("logoutBtn");
  logoutBtn.addEventListener("click", ()=> signOut(auth));

  const themeSelect = $("#themeSelect"), themeGallery = $("#themeGallery");
  const primaryColor = $("#primaryColor"), textPicker = $("#textColorPicker");
  const btnColorPicker = $("#btnColorPicker"), btnStyleSelect = $("#btnStyleSelect");
  const shapeSelect=$("#shapeSelect"), depthSelect=$("#depthSelect");

  THEMES.forEach(t=>{
    const opt=document.createElement("option"); opt.value=t.id; opt.textContent=t.name; themeSelect.appendChild(opt);
    const card=document.createElement("div"); card.className="card"; card.style.cursor="pointer";
    card.innerHTML = `<div style="height:54px;border-radius:14px;background:linear-gradient(90deg, ${t.primary}, #ffffff33)"></div>
      <div style="margin-top:8px;font-weight:900">${t.name}</div>`;
    card.onclick=()=>{
      applyTheme(t);
      primaryColor.value=t.primary;
      textPicker.value = t.text || '#0f1531';
      btnColorPicker.value = t.btnColor || t.primary;
      btnStyleSelect.value = t.btnStyle || 'solid';
      shapeSelect.value = t.shape || 'rounded';
      depthSelect.value = t.depth || 'soft';
    };
    themeGallery.appendChild(card);
  });

  document.getElementById("randomTheme").addEventListener("click", ()=>{
    const idx = Math.floor(Math.random()*THEMES.length);
    const t = THEMES[idx];
    applyTheme(t);
    primaryColor.value=t.primary;
    textPicker.value = t.text || '#0f1531';
    btnColorPicker.value = t.btnColor || t.primary;
    btnStyleSelect.value = t.btnStyle || 'solid';
    shapeSelect.value = t.shape || 'rounded';
    depthSelect.value = t.depth || 'soft';
  });

  document.getElementById("saveTheme").addEventListener("click", async ()=>{
    const v = {
      id: themeSelect.value || 'royal',
      primary: primaryColor.value || '#2150ff',
      text: textPicker.value || '',
      btnColor: btnColorPicker.value || primaryColor.value,
      btnStyle: btnStyleSelect.value || 'solid',
      shape: shapeSelect.value || 'rounded',
      depth: depthSelect.value || 'soft',
    };
    applyTheme(v);
    persistTheme(v);
    alert("تم حفظ وتطبيق الثيم.");
  });

  document.getElementById("resetTheme").addEventListener("click", async ()=>{
    const v = { id:'royal', primary:'#2150ff', text:'', btnColor:'#2150ff', btnStyle:'solid', shape:'rounded', depth:'soft' };
    applyTheme(v);
    persistTheme(v);
  });

  onValue(ref(db,"settings/theme"), (snap)=>{
    const v=snap.val(); if(!v) return;
    themeSelect.value = v.theme || 'royal';
    primaryColor.value = v.primary || '#2150ff';
    textPicker.value = v.text || '';
    btnColorPicker.value = v.btnColor || v.primary || '#2150ff';
    btnStyleSelect.value = v.btnStyle || 'solid';
    shapeSelect.value = v.shape || 'rounded';
    depthSelect.value = v.depth || 'soft';
    applyTheme(v);
  });

  // ADS
  document.getElementById("addAd").addEventListener("click", async ()=>{
    const txt = document.getElementById("adText").value.trim(); if(!txt) return;
    await push(ref(db,"ads"), {text:txt, ts:Date.now()});
    document.getElementById("adText").value="";
  });
  const adsList = document.getElementById("adsList");
  onValue(ref(db,"ads"), (snap)=>{
    adsList.innerHTML=""; const data=snap.val()||{};
    Object.entries(data).forEach(([id,v])=>{
      const row=document.createElement("div"); row.className="quick-link";
      row.innerHTML=`<span class="quick-label">${v.text}</span>`;
      const del=document.createElement("button"); del.className="chip ghost"; del.textContent="حذف";
      del.onclick=()=> remove(ref(db,"ads/"+id));
      row.appendChild(del); adsList.appendChild(row);
    });
  });

  // HONOR
  let honorImageFile = null;
  const honorImageInput = document.getElementById("honorImage");
  honorImageInput.addEventListener("change",(e)=>{ honorImageFile = e.target.files[0] || null; });

  document.getElementById("addHonor").addEventListener("click", async ()=>{
    const title = document.getElementById("honorTitle").value.trim();
    const center = document.getElementById("honorCenter").value.trim();
    const names  = document.getElementById("honorNames").value.trim().split(",").map(s=>s.trim()).filter(Boolean);
    const badge  = document.getElementById("honorBadge").value;
    const style  = document.getElementById("honorStyle").value || "classic";
    const iconColor = document.getElementById("honorIconColor").value || '#ffd36e';
    if(!title) return alert("اكتب عنوان اللوحة");

    let imageURL = "";
    if (honorImageFile){
      const path = `honorImages/${Date.now()}_${honorImageFile.name.replace(/\s+/g,'_')}`;
      const storageRef = sRef(storage, path);
      await uploadBytes(storageRef, honorImageFile);
      imageURL = await getDownloadURL(storageRef);
    }

    await push(ref(db,"honor"), {title, center, names, badge, style, iconColor, image: imageURL, ts:Date.now()});
    ["honorTitle","honorCenter","honorNames"].forEach(id=>document.getElementById(id).value="");
    if (honorImageInput) honorImageInput.value="";
    honorImageFile=null;
  });

  const honorList = document.getElementById("honorList");
  onValue(ref(db,"honor"), (snap)=>{
    honorList.innerHTML=""; const data=snap.val()||{};
    Object.entries(data).forEach(([id,v])=>{
      const row=document.createElement("div"); row.className="quick-link";
      row.innerHTML = `<span class="quick-icon">🏆</span> <span class="quick-label">${v.title}</span>`;
      const del=document.createElement("button"); del.className="chip ghost"; del.textContent="حذف";
      del.onclick=()=> remove(ref(db,"honor/"+id));
      row.appendChild(del); honorList.appendChild(row);
    });
  });

  // LINKS + DnD
  const linksList=document.getElementById("linksList");
  document.getElementById("addLink").addEventListener("click", async ()=>{
    const label=document.getElementById("linkLabel").value.trim();
    const url=document.getElementById("linkURL").value.trim();
    const icon=document.getElementById("linkIcon").value.trim()||"🔗";
    if(!label||!url) return alert("أكمل الحقول");
    await push(ref(db,"links"), {label,url,icon, order:Date.now()});
    ["linkLabel","linkURL","linkIcon"].forEach(id=>document.getElementById(id).value="");
  });

  let dragId=null;
  function renderLinksAdmin(data){
    linksList.innerHTML="";
    const items=Object.entries(data).map(([id,v])=>({id,...v})).sort((a,b)=>(a.order||0)-(b.order||0));
    items.forEach((it)=>{
      const row=document.createElement("div"); row.className="quick-link"; row.draggable=true; row.dataset.id=it.id;
      row.innerHTML=`<span class="quick-icon">${it.icon||"🔗"}</span> <span class="quick-label">${it.label}</span>`;
      const del=document.createElement("button"); del.className="chip ghost"; del.textContent="حذف"; del.onclick=()=> remove(ref(db,"links/"+it.id));
      row.appendChild(del);

      row.addEventListener("dragstart", ()=>{ dragId=it.id; row.style.opacity=".6"; });
      row.addEventListener("dragend", ()=>{ row.style.opacity="1"; });
      row.addEventListener("dragover", (e)=>{ e.preventDefault(); row.style.outline="2px dashed var(--primary)"; });
      row.addEventListener("dragleave", ()=>{ row.style.outline="none"; });
      row.addEventListener("drop", async ()=>{
        row.style.outline="none"; if(!dragId || dragId===it.id) return;
        const ids=Array.from(linksList.children).map(n=>n.dataset.id);
        const updates={}; ids.forEach((id,idx)=> updates[id+'/order']=(idx+1)*1000 );
        await update(ref(db,'links'), updates);
      });

      linksList.appendChild(row);
    });
  }
  onValue(ref(db,"links"), (snap)=>{ renderLinksAdmin(snap.val()||{}); });
}
