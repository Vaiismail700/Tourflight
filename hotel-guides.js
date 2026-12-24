const fs = require('node:fs/promises');
const path = require('node:path');
const unzip = require('node:util').promisify(require('node:zlib').gunzip);
const regions = require('./hotel-heritage/regions.json');
const language = require('./hotel-heritage/guide-languages.json');
const articleLanguages = require('./hotel-heritage/article-language-options.json');
const dagestan = require('./hotel-heritage/features/dagestan.json');
const historyTopics = require('./hotel-heritage/features/history-topics.json');
const propertyTopics = require('./hotel-heritage/features/property-histories.json');
// Wikimedia Commons file pages document reuse terms. The final flag requires a
// rights-holder declaration, independent of whether the creator is credited.
const imageCredits = new Map(Object.entries({
  "tf-houston-us-1.jpg": [
    "https://commons.wikimedia.org/wiki/File:Buildings-city-houston-skyline-1870617.jpg",
    "Jason Villanueva",
    "https://creativecommons.org/licenses/by-sa/4.0",
    false
  ],
  "tf-houston-us-2.jpg": [
    "https://commons.wikimedia.org/wiki/File:Texas_medical_center.jpg",
    "Katie Haugland Brown",
    "https://creativecommons.org/licenses/by/2.0",
    false
  ],
  "tf-hamilton-nz-1.jpg": [
    "https://commons.wikimedia.org/wiki/File:Sewer_bridge_at_Tauhara_Gully%2C_Hamilton.jpg",
    "Johnragla",
    "https://creativecommons.org/licenses/by-sa/4.0",
    true
  ],
  "tf-hamilton-nz-2.jpg": [
    "https://commons.wikimedia.org/wiki/File:HamiltonCBDfromRototuna.JPG",
    "Nzwj",
    "https://creativecommons.org/licenses/by/3.0",
    true
  ],
  "history-freetown-1.jpg": [
    "https://commons.wikimedia.org/wiki/File:Cotton_Tree_with_stump_and_Sierra_Leonean_flag.jpg",
    "Smoking Tyre",
    "https://creativecommons.org/licenses/by-sa/4.0",
    true
  ],
  "history-kabul-1.jpg": [
    "https://commons.wikimedia.org/wiki/File:Bagh-e_Babur_garden_in_Kabul_01.jpg",
    "Ninaras",
    "https://creativecommons.org/licenses/by/4.0",
    true
  ],
  "tokyo.jpg": [
    "https://commons.wikimedia.org/wiki/File:Hibiya_Park_summer.jpg",
    "Kakidai",
    "https://creativecommons.org/licenses/by-sa/4.0",
    true
  ],
  "history-dushanbe-1.jpg": [
    "https://commons.wikimedia.org/wiki/File:National_Museum_of_Tajikistan_and_a_statue.jpg",
    "Adam Harangozó",
    "https://creativecommons.org/licenses/by-sa/4.0",
    true
  ],
  "cover-tirana.jpg": [
    "https://commons.wikimedia.org/wiki/File:Tirana_Skanderbeg_Square.jpg",
    "a.dombrowski",
    "https://creativecommons.org/licenses/by-sa/2.0",
    false
  ],
  "cover-herceg-novi.jpg": [
    "https://commons.wikimedia.org/wiki/File:Herceg_Novi_Sunset.JPG",
    "Zlatko at English Wikipedia",
    "https://creativecommons.org/licenses/by-sa/3.0",
    true
  ],
  "history-skopje-1.jpg": [
    "https://commons.wikimedia.org/wiki/File:Stone_bridge,_Skopje.jpg",
    "Explorer1940",
    "https://creativecommons.org/licenses/by-sa/4.0",
    true
  ],
  "history-georgetown-1.jpg": [
    "https://commons.wikimedia.org/wiki/File:Stabroek_Market_Georgetown_Guyana.jpg",
    "John Cray",
    "https://creativecommons.org/licenses/by-sa/4.0",
    true
  ],
  "views-freetown.jpg": [
    "https://commons.wikimedia.org/wiki/File:Freetown-aerialview.jpg",
    "David Hond",
    "https://creativecommons.org/licenses/by/2.0",
    false
  ],
  "views-kabul.jpg": [
    "https://commons.wikimedia.org/wiki/File:Kabul%2C_Afghanistan_view.jpg",
    "Weaveravel",
    "https://creativecommons.org/licenses/by-sa/4.0",
    true
  ],
  "views-dushanbe.jpg": [
    "https://commons.wikimedia.org/wiki/File:Panorama_with_buildings%2C_Dushanbe.jpg",
    "Adam Harangozó",
    "https://creativecommons.org/licenses/by-sa/4.0",
    true
  ],
  "views-skopje.jpg": [
    "https://commons.wikimedia.org/wiki/File:Skopje_view_from_Kale_3.jpg",
    "kallerna",
    "https://creativecommons.org/licenses/by-sa/4.0",
    true
  ],
  "more-herceg-novi.jpg": [
    "https://commons.wikimedia.org/wiki/File:Twierdza_Forte_Mare_w_Herceg_Novi.jpg",
    "Marcin Konsek",
    "https://creativecommons.org/licenses/by-sa/4.0",
    true
  ],
  "more-tirana.jpg": [
    "https://commons.wikimedia.org/wiki/File:Pyramid_of_Tirana_1.jpg",
    "BBB2021",
    "https://creativecommons.org/licenses/by-sa/4.0",
    true
  ]
}));
// Use the credited photographer from the original post for these three works.
// A notice for the original photograph does not claim rights over later edits.
function sourceCredit(photo) {
  const rec=imageCredits.get(photo.file);
  if(!rec || rec[0]!==photo.source || rec[2]!==String(photo.licenseUrl).replace(/\/$/,'') ||
      (rec[1]!==photo.author && !(photo.file==='tf-houston-us-2.jpg' && photo.author==='Katie Haugland Bowen'))) return null;
  if (photo.file==='tf-houston-us-1.jpg') return {
    author:'Jason Villanueva', source:'https://www.pexels.com/photo/buildings-city-houston-skyline-1870617/',
    license:'Pexels License', licenseUrl:'https://www.pexels.com/license/', cropped:true, original:true
  };
  if (photo.file==='tf-houston-us-2.jpg') return {
    author:'Katie Haugland Bowen',source:'https://www.flickr.com/photos/76771463@N02/8048613796/',
    license:photo.license, licenseUrl:photo.licenseUrl, original:true
  };
  return {...photo,original:photo.file==='cover-tirana.jpg',holder:rec[3]};
}
function verifiedImageFields(photo) {
  const record=sourceCredit(photo);
  if (!record) return {};
  const name=record.author;
  return {
    acquireLicensePage:record.source, license:record.licenseUrl, creditText:name,
    creator:{'@type':'Person',name},
    ...(record.original ? {copyrightNotice:'Original photograph © '+name} :
      record.holder ? {copyrightNotice:'© '+name} : {})
  };
}
const home = 'https://tourflight.fly';
const root = '/hotels/';
const languagePath = locale => root+'lang/'+locale+'/';
const historyPath = root+'history/';
const propertyPath = root+'properties/';
const dagestanPath = root+'dagestan/';
const makhachkalaPath = root+'europe/ru/Makhachkala.html';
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

// Article edits apply only to matching source revisions. A later editorial change takes precedence.
const editedArticles = new WeakSet();
function loadArticleChanges(){
  try {return JSON.parse(require('node:fs').readFileSync(path.join(__dirname,'tourflight-edits-v1.json'),'utf8'))}
  catch(error){console.warn('Guide edits unavailable. Serving original articles.',error.code || error.message);return {}}
}
async function readGuides(groups) {
  const changes=loadArticleChanges();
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
        try {
          const guide = JSON.parse(await fs.readFile(path.join(folder,file),'utf8'));
          const patch=changes[region+'/'+code.toLowerCase()+'/'+file];
          const edited=Array.isArray(patch) && Array.isArray(patch[0]) && patch[0].includes(createHash('sha256').update(JSON.stringify(guide)).digest('hex'));
          if (edited) Object.assign(guide,patch[1]);
          // Two older references pointed to a different photograph on disk.
          for(const chapter of guide.chapters || []){
            const photo=chapter.photo;
            if(photo?.file==='history-dubai-2.jpg' && photo.source?.endsWith('/File:Bastakia_Windtower.JPG')){
              const match=historyTopics['dubai-creek']?.editions?.en?.chapters?.find(c=>c.photo?.source===photo.source);
              if(match) chapter.photo={...match.photo,caption:photo.caption,alt:photo.alt};
            }
            if(photo?.file==='history-dhaka-1.jpg' && photo.alt==='Lalbagh Fort'){
              // The local file shows the river. Keep the fort as a credited reference.
              chapter.referencePhoto=photo;
              delete chapter.photo;
            }
          }
          if (!group.has(guide.city)) throw new Error('Unknown city in guide '+code+'/'+file);
          if (guides.has(group.get(guide.city))) throw new Error('Duplicate guide for '+guide.city);
          const item={...guide, code, region};
          if(edited) editedArticles.add(item);
          guides.set(group.get(guide.city),item);
        } catch (error) {
          // Do not pin transient disk failures in the process cache.
          if (error.code) throw error;
          console.error('Skipped invalid hotel guide',path.join(folder,file),error.message);
        }
      }
    }
  }
  return guides;
}

function localizePhoto(photo,caption) {
  return photo && caption ? {...photo,caption,alt:caption} : photo;
}

function localizeChapters(chapters,baseChapters,cover,coverCaption) {
  return chapters.map((chapter,index)=>{
    const source=chapter.id ? baseChapters.find(item=>item.id===chapter.id) :
      (chapters.length===baseChapters.length ? baseChapters[index] : null);
    const photo=source?.photo;
    return {...chapter,referencePhoto:source?.referencePhoto,photo:localizePhoto(photo,chapter.caption ||
      (photo && photo.file===cover?.file ? coverCaption : null))};
  });
}

async function readLocalizations(featured) {
  const originals = new Map([[dagestanPath, dagestan], ...featured.map(guide=>[
    cityPath(guide.region,guide.code,guide.city),guide
  ])]);
  const byPath = new Map();
  const byOriginal = new Map();
  const byLanguage = new Map();
  for (const locale of Object.keys(language).filter(code=>code!=='en')) {
    const folder = path.join(heritageDir,'localized',locale);
    const files = await fs.readdir(folder).catch(error=>{
      if (error.code==='ENOENT') return [];
      throw error;
    });
    const articles=[];
    for (const file of files.filter(name=>/^[a-z0-9-]+\.json$/.test(name))) {
      try {
        const {original, aliases=[], article} = JSON.parse(await fs.readFile(path.join(folder,file),'utf8'));
        const base = originals.get(original);
        if (!base || !article?.heading || !article?.seoTitle || !article?.summary ||
            !Array.isArray(article.history) || !article.history.length ||
            !Array.isArray(article.chapters) || article.chapters.length<2 ||
            !article.walk?.text || !article.stay?.text || (base.notice && !article.notice) ||
            (base.photo && !article.caption)) throw new Error('Incomplete localized guide: '+locale+'/'+file);
        const hotelDetails = new Map((base.hotels || []).map(hotel=>[hotel.listing,hotel]));
        const hotels = (article.hotels || []).map(hotel=>{
          const originalHotel=hotelDetails.get(hotel.listing);
          if (!originalHotel || !hotel.story || !hotel.nearby) throw new Error('Invalid localized hotel: '+locale+'/'+file);
          return {...hotel,sources:originalHotel.sources};
        });
        if (hotels.length!==hotelDetails.size) throw new Error('Missing localized hotels: '+locale+'/'+file);
        const guide = {...article,city:base.city,code:base.code,region:base.region || 'europe',
          sources:article.sources || base.sources,hotels,
          photo:localizePhoto(base.photo,article.caption),
          chapters:localizeChapters(article.chapters,base.chapters || [],base.photo,article.caption)};
        const item={locale,original,aliases,guide,url:languagePath(locale)+file.slice(0,-5)+'/'};
        const variants=byOriginal.get(original) || new Map([['en',original]]);
        if (variants.has(locale)) throw new Error('Duplicate localized guide: '+locale+'/'+original);
        variants.set(locale,item.url);
        byOriginal.set(original,variants);
        byPath.set(item.url,item);
        articles.push(item);
      } catch (error) {
        // Do not pin transient disk failures in the process cache.
        if (error.code) throw error;
        console.error('Skipped invalid hotel guide',path.join(folder,file),error.message);
      }
    }
    if (articles.length) byLanguage.set(locale,articles);
  }
  const topicsByPath = new Map();
  const hotelsByCity = new Map();
  for (const [slug,topic] of [...Object.entries(historyTopics),...Object.entries(propertyTopics)]) {
    const parent=originals.get(topic.parent);
    if (!parent) {
      console.error('Skipped topic with missing parent',slug);
      continue;
    }
    if (!topic.editions.en || !/^[a-z0-9-]+$/.test(slug)) {
      throw new Error('Invalid history topic: '+slug);
    }
    const original=(topic.listing?propertyPath:historyPath)+slug+'/';
    if (topic.listing) {
      if (!parent.hotels?.some(hotel=>hotel.listing===topic.listing)) throw new Error('Unknown hotel: '+slug);
      if (!hotelsByCity.has(topic.parent)) hotelsByCity.set(topic.parent,new Map());
      const hotelLinks=hotelsByCity.get(topic.parent);
      if (hotelLinks.has(topic.listing)) throw new Error('Duplicate hotel history: '+slug);
      hotelLinks.set(topic.listing,original);
    }
    const inheritedPhoto=topic.photo || (topic.photoChapter
      ? parent.chapters?.find(chapter=>chapter.id===topic.photoChapter)?.photo
      : parent.photo);
    const variants=new Map();
    for (const [locale,article] of Object.entries(topic.editions)) {
      if (!Object.hasOwn(language,locale)) throw new Error('Unknown topic language: '+locale);
      const url=locale==='en'?original:languagePath(locale)+slug+'/';
      if (topicsByPath.has(url) || byPath.has(url)) throw new Error('Duplicate topic URL: '+url);
      const guide={...article,parentGuide:topic.parent,parentArticle:parent,code:parent.code || 'RU',region:parent.region || 'europe',
        sources:topic.sources,photo:localizePhoto(inheritedPhoto,article.caption),
        chapters:locale==='en'?article.chapters:
          localizeChapters(article.chapters,topic.editions.en.chapters,inheritedPhoto,article.caption)};
      const item={guide,locale,original,url,listing:topic.listing,aliases:article.aliases || []};
      topicsByPath.set(url,item);
      variants.set(locale,url);
      if (locale!=='en') {
        const articles=byLanguage.get(locale) || [];
        articles.push(item);
        byLanguage.set(locale,articles);
      }
    }
    byOriginal.set(original,variants);
  }
  return {byPath,byOriginal,byLanguage,topicsByPath,hotelsByCity};
}

