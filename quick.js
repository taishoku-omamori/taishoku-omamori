"use strict";
(() => {
const $=id=>document.getElementById(id), form=$("quickForm"), fmt=n=>Math.round(n).toLocaleString("ja-JP")+"円", key="taishoku-omamori.plans.v1", transfer="taishoku-omamori.transfer.v2";
const state={stage:0,status:"",date:"",able:"",insurance:"",cash:"",life:""};
const urls={basic:"https://www.hellowork.mhlw.go.jp/insurance/insurance_basicbenefit.html",ill:"https://www.kyoukaikenpo.or.jp/benefit/injury_and_sickness_allowance/",housing:"https://corona-support.mhlw.go.jp/jukyokakuhokyufukin/index.html",pension:"https://www.nenkin.go.jp/service/kokunen/menjo/20150428.html",pensionFee:"https://www.nenkin.go.jp/service/kokunen/hokenryo/hokenryo.html",nhi:"https://www.mhlw.go.jp/stf/newpage_21517.html",tax:"https://laws.e-gov.go.jp/law/325AC0000000226/",nhiJoin:"https://www.mhlw.go.jp/stf/newpage_21539.html",npJoin:"https://www.nenkin.go.jp/service/kokunen/kanyu/20140710-04.html",leave:"https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/0000139508.html",voluntary:"https://www.kyoukaikenpo.or.jp/faq/voluntary_continuation/002/index.html",life:"https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/0000059425.html"};
const today=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Tokyo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
const dateAdd=(d,n)=>{const x=new Date(d+"T00:00:00Z");x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
const jaDate=d=>d?d.replace(/^(\d{4})-(\d{2})-(\d{2})$/,(_,y,m,n)=>y+"年"+Number(m)+"月"+Number(n)+"日"):"未入力";
const node=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e};
const link=(url,label)=>{const a=node("a",label);a.href=url;if(url.startsWith("https://")){a.target="_blank";a.rel="noopener noreferrer"}return a};
function focusAt(el){el.focus({preventScroll:true});el.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth",block:"start"})}
function changeStep(n){state.stage=n;$("starter").hidden=true;$("wizard").hidden=false;$("quickResult").hidden=true;$("homeIntro").hidden=false;$("shortcuts").hidden=true;$("shortLinks").hidden=true;document.querySelectorAll(".question").forEach((e,i)=>e.hidden=i!==n);$("stepNumber").textContent=(n+1)+" / 4";document.querySelectorAll(".progress-bars i").forEach((x,i)=>x.classList.toggle("on",i<=n));$("backStep").textContent=n===0?"最初の画面に戻る":"前の質問に戻る";$("continueStep").textContent=n===3?"診断結果を見る":"次へ";$("stepError").textContent="";focusAt(document.querySelector(".question:not([hidden]) h2"))}
function collect(){
 for(const name of ["status","able","insurance"]){state[name]=form.querySelector('input[name="'+name+'"]:checked')?.value||""}
 state.date=$("qDate").value;state.cash=$("qCash").value;state.life=$("qLife").value;
}
function validStep(){collect();let msg="";if(state.stage===0){if(!state.status)msg="退職前か退職後かを選択してください。";else if(state.date&&((state.status==="before"&&state.date<today())||(state.status==="after"&&state.date>today())))msg="退職日と退職前・退職後の選択を確認してください。";else if(state.date&&!$("qDate").checkValidity())msg="退職日を確認してください。"}if(state.stage===1&&!state.able)msg="現在の状態を選択してください。";if(state.stage===2&&!state.insurance)msg="加入期間を選択してください。分からない場合は「わからない」を選べます。";if(state.stage===3&&(!$("qCash").checkValidity()||!$("qLife").checkValidity()))msg="金額は0以上の貯金と、0より大きい生活費を入力してください。";$("stepError").textContent=msg;return !msg}
function card(name,priority,amount,deadline,reason,condition,office,docs,url,calc){return {name,priority,amount,deadline,reason,condition,office,docs,url,calc}}
function cards(){
 const s=state, ill=s.able==="ill", ready=s.able==="ready", insured=s.insurance==="year"||s.insurance==="half", unknown=s.insurance==="unknown";
 const basicReason=ill?"今は働けないため、基本手当より受給期間延長の相談を優先します。":ready?s.insurance==="year"?"加入期間の目安と求職できる状態から、受給要件を確認する候補です。":s.insurance==="half"?"離職理由等によって6ヶ月で対象になる場合があります。":unknown?"加入期間を離職票などで確認してください。":"通常の加入期間に不足する可能性があります。過去の加入期間や離職理由も確認してください。":"基本手当は働く意思と能力があり、仕事を探す方が対象です。";
 const basic=card("失業保険（基本手当）",ready&&(insured||unknown),"賃金・年齢・離職理由により計算","原則、退職翌日から1年間の受給期間",basicReason,"通常は離職前2年間に12ヶ月以上、倒産・解雇など一定の場合は離職前1年間に6ヶ月以上。加入月数の数え方、過去の受給、求職活動等も審査されます。65歳以上は別制度です。","住所地のハローワーク","離職票1・2、本人確認書類・マイナンバー確認書類、本人名義の口座情報など",urls.basic,"/unemployment");
 const sickness=card("傷病手当金（健康保険）",ill,"標準報酬月額の平均 ÷ 30 × 約2/3／日",s.status==="before"?"退職前に継続給付の条件を確認":"休業日ごとに翌日から2年で時効（早めに相談）",ill?"病気やケガで働けないため、加入していた健康保険へ確認しましょう。":"病気やケガで働けない場合に確認する制度です。","業務外の傷病で労務不能、連続3日の待期後4日目以降の休業、給与等の条件があります。退職後の継続には健康保険に継続1年以上加入し、退職日時点で受給中または受給できる状態であることなどが必要です。退職日に出勤しないことも確認。支給開始から通算1年6ヶ月が上限です。","加入中・退職前の健康保険（協会けんぽ、健康保険組合等）","支給申請書（本人・事業主・医師の記載欄）、保険者指定の書類",urls.ill,"/sickness");
 const ext=card("失業保険の受給期間延長",ill,"給付額ではなく、受給できる期間を延長","30日以上働けない場合、早期に申請",ill?"療養してから求職できるよう、受給期間を先に確認できます。":"病気・ケガ等で30日以上働けない場合の手続きです。","原則1年の受給期間に働けない期間を加え、最長3年間の延長が可能な場合があります。申請できる期間・書類・加入要件はハローワークへ。延長自体は現金給付ではありません。","住所地のハローワーク","受給期間延長申請書、離職票または受給資格者証、働けないことを確認できる書類など",urls.basic,null);
 const housing=card("住居確保給付金（家賃支援）",false,"実際の家賃・自治体上限まで","原則、離職・廃業から2年以内等の要件","賃貸住宅・世帯収入や資産の条件が未確認です。家賃の支払いが不安なら先に相談してください。","主な生計維持者の離職等、世帯収入・金融資産・活動要件を確認。家賃を原則3ヶ月（延長により最長9ヶ月）支援する制度です。貸主等へ直接支払われるのが原則です。","自治体の自立相談支援機関","本人確認書類、離職等の資料、賃貸契約書、世帯収入・預貯金の資料など",urls.housing,null);
 const np=card("国民年金保険料の免除・納付猶予",true,"全額免除の場合：月17,920円（2026年度）","国民年金への切替・納付が必要なら早めに相談","退職後に国民年金第1号になる場合、失業による特例免除等を確認できます。","所得・年齢等の審査があります。免除や猶予は将来の年金額に影響する場合があり、一部免除は残額の納付が必要です。加入状況は未確認です。","市区町村の年金窓口・年金事務所","基礎年金番号またはマイナンバー、本人確認書類、離職票等",urls.pension,null);
 const nhi=card("国民健康保険料の軽減・減免",true,"自治体・世帯所得・離職理由によって異なる","国保に加入する場合は切替時に相談","退職後の保険の選び方と、保険料の負担軽減を確認しましょう。","国保加入時の世帯所得による軽減、一定の離職理由の方の給与所得を30%として算定する特例、自治体の減免・猶予等があります。保険料そのものが一律70%減るわけではありません。","市区町村の国民健康保険窓口","健康保険資格喪失証明書、本人確認書類、雇用保険受給資格者証・通知等（軽減の場合）",urls.nhi,null);
 const tax=card("住民税の減免・徴収猶予",false,"自治体の審査によって異なる","納期限前に相談","収入が減って納付が難しいときは、納税通知書を確認してください。","退職しただけで免除されるわけではありません。所得や生活状況などの条件は自治体によって異なります。","課税元の市区町村の市税・納税相談窓口","納税通知書、収入・資産・離職の状況が分かる資料など",urls.tax,null);
 const funds=budget();if(funds&&funds.days<90){housing.priority=true;tax.priority=true}
 return ill?[sickness,ext,np,nhi,housing,tax,basic]:[basic,np,nhi,housing,tax,sickness,ext];
}
function budget(){if(state.cash===""||state.life==="")return null;const cash=Number(state.cash)*10000,monthly=Number(state.life)*10000;if(!Number.isFinite(cash)||!Number.isFinite(monthly)||cash<0||monthly<=0)return null;return {cash,monthly,days:Math.floor(cash/monthly*30+1e-8),months:cash/monthly}}
function makeSupport(c){const d=node("details",undefined,"support"+(c.priority?" priority":"")),su=node("summary"),box=node("div");box.append(node("span",c.priority?"確認したい制度":"条件を追加確認","status"),node("h3",c.name),node("p",c.amount,"amount"),node("p",c.deadline,"card-date"));su.append(box);const detail=node("div",undefined,"support-detail"),dl=node("dl");detail.append(node("p",c.reason),node("p",c.condition));for(const [a,b] of [["窓口",c.office],["必要書類の目安",c.docs]])dl.append(node("dt",a),node("dd",b));detail.append(dl,link(c.url,"公式情報・申請先を確認 ↗"));if(c.calc)detail.append(link(c.calc,"自分の金額を計算する →"));detail.append(node("p","制度確認：2026年12月26日／書類は窓口により異なります。","muted"));d.append(su,detail);return d}
function tasks(){
 const s=state, before=s.status==="before", d=s.date, b=budget(), list=[];
 const add=(title,when,desc,url,sort)=>list.push({title,when,desc,url,sort});
 function dated(n,plain){if(!d)return plain;const dt=dateAdd(d,n);return jaDate(dt)+" 目安"+(dt<today()?"（過ぎている場合は早めに相談）":"")}
 if(s.able==="ill")add("傷病手当金の条件を確認",before?"退職前に優先":"できるだけ早く","医師・加入していた健康保険に継続給付の条件や書類を確認。",urls.ill,-4);
 if(b&&b.days<30)add("家賃・生活費の無料相談","今日から相談可","資金が不足する前に、自治体の自立相談支援機関・福祉窓口へ。",urls.life,-5);
 add("会社から退職書類を受け取る",before?"退職日までに依頼": "未着なら早めに確認","離職票、健康保険資格喪失証明書、源泉徴収票など。",urls.leave,-2);
 add("健康保険・国民年金の切替",dated(14,"退職後14日以内が目安"),"国保・年金第1号への切替が必要な場合。扶養・任意継続も比較。",urls.nhiJoin,d?Date.parse(dateAdd(d,14))/86400000:14);
 add("任意継続を選ぶ場合の申請",dated(20,"資格喪失日から原則20日以内"),"任意継続は希望する場合のみ。加入条件と保険料を確認してください。",urls.voluntary,d?Date.parse(dateAdd(d,20))/86400000:20);
 if(s.able==="ill")add("基本手当の受給期間延長を相談","働けない期間が30日以上の場合は早めに","離職票を手元に、働けない状態についてハローワークへ。",urls.basic,-1);
 else if(s.able==="ready")add("ハローワークで基本手当を相談","離職票が届いたら早めに","求職・受給要件、離職理由と手続き日を確認。",urls.basic,-1);
 else add("基本手当・受給期間の確認","状況に応じて早めに","働けない理由や求職の予定についてハローワークへ。",urls.basic,-1);
 add("税・保険料の支払い相談","納期限前","所得・世帯状況に応じた免除・軽減・猶予の可能性を自治体へ相談。",urls.nhi,1e9);
 return list.sort((a,b)=>a.sort-b.sort);
}
function render(){collect();$("wizard").hidden=true;$("starter").hidden=true;$("homeIntro").hidden=true;$("shortcuts").hidden=true;$("shortLinks").hidden=true;$("quickResult").hidden=false;
 const b=budget();$("fundValue").textContent=b?(b.months>0&&b.months<.1?"1ヶ月未満": "約"+(Math.floor(b.months*10)/10).toLocaleString("ja-JP")+"ヶ月"):"未計算";$("fundDays").textContent=b?"約"+b.days.toLocaleString("ja-JP")+"日・収入を0円として試算":"貯金と生活費を入力すると計算できます。";
 $("fundWarning").textContent="給付金・将来の収入は加算していません。税・保険料が生活費に含まれない場合、実際の期間は短くなります。";
 $("overlap").hidden=state.able!=="ill";const all=cards();$("supportPriority").replaceChildren();$("supportOther").replaceChildren();for(const c of all)$(c.priority?"supportPriority":"supportOther").append(makeSupport(c));$("otherCount").textContent="その他の制度・条件を確認（"+all.filter(x=>!x.priority).length+"件）";$("otherDetails").open=false;
 $("taskList").replaceChildren();for(const t of tasks()){const item=node("div",undefined,"task"),dot=node("div",undefined,"task-dot"),content=node("div");content.append(node("b",t.when),node("h3",t.title),node("p",t.desc),link(t.url,"公式案内 ↗"));item.append(dot,content);$("taskList").append(item)}
 $("cashDetail").textContent=b?fmt(b.cash):"未入力";$("lifeDetail").textContent=b?fmt(b.monthly):"未入力";$("moneyFormula").textContent=b?"貯金 ÷ 毎月の生活費（1ヶ月30日換算）。一時支出・未入力の税保険料は別途考慮してください。":"金額なしでも制度・手続きは確認できます。";
 $("saveQuick").disabled=!b;$("saveMessage").textContent=b?"保存する場合のみ、回答と結果をこの端末に残します。":"貯金と生活費を入力するとプランを保存できます。";$("relatedPr").hidden=state.able!=="ready";focusAt($("resultTitle"))
}
function reset(){form.reset();Object.assign(state,{stage:0,status:"",date:"",able:"",insurance:"",cash:"",life:""});$("wizard").hidden=true;$("quickResult").hidden=true;$("starter").hidden=false;$("homeIntro").hidden=false;$("shortcuts").hidden=false;$("shortLinks").hidden=false;focusAt($("homeTitle"))}
function save(){const b=budget();if(!b)return;try{const raw=localStorage.getItem(key), list=raw?JSON.parse(raw):[];if(!Array.isArray(list))throw Error("保存形式");if(list.length>=3){$("saveMessage").textContent="3件保存済みです。保存プランのページで不要なものを削除してください。";return}
 const id=["A","B","C"].find(x=>!list.some(p=>p.id===x));const base=today(),date=state.date||base,starting=b.cash, reduced=Math.min(15000,Math.max(0,b.monthly-1000)),end=starting-12*b.monthly,savingEnd=starting-12*(b.monthly-reduced);
 const danger=m=>{const i=Math.floor(starting/m)+1;return i>12?"12ヶ月以内はマイナスなし":i+"ヶ月目にマイナス"};
 const p={id,name:"簡易診断 "+id,date,base,quick:{...state},form:{cash:state.cash,life:state.life,salary:"",retireDate:state.date,able:state.able==="ready"?"yes":state.able==="ill"||state.able==="other"?"no":"unknown",unwell:state.able==="ill"?"yes":"unknown"},summary:{monthly:b.monthly,starting,end,savingEnd,danger:danger(b.monthly),savingDanger:danger(b.monthly-reduced),days:b.days,hitCount:cards().filter(c=>c.priority).length}};
 localStorage.setItem(key,JSON.stringify([...list,p]));$("saveMessage").textContent="保存しました（"+(list.length+1)+"/3件）。保存プランから比較・呼び出しできます。";$("saveQuick").disabled=true;
 }catch{$("saveMessage").textContent="保存できませんでした。ブラウザの保存設定を確認してください。"}}
 $("startQuick").addEventListener("click",()=>{changeStep(0);window.omamoriMetrics?.start()});$("backStep").addEventListener("click",()=>{collect();if(state.stage>0)changeStep(state.stage-1);else reset()});form.addEventListener("submit",e=>{e.preventDefault();if(validStep()){if(state.stage===3){render();window.omamoriMetrics?.complete()}else changeStep(state.stage+1)}});
 $("editQuick").addEventListener("click",()=>changeStep(0));$("restartQuick").addEventListener("click",reset);$("saveQuick").addEventListener("click",save);
 $("toTasks").addEventListener("click",()=>{try{sessionStorage.setItem(transfer,JSON.stringify({type:"tasks",quick:{...state}}))}catch{}});
 $("toDetailed").addEventListener("click",()=>{try{sessionStorage.setItem(transfer,JSON.stringify({type:"detail",quick:{...state}}))}catch{}location.href="/simulator#diagnosis"});
 try{const r=JSON.parse(sessionStorage.getItem(transfer)||"null");sessionStorage.removeItem(transfer);if(r?.type==="quick"&&r.quick){const q=r.quick;for(const name of ["status","able","insurance"]){const el=[...form.querySelectorAll('input[name="'+name+'"]')].find(e=>e.value===q[name]);if(el)el.checked=true}for(const [id,v] of [["qDate",q.date],["qCash",q.cash],["qLife",q.life]])$(id).value=v||"";collect();render()}}catch{}
 // Preserve incoming deep links from the original one-page site.
 const legacy={"#result":"/simulator#result","#planPanel":"/plans","#progressPanel":"/tasks","#guide":"/guide","#faq":"/guide#faq","#unemployment-tool":"/unemployment","#sickness-tool":"/sickness","#benefit-tools":"/benefits","#restart-guide":"/guide#restart-guide","#actions":"/guide#restart-guide","#advanced":"/simulator#advanced","#about":"/guide#about","#contact":"/guide#contact","#privacy":"/guide#privacy"};
 if(legacy[location.hash])location.replace(legacy[location.hash]);
})();
