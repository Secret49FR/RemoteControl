const $=id=>document.getElementById(id);
let socket=null, lastBlob=null, active=false, lastPoint=null, serverBase="";
function setStatus(s,ok=false){$("status").textContent=s;$("status").style.color=ok?"#16834a":"#a33"}
function send(data){if(socket&&socket.readyState===WebSocket.OPEN)socket.send(JSON.stringify(data))}
function connect(){
  const base=$("server").value.trim().replace(/\/+$/,"");
  const token=$("token").value.trim();
  if(!base||!token){alert("Saisissez l'adresse et la clé d'accès.");return}
  serverBase=base;
  const wsUrl=base.replace(/^https:/,"wss:").replace(/^http:/,"ws:")+"/ws/desktop";
  socket=new WebSocket(wsUrl);socket.binaryType="blob";
  setStatus("Connexion…");
  socket.onopen=()=>{socket.send(JSON.stringify({token}));$("desktopPanel").hidden=false;setStatus("Connecté",true);active=true};
  socket.onmessage=e=>{
    if(e.data instanceof Blob){const url=URL.createObjectURL(e.data);const old=lastBlob;lastBlob=url;$("screen").src=url;$("screenHint").hidden=true;if(old)URL.revokeObjectURL(old)}
  };
  socket.onerror=()=>setStatus("Erreur de connexion");
  socket.onclose=()=>{active=false;setStatus("Déconnecté");$("desktopPanel").hidden=true};
}
$("connect").onclick=connect;
$("disconnect").onclick=()=>{if(socket)socket.close();};
$("sendText").onclick=()=>{send({action:"write",text:$("typing").value});$("typing").value=""};
$("typing").addEventListener("keydown",e=>{if(e.key==="Enter")$("sendText").click()});
document.querySelectorAll("[data-click]").forEach(b=>b.onclick=()=>send({action:"click",button:b.dataset.click}));
document.querySelectorAll("[data-key]").forEach(b=>b.onclick=()=>send({action:"key",key:b.dataset.key}));
document.querySelectorAll("[data-hotkey]").forEach(b=>b.onclick=()=>send({action:"hotkey",keys:b.dataset.hotkey.split(",")}));
$("scrollUp").onclick=()=>send({action:"scroll",amount:5});
$("scrollDown").onclick=()=>send({action:"scroll",amount:-5});
const pad=$("pad");
function point(e){const r=$("screen").getBoundingClientRect();const x=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));const y=Math.max(0,Math.min(1,(e.clientY-r.top)/r.height));return{x,y}}
pad.addEventListener("pointerdown",e=>{pad.setPointerCapture(e.pointerId);lastPoint={x:e.clientX,y:e.clientY}});
pad.addEventListener("pointermove",e=>{
  if(!lastPoint)return;
  const dx=(e.clientX-lastPoint.x)/pad.clientWidth;
  const dy=(e.clientY-lastPoint.y)/pad.clientHeight;
  lastPoint={x:e.clientX,y:e.clientY};
  // Relative movement is translated using the displayed desktop dimensions.
  const rect=$("screen").getBoundingClientRect();
  const current=window._cursor||{x:.5,y:.5};
  current.x=Math.max(0,Math.min(1,current.x+dx*2));
  current.y=Math.max(0,Math.min(1,current.y+dy*2));
  window._cursor=current;send({action:"move",x:current.x,y:current.y});
});
pad.addEventListener("pointerup",()=>lastPoint=null);
pad.addEventListener("pointercancel",()=>lastPoint=null);
pad.addEventListener("dblclick",()=>send({action:"click",button:"left"}));
