import {brand, drawRoom, drawStudioAvatar, icon} from "./art.js";
import {setupProjectPicker} from "./project-picker.js";

const $ = id => document.getElementById(id);
function el(tag, cls="", value) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (value !== undefined) node.textContent = value;
  return node;
}
function button(label, action, cls="btn", glyph="") {
  const b = el("button", cls);
  b.type = "button";
  if (glyph) b.append(icon(glyph, 16));
  if (cls === "icon-btn") {
    b.ariaLabel = label;
    b.title = label;
  } else b.append(label);
  b.addEventListener("click", action);
  return b;
}
function countBox(value) { return el("span", "number", String(value).padStart(3, "0")); }
function title(t) { return t.title || "未命名对话"; }
function resident(t) { return t?.profile?.seat != null; }
function roleBy(id) { return model.office.roles.find(r => r.id === id); }
function chatBy(id) { return model.office.threads.find(t => t.threadId === id); }
function formatDate(value) {
  return new Date(value).toLocaleString("zh-CN", {hour12:false});
}
const signalLifetime = 60000;
function signal(t) {
  if(disconnected || model?.sync.mode !== "live") return null;
  const s = t.system;
  const age = Date.now() - Date.parse(s?.observedAt);
  return s?.connected && s.source && age >= -2000 && age < signalLifetime ? s : null;
}
function todo(t) {
  const rows = [];
  if (t.profile?.manual) rows.push({source:"人工", text:t.profile.manual});
  const s = signal(t);
  if (s?.state === "waitingOnApproval") rows.push({source:s.source, text:"等待审批"});
  if (s?.state === "waitingOnUserInput") rows.push({source:s.source, text:"等待输入"});
  return rows;
}
function runtime(t) {
  return {active:"执行中", idle:"空闲", waitingOnApproval:"等待审批",
    waitingOnUserInput:"等待输入"}[signal(t)?.state] || "状态未知";
}
function systemDetail(t) {
  const s=signal(t), report=t.system;
  let detail="当前数据源未提供实时运行或系统待办信号。";
  if(s) detail=s.source+" · "+formatDate(s.observedAt);
  else if(disconnected) detail="办公室服务连接中断。";
  else if(model.sync.mode!=="live") detail="当前显示本地快照。";
  else if(report?.connected===false) detail=(report.source || "状态来源")+"已断开。";
  else if(report?.source && Date.now()-Date.parse(report.observedAt)>=signalLifetime)
    detail=report.source+" 最后上报于 "+formatDate(report.observedAt)+"，已超过 60 秒。";
  else if(report) detail="缺少有效的来源或上报时间。";
  return "Codex · "+runtime(t)+"　"+detail;
}

let model = null;
const initialProject = new URLSearchParams(location.search).get("project") || "";
function initialView() {
  let value=new URLSearchParams(location.search).get("view");
  if(!value) { try { value=localStorage.getItem("codex-office.view"); } catch {} }
  return value==="studio" ? "studio" : "plan";
}
let view=initialView();
document.documentElement.dataset.view=view;
let sequence = 0, lastSync = 0, dialogThread = "", returnFocus = null;
let navigation = null, retryNavigation = null, navigationEpoch = 0;
let disconnected = false, signalTimer;
let scope = new URLSearchParams(location.search).get("scope")==="all" ? "all" : "local";
let located = "", editor = null;
const collapsedGroups = new Set();
let toastTimer, dragged = null;
let presentation = "";
const dialog = $("dialog"), body = $("dialog-body");
brand($("brand-art"));
document.querySelectorAll("[data-icon]").forEach(n => n.append(icon(n.dataset.icon)));
const updatePicker=setupProjectPicker(enterProject);