// Old links only need the city catalogue. Avoid loading every article on a redirect.
let catalogue, directory;
function loadCatalogue(dir) {
  if (!catalogue) catalogue = fs.readFile(path.join(dir,'cities.json.gz')).then(unzip).then(async bytes=>{
    const {countries,cities} = JSON.parse(bytes);
    const groups = new Map();
    cities.forEach(([name,code],id)=>{
      if (!regionByCountry.has(code)) throw new Error('Missing hotel region for '+code);
      if (!groups.has(code)) groups.set(code, new Map());
      if (code==='NZ' && name==='Hamilton, Illinois' && cities.some(([n,c])=>c==='NZ' && n==='Hamilton, Waikato Region')) return;
      groups.get(code).set(name,id);
    });
    return {countries,groups};
  }).catch(error=>{catalogue=null;throw error});
  return catalogue;
}
function load(dir) {
  if (!directory) directory = loadCatalogue(dir).then(async ({countries,groups})=>{
    const byCountryName = (a,b) => compare(countries[a],countries[b]);
    // Sort once so the A–Z pages and neighbour links use the same order.
    const alphabetical = new Map();
    for (const [code, group] of groups) {
      const ordered=[...group.keys()].sort(compare);
      alphabetical.set(code,{ordered,positions:new Map(ordered.map((name,i)=>[name,i]))});
    }
    const guides = await readGuides(groups);
    const featured = [...guides.values()].sort((a,b)=>compare(a.city,b.city));
    const localized = await readLocalizations(featured);
    return {countries, groups, byCountryName, guides, featured, localized, alphabetical};
  }).catch(error=>{directory=null;throw error});
  return directory;
}

function pagination(url, number, total, ordered) {
  if(total<=1)return '';
  const ranges=[];
  for(let page=1;page<=total;page++){
    const start=(page-1)*pageSize;
    const first=ordered?.[start],last=ordered?.[Math.min(ordered.length,start+pageSize)-1];
    const label=ordered ? first+(first!==last?' – '+last:'') : 'Page '+page;
    ranges.push(page===number?'<span aria-current="page">'+escape(label)+'</span>':link(paged(url,page),label));
  }
  return '<nav class="pagination" aria-label="Directory pages">'+
    (number>1?link(paged(url,number-1),'Previous page'):'')+
    '<span>Page '+number+' of '+total+'</span>'+
    (number<total?link(paged(url,number+1),'Next page'):'')+
    '<details class="tf-pages"><summary>'+(ordered?'Find a destination by name':'Go to a page')+'</summary><div>'+ranges.join('')+'</div></details></nav>';
}

