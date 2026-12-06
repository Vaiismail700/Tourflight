const fs = require('node:fs/promises');
const path = require('node:path');
const unzip = require('node:util').promisify(require('node:zlib').gunzip);
const regions = require('./hotel-heritage/regions.json');
const home = 'https://tourflight.fly';
const root = '/seo/hotels/';
const media = '/hotel-guide-images/';
const heritageDir = path.join(__dirname, 'hotel-heritage');
const pageSize = 100;
const adSenseId = (process.env.TOURFLIGHT_ADSENSE_PUBLISHER_ID || '').trim();
const adSense = /^ca-pub-\d{16}$/.test(adSenseId)
  ? '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+adSenseId+'" crossorigin="anonymous"></script>'
  : '';
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const encode = name => encodeURIComponent(name).replace(/'/g,'%27');
const link = (url, label) => '<a href="'+escape(url)+'">'+escape(label)+'</a>';
const regionPath = key => root + key + '/';
const countryPath = (region, code) => regionPath(region) + code.toLowerCase() + '/';
const cityPath = (region, code, city) => countryPath(region, code) + encode(city) + '.html';
const paged = (url, n) => url + (n === 1 ? '' : '?page=' + n);
const compare = new Intl.Collator('en').compare;
const formatNumber = value => value.toLocaleString('en-US');
const menu = items => '<ul class="directory-list">'+items.map(item=>'<li>'+item+'</li>').join('')+'</ul>';
const headline = 'Heritage hotel guides and places to stay';
const regionByCountry = new Map(Object.entries(regions).flatMap(([region, {countries}]) =>
  countries.split(' ').map(code=>[code,region])));

async function readGuides(groups) {
  const guides = new Map();
  for (const [region, entry] of Object.entries(regions)) {
    for (const code of entry.countries.split(' ')) {
      const group = groups.get(code);
      if (!group) continue;
      const folder = path.join(heritageDir, region, code.toLowerCase());
      const files = await fs.readdir(folder).catch(error=>{
        if (error.code === 'ENOENT') return [];
        throw error;
      });
      for (const file of files.filter(file=>file.endsWith('.json'))) {
        const guide = JSON.parse(await fs.readFile(path.join(folder,file),'utf8'));
        if (!group.has(guide.city)) throw new Error('Unknown city in guide '+code+'/'+file);
        if (guides.has(group.get(guide.city))) throw new Error('Duplicate guide for '+guide.city);
        guides.set(group.get(guide.city), {...guide, code, region});
      }
    }
  }
  return guides;
}

let directory;
function load(dir) {
  if (!directory) directory = fs.readFile(path.join(dir,'cities.json.gz')).then(unzip).then(async bytes=>{
    const {countries,cities} = JSON.parse(bytes);
    const groups = new Map();
    cities.forEach(([name,code],id)=>{
      if (!regionByCountry.has(code)) throw new Error('Missing hotel region for '+code);
      if (!groups.has(code)) groups.set(code, new Map());
      groups.get(code).set(name,id);
    });
    const byCountryName = (a,b) => compare(countries[a],countries[b]);
    const guides = await readGuides(groups);
    const featured = [...guides.values()].sort((a,b)=>compare(a.city,b.city));
    return {countries, groups, byCountryName, guides, featured};
  }).catch(error=>{directory=null;throw error});
  return directory;
}

function pagination(url, number, total) {
  if (total <= 1) return '';
  return '<nav class="pagination" aria-label="Directory pages">'+
    (number>1?link(paged(url,number-1),'Previous page'):'')+
    '<span>Page '+number+' of '+total+'</span>'+
    (number<total?link(paged(url,number+1),'Next page'):'')+'</nav>';
}

function page({title,summary,url,crumbs,content,region='',intro='',index=true,guide=null}) {
  const trail = [...crumbs, [url,title]];
  const breadcrumb = {'@type':'BreadcrumbList',itemListElement:
    trail.map(([route,name],i)=>({'@type':'ListItem',position:i+1,name,item:home+route}))};
  const graph = [breadcrumb];
  const pageTitle = title+' | Tourflight';
  const imageUrl = guide?.photo ? home+media+guide.photo.file : '';
  const meta = (property,value) => '<meta property="'+property+'" content="'+escape(value)+'">';
  let social = '';
  if (guide) {
    const organization = {'@type':'Organization',name:'Tourflight',url:home+'/'};
    graph.push({
      '@type':'Article',headline:title,description:summary,inLanguage:'en',
      mainEntityOfPage:{'@type':'WebPage','@id':home+url},author:organization,publisher:organization,
      ...(guide.revised?{dateModified:guide.revised}:{}),
      ...(imageUrl?{image:[imageUrl]}:{})
    });
    social = meta('og:type','article')+meta('og:title',pageTitle)+meta('og:description',summary)+
      meta('og:url',home+url)+meta('og:site_name','Tourflight')+
      (imageUrl?meta('og:image',imageUrl)+meta('og:image:alt',guide.photo.alt)+
        meta('og:image:width',guide.photo.w)+meta('og:image:height',guide.photo.h):'');
  }
  const schema = {'@context':'https://schema.org','@graph':graph};
  const structured = JSON.stringify(schema).replace(/</g,'\\u003c');
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<title>'+escape(pageTitle)+'</title><meta name="description" content="'+escape(summary)+'">'+
    (!index?'<meta name="robots" content="noindex,follow">':guide?.photo?'<meta name="robots" content="max-image-preview:large">':'')+
    '<link rel="canonical" href="'+escape(home+url)+'"><link rel="stylesheet" href="'+root+'directory.css">'+
    social+'<script type="application/ld+json">'+structured+'</script>'+(guide?adSense:'')+
    '</head><body class="'+escape(region+(guide?' city-guide':''))+'">'+
    '<header class="site"><div class="wrap"><a class="brand" href="/">Tourflight</a><nav aria-label="Main">'+
    link(root,'Hotel destinations')+link('/#hotels','Hotel search')+'</nav></div></header>'+
    '<main><section class="hero"><div class="wrap"><nav class="breadcrumb" aria-label="Breadcrumb">'+
    crumbs.map(([href,name])=>link(href,name)).join('<span aria-hidden="true">/</span>')+
    '</nav><h1>'+escape(title)+'</h1><p>'+escape(summary)+'</p>'+intro+'</div></section>'+
    '<div class="wrap content">'+content+'</div></main><footer class="site-footer"><nav class="wrap" aria-label="Footer">'+
    link('/about.html','About Tourflight')+link('/privacy.html','Privacy')+link('/terms.html','Terms')+
    link(root+'sources.txt','Directory sources')+'</nav></footer></body></html>';
}

const guidesIn = (guides, test) => guides.filter(test);
function guideCards(guides) {
  return '<section><h2>City heritage guides</h2><div class="guide-grid">'+guides.map(guide=>
    '<article class="guide-card"><h3>'+link(cityPath(guide.region, guide.code, guide.city),guide.heading || guide.city)+'</h3>'+
    '<p>'+escape(guide.summary)+'</p></article>').join('')+'</div></section>';
}

function photograph(photo) {
  if (!photo) return '';
  return '<figure class="heritage-photo"><img src="'+escape(media+photo.file)+'" alt="'+escape(photo.alt)+
    '" width="'+escape(photo.w)+'" height="'+escape(photo.h)+'" decoding="async">'+
    '<figcaption>'+escape(photo.caption)+' · Photo by '+escape(photo.author)+' · '+
    link(photo.source,'Original on Wikimedia Commons')+' · '+link(photo.licenseUrl,photo.license)+
    ' · Resized and converted to JPEG</figcaption></figure>';
}

function heritage(guide, names) {
  const listed = new Set(names);
  const hotels = (guide.hotels || []).filter(hotel=>listed.has(hotel.listing));
  const sources = pairs=>'<ul class="sources">'+pairs.map(([label,url])=>'<li>'+link(url,label)+'</li>').join('')+'</ul>';
  return '<article class="heritage">'+photograph(guide.photo)+'<section><h2>'+escape(guide.historyTitle)+'</h2>'+
    guide.history.map(text=>'<p>'+escape(text)+'</p>').join('')+'</section>'+
    '<section><h2>Neighbourhoods and landmarks</h2><dl class="landmarks">'+guide.places
      .map(([name,text])=>'<div><dt>'+escape(name)+'</dt><dd>'+escape(text)+'</dd></div>').join('')+'</dl></section>'+
    (hotels.length?'<section><h2>Hotels with a story</h2><div class="guide-grid">'+hotels.map(hotel=>
      '<article class="guide-card"><h3>'+escape(hotel.name || hotel.listing)+'</h3><p>'+escape(hotel.story)+'</p>'+
      sources(hotel.sources)+'</article>').join('')+'</div></section>':'')+
    '<section><h2>Sources and further reading</h2>'+sources(guide.sources)+'</section></article>';
}

function relatedGuides(featured, guide) {
  const regional = featured.filter(other=>other!==guide && other.region===guide.region);
  const inCountry = regional.filter(other=>other.code===guide.code);
  const elsewhere = regional.filter(other=>other.code!==guide.code);
  const related = [...inCountry,...elsewhere].slice(0,3);
  if (!related.length) return '';
  return '<section><h2>More heritage guides in '+escape(regions[guide.region].name)+'</h2>'+
    menu(related.map(other=>link(cityPath(other.region,other.code,other.city),other.heading || other.city)))+'</section>';
}

function sitemap(urls) {
  return '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+
    urls.map(url=>'<url><loc>'+escape(home+url)+'</loc></url>').join('')+'</urlset>';
}

module.exports = async function hotelGuides(u,res,dir,hotelNames) {
  const send=(status,body,type='text/html')=>{
    res.writeHead(status,{'Content-Type':type+'; charset=utf-8'});
    res.end(body);
  };
  const redirect=location=>{res.writeHead(301,{Location:location});res.end();};
  const missing=()=>send(404,'Destination not found','text/plain');
  try {
    const {countries,groups,byCountryName,guides,featured}=await load(dir);
    const route=u.pathname.slice(root.length);
    const crumb=[['/','Home'],[root,'Hotel destinations']];
    if (route==='sitemap-guides.xml') {
      const urls = [root,...Object.keys(regions).map(regionPath),
        ...new Set(featured.map(g=>countryPath(g.region,g.code))),
        ...featured.map(g=>cityPath(g.region,g.code,g.city))];
      return send(200,sitemap(urls),'application/xml');
    }
    const legacySitemap=/^sitemap-([a-z]{2})\.xml$/.exec(route);
    if (legacySitemap) {
      const code=legacySitemap[1].toUpperCase();
      const region=regionByCountry.get(code);
      if (!region || !groups.has(code)) return missing();
      const matches=guidesIn(featured,g=>g.code===code);
      const urls=matches.length?[countryPath(region,code),...matches.map(g=>cityPath(region,code,g.city))]:[];
      return send(200,sitemap(urls),'application/xml');
    }
    if (!route) {
      return send(200,page({title:headline,summary:'Explore city histories, storied hotels and places to stay around the world.',url:root,
        crumbs:crumb.slice(0,1),content:'<section><h2>Browse by region</h2><div class="region-grid">'+Object.entries(regions).map(([key,r])=>{
          const count=r.countries.split(' ').reduce((sum,code)=>sum+(groups.get(code)?.size || 0),0);
          return '<a class="region-card '+key+'" href="'+regionPath(key)+'"><strong>'+escape(r.name)+'</strong><span>'+formatNumber(count)+' destinations</span></a>';
        }).join('')+'</div></section>'+guideCards(featured)}));
    }
    const legacy=/^([a-z]{2})\/(?:([^/]+)\.html)?$/.exec(route);
    const match=/^([a-z-]+)\/(?:([a-z]{2})\/(?:([^/]+)\.html)?)?$/.exec(route);
    const code=(legacy?.[1] || match?.[2])?.toUpperCase();
    const region=legacy?regionByCountry.get(code):match?.[1];
    if (!region || !Object.hasOwn(regions,region) || (code && regionByCountry.get(code)!==region)) return missing();
    const regionName=regions[region].name;
    if (!code) {
      const codes=regions[region].countries.split(' ').filter(code=>groups.has(code)).sort(byCountryName);
      const regional=guidesIn(featured,g=>g.region===region);
      const regionMenu=menu(codes.map(c=>link(countryPath(region,c),countries[c])+' <span class="count">'+formatNumber(groups.get(c).size)+'</span>'));
      return send(200,page({title:regionName+' hotel destinations',summary:'Explore city guides and browse the hotel directory by country or territory.',url:regionPath(region),
        crumbs:crumb,region,content:(regional.length?guideCards(regional):'')+'<section><h2>Countries and territories</h2>'+regionMenu+'</section>'}));
    }
    const rawCity=legacy?.[2] || match?.[3];
    const num=Number(u.searchParams.get('page') || 1);
    const group=groups.get(code);
    if (!group || !Number.isSafeInteger(num) || num<1) return missing();
    const country=countries[code];
    const countryUrl=countryPath(region,code);
    crumb.push([regionPath(region),regionName]);
    let title,summary,url,items,count,intro='',content='',afterDirectory='',index,articleGuide=null;
    if (rawCity) {
      let city;
      try {city=decodeURIComponent(rawCity)} catch {return missing();}
      if (!group.has(city)) return missing();
      url=cityPath(region,code,city);
      if (legacy) return redirect(paged(url,num));
      const id=group.get(city);
      const names=await hotelNames(id);
      const guide=guides.get(id);
      const heading=guide?.heading || city;
      articleGuide=num===1 ? guide : null;
      title=articleGuide ? heading+' Heritage Guide — '+(guide.focus || 'Historic Sights and Hotels') : 'Places to stay in '+heading;
      count=names.length;
      summary=guide && num===1 ? guide.summary : 'Browse '+formatNumber(count)+' listed places to stay in '+city+', '+country+'.';
      crumb.push([countryUrl,country]);
      items=names.slice((num-1)*pageSize,num*pageSize).map(escape);
      const search=new URLSearchParams({stay:city+' · '+country});
      intro='<p class="actions">'+link('/?'+search+'#hotels','Search hotels in '+heading)+'</p>';
      if (articleGuide) {
        content=heritage(articleGuide,names);
        afterDirectory=relatedGuides(featured,articleGuide);
      }
      content+='<section id="places-to-stay"><h2>Tourflight hotel directory</h2>'+
        '<p class="directory-note">Listings are property names from the directory. Select dates in hotel search to check offers.</p>';
      index=Boolean(guide) && num===1;
    } else {
      url=countryUrl;
      if (legacy) return redirect(paged(url,num));
      title='Hotel destinations in '+country;
      count=group.size;
      const countryGuides=guidesIn(featured,g=>g.code===code);
      summary='Browse '+formatNumber(count)+' destinations in '+country+' and open a city to see its places to stay.';
      items=[...group.keys()].sort(compare).slice((num-1)*pageSize,num*pageSize).map(n=>link(cityPath(region,code,n),n));
      content=(num===1 && countryGuides.length?guideCards(countryGuides):'')+'<section><h2>Destinations A–Z</h2>';
      index=Boolean(countryGuides.length) && num===1;
    }
    const pages=Math.ceil(count/pageSize);
    if (num>pages) return missing();
    const canonical=paged(url,num);
    if (u.pathname!==url || (u.searchParams.has('page') &&
        (num===1 || u.searchParams.getAll('page').length!==1 || u.searchParams.get('page')!==String(num)))) return redirect(canonical);
    if (num>1) title+=' · Page '+num;
    return send(200,page({title,summary,url:canonical,crumbs:crumb,region,intro,index,guide:articleGuide,
      content:content+menu(items)+pagination(url,num,pages)+'</section>'+afterDirectory}));
  } catch (error) {
    console.error('Hotel directory page failed',error.message);
    send(503,'Directory temporarily unavailable','text/plain');
  }
};
