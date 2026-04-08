# Markdown Viewer — Test File

> ⚠️ **First-time setup required:**
> Go to `chrome://extensions` → find **Markdown Viewer** → enable **"Allow access to file URLs"**.
> Without this, Chrome won't let the extension intercept local `.md` files.

---

## Features

- ✅ Fully **offline** — no internet connection required
- ✅ GitHub-Flavored Markdown (tables, task lists, strikethrough)
- ✅ Mermaid diagrams (flowcharts, sequence, ER, Gantt, pie, and more)
- ✅ Syntax-highlighted code blocks (16 languages)
- ✅ Auto-generated table of contents
- ✅ Dark / light theme (auto-detects system preference)
- ✅ Copy button on every code block
- ✅ Raw markdown toggle
- ✅ Print / Save as PDF

---

## Mermaid Diagrams

### Flowchart

```mermaid
flowchart TD
    A[Open .md file] --> B{Extension enabled?}
    B -->|Yes| C[content.js fires at document_idle]
    B -->|No| D[Chrome shows raw text]
    C --> E[Stores content in chrome.storage.local]
    E --> F[Redirects to renderer.html]
    F --> G[marked.js parses Markdown]
    G --> H[mermaid.js renders diagrams]
    H --> I[hljs highlights code blocks]
    I --> J[✨ Beautiful rendered page]
```

### Sequence Diagram

```mermaid
sequenceDiagram
    participant U as User
    participant C as content.js
    participant S as chrome.storage.local
    participant R as renderer.js

    U->>C: Opens file.md in Chrome
    C->>C: Reads <pre> text at document_idle
    C->>S: storage.local.set(key, {raw, origin})
    C->>U: Redirects to renderer.html?key=...
    R->>S: storage.local.get(key)
    S-->>R: Returns {raw, origin}
    R->>S: storage.local.remove(key)
    R->>R: marked.parse(raw) → HTML
    R->>R: mermaid.render() for each diagram
    R->>U: Renders final page
```

### Entity Relationship Diagram

```mermaid
erDiagram
    DOCUMENT {
        string filename
        string raw_content
        string origin_url
    }
    HEADING {
        int level
        string text
        string slug_id
    }
    CODE_BLOCK {
        string language
        string content
        bool is_mermaid
    }
    DIAGRAM {
        string type
        string source
        string rendered_svg
    }
    DOCUMENT ||--o{ HEADING : contains
    DOCUMENT ||--o{ CODE_BLOCK : contains
    CODE_BLOCK ||--o| DIAGRAM : renders_as
```

### Pie Chart

```mermaid
pie title Extension bundle composition
    "mermaid.min.js" : 3164
    "hljs-bundle.min.js" : 85
    "marked.min.js" : 35
    "renderer.js + CSS" : 25
```

---

## Code Blocks with Syntax Highlighting

```javascript
// JavaScript — async/await, destructuring
async function renderMarkdown(storageKey) {
  const { [storageKey]: entry } = await chrome.storage.local.get(storageKey);
  const html = marked.parse(entry.raw);
  document.getElementById('rendered').innerHTML = html;
  await renderMermaidDiagrams(darkMode);
}
```

```python
# Python — type hints, f-strings
def slugify(text: str, seen: dict[str, int] | None = None) -> str:
    """Convert heading text to a unique URL-safe anchor ID."""
    import re
    base = re.sub(r'[\s_]+', '-', re.sub(r'[^\w\s-]', '', text.lower())).strip('-') or 'heading'
    if seen is None:
        return base
    count = seen.get(base, -1) + 1
    seen[base] = count
    return base if count == 0 else f"{base}-{count}"
```

```bash
# Install the extension
cd markdown-viewer-extension
# Load via chrome://extensions → Developer mode → Load unpacked
# Then open any .md file in Chrome
```

```sql
-- SQL example
SELECT h.slug_id, h.text, COUNT(cb.id) AS code_blocks
FROM headings h
LEFT JOIN code_blocks cb ON cb.document_id = h.document_id
GROUP BY h.slug_id, h.text
ORDER BY h.level, h.position;
```

```yaml
# YAML — manifest structure
manifest_version: 3
permissions:
  - activeTab
  - storage
content_scripts:
  - matches: ["file://**/*.md"]
    run_at: document_idle
```

---

## Tables

| Feature | Status | Implementation |
|---------|--------|----------------|
| Offline | ✅ | All libraries bundled in `vendor/` |
| Mermaid | ✅ | `mermaid.min.js` v11 (3.1 MB) |
| Syntax highlighting | ✅ | `hljs-bundle.min.js` (85 KB, 16 langs) |
| Markdown parsing | ✅ | `marked.min.js` v12 (35 KB) |
| Dark mode | ✅ | CSS variables + localStorage |
| TOC | ✅ | IntersectionObserver scroll tracking |

---

## Task List

- [x] Fully offline — no CDN dependencies
- [x] Manifest V3 compliant
- [x] Cross-origin data handoff via `chrome.storage.local`
- [x] Correct `marked` v12 API (`code(code, lang, escaped)`)
- [x] Mermaid re-render on theme toggle (unique IDs, no collisions)
- [x] Heading anchor deduplication (`#setup`, `#setup-1`, …)
- [x] `document_idle` timing — DOM always ready
- [x] `hljs` as browser IIFE bundle (not CommonJS)

---

## Blockquote & Inline Formatting

> **Note:** This extension reads files directly from your filesystem. Chrome requires
> you to grant _"Allow access to file URLs"_ permission in `chrome://extensions`.

Text with **bold**, _italic_, ~~strikethrough~~, and `inline code`.

A [link to the Chrome extensions page](chrome://extensions).

---

*Markdown Viewer v1.2.7*
