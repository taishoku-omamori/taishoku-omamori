/* Optional, diagnosis-only measurement. This module does not read answers. */
(()=>{
 "use strict";
 const key="taishoku_quick_metrics_consent_v1";
 const by=id=>document.getElementById(id);
 const box=by("quickAnalyticsNotice"), toggle=by("quickAnalyticsSettings"), status=by("quickAnalyticsStatus");
 let decision=null;
 try{decision=localStorage.getItem(key)}catch{}
 let frame=null,ready=false,pending=[],sent=new Set(),started=false;
 const origin=location.origin;
 function show(open){box.hidden=!open;toggle.setAttribute("aria-expanded",String(open))}
 function update(){status.textContent=decision==="yes"?"現在：同意済み":decision==="no"?"現在：同意していません":"現在：未選択"}
 function flush(){
  if(!ready||!frame||decision!=="yes")return;
  for(const name of pending){frame.contentWindow.postMessage(name,origin);sent.add(name)}
  pending=[];
 }
 function queue(name){
  if(decision!=="yes"||sent.has(name)||pending.includes(name))return;
  pending.push(name);flush();
 }
 function enable(){
  if(frame)return;
  frame=document.createElement("iframe");
  frame.hidden=true;frame.title="任意のアクセス解析";frame.setAttribute("aria-hidden","true");
  frame.referrerPolicy="no-referrer";
  frame.src="/quick-metrics.html";
  document.body.append(frame);
  queue("quick_home_view");
 }
 window.addEventListener("message",e=>{
  if(frame&&e.origin===origin&&e.source===frame.contentWindow&&e.data==="omamori_metrics_ready"){ready=true;flush()}
 });
 function disable(){
  if(frame){frame.remove();frame=null}
  ready=false;pending=[];started=false;
 }
 function choose(value){
  decision=value;
  try{localStorage.setItem(key,value)}catch{}
  if(value==="yes")enable();else disable();
  update();show(false);
 }
 toggle.addEventListener("click",()=>show(box.hidden));
 by("quickAnalyticsAllow").addEventListener("click",()=>choose("yes"));
 by("quickAnalyticsDeny").addEventListener("click",()=>choose("no"));
 window.omamoriMetrics=Object.freeze({
  start(){if(decision==="yes"){started=true;queue("quick_start")}},
  complete(){if(decision==="yes"&&started)queue("quick_complete")}
 });
 update();show(decision!=="yes"&&decision!=="no");
 if(decision==="yes")enable();
})();
