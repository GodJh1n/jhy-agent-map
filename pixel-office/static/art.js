// Local vector icons and pixel-art rooms. Each canvas is paired with a labelled HTML control.
const paths = {
  layers: "M3 8l9-5 9 5-9 5z M3 12l9 5 9-5 M3 16l9 5 9-5",
  window: "M3 4h18v16H3z M7 16l4-5 3 3 2-2 3 4 M15 8h2",
  down: "M6 9l6 6 6-6", folder: "M3 7V5h6l2 2h10v12H3z",
  settings: "M3 6h10m4 0h4M3 12h3m4 0h11M3 18h10m4 0h4 M13 3v6 M7 9v6 M16 15v6",
  github: "M9 20c-4 1-4-2-6-2m12 4v-4c0-1-.3-1.5-1-2 3-.4 6-1.5 6-6 0-1.3-.5-2.5-1.4-3.4.3-.9.4-2.1-.2-3.4-1.7-.3-3.1.7-4 1.2a14 14 0 0 0-5 0c-1-.5-2.5-1.5-4.1-1.2-.6 1.3-.5 2.5-.2 3.4A5 5 0 0 0 4 10c0 4.5 2.8 5.6 6 6-.7.5-1 1.2-1 2v4",
  external: "M14 4h6v6 M20 4L10 14 M10 6H5v14h14v-5",
  floor: "M3 4h18v16H3z M11 4v7H3m8 3v6m0-9h10",
  flag: "M5 21V4m0 1c5-4 8 3 15 0v10c-6 3-10-3-15 0",
  chats: "M3 4h14v10H8l-5 4z M10 18h7l4 3V9",
  chat: "M3 4h18v12H9l-6 5z M7 8h10 M7 12h6",
  search: "M16 16l5 5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
  hand: "M7 12V6a1.5 1.5 0 0 1 3 0v5-8a1.5 1.5 0 0 1 3 0v8-7a1.5 1.5 0 0 1 3 0v8-4a1.5 1.5 0 0 1 3 0v6c0 4-2 7-6 7h-1c-3 0-4-2-6-4l-3-4c-1-2 1-3 2-2l3 2",
  refresh: "M20 8a8 8 0 0 0-14-3L3 8 M3 3v5h5 M4 16a8 8 0 0 0 14 3l3-3 M21 21v-5h-5",
  people: "M14 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M3 21v-2a7 7 0 0 1 14 0v2 M16 4a4 4 0 0 1 0 8 M18 15c2 1 3 3 3 6",
  chair: "M6 4h12v9H6z M4 16h16 M7 16v5 M17 16v5",
  check: "M4 12l5 5L20 6", plus: "M12 4v16 M4 12h16",
  arrow: "M4 12h15m-6-6 6 6-6 6", copy: "M8 8h12v13H8z M16 5V3H4v14h2",
  close: "M5 5l14 14 M19 5L5 19", grip: "M8 5h1m6 0h1 M8 12h1m6 0h1 M8 19h1m6 0h1",
};

export function icon(name, size=18) {
  const c=document.createElement("canvas");
  c.width=c.height=size*2;
  c.style.width=c.style.height=size+"px";
  c.className="icon"; c.ariaHidden="true";
  const g=c.getContext("2d"); g.scale(c.width/24,c.height/24);
  g.lineWidth=1.7; g.lineCap="round"; g.lineJoin="round"; g.strokeStyle="#fff";
  g.stroke(new Path2D(paths[name]));
  // A mask inherits the control's foreground, including hover and focus colors.
  const mask=document.createElement("span");
  mask.className="glyph"; mask.ariaHidden="true";
  mask.style.width=mask.style.height=size+"px";
  mask.style.maskImage="url("+c.toDataURL()+")";
  return mask;
}

export function brand(canvas) {
  const g=canvas.getContext("2d");
  const block=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  block(1,18,7,11,"#ecba70"); block(7,8,11,21,"#90d0b2"); block(17,3,12,26,"#e6ecbc");
  block(19,1,8,2,"#e6ecbc"); block(0,28,31,2,"#d6e9c9");
  for(const [x,y] of [[10,11],[14,11],[10,17],[14,17],[20,7],[24,7],[20,13],[24,13],[20,19],[24,19],[3,21]]) block(x,y,2,3,"#31584b");
  block(11,23,4,6,"#31584b"); block(21,24,4,5,"#31584b");
}

