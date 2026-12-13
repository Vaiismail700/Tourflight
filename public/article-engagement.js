'use strict';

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
