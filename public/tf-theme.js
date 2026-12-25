(()=>{
 const root=document.documentElement,key='tf-theme-period',home=document.getElementById('tg');
 let memory='',timer;
 const style=document.createElement('style');
 style.textContent=`
 #tf-mode110,#tg.thm{display:inline-flex!important;align-items:center;justify-content:center;visibility:visible!important;opacity:1!important;position:relative;z-index:5;background:#fff;color:#094b50;border:1px solid #8fb3b7;border-radius:22px;padding:9px 13px;min-height:40px;font:600 14px system-ui;cursor:pointer;white-space:nowrap}
 #tg.thm .tk{display:none!important}
 .tf-horizon:has(#tf-mode110){display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
 html[data-theme=dark]{color-scheme:dark}
 html[data-theme=dark] :is(#tf-mode110,#tg.thm){background:#183549;color:#fff;border-color:#64869a}
 html.tf-night body{background:#0e1926!important;color:#e4edf7!important}
 html.tf-night body :where(main,article,section,aside,details,summary,nav,header,footer,figure,figcaption,p,li,ul,ol,dl,dt,dd,h1,h2,h3,h4,h5,h6,small,strong,table,th,td,div,span,blockquote,form,label):not(#tf-mode110){background-color:transparent!important;color:inherit!important;border-color:#3d5366!important}
 html.tf-night body :is(header,footer,aside,details,table,blockquote,nav){background:#16283a!important}
 html.tf-night body a,html.tf-night body a *{color:#8ae6da!important}
 html.tf-night body :is(input,textarea,select,button){background:#1d4052!important;color:#f0f8ff!important;border-color:#668898!important}
 @media(max-width:550px){#tg.thm,#tf-mode110{font-size:12px;padding:7px 9px} .hctrl:has(#tg){display:flex!important;flex-wrap:wrap}}
 html body :is(#tf-mode110,#tg.thm),html.tf-night body button#tf-mode110{border:2px solid #fff!important;box-shadow:0 0 0 1px #176b82,0 3px 10px #08264635!important;gap:7px!important;min-height:44px;background:linear-gradient(125deg,#153e79,#382773)!important;color:#fff!important;font:700 14px system-ui!important;padding:5px 13px 5px 6px!important;line-height:1!important}
 html[data-theme=dark] body :is(#tf-mode110,#tg.thm),html.tf-night body button#tf-mode110{background:linear-gradient(120deg,#ffca49,#ffea9e)!important;color:#232c38!important;border-color:#fff2cc!important}
 :is(#tf-mode110,#tg) .tf-symbol{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:#fff3;font: bold 23px/1 system-ui}
 html[data-theme=dark] :is(#tf-mode110,#tg) .tf-symbol{background:#fff9}
 :is(#tf-mode110,#tg):focus-visible{outline:3px solid #0bc3ad;outline-offset:3px}
 @media(max-width:500px){html body #tg.thm{font-size:12px!important;gap:3px!important;padding-right:8px!important}}
 `;
 document.head.append(style);
 const btn=home||document.createElement('button');
 if(!home){
  btn.type='button';btn.id='tf-mode110';
  const bar=document.querySelector('.tf-horizon');
  if(bar)bar.append(btn);
  else {const box=document.createElement('div');box.style.cssText='text-align:right;padding:8px 14px;position:relative;z-index:5';box.append(btn);document.body.prepend(box)}
 }
 const icon=document.createElement('span'),text=document.createElement('span');
 icon.className='tf-symbol';icon.setAttribute('aria-hidden','true');btn.append(icon,text);
 function period(){
  const now=new Date(),h=now.getHours(),until=new Date(now);
  until.setHours(h<6?6:h<18?18:30,0,0,0);
  return {end:until.getTime(),auto:h>=6&&h<18?'light':'dark'}
 }
 function refresh(){
  const {end,auto}=period();
  let setting=memory;
  try{setting=localStorage.getItem(key)||memory}catch{}
  const mode=setting===end+':light'?'light':setting===end+':dark'?'dark':auto;
  if(root.dataset.theme!==mode)root.dataset.theme=mode;
  const dark=mode==='dark';
  root.classList.toggle('tf-night',!home&&dark);
  icon.textContent=dark?'☀':'☾';text.textContent=dark?'Light':'Dark';
  btn.setAttribute('role','switch');btn.setAttribute('aria-checked',String(dark));
  btn.setAttribute('aria-label',dark?'Switch to light mode':'Switch to dark mode');
  btn.title='Switch to '+(dark?'light':'dark')+' mode • Automatic at 6 AM and 6 PM';
  window.dispatchEvent(new CustomEvent('tfcolor',{detail:mode}));
  clearTimeout(timer);timer=setTimeout(refresh,Math.max(1,Math.min(60000,end-Date.now())));
 }
 btn.addEventListener('click',e=>{
  e.stopImmediatePropagation();
  memory=period().end+':'+(root.dataset.theme==='dark'?'light':'dark');
  try{localStorage.setItem(key,memory)}catch{}
  refresh()
 },true);
 window.addEventListener('storage',e=>{if(!e.key||e.key===key){memory='';refresh()}});
 window.addEventListener('pageshow',refresh);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
 refresh();
})();
