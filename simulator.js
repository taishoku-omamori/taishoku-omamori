"use strict";
const $=id=>document.getElementById(id), txt=(id,s)=>$(id).textContent=s;
const num=id=>$(id).value===""?null:Number($(id).value);
const yen=v=>Math.round(v).toLocaleString("ja-JP")+"円";
const man=v=>(Math.round(v/1000)/10).toLocaleString("ja-JP")+"万円";
const dayMS=86400000;
function todayJST(){
 const a=new Intl.DateTimeFormat("ja-JP",{timeZone:"Asia/Tokyo",year:"numeric",month:"numeric",day:"numeric"}).formatToParts(new Date());
 const p=k=>Number(a.find(x=>x.type===k).value);
 return new Date(Date.UTC(p("year"),p("month")-1,p("day")));
}
const plusDays=(d,n)=>new Date(d.getTime()+n*dayMS);
function plusMonths(d,n){
 const y=d.getUTCFullYear(),m=d.getUTCMonth()+n;
 const last=new Date(Date.UTC(y,m+1,0)).getUTCDate();
 return new Date(Date.UTC(y,m,Math.min(d.getUTCDate(),last)));
}
const fmt=d=>d.getUTCFullYear()+"年"+(d.getUTCMonth()+1)+"月"+d.getUTCDate()+"日";
const monthKey=d=>d.getUTCFullYear()+"-"+String(d.getUTCMonth()+1).padStart(2,"0");
const weekday=d=>d.getUTCDay()!==0&&d.getUTCDay()!==6;
function lastWork(d,leave){
 let p=new Date(d);
 while(!weekday(p))p=plusDays(p,-1);
 for(let i=0;i<leave;i++){do{p=plusDays(p,-1)}while(!weekday(p))}
 return p;
}
// MHLW: basic allowance formula and age caps, effective 2026-08-01.
function benefitDaily(gross,age){
 if(![29,34,39,44,59,64].includes(age)||!Number.isFinite(gross)||gross<=0)return 0;
 const cap=age===29?14900:age===59?18220:age===64?17400:16540;
 const w=Math.max(3203,Math.min(cap,Math.floor(gross/30+1e-8)));
 let value;
 if(w<5480)value=0.8*w;
 else if(age===64){
  value=w<=12120?Math.min(0.8*w-0.35*(w-5480)/(12120-5480)*w,0.05*w+12120*0.4):0.45*w;
 }else value=w<=13490?0.8*w-0.3*(w-5480)/(13490-5480)*w:0.5*w;
 return Math.max(2562,Math.floor(value+1e-8));
}
function benefitDays(months,age,reason){
 if(!["self","repeat","company"].includes(reason)||![29,34,39,44,59,64].includes(age)||!Number.isFinite(months))return 0;
 if(reason!=="company")return months<12?0:months<120?90:months<240?120:150;
 if(months<6)return 0;
 const row=age===29?[90,90,120,180,0]:age===34?[90,120,180,210,240]:age<=44?[90,150,180,240,270]:age===59?[90,180,240,270,330]:[90,150,180,210,240];
 return row[months<12?0:months<60?1:months<120?2:months<240?3:4];
}
// Standalone estimates never change, save or transmit the inputs/results of the main diagnosis.
function calcUnemployment(e){
 if(e)e.preventDefault();
 if(!$("unemploymentForm").checkValidity()){$("unemploymentForm").reportValidity();return}
 const age=num("uAge"),gross=num("uGross"),months=num("uYears"),reason=$("uReason").value;
 const invalidCombo=age===29&&months===240;
 const daily=benefitDaily(gross*10000,age),days=invalidCombo?0:benefitDays(months,age,reason);
 if(!daily||months===null)return;
 $("uResult").hidden=false;
 txt("uDaily",yen(daily)+"／日");
 txt("uDays",days?days+"日":"算出できません");
 txt("uTotal",days?yen(daily*days):"要確認");
 txt("uFirst",days?(reason==="company"?"約1ヶ月後":"約2ヶ月後"):"要確認");
 txt("uWait",days?(reason==="company"?"待期7日・給付制限なしと仮定。":"待期7日＋原則1ヶ月の給付制限。")+"その後の失業認定と振込日程によって変動します。":"加入期間・離職理由の認定結果によって異なります。");
 txt("uNotice",invalidCombo?"30歳未満・加入20年以上の組み合わせは公式の日数表では対象区分がありません。入力を確認してください。":!days?"入力された加入期間では通常の受給要件に不足する可能性があります。日額は参考値であり、総額・振込時期は算出していません。病気等による正当な理由のある離職などは別の条件が適用される場合があります。":"受給資格決定後からの日程です。退職日からではありません。離職票の到着・申込み・認定日・金融機関等で異なります。過去の加入期間や受給資格、失業認定により実額は変動し、全日数の受給は保証されません。");
}
function sicknessEstimate(monthly,months){
 const daily=Math.round(Math.round(monthly/30/10)*10*2/3);
 const period=months*30,payable=Math.max(0,period-3);
 return {daily,monthly:daily*30,total:daily*payable,period,payable};
}
function calcSickness(e){
 if(e)e.preventDefault();
 if(!$("sicknessForm").checkValidity()){$("sicknessForm").reportValidity();return}
 const gross=num("sGross"),months=num("sMonths");
 if(!Number.isFinite(gross)||gross<=0||!Number.isInteger(months)||months<1||months>18)return;
 const r=sicknessEstimate(gross*10000,months);
 $("sResult").hidden=false;
 txt("sTotal",yen(r.total));
 txt("sPeriod",months+"ヶ月（"+r.period+"日）療養した場合の合計目安");
 txt("sDaily",yen(r.daily)+"／日");
 txt("sMonthly",yen(r.monthly));
 txt("sFirst","初回の30日間は待期3日を差し引いた27日分で "+yen(r.daily*27)+" が目安。合計は無給で連続療養し、最初の3日を除く "+r.payable+" 日分です。すでに待期が成立している方の額や実際の暦日数は異なります。");
}
$("unemploymentForm").addEventListener("submit",calcUnemployment);
$("sicknessForm").addEventListener("submit",calcSickness);
function openLinkedTool(){
 const id=location.hash&&location.hash.slice(1);
 if(id==="unemployment-tool"||id==="sickness-tool")$(id).open=true;
}
document.addEventListener("click",e=>{
 const a=e.target.closest('a[href="#unemployment-tool"],a[href="#sickness-tool"]');
 if(a)$(a.getAttribute("href").slice(1)).open=true;
});
window.addEventListener("hashchange",openLinkedTool);
openLinkedTool();
const ads=$("ads");
let activeAdCount=0;
for(const a of ads.querySelectorAll("a[data-url]")){
 try{const u=new URL(a.dataset.url);if(!["https:","http:"].includes(u.protocol))throw Error();
 a.href=u.href;a.textContent=a.dataset.label;activeAdCount++;
 }catch{a.removeAttribute("href");a.setAttribute("aria-disabled","true");a.textContent="広告準備中";}
}
if(activeAdCount>0)txt("adStatus","広告リンクを掲載しています。");
$("pensionExample").addEventListener("click",()=>{$("pension").value=17920});
function fundingRank(days){
 if(days>=365)return ["S","ゆっくり休む備え","1年分以上の資金がある試算です。予定外の出費も確認しながら、自分のペースで。"];
 if(days>=180)return ["A","休養の余白あり","半年分以上の資金がある試算です。焦らず、体調と暮らしを優先してください。"];
 if(days>=90)return ["B","少し立ち止まれる","数ヶ月分の生活資金。支援や未確認の費用を整理すると、より安心できます。"];
 if(days>=30)return ["C","早めに支援を確認","資金の余裕は短めです。あなたが悪いわけではありません。無料の相談先も頼ってください。"];
 return ["D","ひとりで抱えないで","生活資金が1ヶ月未満の試算です。まず生活を守るために、公的な相談先に早めに連絡しましょう。"];
}
function cell(tr,value,label,cl){
 const e=document.createElement(label?"th":"td");if(label)e.scope="row";if(cl)e.className=cl;e.textContent=value;tr.append(e);
}
const val=id=>$(id).value;
const yes=id=>val(id)==="yes";
const iso=d=>monthKey(d)+"-"+String(d.getUTCDate()).padStart(2,"0");
function dateFrom(s){return s?new Date(s+"T00:00:00Z"):null}
function taxEstimate(mode,income,base,taxStatus,age,nhi){
 if(mode!=="auto")return {tax:num("tax"),health:num("health"),source:"手入力（全国対応）"};
 const rate=num("taxRate"),fixed=num("taxFixed"),credit=num("taxCredit")??0;
 const tax=taxStatus==="exempt"?0:taxStatus==="taxable"&&base!==null&&rate!==null&&fixed!==null?Math.round((Math.max(0,Math.floor(base/1000)*1000*rate/100-credit)+fixed)/12):null;
 const localRate=num("nhiRate"),localFixed=num("nhiFixed");
 // 全国共通の簡易方式。自治体の料率・固定額は利用者入力。軽減や上限を自動適用しない。
 let health=null;
 if(income!==null&&localRate!==null&&localFixed!==null&&nhi!=="no"){
  const b=Math.max(0,income-430000);
  health=Math.round((b*localRate/100+localFixed)/12);
 }
 return {tax,health,source:"全国対応の簡易概算（住民税は地域設定、国保は入力料率・固定額。上限・未確認の軽減等は未反映）"};
}
function toggleTax(){
 const auto=val("taxMode")==="auto";
 $("manualTax").hidden=auto;$("autoTax").hidden=!auto;
 for(const id of ["tax","health"])$(id).disabled=auto;
 for(const id of ["prevIncome","taxBase","taxStatus","taxRate","taxFixed","taxCredit","nhiRate","nhiFixed"])$(id).disabled=!auto;
}
$("taxMode").addEventListener("change",toggleTax);
toggleTax();
$("retireDate").min="1900-01-01";$("retireDate").max="2100-12-31";
function survive(cash,reserve,monthly){return monthly>0?Math.max(0,Math.floor(Math.max(0,cash-reserve)/monthly*30+1e-8)):null}
function calendarItem(date,title,info,link,label){
 const li=document.createElement("li"),b=document.createElement("b"),h=document.createElement("h4"),p=document.createElement("p"),l=document.createElement("label"),ck=document.createElement("input"),span=document.createElement("span");
 b.textContent=date;h.textContent=title;p.textContent=info;ck.type="checkbox";bindTask(ck,"calendar:"+title);span.textContent="確認できた";l.append(ck,span);li.append(b,h,p);
 if(link){const a=document.createElement("a");a.href=link;a.target="_blank";a.rel="noopener noreferrer";a.textContent=label;li.append(a)}
 li.append(l);$("calendar").append(li);
}
function schedule(base,r,leave,assumed,standalone=false){
 checklistDate=iso(r);
 $("calendar").replaceChildren();
 txt("scheduleIntro","退職日・退職予定 "+fmt(r)+(assumed?"（日付未入力のため仮の起点。実際の期限は要確認）":"")+"。"+(standalone?"診断すると入力に応じた日程・相談内容が表示されます。":leave===null?"有給を入力すると最終出社日も表示します。":"最終出社日（全日数消化の目安）："+fmt(lastWork(r,leave))+(lastWork(r,leave)<base?"（過去の日付。取得日を調整してください）":"")));
 if(yes("unwell")||(standalone&&checkState.done["calendar:体調と傷病手当金の相談"]))calendarItem("退職前に早めに","体調と傷病手当金の相談","主治医・加入中の健康保険へ。退職後も継続受給する条件（保険加入期間、待期、退職日の就労状況等）を退職前に確認。勤続年数（"+(num("tenure")===null?"未入力":num("tenure")+"年")+"）だけで継続健康保険の加入期間は判定できません。","https://www.kyoukaikenpo.or.jp/faq/benefit/002/","協会けんぽの案内");
 calendarItem(fmt(r),"退職日：会社へ返却・書類を依頼","社員証・鍵・貸与品・会社の資格確認書などを返却（マイナンバーカードは返さない）。離職票、健康保険資格喪失証明書、源泉徴収票、退職証明書が必要なら交付方法・送付先を確認。");
 calendarItem(fmt(plusDays(r,1))+" ～ "+fmt(plusDays(r,14))+"（目安）","役所：健康保険と年金","国保に加入する場合は資格喪失証明書等を持参。国民年金第1号への変更が必要な場合も手続きし、免除・猶予、国保軽減の相談を。扶養に入る場合は家族の勤務先へ。任意継続は資格喪失日から20日以内が原則。","https://www.nenkin.go.jp/service/kokunen/kanyu/20140710-04.html","国民年金の加入手続き");
 calendarItem(fmt(plusDays(r,10))+" ～ "+fmt(plusDays(r,14))+"頃","離職票の到着を確認","会社からの発送または条件を満たす場合の電子交付を確認。退職翌々日から10日を過ぎても届かなければ会社へ進捗確認、届かない場合はハローワークへ。","https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/0000139508.html","離職票・基本手当の公式Q&A");
 calendarItem("離職票の到着後","失業給付または受給期間延長の確認",standalone?"求職できる状態なら基本手当、すぐ働けない場合は受給期間延長についてハローワークに確認。":yes("able")?"働ける状態で求職する場合、住所地のハローワークで離職票等を提出。受給資格・離職理由を確認。":"今すぐ働く意思・能力がない場合は基本手当の受給要件を満たしません。ただし受給期間には期限があるので先に相談できます。病気等で30日以上働けない場合の受給期間延長について早めに相談。","https://www.hellowork.mhlw.go.jp/insurance/insurance_basicbenefit.html","基本手当・受給期間延長");
 calendarItem("退職前から相談可・困ったら早めに","家賃・生活費・納税の相談","家賃補助は自治体の自立相談支援機関、傷病手当金は加入していた健康保険、住民税の猶予・減免は市税窓口へ。離職票の到着を待たずに相談できます。","https://corona-support.mhlw.go.jp/jukyokakuhokyufukin/index.html","住居確保給付金の案内");
}
function supportCandidates(days,age,reason,years,needed,cash){
 const rent=num("rent"),hi=num("houseIncome"),ha=num("houseAssets"),hb=num("housingBase"),hc=num("housingCap"),oi=num("ownIncome");
 const housingKnown=[rent,hi,ha,hb,hc].every(x=>x!==null)&&rent>0;
 const housingHit=yes("rentMain")&&housingKnown&&hi<=hb+Math.min(rent,hc)&&ha<=Math.min(100,6*hb);
 const low=days<90||cash<needed||yes("hardship");
 const trainingKnown=[oi,hi,ha].every(x=>x!==null);
 const trainingHit=yes("study")&&yes("able")&&val("basicStatus")==="none"&&trainingKnown&&oi<=8&&hi<=30&&ha<=300;
 const eduHit=yes("study")&&years!==null&&((val("eduHistory")==="first"&&years>=1)||(val("eduHistory")==="repeat"&&years>=3));
 const pensionHit=yes("np")&&[29,34,39,44,59].includes(age)&&low;
 const nhiHit=yes("nhi")&&(reason==="company"||low||yes("unwell"));
 const make=(name,hit,desc,why,url)=>({name,hit,desc,why,url});
 return [
 make("傷病手当金（健康保険）",yes("unwell"),"病気やけがで仕事ができず、連続3日間の待期後も休み、給与が十分にない等の要件を満たす場合、標準報酬月額を基に計算した日額のおおむね3分の2が通算1年6ヶ月まで支給される可能性があります。退職後の継続には被保険者期間が継続1年以上、退職日に受給中または受給要件を満たす（退職日に出勤しない）等が必要。健康保険の傷病手当金と雇用保険の基本手当は原則として同じ期間に併給できません。病気等で30日以上働けない場合は受給期間延長をハローワークに相談。",""+(yes("unwell")?"体調・休職について回答があるため、退職前に保険者へ相談する候補。通院だけでは対象と確定しません。":"体調・休業・加入条件の確認が必要です。"),"https://www.kyoukaikenpo.or.jp/faq/benefit/002/"),
 make("住居確保給付金（家賃補助）",housingHit,"主な生計維持者が離職後2年以内等で、世帯収入・資産・活動要件を満たす場合、家賃（自治体上限あり）が原則3ヶ月、条件により最大9ヶ月支給される可能性があります。原則として貸主等へ直接支払われます。求職活動等の条件は自治体で確認。",housingHit?"入力した世帯収入・金融資産が基準額以内。活動・離職条件の確認が必要です。":housingKnown&&yes("rentMain")?"入力値では収入・資産基準のいずれかを上回ります。自治体に確認してください。":"家賃・世帯収入・金融資産・自治体基準と生計維持者を追加確認してください。","https://corona-support.mhlw.go.jp/jukyokakuhokyufukin/index.html"),
 make("国民年金の免除・納付猶予",pensionHit,"一定の所得要件等を満たす場合、全額・一部免除や20〜49歳の納付猶予の対象となる可能性があります。失業者本人の前年所得を審査から除く特例もあります。免除は本人・配偶者・世帯主、猶予は本人・配偶者の所得等を審査。未納放置では障害・遺族年金に影響することがあり、免除・猶予も将来の年金額に影響します。一部免除は残額納付が必要。",pensionHit?"国民年金への切替予定と資金・負担の状況から、免除等を相談する候補。":"第1号への切替・所得・年齢の確認が必要です。","https://www.nenkin.go.jp/service/kokunen/menjo/20150428.html"),
 make("国民健康保険料の軽減",nhiHit,"離職時65歳未満等で特定受給資格者・特定理由離職者（離職理由コード等）の要件を満たすと前年の給与所得を30/100とみなして計算する特例があります。保険料全額が70%引きになるわけではありません。低所得世帯には均等割等の7割・5割・2割軽減があり、任意継続・扶養との費用比較も可能。",nhiHit?"国保加入予定と退職理由・負担状況から相談する候補。離職理由と世帯所得による審査が必要です。":"国保加入予定・離職理由・世帯所得を確認してください。","https://www.mhlw.go.jp/stf/newpage_21517.html"),
 make("住民税の減免・徴収猶予",low||yes("unwell"),"住民税は原則前年の所得を基に課税されます。失業や病気等で納税困難な場合、自治体の条例・要件により減免・徴収猶予等を受けられる可能性があります。自己都合退職だけで免除はされません。納期限前に税窓口へ。",low||yes("unwell")?"生活資金または健康上の事情から納付相談の候補。地域の要件を確認。":"納付困難となった場合は早めに自治体へ。","https://laws.e-gov.go.jp/law/325AC0000000226/"),
 make("職業訓練受講給付金",trainingHit,"基本手当を受けられない方等がハローワークの認定を受け、本人収入月8万円以下・世帯収入月30万円以下・世帯金融資産300万円以下、出席・不動産・過去受給等の条件を満たす場合、月10万円の給付を受けながら原則無料の訓練を受けられる可能性があります。教材費等は別途必要。",trainingHit?"入力した収入・資産・基本手当・求職等の目安を満たしています。他の条件は要確認。":"今は休養優先で構いません。検討時に基本手当の受給状況、求職、世帯収入等を確認。","https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/koyou_roudou/koyou/kyushokusha_shien/index.html"),
 make("教育訓練給付金",eduHit,"指定講座の受講費用について、一般20%、特定一般は条件により最大50%、専門実践は基本50%から資格取得・雇用・賃金上昇等の要件で最大80%（上限あり）の給付を受けられる可能性があります。原則加入等3年以上、初回は一般等1年以上・専門実践2年以上。離職後の受講開始期限は原則1年以内等。受講前に資格・過去受給を確認。",eduHit?"学び直しの希望と加入期間から一部講座の相談候補。過去受給後の期間や講座ごとの要件を確認。":"学ぶ気力が戻ったときで大丈夫。加入期間・過去受給・指定講座を確認してください。","https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/koyou_roudou/jinzaikaihatsu/kyouiku.html"),
 make("生活福祉資金貸付制度",days<30,"低所得世帯等が審査を受けて生活再建のために利用できる可能性のある貸付制度です。緊急小口資金は無利子、総合支援資金は保証人ありなら無利子、なしなら原則年1.5%。返済が必要で、世帯状況・返済可能性等の審査があります。今すぐ食費等が不足する場合は自治体の福祉窓口にも相談してください。",days<30?"資金持続期間が30日未満のため早めに社会福祉協議会へ相談する候補。":"急な生活費不足に備えて相談先を知っておきましょう。","https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/hukushi_kaigo/seikatsuhogo/seikatsu-fukushi-shikin1/index.html")
 ];
}
function renderSupports(list){
 const n=list.filter(x=>x.hit).length;
 txt("supportCount",n+"件ヒット！（相談候補）");
 txt("supportDetail","全8制度のうち "+n+"件が入力内容に基づく相談候補。残り"+(8-n)+"件は条件の追加確認が必要です。");
 $("supports").replaceChildren();
 for(const x of [...list].sort((a,b)=>Number(b.hit)-Number(a.hit))){
  const card=document.createElement("div"),status=document.createElement("span"),h=document.createElement("h4"),why=document.createElement("p"),desc=document.createElement("p"),a=document.createElement("a");
  card.className="support-card"+(x.hit?" hit":"");status.className="status";status.textContent=x.hit?"相談候補":"条件を確認";h.textContent=x.name;why.textContent=x.why;why.className="soft";desc.textContent=x.desc;a.href=x.url;a.target="_blank";a.rel="noopener noreferrer";a.textContent="公式情報・相談先を確認";
  card.append(status,h,why,desc,a);$("supports").append(card);
 }
 return n;
}
function calculate(e){
 if(e)e.preventDefault();
 if(!$("form").checkValidity()){$("form").reportValidity();return}
 const base=todayJST(),selected=dateFrom(val("retireDate")),r=selected||base;
 const cash=num("cash")*10000,life=num("life")*10000,salary=num("salary")===null?null:num("salary")*10000;
 const age=Number(val("age"))||0,reason=val("reason"),years=num("years"),gross=num("gross");
 const {tax,health,source}=taxEstimate(val("taxMode"),num("prevIncome"),num("taxBase"),val("taxStatus"),age,val("nhi"));
 const pension=num("pension"),reserve=(num("reserve")||0)*10000,extra=(tax||0)+(health||0)+(pension||0),monthly=life+extra,gap=num("gap")??3;
 const needed=monthly*gap+reserve,days=survive(cash,reserve,monthly);
 const [rank,title,comment]=fundingRank(days);
 $("result").hidden=false;$("actions").hidden=true;$("detailRelated").hidden=!yes("able")||val("unwell")!=="no";$("urgent").hidden=days>=30;
 txt("days",days.toLocaleString("ja-JP")+"日");
 txt("deadline","今の貯金で生活できる目安： "+fmt(plusDays(base,days))+"（あと"+days+"日・予備費確保後）");
 $("bar").style.width=Math.min(100,days/180*100)+"%";
 const reduced=Math.min(15000,Math.max(0,life-1000)),after=survive(cash,reserve,monthly-reduced);
 txt("savingTip",reduced>0?"生活費を月"+yen(reduced)+"見直せるなら、休める期間はさらに＋"+Math.max(0,after-days).toLocaleString("ja-JP")+"日。食費・医療費など必要な支出を無理に削る必要はありません。":"これ以上、必要な生活費を無理に削る必要はありません。");
 $("rankBox").className="rank "+rank.toLowerCase();txt("rank",rank);txt("rankTitle",title);txt("rankText",comment+" ランクは資金の目安で、人の価値や退職の可否を示すものではありません。");
 const unknown=[["住民税",tax],["健康保険料",health],["年金",pension]].filter(x=>x[1]===null).map(x=>x[0]);
 txt("unknownNote",(unknown.length?"未確認："+unknown.join("・")+"。生活費に含まれない場合、実際に休める日数は短くなります。":"税・保険料は月割り予算です。")+" "+source+"。給付・賞与はカウントダウンに含めていません。");
 txt("needed",yen(needed));txt("needText","休養 "+gap+"ヶ月 ＋ 予備費 "+yen(reserve)+"。今の貯金との差："+(cash>=needed?"余裕 "+yen(cash-needed):"不足 "+yen(needed-cash)));
 txt("monthly",yen(monthly));txt("monthlyText","生活費 "+yen(life)+" ＋ 税・保険料等の入力済み分 "+yen(extra));
 const leave=num("leave");schedule(base,r,leave,!selected);
 $("rows").replaceChildren();
 const bonus=(num("bonus")||0)*10000,bMonth=val("bonusMonth");
 const plans=(r<base?[0]:[0,1,3,6]).map(m=>({d:plusMonths(base,m),label:m===0?"今すぐ":m+"ヶ月後",months:m}));
 if(selected&&selected>=base&&!plans.some(x=>+x.d===+selected))plans.push({d:selected,label:"希望日",months:Math.max(0,(selected-base)/dayMS/30)});
 for(const plan of plans){
  const d=plan.d,b=$("bonusOK").checked&&bMonth&&bMonth>=monthKey(base)&&bMonth<monthKey(d)?bonus:0,bal=cash+(salary===null?0:plan.months*(salary-life))+b,remaining=bal-needed,tr=document.createElement("tr");
  cell(tr,plan.label+"／"+fmt(d),true);
  cell(tr,salary===null&&plan.months>0?"月収未入力":man(bal),false,bal<0?"bad":"");cell(tr,salary===null&&plan.months>0?"月収未入力":(remaining<0?"不足 ":"残り ")+man(Math.abs(remaining)),false,remaining<0?"bad":"good");cell(tr,b?yen(b):"0円（未加算）");
  const last=leave===null?null:lastWork(d,leave);
  cell(tr,last===null?"未入力":last<base?leave+"日・要調整":leave+"日／"+fmt(last));
  cell(tr,(tax===null?"住民税 未確認":"住民税 "+yen(tax))+"／"+(health===null?"健康保険 未確認":"健康保険 "+yen(health)));$("rows").append(tr);
 }
 const months=years===null?0:Math.floor(years*12+1e-8),bd=benefitDays(months,age,reason),box=$("benefit");box.replaceChildren();
 if(yes("unwell")||!yes("able")||!$("eligible").checked||gross===null||years===null||!bd||val("basicStatus")==="none"){
  box.textContent=!yes("able")?"今は休養優先。基本手当は働く意思と能力があり求職中の方が対象です。病気等で30日以上働けない場合は受給期間延長を相談してください。":"未計算：年齢・額面月収・雇用保険の加入期間・離職理由・受給要件を確認してください。ハローワークで正式に判定されます。";
 }else{
  const daily=benefitDaily(gross*10000,age),apply=plusDays(r,num("applyLag")||14),waiting=plusDays(apply,7),start=plusMonths(waiting,reason==="company"?0:reason==="repeat"?3:1),first=reason==="company"?plusMonths(apply,1):plusDays(start,35);
  const b=document.createElement("b"),s=document.createElement("small");b.textContent=yen(daily)+"／日（"+bd+"日分）";
  s.textContent="満額の単純合計 "+yen(daily*bd)+"。退職日・退職予定 "+fmt(r)+"、求職申込想定 "+fmt(apply)+"、支給対象開始目安 "+fmt(start)+"、初回入金の仮置き "+fmt(first)+"。7日の待期・通常自己都合は原則1ヶ月の制限。認定・振込時期は個別に異なり、教育訓練等の制限解除・特例は未反映。2026年8月基準の金額で、将来の改定は未反映。資金には加えていません。";box.append(b,s);
 }
 const candidates=supportCandidates(days,age,reason,years,needed,cash);
 const hitCount=renderSupports(candidates);
 const monthsUntil=plans.find(x=>+x.d===+r)?.months??Math.max(0,(r-base)/dayMS/30);
 const paidBonus=$("bonusOK").checked&&bMonth&&bMonth>=monthKey(base)&&bMonth<monthKey(r)?bonus:0;
 const projection=buildProjection(cash+(salary===null?0:monthsUntil*(salary-life))+paidBonus-reserve,monthly,reduced);
 currentDiagnosis={form:captureForm(r),base:iso(base),date:iso(r),days,rank,title,needed,monthly,reserve,projection,hitCount,candidates:candidates.filter(x=>x.hit),unknown:unknown.join("・"),assumed:!selected};
 renderProjection(projection,r,!selected,unknown); updateProgress(); renderPrint();
 updateShareResult(days);
 txt("actionIntro",cash<needed?" まず無料の公的窓口を優先してください。":"");
 $("resultHeading").focus({preventScroll:true});$("result").scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
}
$("form").addEventListener("invalid",e=>{for(let p=e.target.parentElement;p;p=p.parentElement)if(p.tagName==="DETAILS")p.open=true},true);

