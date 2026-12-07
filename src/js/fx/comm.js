// @fx-when: [data-fx="comm"]
// Contact page (markup: templates/partials/comm.mjs) — the copy button, wired with effects on or
// off: copies the address (Clipboard API, then the legacy command, then selecting the text) and
// confirms on the button and in the aria-live status line.
// (The radar scope, waveform and "transmissions" live on in the full-effects version.)

import { core } from '../core.js';

const { qs } = core.utils;
const COPY_HOLD_MS = 2400;    // how long the confirmation stays

// ── clipboard ──────────────────────────────────────────────────────────────

function legacyCopy(text) {
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
  document.body.append(area);
  area.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { /* command not available */ }
  area.remove();
  return ok;
}

async function writeClipboard(text) {
  if (navigator.clipboard?.writeText) {
    try { await navigator.clipboard.writeText(text); return true; } catch { /* denied or insecure context: try the old way */ }
  }
  return legacyCopy(text);
}

function selectText(node) {
  const range = document.createRange();
  range.selectNodeContents(node);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}

export default function init() {
  const stage = qs('[data-fx="comm"]');
  const copyBtn = stage && qs('[data-comm-copy]', stage);
  const copyLabel = stage && qs('[data-comm-copy-label]', stage);
  const status = stage && qs('[data-comm-status]', stage);
  if (!copyBtn || !copyLabel || !status) return null;

  const address = qs('.comm__email-text', stage);
  const idle = copyLabel.textContent;
  let timer = 0;
  const restore = () => {
    copyLabel.textContent = idle;
    status.textContent = '';
    copyBtn.classList.remove('is-done');
  };
  const onClick = async () => {
    const text = copyBtn.dataset.copyText;
    const ok = await writeClipboard(text);
    if (!ok && address) selectText(address);
    copyLabel.textContent = ok ? 'COPIED' : 'SELECTED';
    status.textContent = ok ? `Copied to clipboard: ${text}` : 'Address selected: press Ctrl / Cmd + C to copy';
    copyBtn.classList.add('is-done');
    clearTimeout(timer);
    timer = setTimeout(restore, COPY_HOLD_MS);
  };
  copyBtn.addEventListener('click', onClick);
  copyBtn.hidden = false;

  return () => {
    copyBtn.removeEventListener('click', onClick);
    clearTimeout(timer);
    restore();
    copyBtn.hidden = true;
  };
}
