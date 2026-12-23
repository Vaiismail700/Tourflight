(function () {
  'use strict';

  let delay=2000;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const apiBase = (window.TF_CONFIG?.API_BASE_URL || '').replace(/\/+$/, '');

  function mount(element, ads) {
    if (!element || !ads.length) return;
    element.replaceChildren();
    let current = 0;
    let timer;
    let hovering = false;

    const link = document.createElement('a');
    link.className = 'ad-banner';
    link.target = '_blank';
    link.rel = 'sponsored noopener noreferrer';

    const image = document.createElement('img');
    image.className = 'adimg';
    image.alt = '';
    link.append(image);
    const label = document.createElement('span');
    label.className = 'sponsor-label';
    const translateLabel = () => {
      label.textContent = ({ar:'إعلان ممول',es:'Patrocinado',hi:'प्रायोजित'})[document.documentElement.lang] || 'Sponsored';
    };
    translateLabel();
    document.addEventListener('hotel-language-change', translateLabel);
    element.append(label, link);

    const controls = ads.length > 1 ? document.createElement('div') : null;
    const buttons = ads.map((ad, index) => {
      if (!controls) return null;
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', 'Show sponsor ' + (index + 1));
      button.addEventListener('click', () => show(index));
      controls.append(button);
      return button;
    });
    if (controls) {
      controls.className = 'addots';
      element.append(controls);
    }

    function show(index) {
      current = index;
      const ad = ads[index];
      link.href = ad.url;
      link.setAttribute('aria-label', ad.name);
      image.alt = ad.name;
      image.src = ad.image;
      buttons.forEach((button, position) => {
        if (button) button.setAttribute('aria-pressed', String(position === index));
      });
    }

    function updateRotation() {
      clearInterval(timer);
      if (controls && !reduceMotion && !hovering && !element.contains(document.activeElement)) {
        timer = setInterval(() => show((current + 1) % ads.length), delay);
      }
    }

    element.addEventListener('mouseenter', () => { hovering = true; updateRotation(); });
    element.addEventListener('mouseleave', () => { hovering = false; updateRotation(); });
    element.addEventListener('focusin', updateRotation);
    element.addEventListener('focusout', () => setTimeout(updateRotation, 0));
    link.addEventListener('click', () => {
      if (!window.tfConsent?.get().ads) return;
      navigator.sendBeacon?.(apiBase + '/adclick?id=' + encodeURIComponent(ads[current].id));
    });
    show(0);
    updateRotation();
  }

  fetch('/api/sponsor-banners',{cache:'no-store'})
    .then(r=>{if(!r.ok)throw Error();return r.json()})
    .then(({ads,seconds})=>{
      delay=seconds*1000;
      for(const group of ['top','left','right']){
        const target=document.getElementById(group==='top'?'ad':'ad-'+group+'-1');
        mount(target,ads.filter(a=>a.group===group));
      }
    }).catch(()=>{});
})();
