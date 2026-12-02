import {icon} from "./art.js";

// The office model owns navigation. This control only holds a search and a highlighted row.
export function setupProjectPicker(choose) {
  const $=id=>document.getElementById(id);
  const root=$("project-switch"), trigger=$("project-trigger"), panel=$("project-panel");
  const name=$("switch-name"), search=$("project-query"), list=$("project-options");
  const clear=$("project-clear"), empty=$("project-empty"), count=$("project-count");
  const template=$("project-option-template").content;
  template.querySelector(".project-folder").append(icon("folder",17));
  template.querySelector(".project-current").prepend(icon("check",13));
  let projects=[], current="", pending="", active="";

  function highlight(id,reveal=false) {
    const row=Array.from(list.children).find(n=>n.dataset.project===id);
    list.querySelector(".is-active")?.classList.remove("is-active");
    active=row?.dataset.project || "";
    if(!row) {search.removeAttribute("aria-activedescendant");return;}
    row.classList.add("is-active");
    search.setAttribute("aria-activedescendant",row.id);
    if(reveal) {
      const item=row.getBoundingClientRect(), bounds=list.getBoundingClientRect();
      if(item.top<bounds.top) list.scrollTop+=item.top-bounds.top;
      else if(item.bottom>bounds.bottom) list.scrollTop+=item.bottom-bounds.bottom;
    }
  }

  function draw(preferred,reveal=false) {
    const terms=search.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    const matches=projects.filter(p=>{
      const fields=[p.name,...p.roots].join("\n").toLocaleLowerCase();
      return terms.every(term=>fields.includes(term));
    });
    const rows=matches.map(p=>{
      const row=template.firstElementChild.cloneNode(true);
      row.dataset.project=p.id; row.id="project-option-"+encodeURIComponent(p.id);
      row.setAttribute("aria-selected",String(p.id===current));
      row.querySelector(".project-current").hidden=p.id!==current;
      row.querySelector(".project-loading").hidden=p.id!==pending;
      row.querySelector("strong").textContent=p.name;
      const directoryTerms=terms.filter(term=>!p.name.toLocaleLowerCase().includes(term));
      const fullPath=p.roots.find(r=>directoryTerms.every(term=>r.toLocaleLowerCase().includes(term))) || p.roots[0] || "未登记目录";
      const parts=fullPath.split("/").filter(Boolean);
      const compact=parts.length>3 ? "…/"+parts.slice(-2).join("/") : fullPath;
      row.querySelector(".project-path bdi").textContent=compact+(p.roots.length>1?" · "+p.roots.length+" 个目录":"");
      row.title=[p.name,...p.roots].join("\n");
      return row;
    });
    const scroll=list.scrollTop;
    list.replaceChildren(...rows);
    list.scrollTop=scroll;
    empty.hidden=!!rows.length;
    clear.hidden=!search.value;
    const tally=terms.length ? matches.length+" / "+projects.length : projects.length+" 个";
    if(count.textContent!==tally) count.textContent=tally;
    highlight(matches.some(p=>p.id===preferred)?preferred:matches[0]?.id,reveal);
  }

  function close(restoreFocus=false) {
    if(panel.hidden) return;
    panel.hidden=true;
    trigger.setAttribute("aria-expanded","false");
    search.setAttribute("aria-expanded","false");
    search.removeAttribute("aria-activedescendant");
    if(restoreFocus) trigger.focus({preventScroll:true});
  }

  function fitPanel() {
    if(panel.hidden || !window.visualViewport) return;
    const viewport=window.visualViewport;
    const available=viewport.offsetTop+viewport.height-panel.getBoundingClientRect().top-9;
    panel.style.maxHeight=Math.max(0,Math.floor(available))+"px";
  }

  function open(touch=false) {
    if(trigger.disabled) return;
    panel.hidden=false;
    trigger.setAttribute("aria-expanded","true");
    search.setAttribute("aria-expanded","true");
    search.value="";
    fitPanel();
    draw(pending || current,true);
    // On touch screens the list opens at full height until the user taps search.
    (touch?panel:search).focus({preventScroll:true});
  }

  function select(id) {
    if(!id) return;
    close(true);
    if(id!==(pending || current)) choose(id);
  }

  trigger.addEventListener("click",event=>{
    if(panel.hidden) open(event.pointerType==="touch");
    else close(true);
  });
  trigger.addEventListener("keydown",event=>{
    if(event.key==="ArrowDown" || event.key==="ArrowUp") {event.preventDefault();open();}
    else if(event.key==="Escape" && !panel.hidden) {event.preventDefault();close(true);}
  });
  search.addEventListener("input",()=>draw("",true));
  clear.addEventListener("click",()=>{
    search.value="";draw(pending || current,true);search.focus({preventScroll:true});
  });
  list.addEventListener("click",event=>select(event.target.closest("[data-project]")?.dataset.project));
  list.addEventListener("pointermove",event=>{
    const id=event.target.closest("[data-project]")?.dataset.project;
    if(event.pointerType==="mouse" && (event.movementX || event.movementY) && id && id!==active) highlight(id);
  });
  panel.addEventListener("keydown",event=>{
    if(event.isComposing || event.keyCode===229) return;
    if(event.key==="Escape") {event.preventDefault();close(true);return;}
    if(event.target!==search && event.target!==panel) return;
    const ids=Array.from(list.children,row=>row.dataset.project);
    const index=ids.indexOf(active);
    let next;
    switch(event.key) {
      case "Enter": event.preventDefault();select(active);return;
      case "ArrowDown": next=Math.min(index+1,ids.length-1);break;
      case "ArrowUp": next=Math.max(index-1,0);break;
      case "Home": if(search.value) return;next=0;break;
      case "End": if(search.value) return;next=ids.length-1;break;
      default:return;
    }
    event.preventDefault();search.focus({preventScroll:true});highlight(ids[next],true);
  });
  document.addEventListener("pointerdown",event=>{if(!root.contains(event.target)) close();});
  root.addEventListener("focusout",event=>{if(event.relatedTarget && !root.contains(event.relatedTarget)) close();});
  window.visualViewport?.addEventListener("resize",fitPanel);
  window.visualViewport?.addEventListener("scroll",fitPanel);

  return function update(items,currentId,pendingId,unavailable=false) {
    const changed=items!==projects || currentId!==current || pendingId!==pending;
    projects=items;current=currentId;pending=pendingId;
    const project=projects.find(p=>p.id===(pending || current));
    trigger.disabled=!projects.length;
    trigger.dataset.project=project?.id || "";
    trigger.classList.toggle("is-loading",!!pending);
    $("switch-label").textContent=pending?"正在进入":"切换项目";
    name.textContent=project?.name || (unavailable?"暂不可用":projects.length?"选择办公室":"暂无项目");
    trigger.title=(pending?"正在进入 ":"切换项目 · ")+name.textContent;
    if(trigger.disabled) close();
    else if(!panel.hidden && changed) draw(active);
  };
}
