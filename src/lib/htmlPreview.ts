/**
 * Extracts clean HTML from an LLM response (handling markdown fences and partial streams)
 * and injects a safe in-memory localStorage/sessionStorage shim for sandbox="allow-scripts" iframes.
 */

export interface ExtractedHtmlResult {
  html: string;
  hasHtmlStructure: boolean;
  isComplete: boolean;
  lineCount: number;
}

export function extractHtmlDocument(rawOutput: string): ExtractedHtmlResult {
  const trimmed = rawOutput.trim();
  if (!trimmed) {
    return { html: '', hasHtmlStructure: false, isComplete: false, lineCount: 0 };
  }

  let candidate = trimmed;

  // Prefer fenced ```html ... ``` block if present
  const fencedComplete = trimmed.match(/```(?:html|htm)?\s*\n([\s\S]*?)```/i);
  if (fencedComplete && fencedComplete[1]) {
    candidate = fencedComplete[1].trim();
  } else {
    // Handle in-progress streaming fenced block (opening ```html without closing ``` yet)
    const fencedOpen = trimmed.match(/```(?:html|htm)?\s*\n([\s\S]*)$/i);
    if (fencedOpen && fencedOpen[1]) {
      candidate = fencedOpen[1].trim();
    }
  }

  // Strip any leading conversational preamble before <!DOCTYPE or <html
  const docStart = candidate.search(/<!doctype\s+html|<html[\s>]/i);
  if (docStart > 0) {
    candidate = candidate.slice(docStart).trim();
  }

  // Strip any trailing commentary after </html>
  const htmlCloseIdx = candidate.search(/<\/html\s*>/i);
  const isComplete = htmlCloseIdx !== -1;
  if (htmlCloseIdx !== -1) {
    candidate = candidate.slice(0, htmlCloseIdx + 7).trim();
  }

  const hasHtmlStructure = /<!doctype|<html|<body|<style|<section|<div|<header/i.test(
    candidate
  );
  const lineCount = candidate ? candidate.split(/\r?\n/).length : 0;

  return {
    html: candidate,
    hasHtmlStructure,
    isComplete,
    lineCount,
  };
}

/**
 * In-memory Storage shim injected before generated scripts so cart/basket code
 * never throws SecurityError inside sandbox="allow-scripts" (opaque origin) iframes.
 */
const SANDBOX_SAFETY_SHIM = `<script>
(function() {
  function makeMemStorage() {
    var store = Object.create(null);
    return {
      getItem: function(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
      setItem: function(k, v) { store[String(k)] = String(v); },
      removeItem: function(k) { delete store[String(k)]; },
      clear: function() { store = Object.create(null); },
      key: function(i) { return Object.keys(store)[i] || null; },
      get length() { return Object.keys(store).length; }
    };
  }
  try {
    var t = '__ga_test__';
    window.localStorage.setItem(t, '1');
    window.localStorage.removeItem(t);
  } catch (e) {
    try { Object.defineProperty(window, 'localStorage', { value: makeMemStorage(), configurable: true }); } catch (_) {}
  }
  try {
    var t2 = '__ga_test2__';
    window.sessionStorage.setItem(t2, '1');
    window.sessionStorage.removeItem(t2);
  } catch (e) {
    try { Object.defineProperty(window, 'sessionStorage', { value: makeMemStorage(), configurable: true }); } catch (_) {}
  }
})();
</script>
<style>
  html, body { max-width: 100%; overflow-x: hidden; }
</style>`;

export function buildSafePreviewSrcDoc(rawHtml: string): string {
  const { html } = extractHtmlDocument(rawHtml);
  if (!html) return '';

  // Inject safety shim right after <head> (or prepend if no <head> tag)
  const headMatch = html.match(/<head[^>]*>/i);
  if (headMatch && headMatch.index !== undefined) {
    const insertPos = headMatch.index + headMatch[0].length;
    return `${html.slice(0, insertPos)}\n${SANDBOX_SAFETY_SHIM}\n${html.slice(insertPos)}`;
  }

  if (/<html[^>]*>/i.test(html)) {
    return html.replace(/<html[^>]*>/i, (m) => `${m}\n<head>${SANDBOX_SAFETY_SHIM}</head>`);
  }

  return `<!DOCTYPE html><html><head><meta charset="utf-8" />${SANDBOX_SAFETY_SHIM}</head><body>${html}</body></html>`;
}