const themes={
  ideation: ["#e6cfac","#f1dfbd","#b98c66","#d6aa77","#438f77","#b66546","#523c36","#f1be91"],
  research: ["#c2d4d2","#dae5da","#8dacab","#b3c4b4","#4f878b","#577d88","#403e3b","#d59a70"],
  execution: ["#c1d2be","#dbe2c6","#8ca48a","#b7bea0","#637e62","#be7947","#613e31","#eab184"],
  understanding: ["#d5ccdc","#e7dddf","#ab9bb1","#c9b5b2","#827790","#8380a8","#56443f","#e6ae83"],
  review: ["#e0c5b8","#f1dbca","#ba9b8a","#cfae95","#b17b66","#a85a59","#4c3735","#c5916b"],
  "project-operations": ["#c2d2c3","#dce3ca","#8fa695","#b2bd9e","#698e78","#608676","#70614b","#efbe95"],
};

export function drawRoom(canvas, role, person=false, pose="still") {
  const g=canvas.getContext("2d");
  const [wall,light,edge,floor,accent]=themes[role];
  const ink="#454d43", wood="#a67652", honey="#c99c6b", cream="#f5e8c8";
  const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(x,y,dx,dy,n,c)=>{for(let i=0;i<n;i++)r(x+i*dx,y+i*dy,2,1,c);};
  const shade=(x,y,w)=>{r(x+2,y,w,2,"#0002");r(x,y+1,w+4,2,"#0001");};
  function plant(x,y,tall=false) {
    const h=tall?17:9;
    shade(x-7,y,13);r(x-5,y-7,11,7,"#986b50");r(x-7,y-9,15,3,"#cb976d");
    r(x-4,y-6,3,5,"#d2a67b");r(x,y-h-9,2,h,"#586747");
    for(const [dx,dy,s] of [[-6,5,6],[1,1,7],[-5,-3,5],[1,-7,6]]){
      r(x+dx,y-h-7+dy,s,4,"#50785b");r(x+dx+1,y-h-8+dy,s-2,2,"#86a66f");
    }
  }
  function books(x,y,n) {
    const cols=["#719a8c","#c98a63","#e2c784","#8797a8","#b37365"];
    for(let i=0;i<n;i++){const h=5+(i*3)%5;r(x+4*i,y-h,3,h,cols[i%5]);r(x+4*i,y-3,2,1,cream);}
  }
  function window(x,y,w) {
    r(x-2,y-2,w+4,20,"#a19579");r(x,y,w,16,"#91b6be");r(x+1,y+1,w-2,8,"#b7d7d3");
    r(x+4,y+4,8,1,"#e3ede0");r(x+7,y+3,3,1,"#e3ede0");
    for(let i=0;i<w-3;i+=4){let h=3+(i*7)%6;r(x+i+1,y+16-h,4,h,i%8?"#8faba6":"#7e9f9a");}
    r(x+Math.floor(w/2)-1,y,2,16,"#ede3c8");r(x,y+7,w,1,"#d7d7bc");r(x-3,y+16,w+6,3,"#c5a77f");
    r(x-3,y+16,w+6,1,cream);
  }
  function shelves(x,y,w) {
    r(x,y,w,26,"#826c56");r(x+2,y+2,w-4,21,"#a18a6a");
    books(x+3,y+12,Math.floor((w-6)/4));books(x+4,y+24,Math.floor((w-6)/4));
    r(x,y+12,w,2,"#dab98b");r(x,y+25,w,2,"#c7a278");r(x,y,w,2,"#dfc198");
  }
  function board(x,y,w,h,dark=false){
    r(x,y,w,h,wood);r(x+2,y+2,w-4,h-4,dark?"#58776c":"#c69a70");
    if(dark){r(x+5,y+6,12,1,"#c6ddc0");line(x+5,y+14,1,-1,6,cream);line(x+11,y+9,1,1,4,cream);r(x+w-11,y+7,6,1,cream);r(x+w-11,y+10,4,1,cream);}
    else {for(const [dx,dy,col] of [[4,4,cream],[13,7,"#d9e2bc"],[22,3,"#f0cb94"]]){
      r(x+dx,y+dy,7,7,col);r(x+dx+3,y+dy,1,1,"#a36a52");r(x+dx+1,y+dy+3,4,1,"#aa9a7b");
    }}
  }
  function monitor(x,y,w,h){
    r(x+1,y,w-2,h,ink);r(x,y+1,w,h-2,ink);r(x+2,y+2,w-4,h-5,"#669297");
    r(x+3,y+3,w-6,2,"#8bb4ad");r(x+4,y+6,Math.max(4,w-13),1,"#cde4c8");r(x+4,y+8,5,1,"#b3d1bd");
    r(x+Math.floor(w/2)-2,y+h,4,3,ink);r(x+w/2-5|0,y+h+2,10,1,"#637469");
  }
  // Back wall, skirting and staggered floorboards give each work bay a fixed perspective.
  r(0,0,160,78,wall);r(0,0,160,3,light);r(0,3,160,1,edge);
  for(let x=7;x<160;x+=23){r(x,4,1,29,light);r(x+1,4,1,29,"#fff1");}
  r(0,32,160,3,edge);r(0,35,160,2,light);r(0,37,160,41,floor);
  for(let j=0;j<5;j++){let y=39+j*9;r(0,y,160,1,"#52473722");r(0,y+1,160,1,"#fff2");
    for(let x=(j%2)*18+9;x<160;x+=37){r(x,y+1,1,8,"#52473722");r(x+6,y+5,8,1,"#fff2");}}
  if(role==="research" || role==="project-operations") shelves(7,5,30);
  else if(role==="understanding") board(6,7,35,19,true);
  else if(role==="execution"){
    r(6,6,35,20,"#8c9b86");r(8,8,31,16,"#b9bc9b");
    for(let x=10;x<38;x+=4)for(let y=10;y<23;y+=4)r(x,y,1,1,"#8c947a");
    for(const [x,h] of [[13,8],[20,6],[28,10]]){r(x,10,2,h,ink);r(x-1,10,4,2,"#dac28f");r(x-1,10+h,4,3,wood);}
  } else board(7,7,34,18);
  window(57,7,role==="understanding"?34:42);
  if(role==="project-operations"){
    for(const x of [117,132]){r(x,7,10,10,"#7d897a");r(x+1,8,8,8,cream);r(x+5,9,1,4,ink);r(x+5,12,3,1,ink);}
  }else if(role==="research"||role==="understanding"){
    r(116,19,32,2,wood);books(119,19,5);r(140,14,4,5,accent);
  }else{r(127,7,11,12,wood);r(128,8,9,10,cream);r(130,10,5,3,accent);r(130,15,4,1,wood);}
  // A cabinet, a rug and a potted plant flank the functional desk.
  r(38,56,85,16,accent);r(40,57,81,13,light);r(41,58,79,11,floor);
  for(let x=39;x<124;x+=4)r(x,72,1,1,accent);
  shade(12,59,22);r(12,41,23,17,"#877963");r(13,40,21,2,"#d4ba8e");
  for(const y of [43,50]){r(14,y,19,6,role==="execution"?"#a4b6a3":"#baa480");r(20,y+2,6,1,ink);}
  r(14,58,2,3,ink);r(30,58,2,3,ink);
  if(role==="research"||role==="review") books(15,40,4); else plant(22,40);
  plant(141,60,true);
  shade(47,60,65);r(49,43,4,17,"#8e7053");r(108,43,4,17,"#755e4d");r(49,43,63,6,"#9d7958");
  r(47,39,67,6,wood);r(49,37,63,3,honey);r(48,40,66,2,"#e2bd88");r(48,44,66,1,"#695b49");
  if(role==="execution"||role==="project-operations"){monitor(55,24,21,12);monitor(80,23,22,13);}
  else if(role==="understanding"||role==="ideation"){monitor(63,23,24,14);r(91,36,11,2,cream);r(93,34,9,2,"#d4b884");}
  else{monitor(68,23,24,14);books(53,37,3);}
  r(70,40,16,1,"#746e5a");r(70,41,16,1,"#ad9f81");r(103,34,4,4,"#f1e6c8");r(107,35,2,2,wood);
  // Castors and backrest are visible at both vacant and occupied workstations.
  shade(69,68,23);r(79,60,3,7,ink);r(72,66,17,2,ink);r(71,68,3,2,ink);r(87,68,3,2,ink);
  r(71,47,19,14,ink);r(73,46,15,12,accent);r(75,47,10,2,"#ffffff35");
  r(70,59,21,3,accent);r(68,56,3,5,ink);r(90,56,3,5,ink);
  if(person) drawPerson(g, role, pose);
}

