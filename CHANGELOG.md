# Changelog

## 1.2.7

- Removed unused `activeTab` permission; only `storage` is requested now.
- Tightened the mermaid source-stash selector to a direct-child match (`:scope > code.mermaid-source-stash`) so nothing nested inside a diagram label can be picked up by mistake.
- Added a defense-in-depth scrub of mermaid's SVG output: every `<script>` element and every `on*` event-handler attribute is removed before the SVG is adopted into the page. Mermaid 11's `securityLevel: 'strict'` already does this internally, but the extra pass protects against future regressions and is structural-only so it can't break `<style>` or `<foreignObject>`.

## 1.2.6

- **Fixed: mermaid diagrams not rendering.** DOMPurify v3 was stripping `data-mermaid-src` because the attribute value contained HTML metacharacters (`<`, `>`, `[`), even though the attribute was listed in `ALLOWED_ATTR`. The diagram source was being lost before mermaid ever saw it. The source is now stashed as the text content of a hidden `<code class="mermaid-source-stash">` child of the wrapper, which round-trips through DOMPurify intact.
- Switched mermaid rendering to `mermaid.render(id, src)` and inject the SVG directly. Mermaid 11 with `securityLevel: 'strict'` already sanitizes its own SVG output through its bundled DOMPurify (with `foreignObject` and `style` allowed), so a second sanitization pass on our side was unnecessary and was previously corrupting the SVG.
- Removed the custom `content_security_policy` from the manifest. The MV3 default (`script-src 'self'; object-src 'self'`) is already strict and the override added nothing.

## 1.2.5

- Hide the mermaid source-stash element via CSS so it doesn't flash before mermaid replaces it.

## 1.2.4

- Added explicit error logging if the `mermaid` global fails to load.

## 1.2.3

- **Security: link href control-character bypass.** The link renderer was stripping `\x00–\x20` only on a temporary string used for the scheme check, then emitting the original `href`. Markdown like `[click](java%09script:alert(1))` could survive the check because browsers ignore tab characters inside scheme names. The stripped href is now the one that gets emitted.
- **Fixed: code-block copy buttons disappearing.** `button` was in DOMPurify's `FORBID_TAGS` and `data-copy-btn` was missing from `ALLOWED_ATTR`, so every code-block copy button was being deleted before the click handler could see it. Both are now allowed.

## 1.2.0

- Initial release: marked v12, DOMPurify v3, highlight.js, mermaid 11, TOC, dark mode, raw/print/copy controls.
