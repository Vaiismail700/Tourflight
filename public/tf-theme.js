(()=>{
 const root=document.documentElement,key='tf-color-110',home=document.getElementById('tg');
 let saved;
 try{saved=localStorage.getItem(key)}catch{}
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
 `;
 document.head.append(style);
 const btn=home||document.createElement('button');
 if(!home){
  btn.type='button';btn.id='tf-mode110';
  const bar=document.querySelector('.tf-horizon');
  if(bar)bar.append(btn);
  else {const box=document.createElement('div');box.style.cssText='text-align:right;padding:8px 14px;position:relative;z-index:5';box.append(btn);document.body.prepend(box)}
 }
 const text=document.createElement('span');btn.append(text);
 function paint(value){
  const dark=value==='dark';
  if(root.dataset.theme!==value)root.dataset.theme=value;
  root.classList.toggle('tf-night',!home&&dark);
  text.textContent=dark?'☀ Light':'☾ Dark';
  btn.setAttribute('role','switch');btn.setAttribute('aria-checked',String(dark));
  btn.setAttribute('aria-label',dark?'Switch to light mode':'Switch to dark mode');
  window.dispatchEvent(new CustomEvent('tfcolor',{detail:value}));
 }
 function change(){
  saved=root.dataset.theme==='dark'?'light':'dark';
  try{localStorage.setItem(key,saved)}catch{}
  paint(saved);
 }
 window.tfChangeColor=change;
 btn.addEventListener('click',e=>{e.stopImmediatePropagation();change()},true);
 paint(saved||root.dataset.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'));
 if(home)new MutationObserver(()=>{if(saved&&root.dataset.theme!==saved)paint(saved);else if(!saved)paint(root.dataset.theme)}).observe(root,{attributes:true,attributeFilter:['data-theme']});
 window.addEventListener('storage',e=>{if(e.key===key&&e.newValue)paint(saved=e.newValue)});
})();