const studioModels={ideation:0,research:3,execution:2,understanding:1,review:4,"project-operations":5};
const sheets=new Map();
function characterSheet(role) {
  if(!sheets.has(role)){
    const sheet=new Image();
    sheet.src="/characters/char_"+studioModels[role]+".png";
    sheets.set(role,{sheet,ready:sheet.decode()});
  }
  return sheets.get(role);
}

export function drawStudioAvatar(canvas,role,person,pose="still") {
  const g=canvas.getContext("2d");
  const frameKey=role+"/"+pose;
  canvas.dataset.frame=frameKey;
  g.clearRect(0,0,canvas.width,canvas.height);
  if(!person) return;
  const {sheet,ready}=characterSheet(role);
  function paint() {
    if(canvas.dataset.frame!==frameKey) return;
    const reading=["research","understanding","review"].includes(role);
    const frame=pose==="work" ? (reading?5:3) : 1;
    const x=4,y=3;
    g.imageSmoothingEnabled=false;
    g.fillStyle="#19182480";g.fillRect(5,33,15,2);
    g.drawImage(sheet,frame*16,0,16,32,x,y,16,32);
    if(pose==="raise") {
      // Lift the character's own sleeve and hand around its right shoulder.
      g.clearRect(x+12,y+20,4,5);
      g.save();g.translate(x+13,y+20);g.rotate(-3*Math.PI/4);
      g.drawImage(sheet,frame*16+11,19,4,6,-1,-1,4,6);g.restore();
    }
    canvas.dataset.model="loaded";
  }
  if(sheet.complete && sheet.naturalWidth) paint();
  else ready.then(paint,()=>{
    if(canvas.dataset.frame!==frameKey)return;
    g.save();g.scale(.7,.7);g.translate(-64,-22);drawPerson(g,role,pose);g.restore();
  });
}

