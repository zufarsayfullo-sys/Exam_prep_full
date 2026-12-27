'use strict';
const SB='https://dfepopppcggzecdxexeh.supabase.co',KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRmZXBvcHBwY2dnemVjZHhleGVoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM1MDY5ODcsImV4cCI6MjEwOTA4Mjk4N30.yNIrIx4jST4zDjqs0TZ56tDEl8NRQOGrJyxmfRnKBDo';
const LEVELS=[['beginner','Beginner'],['elementary','Elementary'],['pre-intermediate','Pre-Intermediate'],['intermediate','Intermediate'],['upper-intermediate','Upper-Intermediate']];
const WORDS=4,MAX=25,PER_Q=WORDS+MAX,PASS=80;
const $=id=>document.getElementById(id),app=$('app');
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const headers={apikey:KEY,Authorization:'Bearer '+KEY,'Content-Type':'application/json'};
async function rpc(fn,d){const r=await fetch(SB+'/rest/v1/rpc/'+fn,{method:'POST',headers,body:JSON.stringify(d)});const t=await r.text();let o;try{o=JSON.parse(t)}catch{o=t||null}if(!r.ok)throw Error(o?.message||'Connection problem');return o}
let id=localStorage.getItem('sp_id'),me=null,data=null,P={},poll=0,rec=null;
const page=h=>{stopRec();try{speechSynthesis.cancel()}catch{}app.innerHTML=h;scrollTo(0,0)};
const at=(c,q)=>P[c+'.'+q]||{};
const load=s=>{me=s;P={};for(const x of s.progress||[])P[x.c+'.'+x.q]=x};

/* ---------- progress rules (the server checks them too) ---------- */
function cardInfo(c){let pts=0,n=0;for(let q=0;q<8;q++){const x=at(c,q);pts+=(x.w||0)+(x.b||0);if(x.b!=null)n++}const exact=pts/(8*PER_Q)*100;return{pct:Math.floor(exact+1e-9),n,done:n===8&&exact>=PASS}}
const cardOpen=c=>c===0||cardInfo(c-1).done,qOpen=(c,q)=>q===0||at(c,q-1).b!=null;