const tripNotes=new Map(Object.entries({
  "/hotels/europe/de/Neu-Ulm.html": [
    "Hotels in Neu-Ulm or Ulm? Compare Both Riverbanks",
    "Which side of the Danube suits your stay?",
    "For mornings around Petrusplatz or Glacis Park, start with Neu-Ulm. If your first stop is Ulm Minster, compare the walking route from the hotel entrance to the nearest crossing. A river view tells you little about the length of that walk. For a late arrival by car, check the garage entrance and parking charge separately from the room rate.",
    "/hotels/europe/de/Ulm.html",
    "Compare the Ulm side and the Fishermen’s Quarter"
  ],
  "/hotels/europe/gb/Llandudno.html": [
    "Llandudno Hotels: North Shore or West Shore?",
    "Which shore should you choose?",
    "For the pier and a promenade walk after dinner, check North Shore addresses first. West Shore suits a quieter stay with mountain views. If you plan an evening on the other shore, map the walk back from the pier to your hotel before paying extra for a sea view.",
    "https://www.visitconwy.org.uk/listing/llandudno-west-shore-beach/29702101/",
    "Visit Conwy’s West Shore guide"
  ],
  "/hotels/europe/gb/Telford.html": [
    "Hotels in Telford: Town Park, Southwater and Ironbridge",
    "A town-centre stay or a base for Ironbridge?",
    "Telford Town Park sits close to the shops and Southwater. A stay here works well if your group wants the option to split up for shopping and a walk before meeting for dinner. If the gorge is your main destination, check the journey to the exact museum you plan to visit. The Silkin Way links the park with Ironbridge for walkers and cyclists.",
    "https://www.visittelford.co.uk/listing/telford-town-park/142538101/",
    "Visit Telford’s Town Park guide"
  ],
  "/hotels/europe/it/Ostuni.html": [
    "Ostuni Hotels: Old Town, Station or Adriatic Coast?",
    "How much of the hill will you walk with luggage?",
    "An old-town address puts evening walks near the cathedral within easy reach. On arrival by rail, check the transfer from the station and ask where a car can drop you off. If the beach is your main reason for visiting, compare the return journey from the coast with the trip into town for dinner.",
    "#places-to-stay",
    "Browse the Ostuni directory"
  ],
  "/hotels/oceania/au/Cape%20Schanck%2C%20Victoria.html": [
    "Cape Schanck Hotels, Lighthouse and Bushrangers Bay",
    "How much time do you have on the coast?",
    "For a short stop, start with the lighthouse precinct and boardwalk. If Bushrangers Bay is the main reason for your visit, choose your trail access point before comparing accommodation. Check the return route as well as the outward distance, particularly if someone in your group is dropping you off.",
    "https://www.visitvictoria.com/regions/Mornington-Peninsula/See-and-do/Outdoor-and-adventure/Walking-and-hiking/VV-Bushrangers-Bay-Trail",
    "Visit Victoria’s Bushrangers Bay trail guide"
  ],
  "/hotels/europe/fr/Arc%202000.html": [
    "Arc 2000 Hotels and Apartments | Les Arcs",
    "Can you reach the apartment after your train arrives?",
    "Les Arcs connects its villages by shuttle. Check the timetable for your arrival date and the last service to Arc 2000. For a rental, confirm whether key collection takes place in the same building. Carrying skis and bags between two addresses can change which stop is most convenient.",
    "https://www.lesarcs.com/en/practical-guide-les-arcs/getting-around-and-parking",
    "Les Arcs shuttle and funicular information"
  ],
  "/hotels/oceania/au/Palm%20Cove%2C%20Queensland.html": [
    "Palm Cove Hotels and Apartments Near the Esplanade",
    "Choose a base for beach days or Cairns excursions",
    "Palm Cove centres on its beachfront esplanade. For a stay without a car, compare the walk to restaurants with the distance to your tour pickup point. Ask whether the operator collects guests in Palm Cove or expects you to meet in Cairns. An early transfer can change the value of a lower room rate.",
    "https://tropicalnorthqueensland.org.au/where-to-go/palm-cove/",
    "Tropical North Queensland’s Palm Cove guide"
  ],
  "/hotels/middle-east/ae/Jebel%20Ali.html": [
    "Jebel Ali Hotels and Beach Resorts in Dubai",
    "Is your priority the coast or a work address?",
    "For a beach stay, check which resort facilities your room rate includes and whether the room is in the main building or a villa. For a business trip, map the drive to the entrance named on your appointment. A property described as being in southern Dubai may still leave you with a long commute.",
    "https://www.visitdubai.com/en/explore-dubai/dubai-neighbourhoods/jebel-ali-and-dubai-south",
    "Visit Dubai’s Jebel Ali neighbourhood guide"
  ],
  "/hotels/oceania/au/Barossa%20Valley%2C%20South%20Australia.html": [
    "Barossa Valley Accommodation: Compare Towns and Stays",
    "Start with the address of your evening plans",
    "Compare the actual town and street of each property with the restaurant or event you have booked. For example, a listing in Angaston may be convenient for that town but require a separate ride to dinner elsewhere in the valley. Arrange the return journey before committing to a non-refundable rate.",
    "https://www.barossa.com/visit/accommodation/angaston-vineyards-motel/",
    "An example of an Angaston listing from Barossa tourism"
  ],
  "/hotels/north-america/ca/London%2C%20Ontario.html": [
    "London, Ontario Hotels: Downtown, Western or the Airport?",
    "Will the hotel dining hours fit your trip?",
    "If you have an early campus appointment, check when breakfast starts and whether it is included. For a late arrival downtown, compare the kitchen closing time with your expected check-in. A hotel with a restaurant may still leave you looking for another option after a delayed flight.",
    "#places-to-stay",
    "Browse places to stay in London, Ontario"
  ]
}));
const inboundRoutes=new Map(Object.entries({
  "/hotels/asia/bd/Dhaka.html": [
    [
      "/flights/abu-dhabi-to-dhaka-flights.html",
      "Abu Dhabi to Dhaka flights"
    ],
    [
      "/flights/dubai-to-dhaka-flights.html",
      "Dubai to Dhaka flights"
    ],
    [
      "/flights/sharjah-to-dhaka-flights.html",
      "Sharjah to Dhaka flights"
    ]
  ],
  "/hotels/middle-east/ae/Dubai.html": [
    [
      "/flights/addis-ababa-to-dubai-flights.html",
      "Addis Ababa to Dubai flights"
    ],
    [
      "/flights/amman-to-dubai-flights.html",
      "Amman to Dubai flights"
    ],
    [
      "/flights/amsterdam-to-dubai-flights.html",
      "Amsterdam to Dubai flights"
    ],
    [
      "/flights/bahrain-to-dubai-flights.html",
      "Bahrain to Dubai flights"
    ],
    [
      "/flights/cairo-to-dubai-flights.html",
      "Cairo to Dubai flights"
    ],
    [
      "/flights/casablanca-to-dubai-flights.html",
      "Casablanca to Dubai flights"
    ],
    [
      "/flights/colombo-to-dubai-flights.html",
      "Colombo to Dubai flights"
    ],
    [
      "/flights/delhi-to-dubai-flights.html",
      "Delhi to Dubai flights"
    ],
    [
      "/flights/doha-to-dubai-flights.html",
      "Doha to Dubai flights"
    ],
    [
      "/flights/frankfurt-to-dubai-flights.html",
      "Frankfurt to Dubai flights"
    ],
    [
      "/flights/islamabad-to-dubai-flights.html",
      "Islamabad to Dubai flights"
    ],
    [
      "/flights/jakarta-to-dubai-flights.html",
      "Jakarta to Dubai flights"
    ],
    [
      "/flights/jeddah-to-dubai-flights.html",
      "Jeddah to Dubai flights"
    ],
    [
      "/flights/johannesburg-to-dubai-flights.html",
      "Johannesburg to Dubai flights"
    ],
    [
      "/flights/karachi-to-dubai-flights.html",
      "Karachi to Dubai flights"
    ],
    [
      "/flights/kathmandu-to-dubai-flights.html",
      "Kathmandu to Dubai flights"
    ],
    [
      "/flights/kochi-to-dubai-flights.html",
      "Kochi to Dubai flights"
    ],
    [
      "/flights/kolkata-to-dubai-flights.html",
      "Kolkata to Dubai flights"
    ],
    [
      "/flights/kuala-lumpur-to-dubai-flights.html",
      "Kuala Lumpur to Dubai flights"
    ],
    [
      "/flights/kuwait-city-to-dubai-flights.html",
      "Kuwait City to Dubai flights"
    ],
    [
      "/flights/lagos-to-dubai-flights.html",
      "Lagos to Dubai flights"
    ],
    [
      "/flights/lahore-to-dubai-flights.html",
      "Lahore to Dubai flights"
    ],
    [
      "/flights/london-to-dubai-flights.html",
      "London to Dubai flights"
    ],
    [
      "/flights/madrid-to-dubai-flights.html",
      "Madrid to Dubai flights"
    ],
    [
      "/flights/manila-to-dubai-flights.html",
      "Manila to Dubai flights"
    ],
    [
      "/flights/melbourne-to-dubai-flights.html",
      "Melbourne to Dubai flights"
    ],
    [
      "/flights/mumbai-to-dubai-flights.html",
      "Mumbai to Dubai flights"
    ],
    [
      "/flights/muscat-to-dubai-flights.html",
      "Muscat to Dubai flights"
    ],
    [
      "/flights/nairobi-to-dubai-flights.html",
      "Nairobi to Dubai flights"
    ],
    [
      "/flights/new-york-to-dubai-flights.html",
      "New York to Dubai flights"
    ],
    [
      "/flights/paris-to-dubai-flights.html",
      "Paris to Dubai flights"
    ],
    [
      "/flights/riyadh-to-dubai-flights.html",
      "Riyadh to Dubai flights"
    ],
    [
      "/flights/rome-to-dubai-flights.html",
      "Rome to Dubai flights"
    ],
    [
      "/flights/sao-paulo-to-dubai-flights.html",
      "São Paulo to Dubai flights"
    ],
    [
      "/flights/singapore-to-dubai-flights.html",
      "Singapore to Dubai flights"
    ],
    [
      "/flights/sydney-to-dubai-flights.html",
      "Sydney to Dubai flights"
    ],
    [
      "/flights/toronto-to-dubai-flights.html",
      "Toronto to Dubai flights"
    ]
  ],
  "/hotels/europe/fr/Paris.html": [
    [
      "/flights/cairo-to-paris-flights.html",
      "Cairo to Paris flights"
    ],
    [
      "/flights/dubai-to-paris-flights.html",
      "Dubai to Paris flights"
    ]
  ],
  "/hotels/europe/gb/London.html": [
    [
      "/flights/delhi-to-london-flights.html",
      "Delhi to London flights"
    ],
    [
      "/flights/dubai-to-london-flights.html",
      "Dubai to London flights"
    ],
    [
      "/flights/johannesburg-to-london-flights.html",
      "Johannesburg to London flights"
    ],
    [
      "/flights/new-york-to-london-flights.html",
      "New York to London flights"
    ]
  ],
  "/hotels/north-america/ca/Toronto%2C%20Ontario.html": [
    [
      "/flights/delhi-to-toronto-flights.html",
      "Delhi to Toronto flights"
    ],
    [
      "/flights/dubai-to-toronto-flights.html",
      "Dubai to Toronto flights"
    ]
  ],
  "/hotels/middle-east/sa/Madinah.html": [
    [
      "/flights/dhaka-to-madinah-flights.html",
      "Dhaka to Madinah flights"
    ]
  ],
  "/hotels/middle-east/sa/Jeddah.html": [
    [
      "/flights/doha-to-jeddah-flights.html",
      "Doha to Jeddah flights"
    ],
    [
      "/flights/dubai-to-jeddah-flights.html",
      "Dubai to Jeddah flights"
    ]
  ],
  "/hotels/africa/ke/Nairobi.html": [
    [
      "/flights/doha-to-nairobi-flights.html",
      "Doha to Nairobi flights"
    ],
    [
      "/flights/dubai-to-nairobi-flights.html",
      "Dubai to Nairobi flights"
    ]
  ],
  "/hotels/africa/et/Addis%20Ababa.html": [
    [
      "/flights/dubai-to-addis-ababa-flights.html",
      "Dubai to Addis Ababa flights"
    ]
  ],
  "/hotels/middle-east/jo/Amman.html": [
    [
      "/flights/dubai-to-amman-flights.html",
      "Dubai to Amman flights"
    ]
  ],
  "/hotels/europe/nl/Amsterdam.html": [
    [
      "/flights/dubai-to-amsterdam-flights.html",
      "Dubai to Amsterdam flights"
    ]
  ],
  "/hotels/middle-east/bh/Bahrain.html": [
    [
      "/flights/dubai-to-bahrain-flights.html",
      "Dubai to Bahrain flights"
    ]
  ],
  "/hotels/asia/th/Bangkok.html": [
    [
      "/flights/dubai-to-bangkok-flights.html",
      "Dubai to Bangkok flights"
    ]
  ],
  "/hotels/africa/eg/Cairo.html": [
    [
      "/flights/dubai-to-cairo-flights.html",
      "Dubai to Cairo flights"
    ],
    [
      "/flights/paris-to-cairo-flights.html",
      "Paris to Cairo flights"
    ]
  ],
  "/hotels/africa/ma/Casablanca.html": [
    [
      "/flights/dubai-to-casablanca-flights.html",
      "Dubai to Casablanca flights"
    ]
  ],
  "/hotels/asia/bd/Chattogram.html": [
    [
      "/flights/dubai-to-chattogram-flights.html",
      "Dubai to Chattogram flights"
    ]
  ],
  "/hotels/asia/lk/Colombo.html": [
    [
      "/flights/dubai-to-colombo-flights.html",
      "Dubai to Colombo flights"
    ]
  ],
  "/hotels/asia/in/Delhi.html": [
    [
      "/flights/dubai-to-delhi-flights.html",
      "Dubai to Delhi flights"
    ],
    [
      "/flights/london-to-delhi-flights.html",
      "London to Delhi flights"
    ],
    [
      "/flights/toronto-to-delhi-flights.html",
      "Toronto to Delhi flights"
    ]
  ],
  "/hotels/middle-east/qa/Doha.html": [
    [
      "/flights/dubai-to-doha-flights.html",
      "Dubai to Doha flights"
    ],
    [
      "/flights/jeddah-to-doha-flights.html",
      "Jeddah to Doha flights"
    ],
    [
      "/flights/nairobi-to-doha-flights.html",
      "Nairobi to Doha flights"
    ]
  ],
  "/hotels/europe/de/Frankfurt.html": [
    [
      "/flights/dubai-to-frankfurt-flights.html",
      "Dubai to Frankfurt flights"
    ]
  ],
  "/hotels/asia/pk/Islamabad.html": [
    [
      "/flights/dubai-to-islamabad-flights.html",
      "Dubai to Islamabad flights"
    ]
  ],
  "/hotels/middle-east/tr/Istanbul.html": [
    [
      "/flights/dubai-to-istanbul-flights.html",
      "Dubai to Istanbul flights"
    ]
  ],
  "/hotels/asia/id/Jakarta.html": [
    [
      "/flights/dubai-to-jakarta-flights.html",
      "Dubai to Jakarta flights"
    ]
  ],
  "/hotels/africa/za/Johannesburg.html": [
    [
      "/flights/dubai-to-johannesburg-flights.html",
      "Dubai to Johannesburg flights"
    ],
    [
      "/flights/london-to-johannesburg-flights.html",
      "London to Johannesburg flights"
    ]
  ],
  "/hotels/asia/pk/Karachi.html": [
    [
      "/flights/dubai-to-karachi-flights.html",
      "Dubai to Karachi flights"
    ]
  ],
  "/hotels/asia/np/Kathmandu.html": [
    [
      "/flights/dubai-to-kathmandu-flights.html",
      "Dubai to Kathmandu flights"
    ]
  ],
  "/hotels/asia/in/Kochi.html": [
    [
      "/flights/dubai-to-kochi-flights.html",
      "Dubai to Kochi flights"
    ]
  ],
  "/hotels/asia/in/Kolkata.html": [
    [
      "/flights/dubai-to-kolkata-flights.html",
      "Dubai to Kolkata flights"
    ]
  ],
  "/hotels/asia/my/Kuala%20Lumpur.html": [
    [
      "/flights/dubai-to-kuala-lumpur-flights.html",
      "Dubai to Kuala Lumpur flights"
    ]
  ],
  "/hotels/middle-east/kw/Kuwait%20City.html": [
    [
      "/flights/dubai-to-kuwait-city-flights.html",
      "Dubai to Kuwait City flights"
    ]
  ],
  "/hotels/africa/ng/Lagos.html": [
    [
      "/flights/dubai-to-lagos-flights.html",
      "Dubai to Lagos flights"
    ]
  ],
  "/hotels/asia/pk/Lahore.html": [
    [
      "/flights/dubai-to-lahore-flights.html",
      "Dubai to Lahore flights"
    ]
  ],
  "/hotels/europe/es/Madrid.html": [
    [
      "/flights/dubai-to-madrid-flights.html",
      "Dubai to Madrid flights"
    ]
  ],
  "/hotels/asia/ph/Manila.html": [
    [
      "/flights/dubai-to-manila-flights.html",
      "Dubai to Manila flights"
    ]
  ],
  "/hotels/oceania/au/Melbourne%2C%20Victoria.html": [
    [
      "/flights/dubai-to-melbourne-flights.html",
      "Dubai to Melbourne flights"
    ]
  ],
  "/hotels/asia/in/Mumbai.html": [
    [
      "/flights/dubai-to-mumbai-flights.html",
      "Dubai to Mumbai flights"
    ]
  ],
  "/hotels/middle-east/om/Muscat.html": [
    [
      "/flights/dubai-to-muscat-flights.html",
      "Dubai to Muscat flights"
    ]
  ],
  "/hotels/north-america/us/New%20York%20City.html": [
    [
      "/flights/dubai-to-new-york-flights.html",
      "Dubai to New York flights"
    ],
    [
      "/flights/london-to-new-york-flights.html",
      "London to New York flights"
    ]
  ],
  "/hotels/middle-east/sa/Riyadh.html": [
    [
      "/flights/dubai-to-riyadh-flights.html",
      "Dubai to Riyadh flights"
    ]
  ],
  "/hotels/europe/it/Rome.html": [
    [
      "/flights/dubai-to-rome-flights.html",
      "Dubai to Rome flights"
    ]
  ],
  "/hotels/south-america/br/S%C3%A3o%20Paulo.html": [
    [
      "/flights/dubai-to-sao-paulo-flights.html",
      "Dubai to São Paulo flights"
    ]
  ],
  "/hotels/asia/sg/Singapore.html": [
    [
      "/flights/dubai-to-singapore-flights.html",
      "Dubai to Singapore flights"
    ],
    [
      "/flights/sydney-to-singapore-flights.html",
      "Sydney to Singapore flights"
    ]
  ],
  "/hotels/oceania/au/Sydney%2C%20New%20South%20Wales.html": [
    [
      "/flights/dubai-to-sydney-flights.html",
      "Dubai to Sydney flights"
    ],
    [
      "/flights/singapore-to-sydney-flights.html",
      "Singapore to Sydney flights"
    ]
  ],
  "/hotels/asia/bd/Sylhet.html": [
    [
      "/flights/dubai-to-sylhet-flights.html",
      "Dubai to Sylhet flights"
    ]
  ]
}));
const topicTitles=new Map(Object.entries({
"/hotels/middle-east/ae/Dubai.html": "Hotels in Dubai and a Guide to Dubai Creek | Tourflight", "/hotels/lang/bn/savoy-strand/": "লন্ডনের দ্য স্যাভয় হোটেল ও স্ট্র্যান্ডের ইতিহাস | Tourflight",
  "/hotels/lang/bn/london/": "লন্ডন ভ্রমণ · স্যাভয়, ক্ল্যারিজেস ও মেফেয়ার",
  "/hotels/lang/ru/makhachkala/": "Махачкала · Музей Дагестана, побережье и отели",
  "/hotels/lang/fr/paris/": "Paris · Seine, Notre-Dame, Quartier latin et hôtels",
  "/hotels/lang/es/buenos-aires/": "Buenos Aires · Recoleta, avenida Alvear y hoteles",
  "/hotels/north-america/ca/Prince%20Edward%20Island%20National%20Park%2C%20Prince%20Edward%20Island.html": "Hotels near Prince Edward Island National Park, Canada",
  "/hotels/europe/at/Schwarzenberg%20im%20B%C3%B6hmerwald%20(in%20the%20Bohemian%20nForest).html": "Hotels in Schwarzenberg im Böhmerwald, Austria",
  "/hotels/europe/fr/Saint-Bonnet-en-Champsaur%2C%20Provence-Alpes-C%C3%B4te%20d%27Azur.html": "Hotels in Saint-Bonnet-en-Champsaur, France",
  "/hotels/europe/ru/Poselok%20Turisticheskogo%20pansionata%20%22Klyazminskoe%20vodohranilische%22.html": "Klyazminskoe Vodokhranilishche · Places to stay, Russia"
,
  "/hotels/history/ahsan-manzil/": "Ahsan Manzil in Dhaka · Palace and Museum",
  "/hotels/history/dubai-creek/": "Dubai Creek Walk · Al Fahidi, Al Shindagha and Deira",
  "/hotels/history/chandgazi-mosque/": "Chandgazi Bhuiyan Mosque · History and Architecture",
  "/hotels/history/savoy-strand/": "The Savoy, London · Richard D’Oyly Carte and the Strand",
  "/hotels/history/stralsund-old-market-brickwork/": "Stralsund’s Old Market · A Guide to Brick Architecture",
  "/hotels/history/wismar-wasserkunst-market/": "Wismar’s Wasserkunst and the Old Market",
  "/hotels/history/wismar-furstenhof-swedish-tribunal/": "Wismar’s Fürstenhof · From Palace to Tribunal",
  "/hotels/history/wittenberg-melanchthon-house/": "Melanchthon House and University Life in Wittenberg",
  "/hotels/history/wittenberg-castle-and-town-churches/": "Wittenberg’s Two Reformation Churches",
  "/hotels/history/naumburg-market-and-town-gate/": "Naumburg · Market Square and the Marientor",
  "/hotels/history/potsdam-cecilienhof/": "Cecilienhof and the Potsdam Conference",
  "/hotels/history/hildesheim-bernward-bronzes/": "Hildesheim · Bernward’s Bronze Doors and Column",
  "/hotels/history/hildesheim-market-reconstruction/": "Rebuilding Hildesheim’s Butchers’ Guildhall",
  "/hotels/history/schwerin-alter-garten/": "Schwerin · The Alter Garten and the Ducal Court",
  "/hotels/history/dresden-frauenkirche-reconstruction/": "Dresden · Rebuilding the Frauenkirche",
  "/hotels/history/dresden-zwinger-collections/": "Dresden · A Guide to the Zwinger Collections",
  "/hotels/history/bayreuth-opera-auditorium/": "Inside Bayreuth’s Margravial Opera House",
  "/hotels/history/bayreuth-hermitage-walk/": "A Walk Through the Hermitage in Bayreuth",
  "/hotels/history/wurzburg-residence-fire/": "Fire and Restoration at the Würzburg Residence",
  "/hotels/history/maulbronn-water-landscape/": "Maulbronn · How Water Shaped the Monastery",
  "/hotels/history/bad-ems-kesselbrunnen/": "Bad Ems · A Visit to the Kesselbrunnen",
  "/hotels/history/bad-ems-imperial-wing/": "Bad Ems · The Imperial Wing",
  "/hotels/history/bad-kissingen-wandelhalle/": "Bad Kissingen · Inside the Wandelhalle",
  "/hotels/history/baden-baden-trinkhalle/": "Baden-Baden · A Walk Through the Trinkhalle",
  "/hotels/history/baden-baden-conversation-house/": "Baden-Baden · The Story of the Conversation House",
  "/hotels/history/montecatini-tettuccio/": "Montecatini Terme · The Tettuccio Spa",
  "/hotels/history/montecatini-alto-funicular/": "Riding the Montecatini Alto Funicular",
  "/hotels/history/karlovy-vary-mill-and-market/": "Karlovy Vary · Mill and Market Colonnades",
  "/hotels/history/karlovy-vary-park-colonnade/": "Karlovy Vary · A Walk Along the Park Colonnade",
  "/hotels/history/marianske-lazne-cross-spring/": "Mariánské Lázně · The Cross Spring",
  "/hotels/history/frantiskovy-lazne-spa-parks/": "The Spa Parks of Františkovy Lázně",
  "/hotels/history/baden-bei-wien-kurpark/": "Baden bei Wien · A Walk in the Kurpark",
  "/hotels/history/baden-bei-wien-museum-route/": "Baden bei Wien · A Museum Walk",
  "/hotels/history/trebic-st-procopius/": "Třebíč · St Procopius Basilica",
  "/hotels/history/litomysl-courtyard-arcades/": "Litomyšl Castle · Courtyard Arcades",
  "/hotels/history/lednice-and-valtice-estate/": "The Lednice and Valtice Estate",
  "/hotels/history/hallstatt-salt-and-lake/": "Hallstatt · Salt, Settlement and the Lake",
  "/hotels/history/hallstatt-iron-age-cemetery/": "Hallstatt · The Iron Age Cemetery",
  "/hotels/history/steyr-stadtplatz-bummerlhaus/": "Steyr · The Bummerlhaus on Stadtplatz",
  "/hotels/history/krems-stein-and-art-mile/": "Krems · From Stein to the Art Mile",
  "/hotels/history/krems-wachau-vineyards/": "Krems and the Vineyards of the Wachau",
  "/hotels/history/bratislava-coronation-streets/": "Bratislava · The Coronation Route",
  "/hotels/history/bratislava-castle-rebuilding/": "How Bratislava Castle Was Rebuilt",
  "/hotels/history/banska-stiavnica-old-new-castle/": "Banská Štiavnica · The Old and New Castles",
  "/hotels/history/trnava-university-quarter/": "Trnava · The University Quarter",
  "/hotels/history/eger-castle-two-sieges/": "Eger Castle · A Tale of Two Sieges",
  "/hotels/history/szeged-votive-church-1879-1913/": "Szeged · The Flood and the Votive Church",
  "/hotels/history/debrecen-reformed-college-library/": "Debrecen · The Reformed College Library",
  "/hotels/history/kecskemet-cifra-palace-majolica/": "Kecskemét · Majolica on the Cifra Palace",
  "/hotels/history/szentendre-preobrazienska-facade/": "Szentendre · The Preobraženska Church Façade",
  "/hotels/history/visegrad-matthias-court/": "Visegrád · The Court of King Matthias",
  "/hotels/history/godollo-grassalkovich-to-royalty/": "Gödöllő · From the Grassalkovich Family to Royalty",
  "/hotels/history/szekesfehervar-ruin-garden/": "Székesfehérvár · The Ruin Garden",
  "/hotels/history/szekesfehervar-coronations-and-burials/": "Székesfehérvár · Royal Coronations and Burials",
  "/hotels/history/ljubljana-vegova-promenade/": "Ljubljana · A Walk Along the Vegova Promenade",
  "/hotels/history/ptuj-povoden-open-air-museum/": "Ptuj · The Povoden Open-Air Museum",
  "/hotels/history/piran-tartini-statue-and-benecanka/": "Piran · Tartini’s Statue and the Benečanka",
  "/hotels/history/koper-palace-civic-rooms/": "Koper · Civic Life in the Praetorian Palace",
  "/hotels/history/celje-counts-and-castle/": "Celje · The Counts and Their Castle",
  "/hotels/history/skofja-loka-freising-museum/": "Škofja Loka · Freising and the Castle Museum",
  "/hotels/history/split-cathedral-and-mausoleum/": "Split · From Roman Mausoleum to Cathedral",
  "/hotels/history/trogir-romanesque-and-venetian/": "Trogir · Romanesque and Venetian Architecture",
  "/hotels/history/porec-atrium-and-baptistery/": "Poreč · The Basilica Atrium and Baptistery",
  "/hotels/history/dubrovnik-restoration-1990s/": "Dubrovnik · Restoration After the 1990s Conflict",
  "/hotels/history/pula-museum-slope-and-fortress/": "Pula · A Walk from the Museum to the Fortress",
  "/hotels/history/zagreb-stone-gate-chapel/": "Zagreb · The Chapel at the Stone Gate",
  "/hotels/history/hvar-arsenal-restoration/": "Restoring the Arsenal in Hvar",
  "/hotels/history/osijek-tvrda-square-view/": "Osijek · A Walk Around Tvrđa Square",
  "/hotels/history/banja-luka-ferhadija-reconstruction/": "Banja Luka · Rebuilding the Ferhadija Mosque",
  "/hotels/history/blagaj-buna-source/": "Blagaj · The Source of the Buna",
  "/hotels/history/blagaj-tekke-turbe-guest-house/": "Blagaj Tekke · The Tomb and Guest House",
  "/hotels/history/travnik-fortress-uncertain-founder/": "Travnik Fortress · The Question of Its Founder",
  "/hotels/history/tirana-skanderbeg-statue-1968/": "Tirana · The Skanderbeg Monument of 1968",
  "/hotels/history/tirana-mosque-clock-and-square/": "Tirana · The Mosque, Clock Tower and Main Square",
  "/hotels/history/tirana-palace-of-culture-square/": "Tirana · The Palace of Culture on Skanderbeg Square",
  "/hotels/history/bagerhat-mosque-city/": "Bagerhat · Khan Jahan Ali and the Sixty Dome Mosque",
  "/hotels/history/mahasthangarh-ancient-city/": "Mahasthangarh · Ancient Fortifications near Bogura"
}));
const topicDescriptions=new Map(Object.entries({
"/hotels/middle-east/ae/Dubai.html": "Browse hotels in Dubai, check offers for your dates and explore the history of Dubai Creek, the pearl trade and the formation of the UAE.",
  "/hotels/dagestan/": "Follow Imam Shamil’s story from Gimry to Gunib, then explore Derbent and Makhachkala with historical photographs and practical travel advice.",
  "/hotels/history/bagerhat-mosque-city/": "Explore Bagerhat’s historic mosques, the legacy of Khan Jahan Ali and the Sixty Dome Mosque, with advice for visiting this World Heritage site.",
  "/hotels/history/mahasthangarh-ancient-city/": "Visit Mahasthangarh near Bogura to explore ancient ramparts, the Karatoya River, the Brahmi inscription and the ruins at Gokul Medh."
}));
function compactTitle(title,guide,locale){
  const brand=' | Tourflight';
  const base=(guide?.seoTitle || title).trim();
  if(base.length+brand.length<=60)return base+brand;
  if(base.length<=60)return base;
  if(guide?.city && locale==='en'){
    const place=guide.heading || guide.city;
    if(guide.focus && (place+' · '+guide.focus).length<=60)return place+' · '+guide.focus;
    const short=place+' travel guide';
    return short.length+brand.length<=60 ? short+brand : short;
  }
  if(title.startsWith('Places to stay in ')){
    const concise=title.replace('Places to stay in ','Hotels in ');
    return concise.length>60?title.slice(18):concise;
  }
  // Keep meaningful multilingual names intact rather than splitting a word.
  const left=base.split(/ [—|·] /)[0];
  if(left.length>=16 && left.length<=60 && locale!=='en')return left;
  return base;
}
function snippet(summary,guide,locale){
  if(locale!=='en')return summary;
  if(summary.length>160){
    const complete=summary.slice(0,160).match(/^(.{100,}[.!?])\s/);
    if(complete)return complete[1];
  }
  if(guide && summary.length<110){
    if (guide.city && summary.length>=70 && summary.length<=109) return summary+' Browse local places to stay for your visit.';
    const names=guide.chapters?.map(ch=>ch.title).filter(x=>x&&x.length<=50)||[];
    for(const name of names) {
      const more=summary+' Explore “'+name+'” in the guide.';
      if(!summary.includes(name)&&!/[.!?]$/.test(name)&&more.length>=110 && more.length<=158)return more;
    }
  }
  return summary;
}

