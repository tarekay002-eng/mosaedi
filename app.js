const $ = id => document.getElementById(id);
const DBKEY = "mosaedi_mvp_v1";
let state = JSON.parse(localStorage.getItem(DBKEY) || '{"messages":[],"projects":[],"files":[]}');
let pendingFiles = [];
function save(){ localStorage.setItem(DBKEY, JSON.stringify(state)); }
function toast(s){ const t=$("toast"); t.textContent=s; t.classList.add("show"); setTimeout(()=>t.classList.remove("show"),2300); }
function switchView(name){
  document.querySelectorAll(".view").forEach(v=>v.classList.remove("active"));
  $(name+"View").classList.add("active");
  document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===name));
  const titles={chat:["المحادثة","فكّر، خطّط، وابدأ مشروعك"],projects:["المشاريع","كل أفكارك وخططك بمكان واحد"],files:["ملفاتي","مرفقاتك المحفوظة محلياً"],settings:["الإعدادات","الخصوصية والصلاحيات"]};
  $("pageTitle").textContent=titles[name][0]; $("pageSubtitle").textContent=titles[name][1];
  $("sidebar").classList.remove("open");
  if(name==="projects") renderProjects(); if(name==="files") renderFiles();
}
document.querySelectorAll(".nav-item").forEach(b=>b.addEventListener("click",()=>switchView(b.dataset.view)));
$("menuBtn").onclick=()=>$("sidebar").classList.toggle("open");
function renderMessages(){
  const box=$("messages"); box.innerHTML="";
  state.messages.forEach(m=>{const el=document.createElement("div");el.className="message "+m.role;el.textContent=m.text;
    if(m.files?.length){const f=document.createElement("small");f.textContent="المرفقات: "+m.files.join("، ");el.appendChild(f);}
    box.appendChild(el);});
  box.scrollTop=box.scrollHeight; $("welcome").style.display=state.messages.length?"none":"block";
}
function addMessage(text,files=[]){state.messages.push({role:"user",text,files,at:Date.now()});save();renderMessages();
  const reply="وصل طلبك وتم حفظه في هذه النسخة المحلية. حالياً لا يوجد نموذج ذكاء اصطناعي متصل، لذلك لن أدّعي أنني نفّذت المهمة. الخطوة التالية هي تجهيز اتصال مجاني أو محلي آمن ثم تفعيل التنفيذ الحقيقي.";
  state.messages.push({role:"assistant",text:reply,at:Date.now()});save();renderMessages();}
function stageFiles(fileList){
  [...fileList].forEach(f=>{state.files.push({name:f.name,size:f.size,type:f.type||"ملف",at:Date.now()});pendingFiles.push(f.name);});
  save();renderAttachments();renderFiles();toast("تم تسجيل أسماء الملفات محلياً. النسخة الحالية لا ترفع محتواها إلى خادم.");
}
function renderAttachments(){ $("attachmentList").innerHTML=pendingFiles.map(n=>'<span class="attachment-chip">'+escapeHtml(n)+'</span>').join("");}
function escapeHtml(s){return s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
$("fileInput").onchange=e=>{stageFiles(e.target.files);e.target.value="";};
$("filesPageInput").onchange=e=>{stageFiles(e.target.files);e.target.value="";};
$("sendBtn").onclick=()=>{const t=$("messageInput").value.trim();if(!t&&!pendingFiles.length)return;addMessage(t||"أرسلت مرفقات.",pendingFiles);pendingFiles=[];renderAttachments();$("messageInput").value="";};
$("messageInput").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();$("sendBtn").click();}});
document.querySelectorAll(".suggestion").forEach(b=>b.onclick=()=>{$("messageInput").value=b.dataset.prompt;$("messageInput").focus();});
$("newChat").onclick=()=>{state.messages=[];save();renderMessages();switchView("chat");};
function renderProjects(){
 const grid=$("projectGrid");grid.innerHTML="";
 state.projects.forEach(p=>{const c=document.createElement("article");c.className="project-card";c.innerHTML='<div class="project-icon">▦</div><h3>'+escapeHtml(p.name)+'</h3><p>'+escapeHtml(p.description||"مشروع جديد")+'</p><small>أُنشئ '+new Date(p.at).toLocaleDateString("ar")+'</small>';grid.appendChild(c);});
 $("projectEmpty").style.display=state.projects.length?"none":"block";
}
$("addProject").onclick=()=>{const name=prompt("اسم المشروع الجديد:");if(!name?.trim())return;const description=prompt("وصف مختصر (اختياري):")||"";state.projects.push({name:name.trim(),description,at:Date.now()});save();renderProjects();toast("تم إنشاء المشروع محلياً.");};
function renderFiles(){const box=$("fileList");box.innerHTML="";state.files.forEach(f=>{const row=document.createElement("div");row.className="file-row";row.innerHTML='<span>▤</span><span>'+escapeHtml(f.name)+'</span><small>'+(f.size/1024).toFixed(1)+' KB</small>';box.appendChild(row);});$("filesEmpty").style.display=state.files.length?"none":"block";}
$("clearData").onclick=()=>{if(confirm("متأكد أنك تريد حذف كل المحادثات والمشاريع وسجل الملفات من هذا الجهاز؟")){localStorage.removeItem(DBKEY);state={messages:[],projects:[],files:[]};renderMessages();renderProjects();renderFiles();toast("تم مسح البيانات المحلية.");}};
if("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("./sw.js").catch(()=>{});
renderMessages();renderProjects();renderFiles();