/* ---------- start ---------- */
async function start(){
  clearTimeout(poll);
  if(!id)return joinPage();
  try{
    const s=await rpc('sp_me',{p_id:id});
    if(s.status==='gone'||s.status==='rejected'){localStorage.removeItem('sp_id');id=null;return joinPage(s.status==='rejected'?'Your teacher did not confirm this request. Check your name and level, then try again.':'')}
    if(s.status==='pending'){waitPage(s);poll=setTimeout(start,4000);return}
    load(s);
    if(!data||data.level!==s.level){const r=await fetch('content/'+s.level+'.json',{cache:'no-cache'});if(!r.ok)throw Error('Cannot load the questions');data=await r.json()}
    if(!s.group){const g=(await rpc('sp_groups_list',{p_token:null})).filter(x=>x.level===s.level);if(g.length)return groupPage(g)}
    home();
  }catch(e){page(`<section class="card"><h1>Connection problem</h1><p class="err" role="alert">${esc(e.message)}</p><button id="re">Try again</button></section>`);$('re').onclick=start}
}
// One choice from the teacher's groups.
const groupButtons=g=>g.map(x=>`<button type="button" data-g="${x.id}" aria-pressed="false">${esc(x.name)}</button>`).join('');
function onGroup(el,f){el.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{el.querySelectorAll('[data-g]').forEach(x=>x.setAttribute('aria-pressed',x===b));$('e').textContent='';f(b.dataset.g)})}
function groupPage(g){
  let gr='';
  page(`<section class="card"><span class="tag">${esc(data.title)}</span><h1>Choose your group</h1><p class="m">Choose the group you study in. Only your teacher can change it later.</p><div class="lv" id="gs" role="group" aria-label="Your group">${groupButtons(g)}</div><button class="wide" id="go">Continue</button><p class="err" id="e" role="alert"></p></section>`);
  onGroup($('gs'),x=>gr=x);
  $('go').onclick=async()=>{if(!gr){$('e').textContent='Choose your group.';return}$('go').disabled=true;try{await rpc('sp_choose_group',{p_id:id,p_group:gr});start()}catch(x){$('e').textContent=x.message;$('go').disabled=false}};
}
function joinPage(msg=''){
  let lv='',gr='',groups=null;
  page(`<section class="card"><span class="tag">Speaking practice</span><h1>Join speaking practice</h1><p class="m">Your teacher confirms you one time. After that you can practise whenever you want on this device.</p><form id="f"><label for="nm">Your full name</label><input id="nm" minlength="2" maxlength="80" required autocomplete="name" placeholder="e.g. Ali Karimov"><label id="ll">Your level</label><div class="lv" role="group" aria-labelledby="ll">${LEVELS.map(l=>`<button type="button" data-l="${l[0]}" aria-pressed="false">${l[1]}</button>`).join('')}</div><div id="gb"></div><button class="wide" id="go">Send to teacher</button></form><p class="err" id="e" role="alert">${esc(msg)}</p></section>`);
  app.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{lv=b.dataset.l;app.querySelectorAll('[data-l]').forEach(x=>x.setAttribute('aria-pressed',x===b));showGroups()});
  // A level without groups lets the student join; they choose when the teacher makes groups.
  const showGroups=async()=>{
    const l=lv,gb=$('gb');gr='';groups=null;gb.innerHTML='<p class="m">Loading groups…</p>';$('e').textContent='';
    try{const g=(await rpc('sp_groups_list',{p_token:null})).filter(x=>x.level===l);if(lv!==l||!gb.isConnected)return;groups=g;gb.innerHTML=g.length?`<label id="gl">Your group</label><div class="lv" role="group" aria-labelledby="gl">${groupButtons(g)}</div>`:'';onGroup(gb,x=>gr=x)}
    catch(x){if(lv===l&&gb.isConnected){gb.innerHTML='';$('e').textContent=x.message+'. Choose your level again.'}}
  };
  $('f').onsubmit=async e=>{e.preventDefault();if(!lv){$('e').textContent='Choose your level.';return}if(!groups){$('e').textContent='The groups are still loading. Try again in a moment.';return}if(groups.length&&!gr){$('e').textContent='Choose your group.';return}$('go').disabled=true;try{const r=await rpc('sp_join',{p_name:$('nm').value,p_level:lv,...(gr&&{p_group:gr})});id=r.id;localStorage.setItem('sp_id',id);start()}catch(x){$('go').disabled=false;if(/group/i.test(x.message))await showGroups();$('e').textContent=x.message}};
}
function waitPage(s){
  if($('wait'))return;
  page(`<section class="card" id="wait"><span class="tag">${esc(LEVELS.find(l=>l[0]===s.level)[1])}</span><h1>Waiting for your teacher</h1><div class="state">${esc(s.name)}, your teacher needs to confirm you. This page opens by itself.</div><button class="s" id="ch">Change name, level or group</button></section>`);
  $('ch').onclick=()=>{clearTimeout(poll);localStorage.removeItem('sp_id');id=null;joinPage()};
}

