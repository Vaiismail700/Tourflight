// Tourflight • Node 18+ • Place beside server.js and start with node tf-start.cjs.
// No existing source or article is rewritten. Two generated .cjs files stay outside public/.
// Run a single worker with TOURFLIGHT_METRICS_DIR on a persistent disk, or configure
// UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN for remote storage.
// Optional UMAMI_WEBSITE_ID is the public data-website-id, never an API key.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const env = process.env;
const read = name => fs.readFileSync(path.join(__dirname,name),'utf8');
const id = (env.UMAMI_WEBSITE_ID || '6ecbb96b-af90-4cf1-aa25-d5caa87d633e').trim();
const uid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const enabled = uid.test(id);
const redis = (env.UPSTASH_REDIS_REST_URL || '').trim().replace(/\/$/,'');
const token = (env.UPSTASH_REDIS_REST_TOKEN || '').trim();
const remote = !!(redis || token);
const hash = key => crypto.createHash('sha256').update(key).digest('hex');

// Keep a single Redis hash per article. Both sides of a vote change are atomic.
const update = `
local key = KEYS[1]
local field = 'v:' .. ARGV[2]
if ARGV[1] == 'share' then
  redis.call('HINCRBY',key,'shares',1)
elseif ARGV[1] == 'vote' then
  local old = redis.call('HGET',key,field)
  local new = ARGV[3]
  if old ~= new then
    if old then redis.call('HINCRBY',key,old,-1) end
    if new == '' then
      redis.call('HDEL',key,field)
    else
      redis.call('HSET',key,field,new)
      redis.call('HINCRBY',key,new,1)
    end
  end
end
return redis.call('HMGET',key,'likes','dislikes','shares')`;
async function metrics(dir,article,action) {
  if (!remote) return require('./article-metrics')(dir,article,action);
  if (!/^https:\/\/[a-z0-9.-]+\.upstash\.io$/i.test(redis) || !token)
    throw Error('Check both Upstash settings');
  const key='tourflight:v1:'+hash(article);
  const cmd=action ? ['EVAL',update,1,key,action.kind,hash(action.voter||''),action.vote ? action.vote+'s' : '']
                   : ['HMGET',key,'likes','dislikes','shares'];
  const res=await fetch(redis,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
    redirect:'error',body:JSON.stringify(cmd),signal:AbortSignal.timeout(6500)});
  if(!res.ok) throw Error('Counter database HTTP '+res.status);
  const {result,error}=await res.json();
  if(error || !Array.isArray(result) || result.length!==3) throw Error('Bad database reply');
  const [likes,dislikes,shares]=result.map(Number);
  if(![likes,dislikes,shares].every(n=>Number.isSafeInteger(n)&&n>=0)) throw Error('Invalid totals');
  return {likes,dislikes,shares};
}

