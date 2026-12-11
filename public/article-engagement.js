'use strict';

for (const panel of document.querySelectorAll('[data-article-url]')) {
  const { articleUrl, articleTitle, copied, copyFailed } = panel.dataset;
  const status = panel.querySelector('[data-share-status]');
  const copy = panel.querySelector('[data-copy-link]');
  const share = panel.querySelector('[data-native-share]');

  if (navigator.clipboard?.writeText) {
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(articleUrl);
        status.textContent = copied;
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
          await navigator.share(payload);
        } catch {
          // The direct sharing links are available if system sharing is cancelled.
        }
      });
    }
  }

  const reactions = panel.querySelector('[data-article-reactions]');
  const buttons = reactions.querySelectorAll('[data-reaction]');
  const storageKey = 'tourflight:article-reaction:' + articleUrl;
  const note = reactions.querySelector('.reaction-note');
  let choice = null;
  let storageAvailable = true;

  try {
    choice = localStorage.getItem(storageKey);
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
  });
}