async function api(path, payload) {
  const options = payload === undefined ? {} : {
    method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(payload)
  };
  const response = await fetch(path, options);
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw Object.assign(Error(error.error || "本机服务暂时无法响应"), {status:response.status});
  }
  return response.json();
}
function toast(message) {
  if(dialog.open) {
    let note=body.querySelector(".dialog-notice");
    if(!note){note=el("p","quiet-text dialog-notice");note.setAttribute("role","status");body.append(note);}
    note.textContent=message; return;
  }
  $("toast").textContent = message;
  $("toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $("toast").hidden = true; }, 3000);
}
function warning(text) {
  $("source-warning").textContent = text;
  $("source-warning").hidden = !text;
}
function connectionLost() {
  disconnected=true;
  if(model) render(model);
  else { updatePicker([],"","",true); $("sync-mode").textContent="连接中断"; warning("无法连接本机服务，请重试同步。"); }
}
function writable(pid) {
  return !navigation && !!pid && model?.office?.id === pid;
}
function address(t) {
  return {projectId:t.projectId, hostId:t.hostId, threadId:t.threadId};
}
function resolveThread(target) {
  if(!writable(target.projectId)) return null;
  return model.office.threads.find(t=>t.hostId===target.hostId && t.threadId===target.threadId);
}
function navigationStatus(message="", retry=null) {
  retryNavigation=retry;
  $("navigation-message").textContent=message;
  $("retry-project").hidden=!retry;
  $("navigation").hidden=!message;
  const busy=!!navigation;
  $("navigation").dataset.state=busy?"pending":"failed";
  updatePicker(model?.projects || [],model?.office?.id || "",navigation?.pid || "");
  $("workspace").setAttribute("aria-busy",String(busy));
  for(const area of [$("workspace"),$("metrics"),document.querySelector(".hero-actions"),body]) area.inert=busy;
}
async function enterProject(pid, after=null) {
  if(!pid) return;
  const name=model?.projects.find(p=>p.id===pid)?.name || pid;
  navigationEpoch++;
  sequence++;
  dragged=null;
  if(model?.office?.id===pid) {
    navigation=null; navigationStatus();
    after?.(); return;
  }
  const intent={pid,name,after};
  navigation=intent;
  navigationStatus("正在进入 "+name+"…");
  await load(true,intent);
}
async function load(refresh=false, intent=null) {
  if(navigation !== intent) return;
  const serial=++sequence, pid=intent?.pid || model?.office?.id || initialProject;
  let state;
  try {
    state = refresh ? await api("/api/refresh", {projectId:pid})
      : await api("/api/office?project=" + encodeURIComponent(pid));
    if (serial !== sequence) return;
    if(intent && state.office?.id!==pid) throw Error("当前项目清单中没有此办公室");
  } catch (error) {
    if (serial !== sequence) return;
    if(intent) {
      navigation=null;
      navigationStatus("进入 "+intent.name+" 失败。当前办公室为 "+(model?.office?.name || "未载入")+"。",intent);
    }
    if(!state) connectionLost();
    return;
  }
  if(intent || (retryNavigation && state.office?.id===retryNavigation.pid)) {
    navigation=null;
    navigationStatus();
  }
  lastSync=Date.now(); disconnected=false;
  render(state);
  intent?.after?.();
}
function scheduleSignalExpiry() {
  clearTimeout(signalTimer);
  if(disconnected || model.sync.mode!=="live") return;
  const now=Date.now();
  let next=Infinity;
  for(const {system} of model.office?.threads || []) {
    if(!system?.connected || !system.source) continue;
    const observed=Date.parse(system.observedAt);
    const boundary=now < observed-2000 ? observed-2000 : observed+signalLifetime;
    if(boundary>now) next=Math.min(next,boundary);
  }
  if(Number.isFinite(next)) signalTimer=setTimeout(()=>render(model),Math.min(next-now,2147483647));
}
function render(next) {
  const prev = model, office = next.office, same = office?.id === prev?.office?.id;
  const oldById = new Map(same ? (prev?.office?.threads || []).map(t=>[t.threadId,t]) : []);
  model = next;
  if (!same) {
    located="";
    document.querySelector(".scene-viewport").scrollLeft=0;
    if (dialog.open) dialog.close();
    $("search").value = "";
  }
  updatePicker(next.projects,office?.id || "",navigation?.pid || "",next.sync.mode==="unavailable");
  const live = !disconnected && next.sync.mode === "live";
  $("sync-dot").className = live ? "" : "warn";
  $("sync-mode").textContent = disconnected ? "连接中断" : next.demo ? "演示数据" : {live:"本机 SQLite 已同步",cached:"本地快照",unavailable:"数据源不可用"}[next.sync.mode];
  $("sync-time").textContent = next.sync.capturedAt ? "采集于 "+formatDate(next.sync.capturedAt) : "";
  warning(disconnected ? "办公室服务连接中断。当前显示上次读取的资料，可重试同步。" : next.sync.problem ? next.sync.problem + (next.sync.capturedAt ?
    "。正在显示 "+formatDate(next.sync.capturedAt)+" 的快照。" : "。尚无可用的本机快照。") : "");
  $("workspace").hidden = !office; $("metrics").hidden = !office;
  $("settings").disabled = !office;
  scheduleSignalExpiry();
  if (!office) {
    $("project-name").textContent = live ? "暂无已登记项目" : "等待本机数据";
    $("office-root").textContent = ""; $("repo-action").replaceChildren(); return;
  }
  const query=new URLSearchParams({project:office.id,view});
  if(scope==="all") query.set("scope","all");
  if(location.search!=="?"+query) history.replaceState(null,"","?"+query);
  if (dialogThread && dialog.open) {
    const current=chatBy(dialogThread);
    if(!current) dialog.close();
    else {
      syncEditor(current);
      const status=body.querySelector(".status-detail");
      if(status) status.textContent=systemDetail(current);
    }
  }
  const key = JSON.stringify([view,scope,located,office,next.manualInbox,office.threads.map(t=>[runtime(t),todo(t)])]);
  if (same && presentation === key) return;
  presentation = key;
  const focused = document.activeElement?.dataset.focusKey;
  document.title = office.name + " · 对话办公室";
  $("project-name").textContent = office.name;
  $("office-root").textContent = office.root || "未登记根目录";
  const repo = office.repository;
  if (repo.url) {
    const a = el("a","btn primary"); a.href=repo.url; a.target="_blank"; a.rel="noopener noreferrer";
    a.title=repo.source+" · "+repo.url; a.append(icon("github",16),"GitHub",icon("external",13));
    $("repo-action").replaceChildren(a);
  } else $("repo-action").replaceChildren(button("GitHub · 待配置", settingsDialog, "btn", "github"));
  const seated = office.threads.filter(resident);
  const waiting = office.threads.filter(t => todo(t).length);
  const count=scope==="local" ? waiting.length : next.manualInbox.reduce((n,g)=>n+g.items.length,0);
  $("metrics").replaceChildren(...[
    ["people","入驻职员",seated.length],["chats","未入驻对话",office.threads.length-seated.length],
    ["flag","待你处理",count]
  ].map(([glyph,label,count]) => {
    const jump=glyph==="flag" && count>0;
    const box=jump ? button("",jumpToFirstTodo,"metric jump-metric") : el("div","metric");
    if(jump) {
      box.ariaLabel=label+" "+count+"，查看"+(scope==="local"?"本办公室":"所有办公室")+"第一条待办";
      box.dataset.focusKey="jump-todo";
    }
    const mark=el("span","metric-icon");
    const caption=el("span","metric-label",label);
    if(glyph==="flag" && scope==="all") caption.append(el("small","metric-scope","所有办公室"));
    mark.append(icon(glyph,19)); box.append(mark,caption,el("strong","",count));
    return box;
  }));
  $("zone-count").textContent = office.roles.length+" 个职责区";
  const studio=view==="studio";
  $("board-title").textContent=studio?"夜景工作室":"办公室平面图";
  $("view-plan").setAttribute("aria-pressed",String(!studio));
  $("view-studio").setAttribute("aria-pressed",String(studio));
  renderFloor(office.roles,seated,oldById);
  renderAttention(waiting,count);
  renderLobby();
  if (focused && !dialog.open) focusKey(focused);
}
function focusKey(key) {
  const target = document.querySelector('[data-focus-key="'+CSS.escape(key)+'"]');
  target?.focus({preventScroll:true});
  return target;
}
function reveal(node) {
  if(!node) return;
  node.focus({preventScroll:true});
  node.scrollIntoView({block:"nearest",inline:"nearest"});
}
function inboxKey(t) { return [scope,t.projectId,t.hostId,t.threadId].join("/"); }
function pendingRow(t,number,name,description,open) {
  const row=button("",open,"pending-row"), words=el("span");
  row.dataset.focusKey=inboxKey(t);
  if(number!=null) row.append(countBox(number));
  words.append(el("strong","",name),el("small","",description)); row.append(words);
  return row;
}
function openInboxItem(item) {
  const origin={key:inboxKey(item),group:item.projectId,index:model.manualInbox.findIndex(g=>g.projectId===item.projectId)};
  enterProject(item.projectId,()=>{
    const target=resolveThread(item);
    if(!target?.profile?.manual) {
      restoreFocus(origin); toast("这条人工待办已变更。"); return;
    }
    threadDialog(target,origin);
  });
}
function renderAttention(waiting,count) {
  const all=scope==="all", list=$("attention-list");
  $("scope-all").setAttribute("aria-pressed",String(all));
  $("scope-local").setAttribute("aria-pressed",String(!all));
  $("scope-note").hidden=!all;
  $("attention-count").textContent=count;
  list.replaceChildren();
  if(all) {
    for(const group of model.manualInbox) {
      const box=el("section","inbox-group"), rows=el("div","group-items");
      const head=button("",()=>{
        if(collapsedGroups.has(group.projectId)) collapsedGroups.delete(group.projectId);
        else collapsedGroups.add(group.projectId);
        rows.hidden=collapsedGroups.has(group.projectId);
        head.setAttribute("aria-expanded",String(!rows.hidden));
      },"group-heading");
      head.append(icon("down",12),el("strong","",group.name),el("span","",group.items.length));
      head.dataset.focusKey="group-"+group.projectId;
      rows.hidden=collapsedGroups.has(group.projectId); rows.id="items-"+group.projectId;
      head.setAttribute("aria-expanded",String(!rows.hidden)); head.setAttribute("aria-controls",rows.id);
      for(const t of group.items) {
        const row=pendingRow(t,t.number,t.name,group.name+" · 人工 · "+t.manual,()=>openInboxItem(t));
        row.ariaLabel=[group.name,String(t.number).padStart(3,"0"),t.name,"人工",t.manual].join(" · ");
        rows.append(row);
      }
      box.append(head,rows); list.append(box);
    }
  } else for(const t of waiting) {
    list.append(pendingRow(t,t.profile?.number,t.profile?.name || title(t),todo(t).map(x=>x.source+" · "+x.text).join(" / "),()=>threadDialog(t)));
  }
  if(!count) {
    const empty=el("div","empty-attention"); empty.append(icon("check",16),all?"所有办公室暂无人工待办":"暂无已知待办"); list.append(empty);
  }
}
function jumpToFirstTodo() {
  const first=$("attention-list").querySelector(".pending-row");
  if(first?.parentElement.hidden) first.closest(".inbox-group").querySelector(".group-heading").click();
  reveal(first);
}
function restoreFocus(origin) {
  if(!origin) return;
  if(origin.group) {
    const group=model.manualInbox[Math.min(origin.index,model.manualInbox.length-1)];
    const node=focusKey(origin.key) || focusKey("group-"+origin.group) || (group && focusKey("group-"+group.projectId)) || $("scope-all");
    reveal(node);
  } else if(origin.key) {
    const target=focusKey(origin.key);
    if(origin.locate) reveal(target);
    else if(!target && origin.key.startsWith("local/")) reveal($("scope-local"));
  } else if(origin.node?.isConnected) origin.node.focus({preventScroll:true});
}
function locateStation(target) {
  const t=resolveThread(target);
  if(!resident(t)) return;
  located=t.threadId;
  render(model);
  returnFocus={key:"staff-"+located,locate:true};
  dialog.close();
}
function renderFloor(roles,seated,oldById) {
  const floor=$("floor");
  if(view==="plan") {
    floor.replaceChildren(...roles.map(role=>room(role,seated,oldById)));
    return;
  }
  // The illustration has three workshops along the back wall and three across the aisle.
  const bands=[];
  let widest=0;
  for(let start=0;start<roles.length;start+=3) {
    const band=el("div","studio-band");
    let desksAcross=0;
    for(const role of roles.slice(start,start+3)) {
      const columns=Math.min(role.capacity,3);
      band.append(room(role,seated,oldById,columns));
      desksAcross+=columns;
    }
    band.style.setProperty("--desks-in-band",desksAcross);
    bands.push(band);
    widest=Math.max(widest,desksAcross);
  }
  floor.style.setProperty("--desks-across",widest);
  floor.replaceChildren(...bands);
}
function room(role, seated, oldById, columns=0) {
  const node=el("section","room");
  const members=seated.filter(t=>t.profile.role===role.id);
  node.dataset.role=role.id; node.ariaLabel=role.label+"职责区";
  if(members.length) node.classList.add("occupied");
  const pid=model.office.id;
  const head=button("",()=>pathDialog(role,pid),"room-head"), titles=el("span","room-titles");
  head.ariaLabel=role.label+"产出目录"; head.dataset.focusKey="path-"+role.id;
  titles.append(el("strong","",role.label),el("small","",role.english));
  head.append(el("span","role-mark"),titles,icon("folder",15)); node.append(head);
  const seats=new Map(members.map(t=>[t.profile.seat,t]));
  const studio=view==="studio", paint=studio?drawStudioAvatar:drawRoom;
  if(studio) node.style.setProperty("--desk-columns",columns);
  for(let n=0;n<role.capacity;n++) {
    const t=seats.get(n);
    const b=button("",()=>t ? threadDialog(t) : pickDialog(role),"station");
    if(studio && n>=columns) b.classList.add("aisle-desk");
    const c=el("canvas","scene"); c.width=studio?24:160; c.height=studio?36:78; c.ariaHidden="true";
    const info=el("span","seat-info");
    if(t) {
      b.dataset.focusKey="staff-"+t.threadId; b.dataset.thread=t.threadId;
      if(t.threadId===located) b.classList.add("located");
      b.ariaLabel=String(t.profile.number).padStart(3,"0")+" · "+t.profile.name+"，"+role.label+"职员详情";
      b.title=b.ariaLabel;
      const flagged=todo(t).length>0, state=runtime(t);
      const badge=el("small","state-badge"+(flagged?" is-waiting":state==="执行中"?" is-working":""),flagged?"待你处理":state);
      info.append(countBox(t.profile.number),el("strong","",t.profile.name),badge);
      makeDraggable(b,t);
      const old=oldById.get(t.threadId);
      const prior=new Set(old ? todo(old).map(x=>x.source+"|"+x.text) : []);
      const raised=old && todo(t).some(x=>!prior.has(x.source+"|"+x.text));
      const working=state==="执行中" && (!old || runtime(old)!==state);
      paint(c,role.id,true);
      if(!matchMedia("(prefers-reduced-motion: reduce)").matches && (raised||working)) {
        paint(c,role.id,true,raised?"raise":"work");
        setTimeout(()=>paint(c,role.id,true),raised?800:420);
      }
    } else if(role.reserved.includes(n)) {
      b.disabled=true; b.ariaLabel="工位资料待核对"; info.classList.add("vacant");
      info.append(icon("chair",13),"工位资料待核对"); paint(c,role.id,false);
    } else {
      b.ariaLabel=role.label+"空工位 "+(n+1)+"，选择入驻对话"; b.dataset.focusKey="empty-"+role.id+"-"+n;
      info.classList.add("vacant"); info.append(icon("chair",13),"空工位",icon("plus",13));
      paint(c,role.id,false);
    }
    b.append(c,info); node.append(b);
  }
  dropZone(node,t=>{
    if(!resident(t)) admitDialog(t,role.id);
    else if(t.profile.role!==role.id) edit(t,{action:"profile",name:t.profile.name,role:role.id},"已换至"+role.label+"工位");
  });
  return node;
}
function renderLobby() {
  if(!model?.office) return;
  const outside=model.office.threads.filter(t=>!resident(t));
  const q=$("search").value.trim().toLocaleLowerCase();
  $("lobby-count").textContent=outside.length;
  const rows=outside.filter(t=>(title(t)+" "+t.threadId+" "+(t.profile?.name || "")).toLocaleLowerCase().includes(q));
  const list=$("lobby-list"); list.replaceChildren();
  for(const t of rows) {
    const row=el("div","lobby-row"), words=el("span","row-text");
    row.dataset.thread=t.threadId;
    const main=button("",()=>threadDialog(t),"row-main");
    main.ariaLabel=title(t)+"，对话详情"; main.title=title(t); main.dataset.focusKey="gray-"+t.threadId;
    words.append(el("strong","",title(t)), el("small","",t.profile ?
      String(t.profile.number).padStart(3,"0")+" · "+t.profile.name : t.threadId.slice(0,8)+"…"+t.threadId.slice(-4)));
    main.append(icon("chat",16),words);
    const add=button("入驻 "+title(t),()=>admitDialog(t),"icon-btn","plus");
    row.append(main,add); makeDraggable(row,t); list.append(row);
  }
  if(!rows.length) list.append(el("p","empty-list",q?"没有匹配的对话":"所有可见对话均已入驻"));
  if(model.office.unindexed) list.append(el("p","quiet-text",model.office.unindexed+" 条归属记录缺少线程索引，待核对。"));
}
function makeDraggable(node,t) {
  node.draggable=true;
  node.addEventListener("dragstart",e=>{
    if(!resolveThread(t)) {e.preventDefault();return;}
    dragged={project:model.office.id,thread:t.threadId};
    e.dataTransfer.setData("text/plain",t.threadId);e.dataTransfer.effectAllowed="move";
  });
  node.addEventListener("dragend",()=>{dragged=null;document.querySelectorAll(".drop-target").forEach(n=>n.classList.remove("drop-target"));});
}
function dropZone(node,fn) {
  node.addEventListener("dragover",e=>{
    if(!writable(dragged?.project))return;
    e.preventDefault(); e.dataTransfer.dropEffect="move"; node.classList.add("drop-target");
  });
  node.addEventListener("dragleave",e=>{if(!node.contains(e.relatedTarget)) node.classList.remove("drop-target");});
  node.addEventListener("drop",e=>{
    e.preventDefault(); node.classList.remove("drop-target");
    if(!writable(dragged?.project))return;
    const t=chatBy(dragged.thread); dragged=null; if(t) fn(t);
  });
}
dropZone($("lobby"),t=>{if(resident(t))edit(t,{action:"leave"},"已移回未入驻对话，职员资料已保留");});

function showDialog(heading, tid="") {
  if(!dialog.open) {
    returnFocus={node:document.activeElement,key:document.activeElement?.dataset.focusKey};
  }
  editor=null; dialogThread=tid; $("dialog-title").textContent=heading; body.replaceChildren();
  if(!dialog.open) dialog.showModal();
}
function showError(error) {
  if(!dialog.open) {toast(error.message); return;}
  let area=body.querySelector(".error-text");
  if(!area){area=el("p","error-text");area.setAttribute("role","alert");body.append(area);}
  area.textContent=error.message;
}
async function edit(t, fields, message, pid=t?.projectId) {
  if(!writable(pid) || (t && !resolveThread(t)) || editor?.latest) return;
  const epoch=navigationEpoch, activeEditor=editor;
  const payload={projectId:pid,...fields};
  if(t) Object.assign(payload,address(t),{version:t.profile?.version || 0});
  try {
    const state=await api("/api/edit",payload);
    if(epoch!==navigationEpoch || !writable(pid) || state.office?.id!==pid) return;
    sequence++; disconnected=false;
    if(dialog.open && activeEditor===editor) dialog.close();
    render(state);toast(message);
  } catch(error){
    if(epoch!==navigationEpoch || !writable(pid)) return;
    if(error instanceof TypeError) connectionLost();
    showError(error);
    await load();
  }
}
function trackEditor(t,kind,fields={},suggested="ideation") {
  const baseline=Object.fromEntries(Object.entries(fields).map(([key,node])=>[key,node.value]));
  editor={t,kind,fields,baseline,suggested,latest:null};
}
function restartEditor(draft,t) {
  if(draft.kind==="identity" && resident(t)) editIdentityDialog(t);
  else if(draft.kind!=="detail" && !resident(t)) admitDialog(t,draft.suggested);
  else threadDialog(t);
}
function changedFields(draft) {
  return Object.entries(draft.fields).filter(([key,node])=>node.value!==draft.baseline[key])
    .map(([key,node])=>[key,node.value]);
}
function syncEditor(current) {
  const draft=editor;
  if(!draft || current.profile?.version===draft.t.profile?.version) return;
  if(!draft.latest && !changedFields(draft).length) {
    const focus=document.activeElement?.getAttribute("aria-label");
    restartEditor(draft,current);
    if(focus) body.querySelector('[aria-label="'+CSS.escape(focus)+'"]')?.focus({preventScroll:true});
    return;
  }
  draft.latest=current;
  let banner=body.querySelector(".draft-conflict");
  if(!banner) {
    banner=el("section","draft-conflict");
    const info=el("p"); info.setAttribute("role","status");
    const choices=el("div","detail-actions");
    choices.append(button("采用最新资料",()=>restartEditor(draft,draft.latest),"btn"));
    const keep=button("保留草稿继续编辑",()=>{
      const changes=changedFields(draft);
      restartEditor(draft,draft.latest);
      for(const [key,value] of changes) if(editor?.fields[key]) editor.fields[key].value=value;
    },"btn");
    keep.classList.add("keep-draft"); choices.append(keep);
    banner.append(info,choices); body.append(banner);
    for(const control of body.querySelectorAll("[data-writes]")) control.disabled=true;
  }
  const p=current.profile;
  banner.querySelector("p").textContent=p ?
    "另一页已更新至版本 "+p.version+"。"+String(p.number).padStart(3,"0")+" · "+p.name+" · "+roleBy(p.role).label+
    (resident(current)?"（已入驻）":"（未入驻）")+"。人工待办 · "+(p.manual || "无")+"。当前输入已保留。" :
    "另一页已更新，当前尚无职员档案。输入已保留。";
  banner.querySelector(".keep-draft").hidden=draft.kind==="identity" && !!p && !resident(current);
}
function field(label, input) {
  const f=el("label","field");input.setAttribute("aria-label",label);f.append(label,input);return f;
}
function input(value="",placeholder="",max=4096) {
  const i=el("input");i.value=value;i.placeholder=placeholder;i.maxLength=max;return i;
}
function choices(current) {
  const s=el("select");
  for(const r of model.office.roles){const o=el("option","",r.label+" · "+r.english);o.value=r.id;s.append(o);}
  s.value=current;return s;
}
function form(label, action, nodes) {
  const f=el("form","edit-form");
  const bar=el("div","form-buttons"), ok=el("button","btn primary",label);
  ok.dataset.writes="";
  ok.type="submit";bar.append(ok);f.append(...nodes,bar);
  f.addEventListener("submit",e=>{e.preventDefault();action();});body.append(f);
}
async function copy(value) {
  try { await navigator.clipboard.writeText(value); toast("已复制"); }
  catch {showError(Error("剪贴板不可用，可选中并复制下方的文字。"));}
}
function copyBox(value,label,cls) {
  const box=el("div",cls);box.append(el("code","",value || "未配置"));
  if(value)box.append(button("复制"+label,()=>copy(value),"icon-btn","copy"));return box;
}
function pathDialog(role,pid) {
  if(!writable(pid)) return;
  showDialog(role.label+"产出目录");
  body.append(copyBox(role.path,"绝对路径","path-box"),el("p","quiet-text",role.exists?"目录已建立":"目录尚未建立"));
  const val=input(role.mapping,role.path);
  form("保存目录",()=>edit(null,{action:"settings",role:role.id,path:val.value},"职责目录已保存",pid),[
    field("目录映射",val),el("p","quiet-text","可填绝对路径或相对产出根目录的路径。留空使用默认职责目录。")
  ]);
}
function settingsDialog() {
  if(!writable(model?.office?.id)) return;
  const o=model.office;
  showDialog("办公室设置");
  const root=input(o.config.root,o.root), git=input(o.config.github,o.repository.url || "https://github.com/所有者/仓库",512);
  const notes=o.repository.candidates.length>1?"检测到多个 GitHub 仓库，请指定本办公室的仓库。":"留空时使用项目可唯一确定的 GitHub 远端。";
  form("保存设置",()=>edit(null,{action:"settings",root:root.value,github:git.value},"办公室设置已保存",o.id),[
    field("产出根目录",root),el("p","quiet-text","职责目录位于本项目的已登记根目录内。"),
    field("GitHub 仓库",git),el("p","quiet-text",notes)
  ]);
  if(o.repository.candidates.length>1) body.append(el("p","quiet-text",o.repository.candidates.join(" · ")));
}
function pickDialog(role) {
  showDialog("选择入驻对话 · "+role.label);
  const chats=model.office.threads.filter(t=>!resident(t));
  if(!chats.length){body.append(el("p","quiet-text","本办公室暂无可入驻对话。"));return;}
  const box=el("div","picker");
  for(const t of chats) box.append(button(title(t),()=>admitDialog(t,role.id),""));
  body.append(box);
}
function admitDialog(t, suggested="ideation") {
  showDialog(t.profile?"恢复入驻":"登记职员",t.threadId);
  body.append(el("p","small-title",title(t)),copyBox(t.threadId,"聊天 ID","id-line"));
  if(t.profile){
    trackEditor(t,"admit",{},suggested);
    const p=t.profile;
    body.append(el("p","quiet-text","原档案 "+String(p.number).padStart(3,"0")+" · "+p.name+"，恢复到"+roleBy(p.role).label+"工位。"));
    body.append(button("恢复入驻",()=>edit(t,{action:"admit"},"原职员资料已恢复"),"btn primary"));return;
  }
  identityForm(t,suggested);
}
function identityForm(t, selected) {
  const name=input(t.profile?.name || "", "填写职员名字", 40); name.required=true;
  const role=choices(selected);
  trackEditor(t,"identity",{name,role},selected);
  form(t.profile?"保存职员资料":"确认入驻",()=>edit(t,{action:t.profile?"profile":"admit",name:name.value,role:role.value},
    t.profile?"职员资料已保存":"职员已入驻"),[field("职员名字",name),field("职责",role)]);
  name.focus();
}
function editIdentityDialog(t) {
  showDialog("编辑职员 · "+String(t.profile.number).padStart(3,"0"),t.threadId);
  identityForm(t,t.profile.role);
}
function threadDialog(t,origin=null) {
  if(!resolveThread(t)) return;
  const p=t.profile;
  showDialog(p?String(p.number).padStart(3,"0")+" · "+p.name:"对话详情",t.threadId);
  if(origin) returnFocus=origin;
  if(returnFocus?.group) {
    const context=el("div","inbox-context");
    context.append(el("span","",model.office.name),button("返回待办总览",()=>dialog.close(),"text-btn"));
    body.append(context);
  }
  trackEditor(t,"detail");
  body.append(el("strong","small-title",title(t)),copyBox(t.threadId,"聊天 ID","id-line"));
  const actions=el("div","detail-actions");
  const openChat=button(model.demo?"演示聊天":"打开原聊天",async()=>{
    if(!resolveThread(t)) return;
    try{await api("/api/open-thread",address(t));toast("已交给 Codex 打开");}
    catch(error){if(error instanceof TypeError && writable(t.projectId)) connectionLost();showError(error);}
  },"btn primary","external");
  if(model.demo) {
    openChat.disabled=true;
    openChat.title="这条聊天由演示模式生成";
  }
  actions.append(openChat);
  if(!resident(t)) actions.append(button(p?"恢复入驻":"登记入驻",()=>admitDialog(t),"btn","plus"));
  if(resident(t)) {
    const change=button("编辑或换岗",()=>editIdentityDialog(t),"btn","people");
    change.dataset.writes="";
    actions.append(button("定位工位",()=>locateStation(t),"btn","floor"),change);
  }
  body.append(actions);
  body.append(el("p","status-detail",systemDetail(t)));
  if(p) {
    const role=roleBy(p.role);
    body.append(el("h3","small-title",role.label+" · 产出目录"),copyBox(role.path,"绝对路径","path-box"));
    if(!role.exists)body.append(el("p","quiet-text","目录尚未建立"));
    const label=el("h3","small-title","人工待办");
    const note=el("textarea");note.maxLength=500;note.rows=2;note.value=p.manual;note.placeholder="记录需要你处理的事项";
    trackEditor(t,"detail",{manual:note});
    body.append(label,field("事项说明",note));
    const bar=el("div","detail-actions");
    bar.append(button(p.manual?"保存待办":"标记待你处理",()=>edit(t,{action:"manual",manual:note.value.trim() || "待你处理"},"人工待办已保存"),"btn","flag"));
    if(p.manual)bar.append(button("解除人工待办",()=>edit(t,{action:"manual",manual:""},"人工待办已解除"),"btn quiet"));
    for(const b of bar.children) b.dataset.writes="";
    body.append(bar);
  }
  if(resident(t)) {
    const leave=button("移回未入驻对话",()=>edit(t,{action:"leave"},"已移回侧栏，职员资料已保留"),"btn quiet");
    leave.dataset.writes=""; body.append(el("hr","divider"),leave);
  }
}
$("retry-project").addEventListener("click",()=>{if(retryNavigation) enterProject(retryNavigation.pid,retryNavigation.after);});
for(const value of ["local","all"]) {
  $("scope-"+value).addEventListener("click",()=>{scope=value; render(model);});
}
for(const mode of ["plan","studio"]){
  $("view-"+mode).addEventListener("click",()=>{
    view=mode;document.documentElement.dataset.view=view;
    try {localStorage.setItem("codex-office.view",view);} catch {}
    if(model)render(model);
  });
}
$("search").addEventListener("input",renderLobby);
$("settings").addEventListener("click",settingsDialog);
$("refresh").addEventListener("click",()=>load(true));
$("close").addEventListener("click",()=>dialog.close());
dialog.addEventListener("close",()=>{
  if(dialog.open) return;
  dialogThread=""; editor=null;
  restoreFocus(returnFocus); returnFocus=null;
});
setInterval(()=>{if(!document.hidden) load(true);},30000);
document.addEventListener("visibilitychange",()=>{
  if(document.hidden) return;
  if(model) render(model);
  if(Date.now()-lastSync>5000)load(true);
});
load(true);