// This function alone is sent to browsers. Never interpolate any server secrets.
function client() {
  const website=document.currentScript.dataset.website;
  const consent=()=>window.tfConsent?.get()?.analytics === true;
  let started=false;
  function start() {
    if (!website || started || !consent() || navigator.doNotTrack==='1' || navigator.globalPrivacyControl) return;
    started=true;
    window.tfBeforeSend=(type,payload)=>{
      if(!consent()) return false;
      for(const field of ['url','referrer']) {
        if(!payload[field]) continue;
        try {
          const u=new URL(payload[field],location.origin);
          const keep=new URLSearchParams();
          if(field==='url') for(const k of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term']) {
            const value=u.searchParams.get(k);
            if(value && /^[a-z0-9_ .-]{1,90}$/i.test(value)) keep.set(k,value);
          }
          payload[field]=field==='referrer'?u.origin:u.pathname+(keep.toString()?'?'+keep:'');
        } catch { payload[field]=''; }
      }
      return payload;
    };
    const s=document.createElement('script');
    s.src='https://cloud.umami.is/script.js';
    s.dataset.websiteId=website;
    s.dataset.beforeSend='tfBeforeSend';
    s.dataset.doNotTrack='true';
    s.referrerPolicy='origin';
    document.head.appendChild(s);
  }
  document.addEventListener('tf-consent',start);
  start();
  function track(name) {
    if(started && consent()) try{ window.umami?.track(name); } catch {}
  }
  for(const panel of document.querySelectorAll('[data-article-url]')) {
    const {articleUrl,articleTitle,metricsPath,copied,copyFailed}=panel.dataset;
    const buttons=[...panel.querySelectorAll('[data-reaction]')];
    const note=panel.querySelector('.reaction-note');
    const status=panel.querySelector('[data-share-status]');
    const bn=document.documentElement.lang.startsWith('bn');
    const msg=document.createElement('p');
    msg.setAttribute('role','status');
    msg.style.margin='0';
    panel.querySelector('[data-article-reactions]').append(msg);
    const endpoint='/api/article-metrics?'+new URLSearchParams({article:metricsPath});
    const storageKey='tourflight:article-vote:'+metricsPath;
    const voterKey='tourflight:voter';
    let busy=false, reading=false, revision=0,choice=null,visible=false;
    function selected(){
      try{choice=localStorage.getItem(storageKey)}catch{choice=null}
      for(const b of buttons) b.setAttribute('aria-pressed',String(choice===b.dataset.reaction));
      if(note) note.hidden=!choice;
    }
    function identity(){
      let v=localStorage.getItem(voterKey);
      if(!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(v)){
        v=crypto.randomUUID();
        localStorage.setItem(voterKey,v);
      }
      return v;
    }
    async function counts(action){
      const current=action ? ++revision : revision;
      const ctrl=new AbortController();
      const timer=setTimeout(()=>ctrl.abort(),9500);
      try{
        const r=await fetch(endpoint,{cache:'no-store',signal:ctrl.signal,...(action?
          {method:'POST',body:JSON.stringify(action),headers:{'Content-Type':'application/json'},keepalive:true}:{})});
        if(!r.ok) throw Error('HTTP '+r.status);
        const totals=await r.json();
        if(!['likes','dislikes','shares'].every(k=>Number.isSafeInteger(totals[k]) && totals[k]>=0)) throw Error('Totals');
        if(current===revision) for(const el of panel.querySelectorAll('[data-count]'))
          el.textContent=totals[el.dataset.count].toLocaleString(document.documentElement.lang||'en');
      } finally {clearTimeout(timer)}
    }
    const unavailable=bn?'সংখ্যা লোড হয়নি। আবার চেষ্টা হচ্ছে।':'Counts unavailable. Retrying automatically.';
    async function refresh(){
      if(reading || busy || document.hidden) return;
      reading=true;
      try{await counts(); if(msg.textContent===unavailable)msg.textContent=''}
      catch{if(!msg.textContent)msg.textContent=unavailable}
      finally{reading=false}
    }
    selected();
    refresh();
    if(window.IntersectionObserver){
      new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)refresh()}).observe(panel);
    }else visible=true;
    setInterval(()=>{if(visible)refresh()},15000);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden){selected();refresh()}});
    window.addEventListener('storage',e=>{if(!e.key||e.key===storageKey){selected();refresh()}});
    window.addEventListener('pageshow',e=>{if(e.persisted){selected();refresh()}});
    for(const b of buttons){
      b.disabled=false;
      b.addEventListener('click',async()=>{
        if(busy)return;
        selected();
        const next=choice===b.dataset.reaction?null:b.dataset.reaction;
        let voter;
        try{voter=identity()}catch{
          msg.textContent=bn?'ভোট দিতে ব্রাউজারে সাইট ডেটা চালু করুন।':'Allow site storage and use HTTPS to vote.';
          return;
        }
        busy=true;
        buttons.forEach(x=>x.disabled=true);
        msg.textContent=bn?'সেভ হচ্ছে…':'Saving…';
        try{
          await counts({kind:'vote',voter,vote:next});
          try{
            if(next)localStorage.setItem(storageKey,next);else localStorage.removeItem(storageKey);
            selected();
            msg.textContent='';
          }catch{msg.textContent=bn?'ভোট গোনা হয়েছে। ব্রাউজারে পছন্দ রাখা যায়নি।':'Vote counted. Browser could not remember it.'}
          track('article-'+(next||'undo'));
        }catch{
          msg.textContent=bn?'ভোট নিশ্চিত হয়নি। আবার চেষ্টা করুন।':'Vote could not be confirmed. Please retry.';
        }finally{
          busy=false;
          buttons.forEach(x=>x.disabled=false);
          refresh();
        }
      });
    }
    function tagged(source){
      const url=new URL(articleUrl);
      url.searchParams.set('utm_source',source);
      url.searchParams.set('utm_medium','social');
      url.searchParams.set('utm_campaign','article_share');
      return url.href;
    }
    function record(source){
      track('share-'+source);
      counts({kind:'share'}).catch(()=>{if(status)status.textContent=bn?'শেয়ার ক্লিক নিশ্চিত হয়নি।':'Share count could not be confirmed.'});
    }
    for(const a of panel.querySelectorAll('[data-share-link]')){
      const service=['whatsapp','facebook','telegram','x'].find(k=>a.classList.contains('share-'+k));
      if(!service)continue;
      const u=new URL(a.href);
      const field=service==='facebook'?'u':service==='whatsapp'?'text':'url';
      u.searchParams.set(field,(service==='whatsapp'?articleTitle+' ':'')+tagged(service));
      a.href=u.href;
      a.addEventListener('click',()=>record(service));
      a.addEventListener('auxclick',e=>{if(e.button===1)record(service)});
    }
    const copy=panel.querySelector('[data-copy-link]');
    if(copy&&navigator.clipboard?.writeText){
      copy.hidden=false;
      copy.onclick=async()=>{
        try{await navigator.clipboard.writeText(tagged('copy_link'));status.textContent=copied;record('copy_link')}
        catch{status.textContent=copyFailed}
      };
    }
    const share=panel.querySelector('[data-native-share]');
    const data={title:articleTitle,url:tagged('native_share')};
    if(share&&navigator.share&&(!navigator.canShare||navigator.canShare(data))){
      share.hidden=false;
      share.onclick=async()=>{try{await navigator.share(data);record('native_share')}catch{}};
    }
  }
}
const browserCode='('+client.toString()+')();';
const version=hash(browserCode).slice(0,12);
const controller='/tf-reader-'+version+'.js';
function serve(req,res,u){
  if(u.pathname!==controller)return false;
  res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'public,max-age=86400'});
  res.end(browserCode);
  return true;
}
function html(body,privacy=false){
  let page=String(body);
  if(!/<\/head>/i.test(page)||page.includes(controller))return body;
  page=page.replace(/<script\b[^>]*\bsrc=["']\/article-engagement\.js(?:\?[^"']*)?["'][^>]*>\s*<\/script>/gi,'');
  if(privacy){
    const info='<h3>Article reactions and sharing</h3><p>When you vote, your browser stores a random identifier and your choice. We store a hashed identifier with the reaction to count one current vote per browser per article. Press the same button to remove your vote. Clearing site storage removes your ability to edit an earlier vote. Share counts measure button activity, not confirmed recipients. Shared links carry campaign tags.'+(remote?' Upstash hosts our article counters.':'')+'</p>'+
      (enabled?'<h3>Optional analytics</h3><p>With analytics enabled in Cookie settings, Umami Cloud receives page paths, campaign tags, referring sites, browser and device details, and reaction and share events. Connection information is used to estimate location and visits. We do not send the voting identifier to Umami. Change your choice in Cookie settings.</p>':'');
    page=page.replace(/<\/main>/i,info+'</main>');
  }
  const cookies=enabled && !/src=["']\/cookies\.js[?"']/i.test(page)?'<script defer src="/cookies.js?v=tf2"></script>':'';
  if(enabled)page=page.replace(/src=(["'])\/cookies\.js\1/g,'src=$1/cookies.js?v=tf2$1');
  const css=page.includes('data-article-reactions')?`<style>
.article-engagement .engagement-count{white-space:nowrap;flex:none;font-weight:750}
.article-engagement .reaction-options button{flex-basis:max-content;min-width:min(100%,8rem);justify-content:center}
.article-engagement .reaction-options button .reaction-check{margin:0}
@container(max-width:26rem){
.article-engagement .reaction-options button{gap:.36rem;padding:.55rem .52rem;min-width:min(100%,6.7rem);flex:1 0 max-content}
.article-engagement .reaction-options button .reaction-check{display:none}
.article-engagement .reaction-options button>svg{width:19px;height:19px}
.article-engagement .reaction-options button>span:first-of-type{overflow-wrap:normal}
.article-engagement .reaction-options button[aria-pressed="true"]{box-shadow:inset 0 0 0 2px #fff;outline:2px solid var(--reaction-ink)}
}
</style>`:'';
  const script='<script defer src="'+controller+'" data-website="'+(enabled?id:'')+'"></script>';
  return page.replace(/<\/head>/i,cookies+css+script+'</head>');
}
function staticBody(body,file){
  if(/\.html?$/i.test(file))return html(body,path.basename(file)==='privacy.html');
  if(enabled && file===path.join(__dirname,'public','cookies.js'))return String(body)
    .replace('Not used yet.','Umami measures page visits, sources and interactions.')
    .replace('अभी इस्तेमाल नहीं होता।','Umami पेज विज़िट और उनके स्रोत मापता है।')
    .replace('Allow advertising to enable sponsor click measurement.', 'Optional analytics measures visits with Umami. Advertising enables sponsor click measurement.');
  return body;
}
module.exports={metrics,serve,html,staticBody};

// Generate siblings instead of replacing the owner's server and guide renderer.
function once(source,from,to){
  if(source.split(from).length!==2)throw Error('Unrecognized Tourflight version near '+from);
  return source.replace(from,()=>to);
}
function write(name,source){
  const target=path.join(__dirname,name);
  const mark='// Generated by tf-start.cjs\n';
  if(fs.existsSync(target)&&!read(name).startsWith(mark))throw Error('Reserved filename already in use: '+name);
  const temp=target+'.'+process.pid+'.tmp';
  fs.writeFileSync(temp,mark+source,{flag:'wx',mode:0o600});
  fs.renameSync(temp,target);
}
function prepare(){
  if(path.basename(__filename)!=='tf-start.cjs')throw Error('Keep the name tf-start.cjs');
  let app=read('server.js'), guides=read('hotel-guides.js');
  if(!app.includes('handleArticleMetrics')||!guides.includes('data-article-reactions'))throw Error('Missing article API');
  if(enabled&&!read('public/cookies.js').includes('tfConsent'))throw Error('Missing consent integration');
  app=once(app,"require('./hotel-guides')","require('./.tf-live-guides.cjs')");
  app=once(app,"require('./article-metrics')","require('./tf-start.cjs').metrics");
  app=once(app,"  setCors(req, res);","  if(require('./tf-start.cjs').serve(req,res,u)) return;\n  setCors(req, res);");
  app=once(app,",body);\n}\nhttp.createServer",",require('./tf-start.cjs').staticBody(body,f));\n}\nhttp.createServer");
  guides=once(guides,'if (res.sendPublic)',"if(type==='text/html') body=require('./tf-start.cjs').html(body);\n    if (res.sendPublic)");
  write('.tf-live-guides.cjs',guides);
  write('.tf-live-server.cjs',app);
}
// Hostinger may load the entry point with require(). CommonJS caches exports before startup.
function startTourflight(){
  try {
    prepare();
    if(id&&!enabled)console.warn('UMAMI_WEBSITE_ID is invalid. Tracking disabled.');
    console.log('Tourflight counters: '+(remote?'Upstash':'local files (use persistent storage, single worker)')+' | Umami: '+(enabled?'consent required':'off'));
  } catch(e){
    console.error('Tourflight update inactive. Starting original server.',e.message);
    require('./server.js');
    return;
  }
  require('./.tf-live-server.cjs');
}
startTourflight();