/* ---------- cards and questions ---------- */
function home(){
  page(`<section class="card"><span class="tag">${esc(data.title)}${me.group?' · '+esc(me.group):''}</span><h1>Hello, ${esc(me.name)}!</h1><p class="m">Finish the cards in order. You need ${PASS}% to open the next card. Words and speaking both count.</p></section><section class="card" id="fun" hidden></section><div class="cards">${data.cards.map((c,i)=>{const o=cardOpen(i),f=cardInfo(i);return `<button class="cd${f.done?' done':o?' now':''}" data-c="${i}" ${o?'':'disabled'}><b>${esc(c.name)}${o?'':' 🔒'}</b><small>${f.done?'Finished · '+f.pct+'%':o?f.pct+'% · '+f.n+'/8 questions':'Locked'}</small><div class="pb"><i style="width:${f.pct}%"></i></div></button>`}).join('')}</div>`);
  app.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>cardPage(+b.dataset.c));
  funPanel();
}
function cardPage(c){
  const f=cardInfo(c),K=data.cards[c];let h='';
  K.q.forEach((q,i)=>{const o=qOpen(c,i),x=at(c,i);if(i===0||K.q[i-1].part!==q.part)h+=`<h2>Part ${q.part}</h2>`;h+=`<button data-q="${i}" ${o?'':'disabled'}><span class="n">${i%4+1}</span><span class="t">${o?esc(q.q):'🔒 Finish the question before this one'}</span><span class="r">${x.b!=null?x.b+'/'+MAX:''}</span></button>`});
  const low=f.n===8&&!f.done;
  page(`<div class="top"><button class="s" id="bk">← Cards</button><span class="tag">${f.pct}%</span></div><section class="card"><h1>${esc(K.name)}</h1><div class="pb"><i style="width:${f.pct}%"></i></div>${f.done?`<p class="state">Card finished! ${c<9?'The next card is open.':'You finished all the cards. Great work!'}</p>`:low?`<p class="state">You have ${f.pct}%. You need ${PASS}%. Repeat the questions with the lowest scores. Your best score counts.</p>`:''}<div class="ql">${h}</div></section>`);
  $('bk').onclick=home;app.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>learn(c,+b.dataset.q));
}
const frame=(c,q,step,body)=>{const Q=data.cards[c].q[q];page(`<div class="top"><button class="s" id="bk">← ${esc(data.cards[c].name)}</button><span class="tag">${['Learn','Practise','Watch','Speak'][step]}</span></div><div class="steps">${[0,1,2,3].map(i=>`<i class="${i<=step?'on':''}"></i>`).join('')}</div><section class="card"><p class="m">Question ${q%4+1}, Part ${Q.part}</p><h1>${esc(Q.q)}</h1>${body}</section>`);$('bk').onclick=()=>cardPage(c)};

