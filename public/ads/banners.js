(function(){
'use strict';
function esc(value){
  return String(value).replace(/[&<>"]/g,function(character){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[character];
  });
}
function bannerImage(source){
  if(typeof source!=='string'||!source.trim())return '';
  try {
    var url=new URL(source,new URL('/ads/',window.location.origin));
    if(url.origin===window.location.origin&&url.pathname.startsWith('/ads/'))return url.pathname+url.search;
  } catch(e){}
  return '';
}
var apiBase=(window.TF_CONFIG&&window.TF_CONFIG.API_BASE_URL||'').replace(/\/+$/,'');
function adInit(id,ads){var box=document.getElementById(id);if(!box||!ads.length)return;
var i=0,timer=null,ok=function(u){return /^(https?:\/\/|mailto:|\/)/.test(u||'')};
function drawAd(){var a=ads[i];
var image=bannerImage(a.img);
if(a.theme)box.dataset.adTheme=a.theme;
else delete box.dataset.adTheme;
box.innerHTML='<span class="adtag">'+esc(a.tag||'Sponsored')+'</span><div class="adin">'+(image?'<img class="adimg" src="'+esc(image)+'" alt="" loading="lazy">':'')
+'<div class="adtx"><b>'+esc(a.title||'')+'</b><span>'+esc(a.text||'')+'</span></div>'
+(ok(a.url)?'<a class="adcta" href="'+esc(a.url)+'"'+(/^https?:/.test(a.url)?' target="_blank"':'')+' rel="sponsored noopener noreferrer" data-id="'+esc(a.id||'')+'">'+esc(a.cta||'Learn more')+'</a>':'')+'</div>'
+(ads.length>1?'<div class="addots">'+ads.map(function(_,k){return '<button type="button" aria-label="Show ad '+(k+1)+'" data-k="'+k+'"'+(k===i?' class="on"':'')+'></button>'}).join('')+'</div>':'')}
function go(n){i=(n+ads.length)%ads.length;drawAd()}
box.addEventListener('click',function(e){var d=e.target.closest&&e.target.closest('.addots button');if(d){go(+d.dataset.k);return}
var c=e.target.closest&&e.target.closest('.adcta');if(c&&navigator.sendBeacon)navigator.sendBeacon(apiBase+'/adclick?id='+encodeURIComponent(c.dataset.id))});
drawAd();
var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if(ads.length>1&&!reduce){var start=function(){stop();timer=setInterval(function(){go(i+1)},6000)},stop=function(){if(timer){clearInterval(timer);timer=null}};
box.addEventListener('mouseenter',stop);box.addEventListener('mouseleave',start);box.addEventListener('focusin',stop);box.addEventListener('focusout',start);start()}}
function sponsoredAds(ads){
  return (Array.isArray(ads)?ads.slice(0,2):[]).filter(function(ad){
    if(!ad||typeof ad.title!=='string'||!ad.title.trim()||typeof ad.url!=='string')return false;
    try {
      var url=new URL(ad.url);
      return url.protocol==='https:'&&!url.username&&!url.password;
    } catch(e){return false}
  });
}
var placements=window.TF_ADS||{};
adInit('ad',sponsoredAds(placements.top));
['left','right'].forEach(function(side){
  var ads=sponsoredAds(placements[side]);
  ads.forEach(function(ad,index){adInit('ad-'+side+'-'+(index+1),[ad])});
});
})();
