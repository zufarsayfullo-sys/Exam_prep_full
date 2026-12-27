/* Speaking panel in teacher.html. Uses the same teacher code as Weekly Tests. */
(function(){
'use strict';
const SB='https://dfepopppcggzecdxexeh.supabase.co',KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRmZXBvcHBwY2dnemVjZHhleGVoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM1MDY5ODcsImV4cCI6MjEwOTA4Mjk4N30.yNIrIx4jST4zDjqs0TZ56tDEl8NRQOGrJyxmfRnKBDo';
const LV={'beginner':'Beginner','elementary':'Elementary','pre-intermediate':'Pre-Intermediate','intermediate':'Intermediate','upper-intermediate':'Upper-Intermediate'};
const $=id=>document.getElementById(id),box=$('spBox'),count=$('spCount');
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
async function rpc(fn,d){const r=await fetch(SB+'/rest/v1/rpc/'+fn,{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+KEY,'Content-Type':'application/json'},body:JSON.stringify(d)});const t=await r.text();let o;try{o=JSON.parse(t)}catch{o=t||null}if(!r.ok)throw Error(o?.message||'Connection problem');return o}
let level='beginner',list=[],open=null,last='',busy=false;
const token=()=>{try{const t=JSON.parse(sessionStorage.getItem('wk_t')||'null');return t&&t.exp>Date.now()?t.token:null}catch{return null}};
const fail=e=>{if(/expired/i.test(e.message)){sessionStorage.removeItem('wk_t');gate('Enter the code again.')}else if($('spErr'))$('spErr').textContent=e.message;else gate(e.message)};
function gate(msg=''){last='';open=null;count.textContent='';box.innerHTML=`<form id="spGate" class="sp-gate"><label for="spCode">Enter your teacher code to confirm students</label><div><input id="spCode" type="password" inputmode="numeric" autocomplete="off" required><button class="sp-b">Open</button></div><p class="sp-err" id="spErr" role="alert">${esc(msg)}</p></form>`;
 $('spGate').onsubmit=async e=>{e.preventDefault();try{const r=await rpc('wk_teacher_login',{p_code:$('spCode').value});if(!r.ok)throw Error(r.error);sessionStorage.setItem('wk_t',JSON.stringify({token:r.token,exp:new Date(r.expires_at).getTime()}));refresh()}catch(x){$('spErr').textContent=x.message}}}
async function refresh(){const t=token();if(!t){if(!$('spGate'))gate();return}if(busy||open)return;busy=true;try{list=await rpc('sp_teacher_list',{p_token:t});if(!open)draw()}catch(e){fail(e)}finally{busy=false}}
function draw(){
 const pend=list.filter(s=>s.status==='pending'),done=list.filter(s=>s.status==='approved'&&s.level===level);
 count.textContent=pend.length?pend.length+' waiting':'';
 const h=`<p class="sp-err" id="spErr" role="alert"></p>${pend.length?`<strong>Waiting for you</strong>${pend.map(s=>`<div class="sp-row"><span><b>${esc(s.name)}</b><small>${LV[s.level]}${s.known?' · Same name as a confirmed student. Confirming continues their progress.':''}</small></span><button class="sp-b" data-ok="${s.id}">Confirm</button><button class="sp-b alt" data-no="${s.id}">Reject</button></div>`).join('')}`:'<p class="sp-m">No students are waiting.</p>'}<div class="levels" role="group" aria-label="Speaking level" style="margin-top:14px">${Object.entries(LV).map(([k,n])=>`<button class="wl" type="button" data-sl="${k}" title="${n}" aria-label="${n}" aria-pressed="${k===level}">${{beginner:'B',elementary:'E','pre-intermediate':'PI',intermediate:'I','upper-intermediate':'UI'}[k]}</button>`).join('')}</div><strong>${LV[level]} students</strong>${done.length?done.map(s=>`<button class="sp-row sp-st" data-st="${s.id}"><span><b>${esc(s.name)}</b><small>${s.cards}/10 cards · ${s.answered}/80 questions${s.avg!=null?' · average '+s.avg+'/25':''}</small></span>${+s.flags?`<em>${s.flags} not accepted</em>`:''}<i aria-hidden="true">›</i></button>`).join(''):'<p class="sp-m">No confirmed students at this level yet.</p>'}`;
 if(h===last)return;last=h;box.innerHTML=h;
 const act=(b,id,a)=>{b.disabled=true;rpc('sp_teacher_set',{p_token:token(),p_id:id,p_action:a}).then(refresh).catch(e=>{b.disabled=false;fail(e)})};
 box.querySelectorAll('[data-ok]').forEach(b=>b.onclick=()=>act(b,b.dataset.ok,'approve'));
 box.querySelectorAll('[data-no]').forEach(b=>b.onclick=()=>act(b,b.dataset.no,'reject'));
 box.querySelectorAll('[data-sl]').forEach(b=>b.onclick=()=>{level=b.dataset.sl;draw()});
 box.querySelectorAll('[data-st]').forEach(b=>b.onclick=()=>student(b.dataset.st));
}
async function student(id){
 const s=list.find(x=>x.id===id);open=id;last='';
 try{
  const d=await rpc('sp_teacher_student',{p_token:token(),p_id:id}),P={};d.progress.forEach(x=>P[x.c+'.'+x.q]=x);
  const cards=[...'ABCDEFGHIJ'].map((n,c)=>{let t=0;for(let q=0;q<8;q++){const x=P[c+'.'+q]||{};t+=(x.w||0)+(x.b||0)}return `<span class="sp-c">${n}<b>${Math.floor(t/232*100+1e-9)}%</b></span>`}).join('');
  box.innerHTML=`<button class="sp-b alt" id="spBack">← All students</button><h3>${esc(s.name)} · ${LV[s.level]}</h3><p class="sp-err" id="spErr" role="alert"></p><div class="sp-cs">${cards}</div><strong>Latest answers</strong>${d.attempts.length?d.attempts.map(a=>{const r=a.result||{},no=a.state==='rejected';return `<div class="sp-a${no?' bad':''}"><small>Card ${'ABCDEFGHIJ'[a.card]}, question ${a.q+1} · ${new Date(a.at).toLocaleString()}</small><b>${esc(a.question)}</b><p>${esc(a.transcript)}</p><small>${no?(r.reason==='copied'?'Not accepted: copied the example answer':`Not accepted: possible AI (${r.ai}%)`):`${a.total}/25 · task ${r.task}, grammar ${r.grammar}, vocabulary ${r.lexical}`}</small>${no&&a.total!=null?`<button class="sp-b alt" data-ac="${a.id}">Accept (${a.total}/25)</button>`:''}</div>`}).join(''):'<p class="sp-m">No answers yet.</p>'}<button class="sp-b red" id="spDel">Delete student</button>`;
  $('spBack').onclick=()=>{open=null;refresh()};
  $('spDel').onclick=async()=>{if(!confirm('Delete '+s.name+' and all their speaking results?'))return;try{await rpc('sp_teacher_set',{p_token:token(),p_id:id,p_action:'delete'});open=null;refresh()}catch(e){fail(e)}};
  box.querySelectorAll('[data-ac]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await rpc('sp_teacher_accept',{p_token:token(),p_attempt:+b.dataset.ac});student(id)}catch(e){b.disabled=false;fail(e)}});
 }catch(e){open=null;fail(e)}
}
$('spToggle').addEventListener('click',()=>{const b=$('spBody'),h=!b.hidden;b.hidden=h;$('spToggle').setAttribute('aria-expanded',String(!h));$('spChevron').textContent=h?'⌄':'⌃'});
refresh();setInterval(()=>{if(!document.hidden&&!$('spBody').hidden)refresh()},5000);
})();