function articleLanguageMenu(guide,url,locale,variants) {
  const labels=language[locale];
  const names={...articleLanguages.popular,...articleLanguages.additionalLocal};
  const local=articleLanguages.destinations[guide.code || (url===dagestanPath?'RU':'')] || [];
  const editions=variants || new Map([[locale,url]]);
  const codes=[...new Set([...local,...editions.keys(),...Object.keys(articleLanguages.popular)])];
  const siteLinks=[];
  const translatedLinks=[];
  for (const code of codes) {
    const name=names[code] || language[code].name;
    const target=editions.get(code);
    if (target) {
      siteLinks.push('<li><a data-edition="site" href="'+escape(target)+'" lang="'+escape(code)+'"'+
        (code===locale?' aria-current="page"':' hreflang="'+escape(code)+'"')+'>'+escape(name)+'</a></li>');
    } else {
      const query=new URLSearchParams({sl:editions.has('en')?'en':locale,tl:code,u:home+(editions.get('en') || url)});
      translatedLinks.push('<li><a data-edition="automatic" href="'+escape('https://translate.google.com/translate?'+query)+
        '" rel="nofollow" lang="'+escape(code)+'">'+escape(name)+'</a></li>');
    }
  }
  return '<details class="article-languages"><summary>'+escape(labels.articleLanguages)+
    ' <span lang="'+escape(locale)+'">'+escape(labels.name)+'</span></summary>'+
    '<nav aria-label="'+escape(labels.articleLanguages)+'"><p>'+escape(labels.siteEditions)+'</p>'+
    '<ul>'+siteLinks.join('')+'</ul>'+(translatedLinks.length?'<p>'+escape(labels.autoTranslate)+
      '</p><ul>'+translatedLinks.join('')+'</ul><p>'+escape(labels.browserTranslation)+'</p>':'')+'</nav></details>';
}

const articleHeader = '<header class="tf-article-header"><div class="tf-horizon"><a class="tf-home" href="/"><img src="/logo.png" width="102" height="101" alt="Tourflight"></a></div></header>';

