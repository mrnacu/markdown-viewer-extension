(function () {
  if (window.__mdViewerActive) return;
  window.__mdViewerActive = true;

  const pre = document.querySelector('pre');
  const raw = pre ? pre.innerText : document.body ? document.body.innerText : '';

  if (!raw.trim()) return;

  const origin = window.location.href;
  const storageKey = 'mdv_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);

  chrome.storage.local.set({ [storageKey]: { raw, origin } }, () => {
    const rendererUrl = chrome.runtime.getURL('renderer.html') +
      '?key=' + encodeURIComponent(storageKey);
    window.location.replace(rendererUrl);
  });
})();
