(()=>{
'use strict';
const admin=document.getElementById('tf-review'),trigger=document.querySelector('#tf-contribute button');
if(!admin&&!trigger)return;


const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n};
const frame=admin||el('dialog');if(!admin){
 frame.style.cssText='width:min(650px,94vw);max-height:89vh;max-height:89dvh;overscroll-behavior:contain;scroll-padding-top:76px;padding:0;border:0;border-radius:20px;margin:auto;overflow:auto;box-shadow:0 20px 100px #001d3680';
 frame.lang='en';frame.classList.add('notranslate');frame.translate=false;document.body.append(frame);
}
const root=el('div');
if(root!==frame)frame.append(root);
const tree=root.attachShadow({mode:'open'});
const css=el('style',`
*{box-sizing:border-box}section{background:#fff;color:#123047;font:16px/1.55 system-ui,sans-serif;max-width:1060px;margin:auto;padding:clamp(16px,4vw,32px);overflow-wrap:anywhere}
h1,h2,p{margin:0 0 .65rem}h1{font-size:24px;line-height:1.25}h2{font-size:16px}small{color:#536879}b{color:#086258}
input,textarea,select,button{font:inherit;color:inherit;border:1px solid #a6b8c4;border-radius:9px;padding:10px 12px;background:white}
input,textarea,select{width:100%;display:block;margin-top:5px}textarea{resize:vertical}
button{font-weight:600;cursor:pointer;min-height:44px}button:hover{border-color:#05786e}button:disabled{opacity:.55;cursor:wait}
.primary{background:#06665f;border-color:#06665f;color:white}.danger{color:#a33125}.row,.pair{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:12px 0}.pair{align-items:stretch}.pair>div{flex:1 1 280px;min-width:0}
label{display:block;font-weight:600;margin:14px 0}label>*{font-weight:400}article{border-top:1px solid #c2d1d6;margin:22px 0;padding-top:18px}
.box,.new{padding:14px;border-radius:10px;background:#f0f4f7;white-space:pre-wrap;max-height:300px;overflow:auto}.new{background:#e7f6ef}
a{color:#075965}header{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-bottom:16px}header b{letter-spacing:.13em;font-size:13px}
[role=status]{color:#9b351e;font-weight:600;margin:8px 0}button:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible{outline:3px solid #299f99;outline-offset:2px}`);
css.textContent+=' .switch input{display:inline;width:20px;height:20px;vertical-align:middle;accent-color:#06665f}.adgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,285px),1fr));gap:16px}.group{grid-column:1/-1;font-size:19px;margin:14px 0 0}.adcard{border:1px solid #d0dfdf;border-radius:14px;padding:15px;min-width:0}.adcard img:not([hidden]){width:100%;height:175px;border-radius:8px;background:#f1f5f7;object-fit:contain;display:block;margin-bottom:12px}.adcard .row{margin-bottom:0}.adcard b{font-size:13px}.adcard h2{margin:4px 0}.box input[type=number]{max-width:130px}';
css.textContent+=`
section{--edge:clamp(16px,4vw,32px);padding-top:0}
header{position:sticky;top:0;z-index:100;background:#fff;margin-inline:calc(-1 * var(--edge));padding:9px var(--edge);border-bottom:1px solid #d7e6e4;box-shadow:0 4px 10px #10383b0a}
header b{font-size:clamp(10px,3vw,13px);letter-spacing:.09em}
button.dismiss{display:grid;place-items:center;width:46px;height:46px;min-width:46px;flex:none;border-radius:50%;border:1px solid #beddd7;color:#075950;background:#e9f7f4;padding:0;box-shadow:0 2px 5px #0c47451a;touch-action:manipulation}
button.dismiss:hover,button.dismiss:active{background:#086258;color:white}
button.dismiss:focus-visible{outline:3px solid #107d72;outline-offset:2px}
.dismiss svg{display:block;pointer-events:none}
`;
css.textContent+=`
 .composer{border:1px solid #a2bdbf;border-radius:14px;margin:14px 0;background:white}
 .storyCanvas{min-height:42vh;outline:none;padding:clamp(14px,3vw,30px);font:17px/1.8 system-ui;overflow-wrap:anywhere;white-space:pre-wrap;caret-color:#168876}
 .storyCanvas h1{font-size:clamp(24px,4vw,34px)}.storyCanvas h2{font-size:23px}.storyCanvas h3{font-size:20px}
 .storyCanvas p,.storyCanvas div{margin:0 0 14px}.storyCanvas figure{cursor:pointer}.storyCanvas figure:hover{outline:2px solid teal}
 .storyCanvas h1:has(>br:only-child):before,.storyCanvas h1:empty:before{content:'Article title';opacity:.48;pointer-events:none}
 .storyCanvas h1+p:has(>br:only-child):before{content:'Start writing…';opacity:.48;pointer-events:none}
 .ribbon,.inlineTools{display:flex;align-items:center;flex-wrap:wrap;gap:5px;padding:9px;background:#edf6f5;position:sticky;top:var(--pin,0px);z-index:3;border-radius:13px 13px 0 0}
 .inlineTools{top:calc(var(--pin,0px) + var(--bar,62px));border-radius:0;max-height:36dvh;overflow:auto;border-bottom:1px solid #88aeaa}
 .inlineTools label{flex:1 1 150px;margin:0}
 .ribbon button,.ribbon select,.inlineTools button,.inlineTools select{width:auto;min-height:36px;padding:5px 9px;font-size:14px;margin:0}
 .ribbon button{min-width:34px}details>summary{cursor:pointer;padding:10px 0;font-weight:600}
 .row>button.primary:last-child{margin-left:auto}
 :host(.night) section,:host(.night) header,:host(.night) .composer{background:#111e2d;color:#e6effa}
 :host(.night) :is(input,select,textarea,button,.box,.new,.ribbon,.inlineTools,.adcard){background:#203449;color:#edf7ff;border-color:#516b82}
 :host(.night) button.primary{background:#116d64}:host(.night) :is(a,small,b,summary,[role=status],.danger){color:#98e7da}
 [hidden]{display:none!important}
 `;
 const setMode=()=>root.classList.toggle('night',document.documentElement.dataset.theme==='dark');
 setMode();window.addEventListener('tfcolor',setMode);
 css.textContent+=`
 .choose{display:grid;gap:12px;margin:18px 0}
 .choose button{display:grid;grid-template-columns:38px 1fr;text-align:left;align-items:center;gap:4px 12px;padding:18px;border-radius:15px}
 .choose button:hover{box-shadow:0 0 0 2px #42aa9c}
 .choose strong{font-size:17px}.choose small{font-weight:400;line-height:1.45}
 .choose span{grid-row:1/3;background:#d7f3ec;color:#075e53;font-size:19px;display:grid;place-items:center;width:38px;height:38px;border-radius:50%}
 .createPage{margin-top:18px;width:100%}.box:has(input){white-space:normal;max-height:none}
 .passage{white-space:pre-wrap;overflow-wrap:anywhere}select{min-width:0;max-width:100%;text-overflow:ellipsis}
 `;
css.textContent+=`
 .tip{border-radius:14px;padding:15px 18px;border-left:5px solid #0c9583;background:#e6f8f4;color:#114843}
 .tip p{font-size:14px;margin:3px 0 0}.part{padding:15px 18px;border:1px solid #cfdfdf;border-radius:14px;margin:14px 0;scroll-margin:85px}
 .part:hover,.part:focus-within{border-color:#168b83;box-shadow:0 3px 14px #04564d14}
 .partHead,.reviewDock{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
 .partHead small{font-weight:700;letter-spacing:.06em;text-transform:uppercase;font-size:11px}
 .partHead .editPart,.choose button:first-child span{background:#07695e;color:white;border:0}
 .editPart{padding:6px 14px;min-height:38px;border-radius:22px;font-size:14px}
 .copy{cursor:text;line-height:1.8;margin-top:8px}.copy>*{margin:0}
 .fix textarea{border:2px solid #149586;line-height:1.7}.fix button{font-size:14px;padding:7px 11px}
 .part.changed{border-left:5px solid #dc8d11}.reviewDock{position:sticky;bottom:0;padding:12px 0;background:white;border-top:1px solid #cededd;z-index:20}
 .reviewDock strong{font-size:13px}.reviewDock button{font-size:14px;padding:9px}
 :host(.night) .reviewDock,:host(.night) .tip{background:#153341;color:#ecffff}
 :host(.night) .partHead .editPart{background:#8aead3;color:#073931}
 @media(max-width:480px){.reviewDock strong{width:100%;order:-1}.part{padding:12px}}
 `;
const view=el('section'),status=el('div');status.setAttribute('role','status');tree.append(css,view);
const button=(text,fn,cls)=>{let b=el('button',text,cls);b.type='button';b.onclick=async()=>{b.disabled=true;status.textContent='';try{await fn()}catch(e){status.textContent=e.message;status.scrollIntoView({block:'nearest'})}finally{b.disabled=false}};return b};
const label=(text,n)=>{const l=el('label',text);l.append(n);return l};
function header(title,action){
 const h=el('header');h.append(el('b','TOURFLIGHT  /  '+(admin?'REVIEW':'COMMUNITY')));if(action)h.append(action);
 status.textContent='';view.replaceChildren(h,el('h1',title),status);frame.scrollTop=0;frame.setAttribute('aria-label',title);
}
let key='',tab='pending',sequence=0;
async function request(url,obj){
 const headers=obj?{'Content-Type':'application/json'}:{'X-Tourflight-Editor':'1'};
 if(obj&&admin)headers.Authorization='Bearer '+key;
 const res=await fetch(url,{method:obj?'POST':'GET',headers,body:obj?JSON.stringify(obj):undefined,cache:'no-store',redirect:'error',credentials:'same-origin'});
 if(!res.headers.get('content-type')?.includes('application/json'))throw Error('Please reload this page.');
 const data=await res.json();
 if(!res.ok)throw Error(data.error||'Request failed.');
 return data;
}
const close=()=>{
 const name='Close',b=button('',()=>frame.close(),'dismiss');
 b.title=name;b.setAttribute('aria-label',name);
 b.innerHTML='<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.35" stroke-linecap="round"><path d="M6 6L18 18M18 6L6 18"/></svg>';
 return b;
};
function webURL(s){
 try{const u=new URL(s);return /^https?:$/.test(u.protocol)&&!u.username&&!u.password&&!/[\s"'<>\\()]/.test(s)&&u.href}catch{return null}
}
function photoData(v){
 try{if(v.startsWith('!photo:')){const a=JSON.parse(decodeURIComponent(v.slice(7)));if(/^[a-f0-9]{64}$/.test(a[0]))return a}}catch{}
}
function picture(a){
 const [id,align,width,alt,caption]=a,fig=el('figure'),img=el('img');
 fig.style.width=width+'%';fig.style.margin=align==='left'?'0 auto 0 0':align==='right'?'0 0 0 auto':'auto';
 img.style.width='100%';img.style.borderRadius='10px';img.src='/story-photo/'+id;img.alt=alt;
 fig.append(img,el('figcaption',caption));return fig
}
function choosePhoto(done){
 const f=el('input');f.type='file';f.accept='image/png,image/jpeg,image/webp';
 f.onchange=async()=>{
  try{
   const file=f.files[0];if(!file)return;
   if(file.size>12000000||!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('Select JPG, PNG or WebP up to 12 MB.');
   status.textContent='Preparing image…';
   const bitmap=await createImageBitmap(file),c=el('canvas'),scale=Math.min(1,1500/Math.max(bitmap.width,bitmap.height));
   c.width=Math.max(1,Math.round(bitmap.width*scale));c.height=Math.max(1,Math.round(bitmap.height*scale));
   const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(bitmap,0,0,c.width,c.height);bitmap.close();
   let data=c.toDataURL('image/jpeg',.82);if(data.length>1050000)data=c.toDataURL('image/jpeg',.54);
   const result=await request('/api/suggest-edit',{photo:data.split(',')[1]});
   status.textContent='';done('!photo:'+encodeURIComponent(JSON.stringify([result.id,'center',100,'',''])));
  }catch(e){status.textContent=e.message;status.scrollIntoView()}
 };f.click()
}
function attachBox(){
 const wrap=el('div','','box'),url=el('input'),out=el('p');url.type='url';url.placeholder='https://tourflight.fly/hotels/…';
 let serial=0;
 async function open(){
  const n=++serial;if(!url.value.trim()){out.textContent='Paste a page URL first.';url.focus();return}
  try{
   const u=new URL(url.value.trim(),location.origin);
   if(![location.origin,'https://tourflight.fly','https://www.tourflight.fly'].includes(u.origin)||!/^\/(hotels|articles|flights)\//.test(u.pathname)||u.searchParams.has('page'))throw Error('Enter a Tourflight article or city page URL.');
   out.textContent='Opening page…';
   const result=await request(u.pathname);
   if(n!==serial||!wrap.isConnected)return;
   if(!result.document)throw Error('This page has no editable article.');
   fullGuide(result);
  }catch(e){out.textContent=e.message}
 }
 url.oninput=()=>{serial++;out.textContent=''};
 url.onkeydown=e=>{if(e.key==='Enter')open()};
 wrap.append(label('Paste an existing page URL',url),button('Open link',open),out);return wrap;
}
function startStory(){
 frame.style.width='min(620px,94vw)';
 if(admin&&can('write'))return blankArticle();
 if(!admin&&!frame.open)frame.showModal();
 header('Write an article',admin?null:close());
 view.append(el('p','Start a new article or open an existing Tourflight page.'));
 if(!admin||can('guides'))view.append(attachBox());
 if(admin&&can('guides'))view.append(button('Find a city',guides));
 if(!admin||can('write'))view.append(button('Create a new page',blankArticle,'primary createPage'));
 if(admin&&can('write'))view.append(button('Import a TXT or MD file',()=>writePost({})));
}
function formatted(v){
 const d=document.createDocumentFragment();let pos=0;
 for(const m of v.matchAll(/\*\*([^*\n]+)\*\*|__([^_\n]+)__/g)){
  d.append(v.slice(pos,m.index),el(m[1]?'strong':'em',m[1]||m[2]));pos=m.index+m[0].length
 }
 d.append(v.slice(pos));return d
}
function reading(rows){
 const paper=el('div');paper.style.cssText='max-width:720px;margin:auto;line-height:1.8;padding:16px 0';
 for(const [,tag,value] of rows){
  if(photoData(value)){paper.append(picture(photoData(value)));continue}
  const node=el(['p','h1','h2','h3','h4','h5','h6'].includes(tag)?tag:'p');let pos=0;
  for(const m of value.matchAll(/\[([^\[\]\n]{1,200})\]\(([^()\n]{1,2000})\)/g)){
   const url=webURL(m[2]);if(!url)continue;
   const a=el('a',m[1]);a.href=url;a.target='_blank';a.rel='noopener noreferrer nofollow ugc';a.title=url;
   node.append(formatted(value.slice(pos,m.index)),a);pos=m.index+m[0].length
  }
  node.append(formatted(value.slice(pos)));paper.append(node)
 }
 return paper
}
function proposalInfo(b){
 const pane=el('div');
 if(b.summary)pane.append(el('p',b.summary));
 for(const [,tag,v] of b.rows)for(const m of v.matchAll(/\[([^\[\]\n]{1,200})\]\(([^()\n]{1,2000})\)/g))pane.append(el('p','↗ '+m[1]+' → '+m[2]));
 for(const l of b.backlinks||[])pane.append(el('p','Backlink request · '+l.anchor+' · '+l.from+' → '+l.to));
 return pane;
}
function blankArticle(){
 if(!admin&&!frame.open)frame.showModal();
 fullGuide({page:location.pathname,document:{block:'new',base:0,text:JSON.stringify({fingerprint:'new',rows:[[0,'h1',''],[1,'p','']]})}})
}
function seoFields(initial={}){
 const box=el('div'),title=el('input'),description=el('textarea');
 box.style.cssText='padding:16px;margin:12px 0;border:1px solid #749c99;border-radius:14px;background:#1284780a';
 title.value=initial.title||'';description.value=initial.description||'';
 title.maxLength=180;description.maxLength=350;description.rows=3;
 title.placeholder='Use the default page title';description.placeholder='Use the default page description';
 box.append(el('b','Search appearance · Optional'));
 for(const [name,field] of [['SEO Title (Title Tag)',title],['Meta Description',description]]){
  const count=el('small');
  field.oninput=()=>count.textContent=field.value.length+' / '+field.maxLength;
  field.oninput();box.append(label(name,field),count);
 }
 return {box,read:()=>({title:title.value.trim(),description:description.value.replace(/[\r\n]+/g,' ').trim()})};
}
function fullGuide(data,pending){
 const doc=data.document;
 if(!doc)throw Error('Full guide not available.');
 header(data.draft?'Edit draft':doc.block==='new'?'New article':'Edit full page',admin?null:close());
 const sheet=el('div'),note=el('textarea'),bar=el('div','','row'),preview=el('div');
 const source=JSON.parse(pending?pending.proposed:doc.text);
 const seo=seoFields(source.seo);seo.box.oninput=()=>sheet.dataset.dirty='1';
 if(data.slot&&!pending){for(const r of source.rows.slice(0,3))r[2]=''}
 if(!data.hotel&&pending&&data.page.startsWith('/hotels/'))data.hotel=true;
 if(doc.block!=='new')view.append(el('p','Linked page · '+decodeURI(data.page)));
 if(data.hotel)view.append(el('small','Start with the title, then a short introduction on a new line. Add the main text below it.'));
 const isNew=doc.block==='new';
 if(!admin)view.append(button(isNew?'← Writing options':'← Edit options',()=>{
  if(sheet.dataset.dirty==='1'&&!confirm('Discard your unsaved changes?'))return;
  if(isNew)startStory();else suggest()
 }));
 const slug=el('input'),summary=el('textarea'),backs=el('div');
 slug.value=source.slug||'';slug.disabled=!!pending||!!data.draft;summary.value=source.summary||'';summary.maxLength=350;
 slug.placeholder='example-travel-guide';
 if(isNew)view.append(label('Article summary',summary),label('Page URL slug · Generated from the English title',slug));
 const addBack=(v={})=>{
  const box=el('div','','box');
  for(const [key,name] of [['from','Source URL'],['to','Target URL on Tourflight'],['anchor','Link text']]){
   const f=el('input');f.dataset.key=key;f.value=v[key]||(key==='to'?'https://tourflight.fly'+(isNew?'/articles/'+slug.value:data.page):'');
   box.append(label(name,f))
  }
  box.append(button('Remove request',()=>box.remove()));backs.append(box)
 };
 for(const l of source.backlinks||[])addBack(l);
 const backlinkRows=()=>Array.from(backs.children,b=>Object.fromEntries(Array.from(b.querySelectorAll('input'),f=>[f.dataset.key,f.value.trim()])));
 const link=el('a','Original page ↗');link.href=data.page;link.target='_blank';link.rel='noopener';
 if(!admin)frame.style.width='min(970px,97vw)';
 const options=el('details'),box=el('div','','composer'),tools=el('div','','ribbon'),panel=el('div','','inlineTools'),counter=el('small');
 options.append(el('summary','Page settings, links & notes'));
 if(isNew)options.append(summary.parentElement,slug.parentElement);
 if(!(admin&&isNew&&!pending))options.append(button('+ Backlink request',()=>addBack()),backs);
 if(!pending&&!(admin&&isNew))options.append(label('Private note',note));
 if(admin&&isNew&&!pending){
  const file=el('input');file.type='file';file.accept='.txt,.md';
  file.onchange=async()=>{
   const f=file.files[0];if(!f)return;
   if(f.size>400000||!/[.](txt|md)$/i.test(f.name)){status.textContent='Choose .txt or .md under 400 KB';return}
   if(sheet.textContent.trim()&&!confirm('Replace current draft text?'))return;
   const lines=(await f.text()).split(/\r?\n/).filter(l=>l.trim());
   const title=lines[0]?.startsWith('# ')?lines.shift().slice(2):f.name.replace(/\.[^.]+$/,'');
   sheet.replaceChildren(leaf('h1',title,0));
   for(const line of lines){
    const m=line.match(/^(#{2,6}) /);sheet.append(leaf(m?'h'+m[1].length:'p',m?line.slice(m[0].length):line,1))
   }
   if(!lines.length)sheet.append(leaf('p','',1));sync()
  };
  options.append(label('Upload text · TXT / MD',file));
 }
 note.maxLength=700;summary.rows=2;slug.oninput=()=>slug.dataset.manual='1';
 sheet.className='storyCanvas';sheet.contentEditable='true';sheet.role='textbox';sheet.setAttribute('aria-multiline','true');sheet.setAttribute('aria-label','Article editor');
 sheet.spellcheck=true;
 const clean=(tag,value)=>{const n=document.createElement(tag);n.textContent=value;return n};
 function leaf(tag,value,i){
  const ph=photoData(value);
  const node=ph?picture(ph):clean(tag,'');
  node.dataset.idx=i;
  if(ph){node.contentEditable='false';node.dataset.photo=value;node.title='Edit image';return node}
  if(value){
   const tmp=reading([[i,tag,value]]).firstChild;
   node.append(...tmp.childNodes)
  }else node.append(el('br'));
  return node;
 }
 for(const [i,tag,value] of source.rows)sheet.append(leaf(tag,value,i));
 let range;
 const selection=()=>tree.getSelection?.()||window.getSelection();
 function remember(){
  const s=selection();
  if(s.rangeCount&&sheet.contains(s.anchorNode)&&sheet.contains(s.focusNode))range=s.getRangeAt(0).cloneRange()
 }
 function restore(){
  const saved=range?.cloneRange();sheet.focus();range=saved;const s=selection();
  if(range&&sheet.contains(range.commonAncestorContainer)){s.removeAllRanges();s.addRange(range)}
 }
 function block(){
  let n=range?.startContainer;
  while(n&&n.parentNode!==sheet)n=n.parentNode;
  return n||sheet.lastElementChild
 }
 function caret(n,end=true){
  range=document.createRange();range.selectNodeContents(n);range.collapse(!end);restore()
 }
 function markup(n){
  if(n.nodeType===3)return n.data;
  if(n.nodeName==='BR')return '\n';
  const str=Array.from(n.childNodes,markup).join('');
  if(!str.trim())return str;
  if(n.nodeName==='A'){
   const href=webURL(n.href);
   if(!href||n.textContent.length>200||/[\[\]\n]/.test(n.textContent))throw Error('Check link text and URL.');
   return '['+n.textContent+']('+href+')';
  }
  if(/^(B|STRONG)$/.test(n.nodeName))return '**'+str+'**';
  if(/^(I|EM)$/.test(n.nodeName))return '__'+str+'__';
  if(/^(DIV|P|H[1-6]|LI)$/.test(n.nodeName))return '\n'+str+'\n';
  return str;
 }
 function readRows(){
  const rows=[];let last=0;
  for(const n of sheet.childNodes){
   const idx=Number(n.dataset?.idx);
   if(Number.isInteger(idx)&&idx>=last)last=idx;
   const value=n.dataset?.photo||markup(n);
   for(const line of value.split(/\r?\n/).map(v=>v.trim()).filter(Boolean)){
    const tag=rows.length===0?'h1':/^H[2-6]$/.test(n.nodeName)?n.nodeName.toLowerCase():'p';
    rows.push([isNew?(rows.length?1:0):last,tag,line]);
   }
  }
  if(!rows.length||rows[0][2].startsWith('!photo:')||!(sheet.firstChild?.textContent||'').trim()&& !sheet.firstElementChild?.textContent.trim())throw Error('Add an article title.');
  if(data.hotel&&!isNew){
   const max=JSON.parse(doc.text).rows.at(-1)?.[0]??0;
   const intro=rows.findIndex((r,i)=>i>0&&!photoData(r[2]));
   if(intro<0||rows[intro][1]!=='p')throw Error('Add an introductory paragraph between the title and the first section heading.');
   rows[0][0]=0;
   rows.splice(1,0,rows.splice(intro,1)[0]);
   rows[1][0]=1;
   if((data.directorySlot||data.slot)&&!rows.slice(2).some(r=>r[1]==='p'&&!photoData(r[2])))throw Error('Add a body paragraph after the introduction.');
   let anchor=Math.min(2,max);
   for(const row of rows.slice(2)){
    anchor=Math.min(max,Math.max(anchor,row[0]));
    row[0]=anchor;
   }
  }
  if(rows[0][0]!==0)throw Error('Add an article title.');
  return rows
 }
 function sync(){
  if(isNew&&!pending&&!data.draft&&!slug.dataset.manual)slug.value=(sheet.firstElementChild?.textContent||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,80).replace(/^-|-$/g,'');
  counter.textContent=(sheet.innerText.trim().match(/\S+/g)||[]).length+' words';
 }
 sheet.oninput=()=>{
  if(!sheet.firstElementChild){
   const title=leaf('h1',sheet.textContent,0);
   sheet.replaceChildren(title,leaf('p','',1));caret(title)
  }
  remember();sync()
 };sheet.onkeyup=sheet.onmouseup=sheet.onfocus=remember;
 sheet.addEventListener('touchend',()=>setTimeout(remember,30));
 sheet.onpaste=e=>{e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'))};
 sheet.ondrop=e=>e.preventDefault();
 sheet.onkeydown=e=>{
  remember();
  if(e.key==='Enter'&&block()===sheet.firstElementChild){
   e.preventDefault();let n=sheet.children[1];
   if(!n||n.dataset.photo){n=leaf('p','',isNew?1:0);sheet.firstElementChild.after(n)}
   caret(n,false);
  }
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();linkTool()}
 };
 function act(text,fn){
  const b=button(text,fn);b.onmousedown=e=>{remember();e.preventDefault()};tools.append(b);return b
 }
 function command(c,v){
  restore();document.execCommand(c,false,v);remember();sync()
 }
 function hide(){panel.replaceChildren();panel.hidden=true}
 function show(...nodes){panel.replaceChildren(...nodes,button('×',hide));panel.hidden=false}
 function movePart(direction){
  const n=block();if(!n)return;const other=direction<0?n.previousElementSibling:n.nextElementSibling;
  const fixed=x=>!x||x===sheet.firstElementChild||(data.hotel&&x===sheet.children[1]);
  if(fixed(n)||fixed(other))return;
  const index=n.dataset.idx;n.dataset.idx=other.dataset.idx||0;other.dataset.idx=index||0;
  if(direction<0)other.before(n);else other.after(n);
  caret(n);sync()
 }
 act('• List',()=>{
  const n=block();
  if(!n||n===sheet.firstElementChild||n.dataset.photo)return;
  if(n.firstChild?.nodeType===3&&n.firstChild.data.startsWith('• '))n.firstChild.deleteData(0,2);
  else n.prepend(document.createTextNode('• '));
  caret(n);sync()
 });
 act('↑',()=>movePart(-1)).title='Move up';
 act('↓',()=>movePart(1)).title='Move down';
 function linkTool(){
  remember();
  if(!sheet.firstElementChild)throw Error('Write a title and paragraph first.');
  if(!range)caret(sheet.querySelector('p')||sheet.lastElementChild);
  const selected=range?.toString()||'';
  const n=range?.startContainer;
  const old=(n?.nodeType===3?n.parentElement:n)?.closest?.('a');
  const title=el('input'),url=el('input');title.maxLength=200;
  title.value=old?.textContent||selected;url.value=old?.href||'';url.placeholder='https://…';
  const apply=button('Apply link',()=>{
   const v=title.value.trim(),href=webURL(url.value.trim().replaceAll('(','%28').replaceAll(')','%29'));
   if(!href||!v||/[\[\]\n]/.test(v)||v.length>200)throw Error('Check link text and URL.');
   if(old){old.href=href;old.textContent=v;caret(old)}
   else{
    restore();remember();
    if(!range||!sheet.contains(range.commonAncestorContainer)||range.toString().includes('\n'))throw Error('Select text in one paragraph.');
    const a=clean('a',v);a.href=href;a.target='_blank';a.rel='noopener noreferrer nofollow ugc';
    range.deleteContents();range.insertNode(a);range.setStartAfter(a);range.collapse(true);restore()
   }
   hide();sync()
  },'primary');
  show(label('Link text',title),label('URL',url),apply);
  if(old)panel.append(button('Unlink',()=>{old.replaceWith(document.createTextNode(old.textContent));hide();sync()}));
  (title.value?url:title).focus()
 }
 function editPhoto(node){
  const a=photoData(node.dataset.photo),align=el('select'),width=el('select'),alt=el('input'),cap=el('input');
  for(const k of ['left','center','right'])align.append(new Option(k,k));
  for(const k of [35,50,75,100])width.append(new Option(k+'%',k));
  align.value=a[1];width.value=a[2];alt.value=a[3];cap.value=a[4];alt.maxLength=250;cap.maxLength=500;
  function update(){
   const data=[a[0],align.value,+width.value,alt.value,cap.value];
   const next=leaf('p','!photo:'+encodeURIComponent(JSON.stringify(data)),node.dataset.idx);
   node.replaceWith(next);node=next;sync()
  }
  for(const f of [align,width,alt,cap])f.oninput=update;
  show(label('Alt text',alt),label('Caption / credit',cap),align,width,button('Replace image',()=>choosePhoto(v=>{a[0]=photoData(v)[0];update()})),button('Remove',()=>{node.remove();hide();sync()}),button('Done',hide,'primary'))
 }
 function photo(cover){
  remember();let at=cover?sheet.firstElementChild:block();
  if(!at)throw Error('Write a title first.');
  if(data.hotel&&at===sheet.firstElementChild&&sheet.children[1])at=sheet.children[1];
  choosePhoto(v=>{
   const n=leaf('p',v,isNew?1:at.dataset.idx||0);at.after(n);
   if(!n.nextSibling)n.after(leaf('p','',n.dataset.idx));
   editPhoto(n);n.scrollIntoView({block:'center'})
  })
 }
 sheet.onclick=e=>{
  const fig=e.target.closest('figure');if(fig)return editPhoto(fig);
  if(e.target.closest('a')){e.preventDefault();const a=e.target.closest('a');caret(a);linkTool()}
 };
 const kind=el('select');kind.setAttribute('aria-label','Text style');
 for(const k of ['p','h2','h3','h4','h5','h6'])kind.append(new Option(k==='p'?'Paragraph':k.toUpperCase(),k));
 kind.onmousedown=remember;
 kind.onchange=()=>{
  const n=block();
  if(!n||n===sheet.firstElementChild||n.dataset.photo||(data.hotel&&n===sheet.children[1]))return;
  const changed=el(kind.value);changed.dataset.idx=n.dataset.idx||0;changed.append(...n.childNodes);n.replaceWith(changed);caret(changed);sync()
 };
 tools.append(kind);
 act('B',()=>command('bold')).style.fontWeight='900';act('I',()=>command('italic')).style.fontStyle='italic';
 act('↗ Link',linkTool);act('+ Photo',()=>photo(false));act('★ Cover',()=>photo(true));
 act('↶',()=>command('undo')).title='Undo';act('↷',()=>command('redo')).title='Redo';
 hide();
 const toggle=button('Preview',()=>{
  if(!sheet.hidden){preview.replaceChildren(reading(readRows()));if(isNew&&summary.value)preview.prepend(clean('p',summary.value))}
  sheet.hidden=!sheet.hidden;preview.hidden=!sheet.hidden;tools.hidden=sheet.hidden;hide();
  toggle.textContent=sheet.hidden?'Edit':'Preview'
 });
 preview.hidden=true;box.append(tools,panel,sheet,preview);
 const send=button(pending?'Save changes':isNew&&admin?'Save draft':'Submit for review',async()=>{
  const rows=isNew?readRows().flatMap(([i,t,v])=>t==='p'&&v?v.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(x=>[i,t,x]):[[i,t,v]]):readRows();
  if(!rows.slice(1).some(r=>r[1]==='p'&&!photoData(r[2])))throw Error('Add a paragraph.');
  if(isNew&&!summary.value.trim())summary.value=rows.slice(1).find(r=>r[1]==='p'&&!photoData(r[2]))[2].replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/\*\*|__/g,'').slice(0,350);
  if(isNew&&!slug.value)slug.value='story-'+Date.now();
  if(rows.some(r=>!r[2]))throw Error('Complete the empty sections or remove them.');
  const proposal={page:data.page,...doc,proposed:JSON.stringify({fingerprint:source.fingerprint,seo:seo.read(),rows,backlinks:backlinkRows(),...(isNew?{slug:slug.value.trim(),summary:summary.value.trim()}:{})}),note:note.value};
  if(pending)return saveRevision(pending,doc,proposal.proposed);
  if(isNew&&admin){
   const content=rows.slice(1).map(([,t,v])=>t==='p'?v:'#'.repeat(Number(t[1]))+' '+v).join('\n');
   await review({action:'save',id:data.draft?.id,rev:data.draft?.rev,title:rows[0][2],summary:summary.value,slug:slug.value,body:content,seo:seo.read()});return home()
  }
  if(isNew)await request('/api/suggest-edit',{...proposal,newStory:true});else if(admin)await review({...proposal,action:'guide'});else await request('/api/suggest-edit',proposal);
  header('Submitted for review',admin?null:close());view.append(el('p','Your changes will appear after approval.'));
  frame.scrollTop=0;window.scrollTo(0,0)
 },'primary');

 bar.append(toggle,counter);
 if(!isNew)bar.append(link);
 if(pending)bar.append(button('Cancel',()=>load()));
 bar.append(send);
 view.append(box,seo.box,bar,options);
 if(isNew&&!pending&&!data.draft){const attach=el('details');attach.append(el('summary','Open an existing Tourflight page'),attachBox());if(!admin||can('guides'))view.append(attach)}
 if(admin)window.scrollTo(0,0);else frame.scrollTop=0;
 if(isNew&&!pending&&!data.draft)caret(sheet.firstElementChild,false);
 const adjust=()=>{
  const h=view.querySelector('header');
  box.style.setProperty('--pin',(!admin&&h?h.offsetHeight:0)+'px');
  box.style.setProperty('--bar',tools.offsetHeight+'px');
 };
 const observer=new ResizeObserver(()=>{if(!box.isConnected)observer.disconnect();else adjust()});
 observer.observe(tools);adjust();sync();
 const dirty=new MutationObserver(()=>{sheet.dataset.dirty='1';if(!sheet.isConnected)dirty.disconnect()});
 dirty.observe(sheet,{childList:true,subtree:true,characterData:true});box.oninput=options.oninput=()=>{sheet.dataset.dirty='1'};
}
function suggest(){
 frame.style.width='min(620px,94vw)';
 header('Suggest an edit',close());
 if(!frame.open)frame.showModal();
 const choices=el('div','','choose');
 for(const [mode,icon,title,desc] of [
  ['passage','✎','Edit a specific passage','See the whole article and correct individual sections.'],
  ['full','☷','Edit full page','Edit the entire article in one place, including links and photos.']
 ]){
  const item=button('',async()=>{
   status.textContent='Loading article…';
   const data=await request(location.pathname+location.search);
   if(!choices.isConnected||!frame.open)return;
   if(mode==='full'){
    if(!data.document)throw Error('Full page editing is unavailable for this page. Choose a specific passage.');
    fullGuide(data);
   }else passageEditor(data);
  });
  const graphic=el('span',icon);graphic.setAttribute('aria-hidden','true');
  item.append(graphic,el('strong',title),el('small',desc));item.setAttribute('aria-label',title);choices.append(item)
 }
 view.append(choices,el('small','All suggestions are reviewed before publication.'))
}
function passageEditor(data){
 frame.style.width='min(920px,97vw)';
 header('Edit a specific passage',close());
 const doc=data.document,body=doc&&JSON.parse(doc.text);
 const rows=body?body.rows.map(([,label,text],index)=>({label,text,index})):data.blocks;
 const changes=new Map(),paper=el('div','','passages'),dock=el('div','','reviewDock'),count=el('strong'),note=el('textarea');
 note.rows=2;note.maxLength=700;
 const details=el('details');details.append(el('summary','Add a private note or source'),note);
 const send=button('Send for review',async()=>{
  if([...changes.values()].some(v=>!v))throw Error('Complete the empty correction first.');
  if(!changes.size)throw Error('Edit a passage before sending.');
  if(doc){
   const updated=body.rows.map((r,i)=>changes.has(i)?[r[0],r[1],changes.get(i)]:r);
   await request('/api/suggest-edit',{page:data.page,...doc,proposed:JSON.stringify({...body,rows:updated}),note:note.value});
  }else{
   const [i,proposed]=changes.entries().next().value;
   await request('/api/suggest-edit',{page:data.page,...rows[i],proposed,note:note.value});
  }
  header('Thank you',close());view.append(el('p','Your corrections have been sent for review. The published page will stay unchanged until approval.'));
 },'primary');
 function refresh(){
  count.textContent=changes.size+' '+(changes.size===1?'correction':'corrections');
  send.disabled=!changes.size
 }
 const back=button('← Back',()=>{if(!changes.size||confirm('Discard corrections?'))suggest()});
 const intro=el('div','','tip');
 intro.append(el('strong','Make a correction'),el('p','Select any heading or paragraph below. '+(doc?'Send all your changes together.':'Send one change at a time.')));
 view.append(intro,paper,details,dock);dock.append(back,count,send);refresh();
 let total=0;
 rows.forEach((r,i)=>{
  if(photoData(r.text)){paper.append(picture(photoData(r.text)));return}
  if(!r.text.trim()||(data.slot&&i===2))return;
  total++;
  const card=el('div','','part'),content=el('div','','copy'),badge=el('small'),edit=button('✎ Edit',open,'editPart');
  const kind=r.label==='p'?'Paragraph':r.label==='h1'?'Title':'Heading';
  const preview=()=>{
   const changed=changes.has(i);
   badge.textContent=kind+' '+totalHere+(changed?'   ·   Edited':'');
   card.classList.toggle('changed',changed);
   const text=changes.get(i)||r.text;
   content.replaceChildren(reading([[0,r.label,text]]).firstChild);
   edit.textContent=changed?'✎ Revise':'✎ Edit'
  };
  const totalHere=total;
  const line=el('div','','partHead');line.append(badge,edit);
  card.append(line,content);paper.append(card);preview();
  content.onclick=e=>{if(!e.target.closest('a'))open()};
  function open(){
   if(card.querySelector('textarea'))return;
   if(!doc&&changes.size&&!changes.has(i))throw Error('Send or undo your other correction first.');
   const pane=el('div','','fix'),area=el('textarea'),original=el('details'),tools=el('div','','row');
   area.maxLength=r.label==='p'?(doc?12000:6000):(doc?500:300);
   area.value=changes.get(i)||r.text;area.rows=3;
   original.append(el('summary','Show original'),el('p',r.text));
   const error=el('small','','danger');
   function update(){
    area.style.height='auto';area.style.height=Math.min(490,area.scrollHeight+6)+'px';
    const text=area.value.trim();
    if(text===r.text.trim())changes.delete(i);else changes.set(i,text);
    error.textContent=text?'':'A correction cannot be empty.';
    preview();refresh()
   }
   function finish(){
    if(!area.value.trim()){area.focus();return}
    pane.remove();content.hidden=edit.hidden=false;preview()
   }
   const mark=(a,b)=>{const start=area.selectionStart,end=area.selectionEnd;
    if(start===end){error.textContent='Select some text first.';area.focus();return}
    const text=area.value.slice(start,end);
    if(a==='['){
     const address=prompt('Destination URL','https://');if(!address)return;
     const v=webURL(address.trim());if(!v){error.textContent='Enter a valid HTTP or HTTPS address.';return}
     b=']('+v+')'
    }
    area.setRangeText(a+text+b,start,end,'end');area.focus();update()
   };
   if(doc)tools.append(button('Bold',()=>mark('**','**')),button('Italic',()=>mark('__','__')),button('↗ Link',()=>mark('[','')));
   pane.append(original,label('Your revision',area),error,tools);
   tools.append(button('Undo correction',()=>{area.value=r.text;update();finish()}),button('Done',finish,'primary'));
   card.append(pane);content.hidden=edit.hidden=true;area.oninput=update;update();
   area.focus();area.setSelectionRange(area.value.length,area.value.length)
  }
 });
 if(!total){dock.remove();intro.textContent='No editable passages are available.';view.append(back)}
}
if(!admin){
 trigger.textContent='✎ '+'Suggest an edit';
 const fresh=document.getElementById('tf-new-story');if(fresh)fresh.onclick=startStory;
 trigger.onclick=suggest;
 frame.addEventListener('close',()=>view.replaceChildren());return;
}
})();
