/* Speaking results. teacher.html: teacher code, can confirm students. speaking/results.html (SP_SUPPORT): Academic Support, no code, view only. */
(function(){
'use strict';
const SB='https://dfepopppcggzecdxexeh.supabase.co',KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRmZXBvcHBwY2dnemVjZHhleGVoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM1MDY5ODcsImV4cCI6MjEwOTA4Mjk4N30.yNIrIx4jST4zDjqs0TZ56tDEl8NRQOGrJyxmfRnKBDo';
const SUP=!!window.SP_SUPPORT,STORE='wk_t';
const LV={'beginner':'Beginner','elementary':'Elementary','pre-intermediate':'Pre-Intermediate','intermediate':'Intermediate','upper-intermediate':'Upper-Intermediate'},AZ='ABCDEFGHIJ';
const $=id=>document.getElementById(id),box=$('spBox'),count=$('spCount');
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const headers={apikey:KEY,Authorization:'Bearer '+KEY,'Content-Type':'application/json'};
async function post(u,d){const r=await fetch(SB+u,{method:'POST',headers,body:JSON.stringify(d)});const t=await r.text();let o;try{o=JSON.parse(t)}catch{o=t||null}if(!r.ok)throw Error(o?.message||o?.error||'Connection problem');return o}
const rpc=(fn,d)=>post('/rest/v1/rpc/'+fn,d),grader=d=>post('/functions/v1/speaking-grade',d);
let level='',list=[],groups=[],open=null,last='',busy=false;const pick={};let newLevel='';
const token=()=>{try{const t=JSON.parse(sessionStorage.getItem(STORE)||'null');return t&&t.exp>Date.now()?t.token:null}catch{return null}};
const fail=e=>{if(SUP){if($('spErr'))$('spErr').textContent=e.message;else box.innerHTML=`<p class="sp-err" id="spErr" role="alert">${esc(e.message)}</p>`}else if(/expired/i.test(e.message)||!token()){sessionStorage.removeItem(STORE);gate('Enter the code again.')}else if($('spErr'))$('spErr').textContent=e.message;else gate(e.message)};
function gate(msg=''){last='';open=null;if(count)count.textContent='';box.innerHTML=`<form id="spGate" class="sp-gate"><label for="spCode">Enter your teacher code to confirm students and see results</label><div><input id="spCode" type="password" autocomplete="off" required><button class="sp-b">Open</button></div><p class="sp-err" id="spErr" role="alert">${esc(msg)}</p></form>`;
 $('spGate').onsubmit=async e=>{e.preventDefault();try{const r=await rpc('wk_teacher_login',{p_code:$('spCode').value});if(!r.ok)throw Error(r.error);sessionStorage.setItem(STORE,JSON.stringify({token:r.token,exp:new Date(r.expires_at).getTime()}));refresh()}catch(x){$('spErr').textContent=x.message}}}
async function refresh(){const t=token();if(!t&&!SUP){if(!$('spGate')&&!open)gate();return}if(busy||open)return;busy=true;try{[list,groups]=await Promise.all([rpc('sp_teacher_list',{p_token:SUP?null:t}),rpc('sp_groups_list',{p_token:SUP?null:t})]);if(!open)draw()}catch(e){fail(e)}finally{busy=false}}
const choose=(s,attr,val)=>{const g=groups.filter(x=>x.level===s.level);return g.length?`<select class="sp-s" ${attr}="${s.id}" aria-label="Group for ${esc(s.name)}"><option value="">No group</option>${g.map(x=>`<option value="${x.id}"${x.id===val?' selected':''}>${esc(x.name)}</option>`).join('')}</select>`:''};
// Average speaking score of a group, from all its answered questions.
const groupAvg=m=>{const n=m.reduce((t,s)=>t+ +s.answered,0);return n?(m.reduce((t,s)=>t+(+s.avg||0)*s.answered,0)/n).toFixed(1).replace('.0',''):null};
const badge=l=>`<span class="sp-l">${LV[l]}</span>`;
function row(s,showLevel){return `<div class="sp-row"><button class="sp-st" data-st="${s.id}"><span><b>${esc(s.name)}</b><small>${showLevel?LV[s.level]+' · ':''}${s.cards}/10 cards · ${s.answered}/80 questions${s.avg!=null?' · average '+s.avg+'/25':''}${s.last?' · last answer '+new Date(s.last).toLocaleDateString():''}</small></span>${+s.flags?`<em>${s.flags} not accepted</em>`:''}<i>See results ›</i></button>${SUP?'':choose(s,'data-mv',s.group)}</div>`}
function draw(force){
 const pend=SUP?[]:list.filter(s=>s.status==='pending'),done=list.filter(s=>s.status==='approved'&&(!level||s.level===level)),order=Object.keys(LV),mine=groups.filter(g=>!level||g.level===level).sort((a,b)=>order.indexOf(a.level)-order.indexOf(b.level)||a.name.localeCompare(b.name)),free=done.filter(s=>!mine.some(g=>g.id===s.group));
 if(count)count.textContent=pend.length?pend.length+' waiting':'';
 const h=`<p class="sp-err" id="spErr" role="alert"></p>${SUP?'':pend.length?`<strong>Waiting for you</strong>${pend.map(s=>`<div class="sp-row"><span><b>${esc(s.name)}</b><small>${LV[s.level]}${s.group?' · chose '+esc(groups.find(g=>g.id===s.group)?.name):''}${s.known?' · Same name as a confirmed student. Confirming continues their progress.':''}</small></span>${s.known?'':choose(s,'data-pg',pick[s.id]??s.group)}<button class="sp-b" data-ok="${s.id}">Confirm</button><button class="sp-b alt" data-no="${s.id}">Reject</button></div>`).join('')}`:'<p class="sp-m">No students are waiting.</p>'}<div class="levels" role="group" aria-label="Speaking level" style="margin:14px 0">${[['','All levels'],...Object.entries(LV)].map(([k,name])=>`<button class="wl" type="button" data-sl="${k}" title="${name}" aria-label="${name}" aria-pressed="${k===level}">${{'':'All',beginner:'B',elementary:'E','pre-intermediate':'PI',intermediate:'I','upper-intermediate':'UI'}[k]}</button>`).join('')}</div><strong>${level?LV[level]:'All'} results (${done.length})</strong>${SUP?'':`<form id="spNew" class="sp-gate" style="margin:10px 0"><label for="spName">New ${level?LV[level]+' ':''}group</label><div>${level?'':`<select class="sp-s" id="spLv" required aria-label="Level of the new group"><option value="">Level…</option>${Object.entries(LV).map(([k,n])=>`<option value="${k}"${k===newLevel?' selected':''}>${n}</option>`).join('')}</select>`}<input id="spName" maxlength="60" required autocomplete="off" placeholder="Group name"><button class="sp-b">Create group</button></div></form>`}${mine.map(g=>{const m=done.filter(s=>s.group===g.id),av=groupAvg(m);return `<section class="sp-g"><header><b>${esc(g.name)}</b>${badge(g.level)}<small>${m.length} student${m.length===1?'':'s'}${av!=null?' · average '+av+'/25':''}</small>${SUP?'':`<button class="sp-b alt" data-rn="${g.id}">Rename</button><button class="sp-b del" data-dg="${g.id}">Delete</button>`}</header>${m.map(s=>row(s)).join('')||'<p class="sp-m">No students in this group yet.</p>'}</section>`}).join('')}${free.length?`<section class="sp-g">${mine.length?`<header><b>No group</b><small>${free.length} student${free.length===1?'':'s'}</small></header>`:''}${free.map(s=>row(s,!level)).join('')}</section>`:done.length?'':'<p class="sp-m">No confirmed students '+(level?'at this level ':'')+'yet.</p>'}`;
 // Do not redraw while the teacher is typing or choosing.
 if(!force&&!$('spGate')&&(h===last||$('spName')?.value||box.contains(document.activeElement)&&/^(INPUT|SELECT)$/.test(document.activeElement.tagName)))return;last=h;box.innerHTML=h;
 const run=async(b,f)=>{b.disabled=true;try{await f();[list,groups]=await Promise.all([rpc('sp_teacher_list',{p_token:token()}),rpc('sp_groups_list',{p_token:token()})]);if(!open)draw(true)}catch(e){b.disabled=false;fail(e)}};
 const each=(a,f)=>box.querySelectorAll('['+a+']').forEach(b=>f(b,b.getAttribute(a))),group=id=>groups.find(g=>g.id===id);
 each('data-ok',(b,id)=>b.onclick=()=>run(b,async()=>{await rpc('sp_teacher_set',{p_token:token(),p_id:id,p_action:'approve'});if(id in pick)await rpc('sp_group_move',{p_token:token(),p_student:id,p_group:pick[id]||null});delete pick[id]}));
 each('data-no',(b,id)=>b.onclick=()=>run(b,()=>rpc('sp_teacher_set',{p_token:token(),p_id:id,p_action:'reject'})));
 each('data-pg',(b,id)=>b.onchange=()=>{pick[id]=b.value;b.blur()});
 each('data-mv',(b,id)=>b.onchange=()=>run(b,()=>rpc('sp_group_move',{p_token:token(),p_student:id,p_group:b.value||null})));
 each('data-rn',(b,id)=>b.onclick=()=>{const n=prompt('New group name',group(id).name);if(n?.trim())run(b,()=>rpc('sp_group_save',{p_token:token(),p_id:id,p_level:group(id).level,p_name:n}))});
 each('data-dg',(b,id)=>b.onclick=()=>{if(confirm('Delete the group "'+group(id).name+'"? Its students and their results stay in "No group".'))run(b,()=>rpc('sp_group_delete',{p_token:token(),p_id:id}))});
 each('data-sl',(b,l)=>b.onclick=()=>{level=l;draw(true)});
 each('data-st',(b,id)=>b.onclick=()=>student(id));
 if($('spNew'))$('spNew').onsubmit=e=>{e.preventDefault();run(e.submitter||$('spNew').querySelector('button'),()=>rpc('sp_group_save',{p_token:token(),p_id:null,p_level:level||$('spLv').value,p_name:$('spName').value}))};
 if($('spLv'))$('spLv').onchange=()=>{newLevel=$('spLv').value;$('spName').focus()};
}
function answer(a){
 const r=a.result||{},no=a.state==='rejected';
 return `<div class="sp-a${no?' bad':''}"><small>${new Date(a.at).toLocaleString()}${a.seconds?' · '+a.seconds+' seconds':''}</small><b>${no?(r.reason==='copied'?'Not accepted: copied the example answer':`Not accepted: possible AI (${r.ai}%)`):`${a.total}/25`}</b>${r.task!=null?`<small>Task ${r.task}/10 · Grammar ${r.grammar}/10 · Vocabulary ${r.lexical}/5</small>`:''}<p>${esc(a.transcript)}</p>${a.audio?`<button class="sp-b alt" data-au="${a.id}">▶ Listen</button>`:''}${no&&a.total!=null&&!SUP?`<button class="sp-b" data-ac="${a.id}">Accept (${a.total}/25)</button>`:''}${r.feedback||r.mistakes?.length?`<details class="sp-d"><summary>Feedback</summary><p>${esc(r.feedback)}</p>${(r.mistakes||[]).map(m=>`<p><s>${esc(m.said)}</s> → <b>${esc(m.better)}</b></p>`).join('')}</details>`:''}</div>`;
}
async function student(id,card){
 const s=list.find(x=>x.id===id);open=id;last='';
 try{
  const d=await rpc('sp_teacher_student',{p_token:SUP?null:token(),p_id:id});if(open!==id)return;const P={};d.progress.forEach(x=>P[x.c+'.'+x.q]=x);
  if(card==null)card=d.attempts[0]?.card??0;
  const pct=c=>{let t=0;for(let q=0;q<8;q++){const x=P[c+'.'+q]||{};t+=(x.w||0)+(x.b||0)}return Math.floor(t/232*100+1e-9)};
  const show=()=>{
   const qs=[...Array(8).keys()].map(q=>({q,p:P[card+'.'+q]||{},a:d.attempts.filter(a=>a.card===card&&a.q===q)})).filter(x=>x.a.length||x.p.w!=null||x.p.b!=null);
   box.innerHTML=`<button class="sp-b alt" id="spBack">← All students</button><h3>${esc(s.name)} · ${LV[s.level]}</h3><p class="sp-err" id="spErr" role="alert"></p><div class="sp-cs">${[...AZ].map((n,c)=>`<button class="sp-c" data-cd="${c}" aria-pressed="${c===card}" aria-label="Card ${n}">${n}<b>${pct(c)}%</b></button>`).join('')}</div><strong>Card ${AZ[card]}</strong>${qs.length?qs.map(x=>`<section class="sp-q"><h4>${x.q+1}. ${esc(x.a[0]?.question||'Words only, no answer yet')}</h4><small>Words ${x.p.w??0}/4 · Best speaking score ${x.p.b!=null?x.p.b+'/25':'none yet'}</small>${x.a.map(answer).join('')}</section>`).join(''):'<p class="sp-m">No answers in this card yet.</p>'}${SUP?'':'<button class="sp-b red" id="spDel">Delete student</button>'}`;
   $('spBack').onclick=()=>{open=null;refresh()};
   box.querySelectorAll('[data-cd]').forEach(b=>b.onclick=()=>{card=+b.dataset.cd;show()});
   box.querySelectorAll('[data-au]').forEach(b=>b.onclick=async()=>{b.disabled=true;b.textContent='Opening…';try{const r=await grader({action:'audio',token:SUP?null:token(),attempt:+b.dataset.au});box.querySelectorAll('audio').forEach(x=>x.pause());const a=document.createElement('audio');a.controls=true;a.src=SB+r.path;b.replaceWith(a);a.play().catch(()=>{})}catch(e){b.disabled=false;b.textContent='▶ Listen';fail(e)}});
   if(SUP)return;
   $('spDel').onclick=async()=>{if(!confirm('Delete '+s.name+' and all their speaking results and recordings?'))return;try{await rpc('sp_teacher_set',{p_token:token(),p_id:id,p_action:'delete'});grader({action:'clean'}).catch(()=>{});open=null;refresh()}catch(e){fail(e)}};
   box.querySelectorAll('[data-ac]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await rpc('sp_teacher_accept',{p_token:token(),p_attempt:+b.dataset.ac});student(id,card)}catch(e){b.disabled=false;fail(e)}});
  };
  show();
 }catch(e){open=null;fail(e)}
}
$('spToggle')?.addEventListener('click',()=>{const b=$('spBody'),h=!b.hidden;b.hidden=h;$('spToggle').setAttribute('aria-expanded',String(!h));$('spChevron').textContent=h?'⌄':'⌃'});
refresh();setInterval(()=>{if(!document.hidden&&!(window.frameElement&&!window.frameElement.offsetParent)&&!$('spBody')?.hidden)refresh()},5000);
})();
