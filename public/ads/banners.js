(function () {
  'use strict';

  const folder = new URL('./', document.currentScript.src);
  const slotNames = ['top-1', 'top-2', 'left-1', 'left-2', 'right-1', 'right-2'];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const apiBase = (window.TF_CONFIG?.API_BASE_URL || '').replace(/\/+$/, '');

  function parseLinks(text) {
    const links = new Map();
    for (const line of text.split(/\r?\n/)) {
      const match = line.match(/^\s*(top-[12]|left-[12]|right-[12])\s*=\s*(.*?)\s*$/);
      if (!match) continue;
      try {
        const url = new URL(match[2]);
        if (url.protocol === 'https:' && !url.username && !url.password) {
          links.set(match[1], url.href);
        }
      } catch {}
    }
    return links;
  }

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
      link.setAttribute('aria-label', 'Open sponsor website (' + ad.slot + ')');
      image.src = new URL(ad.slot + '.jpg', folder).href;
      buttons.forEach((button, position) => {
        if (button) button.setAttribute('aria-pressed', String(position === index));
      });
    }

    function updateRotation() {
      clearInterval(timer);
      if (controls && !reduceMotion && !hovering && !element.contains(document.activeElement)) {
        timer = setInterval(() => show((current + 1) % ads.length), 2000);
      }
    }

    element.addEventListener('mouseenter', () => { hovering = true; updateRotation(); });
    element.addEventListener('mouseleave', () => { hovering = false; updateRotation(); });
    element.addEventListener('focusin', updateRotation);
    element.addEventListener('focusout', () => setTimeout(updateRotation, 0));
    link.addEventListener('click', () => {
      if (!window.tfConsent?.get().ads) return;
      navigator.sendBeacon?.(apiBase + '/adclick?id=' + encodeURIComponent(ads[current].slot));
    });
    show(0);
    updateRotation();
  }

  fetch(new URL('links.txt', folder), {cache: 'no-cache'})
    .then(response => response.ok ? response.text() : '')
    .then(text => {
      const links = parseLinks(text);
      const ads = slotNames.filter(slot => links.has(slot)).map(slot => ({slot, url: links.get(slot)}));
      mount(document.getElementById('ad'), ads.filter(ad => ad.slot.startsWith('top-')));
      for (const side of ['left', 'right']) {
        mount(document.getElementById('ad-' + side + '-1'), ads.filter(ad => ad.slot.startsWith(side + '-')));
      }
    }).catch(() => {});
})();
