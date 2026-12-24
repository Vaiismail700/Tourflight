(()=>{
'use strict';
const admin=document.getElementById('tf-review'),trigger=document.querySelector('#tf-contribute button');
if(!admin&&!trigger)return;
const bn=document.documentElement.lang==='bn'||navigator.language.startsWith('bn');
const t=(en,bd)=>bn?bd:en;
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n};
const frame=admin||el('dialog');if(!admin){
 frame.style.cssText='width:min(650px,94vw);max-height:89dvh;padding:0;border:0;border-radius:20px;margin:auto;overflow:auto;box-shadow:0 20px 100px #001d3680';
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
const view=el('section'),status=el('div');status.setAttribute('role','status');tree.append(css,view);
const button=(text,fn,cls)=>{let b=el('button',text,cls);b.type='button';b.onclick=async()=>{b.disabled=true;status.textContent='';try{await fn()}catch(e){status.textContent=e.message;status.scrollIntoView({block:'nearest'})}finally{b.disabled=false}};return b};
const label=(text,n)=>{const l=el('label',text);l.append(n);return l};
function header(title,action){
 const h=el('header');h.append(el('b','TOURFLIGHT  /  '+(admin?'REVIEW':'COMMUNITY')));if(action)h.append(action);
 status.textContent='';view.replaceChildren(h,el('h1',title),status);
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
const close=()=>button(t('Close','বন্ধ করুন'),()=>frame.close());
function fullGuide(data){
 const doc=data.document;
 if(!doc)throw Error('Full guide not available.');
 header('পুরো গাইড সম্পাদনা',admin?null:close());
 const sheet=el('div'),note=el('textarea'),bar=el('div','','row'),preview=el('div');
 const source=JSON.parse(doc.text);
 const link=el('a','মূল পেজ ↗');link.href=data.page;link.target='_blank';link.rel='noopener';
 css.textContent+=' .paper{border-bottom:1px solid #deebe8;padding:12px 0}.paper textarea{border:1px solid transparent;background:#f6faf9;line-height:1.55;overflow:hidden}.paper select{width:auto;margin:0}.paper .row{margin:0;gap:5px}.paper button,.paper select{font-size:13px;padding:5px 9px;min-height:35px}';
 if(!admin)frame.style.width='min(900px,96vw)';
 function add(idx,tag,text,after){
  const box=el('div','','paper'),kind=el('select'),area=el('textarea'),tools=el('div','','row');
  box.dataset.anchor=String(idx);
  for(const k of tag==='h1'?['h1']:['p','h2','h3','h4'])kind.append(new Option(k==='p'?'Paragraph':k.toUpperCase(),k));
  kind.value=tag;area.value=text;area.rows=1;
  const size=()=>{area.style.fontSize=({h1:28,h2:23,h3:20,h4:18,p:16})[kind.value]+'px';area.style.fontWeight=kind.value==='p'?400:700;area.style.height='auto';area.style.height=area.scrollHeight+6+'px'};
  area.oninput=size;kind.onchange=size;
  tools.append(kind,button('+ Paragraph',()=>add(idx,'p','',box)),button('+ Heading',()=>add(idx,'h2','',box)));
  if(tag!=='h1')tools.append(button('Remove',()=>{if(!area.value||confirm('Remove this block?'))box.remove()}));
  box.append(tools,area);if(after){after.after(box);area.focus()}else sheet.append(box);
  requestAnimationFrame(size)
 }
 const readRows=()=>Array.from(sheet.children,b=>[Number(b.dataset.anchor),b.querySelector('select').value,b.querySelector('textarea').value.trim()]);
 const toggle=button('Preview',()=>{
  sheet.hidden=!sheet.hidden;preview.hidden=!sheet.hidden;toggle.textContent=sheet.hidden?'Edit':'Preview';
  preview.replaceChildren(...readRows().map(([,t,v])=>el(t,v)));
 });
 const send=button('Submit for review · জমা দিন',async()=>{
  const rows=readRows();
  if(rows.some(r=>!r[2]))throw Error('খালি অংশ পূরণ করুন অথবা Remove চাপুন।');
  const proposal={page:data.page,...doc,proposed:JSON.stringify({fingerprint:source.fingerprint,rows}),note:note.value};
  if(admin)await review({...proposal,action:'guide'});else await request('/api/suggest-edit',proposal);
  header('অনুমোদনের জন্য জমা হয়েছে',admin?null:close());view.append(el('p','অনুমোদন হলে পরিবর্তনগুলো একসঙ্গে প্রকাশিত হবে।'));
  frame.scrollTop=0;window.scrollTo(0,0)
 },'primary');
 bar.append(toggle,link);
 view.append(el('p','একসঙ্গে পুরো লেখা সম্পাদনা করুন। ছবি, টেবিল ও লিংক তাদের জায়গায় থাকবে।'),bar,sheet,preview,label('Note · ঐচ্ছিক',note),send);
 note.maxLength=700;
 for(const r of source.rows)add(...r);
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
 trigger.onclick=()=>suggest().catch(e=>status.textContent=e.message);
 frame.addEventListener('close',()=>view.replaceChildren());return;
}
const review=o=>request('/api/review-edits',o);
const slots={top:'Top banner · উপরে',left:'Left banner · বামে',right:'Right banner · ডানে',offer:'Flight offers · অফার'};
function checks(text,on){
 const input=el('input');input.type='checkbox';input.checked=on;
 const row=el('label','', 'switch');row.append(input,document.createTextNode(' '+text));return {row,input};
}
async function showAds(){
 const seq=++sequence;
 const cfg=await review({action:'ads'});
 if(seq===sequence)adsPanel(cfg);
}
function adsPanel(cfg,saved=''){
 const seq=++sequence;
 header('Ads · বিজ্ঞাপন',button('Sign out',login));
 const nav=el('div','','row');
 nav.append(button('← Edit requests',()=>load()),button('+ Add ad · নতুন বিজ্ঞাপন',()=>editor({name:'',url:'',group:'top',enabled:true}),'primary'));
 view.append(nav);
 if(saved)view.append(el('p',saved,'new'));
 async function save(op,params={}){
  const next=await review({action:'ads',op,revision:cfg.revision,...params});
  if(seq===sequence)adsPanel(next,'Saved · পরিবর্তন সংরক্ষিত হয়েছে।');
 }
 const global=el('div','','box'),enabled=checks('Show ads · সব বিজ্ঞাপন চালু',cfg.enabled),google=checks('Existing AdSense on guides',cfg.google);
 const seconds=el('input');seconds.type='number';seconds.min=2;seconds.max=60;seconds.value=cfg.seconds;
 global.append(enabled.row,google.row,el('small',cfg.googleConfigured?'Publisher ID configured':'No publisher ID configured. This switch does not add AdSense.'),label('Banner rotation · সেকেন্ড (2–60)',seconds),button('Save settings',()=>save('settings',{enabled:enabled.input.checked,google:google.input.checked,seconds:Number(seconds.value)}),'primary'));
 view.append(global);
 if(!cfg.enabled)view.append(el('p','All ads paused · সব বিজ্ঞাপন বন্ধ আছে।','box'));
 const grid=el('div','','adgrid');view.append(grid);
 for(const [group,title] of Object.entries(slots)){
  const ads=cfg.ads.filter(a=>a.group===group);
  grid.append(el('h2',title+' ('+ads.length+')','group'));
  for(const ad of ads){
   const card=el('div','','adcard');
   if(ad.image){const img=el('img');img.src=ad.image;img.alt=ad.name;card.append(img)}
   const name=el('h2',ad.name),state=el('b',!cfg.enabled?'Paused globally':ad.enabled?'● Active':'Paused');
   card.append(state,name,el('small',new URL(ad.url).hostname));
   const row=el('div','','row');
   row.append(button('Edit · পরিবর্তন',()=>editor(ad),'primary'),button(ad.enabled?'Pause':'Enable',()=>save('save',{...ad,enabled:!ad.enabled})));
   card.append(row);grid.append(card);
  }
 }
 function editor(ad){
  header(ad.id?'Edit ad · পরিবর্তন':'New ad · নতুন বিজ্ঞাপন',button('Cancel',()=>adsPanel(cfg)));
  const name=el('input'),url=el('input'),group=el('select'),file=el('input'),preview=el('img'),hint=el('small'),on=checks('Enabled · চালু',ad.enabled);
  name.value=ad.name;name.maxLength=150;url.value=ad.url;url.type='url';url.placeholder='https://';url.maxLength=2048;
  for(const [id,text] of Object.entries(slots))group.add(new Option(text,id));
  group.value=ad.group;
  file.type='file';file.accept='image/jpeg,image/png,image/webp';
  const media=el('div','','adcard');
  if(ad.image)preview.src=ad.image;else preview.hidden=true;
  preview.alt='Banner preview';
  const layout=()=>{media.hidden=group.value==='offer';hint.textContent=(group.value==='top'?'1200 × 150':'300 × 1200')+' px recommended · JPG, PNG, WebP · max 2 MB'};
  group.onchange=layout;layout();
  let upload='';
  const submit=button('Save ad · সংরক্ষণ',async()=>{
   if(group.value==='offer'&&ad.image&&!confirm('Switch to a text link and remove this banner image?'))return;
   await save('save',{id:ad.id,name:name.value,url:url.value,enabled:on.input.checked,group:group.value,upload:group.value==='offer'?'':upload});
  },'primary');
  file.onchange=async()=>{
   const f=file.files[0];if(!f)return;
   submit.disabled=true;status.textContent='';upload='';
   try{
    if(f.size>2097152||!['image/jpeg','image/png','image/webp'].includes(f.type))throw Error();
    const src=await new Promise((resolve,reject)=>{let reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(f)});
    preview.src=src;await preview.decode();preview.hidden=false;upload=src;
   }catch{status.textContent='Choose a valid JPG, PNG or WebP up to 2 MB.';file.value='';preview.hidden=!ad.image;if(ad.image)preview.src=ad.image;}
   finally{submit.disabled=false}
  };
  media.append(preview,hint,label('Replace image · ছবি পরিবর্তন',file));
  const row=el('div','','row');row.append(submit);
  if(ad.id){
   if(/^(top|left|right|offer)-\d+$/.test(ad.id))row.append(button('Restore original',()=>confirm('Restore original image, position and link?')&&save('restore',{id:ad.id})));
   row.append(button('Delete',()=>confirm('Permanently remove this ad? Use Pause to keep it for later.')&&save('delete',{id:ad.id}),'danger'));
  }
  view.append(label('Position · অবস্থান',group),label('Ad name · নাম',name),label('Destination · HTTPS লিংক',url),on.row,media,row);
  window.scrollTo(0,0);
 }
 window.scrollTo(0,0);
}

function login(){
 key='';sequence++;tab='pending';header('Owner panel · কন্ট্রোল প্যানেল');
 const field=el('input');field.type='password';field.autocomplete='current-password';
 const enter=button('Open control panel',async()=>{key=field.value.trim();field.value='';await load();},'primary');
 field.onkeydown=e=>{if(e.key==='Enter')enter.click()};
 view.append(label('Private review key',field),enter);
}
async function load(before){
 const version=++sequence,data=await review({action:'list',tab,before});if(version!==sequence)return;
 header('Edit requests · '+data.pending+' pending',button('Sign out',login));
 const menu=el('div','','row');
 for(const [value,name] of [['pending','Pending'],['active','Published'],['history','History']])menu.append(button(name,async()=>{tab=value;await load()},tab===value?'primary':''));
 menu.append(button('Ads · বিজ্ঞাপন',showAds));view.append(menu);
 if(!data.items.length)view.append(el('p','No requests in this view.'));
 for(const item of data.items){
  let display=item.page;try{display=decodeURI(display)}catch{}
  const card=el('article'),link=el('a',display);link.href=item.page;link.target='_blank';link.rel='noopener noreferrer';
  card.append(el('small','#'+item.id+' · '+item.status+' · '+new Date(item.created).toLocaleString()),el('h2'));card.lastChild.append(link);
  const pair=el('div','','pair');
  for(const [title,text,cls] of [['Original · আগের লেখা',item.original,'box'],['Suggested · প্রস্তাব',item.proposed,'new']]){
   const box=el('div','',cls);box.append(el('h2',title),document.createTextNode(text));pair.append(box);
  }
  card.append(pair);if(item.note)card.append(el('p','Private note · '+item.note));
  const actions=el('div','','row');
  const decide=async action=>{
   if(action==='approve'){
    const now=await request(item.page);
    if(!now.blocks.some(b=>b.block===item.block&&b.base===item.base&&b.text===item.original))throw Error('The original has changed. Reject this suggestion and review the page.');
   }
   if(!confirm(({approve:'Publish this revision?',reject:'Reject this suggestion?',undo:'Restore the previous text?'})[action]))return;
   await review({action,id:item.id});await load();
  };
  if(tab==='pending')actions.append(button('Approve · অনুমোদন',()=>decide('approve'),'primary'),button('Reject · বাতিল',()=>decide('reject'),'danger'));
  if(tab==='active')actions.append(button('Undo · ফিরিয়ে নিন',()=>decide('undo'),'danger'));
  card.append(actions);view.append(card);
 }
 if(data.more)view.append(button('Older requests',()=>load(data.items.at(-1).id)));
 window.scrollTo(0,0);
}
login();
})();
