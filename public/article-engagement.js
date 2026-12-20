'use strict';
(function articleTheme(){
  const bar = document.querySelector('.tf-article-header .tf-horizon');
  if (!bar || bar.querySelector('.tf-mode')) return;
  const root = document.documentElement;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'tf-mode notranslate';
  button.setAttribute('role','switch');
  button.setAttribute('aria-label',({bn:'নাইট মোড',ar:'الوضع الليلي',hi:'नाइट मोड'})[root.lang] || 'Night mode');
  button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.3A9 9 0 0 1 9.7 3.5a9 9 0 1 0 10.8 10.8Z"/></svg>';
function setupLocalTheme() {
  const root = document.documentElement;
  const key = 'tf-theme-period';
  let memory, timer, render, temporary = false;
  function refresh(toggle) {
    const now = new Date(), h = now.getHours();
    const day = h >= 6 && h < 18;
    const next = new Date(now);
    next.setHours(h < 6 ? 6 : day ? 18 : 30, 0, 0, 0);
    const period = String(next.getTime());
    let value = memory;
    if (!temporary) { try { value = localStorage.getItem(key); } catch (_) {} }
    if (toggle === true) {
      value = root.dataset.theme === 'dark' ? 'light' : 'dark';
      memory = period + ':' + value;
      try { localStorage.setItem(key, memory); temporary = false; } catch (_) { temporary = true; }
      value = memory;
    }
    const mode = value === period + ':dark' ? 'dark' :
      value === period + ':light' ? 'light' : day ? 'light' : 'dark';
    if (root.dataset.theme !== mode) root.dataset.theme = mode;
    if (render) render(mode === 'dark');
    clearTimeout(timer);
    timer = setTimeout(refresh, Math.max(1, Math.min(60000, next - now)));
  }
  refresh();
  window.addEventListener('storage', e=>{if (!e.key || e.key === key) refresh();});
  document.addEventListener('visibilitychange', ()=>{if (!document.hidden) refresh();});
  window.addEventListener('pageshow', refresh);
  return function bind(button, paint){
    render = paint;
    button.addEventListener('click', ()=>refresh(true));
    refresh();
  };
}
  bar.append(button);
  setupLocalTheme()(button, dark=>{
    button.setAttribute('aria-checked', String(dark));
    button.title = root.lang === 'bn' ? (dark?'লাইট মোড চালু করুন':'নাইট মোড চালু করুন') :
      (dark?'Switch to light mode':'Switch to night mode');
  });
})();


for (const panel of document.querySelectorAll('[data-article-url]')) {
  const { articleUrl, articleTitle, copied, copyFailed, metricsPath } = panel.dataset;
  const status = panel.querySelector('[data-share-status]');
  const copy = panel.querySelector('[data-copy-link]');
  const share = panel.querySelector('[data-native-share]');

  const endpoint = '/api/article-metrics?' + new URLSearchParams({ article: metricsPath });
  const locale = document.documentElement.lang || 'en';
  let requested = 0;
  let displayed = 0;
  async function loadCounts(action) {
    const version = ++requested;
    try {
      const response = await fetch(endpoint, action ? {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(action), keepalive: true
      } : {});
      if (!response.ok) return;
      const counts = await response.json();
      if (version < displayed) return;
      displayed = version;
      for (const item of panel.querySelectorAll('[data-count]')) {
        const total = counts[item.dataset.count];
        if (Number.isSafeInteger(total) && total >= 0) item.textContent = total.toLocaleString(locale);
      }
    } catch {
      // Sharing can still proceed if counters are temporarily unavailable.
    }
  }

  const recordShare = () => loadCounts({ kind: 'share' });
  loadCounts();
  for (const link of panel.querySelectorAll('[data-share-link]')) {
    link.addEventListener('click', recordShare);
    link.addEventListener('auxclick', event => { if (event.button === 1) recordShare(); });
  }

  if (navigator.clipboard?.writeText) {
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(articleUrl);
        status.textContent = copied;
        recordShare();
      } catch {
        status.textContent = copyFailed;
      }
    });
  }

  if (navigator.share) {
    const payload = { title: articleTitle, url: articleUrl };
    if (!navigator.canShare || navigator.canShare(payload)) {
      share.hidden = false;
      share.addEventListener('click', async () => {
        try {
          recordShare();
          await navigator.share(payload);
        } catch {
          // The direct sharing links are available if system sharing is cancelled.
        }
      });
    }
  }

  const reactions = panel.querySelector('[data-article-reactions]');
  const buttons = reactions.querySelectorAll('[data-reaction]');
  const storageKey = 'tourflight:article-vote:' + metricsPath;
  const note = reactions.querySelector('.reaction-note');
  let choice = null;
  let voter;
  let voteRequest = Promise.resolve();
  let storageAvailable = true;

  try {
    choice = localStorage.getItem(storageKey);
    voter = localStorage.getItem('tourflight:voter');
    if (!voter && globalThis.crypto?.randomUUID) {
      voter = crypto.randomUUID();
      localStorage.setItem('tourflight:voter', voter);
    }
  } catch {
    storageAvailable = false;
  }

  function displayReaction() {
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.reaction === choice));
    }
  }

  displayReaction();
  note.hidden = !storageAvailable || !choice;
  for (const button of buttons) button.disabled = false;
  reactions.addEventListener('click', event => {
    const button = event.target.closest('[data-reaction]');
    if (!button) return;
    const next = button.dataset.reaction === choice ? null : button.dataset.reaction;
    try {
      if (storageAvailable) {
        if (next) localStorage.setItem(storageKey, next);
        else localStorage.removeItem(storageKey);
      }
    } catch {
      storageAvailable = false;
    }
    note.hidden = !storageAvailable || !next;
    choice = next;
    displayReaction();
    if (voter) voteRequest = voteRequest.then(() => loadCounts({ kind: 'vote', voter, vote: next }));
  });
}