// Sharing is local, opt-in, and contains only the displayed preview and canonical URL.
const SHARE_SITE="https://taishoku-omamori.taishoku-omamori.workers.dev/";
let shareDays=null,shareImageFile=null;
function sharePayload(){
 const include=$("shareIncludeDays").checked&&Number.isFinite(shareDays);
 const text=include?"退職お守りで退職後の生活資金を試算したら、目安は"+shareDays.toLocaleString("ja-JP")+"日でした（入力条件による概算）。退職後のお金や手続きも無料で確認できます。":"退職後、貯金で何日暮らせる？ 生活資金・公的支援・退職後の手続きを無料で確認できる「退職お守り」。登録不要。";
 return {include,text,url:SHARE_SITE,full:text+"\n"+SHARE_SITE};
}
function clearShareImage(){
 shareImageFile=null;
 $("shareImage").hidden=true;$("shareImage").removeAttribute("src");
 $("shareDownload").hidden=true;$("shareDownload").removeAttribute("href");
 $("shareImageNative").hidden=true;
}
function makeShareImage(){
 clearShareImage();
 const payload=sharePayload(),canvas=document.createElement("canvas");canvas.width=1080;canvas.height=720;
 const c=canvas.getContext("2d");if(!c){txt("shareStatus","このブラウザは画像作成に対応していません。文章の共有はできます。");return;}
 c.fillStyle="#172d36";c.fillRect(0,0,1080,720);
 c.fillStyle="#a9e1cd";c.fillRect(60,54,80,7);
 const font=(size,weight=400)=>{c.font=weight+" "+size+"px -apple-system, BlinkMacSystemFont, 'Hiragino Sans', Meiryo, sans-serif";};
 const line=(str,x,y,size,color,weight=400,max=960)=>{font(size,weight);c.fillStyle=color;c.fillText(str,x,y,max);};
 line("退職お守り",60,126,50,"#ffffff",700);
 line("退職後の生活資金シミュレーション",60,175,29,"#c1d9d6");
 c.fillStyle="#23454a";c.fillRect(60,220,960,280);
 if(payload.include){
  line("入力条件に基づく生活資金の目安",96,282,32,"#c1d9d6",500,888);
  line(shareDays.toLocaleString("ja-JP")+"日",96,409,112,"#b6efca",800,888);
  line("試算結果であり、退職の可否を示すものではありません。",96,465,24,"#d4e4e5",400,888);
 }else{
  line("退職後、貯金で",96,322,65,"#ffffff",700,888);
  line("何日暮らせる？",96,420,78,"#b6efca",800,888);
  line("生活費・公的支援・退職後の手続きを確認",96,465,28,"#d4e4e5",400,888);
 }
 line("無料・登録不要  ｜  退職お守り",60,576,34,"#ffffff",700);
 line(SHARE_SITE,60,636,24,"#c1d9d6",400);
 try{
  const data=canvas.toDataURL("image/png");if(!data.startsWith("data:image/png"))throw Error("PNG unavailable");
  $("shareImage").src=data;$("shareImage").alt=payload.include?"生活資金の目安 "+shareDays.toLocaleString("ja-JP")+"日・退職お守り":"退職後、貯金で何日暮らせる？ 退職お守り";
  $("shareImage").hidden=false;$("shareDownload").href=data;$("shareDownload").hidden=false;
  try{const binary=atob(data.split(",")[1]),bytes=Uint8Array.from(binary,ch=>ch.charCodeAt(0));shareImageFile=new File([bytes],"taishoku-omamori.png",{type:"image/png"});
   $("shareImageNative").hidden=!(typeof navigator.share==="function"&&typeof navigator.canShare==="function"&&navigator.canShare({files:[shareImageFile]}));
  }catch(_){shareImageFile=null;}
 }catch(_){txt("shareStatus","画像を作成できませんでした。文章の共有はできます。");}
}
function syncShare(){
 const payload=sharePayload();
 $("shareText").value=payload.full;
 const x=new URL("https://twitter.com/intent/tweet");x.searchParams.set("text",payload.text);x.searchParams.set("url",payload.url);
 $("share").href=x.href;$("shareLine").href="https://line.me/R/share?text="+encodeURIComponent(payload.full);
 $("shareNative").hidden=typeof navigator.share!=="function";
 txt("shareStatus","");
 clearShareImage();if($("shareImagePanel").open)makeShareImage();
}
function updateShareResult(days){
 shareDays=days;
 $("shareIncludeDays").checked=false;
 syncShare();
}
$("shareIncludeDays").addEventListener("change",syncShare);
$("shareImagePanel").addEventListener("toggle",()=>{if($("shareImagePanel").open)makeShareImage();});
$("shareCopy").addEventListener("click",async()=>{
 const message=sharePayload().full;
 try{if(!navigator.clipboard||!navigator.clipboard.writeText)throw Error("Clipboard unavailable");await navigator.clipboard.writeText(message);txt("shareStatus","共有文をコピーしました。");}
 catch(_){$("shareText").focus();$("shareText").select();$("shareText").setSelectionRange(0,message.length);txt("shareStatus","文章を選択しました。長押しメニューの「コピー」を押してください。");}
});
$("shareNative").addEventListener("click",async()=>{
 const p=sharePayload();try{await navigator.share({text:p.text,url:p.url});}catch(e){if(e.name!=="AbortError")txt("shareStatus","端末の共有を開けませんでした。X・LINEまたは文章コピーをご利用ください。");}
});
$("shareImageNative").addEventListener("click",async()=>{
 const f=shareImageFile;if(!f)return;
 try{await navigator.share({files:[f]});}catch(e){if(e.name!=="AbortError")txt("shareStatus","画像を共有できませんでした。PNG画像を保存するか、画像を長押ししてください。");}
});

