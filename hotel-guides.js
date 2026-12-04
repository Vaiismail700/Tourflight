// Pages and sitemaps share the same directory that powers hotel search.
const fs = require('node:fs/promises');
const path = require('node:path');
const unzip = require('node:util').promisify(require('node:zlib').gunzip);
const home = 'https://tourflight.fly';
const root = '/seo/hotels/';
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link = (url, text) => '<a href="'+escape(url)+'">'+escape(text)+'</a>';
const countryPath = code => root + code.toLowerCase() + '/';
const cityPath = (code, name) => countryPath(code) + encodeURIComponent(name) + '.html';
const paged = (url,n) => url + (n===1?'':'?page='+n);
const menu = items => '<ul>'+items.map(item=>'<li>'+item+'</li>').join('')+'</ul>';
const byName = (a,b) => a.localeCompare(b,'en');
let directory;
async function load(dir) {
  if(!directory) directory=fs.readFile(path.join(dir,'cities.json.gz')).then(unzip).then(bytes=>{
    const {countries,cities}=JSON.parse(bytes);
    const groups=new Map();
    cities.forEach(([name,code],id)=>{
      if(!groups.has(code)) groups.set(code,new Map());
      groups.get(code).set(name,id);
    });
    return {countries,groups};
  }).catch(error=>{directory=null;throw error});
  return directory;
}
function pagination(url,page,total) {
  return total<=1?'':'<nav aria-label="Directory pages">'+
    (page>1?link(paged(url,page-1),'Previous')+' · ':'')+'Page '+page+' of '+total+
    (page<total?' · '+link(paged(url,page+1),'Next'):'')+'</nav>';
}
function page(title,summary,url,crumbs,content) {
  const trail = [...crumbs, [url,title]];
  const schema = {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:
    trail.map(([path,name],i)=>({'@type':'ListItem',position:i+1,name,item:home+path}))};
  const structured = JSON.stringify(schema).replace(/</g,'\\u003c');

  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escape(title)+' | Tourflight</title><meta name="description" content="'+escape(summary)+'"><link rel="canonical" href="'+escape(home+url)+'"><link rel="stylesheet" href="'+root+'directory.css"><script type="application/ld+json">'+structured+'</script></head><body><header>'+link('/','Tourflight')+'</header><main><nav aria-label="Breadcrumb">'+trail.map(([path,name],i)=>i===trail.length-1?escape(name):link(path,name)).join(' / ')+'</nav><h1>'+escape(title)+'</h1><p>'+escape(summary)+'</p>'+content+'</main><footer><nav>'+link('/about.html','About Tourflight')+' · '+link('/privacy.html','Privacy')+' · '+link('/terms.html','Terms')+'</nav></footer></body></html>';
}
module.exports = async function hotelGuides(u,res,dir,hotelNames) {
  const send=(status,body,type='text/html')=>{res.writeHead(status,{'Content-Type':type+'; charset=utf-8'});res.end(body)};
  try {
    const {countries,groups}=await load(dir);
    const route=u.pathname.slice(root.length);
    const codes=[...groups.keys()].sort((a,b)=>byName(countries[a],countries[b]));
    const crumb=[['/','Home']];
    if(!route){
      return send(200,page('Hotel destinations','Choose a country to browse cities and their listed hotels.',root,crumb,
        menu(codes.map(c=>link(countryPath(c),countries[c]+' ('+groups.get(c).size+' destinations)')))));
    }
    const sitemap=/^sitemap-([a-z]{2})\.xml$/.exec(route);
    if(sitemap && groups.has(sitemap[1].toUpperCase())){
      const c=sitemap[1].toUpperCase();
      const urls=[countryPath(c),...[...groups.get(c).keys()].map(n=>cityPath(c,n))];
      return send(200,'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(url=>'<url><loc>'+escape(home+url)+'</loc></url>').join('')+'</urlset>','application/xml');
    }
    const match=/^([a-z]{2})\/(?:([^/]+)\.html)?$/.exec(route);
    if(!match)return send(404,'Destination not found');
    const code=match[1].toUpperCase(), group=groups.get(code);
    const num=Number(u.searchParams.get('page')||1);
    if(!group||!Number.isSafeInteger(num)||num<1)return send(404,'Page not found');
    const country=countries[code];
    crumb.push([root,'Hotel destinations']);
    let title,summary,url,items,cta='';
    if(match[2]){
      let city;
      try{city=decodeURIComponent(match[2])}catch{return send(404,'City not found')}
      if(!group.has(city))return send(404,'City not found');
      const names=await hotelNames(group.get(city));
      url=cityPath(code,city);
      title='Hotels in '+city+', '+country;
      summary='Browse '+names.length.toLocaleString('en-US')+' listed places to stay in '+city+'. Choose travel dates to check which properties have a price for your stay.';
      crumb.push([countryPath(code),country]);
      items=names.slice((num-1)*100,num*100).map(escape);
      const search=new URLSearchParams({stay:city+' · '+country});
      cta='<p>'+link('/?'+search+'#hotels','Search stays in '+city)+'</p>';
      var count=names.length;
    }else{
      url=countryPath(code);title='Hotel destinations in '+country;
      summary='Browse '+group.size.toLocaleString('en-US')+' destinations in '+country+' and open a city to see its places to stay.';
      items=[...group.keys()].sort(byName).slice((num-1)*100,num*100).map(name=>link(cityPath(code,name),name));
      count=group.size;
    }
    const pages=Math.ceil(count/100);
    if(num>pages)return send(404,'Page not found');
    const canonical=paged(url,num);
    if(u.pathname !== url || (u.searchParams.has('page') &&
        (num===1 || u.searchParams.getAll('page').length!==1 || u.searchParams.get('page')!==String(num)))) {
      res.writeHead(301,{Location:canonical});
      return res.end();
    }
    if(num>1){title+=' · Page '+num;summary+=' Showing entries '+((num-1)*100+1)+'–'+Math.min(num*100,count)+' of '+count+'.'}
    send(200,page(title,summary,paged(url,num),crumb,cta+menu(items)+pagination(url,num,pages)+
      '<footer>'+link(root+'sources.txt','Directory sources and credits')+'</footer>'));
  }catch(error){console.error('Hotel directory page failed',error.message);send(503,'Directory temporarily unavailable','text/plain')}
};
