/* Speaking results. teacher.html: teacher code, can confirm students. speaking/results.html (SP_SUPPORT): Academic Support code, view only. */
(function(){
'use strict';
const SB='https://dfepopppcggzecdxexeh.supabase.co',KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRmZXBvcHBwY2dnemVjZHhleGVoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM1MDY5ODcsImV4cCI6MjEwOTA4Mjk4N30.yNIrIx4jST4zDjqs0TZ56tDEl8NRQOGrJyxmfRnKBDo';
const SUP=!!window.SP_SUPPORT,STORE=SUP?'sp_support_t':'wk_t',LOGIN=SUP?'sp_support_login':'wk_teacher_login';
const LV={'beginner':'Beginner','elementary':'Elementary','pre-intermediate':'Pre-Intermediate','intermediate':'Intermediate','upper-intermediate':'Upper-Intermediate'},AZ='ABCDEFGHIJ';
const $=id=>document.getElementById(id),box=$('spBox'),count=$('spCount');
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const headers={apikey:KEY,Authorization:'Bearer '+KEY,'Content-Type':'application/json'};
async function post(u,d){const r=await fetch(SB+u,{method:'POST',headers,body:JSON.stringify(d)});const t=await r.text();let o;try{o=JSON.parse(t)}catch{o=t||null}if(!r.ok)throw Error(o?.message||o?.error||'Connection problem');return o}
const rpc=(fn,d)=>post('/rest/v1/rpc/'+fn,d),grader=d=>post('/functions/v1/speaking-grade',d);
let level='beginner',list=[],open=null,last='',busy=false;
const token=()=>{try{const t=JSON.parse(sessionStorage.getItem(STORE)||'null');return t&&t.exp>Date.now()?t.token:null}catch{return null}};
const fail=e=>{if(/expired/i.test(e.message)||!token()){sessionStorage.removeItem(STORE);gate('Enter the code again.')}else if($('spErr'))$('spErr').textContent=e.message;else gate(e.message)};
function gate(msg=''){last='';open=null;if(count)count.textContent='';box.innerHTML=`<form id="spGate" class="sp-gate"><label for="spCode">${SUP?'Enter the Academic Support code':'Enter your teacher code to confirm students and see results'}</label><div><input id="spCode" type="password" autocomplete="off" required><button class="sp-b">Open</button></div><p class="sp-err" id="spErr" role="alert">${esc(msg)}</p></form>`;
 $('spGate').onsubmit=async e=>{e.preventDefault();try{const r=await rpc(LOGIN,{p_code:$('spCode').value});if(!r.ok)throw Error(r.error);sessionStorage.setItem(STORE,JSON.stringify({token:r.token,exp:new Date(r.expires_at).getTime()}));refresh()}catch(x){$('spErr').textContent=x.message}}}
async function refresh(){const t=token();if(!t){if(!$('spGate')&&!open)gate();return}if(busy||open)return;busy=true;try{list=await rpc('sp_teacher_list',{p_token:t});if(!open)draw()}catch(e){fail(e)}finally{busy=false}}
function draw(force){
 const pend=SUP?[]:list.filter(s=>s.status==='pending'),done=list.filter(s=>s.status==='approved'&&s.level===level),n=l=>list.filter(s=>s.status==='approved'&&s.level===l).length;
 if(count)count.textContent=pend.length?pend.length+' waiting':'';
 const h=`<p class="sp-err" id="spErr" role="alert"></p>${SUP?'':pend.length?`<strong>Waiting for you</strong>${pend.map(s=>`<div class="sp-row"><span><b>${esc(s.name)}</b><small>${LV[s.level]}${s.known?' · Same name as a confirmed student. Confirming continues their progress.':''}</small></span><button class="sp-b" data-ok="${s.id}">Confirm</button><button class="sp-b alt" data-no="${s.id}">Reject</button></div>`).join('')}`:'<p class="sp-m">No students are waiting.</p>'}<div class="levels" role="group" aria-label="Speaking level" style="margin:14px 0">${Object.entries(LV).map(([k,name])=>`<button class="wl" type="button" data-sl="${k}" title="${name}" aria-label="${name}" aria-pressed="${k===level}">${{beginner:'B',elementary:'E','pre-intermediate':'PI',intermediate:'I','upper-intermediate':'UI'}[k]}</button>`).join('')}</div><strong>${LV[level]} results (${n(level)})</strong>${done.length?done.map(s=>`<button class="sp-row sp-st" data-st="${s.id}"><span><b>${esc(s.name)}</b><small>${s.cards}/10 cards · ${s.answered}/80 questions${s.avg!=null?' · average '+s.avg+'/25':''}${s.last?' · last answer '+new Date(s.last).toLocaleDateString():''}</small></span>${+s.flags?`<em>${s.flags} not accepted</em>`:''}<i>See results ›</i></button>`).join(''):'<p class="sp-m">No confirmed students at this level yet.</p>'}${SUP?'':`<details class="sp-d"><summary>Academic Support code</summary><p class="sp-m">Academic Support needs this code to see results and listen to answers. They cannot confirm or delete students. Do not use your own teacher code.</p><form id="spSet" class="sp-gate"><label for="spNew">New code (6 or more characters)</label><div><input id="spNew" type="text" minlength="6" maxlength="64" autocomplete="off" required><button class="sp-b">Save code</button></div><p class="sp-m" id="spSaved" role="status"></p></form></details>`}`;
 if(!force&&(h===last||$('spNew')?.value||document.activeElement===$('spNew')&&$('spNew')))return;last=h;box.innerHTML=h;
 const act=(b,id,a)=>{b.disabled=true;rpc('sp_teacher_set',{p_token:token(),p_id:id,p_action:a}).then(refresh).catch(e=>{b.disabled=false;fail(e)})};
 box.querySelectorAll('[data-ok]').forEach(b=>b.onclick=()=>act(b,b.dataset.ok,'approve'));
 box.querySelectorAll('[data-no]').forEach(b=>b.onclick=()=>act(b,b.dataset.no,'reject'));
 box.querySelectorAll('[data-sl]').forEach(b=>b.onclick=()=>{level=b.dataset.sl;draw(true)});
 box.querySelectorAll('[data-st]').forEach(b=>b.onclick=()=>student(b.dataset.st));
 if($('spSet'))$('spSet').onsubmit=async e=>{e.preventDefault();const o=$('spSaved');try{await rpc('sp_support_set',{p_token:token(),p_code:$('spNew').value});$('spNew').value='';o.textContent='Saved. Give this code to Academic Support.'}catch(x){o.textContent=x.message}};
}
function answer(a){
 const r=a.result||{},no=a.state==='rejected';
 return `<div class="sp-a${no?' bad':''}"><small>${new Date(a.at).toLocaleString()}${a.seconds?' · '+a.seconds+' seconds':''}</small><b>${no?(r.reason==='copied'?'Not accepted: copied the example answer':`Not accepted: possible AI (${r.ai}%)`):`${a.total}/25`}</b>${r.task!=null?`<small>Task ${r.task}/10 · Grammar ${r.grammar}/10 · Vocabulary ${r.lexical}/5</small>`:''}<p>${esc(a.transcript)}</p>${a.audio?`<button class="sp-b alt" data-au="${a.id}">▶ Listen</button>`:''}${no&&a.total!=null&&!SUP?`<button class="sp-b" data-ac="${a.id}">Accept (${a.total}/25)</button>`:''}${r.feedback||r.mistakes?.length?`<details class="sp-d"><summary>Feedback</summary><p>${esc(r.feedback)}</p>${(r.mistakes||[]).map(m=>`<p><s>${esc(m.said)}</s> → <b>${esc(m.better)}</b></p>`).join('')}</details>`:''}</div>`;
}
async function student(id,card){
 const s=list.find(x=>x.id===id);open=id;last='';
 try{
  const d=await rpc('sp_teacher_student',{p_token:token(),p_id:id});if(open!==id)return;const P={};d.progress.forEach(x=>P[x.c+'.'+x.q]=x);
  if(card==null)card=d.attempts[0]?.card??0;
  const pct=c=>{let t=0;for(let q=0;q<8;q++){const x=P[c+'.'+q]||{};t+=(x.w||0)+(x.b||0)}return Math.floor(t/232*100+1e-9)};
  const show=()=>{
   const qs=[...Array(8).keys()].map(q=>({q,p:P[card+'.'+q]||{},a:d.attempts.filter(a=>a.card===card&&a.q===q)})).filter(x=>x.a.length||x.p.w!=null||x.p.b!=null);
   box.innerHTML=`<button class="sp-b alt" id="spBack">← All students</button><h3>${esc(s.name)} · ${LV[s.level]}</h3><p class="sp-err" id="spErr" role="alert"></p><div class="sp-cs">${[...AZ].map((n,c)=>`<button class="sp-c" data-cd="${c}" aria-pressed="${c===card}" aria-label="Card ${n}">${n}<b>${pct(c)}%</b></button>`).join('')}</div><strong>Card ${AZ[card]}</strong>${qs.length?qs.map(x=>`<section class="sp-q"><h4>${x.q+1}. ${esc(x.a[0]?.question||'Words only, no answer yet')}</h4><small>Words ${x.p.w??0}/4 · Best speaking score ${x.p.b!=null?x.p.b+'/25':'none yet'}</small>${x.a.map(answer).join('')}</section>`).join(''):'<p class="sp-m">No answers in this card yet.</p>'}${SUP?'':'<button class="sp-b red" id="spDel">Delete student</button>'}`;
   $('spBack').onclick=()=>{open=null;refresh()};
   box.querySelectorAll('[data-cd]').forEach(b=>b.onclick=()=>{card=+b.dataset.cd;show()});
   box.querySelectorAll('[data-au]').forEach(b=>b.onclick=async()=>{b.disabled=true;b.textContent='Opening…';try{const r=await grader({action:'audio',token:token(),attempt:+b.dataset.au});box.querySelectorAll('audio').forEach(x=>x.pause());const a=document.createElement('audio');a.controls=true;a.src=SB+r.path;b.replaceWith(a);a.play().catch(()=>{})}catch(e){b.disabled=false;b.textContent='▶ Listen';fail(e)}});
   if(SUP)return;
   $('spDel').onclick=async()=>{if(!confirm('Delete '+s.name+' and all their speaking results and recordings?'))return;try{await rpc('sp_teacher_set',{p_token:token(),p_id:id,p_action:'delete'});grader({action:'clean'}).catch(()=>{});open=null;refresh()}catch(e){fail(e)}};
   box.querySelectorAll('[data-ac]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await rpc('sp_teacher_accept',{p_token:token(),p_attempt:+b.dataset.ac});student(id,card)}catch(e){b.disabled=false;fail(e)}});
  };
  show();
 }catch(e){open=null;fail(e)}
}
$('spToggle')?.addEventListener('click',()=>{const b=$('spBody'),h=!b.hidden;b.hidden=h;$('spToggle').setAttribute('aria-expanded',String(!h));$('spChevron').textContent=h?'⌄':'⌃'});
refresh();setInterval(()=>{if(!document.hidden&&!$('spBody')?.hidden)refresh()},5000);
})();
