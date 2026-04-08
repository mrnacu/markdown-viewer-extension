/* Markdown Viewer — renderer */

(function () {
  'use strict';

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function stripHtml(s) {
    return s.replace(/<[^>]+>/g, '');
  }

  const slugSeen = Object.create(null);

  function slugify(s) {
    const base = s
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'heading';
    if (slugSeen[base] === undefined) {
      slugSeen[base] = 0;
      return base;
    }
    slugSeen[base]++;
    return base + '-' + slugSeen[base];
  }

  function showToast(msg) {
    const t = document.getElementById('copy-toast');
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 1800);
  }

  const PURIFY_MARKDOWN = {
    ALLOWED_TAGS: ['h1','h2','h3','h4','h5','h6','p','br','hr','blockquote',
                   'ul','ol','li','dl','dt','dd','table','thead','tbody','tr','th','td',
                   'pre','code','span','div','a','img','strong','em','del','s','sup','sub',
                   'details','summary','figure','figcaption','mark','kbd','abbr','cite',
                   'input','button',
                   'svg','path','circle','ellipse','rect','line','polyline','polygon',
                   'g','text','tspan','defs','marker','use'],
    ALLOWED_ATTR: ['href','src','alt','title','class','id','data-mermaid-src','data-copy-btn',
                   'checked','disabled','type',
                   'width','height','viewBox','viewbox','fill','stroke','stroke-width',
                   'stroke-linecap','stroke-linejoin','d','cx','cy','r','rx','ry',
                   'x','y','x1','y1','x2','y2','points','transform','marker-end',
                   'marker-start','refX','refY','markerWidth','markerHeight','orient',
                   'text-anchor','dominant-baseline','font-size','font-family','opacity',
                   'xmlns','role','aria-label','aria-hidden','colspan','rowspan'],
    FORBID_TAGS: ['script','iframe','object','embed','form','textarea','select'],
    FORBID_ATTR: ['onerror','onload','onclick','onmouseover','onfocus','onblur',
                  'onchange','onsubmit','onreset','onkeydown','onkeyup','onkeypress',
                  'onmousedown','onmouseup','onmousemove','onmouseout','onmouseenter',
                  'onmouseleave','oncontextmenu','ondblclick','ontoggle',
                  'onanimationend','ontransitionend','onwheel','onscroll',
                  'onresize','onunload','onbeforeunload'],
    ALLOWED_URI_REGEXP: /^(?:(?:https?|ftp|file|mailto|tel):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i,
    FORCE_BODY: false,
  };

  function sanitizeMarkdown(html) {
    return DOMPurify.sanitize(html, PURIFY_MARKDOWN);
  }

  let mermaidPassId = 0;

  async function renderMermaidDiagrams(dark) {
    const wrappers = Array.from(document.querySelectorAll('.mermaid-wrapper'));
    if (!wrappers.length) return;

    if (typeof mermaid === 'undefined' || !mermaid) {
      console.error('mermaid global missing — typeof =', typeof mermaid);
      wrappers.forEach(w => {
        w.innerHTML = `<div class="mermaid-error"><strong>⚠ Mermaid library failed to load</strong></div>`;
      });
      return;
    }

    try {
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        theme: dark ? 'dark' : 'default',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        fontSize: 14,
        flowchart: { curve: 'basis', padding: 16 },
        sequence: { actorMargin: 50 },
        er: { diagramPadding: 20 },
      });
    } catch (e) {
      console.error('mermaid.initialize failed:', e);
    }

    mermaidPassId++;

    for (let i = 0; i < wrappers.length; i++) {
      const wrapper = wrappers[i];
      let src = wrapper.dataset.mermaidSource;
      if (!src) {
        const stash = wrapper.querySelector(':scope > code.mermaid-source-stash');
        if (stash) src = stash.textContent;
      }
      if (!src) {
        console.warn('mermaid wrapper', i, 'has no source', wrapper);
        continue;
      }
      wrapper.dataset.mermaidSource = src;

      const renderId = `mdv-mmd-${mermaidPassId}-${i}`;
      const stale = document.getElementById(renderId);
      if (stale) stale.remove();

      try {
        const result = await mermaid.render(renderId, src);
        const svg = result && result.svg;
        if (!svg) throw new Error('mermaid.render returned no svg');

        const tmp = document.createElement('div');
        tmp.innerHTML = svg;
        tmp.querySelectorAll('script').forEach(n => n.remove());
        tmp.querySelectorAll('*').forEach(el => {
          for (const attr of Array.from(el.attributes)) {
            if (/^on/i.test(attr.name)) el.removeAttribute(attr.name);
          }
        });
        wrapper.replaceChildren(...tmp.childNodes);

        const leftover = document.getElementById(renderId);
        if (leftover && leftover.parentNode === document.body) leftover.remove();
      } catch (err) {
        console.error('mermaid render failed for diagram', i, err);
        const msg = err && err.message ? err.message : String(err);
        wrapper.innerHTML =
          `<div class="mermaid-error"><strong>⚠ Mermaid render error</strong>\n\n${escapeHtml(msg)}\n\n<em>Source:</em>\n${escapeHtml(src)}</div>`;
      }
    }
  }

  const root = document.documentElement;
  let darkMode = false;

  function applyTheme(dark, rerenderMermaid = true) {
    root.dataset.theme = dark ? 'dark' : 'light';
    document.getElementById('hljs-theme-light').disabled = dark;
    document.getElementById('hljs-theme-dark').disabled = !dark;
    try { localStorage.setItem('md-viewer-theme', dark ? 'dark' : 'light'); } catch (_) {}
    if (rerenderMermaid) renderMermaidDiagrams(dark);
  }

  document.getElementById('btn-theme').addEventListener('click', () => {
    darkMode = !darkMode;
    applyTheme(darkMode, true);
  });

  function configureMarked() {
    const renderer = new marked.Renderer();

    renderer.code = function (code, infostring, _escaped) {
      const lang = (infostring || '').toLowerCase().trim().split(/\s/)[0];

      if (lang === 'mermaid') {
        const wrapperId = 'mw-' + Math.random().toString(36).slice(2, 9);
        return `<div class="mermaid-wrapper" id="${wrapperId}"><code class="mermaid-source-stash">${escapeHtml(code)}</code></div>`;
      }

      let highlighted = '';
      let detectedLang = lang;
      try {
        if (lang && hljs.getLanguage(lang)) {
          highlighted = hljs.highlight(code, { language: lang, ignoreIllegals: true }).value;
        } else {
          const result = hljs.highlightAuto(code);
          highlighted = result.value;
          detectedLang = result.language || '';
        }
      } catch (_) {
        highlighted = escapeHtml(code);
        detectedLang = '';
      }

      const badge = detectedLang
        ? `<span class="code-lang-badge">${escapeHtml(detectedLang)}</span>` : '';

      return `<pre>${badge}<code class="hljs language-${escapeHtml(detectedLang)}">${highlighted}</code><button class="code-copy-btn" data-copy-btn>Copy</button></pre>`;
    };

    renderer.heading = function (text, level, raw) {
      const id = slugify(stripHtml(raw || text));
      return `<h${level} id="${id}">${text}</h${level}>\n`;
    };

    renderer.link = function (href, title, text) {
      if (!href) return text || '';
      const cleanHref = href.replace(/[\x00-\x20]/g, '');
      if (/^(javascript|vbscript|data):/i.test(cleanHref)) {
        return `<span class="blocked-link" title="Link blocked: unsafe URI scheme">${escapeHtml(text || href)}</span>`;
      }
      const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';
      return `<a href="${escapeHtml(cleanHref)}"${titleAttr}>${text}</a>`;
    };

    marked.setOptions({ renderer, gfm: true, breaks: false, pedantic: false });
  }

  function buildTOC(article) {
    const headings = article.querySelectorAll('h1, h2, h3, h4, h5, h6');
    const tocEl = document.getElementById('toc-content');
    tocEl.innerHTML = '';

    if (headings.length < 2) {
      document.getElementById('toc-panel').classList.add('hidden');
      document.getElementById('btn-toc').style.display = 'none';
      return;
    }

    headings.forEach(h => {
      const level = parseInt(h.tagName[1], 10);
      const a = document.createElement('a');
      a.className = `toc-item toc-h${level}`;
      a.href = '#' + h.id;
      a.textContent = h.textContent;
      a.addEventListener('click', e => {
        e.preventDefault();
        h.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      tocEl.appendChild(a);
    });

    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          const id = entry.target.id;
          tocEl.querySelectorAll('a').forEach(a => a.classList.remove('active'));
          const active = tocEl.querySelector(`a[href="#${CSS.escape(id)}"]`);
          if (active) {
            active.classList.add('active');
            active.scrollIntoView({ block: 'nearest' });
          }
        });
      },
      { root: document.getElementById('content-area'), rootMargin: '-10% 0px -80% 0px', threshold: 0 }
    );
    headings.forEach(h => observer.observe(h));
  }

  function wireCodeCopyButtons(article) {
    article.addEventListener('click', e => {
      const btn = e.target.closest('[data-copy-btn]');
      if (!btn) return;
      const pre = btn.closest('pre');
      const code = pre ? pre.querySelector('code') : null;
      if (!code) return;
      navigator.clipboard.writeText(code.innerText)
        .then(() => { btn.textContent = 'Copied!'; setTimeout(() => (btn.textContent = 'Copy'), 1800); })
        .catch(() => showToast('Copy failed'));
    });
  }

  async function main() {
    const params = new URLSearchParams(window.location.search);
    const storageKey = params.get('key');

    if (storageKey && !/^mdv_\d+_[a-z0-9]+$/.test(storageKey)) {
      console.warn('Markdown Viewer: unexpected storage key format — ignoring');
      document.getElementById('rendered').innerHTML =
        '<p class="empty-notice">Invalid session key. Please reopen the file.</p>';
      return;
    }

    let raw = '';
    let origin = '';

    if (storageKey) {
      await new Promise(resolve => {
        chrome.storage.local.get(storageKey, result => {
          const entry = result[storageKey];
          if (entry) {
            raw = entry.raw || '';
            origin = entry.origin || '';
          }
          chrome.storage.local.remove(storageKey, resolve);
        });
      });
    }

    const fileNameEl = document.getElementById('file-name');
    try {
      const decoded = decodeURIComponent(origin);
      const name = decoded.replace(/\\/g, '/').split('/').pop() || 'Untitled.md';
      fileNameEl.textContent = name;
      document.title = name + ' \u2014 Markdown Viewer';
    } catch (_) {
      fileNameEl.textContent = 'Markdown File';
    }

    if (!raw) {
      document.getElementById('rendered').innerHTML =
        '<p class="empty-notice">No content found. ' +
        'Make sure the extension has access to file:// URLs in <strong>chrome://extensions</strong> ' +
        '\u2192 Details \u2192 <em>Allow access to file URLs</em>.</p>';
      const stored = (() => { try { return localStorage.getItem('md-viewer-theme'); } catch (_) { return null; } })();
      darkMode = stored ? stored === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
      applyTheme(darkMode, false);
      return;
    }

    const stored = (() => { try { return localStorage.getItem('md-viewer-theme'); } catch (_) { return null; } })();
    darkMode = stored ? stored === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(darkMode, false);

    configureMarked();
    const article = document.getElementById('rendered');
    const rawView = document.getElementById('raw-view');

    rawView.textContent = raw;
    article.innerHTML = sanitizeMarkdown(marked.parse(raw));

    wireCodeCopyButtons(article);
    await renderMermaidDiagrams(darkMode);
    buildTOC(article);

    const tocPanel = document.getElementById('toc-panel');
    const btnToc = document.getElementById('btn-toc');
    let tocOpen = true;
    btnToc.addEventListener('click', () => {
      tocOpen = !tocOpen;
      tocPanel.classList.toggle('hidden', !tocOpen);
      btnToc.setAttribute('aria-pressed', String(tocOpen));
    });

    const btnRaw = document.getElementById('btn-raw');
    let showingRaw = false;
    btnRaw.addEventListener('click', () => {
      showingRaw = !showingRaw;
      article.hidden = showingRaw;
      rawView.hidden = !showingRaw;
      btnRaw.classList.toggle('active', showingRaw);
    });

    document.getElementById('btn-print').addEventListener('click', () => window.print());

    document.getElementById('btn-copy').addEventListener('click', () => {
      navigator.clipboard.writeText(raw)
        .then(() => showToast('Copied!'))
        .catch(() => showToast('Copy failed'));
    });
  }

  main().catch(err => {
    console.error('Markdown Viewer fatal error:', err);
    document.getElementById('rendered').innerHTML =
      `<pre class="mermaid-error">Fatal error: ${escapeHtml(String(err))}</pre>`;
  });

})();