/* ---------- 1. learn ---------- */
const say=t=>{try{speechSynthesis.cancel();for(const s of t.match(/[^.!?]+[.!?]*/g)||[t]){const u=new SpeechSynthesisUtterance(s);u.lang='en-GB';u.rate=.9;speechSynthesis.speak(u)}}catch{}};
// The example is the sentence of the model answer that uses the word.
function example(Q,w){const st=w.toLowerCase().split(/\s+/).map(z=>z.length>5?z.slice(0,-2):z.length>3?z.slice(0,-1):z);const S=Q.model.match(/[^.!?]+[.!?]+/g)||[Q.model],plain=x=>' '+x.toLowerCase().replace(/[^\p{L}' -]/gu,' ').replace(/\s+/g,' ')+' ';return S.find(s=>plain(s).includes(' '+w.toLowerCase()+' '))||S.find(s=>st.every(z=>s.toLowerCase().includes(z)))||''}
function learn(c,q){
  const Q=data.cards[c].q[q];
  frame(c,q,0,`<h2>Learn these words first</h2>${Q.words.map((w,i)=>{const e=example(Q,w.w).trim();return `<div class="w"><div class="h"><b>${esc(w.w)}</b><button class="s" data-s="${i}" aria-label="Listen to ${esc(w.w)}">🔊 Listen</button></div><p><span class="uz">${esc(w.uz)}</span></p><p>${esc(w.d)}</p>${e?`<p class="ex">${esc(e)}</p>`:''}</div>`}).join('')}<button class="wide" id="nx">Practise the words →</button>`);
  app.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>say(Q.words[+b.dataset.s].w));$('nx').onclick=()=>practise(c,q);
}

/* ---------- 2. practise ---------- */
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const fill=(s,w)=>{const n=s.split('___').length-1,p=w.split(' ');if(n<2)return s.replace('___',()=>w);return s.replace('___',()=>p[0]).replace('___',()=>p.slice(1).join(' '))};
function practise(c,q){
  const Q=data.cards[c].q[q],order=shuffle(Q.words);let i=0,ok=0;
  const step=()=>{
    const w=order[i];
    frame(c,q,1,`<p class="m">Sentence ${i+1} of ${order.length}</p><p class="big" id="sen">${esc(w.s).replace(/___/g,'<u>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</u>')}</p><div class="opts">${shuffle(Q.words).map(o=>`<button data-w="${esc(o.w)}">${esc(o.w)}</button>`).join('')}</div><button class="wide" id="nx" hidden>Next →</button>`);
    app.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{
      const good=b.dataset.w===w.w;if(good)ok++;
      app.querySelectorAll('[data-w]').forEach(x=>{x.disabled=true;if(x.dataset.w===w.w)x.classList.add('ok')});if(!good)b.classList.add('no');
      $('sen').textContent=fill(w.s,w.w);$('nx').hidden=false;$('nx').focus();
    });
    $('nx').onclick=()=>{if(++i<order.length)step();else end()};
  };
  const end=async()=>{
    frame(c,q,1,`<div class="score">${ok}/${order.length}</div><p class="m" style="text-align:center">${ok===order.length?'Excellent! You know all the words.':'You can practise again to get more points. Your best score counts.'}</p><p class="err" id="e" role="alert"></p><div class="two"><button class="s" id="ag">Practise again</button><button id="nx" disabled>Saving…</button></div>`);
    $('ag').onclick=()=>practise(c,q);const nx=$('nx');
    const save=async()=>{nx.disabled=true;nx.textContent='Saving…';try{await rpc('sp_words',{p_id:id,p_card:c,p_q:q,p_score:ok});const x=at(c,q);P[c+'.'+q]={...x,w:Math.max(x.w||0,ok)};nx.textContent='Watch an example →';nx.onclick=()=>watch(c,q)}catch(e){if($('e'))$('e').textContent=e.message;nx.textContent='Save again';nx.onclick=save}nx.disabled=false};
    save();
  };
  step();
}

/* ---------- 3. watch ---------- */
function watch(c,q){
  const Q=data.cards[c].q[q],text=`<p>${esc(Q.model)}</p>`;
  frame(c,q,2,`<h2>${Q.video?'Watch how other people answer':'Read an example answer'}</h2>${Q.video?`<div class="vid"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(Q.video)}?rel=0" title="${esc(Q.vt||'Example answer')}" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe></div><p class="m">This video is about the topic, so some questions in it may be different. <a href="https://www.youtube.com/watch?v=${encodeURIComponent(Q.video)}" target="_blank" rel="noopener">Open on YouTube</a></p><details><summary>Example answer to this question</summary>${text}</details>`:`<div class="ex">${text}</div>`}<button class="wide" id="nx">Answer the question →</button>`);
  $('nx').onclick=()=>speak(c,q);
}

/* ---------- 4. speak ---------- */
// The page records the voice. The server saves it, turns it into text and scores it.
const LIMIT=115,canRecord=!!(navigator.mediaDevices?.getUserMedia&&window.MediaRecorder&&window.OfflineAudioContext);
function stopRec(){if(rec){const r=rec;rec=null;r.off=true;clearInterval(r.tm);try{r.mr?.stop()}catch{}r.stream?.getTracks().forEach(t=>t.stop())}}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&rec&&rec.mr){const f=rec.cancel;stopRec();f('You left this page, so the recording was cancelled. Stay here while you speak.')}});
// 16 kHz mono WAV for speech recognition.
async function toWav(blob){
  const b=await new OfflineAudioContext(1,1,16000).decodeAudioData(await blob.arrayBuffer()),s=b.getChannelData(0),d=new DataView(new ArrayBuffer(44+s.length*2));let peak=0;
  const w=(o,t)=>[...t].forEach((c,i)=>d.setUint8(o+i,c.charCodeAt(0)));
  w(0,'RIFF');d.setUint32(4,36+s.length*2,true);w(8,'WAVEfmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,16000,true);d.setUint32(28,32000,true);d.setUint16(32,2,true);d.setUint16(34,16,true);w(36,'data');d.setUint32(40,s.length*2,true);
  for(let i=0;i<s.length;i++){const v=Math.max(-1,Math.min(1,s[i]));if(Math.abs(v)>peak)peak=Math.abs(v);d.setInt16(44+i*2,v*32767,true)}
  return{wav:new Blob([d],{type:'audio/wav'}),peak,secs:b.duration};
}
// rep = the corrected answer: the student repeats it instead of answering ("Say it better").
function speak(c,q,msg='',rep=null){
  const again=(m='')=>speak(c,q,m,rep);
  if(!canRecord){frame(c,q,3,`<div class="state">This browser cannot record your voice. Open this page in <b>Google Chrome</b> or <b>Safari</b>.</div>`);return}
  frame(c,q,3,(rep?`<h2>🔁 Say it better</h2><p class="m">This is your answer, corrected. Listen first, then say it aloud.</p><p class="ex" style="font-size:18px;line-height:1.6">${esc(rep)}</p><button class="s" id="li">🔊 Listen</button>`:`<p class="m">Use the new words and talk about your own life. Do not read from another app: AI answers are not accepted.</p><p>${data.cards[c].q[q].words.map(w=>`<span class="tag">${esc(w.w)}</span>`).join(' ')}</p>`)+`<button class="mic" id="mic">Start</button><p class="m" id="tm" style="text-align:center">${rep?'Press Start and say the text':'Press Start and speak'}</p><div id="rev" hidden><audio id="au" controls></audio></div><p class="err" id="e" role="alert">${esc(msg)}</p><div class="two" id="act" hidden><button class="s" id="ag">Record again</button><button id="sd">${rep?'Check my words':'Send answer'}</button></div><p class="m" style="font-size:13px">${rep?'This is practice. It is not scored and not saved.':'Your voice answer is saved. Your teacher and Academic Support can listen to it.'}</p>`);
  if(rep)$('li').onclick=()=>say(rep);
  $('mic').onclick=()=>rec?finish():begin();
  const begin=async()=>{
    $('e').textContent='';$('mic').disabled=true;$('tm').textContent='Opening the microphone…';try{speechSynthesis.cancel()}catch{}
    const R=rec={cancel:again,bits:[]};
    try{R.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,channelCount:1}})}
    catch(x){if(rec!==R)return;rec=null;again(x.name==='NotFoundError'?'No microphone was found.':x.name==='NotAllowedError'?'Allow the microphone in your browser, then press Start again.':'The microphone could not start. Close other apps that use it and try again.');return}
    if(rec!==R){R.stream.getTracks().forEach(t=>t.stop());return}
    const type=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(t=>MediaRecorder.isTypeSupported(t));
    try{R.mr=new MediaRecorder(R.stream,{...(type&&{mimeType:type}),audioBitsPerSecond:24000});R.mr.ondataavailable=e=>{if(e.data.size)R.bits.push(e.data)};R.mr.onstop=()=>done(R);R.mr.start(1000)}
    catch{stopRec();again('The microphone could not start. Try again.');return}
    R.t0=Date.now();$('mic').disabled=false;$('mic').textContent='Stop';$('mic').classList.add('rec');
    const tick=()=>{const s=Math.floor((Date.now()-R.t0)/1000);$('tm').textContent=`Recording… ${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;if(s>=LIMIT)finish()};tick();R.tm=setInterval(tick,500);
  };
  const finish=()=>{const R=rec;if(!R?.mr||R.stop)return;R.stop=true;clearInterval(R.tm);$('mic').disabled=true;$('tm').textContent='One moment…';try{R.mr.stop()}catch{}};
  const done=async R=>{
    R.stream.getTracks().forEach(t=>t.stop());if(R.off||rec!==R)return;clearInterval(R.tm);
    const voice=new Blob(R.bits,{type:(R.mr.mimeType||'audio/webm').split(';')[0]});let o=null;
    try{o=await toWav(voice)}catch{}
    if(rec!==R)return;rec=null;
    if(!o){again('The recording did not work. Please try again.');return}
    if(o.peak<.01||o.secs<1){again('We could not hear you. Speak a little louder.');return}
    $('mic').hidden=true;$('tm').textContent='Listen to your answer, then send it.';$('rev').hidden=false;$('au').src=URL.createObjectURL(voice);$('act').hidden=false;$('ag').onclick=()=>again();$('sd').onclick=()=>rep?sendRepeat(c,q,voice,o.wav,rep):send(c,q,voice,o.wav);
  };
}
// Sends a recording. Returns null if the student left the page or there was an error (shown on the page).
async function post(c,q,voice,wav,mode){
  const sd=$('sd'),ag=$('ag'),er=$('e'),label=sd.textContent;sd.disabled=ag.disabled=true;sd.textContent='Checking…';er.textContent='';$('tm').textContent='Checking your answer. This can take up to a minute.';
  const f=new FormData();f.append('id',id);f.append('card',c);f.append('q',q);if(mode)f.append('mode',mode);f.append('voice',voice,'voice');f.append('wav',wav,'answer.wav');
  let o,err='';try{const r=await fetch(SB+'/functions/v1/speaking-grade',{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+KEY},body:f});o=await r.json().catch(()=>({}));if(!r.ok)err=o.error||'The answer checker is not available. Please tell your teacher.'}catch{err='Connection problem. Check your internet and send again.'}
  if(err&&sd.isConnected){er.textContent=err;$('tm').textContent='';sd.disabled=ag.disabled=false;sd.textContent=label}
  return err?null:{o,here:sd.isConnected};
}
const said={}; // question -> true after "Say it better"
async function sendRepeat(c,q,voice,wav,rep){
  const r=await post(c,q,voice,wav,'repeat');if(!r)return;if(r.o.match>=60)said[c+'.'+q]=true;if(!r.here)return;const o=r.o,n=o.words.filter(w=>w.ok).length;
  frame(c,q,3,`<h2>🔁 Say it better</h2><p><b>${o.match>=90?'Excellent!':o.match>=60?'Good work!':'Try it again, a little slower.'}</b> We heard ${n} of ${o.words.length} words.</p><p class="hw">${o.words.map((w,i)=>`<button data-i="${i}" class="${w.ok?'y':'n'}">${esc(w.w)}</button>`).join(' ')}</p>${n<o.words.length?'<p class="m">Orange words were not heard. Press a word to listen to it.</p>':''}<button class="wide" id="an">Answer the question again →</button><p class="m">Now try without reading.</p><div class="two"><button class="s" id="ag">Say it again</button><button class="s" id="nx">${next(c,q)?'Next question →':'Back to card'}</button></div>`);
  app.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>say(b.textContent));$('an').onclick=()=>speak(c,q);$('ag').onclick=()=>speak(c,q,'',rep);$('nx').onclick=()=>go(c,q);news();
}
const next=(c,q)=>q<7&&cardInfo(c).n<8,go=(c,q)=>next(c,q)?learn(c,q+1):cardPage(c);
async function send(c,q,voice,wav){
  const r=await post(c,q,voice,wav);if(!r)return;const o=r.o,key=c+'.'+q,before=at(c,q).b;
  if(o.accepted){const x=at(c,q),was=cardInfo(c).done;P[key]={...x,b:Math.max(x.b||0,o.total)};o.opened=!was&&cardInfo(c).done}
  if(!r.here)return; // the student opened another page while waiting
  const text=o.text?`<h2>What you said</h2><p class="m">${esc(o.text)}</p>`:'';
  if(!o.accepted){frame(c,q,3,`<div class="state"><b>${o.reason==='short'?'Say a little more':'Answer not accepted'}</b><p>${esc(o.message)}</p></div>${text}<button class="wide" id="nx">Try again</button>`);$('nx').onclick=()=>speak(c,q);return}
  const info=cardInfo(c),rep=o.better&&!said[key],up=before!=null&&o.total>before;
  frame(c,q,3,`<div class="score">${up?`<span class="was">${before} →</span> `:''}${o.total}/${MAX}</div>${up?`<p class="up">👏 You improved by ${o.total-before}!</p>`:before>o.total?`<p class="m" style="text-align:center">Your best score is still ${before}.</p>`:''}<div class="sc"><div><b>${o.task}/10</b>Task</div><div><b>${o.grammar}/10</b>Grammar</div><div><b>${o.lexical}/5</b>Vocabulary</div></div><div id="news"></div><p>${esc(o.feedback)}</p>${o.mistakes.length?`<h2>Fix these</h2>${o.mistakes.map(m=>`<p><s>${esc(m.said)}</s> → <b>${esc(m.better)}</b></p>`).join('')}`:''}${rep?'<button class="wide" id="rp">🔁 Say it better</button><p class="m" style="text-align:center">Hear your corrected answer, repeat it, then try again.</p>':o.better?`<details><summary>Your answer, corrected</summary><p>${esc(o.better)}</p></details>`:''}${text}${o.opened?`<div class="state"><b>Card finished with ${info.pct}%!</b> ${c<9?'The next card is open.':''}</div>`:''}<div class="two"><button class="s" id="ag">Try again</button><button id="nx"${rep?' class="s"':''}>${next(c,q)?'Next question →':'Back to card'}</button></div>`);
  if(rep)$('rp').onclick=()=>speak(c,q,'',o.better);$('ag').onclick=()=>speak(c,q);$('nx').onclick=()=>go(c,q);news();
}

/* ---------- streak, badges and group ranking ---------- */
const BADGES=[['first','🎤','First answer'],['repeat','🔁','Said it better'],['better','📈','Improved an answer by 3 points'],['star','⭐','Scored 23 or more'],['days3','🔥','3 days in a row'],['days7','🚀','7 days in a row'],['days30','👑','30 days in a row'],['card1','🃏','1 card finished'],['card5','🏅','5 cards finished'],['card10','🏆','All 10 cards finished']];
const getFun=()=>rpc('sp_fun',{p_id:id});
const days=n=>n+(n===1?' day':' days');
function newBadges(f){let old=null;const k='sp_badges_'+id;try{old=JSON.parse(localStorage.getItem(k))}catch{}try{localStorage.setItem(k,JSON.stringify(f.badges))}catch{}return BADGES.filter(b=>f.badges.includes(b[0])&&!(old||[]).includes(b[0]))}
let dayShown='';
// Good news after an answer: a new badge or a longer streak. If it fails, the student simply sees nothing.
async function news(){
  const card=app.firstElementChild;try{const f=await getFun();if(card!==app.firstElementChild)return;const b=newBadges(f),t=new Date().toDateString();let h=b.map(x=>`<div class="win"><span>${x[1]}</span><b>New badge: ${x[2]}</b></div>`).join('');
  if(f.streak.today&&f.streak.now>1&&dayShown!==t){dayShown=t;h+=`<div class="win"><span>🔥</span><b>${days(f.streak.now)} in a row!</b></div>`}
  if(h){const n=$('news')||app.querySelector('.card h2');n.id==='news'?n.innerHTML=h:n.insertAdjacentHTML('beforebegin',h)}}catch{}
}
async function funPanel(){
  const el=$('fun');try{const f=await getFun();if(!el.isConnected)return;newBadges(f);const s=f.streak,me=f.board?.find(x=>x.me);
  el.innerHTML=`<div class="sc"><div><b>🔥 ${s.now}</b>${s.now===1?'day':'days'} in a row</div><div><b>⭐ ${f.points}</b>points this week</div><div><b>🏅 ${f.badges.length}/${BADGES.length}</b>badges</div></div><p class="m">${s.today?'You practised today. Come back tomorrow!':s.now?'Answer one question today to keep your streak.':'Answer one question today to start a streak.'}</p>${f.board?`<h2>${esc(f.group)}: this week</h2>${f.board.some(x=>x.points>0)?f.board.map(x=>`<div class="rk${x.me?' me':''}"><span>${x.points?['🥇','🥈','🥉'][x.place-1]||x.place:'–'}</span><b>${esc(x.name)}${x.me?' (you)':''}</b><i>${x.points}</i></div>`).join(''):'<p class="m">Nobody has points yet this week. Be the first!</p>'}`:''}<details><summary>How to get points</summary><p>+10 for each new question</p><p>+1 for each point you improve an old score (up to 10 for a question)</p><p>+5 for “Say it better” (one time for a question)</p><p>+10 for each day you practise</p><p class="m">A new week starts on Monday.</p></details><details><summary>My badges</summary><div class="bg">${BADGES.map(b=>`<div class="${f.badges.includes(b[0])?'':'off'}"><span>${b[1]}</span>${b[2]}</div>`).join('')}</div></details>`;el.hidden=false}catch{}
}
start();