function page({title,summary,url,crumbs,content,region='',intro='',index=true,guide=null,locale='en',variants=null,engagementPath=null,code=null}) {
  const labels=language[locale];
  const trail = [...crumbs, [url,title]];
  const breadcrumb = {'@type':'BreadcrumbList',itemListElement:
    trail.map(([route,name],i)=>({'@type':'ListItem',position:i+1,name,item:home+route}))};
  const graph = [breadcrumb];
  const pageTitle = tripNotes.get(url)?.[0] || topicTitles.get(url) || compactTitle(title,guide,locale);
  const description=topicDescriptions.get(url)||(editedArticles.has(guide) && summary.length<=160 ? summary : snippet(summary,guide,locale));
  const visibleTitle = guide ? (guide.heading || guide.city)+' — '+guide.historyTitle : title;
  const imageUrl = guide?.photo ? home+media+guide.photo.file : '';
  const meta = (property,value) => '<meta property="'+property+'" content="'+escape(value)+'">';
  let social = '';
  if (guide) {
    const organization = {'@type':'Organization',name:'Tourflight',url:home+'/'};
    const photos = [...new Map([guide.photo,...(guide.chapters || []).map(chapter=>chapter.photo)]
      .filter(Boolean).map(photo=>[photo.file,photo])).values()];
    graph.push({
      '@type':'Article',headline:visibleTitle,description:summary,inLanguage:locale,
      mainEntityOfPage:{'@type':'WebPage','@id':home+url},author:organization,publisher:organization,
      ...(guide.revised?{dateModified:guide.revised}:{}),
      ...(photos.length?{image:photos.map(photo=>home+media+photo.file)}:{})
    });
    graph.push(...photos.map(photo=>({
      '@type':'ImageObject',contentUrl:home+media+photo.file,caption:photo.caption,
      creditText:photo.author,license:photo.licenseUrl,...verifiedImageFields(photo)
    })));
    social = meta('og:type','article')+meta('og:title',pageTitle)+meta('og:description',description)+
      meta('og:url',home+url)+meta('og:site_name','Tourflight')+
      (imageUrl?meta('og:image',imageUrl)+meta('og:image:alt',guide.photo.alt)+
        meta('og:image:width',guide.photo.w)+meta('og:image:height',guide.photo.h):'');
  }
  if (!guide) social=meta('og:type','website')+meta('og:title',pageTitle)+
    meta('og:description',description)+meta('og:url',home+url)+meta('og:site_name','Tourflight');
  if (!imageUrl) social+=meta('og:image',home+'/logo.png')+meta('og:image:alt','Tourflight');
  const card=(name,value)=>'<meta name="twitter:'+name+'" content="'+escape(value)+'">';
  social+=card('card',imageUrl?'summary_large_image':'summary')+card('title',pageTitle)+card('description',description)+
    card('image',imageUrl||home+'/logo.png')+card('image:alt',guide?.photo?.alt||'Tourflight');
  const schema = {'@context':'https://schema.org','@graph':graph};
  const structured = JSON.stringify(schema).replace(/</g,'\\u003c');
  const alternatives = variants ? [...variants,['x-default',variants.get('en')]].map(([code,target])=>
    '<link rel="alternate" hreflang="'+escape(code)+'" href="'+escape(home+target)+'">').join('') : '';
  if (url==='/hotels/north-america/ca/London%2C%20Ontario.html')
    intro+='<p>Travelling to the UK? '+link('/hotels/europe/gb/London.html','See hotels in London, England')+'</p>';
  if (url==='/hotels/europe/gb/London.html')
    intro+='<p>Travelling to Canada? '+link('/hotels/north-america/ca/London%2C%20Ontario.html','See hotels in London, Ontario')+'</p>';
  const switcher = (guide || engagementPath) ? articleLanguageMenu(guide || {code},url,locale,variants) : '';
  return '<!doctype html><html lang="'+escape(locale)+'" dir="'+escape(labels.dir || 'ltr')+'"><head><meta charset="utf-8"><link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48 64x64"><link rel="icon" type="image/png" sizes="96x96" href="/tf-icon-96.png"><link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png"><meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<title>'+escape(pageTitle)+'</title><meta name="description" content="'+escape(description)+'">'+
    (!index?'<meta name="robots" content="noindex,follow">':guide?.photo?'<meta name="robots" content="max-image-preview:large">':'')+
    '<link rel="canonical" href="'+escape(home+url)+'"><link rel="stylesheet" href="'+root+'directory.css">'+
    alternatives+social+'<script type="application/ld+json">'+structured+'</script>'+
    (guide?adSense:'')+((guide || engagementPath)?engagementAssets:'')+
    '</head><body class="'+escape(region+(guide?' city-guide':''))+'">'+
    ((guide || engagementPath) ? articleHeader : '<header class="site"><div class="wrap"><a class="brand" href="/">'+
    '<img src="/logo.png" alt="" width="512" height="506"><span>Tourflight</span></a><nav aria-label="'+escape(labels.main)+'">'+
    link(locale==='en'?root:languagePath(locale),labels.guides)+link('/#hotels',labels.searchHotels)+'</nav></div></header>')+
    '<main id="article-top"><section class="hero"><div class="wrap"><nav class="breadcrumb" aria-label="'+escape(labels.breadcrumb)+'">'+
    crumbs.map(([href,name])=>link(href,name)).join('<span aria-hidden="true">/</span>')+
    '</nav><h1>'+escape(visibleTitle)+'</h1><p>'+escape(summary)+'</p>'+switcher+intro+'</div></section>'+
    '<div class="wrap content">'+content+'</div></main><footer class="site-footer"><nav class="wrap" aria-label="'+escape(labels.footer)+'">'+
    link('/about.html',labels.about)+link('/privacy.html',labels.privacy)+link('/terms.html',labels.terms)+
    link(root+'sources.txt',labels.directorySources)+'</nav></footer></body></html>';
}

const guidesIn = (guides, test) => guides.filter(test);
function guideCards(guides) {
  return '<section><h2>Read a city guide</h2><div class="guide-grid">'+guides.map(guide=>
    '<article class="guide-card"><h3>'+link(cityPath(guide.region, guide.code, guide.city),guide.heading || guide.city)+'</h3>'+
    '<p>'+escape(guide.summary)+'</p></article>').join('')+'</div></section>';
}

function photograph(photo,labels,lazy=false,context=false) {
  if (!photo) return '';
  const credit=sourceCredit(photo)||photo;
  return '<figure class="heritage-photo'+(photo.w<photo.h?' portrait':'')+(context?' context-photo':'')+
    '"><img src="'+escape(media+photo.file)+'" alt="'+escape(photo.alt)+
    '" width="'+escape(photo.w)+'" height="'+escape(photo.h)+'" decoding="async"'+(lazy?' loading="lazy"':'')+'>'+
    '<figcaption>'+(context?'<strong>'+escape(labels.contextPhoto)+'</strong> · ':'')+
    escape(photo.caption)+' · '+escape(labels.credit)+' '+escape(credit.author)+' · '+
    link(credit.source,labels.original)+' · '+link(credit.licenseUrl,credit.license)+
    (credit.source!==photo.source?' · '+link(photo.source,credit.cropped?'Wikimedia Commons (crop)':'Wikimedia Commons'):'')+
    (photo.commonsCopy?'':' · '+escape(labels.converted))+'</figcaption></figure>';
}

function readingLinks(guide, section, locale, localized, cited) {
  const links=(guide.editorialLinks || []).filter(item=>item.section===section);
  if (!links.length) return '';
  return links.map(({label,url})=>{
    let target=url;
    let note='';
    if (url.startsWith(root)) {
      target=localized?.byOriginal.get(url)?.get(locale) || url;
      if (locale!=='en' && target===url) note=' <span class="link-language" lang="en">(English)</span>';
    } else if (!url.startsWith('https://')) {
      return '';
    }
    if(cited.has(target)) return '';
    cited.add(target);
    return ' <span class="context-link">'+link(target,label)+note+'.</span>';
  }).join('');
}

function chapterId(chapter,index) {
  return chapter.id || (index===0?'city-history':'chapter-'+(index+1));
}

function articleNavigation(guide,labels,walkTitle,stayTitle) {
  const histories=(guide.chapters || []).map((chapter,index)=>
    '<li>'+link('#'+chapterId(chapter,index),chapter.title)+'</li>').join('');
  const parts=[...(guide.fieldGuide?[]:[['what-to-see',walkTitle]]),['where-to-stay',stayTitle],['article-sources',labels.sources]];
  return '<nav class="article-contents" aria-labelledby="contents-heading"><h2 id="contents-heading">'+
    escape(labels.exploreHistories)+'</h2><ul class="history-index">'+(guide.fieldGuide?'<li>'+link('#what-to-see',walkTitle)+'</li>':'')+histories+'</ul>'+
    '<ul class="guide-destinations">'+parts.map(([id,title])=>'<li>'+link('#'+id,title)+'</li>').join('')+'</ul></nav>';
}

function continueReading(guide,locale,localized,cited) {
  const labels=language[locale];
  const entries=(guide.editorialLinks || []).filter(item=>item.url.startsWith(root));
  if (!entries.length) return '';
  const links=new Map();
  for (const {url,label} of entries) {
    const target=localized?.byOriginal.get(url)?.get(locale) || url;
    if (!cited.has(target) && !links.has(target)) links.set(target,{
      label, note:locale!=='en' && target===url?' <span class="link-language" lang="en">(English)</span>':''
    });
  }
  if(!links.size) return '';
  return '<nav class="continue-reading" aria-labelledby="continue-heading"><h2 id="continue-heading">'+
    escape(labels.continueReading)+'</h2><ul>'+[...links].map(([url,{label,note}])=>'<li>'+
    link(url,label)+note+'</li>').join('')+'</ul></nav>';
}

const engagementIcons={
  share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m9 10 6-3m-6 7 6 3"/>',
  copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  like:'<path d="M7 10v10m0-10 5-7a3 3 0 0 1 2 3l-1 4h5a2 2 0 0 1 2 2l-1 6a2 2 0 0 1-2 2H7m0-10H4v10h3"/>',
  dislike:'<path transform="rotate(180 12 12)" d="M7 10v10m0-10 5-7a3 3 0 0 1 2 3l-1 4h5a2 2 0 0 1 2 2l-1 6a2 2 0 0 1-2 2H7m0-10H4v10h3"/>',
  whatsapp:'<path d="M4 20l1-4a8 8 0 1 1 3 3z"/><path d="M9 9c0 3 3 6 6 6l1-2-2-1-1 1-2-2 1-1-1-2z"/>',
  facebook:'<path d="M14 21v-8h3l.5-3H14V8c0-1 .5-2 2-2h2V3h-3c-3 0-5 2-5 5v2H7v3h3v8"/>',
  x:'<path d="M4 4h4l12 16h-4zM19 4l-6 7m-2 2-6 7"/>',
  telegram:'<path d="m3 11 18-7-4 16-5-5-4 3v-5zm5 2 9-6-5 8"/>',
  check:'<path d="m5 12 4 4L19 6"/>'
};
function engagementIcon(name) {
  return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+engagementIcons[name]+'</svg>';
}

const engagementAssets='<link rel="stylesheet" href="/article-masthead.css?v=0e28b34a17f6"><link rel="stylesheet" href="/article-engagement.css"><script src="/article-engagement.js?v=5a3daa1d761e" defer></script>';

function articleEngagement(guide, url, labels, metricsPath=url, heading) {
  const canonical=home+url;
  const title=heading || (guide.heading || guide.city)+' — '+guide.historyTitle;
  const shareLinks=[
    ['whatsapp','WhatsApp','https://wa.me/?'+new URLSearchParams({text:title+' '+canonical})],
    ['facebook','Facebook','https://www.facebook.com/sharer/sharer.php?'+new URLSearchParams({u:canonical})],
    ['x','X','https://twitter.com/intent/tweet?'+new URLSearchParams({text:title,url:canonical})],
    ['telegram','Telegram','https://t.me/share/url?'+new URLSearchParams({url:canonical,text:title})]
  ];
  const reactionButton=(kind,label)=>'<button type="button" data-reaction="'+kind+
    '" aria-pressed="false" disabled>'+engagementIcon(kind)+'<span>'+escape(label)+
    '</span><span class="engagement-count" data-count="'+(kind==='like'?'likes':'dislikes')+'">—</span><span class="reaction-check">'+engagementIcon('check')+'</span></button>';
  return '<section class="article-engagement" aria-labelledby="article-share-heading"'+
    ' data-article-url="'+escape(canonical)+'" data-metrics-path="'+escape(metricsPath)+'" data-article-title="'+escape(title)+'"'+
    ' data-copied="'+escape(labels.linkCopied)+'" data-copy-failed="'+escape(labels.copyFailed)+'">'+
    '<div class="article-share"><h2 id="article-share-heading">'+engagementIcon('share')+'<span>'+escape(labels.shareArticle)+'</span></h2>'+
    '<p class="share-count">'+escape(labels.shareClicks)+' <strong data-count="shares">—</strong></p>'+
    '<div class="share-options">'+shareLinks.map(([service,name,href])=>
      '<a class="share-'+service+'" data-share-link href="'+escape(href)+'" rel="nofollow noreferrer">'+engagementIcon(service)+'<span>'+escape(name)+'</span></a>').join('')+
    '<button type="button" data-copy-link hidden>'+engagementIcon('copy')+'<span>'+escape(labels.copyLink)+'</span></button>'+
    '<button type="button" data-native-share hidden>'+engagementIcon('share')+'<span>'+escape(labels.nativeShare)+'</span></button></div>'+
    '<p role="status" data-share-status></p></div>'+
    '<div class="article-reactions" data-article-reactions><h2 id="article-reaction-heading">'+escape(labels.reactionPrompt)+'</h2>'+
    '<div class="reaction-options" role="group" aria-labelledby="article-reaction-heading">'+
    reactionButton('like',labels.like)+reactionButton('dislike',labels.dislike)+
    '</div><p class="reaction-note" hidden>'+escape(labels.reactionNote)+'</p></div></section>';
}