// Free, optional, device-only planning. No network calls are used for these features.
const PLAN_KEY="taishoku-omamori.plans.v1", CHECK_KEY="taishoku-omamori.checks.v1";
let currentDiagnosis=null,planState=[],checkState={done:{},date:""},checklistDate="",storageWarning="";
const preTasks=[
 ["date","退職日・最終出社日・有給残日数を確認する"],
 ["budget","退職後の生活費・貯金・予備費を確認する"],
 ["bonus","賞与・退職金の支給条件を会社に確認する"],
 ["health","健康保険・年金の切替方法を確認する"],
 ["documents","離職票・資格喪失証明書などの交付方法を確認する"],
 ["consult","必要に応じて体調や傷病手当金を退職前に相談する"]
];
function makeEl(tag,value,cls){const n=document.createElement(tag);if(value!==undefined)n.textContent=value;if(cls)n.className=cls;return n}
function readLocal(key,fallback){try{const v=localStorage.getItem(key);return v===null?fallback:JSON.parse(v)}catch{storageWarning="端末内の保存データを読み込めませんでした。保存設定を確認してください。";return fallback}}
function writeLocal(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}}
function removeLocal(key){try{localStorage.removeItem(key);return true}catch{return false}}
function validDate(s){return typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(+dateFrom(s))&&iso(dateFrom(s))===s}
function captureForm(r){const state={};for(const f of $("form").querySelectorAll("input[id],select[id]"))state[f.id]=f.type==="checkbox"?f.checked:f.value;state.retireDate=iso(r);return state}
function buildProjection(raw,monthly,reduced){
 const starting=Math.round(raw),standard=[],saving=[];
 for(let m=0;m<=12;m++){standard.push(Math.round(starting-m*monthly));saving.push(Math.round(starting-m*(monthly-reduced)))}
 return {starting,monthly,reduced,standard,saving}
}
function firstDeficit(series){return series.findIndex(v=>v<0)}
function dangerText(series){const i=firstDeficit(series);return i===-1?"12ヶ月以内はマイナスなし":i===0?"退職時点で不足":i+"ヶ月目にマイナス"}
function svgEl(tag,attrs={},value){const el=document.createElementNS("http://www.w3.org/2000/svg",tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));if(value!==undefined)el.textContent=value;return el}
function niceStep(x){const mag=10**Math.floor(Math.log10(Math.max(1,x)));return [1,2,5,10].map(n=>n*mag).find(n=>n>=x)||mag*10}
function createChart(proj){
 const svg=svgEl("svg",{viewBox:"0 0 650 320",class:"asset-chart",role:"img","aria-label":"退職後0〜12ヶ月の資金残高。標準："+dangerText(proj.standard)+"、節約："+dangerText(proj.saving)});
 const all=[...proj.standard,...proj.saving,0],low=Math.min(...all),high=Math.max(...all);
 const step=niceStep(Math.max(10000,(high-low)/4)),min=Math.floor(low/step)*step,max=Math.max(min+step,Math.ceil(high/step)*step);
 const L=108,R=628,T=27,B=275,xx=m=>L+(R-L)*m/12,yy=v=>B-(B-T)*(v-min)/(max-min);
 svg.append(svgEl("title",{},"12ヶ月間の貯金残高（予備費除外）"));
 svg.append(svgEl("text",{x:10,y:17,fill:"#526762","font-size":15},"万円"));
 for(let v=min;v<=max+step/2;v+=step){
  const y=yy(v);svg.append(svgEl("line",{x1:L,x2:R,y1:y,y2:y,stroke:v===0?"#aa4934":"#dce5e2","stroke-width":v===0?2:1,"stroke-dasharray":v===0?"5 4":"none"}));
  svg.append(svgEl("text",{x:L-7,y:y+5,"text-anchor":"end","font-size":14,fill:v===0?"#a63d25":"#526762"},(v/10000).toLocaleString("ja-JP",{maximumFractionDigits:2})));
 }
 for(const m of [0,3,6,9,12]){svg.append(svgEl("line",{x1:xx(m),x2:xx(m),y1:T,y2:B,stroke:"#e3ebe7"}));svg.append(svgEl("text",{x:xx(m),y:B+23,"text-anchor":"middle","font-size":14,fill:"#526762"},m===0?"起点":m+"ヶ月"))}
 for(const [series,color,dash] of [[proj.standard,"#176a55","none"],[proj.saving,"#5264a6","8 5"]]){
  svg.append(svgEl("polyline",{points:series.map((v,i)=>xx(i)+","+yy(v)).join(" "),fill:"none",stroke:color,"stroke-width":3.6,"stroke-dasharray":dash,"stroke-linejoin":"round","stroke-linecap":"round"}));
  for(const m of [0,3,6,9,12])svg.append(svgEl("circle",{cx:xx(m),cy:yy(series[m]),r:3.4,fill:color}));
  const bad=firstDeficit(series);if(bad>=0)svg.append(svgEl("circle",{cx:xx(bad),cy:yy(series[bad]),r:6.2,fill:"#fff",stroke:color,"stroke-width":3}));
 }
 return svg
}
function chartContents(proj){
 const wrap=document.createDocumentFragment(),legend=makeEl("div",undefined,"chart-legend");
 for(const label of ["標準ルート","節約ルート","0円の危険ライン"])legend.append(makeEl("span",label));
 const sum=makeEl("div",undefined,"chart-summary");
 for(const [label,series] of [["標準ルート",proj.standard],["節約ルート",proj.saving]]){
  const p=makeEl("p");p.append(makeEl("b",label),document.createTextNode(dangerText(series)+"／12ヶ月後 "+man(series[12])));sum.append(p)
 }
 wrap.append(legend,createChart(proj),sum);return wrap
}
function renderProjection(proj,r,assumed,unknown){
 $("chartPanel").replaceChildren(chartContents(proj));
 txt("chartNote","退職日・退職予定 "+fmt(r)+(assumed?"（日付未入力のため本日を仮の起点）":"")+"。試算起点の生活用資金 "+yen(proj.starting)+"。毎月の支出は標準 "+yen(proj.monthly)+"、節約 "+yen(proj.monthly-proj.reduced)+"（月"+yen(proj.reduced)+"の固定費見直しを仮定）。在職中の貯金（手取り入力時のみ）・確認済み賞与と予備費を反映。退職済みの場合は今の貯金を起点とします。給付・退職金・再就職収入は含まない一定支出の試算です。"+(proj.reduced<15000?"必要な生活費を削らないよう、見直し額は最大1.5万円に制限しています。":"無理のない固定費見直しができる場合のみの参考値です。")+(unknown.length?" 未確認の費用（"+unknown.join("・")+"）は未加算です。":""));
 $("chartRows").replaceChildren();
 for(let i=0;i<=12;i++){const tr=makeEl("tr");cell(tr,i===0?"起点":i+"ヶ月目",true);cell(tr,yen(proj.standard[i]),false,proj.standard[i]<0?"bad":"");cell(tr,yen(proj.saving[i]),false,proj.saving[i]<0?"bad":"");$("chartRows").append(tr)}
}
function bindTask(ck,key){
 ck.dataset.task=key;ck.checked=checkState.done[key]===true;
 ck.addEventListener("change",()=>{if(ck.checked)checkState.done[key]=true;else delete checkState.done[key];
 checkState.date=checklistDate;const ok=writeLocal(CHECK_KEY,checkState);
 txt("checkStatus",ok?"進捗をこの端末に保存しました。":"端末への保存に失敗しました。この画面内のチェックは使えます。");
 updateProgress();
 if(currentDiagnosis)renderPrint();
 });
}
function updateProgress(){
 const inputs=[...$("progressPanel").querySelectorAll("input[data-task]")];
 txt("progressCount",inputs.filter(x=>x.checked).length+" / "+inputs.length+" 項目完了");
}
function buildPre(){for(const [key,label] of preTasks){
 const li=makeEl("li"),l=makeEl("label"),ck=makeEl("input");ck.type="checkbox";bindTask(ck,"pre:"+key);l.append(ck,makeEl("span",label));li.append(l);$("preChecklist").append(li)
}}
function resetProgress(message){
 checkState={done:{},date:""};for(const ck of $("progressPanel").querySelectorAll("input[data-task]"))ck.checked=false;updateProgress();
 const ok=removeLocal(CHECK_KEY);txt("checkStatus",ok?message:"端末内データを削除できませんでした。ブラウザ設定から削除してください。");if(currentDiagnosis)renderPrint();return ok
}
function validPlan(x){return !!(x&&typeof x.name==="string"&&typeof x.id==="string"&&validDate(x.date)&&validDate(x.base)&&x.form&&typeof x.form==="object"&&x.summary&&typeof x.summary==="object"&&["monthly","starting","end","days","hitCount","savingEnd"].every(k=>Number.isFinite(x.summary[k]))&&typeof x.summary.danger==="string"&&typeof x.summary.savingDanger==="string")}
function renderPlans(){
 $("planEmpty").hidden=planState.length>0;$("planTable").hidden=!planState.length;$("clearPlans").disabled=!planState.length;
 $("planHead").replaceChildren();$("planBody").replaceChildren();
 if(!planState.length)return;
 const head=makeEl("tr");head.append(makeEl("th","比較項目"));for(const p of planState){const h=makeEl("th",p.name);h.scope="col";head.append(h)}$("planHead").append(head);
 const rows=[
 ["退職日・予定日",p=>p.quick&&!p.quick.date?"未入力":fmt(dateFrom(p.date))],["試算方式",p=>p.quick?"簡易（入力済み生活費のみ）":"詳細"],["試算日",p=>fmt(dateFrom(p.base))],
 ["試算起点の生活用資金",p=>man(p.summary.starting)],["毎月の支出",p=>yen(p.summary.monthly)],
 ["標準：不足時期",p=>p.summary.danger],["標準：12ヶ月後",p=>man(p.summary.end)],
 ["節約：不足時期",p=>p.summary.savingDanger],["節約：12ヶ月後",p=>man(p.summary.savingEnd)],
 ["今日から休める目安",p=>p.summary.days+"日"],["公的支援の相談候補",p=>p.summary.hitCount+"件"]
 ];
 for(const [label,get] of rows){const row=makeEl("tr");cell(row,label,true);for(const p of planState)cell(row,get(p));$("planBody").append(row)}
 const row=makeEl("tr");cell(row,"操作",true);for(const p of planState){
 const td=makeEl("td"),load=makeEl("button","呼び出す"),del=makeEl("button","削除","outline delete-plan");load.type=del.type="button";load.setAttribute("aria-label",p.name+"を呼び出す");del.setAttribute("aria-label",p.name+"を削除する");
 load.addEventListener("click",()=>restorePlan(p));del.addEventListener("click",()=>{const next=planState.filter(x=>x.id!==p.id);if(writeLocal(PLAN_KEY,next)){planState=next;renderPlans();txt("planStatus","プランを削除しました。")}else txt("planStatus","削除できませんでした。端末の保存設定を確認してください。")});td.append(load,del);row.append(td)
 }$("planBody").append(row)
}
function saveCurrentPlan(){
 if(!currentDiagnosis)return;
 if(planState.length>=3){txt("saveStatus","3件保存済みです。保存プランページで不要なものを削除してください。");return}
 const c=currentDiagnosis, p=c.projection,used=new Set(planState.map(x=>x.id)),id=["A","B","C"].find(x=>!used.has(x));
 const name=$("planName").value.trim()||"プラン"+id+"："+fmt(dateFrom(c.date));
 const record={id,name,date:c.date,base:c.base,form:c.form,summary:{monthly:c.monthly,starting:p.starting,end:p.standard[12],savingEnd:p.saving[12],danger:dangerText(p.standard),savingDanger:dangerText(p.saving),days:c.days,hitCount:c.hitCount}};
 const next=[...planState,record];
 if(!writeLocal(PLAN_KEY,next)){txt("saveStatus","保存できませんでした。プライベートブラウズや端末の設定を確認してください。");return}
 planState=next;$("planName").value="";renderPlans();txt("saveStatus",name+"を保存しました（"+planState.length+"/3件）。")
}
const TRANSFER_KEY="taishoku-omamori.transfer.v2";
function restorePlan(p){
 try{sessionStorage.setItem(TRANSFER_KEY,JSON.stringify(p.quick?{type:"quick",quick:p.quick}:{type:"plan",plan:p}));}catch{txt("planStatus","保存した条件の呼び出しができません。ブラウザの設定を確認してください。");return}
 location.href=p.quick?"/":"/simulator#diagnosis";
}
function applyTransfer(){
 let hand;try{hand=JSON.parse(sessionStorage.getItem(TRANSFER_KEY)||"null");sessionStorage.removeItem(TRANSFER_KEY)}catch{return}
 if(!hand||document.body.dataset.view!=="simulator")return;
 if(hand.type==="plan"&&validPlan(hand.plan)){
  const p=hand.plan;for(const f of $("form").querySelectorAll("input[id],select[id]")){const v=p.form[f.id];if(f.type==="checkbox"){if(typeof v==="boolean")f.checked=v}else if(typeof v==="string")f.value=v}
  $("planName").value=p.name;toggleTax();$("advanced").open=true;if($("form").checkValidity())calculate();
 }else if(hand.type==="detail"&&hand.quick){
  const q=hand.quick;$("cash").value=q.cash||"";$("life").value=q.life||"";$("salary").value="";$("retireDate").value=q.date||"";
  $("able").value=q.able==="ready"?"yes":q.able==="ill"||q.able==="other"?"no":"unknown";$("unwell").value=q.able==="ill"?"yes":q.able==="ready"?"no":"unknown";
  $("advanced").open=true;toggleTax();
 }
}
function clearPlans(){if(removeLocal(PLAN_KEY)){planState=[];renderPlans();txt("planStatus","保存したプランをすべて削除しました。");return true}txt("planStatus","削除できませんでした。ブラウザ設定をご確認ください。");return false}
function renderPrint(){
 if(!currentDiagnosis)return;
 const c=currentDiagnosis,report=$("printReport"),a=makeEl("div",undefined,"print-sheet"),b=makeEl("div",undefined,"print-sheet");
 const head=makeEl("div",undefined,"print-head");head.append(makeEl("h1","退職お守り｜あなたの診断結果"),makeEl("p","試算日 "+fmt(dateFrom(c.base))+" ／ 退職予定 "+fmt(dateFrom(c.date))+(c.assumed?"（仮定）":"")));a.append(head);
 const metrics=makeEl("div",undefined,"print-top");
 for(const [label,value] of [["今日から休める日数の目安",c.days+"日"],["資金ランク",c.rank+"："+c.title],["毎月の生活予算",yen(c.monthly)],["希望休養に必要な資金",yen(c.needed)],["試算起点の生活用資金",yen(c.projection.starting)],["確保する予備費",yen(c.reserve)]]){const d=makeEl("div");d.append(makeEl("span",label),makeEl("strong",value));metrics.append(d)}
 a.append(metrics,makeEl("p",$("deadline").textContent));
 const benefitLine=$("benefit").querySelector("b");a.append(makeEl("p","失業給付の目安："+(benefitLine?benefitLine.textContent+"（受給確定前の試算）":"未計算・受給要件の確認が必要")));
 a.append(makeEl("h2","退職後12ヶ月間の資産推移"));
 const chart=makeEl("div",undefined,"chart-panel");chart.append(chartContents(c.projection));a.append(chart,makeEl("p","節約ルートは月"+yen(c.projection.reduced)+"の固定費見直しを仮定。予備費は除外、給付・退職金・再就職収入は未加算。"+(c.unknown?" 未確認の費用（"+c.unknown+"）は未加算。":"")),makeEl("p","試算は概算であり、退職の可否・受給資格を判断するものではありません。","print-caution"));
 b.append(makeEl("h1","手続き・公的支援の相談候補"),makeEl("h2","退職後14日間のお守りカレンダー"),makeEl("p",$("scheduleIntro").textContent));
 const items=makeEl("ul",undefined,"print-items");
 const brief=[
 ["会社へ返却","返却物・離職票・資格喪失証明書等の交付確認"],
 ["健康保険と年金","国保・年金・扶養等の必要手続き、任意継続の期限を確認"],
 ["離職票の到着","発送状況を確認。届かなければ会社・ハローワークへ"],
 ["失業給付","働ける状態に応じて基本手当または受給期間延長を相談"],
 ["家賃・生活費","自治体・健康保険等の相談窓口へ"],
 ["体調と傷病手当金","退職前に主治医・加入中の保険者に相談"]
 ];
 for(const li of $("calendar").children){const title=li.querySelector("h4").textContent,date=li.querySelector("b").textContent,checked=li.querySelector("input").checked;
 const line=makeEl("li");line.append(makeEl("b",(checked?"☑ ":"□ ")+title),makeEl("p",date+"｜"+(brief.find(x=>title.includes(x[0]))?.[1]||"公式窓口へ確認")));items.append(line)}
 b.append(items,makeEl("p","日付は目安。休日・窓口の開庁日は未調整です。期限前に確認してください。","print-caution"),makeEl("h2","公的支援の相談候補："+c.hitCount+"件"));
 const list=makeEl("ul",undefined,"print-items");for(const x of c.candidates){const li=makeEl("li");li.append(makeEl("b",x.name),makeEl("p",x.why));list.append(li)}
 if(c.hitCount) b.append(list);else b.append(makeEl("p","現時点でヒットした制度はありません。未確認の条件があるため、対象外とは限りません。"));
 b.append(makeEl("p","相談候補は受給決定ではありません。申請先・審査・制度間の調整を公的窓口で確認してください。","print-caution"));
 report.replaceChildren(a,b);document.body.classList.add("print-ready");
}
function initLocal(){
 const stored=readLocal(PLAN_KEY,[]);planState=Array.isArray(stored)?stored.filter(validPlan).slice(0,3):[];
 const checks=readLocal(CHECK_KEY,{done:{},date:""});if(checks&&checks.done&&typeof checks.done==="object"){const done={};for(const [k,v] of Object.entries(checks.done))if(v===true&&(k.startsWith("pre:")||k.startsWith("calendar:")))done[k]=true;checkState={done,date:validDate(checks.date)?checks.date:""}}
 buildPre();const base=todayJST(),date=checkState.date?dateFrom(checkState.date):plusMonths(base,1);schedule(base,date,null,!checkState.date,true);updateProgress();renderPlans();
 if(storageWarning){txt("planStatus",storageWarning);txt("checkStatus",storageWarning)}
 $("savePlan").addEventListener("click",saveCurrentPlan);$("clearPlans").addEventListener("click",clearPlans);
 $("resetChecks").addEventListener("click",()=>resetProgress("チェックをすべてリセットしました。"));
 $("clearLocal").addEventListener("click",()=>{const p=clearPlans(),c=resetProgress("チェックをすべて削除しました。");if(p&&c)txt("planStatus","退職プランとチェックリストを端末から削除しました。");});
 $("printBtn").addEventListener("click",()=>{if(currentDiagnosis){renderPrint();window.print()}});
 window.addEventListener("beforeprint",renderPrint);
}

$("form").addEventListener("submit",calculate);
initLocal();
if(document.body.dataset.view==="tasks"){
 const dateInput=$("tasksDate");let q=null;try{const hand=JSON.parse(sessionStorage.getItem(TRANSFER_KEY)||"null");if(hand?.type==="tasks"){q=hand.quick;sessionStorage.removeItem(TRANSFER_KEY)}}catch{}
 dateInput.value=q?q.date||"":checkState.date||"";
 if(q){$("able").value=q.able==="ready"?"yes":q.able==="ill"||q.able==="other"?"no":"unknown";$("unwell").value=q.able==="ill"?"yes":q.able==="ready"?"no":"unknown"}
 dateInput.addEventListener("change",()=>{const v=dateInput.value;if(v&&!validDate(v))return;const base=todayJST(),r=v?dateFrom(v):base;schedule(base,r,null,!v,!q);checkState.date=v;writeLocal(CHECK_KEY,checkState);updateProgress()});
 if(q||!checkState.date){const base=todayJST(),v=dateInput.value;schedule(base,v?dateFrom(v):base,null,!v,!q)}
}
if(document.body.dataset.view==="simulator")applyTransfer();