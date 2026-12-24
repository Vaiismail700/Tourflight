(()=>{
'use strict';
const admin=document.getElementById('tf-review'),trigger=document.querySelector('#tf-contribute button');
if(!admin&&!trigger)return;
const bn=document.documentElement.lang==='bn'||navigator.language.startsWith('bn');
const t=(en,bd)=>bn?bd:en;
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n};
const frame=admin||el('dialog');if(!admin){
 frame.style.cssText='width:min(650px,94vw);max-height:89vh;max-height:89dvh;overscroll-behavior:contain;scroll-padding-top:76px;padding:0;border:0;border-radius:20px;margin:auto;overflow:auto;box-shadow:0 20px 100px #001d3680';
 document.body.append(frame);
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
 const name=t('Close','বন্ধ করুন'),b=button('',()=>frame.close(),'dismiss');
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
   status.textContent='ছবি প্রস্তুত হচ্ছে…';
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
  const n=++serial;if(!url.value.trim())return;
  try{
   const u=new URL(url.value.trim(),location.origin);
   if(![location.origin,'https://tourflight.fly','https://www.tourflight.fly'].includes(u.origin)||!/^\/(hotels|articles|flights)\//.test(u.pathname)||u.searchParams.has('page'))throw Error('একটি Tourflight আর্টিকেল বা শহরের পেজের লিংক দিন।');
   out.textContent='পেজ খোলা হচ্ছে…';
   const result=await request(u.pathname);
   if(n!==serial)return;
   if(!result.document)throw Error('এই পেজে লেখা সংযুক্ত করা যায়নি।');
   fullGuide(result);
  }catch(e){out.textContent=e.message}
 }
 url.oninput=()=>{serial++;if(url.value.trim().endsWith('.html'))open()};
 url.onkeydown=e=>{if(e.key==='Enter')open()};
 wrap.append(label('বিদ্যমান পেজের লিংক পেস্ট করুন',url),button('লিংক খুলুন',open),out);return wrap;
}
function startStory(){
 if(!admin&&!frame.open)frame.showModal();
 header('আর্টিকেল লিখুন',admin?null:close());
 if(!admin||can('guides'))view.append(attachBox());
 if(admin&&can('guides'))view.append(button('শহর খুঁজে নিন',guides));
 if(!admin||can('write'))view.append(button('+ একদম নতুন পেজ',blankArticle,'primary'));
 if(admin&&can('write'))view.append(button('TXT / MD ফাইল থেকে লিখুন',()=>writePost({})));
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
function fullGuide(data,pending){
 const doc=data.document;
 if(!doc)throw Error('Full guide not available.');
 header(doc.block==='new'?'নতুন আর্টিকেল':'পুরো গাইড সম্পাদনা',admin?null:close());
 const sheet=el('div'),note=el('textarea'),bar=el('div','','row'),preview=el('div');
 const source=JSON.parse(pending?pending.proposed:doc.text);
 if(data.slot&&!pending){source.rows[0][2]='';source.rows[1][2]='';source.rows[2][2]=''}
 if(!data.hotel&&pending&&data.page.startsWith('/hotels/'))data.hotel=true;
 if(doc.block!=='new')view.append(el('p','সংযুক্ত পেজ · '+decodeURI(data.page)));
 const isNew=doc.block==='new';
 const slug=el('input'),summary=el('textarea'),backs=el('div');
 slug.value=source.slug||'';slug.disabled=!!pending;summary.value=source.summary||'';summary.maxLength=350;
 slug.placeholder='example-travel-guide';
 if(isNew)view.append(label('SEO description · সারাংশ',summary),label('নতুন URL · ইংরেজি শিরোনাম থেকে তৈরি হবে',slug));
 const addBack=(v={})=>{
  const box=el('div','','box');
  for(const [key,name] of [['from','Source URL · কোন সাইটের কোন পেজ থেকে'],['to','Target URL · Tourflight-এর কোন পেজে'],['anchor','Link text']]){
   const f=el('input');f.dataset.key=key;f.value=v[key]||(key==='to'?'https://tourflight.fly'+(isNew?'/articles/'+slug.value:data.page):'');
   box.append(label(name,f))
  }
  box.append(button('Remove request',()=>box.remove()));backs.append(box)
 };
 for(const l of source.backlinks||[])addBack(l);
 const backlinkRows=()=>Array.from(backs.children,b=>Object.fromEntries(Array.from(b.querySelectorAll('input'),f=>[f.dataset.key,f.value.trim()])));
 const link=el('a','মূল পেজ ↗');link.href=data.page;link.target='_blank';link.rel='noopener';
 css.textContent+=' .paper{border-bottom:1px solid #deebe8;padding:12px 0}.paper textarea{border:1px solid transparent;background:#f6faf9;line-height:1.55;overflow:hidden}.paper select{width:auto;margin:0}.paper .row{margin:0;gap:5px}.paper button,.paper select{font-size:13px;padding:5px 9px;min-height:35px}';
 if(!admin)frame.style.width='min(900px,96vw)';
 function add(idx,tag,text,after,before=false){
  const box=el('div','','paper'),kind=el('select'),area=el('textarea'),tools=el('div','','row');
  box.dataset.anchor=String(idx);
  for(const k of tag==='h1'?['h1']:['p','h2','h3','h4','h5','h6'])kind.append(new Option(k==='p'?'Paragraph':k.toUpperCase(),k));
  kind.value=tag;area.value=text;area.rows=1;
  if(data.slot&&idx===2)area.placeholder='এখানে আর্টিকেল লিখুন';
  const size=()=>{area.style.fontSize=({h1:28,h2:23,h3:20,h4:18,h5:17,h6:16,p:16})[kind.value]+'px';area.style.fontWeight=kind.value==='p'?400:700;area.style.height='auto';area.style.height=area.scrollHeight+6+'px'};
  if(tag==='h1'&&isNew&&!pending){
   slug.oninput=()=>slug.dataset.manual='yes';
   area.addEventListener('input',()=>{if(!slug.dataset.manual)slug.value=area.value.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,80).replace(/-$/,'')});
  }
  area.oninput=size;kind.onchange=size;
  const placement=el('select'),type=el('select');
  for(const k of ['p','h2','h3','h4','h5','h6','link'])type.append(new Option(({p:'+ Paragraph',link:'+ Link'})[k]||'+ Heading '+k.toUpperCase(),k));
  placement.append(new Option('After · পরে','after'));
  if(tag!=='h1'&&!(data.hotel&&idx===1))placement.append(new Option('Before · আগে','before'));
  const panel=el('div'),caption=el('input'),href=el('input');panel.hidden=true;
  href.placeholder='https://…';let left=0,right=0;
  const openLink=()=>{if(photoData(area.value))return;left=area.selectionStart;right=area.selectionEnd;caption.value=area.value.slice(left,right);panel.hidden=false;caption.focus()};
  panel.append(label('Link text',caption),label('Destination URL',href),button('Insert link',()=>{
   const url=webURL(href.value.trim()),txt=caption.value.trim();
   if(!url||!txt||txt.length>200||/[\[\]\n]/.test(txt))throw Error('Enter link text and an HTTP or HTTPS address.');
   area.setRangeText('['+txt+']('+url+')',left,right,'end');panel.hidden=true;area.focus();size()
  }),button('Cancel',()=>panel.hidden=true));
  tools.append(kind,type,placement,button('Add',()=>{
   if(type.value==='link')return openLink();
   add(idx,type.value,'',box,placement.value==='before')
  }),button('🔗 Link',openLink));
  const photo=photoData(text),seo=data.hotel&&idx===1&&tag==='p'&&!photo&&!sheet.querySelector('[data-seo]')&&!after;
  if(seo){box.dataset.seo='1';tools.prepend(el('b','SEO description'));kind.disabled=true}
  if(tag==='h1')tools.prepend(el('b','Title'));
  const move=direction=>{
   const peer=direction<0?box.previousElementSibling:box.nextElementSibling;
   if(!peer||peer===sheet.firstElementChild||peer.dataset.seo)return;
   const a=box.dataset.anchor;box.dataset.anchor=peer.dataset.anchor;peer.dataset.anchor=a;
   if(direction<0)peer.before(box);else peer.after(box);
  };
  if(tag!=='h1'&&!seo)tools.append(button('↑',()=>move(-1)),button('↓',()=>move(1)));
  if(!photo&&tag!=='h1'&&!seo){
   for(const [name,mark] of [['Bold','**'],['Italic','__']])tools.append(button(name,()=>{
    const v=area.value.slice(area.selectionStart,area.selectionEnd);
    if(!v)throw Error('আগে লেখাটি সিলেক্ট করুন।');
    area.setRangeText(mark+v+mark,area.selectionStart,area.selectionEnd,'end');area.focus();size()
   }))
  }
  if(photo){
   area.hidden=true;kind.disabled=true;tools.lastElementChild;
   const align=el('select'),width=el('select'),alt=el('input'),cap=el('input'),show=el('div');
   for(const a of ['left','center','right'])align.append(new Option(a,a));
   for(const w of [35,50,75,100])width.append(new Option(w+'%',w));
   align.value=photo[1];width.value=photo[2];alt.value=photo[3];cap.value=photo[4];alt.maxLength=250;cap.maxLength=500;
   const sync=()=>{const a=[photo[0],align.value,Number(width.value),alt.value,cap.value];area.value='!photo:'+encodeURIComponent(JSON.stringify(a));show.replaceChildren(picture(a))};
   for(const n of [align,width,alt,cap])n.oninput=sync;
   sync();box.append(show,align,width,label('Alt text',alt),label('Caption / credit',cap),button('Replace image',()=>choosePhoto(v=>{photo[0]=photoData(v)[0];sync()})));
  }
  tools.append(button('+ ছবি',()=>choosePhoto(v=>add(idx,'p',v,box,placement.value==='before'))));
  if(tag!=='h1'&&!seo)tools.append(button('Remove',()=>{if(!area.value||confirm('Remove this block?'))box.remove()}));
  box.prepend(tools,area,panel);if(after){if(before)after.before(box);else after.after(box);area.focus()}else sheet.append(box);
  requestAnimationFrame(size)
 }
 const readRows=()=>Array.from(sheet.children,b=>[Number(b.dataset.anchor),b.querySelector('select').value,b.querySelector('textarea').value.trim()]);
 const toggle=button('Preview',()=>{
  sheet.hidden=!sheet.hidden;preview.hidden=!sheet.hidden;toggle.textContent=sheet.hidden?'Edit':'Preview';
  preview.replaceChildren(reading(readRows()),proposalInfo({rows:readRows(),backlinks:backlinkRows(),summary:summary.value}));
 });
 const send=button(pending?'সংশোধন সংরক্ষণ করুন':isNew&&admin?'Save draft':'Submit for review · জমা দিন',async()=>{
  const rows=isNew?readRows().flatMap(([i,t,v])=>t==='p'&&v?v.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(x=>[i,t,x]):[[i,t,v]]):readRows();
  if(isNew&&!slug.value)slug.value='story-'+Date.now();
  if(rows.some(r=>!r[2]))throw Error('খালি অংশ পূরণ করুন অথবা Remove চাপুন।');
  const proposal={page:data.page,...doc,proposed:JSON.stringify({fingerprint:source.fingerprint,rows,backlinks:backlinkRows(),...(isNew?{slug:slug.value.trim(),summary:summary.value.trim()}:{})}),note:note.value};
  if(pending)return saveRevision(pending,doc,proposal.proposed);
  if(isNew&&admin){
   const content=rows.slice(1).map(([,t,v])=>t==='p'?v:'#'.repeat(Number(t[1]))+' '+v).join('\n');
   await review({action:'save',title:rows[0][2],summary:summary.value,slug:slug.value,body:content});return home()
  }
  if(isNew)await request('/api/suggest-edit',{...proposal,newStory:true});else if(admin)await review({...proposal,action:'guide'});else await request('/api/suggest-edit',proposal);
  header('অনুমোদনের জন্য জমা হয়েছে',admin?null:close());view.append(el('p','অনুমোদন হলে পরিবর্তনগুলো একসঙ্গে প্রকাশিত হবে।'));
  frame.scrollTop=0;window.scrollTo(0,0)
 },'primary');
 bar.append(toggle,button('+ কভার ছবি',()=>choosePhoto(v=>{
  const anchor=sheet.querySelector('[data-seo]')||sheet.firstElementChild;
  add(Number(anchor.dataset.anchor),'p',v,anchor)
 })));if(!isNew)bar.append(link);
 view.append(el('p','একসঙ্গে পুরো লেখা সম্পাদনা করুন। ছবি, টেবিল ও লিংক তাদের জায়গায় থাকবে।'),bar,sheet,preview,button('+ Backlink request',()=>addBack()),el('small','শুধু রিভিউয়ের জন্য। অন্য সাইটে স্বয়ংক্রিয়ভাবে লিংক বসবে না।'),backs,label('Note · ঐচ্ছিক',note),send);
 if(pending){note.parentElement.remove();bar.append(button('Cancel',()=>load()));window.scrollTo(0,0)}
 note.maxLength=700;
 for(const r of source.rows)add(...r);
 const titleBox=sheet.firstElementChild;
 if(isNew){
  const fields=el('div');fields.append(summary.parentElement,slug.parentElement);titleBox.append(fields)
 }
 if(admin&&isNew&&!pending){note.parentElement.remove();backs.previousElementSibling.previousElementSibling.remove();backs.previousElementSibling.remove();backs.remove()}
 
}
async function suggest(){
 header(t('Suggest an edit','সংশোধনের প্রস্তাব দিন'),close());
 if(!frame.open)frame.showModal();
 status.textContent=t('Loading…','অপেক্ষা করুন…');
 const data=await request(location.pathname+location.search);
 status.textContent='';
 if(data.document)return fullGuide(data);
 if(!data.blocks.length){status.textContent=t('No editable text here. Please contact info@tourflight.fly.','এখানে সম্পাদনাযোগ্য লেখা নেই। info@tourflight.fly-এ জানান।');return;}
 const choice=el('select'),before=el('div','','box'),after=el('textarea'),note=el('textarea'),draft=new Map();
 after.rows=6;note.rows=2;note.maxLength=700;
 const search=el('input');search.type='search';search.placeholder=t('Find words on this page','এই পেজে শব্দ খুঁজুন');
 let current=-1;
 function change(){
  if(current>=0)draft.set(current,after.value);
  current=choice.selectedIndex<0?-1:Number(choice.value);
  const b=data.blocks[current];
  after.disabled=!b;choice.disabled=!b;
  if(!b){before.textContent=t('No matching passage.','কোনো লেখা পাওয়া যায়নি।');after.value='';return;}
  before.textContent=b.text;after.maxLength=b.label==='p'?6000:300;after.value=draft.get(current)??b.text;
 }
 function filter(){
  const term=search.value.trim().toLowerCase(),list=document.createDocumentFragment();
  for(const [i,b] of data.blocks.entries()){
   const pos=b.text.toLowerCase().indexOf(term);if(pos<0)continue;
   const start=Math.max(0,pos-24);
   list.append(new Option((i+1)+' · '+(start?'…':'')+b.text.slice(start,start+95),String(i)));
  }
  choice.replaceChildren(list);change();
 }
 choice.onchange=change;search.oninput=filter;filter();
 const submit=button(t('Send for review','অনুমোদনের জন্য পাঠান'),async()=>{
  if(current<0)throw Error(t('Select a passage.','লেখা নির্বাচন করুন।'));
  const b=data.blocks[current],proposed=after.value.trim();
  if(!proposed||proposed===b.text.trim())throw Error(t('Change the text before sending.','আগে লেখাটি সংশোধন করুন।'));
  await request('/api/suggest-edit',{page:data.page,...b,proposed,note:note.value});
  header(t('Thank you','ধন্যবাদ'),close());view.append(el('p',t('Your edit is awaiting the site owner’s review. The page has not changed yet.','প্রস্তাবটি মালিকের অনুমোদনের অপেক্ষায় আছে। পেজের লেখা এখনো বদলায়নি।')));
 },'primary');
 view.append(el('p',t('Edit one passage at a time. Only the owner can publish changes.','একবারে একটি অংশ সংশোধন করুন। শুধু সাইটের মালিক প্রকাশ করতে পারবেন।')),label(t('Search text','লেখা খুঁজুন'),search),label(t('Choose a passage','লেখা নির্বাচন করুন'),choice),before,label(t('Your revision','আপনার সংশোধন'),after),label(t('Reason or source (optional, private)','কারণ বা তথ্যসূত্র (ঐচ্ছিক, শুধু মালিক দেখবেন)'),note),el('p',t('We store the proposal and note for review. Do not include personal details. Approved text becomes public.','প্রস্তাব ও নোট সংরক্ষিত থাকবে। ব্যক্তিগত তথ্য দেবেন না। অনুমোদিত লেখা প্রকাশিত হবে।')),submit);
}
if(!admin){
 trigger.textContent='✎ '+t('Suggest an edit','সংশোধনের প্রস্তাব দিন');
 const fresh=document.getElementById('tf-new-story');if(fresh)fresh.onclick=startStory;
 trigger.onclick=()=>suggest().catch(e=>status.textContent=e.message);
 frame.addEventListener('close',()=>view.replaceChildren());return;
}
})();