// Exact legacy filler only. Never discard new or edited guidance by word count.
const stockAdvice = new Set([
  "Allow separate time for interiors and outdoor approaches.",
  "Allow separate time for the archaeological, waterfront and civic parts of your route.",
  "Check current access and allow separate time for indoor stops and the walk between them.",
  "Check current access and keep time for an unhurried walk before or after your interior visit.",
  "Check current visitor access and the specific route from your hotel before setting out.",
  "Check interior access with the operator and leave time for the outdoor route between stops.",
  "Check the exact address, check-in time and cancellation terms before booking.",
  "Check the venue’s current visitor information and map your route from the chosen accommodation.",
  "Choose a base around your first visit and check travel time to landmarks outside the main town.",
  "Choose a hotel with easy access to your first visit.",
  "Choose accommodation around the first neighbourhood and museum visits you plan.",
  "Choose accommodation around the journeys you plan to make from the town.",
  "Choose the places that represent the periods you want to explore, and check access with the specific venue.",
  "Compare the same dates and room type. Check the final total, cancellation deadline and any fees for the services you will use.",
  "Confirm current visitor access and map the journey from your accommodation to the stops in this guide.",
  "Give early archaeological sites and later working districts separate time. Check the admission schedule for each museum.",
  "Give the principal indoor stop its own time and check the operator’s visitor information before setting out.",
  "Plan by period and location. Allow separate time for landmarks outside the central streets.",
  "Use a hotel in town if you plan to visit several sites. Check the distance to your first stop and allow extra travel time for places outside the city.",
  "Use the hotel directory to choose a base near the visits you have planned.",
  "এক সফরে কয়েকটি জায়গা দেখতে চাইলে মূল শহরে হোটেল খুঁজুন। প্রথম গন্তব্যের দূরত্ব এবং শহরের বাইরের জায়গায় যাতায়াতের সময় মিলিয়ে নিন।",
  "এক সময়ের স্থাপনা দেখার পাশাপাশি অন্য সময়ের জাদুঘর বা ঘাটের জন্য সময় রাখুন।",
  "কোন সময়ের ইতিহাস আগে দেখতে চান, সে অনুযায়ী যাত্রাপথ বেছে নিন। আলাদা জায়গায় গেলে যাতায়াতের সময়ও ধরুন।",
  "প্রথম গন্তব্য ও পরের যাত্রার পথ মিলিয়ে হোটেলের অবস্থান দেখুন।",
  "প্রথম গন্তব্য ও যাতায়াতের সময় মিলিয়ে থাকার জায়গা ঠিক করুন।",
  "প্রথম গন্তব্য ও শহরের বাইরের দর্শনীয় স্থানে যাওয়ার সময় মিলিয়ে থাকার জায়গা ঠিক করুন।",
  "প্রথম সফরের যাতায়াত মিলিয়ে জায়গা বেছে নিন।",
  "প্রাচীন স্থাপনা ও পরের শিল্পাঞ্চলের জন্য সময় আলাদা করুন। জাদুঘরের বর্তমান সময়সূচি আগে মিলিয়ে নিন।",
  "যে পাড়া থেকে প্রথম সফর শুরু করবেন, তার সঙ্গে হোটেলের যাতায়াত মিলিয়ে নিন।",
  "সময়কাল ধরে জায়গাগুলো বেছে নিন। একই দিনে সব দেখতে না চাইলে সবচেয়ে আগ্রহের অংশ দিয়ে শুরু করুন।"
]);
function tripCalendar(rows) {
  return '<details class="eu-months" open><summary>Compare all twelve months</summary>'+
    '<table><caption>Typical conditions near the destination</caption><thead><tr><th scope="col">Month</th><th scope="col">Mean °C</th><th scope="col">Precip. mm</th><th scope="col">Light hrs</th></tr></thead><tbody>'+
    rows.map(([month,temp,mm,hours])=>'<tr><th scope="row">'+escape(month.slice(0,3))+'</th><td>'+Number(temp).toFixed(1)+'</td><td>'+Number(mm)+'</td><td style="--day:'+Math.round(hours/24*100)+'%">'+Number(hours).toFixed(1)+'</td></tr>').join('')+
    '</tbody></table><small>NASA POWER, 2001–2025. These are regional means including nights, with precipitation estimated for a whole month. Light is the approximate time the sun’s centre is above a level horizon on the 15th, excluding twilight, refraction and local hills. Check the forecast for your dates.</small></details>';
}

function outingChoices(chapter,guide) {
  if(!chapter.budget || !guide.fieldGuide)return '';
  const stops=guide.fieldGuide.stops;
  const placeQuery=name=>new URL(stops.find(x=>x[0]===name)[2]).searchParams.get('query')||name;
  const options=chapter.budget.map(([name,minutes])=>{
    const params=new URLSearchParams({api:'1',origin:placeQuery(chapter.anchor),destination:placeQuery(name)});
    const duration=(minutes>=60?Math.floor(minutes/60)+' hr ':'')+(minutes%60?minutes%60+' min':'');
    return '<li style="padding:.6rem 0">'+link('https://www.google.com/maps/dir/?'+params,name)+' — '+escape(duration.trim())+'</li>';
  });
  return '<details class="eu-months"><summary>Compare three routes from '+escape(chapter.anchor)+'</summary>'+
    '<small>Both visits combined. Travel and queues excluded. Links open Google Maps.</small><ul>'+options.join('')+'</ul></details>';
}
function visitPlanner(field){
  if(!field.stops?.length || field.stops.length!==field.minutes?.length)return '';
  const rows=field.stops.map(([place],i)=>
    '<label style="display:flex;align-items:center;justify-content:space-between;gap:1em;padding:.5em 0">'+
    '<span>'+escape(place)+'</span><input type="number" min="0" max="1440" step="1" value="'+Number(field.minutes[i])+'" style="width:6em;padding:.45em;font:inherit"></label>').join('');
  return '<details class="eu-months" id="visit-planner" hidden><summary>Plan your day in minutes</summary>'+
    '<p>Change the suggested visit lengths below. Enter 0 to skip a stop. Check opening hours and transfers separately.</p>'+
    rows+'<label>Travel, queues and breaks (minutes) <input type="number" min="0" max="1440" value="0" style="width:6em;padding:.45em;font:inherit"></label>'+
    '<p><strong><output aria-live="polite"></output></strong></p></details>'+
    '<script>('+function(){
      const panel=document.currentScript.previousElementSibling;
      const inputs=Array.from(panel.querySelectorAll('input'));
      const result=panel.querySelector('output');
      function update(){
        if(inputs.some(item=>!item.value || !item.validity.valid)){
          result.textContent='Enter whole minutes from 0 to 1,440 in each box.';
          return;
        }
        const total=inputs.reduce((n,item)=>n+Number(item.value),0);
        result.textContent='Total time: '+Math.floor(total/60)+' hr '+total%60+' min'+(total>1440?' — longer than a day.':'');
      }
      panel.addEventListener('input',update);
      update();
      panel.hidden=false;
    }.toString()+')()</script>';
}

function tripStops(field) {
  return '<ol class="eu-stops">'+field.stops.map(([place,note,url],index)=>
    '<li><h3>'+escape(place)+'</h3><small class="eu-estimate">'+Number(field.minutes[index])+' min'+(index===field.priority?' · First choice for a short visit':'')+'</small>'+(note?'<p>'+escape(note)+'</p>':'')+'<a class="eu-map" href="'+escape(url)+'" aria-label="Find '+escape(place)+' on Google Maps">Find on Google Maps ↗</a></li>').join('')+'</ol>';
}

function heritage(guide, url, names, searchLink, locale='en', localized=null, metricsPath=url) {
  const labels=language[locale];
  const listed = new Set(names);
  const hotels = (guide.hotels || []).filter(hotel=>listed.has(hotel.listing));
  const hotelLinks = guide.city && localized?.hotelsByCity.get(cityPath(guide.region,guide.code,guide.city));
  const sources = new Map();
  for (const [label,url] of [...guide.sources,...hotels.flatMap(hotel=>hotel.sources)]) {
    if (!sources.has(url)) sources.set(url,label);
  }
  const hotelProfiles = hotels.map((hotel,index)=>{
    const original=hotelLinks?.get(hotel.listing);
    const target=original && (localized.byOriginal.get(original)?.get(locale) || original);
    return '<div class="hotel-profile" id="hotel-profile-'+(index+1)+'"><h3>'+escape(hotel.name || hotel.listing)+'</h3><p>'+escape(hotel.story)+'</p>'+
    (target?'<p>'+link(target,labels.hotelHistory)+'</p>':'')+
    (hotel.nearby?'<p>'+escape(hotel.nearby)+'</p>':'')+
    (hotel.stops?.length?'<h4>'+escape(labels.hotelStops)+'</h4><ul class="place-list">'+
      hotel.stops.map(name=>'<li>'+escape(name)+'</li>').join('')+'</ul>':'')+
    (hotel.sources.length?'<details class="chapter-references"><summary>'+escape(labels.readSources)+
      '</summary><ul class="sources">'+hotel.sources.map(([name,url])=>'<li>'+link(url,name)+'</li>').join('')+
      '</ul></details>':'')+'</div>';
  }).join('');
  const cityLabel=guide.heading || guide.city || guide.historyTitle;
  const stockWalk=stockAdvice.has(guide.walk?.text?.trim());
  const stockStay=stockAdvice.has(guide.stay?.text?.trim());
  const parent=guide.parentGuide && (localized?.byOriginal.get(guide.parentGuide)?.get(locale) || guide.parentGuide);
  const walkTitle = stockWalk ? labels.planVisit+' · '+cityLabel : guide.walk?.title || labels.see;
  const cited=new Set();
  const contextual = section=>readingLinks(guide,section,locale,localized,cited);
  let walkText = stockWalk ? '<ul class="place-list">'+[...sources].slice(0,3).map(([href,label])=>'<li>'+link(href,label)+'</li>').join('')+'</ul>'+contextual('walk') : guide.walk && !guide.walk.text ? contextual('walk') : guide.walk ? '<p>'+escape(guide.walk.text)+contextual('walk')+'</p>' :
    (guide.places || []).map(([name,text])=>'<h3>'+escape(name)+'</h3><p>'+escape(text)+'</p>').join('');
  if(guide.walk?.text?.startsWith('Confirm access with the hotel before entering.')){
    walkText='<p>'+escape('Before entering '+cityLabel+', ask the hotel which areas are open to visitors. You can view the entrance from the public street.')+contextual('walk')+'</p>';
  }
  if(guide.walk?.text?.startsWith('বর্তমান প্রবেশব্যবস্থা হোটেলের কাছে')){
    walkText='<p>'+escape(cityLabel+' দেখতে গেলে আগে হোটেল কর্তৃপক্ষের কাছে জেনে নিন কোন অংশে দর্শনার্থীরা যেতে পারেন। প্রবেশপথটি বাইরের রাস্তা থেকেও দেখা যায়।')+contextual('walk')+'</p>';
  }
  let stayTitle=guide.stay?.title || labels.stay;
  let stayText=guide.stay && !stockStay ? '<p>'+escape(guide.stay.text)+contextual('stay')+'</p>' : '';
  if(stockStay){
    if(parent && locale==='en'){
      const city=guide.parentArticle;
      const chapters=city.chapters || [];
      const refs=chapters.map((chapter,i)=>({title:chapter.title,href:parent+'#'+chapterId(chapter,i)}))
        .filter(it=>it.title && !guide.chapters.some(ch=>ch.title===it.title));
      const picks=refs.length>1?[refs[0],refs[refs.length-1]]:refs;
      stayTitle='More in '+(city.heading || city.city || cityLabel);
      stayText='<ul class="place-list">'+picks.map(it=>'<li>'+link(it.href,it.title)+'</li>').join('')+
        '<li>'+link(parent+'#where-to-stay',labels.stay)+'</li></ul>';
      cited.add(parent);
    } else {
      stayTitle=labels.stay;
      const directoryTarget=guide.parentGuide || (guide.city?cityPath(guide.region,guide.code,guide.city):'');
      const directoryLabel=locale==='bn' ? cityLabel+' এলাকার থাকার তালিকা' : 'Browse stays in '+cityLabel;
      stayText=directoryTarget ? '<p>'+link(directoryTarget+'#places-to-stay',directoryLabel)+'</p>':'';
      if(locale==='en' && names.length) stayText='<p>'+link('#places-to-stay',cityLabel+' · '+formatNumber(names.length)+' listed stays')+'</p>';
    }
    const extraStay=contextual('stay');
    if(extraStay) stayText+='<p>'+extraStay+'</p>';
  }
  const storyChapters = guide.chapters || [];
  const shownPhotos=new Set();
  function uniquePhoto(photo,context=false){
    if(!photo?.file || shownPhotos.has(photo.file)) return '';
    const lazy=shownPhotos.size>0;
    shownPhotos.add(photo.file);
    return photograph(photo,labels,lazy,context);
  }
  const openingPhoto=storyChapters.some(ch=>ch.photo?.file && ch.photo.file===guide.photo?.file)
    ? '' : uniquePhoto(guide.photo);
  const bodyText=new Set([guide.summary.trim().replace(/\s+/g,' ').replace(/[.!?]+$/,'').toLowerCase()]);
  function prose(parts) {
    return parts.filter(Boolean).map(text=>{
      const key=text.trim().replace(/\s+/g,' ').replace(/[.!?]+$/,'').toLowerCase();
      if(!key || bodyText.has(key)) return '';
      bodyText.add(key);
      return '<p>'+escape(text)+'</p>';
    }).join('');
  }
  const start=prose(guide.history);
  const chapters = storyChapters.map((chapter,index)=>{
    const id=chapterId(chapter,index);
    const related=contextual('chapter-'+index);
    const references=related;
    const paragraphs=[chapter.text,...(Array.isArray(chapter.more) ? chapter.more : [chapter.more])].filter(Boolean);
    return '<section class="history-feature" id="'+escape(id)+'" aria-labelledby="'+escape(id+'-title')+'">'+
      '<h2 id="'+escape(id+'-title')+'">'+escape(chapter.title)+'</h2>'+
      prose(paragraphs)+outingChoices(chapter,guide)+(chapter.calendar && guide.fieldGuide?tripCalendar(guide.fieldGuide.climate):'')+uniquePhoto(chapter.photo,Boolean(chapter.photo?.context))+
      (chapter.referencePhoto?'<p class="context-link">'+link(chapter.referencePhoto.source,chapter.referencePhoto.caption)+
        ' · '+escape(labels.credit)+' '+escape(chapter.referencePhoto.author)+' · '+
        link(chapter.referencePhoto.licenseUrl,chapter.referencePhoto.license)+'</p>':'')+
      (references?'<footer class="history-feature-links"><p><strong>'+escape(labels.onThisTopic)+'</strong>'+references+'</p></footer>':'')+
      '</section>';
  }).join('');
  const notice = guide.notice ? '<aside class="travel-notice"><h2>'+escape(guide.notice.title)+'</h2><p>'+
    escape(guide.notice.text)+'</p><ul class="sources">'+guide.notice.links.map(([label,url])=>'<li>'+
    link(url,label)+'</li>').join('')+'</ul></aside>' : '';
  const walkBlock='<section id="what-to-see"><h2>'+escape(walkTitle)+'</h2>'+walkText+(guide.fieldGuide?tripStops(guide.fieldGuide)+visitPlanner(guide.fieldGuide):'')+
    (guide.explore?.length?'<h3>'+escape(labels.places)+'</h3><dl class="places-by-area">'+
      guide.explore.map(([area,places])=>'<div><dt>'+escape(area)+'</dt><dd>'+escape(places)+'</dd></div>').join('')+'</dl>':'')+'</section>';
  return '<article class="heritage">'+
    notice+
    (start?'<div class="opening">'+start+'</div>':'')+
    articleNavigation(guide,labels,walkTitle,stayTitle)+openingPhoto+(guide.fieldGuide?walkBlock:'')+chapters+(guide.fieldGuide?'':walkBlock)+
    '<section id="where-to-stay"><h2>'+escape(stayTitle)+'</h2>'+stayText+
    hotelProfiles+(searchLink?'<p class="actions">'+searchLink+'</p>':'')+'</section>'+
    continueReading(guide,locale,localized,cited)+
    '<details class="article-sources" id="article-sources"><summary>'+escape(labels.sources)+'</summary>'+
    '<ul class="sources">'+[...sources].map(([url,label])=>'<li>'+link(url,label)+'</li>').join('')+
    '</ul></details><p class="article-top">'+link('#article-top',labels.backToTop)+'</p>'+
    articleEngagement(guide,url,labels,metricsPath)+'</article>';
}

