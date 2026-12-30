---
"@dzup-ui/core": patch
---

**`DzCopyButton` and `DzCodeBlock` can now copy text even when the browser refuses the Clipboard API.**

Both components use `useClipboard`, which now falls back to the legacy `document.execCommand('copy')`
when the browser rejects a clipboard write. It reports success only if one of the two methods works.