function drawPerson(g,role,pose) {
  const [,,,,accent,shirt,hair,skin]=themes[role];
  const cream="#f5e8c8", ink="#454d43";
  const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const up=pose==="work"?1:0;
  r(74,60,5,7,"#555c54");r(82,60,5,7,"#49564e");r(73,66,7,2,hair);r(82,66,7,2,hair);
  r(72,49-up,17,13,shirt);r(74,47-up,13,4,shirt);r(77,47-up,6,4,cream);
  r(74,52-up,2,8,"#ffffff31");r(81,52-up,1,7,"#0002");
  r(69,51-up,4,7,shirt);r(69,57-up,4,3,skin);
  if(pose==="raise"){r(88,47,4,7,shirt);r(91,41,3,9,skin);r(90,39,5,4,skin);}
  else {r(88,51-up,4,7,shirt);r(88,57-up,4,3,skin);}
  r(77,43-up,7,6,skin);r(73,34-up,15,10,skin);r(75,43-up,11,3,skin);
  r(72,33-up,15,4,hair);r(74,30-up,11,3,hair);r(72,36-up,3,5,hair);
  r(85,35-up,3,4,hair);r(76,39-up,2,1,ink);r(83,39-up,2,1,ink);r(79,43-up,3,1,"#b67e62");
  if(role==="ideation"){r(70,31-up,17,4,"#b56548");r(74,28-up,12,4,"#d28a5f");r(68,34-up,15,2,"#96533e");}
  if(role==="research"||role==="review"){r(74,38-up,5,3,ink);r(81,38-up,5,3,ink);r(78,39-up,4,1,ink);r(75,39-up,3,1,"#c4d9ca");r(82,39-up,3,1,"#c4d9ca");}
  if(role==="execution"){r(71,32-up,18,3,"#d8a04f");r(75,29-up,11,4,"#e7b958");}
  if(role==="understanding"){r(70,33-up,4,6,hair);r(86,31-up,4,11,hair);r(88,40-up,3,3,accent);}
  if(role==="project-operations"){r(73,32-up,5,3,"#a99a7c");r(81,50-up,2,5,"#e2c789");}
}
