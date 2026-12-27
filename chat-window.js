/* Opens the teacher chat in its own small window, like Telegram. Used by teacher.html and academic-support.html.
   Links: <a data-chat href="chat.html?teacher=1">. Phones open it as a normal page. */
(function(){
'use strict';
document.addEventListener('click',e=>{
 const a=e.target.closest('a[data-chat]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey||innerWidth<700)return;
 const w=Math.min(420,screen.availWidth),h=Math.min(680,screen.availHeight-60);
 const left=(screen.availLeft||0)+screen.availWidth-w-24,top=(screen.availTop||0)+screen.availHeight-h-50;
 // The same name finds a chat window that is already open, so it is not opened twice.
 const win=window.open('','examprep-chat-'+new URL(a.href).searchParams.get('teacher'),`popup,width=${w},height=${h},left=${left},top=${Math.max(0,top)}`);
 if(!win)return; // blocked: the link opens normally
 e.preventDefault();
 let here='';try{here=win.location.href}catch{}
 if(here!==a.href)win.location.href=a.href;
 win.focus();
});
})();