function historyCards(topics,properties=false) {
  return '<section><h2>'+(properties?'Read the histories of individual hotels':'Explore the history behind the places')+
    '</h2><div class="guide-grid">'+
    [...topics.values()].filter(item=>item.locale==='en' && Boolean(item.listing)===properties).map(({url,guide})=>
      '<article class="guide-card"><h3>'+link(url,guide.heading)+'</h3><p>'+escape(guide.summary)+'</p></article>').join('')+
    '</div></section>';
}

function guideFeature() {
  return '<section><h2>Dagestan heritage guide</h2><p>'+escape(dagestan.summary)+'</p><p>'+
    link(dagestanPath,'Explore Imam Shamil’s Dagestan')+'</p></section>';
}

function localizedHub(locale,articles,query) {
  const labels=language[locale];
  const fold=value=>value.normalize('NFKC').toLocaleLowerCase(locale);
  const words=fold(query).split(/\s+/).filter(Boolean);
  const matches=articles.filter(({guide,aliases})=>{
    const text=fold([guide.heading,guide.city,guide.summary,...aliases].filter(Boolean).join(' '));
    return words.every(word=>text.includes(word));
  });
  const form='<form class="guide-search" action="'+languagePath(locale)+'" role="search">'+
    '<label for="guide-query">'+escape(labels.searchLabel)+'</label><div>'+
    '<input id="guide-query" type="search" name="q" maxlength="100" value="'+escape(query)+'">'+
    '<button>'+escape(labels.searchButton)+'</button></div></form>';
  const cards=matches.length?'<div class="guide-grid">'+matches.map(({guide,url})=>
    '<article class="guide-card"><h2>'+link(url,guide.heading)+'</h2><p>'+escape(guide.summary)+'</p></article>').join('')+
    '</div>':'<p>'+escape(labels.noResults)+'</p>';
  return '<section>'+form+cards+'</section>';
}

