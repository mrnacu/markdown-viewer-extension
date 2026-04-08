# Markdown Viewer

A Chrome extension that renders local `.md` files into a clean, styled page when you open them from `file://`. Works fully offline — every dependency is bundled.

## Features

- GitHub-flavored markdown (tables, task lists, strikethrough, autolinks)
- Syntax highlighting via highlight.js with light/dark themes
- Mermaid diagram rendering (flowcharts, sequence, ER, etc.)
- Auto-generated table of contents with scroll-spy
- Toggle between rendered and raw views
- Print / save-as-PDF
- Copy code blocks and copy the full source
- Dark mode (remembers your choice)

## Install

1. Clone or download this repo.
2. Open `chrome://extensions`, enable **Developer mode**.
3. Click **Load unpacked** and pick this folder.
4. Open the extension's **Details** page and turn on **Allow access to file URLs**.

Now any `.md`, `.markdown`, or `.mdown` file you open from `file://` will render automatically.

## File layout

```
manifest.json     MV3 manifest
content.js        Runs on file:// .md pages, hands the source to the renderer
renderer.html     Viewer page
renderer.js       Markdown -> HTML pipeline, mermaid, TOC, theme, copy
renderer.css      Styles
vendor/           marked, DOMPurify, highlight.js, mermaid (all local)
```

## Security

- Markdown HTML is sanitized with DOMPurify before insertion.
- `javascript:`, `vbscript:`, and `data:` URI schemes in links are blocked, including control-character bypass attempts.
- Mermaid runs with `securityLevel: 'strict'` and its SVG output is additionally scrubbed of `<script>` and `on*` event handlers as defense in depth.
- No remote network access; everything ships in `vendor/`.
- Minimum permissions: `storage` only.

## License

MIT
