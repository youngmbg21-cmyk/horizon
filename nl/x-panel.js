/* Horizon · new look · Fold the side panel away.
   HaTi's way: a round arrow at the panel's top right folds it to a slim strip at the right
   edge, and the page takes the room. The whole strip is the button that brings it back; it
   carries a mark when a change waits in the panel. The choice is kept on this device.
   Pressing something whose details show in the panel, or asking a question, opens it again.
   A phone keeps its own bottom panel: nothing here applies there. */
(function(){
  'use strict';
  const side = document.getElementById('nl-side'); if(!side || !window.NLP) return;
  const KEY = (typeof STORAGE_KEY !== 'undefined' ? STORAGE_KEY : 'horizon') + ':panelFold', root = document.documentElement;
  const sv = () => typeof state !== 'undefined' && state.lang === 'sv';
  const T = { hide:['Hide panel', 'Dölj panelen'], show:['Show panel', 'Visa panelen'], wait:['a change is not saved yet', 'en ändring är inte sparad'] };
  const t = k => T[k][sv() ? 1 : 0];
  const isPhone = () => root.classList.contains('nl-phone');
  let over = null;   // in full screen (nl/x-full.js) the panel folds on its own: the choice kept for the page stays
  let folded = false; try { folded = localStorage.getItem(KEY) === '1'; } catch(_){}

  const arrow = d => `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const hide = document.createElement('button'), door = document.createElement('button');
  hide.type = door.type = 'button'; hide.id = 'nl-fold'; door.id = 'nl-unfold';
  hide.innerHTML = arrow('M6 3l5 5-5 5'); hide.setAttribute('aria-expanded', 'true');
  door.innerHTML = arrow('M10 3L5 8l5 5') + '<i hidden></i><span></span>'; door.setAttribute('aria-expanded', 'false');
  hide.setAttribute('aria-controls', 'nl-side'); door.setAttribute('aria-controls', 'nl-side');
  document.getElementById('nl-face-hd').appendChild(hide); side.appendChild(door);

  // What waits in the panel: changes to say yes to, or something typed on a page whose Save button is in the panel.
  function waits(){
    const n = Object.values((typeof state !== 'undefined' && state.nl && state.nl.proposals) || {}).filter(p => p.status === 'pending').reduce((s, p) => s + (p.changes || []).filter(c => !c.dropped && !c.moved).length, 0);
    const b = document.querySelector('#nl-ov > .nl-black');
    return n || (b && !document.getElementById('nl-ov').hidden && /^(Save|Apply|Send|Add(?! (a|an|it|your)\b))/.test(b.textContent.trim()) ? 1 : 0);
  }
  function words(){
    if(hide.title !== t('hide')){ hide.title = t('hide'); hide.setAttribute('aria-label', t('hide')); door.querySelector('span').textContent = t('show'); }
    const n = waits(), m = door.querySelector('i'), lab = t('show') + (n ? ': ' + t('wait') : '');
    m.hidden = !n; m.textContent = n || ''; if(door.title !== lab){ door.title = lab; door.setAttribute('aria-label', lab); }
  }
  const now = () => over != null ? over : folded;
  function draw(){ root.classList.toggle('nl-folded', now() && !isPhone()); words(); }
  function set(on, focus){
    if(now() === !!on) return; if(over != null) over = !!on; else folded = !!on;
    if(over == null) try { if(folded) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch(_){}
    draw();
    if(!now()) NLP.refreshPanel();   // what it shows was fitted while it had no width
    if(focus) (now() ? door : hide).focus({ preventScroll:true });
  }
  NLP.foldPanel = () => set(true); NLP.showPanel = () => set(false); NLP.panelFolded = () => now() && !isPhone(); NLP.panelOver = v => { over = v; draw(); };
  hide.addEventListener('click', () => set(true, true)); door.addEventListener('click', () => set(false, true));

  // The conversation, History and How this works live in the panel: asking for them opens it.
  // (They are made further down index.html, so they are wrapped once the page is read.)
  const wrap = () => {
    const flip = window.nlFlip; if(flip) window.nlFlip = function(to){ const r = flip.apply(this, arguments); if(to === 'chat') set(false); return r; };
    ['nlShowHistory', 'nlShowHow', 'nlOpenAssistant'].forEach(k => { const f = window[k]; if(f) window[k] = function(){ const r = f.apply(this, arguments); set(false); return r; }; });
  };
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wrap); else wrap();

  // A press on the page that changes what the panel says opens it. Moving between pages, tabs and months does not.
  const at = () => { const p = NLP.activePage(); if(!p) return null; const u = NLP.ui(p.panel); return { place:p.panel + '/' + (u.tab || ''), ym:(u.ym || 0) + '/' + (u.from || 0), chosen:u.chosen, open:u.open, say:document.getElementById('nl-ov').innerHTML }; };
  function watch(e){
    if(over != null || !folded || isPhone() || !NLP.isOn()) return;
    const page = e.target.closest && e.target.closest('.panel.active'); if(!page) return;
    if(e.type === 'keydown' && (!/^(Enter| )$/.test(e.key) || e.target.closest('textarea'))) return;
    const shown = e.target.dataset && e.target.dataset.nlKeep === 'no' && e.target.closest('.nlx-ctl');   // a number only tried: its answer is in the panel
    if(e.type === 'change' && e.target.type !== 'range' && !shown) return;
    const card = e.target.closest('button.nl-kpi'), a = at(), row = !e.target.closest('input,select,textarea,a,button') && e.target.closest('[data-nl-row]');
    setTimeout(() => { const b = at(); if(!folded || !a || !b) return;
      // A number card opens the panel for what it chose, on this page or on the one it leads to.
      if(card && (b.chosen != null || b.open != null || a.place === b.place)){ set(false); return; }
      if(a.place !== b.place || a.ym !== b.ym) return;
      const gone = (a.chosen != null && b.chosen == null) || (a.open != null && b.open == null);   // let go, or closed
      if(!gone && ((row && b.chosen != null) || a.say !== b.say)) set(false); }, 60);
  }
  ['click', 'keydown', 'change'].forEach(k => document.addEventListener(k, watch, true));

  new MutationObserver(() => words()).observe(document.getElementById('nl-ov'), { childList:true, subtree:true, characterData:true });
  new MutationObserver(() => { if(root.classList.contains('nl-folded') !== (now() && !isPhone())) draw(); }).observe(root, { attributes:true, attributeFilter:['class'] });
  if(typeof bus !== 'undefined') bus.on('state:changed', () => setTimeout(words, 0));

  NLP.css('nlx-panel-css', `
#nl-fold, #nl-unfold { display:none; }
html.nl:not(.nl-phone) #nl-side .nl-face-hd { align-items:center; }
html.nl:not(.nl-phone) #nl-fold { display:inline-grid; place-items:center; flex:none; margin:-6px -4px -5px auto; width:30px; height:30px; padding:0; border:0; border-radius:50%; background:var(--nl-pill); box-shadow:inset 0 0 0 1px rgba(17,17,19,.17); color:var(--nl-ink); cursor:pointer; }
html.nl #nl-fold:hover { background:#DFE0E4; }
html.nl.nl-folded:not(.nl-phone) #nl-side { width:46px !important; }
html.nl.nl-folded:not(.nl-phone) #nl-side > :not(#nl-unfold) { display:none !important; }
html.nl.nl-folded:not(.nl-phone) #nl-unfold { display:flex; flex:1; width:100%; flex-direction:column; align-items:center; gap:12px; padding:18px 0; border:0; background:#F3FAF7; color:var(--nl-accent); font:600 13px/1 var(--nl-sans); cursor:pointer; }
html.nl #nl-unfold:hover { background:#E3F3ED; }
html.nl #nl-unfold:focus-visible { outline-offset:-3px; }
html.nl #nl-unfold span { writing-mode:vertical-rl; white-space:nowrap; }
html.nl #nl-unfold i { min-width:20px; padding:3px 6px; border-radius:999px; background:#8A5A0A; color:#fff; font:600 12px/14px var(--nl-sans); text-align:center; }
html.nl #nl-unfold i[hidden] { display:none; }
@media print { #nl-fold, #nl-unfold { display:none !important; } }`);
  draw();
})();