function languageLinks(locales) {
  return '<section><h2>Travel guides by language</h2><ul class="place-list">'+[...locales].map(locale=>
    '<li><a href="'+languagePath(locale)+'" lang="'+escape(locale)+'">'+escape(language[locale].name)+'</a></li>').join('')+'</ul></section>';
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

const countryArticles = require('node:fs').existsSync(path.join(__dirname,'country-guides-dec22.json')) ? require('./country-guides-dec22.json') : {};
const revisions = require('./guide-revisions.json');
const createHash = require('node:crypto').createHash;
let verifiedDates;
function revisionDates(featured,localized) {
  if (verifiedDates) return verifiedDates;
  const dates=new Map();
  const verify=(url,guide)=>{
    if(editedArticles.has(guide)){dates.set(url,guide.revised);return;}
    if (revisions[url] && createHash('sha256').update(JSON.stringify(guide)).digest('hex')===revisions[url])
      dates.set(url,/^\d{4}-\d{2}-\d{2}$/.test(guide.revised) ? guide.revised : '2026-12-20');
  };
  for (const g of featured) verify(cityPath(g.region,g.code,g.city),g);
  for (const [url,item] of localized.topicsByPath) verify(url,item.guide);
  for(const [url,g] of Object.entries(countryArticles)) verify(url,g);
  verifiedDates=dates;
  return dates;
}
function sitemap(urls,dates) {
  return '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+
    urls.map(url=>'<url><loc>'+escape(home+url)+'</loc>'+(dates?.has(url)?'<lastmod>'+dates.get(url)+'</lastmod>':'')+'</url>').join('')+'</urlset>';
}

function resolveCity(raw,group,code) {
  let city;
  try { city=decodeURIComponent(raw); } catch { return null; }
  if (code==='NZ' && city==='Hamilton, Illinois' && group.has('Hamilton, Waikato Region')) return 'Hamilton, Waikato Region';
  if (!group.has(city) && /[\r\n]/.test(city))
    city=city.replace(/[\r\n]+/g,'').replace(/ {2,}/g,' ').trim();
  return group.has(city) ? city : null;
}

const regionMaps=new Map();
module.exports = async function hotelGuides(u,res,dir,hotelNames,hotelListingIds) {
  const send=(status,body,type='text/html')=>{
    if (res.sendPublic) return res.sendPublic(status,type+'; charset=utf-8',body);
    res.writeHead(status,{'Content-Type':type+'; charset=utf-8'});
    res.end(body);
  };
  const redirect=location=>{res.writeHead(301,{Location:location});res.end();};
  const missing=()=>send(404,'Destination not found','text/plain');
  try {
    const route=u.pathname.slice(root.length);
    const old=/^([a-z]{2})\/(?:(.+)\.html)?$/.exec(route);
    if (old) {
      const code=old[1].toUpperCase();
      const region=regionByCountry.get(code);
      const group=(await loadCatalogue(dir)).groups.get(code);
      if (!region || !group) return missing();
      const num=Number(u.searchParams.get('page') || 1);
      if (!Number.isSafeInteger(num) || num<1) return missing();
      let target=countryPath(region,code);
      if (old[2]) {
        const city=resolveCity(old[2],group,code);
        if (!city) return missing();
        target=cityPath(region,code,city);
      }
      u.searchParams.delete('page');
      if (num>1) u.searchParams.set('page',String(num));
      return redirect(target+u.search);
    }
    const {countries,groups,byCountryName,guides,featured,localized,alphabetical}=await load(dir);
    const crumb=[['/','Home'],[root,'Hotel destinations']];
    const destinationSitemap = /^sitemap-destinations-([a-z-]+)\.xml$/.exec(route);
    if (destinationSitemap) {
      const region = destinationSitemap[1];
      if (!Object.hasOwn(regions,region)) return missing();
      if (regionMaps.has(region)) return send(200,regionMaps.get(region),'application/xml');
      const ids = await hotelListingIds();
      const urls = [];
      for (const code of regions[region].countries.split(' ')) {
        for (const [city,id] of groups.get(code) || []) {
          if (ids.has(id) && !guides.has(id)) urls.push(cityPath(region,code,city));
        }
      }
      const xml=Buffer.from(sitemap(urls));
      regionMaps.set(region,xml);
      return send(200,xml,'application/xml');
    }
    if (route==='sitemap-guides.xml') {
      const urls = [root,dagestanPath,...Object.keys(regions).map(regionPath),
        ...new Set([...featured.map(g=>countryPath(g.region,g.code)),...Object.keys(countryArticles)]),
        ...featured.map(g=>cityPath(g.region,g.code,g.city)),
        ...[...localized.byLanguage.keys()].map(languagePath),...localized.byPath.keys(),
        historyPath,propertyPath,...localized.topicsByPath.keys()];
      return send(200,sitemap(urls,revisionDates(featured,localized)),'application/xml');
    }
    const fixed=u.pathname.endsWith('/')?u.pathname:u.pathname+'/';
    const historyArticle=localized.topicsByPath.get(fixed);
    if (historyArticle) {
      if (u.pathname!==fixed) return redirect(fixed);
      const {guide,locale,original,url}=historyArticle;
      const labels=language[locale];
      const section=historyArticle.listing?[propertyPath,'Hotel histories']:[historyPath,'History articles'];
      const ancestors=locale==='en'?[...crumb,section]:
        [['/',labels.home],[languagePath(locale),labels.guides]];
      return send(200,page({title:guide.seoTitle,summary:guide.summary,url,crumbs:ancestors,guide,
        locale,region:guide.region,content:heritage(guide,url,[],'',locale,localized,original),variants:localized.byOriginal.get(original)}));
    }
    if (route==='history') return redirect(historyPath);
    if (route==='history/') {
      return send(200,page({title:'Travel history articles',summary:'Explore the stories of historic streets, ports and landmarks around the world, with links to the cities and neighbourhoods they shaped.',
        url:historyPath,crumbs:crumb,content:historyCards(localized.topicsByPath)}));
    }
    if (route==='properties') return redirect(propertyPath);
    if (route==='properties/') {
      return send(200,page({title:'Hotel histories',summary:'Read about the origins, architecture and changing roles of historic hotels, then explore the surrounding neighbourhoods in our city guides.',
        url:propertyPath,crumbs:crumb,content:historyCards(localized.topicsByPath,true)}));
    }
    if (route.startsWith('lang/')) {
      const canonical=u.pathname.endsWith('/')?u.pathname:u.pathname+'/';
      const localizedArticle=localized.byPath.get(canonical);
      if (localizedArticle) {
        if (u.pathname!==canonical) return redirect(canonical);
        const {guide,locale,original}=localizedArticle;
        const labels=language[locale];
        const ancestors=[['/',labels.home],[languagePath(locale),labels.guides]];
        const search=new URLSearchParams({stay:guide.city+' · '+countries[guide.code]});
        const searchLink=guide.city?link('/?'+search+'#hotels',labels.makeSearch):'';
        const cityId=guide.city?groups.get(guide.code).get(guide.city):null;
        const names=cityId===null?[]:await hotelNames(cityId);
        const counterpart=original===dagestanPath?makhachkalaPath:original===makhachkalaPath?dagestanPath:null;
        const counterpartPath=counterpart?localized.byOriginal.get(counterpart)?.get(locale):null;
        const counterpartGuide=localized.byPath.get(counterpartPath)?.guide;
        const followUp=(guide.city && !stockAdvice.has(guide.stay?.text?.trim())?'<p>'+link(original+'#places-to-stay',labels.directory)+'</p>':'')+
          (counterpartGuide?'<p>'+link(counterpartPath,counterpartGuide.heading)+'</p>':'');
        const content=heritage(guide,canonical,names,searchLink,locale,localized,original)+(followUp?'<section>'+followUp+'</section>':'');
        return send(200,page({title:guide.seoTitle,summary:guide.summary,url:canonical,crumbs:ancestors,
          guide,region:guide.region,content,locale,variants:localized.byOriginal.get(original)}));
      }
      const hub=/^lang\/([a-z-]+)\/?$/.exec(route);
      const locale=hub?.[1];
      const articles=localized.byLanguage.get(locale);
      if (!articles) return missing();
      if (u.pathname!==canonical) return redirect(canonical+u.search);
      const labels=language[locale];
      const query=(u.searchParams.get('q') || '').trim().slice(0,100);
      return send(200,page({title:labels.hubTitle,summary:labels.hubSummary,url:canonical,
        crumbs:[['/',labels.home]],content:localizedHub(locale,articles,query),locale,index:!query}));
    }
    if (route==='dagestan') return redirect(dagestanPath);
    if (route==='dagestan/') {
      const cityGuide = link(cityPath(regionByCountry.get('RU'),'RU','Makhachkala'),'Read the Makhachkala museum and hotel guide');
      return send(200,page({title:dagestan.seoTitle,summary:dagestan.summary,url:dagestanPath,crumbs:crumb,
        guide:dagestan,region:'europe',content:heritage(dagestan,dagestanPath,[],cityGuide,'en',localized),variants:localized.byOriginal.get(dagestanPath)}));
    }
    const legacySitemap=/^sitemap-([a-z]{2})\.xml$/.exec(route);
    if (legacySitemap) {
      const code=legacySitemap[1].toUpperCase();
      const region=regionByCountry.get(code);
      if (!region || !groups.has(code)) return missing();
      const matches=guidesIn(featured,g=>g.code===code);
      const urls=(matches.length || countryArticles[countryPath(region,code)])?[countryPath(region,code),...matches.map(g=>cityPath(region,code,g.city))]:[];
      if (code==='RU') urls.push(dagestanPath);
      return send(200,sitemap(urls),'application/xml');
    }
    if (!route) {
      return send(200,page({title:headline,summary:'Explore city histories and heritage hotels worldwide. Find walking routes, local landmarks and places to stay by region or country.',url:root,
        crumbs:crumb.slice(0,1),content:languageLinks(localized.byLanguage.keys())+guideFeature()+
        '<section><h2>'+link(historyPath,'Travel history articles')+'</h2><p>'+link(propertyPath,'Hotel histories')+
        '</p></section>'+guideCards(featured)+'<section><h2>Browse hotel listings by region</h2><div class="region-grid">'+Object.entries(regions).map(([key,r])=>{
          const count=r.countries.split(' ').reduce((sum,code)=>sum+(groups.get(code)?.size || 0),0);
          return '<a class="region-card '+key+'" href="'+regionPath(key)+'"><strong>'+escape(r.name)+'</strong><span>'+formatNumber(count)+' destinations</span></a>';
        }).join('')+'</div></section>'}));
    }
    // Some legacy city names contain literal slashes. Only accept a city
    // present in the country directory, then encode its full name as one segment.
    const match=/^([a-z-]+)\/(?:([a-z]{2})\/(?:(.+)\.html)?)?$/.exec(route);
    const code=(match?.[2])?.toUpperCase();
    const region=match?.[1];
    if (!region || !Object.hasOwn(regions,region) || (code && regionByCountry.get(code)!==region)) return missing();
    const regionName=regions[region].name;
    if (!code) {
      const codes=regions[region].countries.split(' ').filter(code=>groups.has(code)).sort(byCountryName);
      const regional=guidesIn(featured,g=>g.region===region);
      const regionMenu=menu(codes.map(c=>link(countryPath(region,c),countries[c])+' <span class="count">'+formatNumber(groups.get(c).size)+'</span>'));
      return send(200,page({title:regionName+' hotel destinations',summary:'Browse '+regionName+' by country or territory, explore local history and find places to stay. Start with '+codes.slice(0,3).map(c=>countries[c]).join(', ')+'.',url:regionPath(region),
        crumbs:crumb,region,content:(regional.length?guideCards(regional):'')+'<section><h2>Countries and territories</h2>'+regionMenu+'</section>'}));
    }
    const rawCity=match?.[3];
    const num=Number(u.searchParams.get('page') || 1);
    const group=groups.get(code);
    if (!group || !Number.isSafeInteger(num) || num<1) return missing();
    function redirectToGuide(target) {
      const params = new URLSearchParams(u.search);
      params.delete('page');
      if (num > 1) params.set('page', String(num));
      const query = params.toString();
      return redirect(target + (query ? '?' + query : ''));
    }
    const country=countries[code];
    const {ordered,positions}=alphabetical.get(code);
    const countryUrl=countryPath(region,code);
    crumb.push([regionPath(region),regionName]);
    let title,summary,url,items,count,intro='',content='',afterDirectory='',index,articleGuide=null;
    let directoryEnd='</section>', directoryStart='';
    if (rawCity) {
      const city=resolveCity(rawCity,group,code);
      if (!city) return missing();
      url=cityPath(region,code,city);
      if (u.pathname !== url) return redirectToGuide(url);
      const id=group.get(city);
      const names=await hotelNames(id);
      const guide=guides.get(id);
      const heading=guide?.heading || city;
      articleGuide=num===1 ? guide : null;
      title=articleGuide?.fieldGuide ? articleGuide.seoTitle : articleGuide ? heading+' Heritage Guide — '+(guide.focus || 'Historic Sights and Hotels') : 'Places to stay in '+heading+', '+country;
      count=names.length;
      const place=city+', '+country;
      const range=names.slice((num-1)*pageSize,num*pageSize);
      const sample=range.find(x=>x.length>=4 && x.length<=34 && !/[<>]/.test(x));
      const introText=num===1 ? 'Explore '+formatNumber(count)+(count===1?' accommodation listing':' places to stay')+' in '+place : 'Browse stays in '+place+' on page '+num;
      const example=sample?', including '+sample:'';
      const full=introText+example+'. Check your travel dates in the hotel search to compare available offers.';
      const concise=introText+'. Search by date to compare hotel offers and check availability for your trip.';
      summary=articleGuide ? guide.summary : (full.length<=160 ? full : concise.length<=160 ? concise : introText+'. Check dates and offers in the hotel search.');
      if (!articleGuide && count===1 && names[0].trim()) {
        const single=names[0]+' is the only property listed in our '+place+' directory. Select it to check offers for your dates.';
        if (single.length<=165) summary=single;
      }
      const pos=positions.get(city);
      const neighbours=[ordered[pos-1],ordered[pos+1]].filter(Boolean);
      const back=paged(countryUrl,1+Math.floor(pos/pageSize));
      const az='<nav class="tf-neighbours" aria-label="Destination directory">'+link(back,country+' A–Z')+
        neighbours.map(n=>link(cityPath(region,code,n),n)).join('')+'</nav>';
      crumb.push([countryUrl,country]);
      // Use a form so individual selections do not generate crawlable search URLs.
      directoryStart='<form class="tf-stay-picker" method="get" action="/#hotels">'+
        '<input type="hidden" name="stay" value="'+escape(city+' · '+country)+'">';
      items=range.map(name=>'<button type="submit" name="property" value="'+escape(name)+'">'+escape(name)+'</button>');
      const search=new URLSearchParams({stay:city+' · '+country});
      const searchLink=link('/?'+search+'#hotels','Search hotels in '+heading);
      if (articleGuide) {
        content=heritage(articleGuide,url,names,searchLink,'en',localized)+
          '<details id="places-to-stay" class="hotel-directory"><summary>Browse all '+formatNumber(count)+
          ' listed places to stay in '+escape(heading)+'</summary>';
        directoryEnd='</details>';
        afterDirectory=(code==='RU' && city==='Makhachkala'?guideFeature():'')+
          (articleGuide.editorialLinks?.some(item=>item.url.startsWith(root))?'':relatedGuides(featured,articleGuide));
      } else {
        intro='<p class="actions">'+searchLink+'</p>';
        if (code==='US' && city==='Santa Rosa, Florida' && num===1)
          intro+='<p>Looking for Santa Rosa in Sonoma County? '+link(cityPath(region,code,'Santa Rosa, California'),'Read the Santa Rosa, California guide')+'</p>';
        if (guide) intro+='<p class="back-to-guide">'+link(url,'Read the '+heading+' heritage guide')+'</p>';
        content='<section id="places-to-stay"><h2>Tourflight hotel directory</h2>';
      }
      directoryEnd='</form>'+directoryEnd;
      if (num===1) {
        const note=tripNotes.get(url);
        if (note) {
          const [,question,answer,source,label]=note;
          content='<section class="tf-trip-note"><h2>'+escape(question)+'</h2><p>'+escape(answer)+'</p><p>'+link(source,label)+'</p></section>'+content;
          if (!articleGuide) {
            title=note[0];
            summary='Compare '+formatNumber(count)+' listings in '+city+'. '+question+' Select a property to check offers for your dates.';
          }
        }
        const arrivals=inboundRoutes.get(url);
        if (arrivals?.length) {
          const options=menu(arrivals.map(([path,label])=>link(path,label)));
          afterDirectory+='<section><h2>Flight guides for '+escape(heading)+'</h2>'+
            (arrivals.length>6?'<details><summary>Browse '+arrivals.length+' routes</summary>'+options+'</details>':options)+'</section>';
        }
      }
      afterDirectory+=az;
      content+='<p class="directory-note">Select a property to open hotel search, then enter your dates to check availability.</p>';
      index=count>0 && num===1;
    } else {
      url=countryUrl;
      if (u.pathname !== url) return redirectToGuide(url);
      title='Hotel destinations in '+country;
      count=group.size;
      const countryGuides=guidesIn(featured,g=>g.code===code);
      const first=ordered[(num-1)*pageSize],last=ordered[Math.min(num*pageSize,ordered.length)-1];
      summary='Find places to stay in '+country+'. Browse '+formatNumber(count)+(count===1?' destination':' destinations')+
        (count>pageSize?' from '+first+' to '+last+' on this page':' in the hotel directory')+'. Select a city to explore accommodation and search by date.';
      if(summary.length>160)summary='Browse the '+country+' hotel directory, page '+num+' of '+Math.ceil(count/pageSize)+'. Select a destination to view listed stays and search by travel dates.';
      items=ordered.slice((num-1)*pageSize,num*pageSize).map(n=>link(cityPath(region,code,n),n));
      content=(num===1 && code==='RU'?guideFeature():'')+
        (num===1 && countryGuides.length?guideCards(countryGuides):'')+'<section><h2>Destinations A–Z</h2>';
      index=Boolean(countryGuides.length) && num===1;
      if (num===1 && Object.hasOwn(countryArticles,url)) {
        articleGuide=countryArticles[url];
        title=articleGuide.seoTitle;
        summary=articleGuide.summary;
        index=true;
        intro='<p class="actions">'+link('#destinations-az','Browse '+country+' destinations')+'</p>';
        content=heritage(articleGuide,url,[],'','en',localized)+content.replace('<section><h2>Destinations A–Z','<section id="destinations-az"><h2>Destinations A–Z');
      }
    }
    const pages=Math.ceil(count/pageSize);
    if (num>pages) return missing();
    const canonical=paged(url,num);
    if (u.pathname!==url || (u.searchParams.has('page') &&
        (num===1 || u.searchParams.getAll('page').length!==1 || u.searchParams.get('page')!==String(num)))) return redirect(canonical);
    if (num>1) title+=' · Page '+num;
    return send(200,page({title,summary,url:canonical,crumbs:crumb,region,intro,index,guide:articleGuide,code,engagementPath:rawCity?url:null,
      variants:articleGuide?localized.byOriginal.get(url):null,
      content:content+directoryStart+menu(items)+pagination(url,num,pages,rawCity?null:ordered)+directoryEnd+afterDirectory+
        (rawCity && !articleGuide ? articleEngagement(null,canonical,language.en,url,title) : '')}));
  } catch (error) {
    console.error('Hotel directory page failed',JSON.stringify({path:u.pathname,code:error.code || '',message:error.message}));
    if (res.headersSent) {
      if (!res.writableEnded) res.destroy();
      return;
    }
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Retry-After','60');
    send(503,'Directory temporarily unavailable','text/plain');
  }
};

module.exports.hasMetricsPage = async function hasMetricsPage(route, dir, hotelNames) {
  if (Object.hasOwn(countryArticles,route)) return true;
  const { groups, localized } = await load(dir);
  if (route === dagestanPath || localized.topicsByPath.get(route)?.original === route) return true;
  const match = /^\/hotels\/([a-z-]+)\/([a-z]{2})\/([^/]+)\.html$/.exec(route);
  if (!match) return false;
  const [, region, country, name] = match;
  let city;
  try { city = decodeURIComponent(name); } catch { return false; }
  const code = country.toUpperCase();
  if (regionByCountry.get(code) !== region || cityPath(region,code,city) !== route) return false;
  const id = groups.get(code)?.get(city);
  return id !== undefined && (await hotelNames(id)).length > 0;
};

module.exports.articleHeader = articleHeader;
module.exports.flightExtras = function flightExtras(body, route) {
  if (body.includes('data-article-reactions')) return body;
  const title = body.match(/<h1>([^<]+)<\/h1>/)?.[1];
  if (!title || !body.includes('</main>')) return body;
  return body.replace('</head>', engagementAssets+'</head>')
    .replace('</main>', articleLanguageMenu({},route,'en',null)+
      articleEngagement(null,route,language.en,route,title.replaceAll('&amp;','&'))+'</main>');
};
