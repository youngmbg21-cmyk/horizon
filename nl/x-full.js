/* Horizon · new look · Full screen for Today › Brain and Today › Terminal.
   HaTi's "Present this page": the black page covers everything, with a red pointer, Exit
   pointer, a red pen, Clear and Close. Nothing is redrawn on the way in or out, so the
   chosen number, a tried change, the zoom and what is typed stay as they were.
   The details of a number are the app's own side panel, made dark. It can be folded to a
   slim strip and stays folded until the strip is pressed; the fold kept for the normal
   page is not touched. The drawing is only in memory and is wiped on Clear and on Close.
   Esc: a tool goes off first, then full screen ends (inside the browser's own full screen
   the browser takes Esc, and all comes back at once). A phone has no pointer and no pen. */
(function(){
  'use strict';
  const root = document.documentElement, side = document.getElementById('nl-side'); if(!side || !window.NLP) return;
  const P = 'nl-today', RED = '#FF3B30', sv = () => typeof state !== 'undefined' && state.lang === 'sv', phone = () => root.classList.contains('nl-phone');
  const T = { full:['Full screen', 'Helskärm'], tools:['Full screen tools', 'Verktyg i helskärm'], brain:['Brain', 'Hjärnan'], terminal:['Terminal', 'Terminalen'], un:['Trying a change, not saved', 'Provar en ändring, inte sparad'], uns:['Not saved', 'Inte sparat'],
    pointer:['Pointer', 'Pekare', 'A red dot follows your mouse', 'En röd prick följer musen'], out:['Exit pointer', 'Avsluta pekaren', 'Turn the pointer off and get your mouse back', 'Stäng av pekaren och få tillbaka musen'],
    pen:['Pen', 'Penna', 'Draw in red on the screen. Nothing is saved', 'Rita i rött på skärmen. Inget sparas'], clear:['Clear', 'Rensa', 'Wipe what you drew', 'Sudda det du har ritat'], shut:['Close', 'Stäng', 'Close full screen', 'Stäng helskärm'] };
  const t = (k, tip) => T[k][(tip ? 2 : 0) + (sv() ? 1 : 0)] || t(k);
  let on = false, tool = '', native = false, hid = false, last = null, back = null, top0 = 0, lines = [], cur = null, trail = [], calm = 0;

  // ── The button on the two black pages ────────────────────────────────────
  const btnHtml = () => `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 2.5h4v4M13.5 2.5l-4.5 4.5M6.5 13.5h-4v-4M2.5 13.5l4.5-4.5"/></svg><span>${t('full')}</span>`;
  NLP.fullBtn = () => `<button type="button" class="nlx-fsb" aria-label="${t('full')}" title="${t('full')}">${btnHtml()}</button>`;

  // ── The bar, the pen's sheet and the pointer's layer ─────────────────────
  const make = (tag, id) => { const e = document.createElement(tag); e.id = id; document.body.appendChild(e); return e; };
  const ink = make('canvas', 'nlfs-ink'), bar = make('div', 'nlfs-bar'), veil = make('div', 'nlfs-veil');
  ink.setAttribute('aria-hidden', 'true'); veil.innerHTML = '<i></i><i></i><i></i><i></i>'; bar.setAttribute('role', 'toolbar');
  bar.innerHTML = '<b>Horizon</b><div class="sg" role="group"><button type="button" data-go="brain"></button><button type="button" data-go="terminal"></button></div><span class="un" hidden></span><i class="sp"></i><div class="sg tl" role="group"><button type="button" data-tool="pointer" aria-pressed="false"></button><button type="button" data-tool="out" disabled></button><button type="button" data-tool="pen" aria-pressed="false"></button><button type="button" data-tool="clear"></button></div><button type="button" class="x"></button>';
  const q = s => bar.querySelector(s), tab = () => { const p = NLP.activePage(); return p && p.panel === P ? NLP.tabOf(P, NLP.defaultTab(P)) : ''; }, ours = k => k === 'brain' || k === 'terminal';
  function words(){
    bar.setAttribute('aria-label', t('tools')); { const u = q('.un'), n = t(innerWidth < 1100 ? 'uns' : 'un'); if(u.textContent !== n) u.textContent = n; } q('.x').textContent = t('shut') + ' ✕'; q('.x').setAttribute('aria-label', t('shut', 1)); q('.x').title = t('shut', 1) + ' (Esc)';
    bar.querySelectorAll('[data-go]').forEach(b => { b.textContent = t(b.dataset.go); }); bar.querySelectorAll('[data-tool]').forEach(b => { b.textContent = t(b.dataset.tool); b.title = t(b.dataset.tool, 1); });
    document.querySelectorAll('.nlx-fsb').forEach(b => { if(b.title !== t('full')){ b.title = t('full'); b.setAttribute('aria-label', t('full')); b.innerHTML = btnHtml(); } });
  }

  // ── Sizes: words and charts grow with the screen ─────────────────────────
  const S = window.NLFS = { k:1, on:() => on, open:() => full(true), close:() => full(false) };
  function fit(){
    if(!on) return; const w = innerWidth, h = innerHeight, m = phone(), g = (a, b, x) => m ? 1 : +Math.max(1, Math.min(x, a, b)).toFixed(3), bare = root.classList.contains('nl-full-bare');
    const fz = g(w / 1700, h / 950, 1.35), sw = m || bare ? 0 : NLP.panelFolded() ? 46 : Math.max(330, Math.min(520, w * .24));
    words(); S.k = g(w / 1700, h / 950, 1.6);
    Object.entries({ fz, kz:S.k, sz:g(w / 1500, h / 820, 1.6), tz:g((w - sw) / 1180, (h - 52 * fz) / 800, Math.max(1.25, (h - 52 * fz) / 1012)) })   // on a big screen every line of the table fits
   .forEach(([k, v]) => root.style.setProperty('--nl' + k, v));
    paint();
  }
  // ── The details on the black ─────────────────────────────────────────────
  // Nothing chosen and nothing tried: no panel at all. A pressed number opens it, unless it was folded by hand here.
  function sync(){
    if(!on) return; if(window.nlFace && nlFace() === 'chat'){ nlFlip('overview'); return; } const k = tab(); if(!ours(k)){ full(false, true); return; }
    const id = NLP.ui(P).chosen || null, tr = k === 'terminal' && !!(window.NLKT && NLKT.trying()), key = tr ? 'try' : id, bare = !key;
    q('.un').hidden = !tr; bar.querySelectorAll('[data-go]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.go === k)));
    const was = root.classList.contains('nl-full-bare'); root.classList.toggle('nl-full-bare', bare);
    if(key && key !== last && !hid && NLP.panelFolded()) NLP.panelOver(false);
    const fresh = key !== last; last = key; fit(); if(fresh && id && !phone()) setTimeout(near, 90); if(was && !bare) paintPanel();   // what it shows was fitted while it had no width
  }
  // In a small window the panel can turn the Terminal into one column: the pressed line stays in view.
  function near(){ const c = content(), r = on && document.querySelector('.panel.active .nlt-t tr.on'); if(!r || !c || c.scrollHeight <= c.clientHeight + 2) return; const a = r.getBoundingClientRect(), z = c.getBoundingClientRect(); if(a.top < z.top || a.bottom > z.bottom) r.scrollIntoView({ block:'center' }); }
  const paintPanel = () => draw0(), draw0 = NLP.refreshPanel; NLP.refreshPanel = function(){ draw0.apply(this, arguments); sync(); };
  document.getElementById('nl-fold').addEventListener('click', () => { if(on){ hid = true; fit(); } });
  document.getElementById('nl-unfold').addEventListener('click', () => { if(on){ hid = false; fit(); } });

  // ── Pointer and pen ──────────────────────────────────────────────────────
  function set(k){
    const x = q('[data-tool="out"]'), had = document.activeElement === x; tool = tool === k ? '' : k; trail = [];
    bar.querySelectorAll('[aria-pressed][data-tool]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tool === tool)));
    if(tool === 'pen') paint(); ink.classList.toggle('on', tool === 'pen'); veil.classList.toggle('on', tool === 'pointer'); veil.classList.remove('seen'); x.disabled = tool !== 'pointer';
    if(tool === 'pointer') x.focus({ preventScroll:true }); else if(had && on) q('[data-tool="pointer"]').focus({ preventScroll:true });
  }
  function paint(){
    if(!on || phone()) return; const d = Math.min(2, window.devicePixelRatio || 1), w = innerWidth, h = innerHeight, c = ink.getContext('2d');
    if(!lines.length && !cur && tool !== 'pen'){ if(ink.width > 1) ink.width = ink.height = 1; return; }
    if(ink.width !== Math.round(w * d) || ink.height !== Math.round(h * d)){ ink.width = Math.round(w * d); ink.height = Math.round(h * d); }
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); c.strokeStyle = c.fillStyle = RED; c.lineWidth = 4; c.lineCap = c.lineJoin = 'round';
    lines.concat(cur ? [cur] : []).forEach(l => { c.beginPath(); if(l.length < 2){ c.arc(l[0][0], l[0][1], 2.5, 0, 6.3); c.fill(); return; } c.moveTo(l[0][0], l[0][1]); l.forEach(p => c.lineTo(p[0], p[1])); c.stroke(); });
  }
  const wipe = () => { lines = []; cur = null; paint(); };
  ink.addEventListener('pointerdown', e => { if(e.button || cur) return; e.preventDefault(); cur = [[e.clientX, e.clientY]]; cur.id = e.pointerId; try { ink.setPointerCapture(e.pointerId); } catch(_){} paint(); });
  ink.addEventListener('pointermove', e => { if(!cur || cur.id !== e.pointerId) return; (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(p => cur.push([p.clientX, p.clientY])); paint(); });
  ['pointerup', 'pointercancel'].forEach(n => ink.addEventListener(n, e => { if(cur && cur.id === e.pointerId){ lines.push(cur); cur = null; paint(); } }));
  // The pointer only points: its layer takes every press. The one thing under it that still works is Exit pointer.
  const overOut = e => { veil.style.pointerEvents = 'none'; const el = document.elementFromPoint(e.clientX, e.clientY); veil.style.pointerEvents = ''; return !!(el && el.closest('[data-tool="out"]')); };
  const dots = [...veil.children], put = () => dots.forEach((d, i) => { const p = trail[Math.max(0, trail.length - 1 - i * 3)]; if(p) d.style.transform = `translate(${p[0]}px,${p[1]}px)`; });
  const point = e => { trail.push([e.clientX, e.clientY]); if(trail.length > 10) trail.shift(); veil.classList.add('seen'); put(); veil.style.cursor = overOut(e) ? 'pointer' : ''; clearTimeout(calm); calm = setTimeout(() => { trail = trail.slice(-1); put(); }, 90); };
  veil.addEventListener('pointermove', point); veil.addEventListener('pointerdown', point); veil.addEventListener('click', e => { if(overOut(e)){ set(''); q('[data-tool="pointer"]').focus({ preventScroll:true }); } }); veil.addEventListener('wheel', e => e.preventDefault(), { passive:false });

  // ── In and out ───────────────────────────────────────────────────────────
  const content = () => document.querySelector('#app .content');
  function full(v, moved){
    if(v === on || (v && !ours(tab()))) return;
    if(v){
      const a = document.activeElement; back = a && a !== document.body ? a : null; top0 = content() ? content().scrollTop : 0;
      if(window.nlFace && nlFace() === 'chat') nlFlip('overview'); if(window.nlLeaf && nlLeaf()) nlCloseLeaf();
      if(phone() && NLP.closeSheet) NLP.closeSheet();
      on = true; hid = false; last = NLP.ui(P).chosen || null; NLP.panelOver(!!NLP.panelFolded()); root.classList.add('nl-full'); sync(); draw0();
      if(content()) content().scrollTop = top0;
      const ask = root.requestFullscreen && root.requestFullscreen(); if(ask && ask.then) ask.then(() => { native = true; if(!on && document.fullscreenElement) document.exitFullscreen().catch(() => {}); }).catch(() => {});
      q('.x').focus({ preventScroll:true });
    } else {
      if(tool) set(''); lines = []; cur = null; paint(); on = false; S.k = 1;
      root.classList.remove('nl-full', 'nl-full-bare'); if(phone() && NLP.closeSheet) NLP.closeSheet(); NLP.panelOver(null); draw0();
      if(document.fullscreenElement) document.exitFullscreen().catch(() => {}); native = false;
      if(!moved){ if(content()) content().scrollTop = top0; const b = back && back.isConnected ? back : document.querySelector('.panel.active .nlx-fsb'); if(b) b.focus({ preventScroll:true }); }
      back = null;
    }
  }
  document.addEventListener('fullscreenchange', () => { if(on && native && !document.fullscreenElement) full(false); });
  window.addEventListener('resize', fit);
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.nlx-fsb'); if(b) full(true); });
  bar.addEventListener('click', e => { const b = e.target.closest('button'); if(!b) return; const k = b.dataset.tool;
    if(b.dataset.go){ if(b.dataset.go !== tab()) NLP.view(P, b.dataset.go); } else if(k === 'clear') wipe(); else if(k === 'out') set(''); else if(k) set(k); else full(false); });
  // Before the page's own Esc, which would let go of the chosen number. A box being typed in keeps its own.
  document.addEventListener('keydown', e => {
    if(on && (e.ctrlKey || e.metaKey) && /^k$/i.test(e.key)){ e.preventDefault(); e.stopImmediatePropagation(); return; }   // the Ask box is not here
    if(e.key !== 'Escape' || !on) return; const a = e.target;
    if(document.getElementById('nl-sheet-back')?.classList.contains('on') || document.getElementById('nl-info-back')?.classList.contains('on') || a.classList && (a.classList.contains('v1') || a.classList.contains('q') && a.value)) return;
    e.preventDefault(); e.stopImmediatePropagation(); if(tool) set(''); else full(false);
  }, true);
  if(typeof bus !== 'undefined') bus.on('state:changed', () => setTimeout(() => { words(); sync(); }, 0));
  words();

  NLP.css('nlx-full-css', `
#nlfs-bar, #nlfs-ink, #nlfs-veil { display:none; }
html.nl .nlx-fsb { display:inline-flex; align-items:center; gap:7px; white-space:nowrap; } html.nl .nlx-fsb svg { flex:none; }
html.nl .nlt-t .cmd .nlx-fsb { flex:none; background:none; border:1px solid #5A666C; border-radius:999px; padding:4px 12px; min-height:32px; font:500 13px/1.4 var(--nl-sans); color:var(--kt); } html.nl .nlt-t .cmd .nlx-fsb:hover { border-color:var(--kt); }
html.nl.nl-full { overflow:hidden; background:#04191A; } html.nl.nl-full body { overflow:hidden; }
html.nl.nl-full .nlx-fsb, html.nl.nl-full .nl-bar, html.nl.nl-full #nl-tabbar, html.nl.nl-full .nl-page .nl-head, html.nl.nl-full #nl-resize, html.nl.nl-full .nl-wrap > :not(.nlx-brain):not(.nlx-terminal) { display:none !important; }
html.nl.nl-full .main-row { position:fixed; left:0; right:0; bottom:0; top:calc(52px * var(--nlfz,1)); z-index:90; background:#04191A; }
html.nl.nl-full .content, html.nl.nl-full .panel.nl-page { background:#0B0D0F; } html.nl.nl-full .content { padding:0; scrollbar-gutter:auto; scrollbar-color:#3A4449 transparent; } html.nl.nl-full .nl-page .nl-wrap { padding:0; }
html.nl.nl-full .nlx-brain, html.nl.nl-full .nlx-terminal { margin:0; }
html.nl.nl-full .nlb-st { height:calc(100vh - 52px * var(--nlfz,1)); border-radius:0; } html.nl.nl-full .nlb-st button { font-size:calc(13px * var(--nlkz,1)); padding:calc(6px * var(--nlkz,1)) calc(13px * var(--nlkz,1)); }
html.nl.nl-full .nlt-t { zoom:var(--nltz,1); border-radius:0; } html.nl.nl-full .nlt-t .cmd:focus-within { border-radius:0; } html.nl.nl-full .nlt-t .cmd .as .am { display:none; }
@container (min-width:861px){ html.nl.nl-full .nlt-t { height:max(560px, calc((100vh - 52px * var(--nlfz,1)) / var(--nltz,1))); } html.nl.nl-full .nlt-t td { height:clamp(29px, calc((100vh / var(--nltz,1) - 560px) / 21), 46px); } html.nl.nl-full .nlt-t .bot, html.nl.nl-full .nlt-t:has(.sh:not([hidden])) .bot { height:clamp(214px, calc(24vh / var(--nltz,1)), 290px); } }
/* The bar */
html.nl.nl-full #nlfs-bar { display:flex; position:fixed; left:0; top:0; width:calc(100vw / var(--nlfz,1)); height:52px; z-index:1100; zoom:var(--nlfz,1); align-items:center; gap:10px; padding:0 14px; box-sizing:border-box; background:#050B0C; border-bottom:1px solid rgba(160,220,210,.2); color:#D5E4E0; font:14px/1.4 var(--nl-sans); overflow-x:auto; scrollbar-width:none; }
#nlfs-bar b { font:500 19px/1 var(--nl-serif); margin-right:8px; } #nlfs-bar .sp { flex:1; } #nlfs-bar .un { color:#FFB547; font-weight:500; white-space:nowrap; } #nlfs-bar .un[hidden] { display:none; }
#nlfs-bar .sg { display:flex; flex:none; border:1px solid rgba(160,220,210,.3); border-radius:999px; overflow:hidden; } #nlfs-bar button { font:500 14px/1.4 var(--nl-sans); background:none; border:0; border-right:1px solid rgba(160,220,210,.22); margin:0; padding:0 15px; min-height:36px; color:#D5E4E0; white-space:nowrap; cursor:pointer; } #nlfs-bar .sg button:last-child { border-right:0; }
#nlfs-bar button:not([aria-pressed="true"]):not(:disabled):hover { background:#16292B; } #nlfs-bar [aria-pressed="true"] { background:#D5E4E0; color:#04191A; } #nlfs-bar [data-tool="pen"][aria-pressed="true"] { background:${RED}; color:#fff; }
#nlfs-bar [data-tool="out"]:disabled { color:rgba(213,228,224,.42); cursor:default; } #nlfs-bar [data-tool="out"]:not(:disabled) { background:${RED} !important; color:#fff; font-weight:600; }
#nlfs-bar .x { flex:none; position:sticky; right:0; background:#050B0C; border:1px solid #D5E4E0; border-radius:999px; font-weight:600; } #nlfs-bar button:focus-visible { outline:2px solid #FFC25C; outline-offset:-3px; }
html.nl.nl-full #nlfs-ink { display:block; position:fixed; inset:0; width:100%; height:100%; z-index:1050; pointer-events:none; } html.nl.nl-full #nlfs-ink.on { pointer-events:auto; cursor:crosshair; touch-action:none; }
html.nl.nl-full #nlfs-veil.on { display:block; position:fixed; inset:0; z-index:1200; cursor:none; touch-action:none; } #nlfs-veil:not(.seen) i { visibility:hidden; }
#nlfs-veil i { position:absolute; left:-6px; top:-6px; width:12px; height:12px; border-radius:50%; background:${RED}; opacity:.1; will-change:transform; pointer-events:none; } #nlfs-veil i:nth-child(1) { left:-9px; top:-9px; width:18px; height:18px; opacity:1; box-shadow:0 0 14px 5px rgba(255,59,48,.55); } #nlfs-veil i:nth-child(2) { opacity:.36; } #nlfs-veil i:nth-child(3) { opacity:.22; }
/* The side panel, dark: the details of the pressed number */
html.nl.nl-full #nl-side { --nl-surface:#0E1B1D; --nl-ink:#E8F1EE; --nl-detail:#A9BDBA; --nl-quiet:#A9BDBA; --nl-line:rgba(160,220,210,.18); --nl-edge:rgba(160,220,210,.4); --nl-accent:#8FD9C8; --nl-pill:#1B2E31; --nl-chosen:#1B2E31; color-scheme:dark; border-left:1px solid rgba(160,220,210,.22); }
html.nl.nl-full.nl-full-bare #nl-side, html.nl.nl-full #nl-ask, html.nl.nl-full #nl-links :is([onclick^="nlFlip"], [onclick^="nlShow"]), html.nl.nl-full .nl-foot:not(:has(#nl-links button:not([onclick^="nlFlip"]):not([onclick^="nlShow"]))) { display:none !important; }
html.nl.nl-full:not(.nl-phone) #nl-side { width:clamp(330px, 24vw, 520px) !important; } html.nl.nl-full.nl-folded:not(.nl-phone) #nl-side { width:46px !important; }
html.nl.nl-full #nl-side > :is(.nl-face, .nl-face-hd, .nl-foot) { zoom:var(--nlsz,1); }
html.nl.nl-full:not(.nl-phone) #nl-fold { background:#1B2E31; box-shadow:inset 0 0 0 1px rgba(160,220,210,.35); color:#E8F1EE; } html.nl.nl-full #nl-fold:hover, html.nl.nl-full #nl-unfold:hover { background:#28444A; } html.nl.nl-full.nl-folded:not(.nl-phone) #nl-unfold { background:#0E1B1D; color:#8FD9C8; } html.nl.nl-full.nl-folded:not(.nl-phone) #nl-unfold:hover { background:#1B2E31; } html.nl.nl-full #nl-unfold span { zoom:var(--nlfz,1); } html.nl.nl-full #nl-side .nlk-g i[style*="E1E1E6"], html.nl.nl-full #nl-side .nlk-g i[style*="225, 225, 230"], html.nl.nl-full #nl-side .nlk-g i:not([style]) { background:#2A3A3D !important; } html.nl.nl-full #nl-unfold i { background:#FFB547; color:#1D1405; }
html.nl.nl-full #nl-side .nl-black, html.nl.nl-full .nld-b.main { background:#E8F1EE; color:#0B1516; } html.nl.nl-full #nl-side .nl-black:hover:not(:disabled) { background:#fff; } html.nl.nl-full #nl-side .nl-opt:hover { background:#1B2E31; }
html.nl.nl-full #nl-side .nlk-w { color:#6FDCA6; } html.nl.nl-full #nl-side .nlk-w.ruby { color:#FF9A90; } html.nl.nl-full #nl-side .nlk-w.amber { color:#FFC25C; } html.nl.nl-full #nl-side .nlx-gap { color:#FF9A90; }
html.nl.nl-full #nl-side :is(.nl-badge, .nl-b).green { background:#12382A; color:#8FE5B8; } html.nl.nl-full #nl-side :is(.nl-badge, .nl-b).amber { background:#40300F; color:#FFCF7D; } html.nl.nl-full #nl-side :is(.nl-badge, .nl-b).ruby { background:#4A201D; color:#FFB4AC; }
html.nl.nl-full #nl-side .nl-face { scrollbar-color:#3A4449 transparent; } html.nl.nl-full #nl-side :focus-visible { outline-color:#FFC25C; }
/* A phone: no pointer, no pen; the details open at the bottom */
html.nl.nl-full.nl-phone #nlfs-bar :is(b, .tl) { display:none; } html.nl.nl-full.nl-phone #nlfs-bar { gap:8px; padding:0 8px; } html.nl.nl-full.nl-phone #nlfs-bar button { padding:0 12px; } html.nl.nl-full.nl-phone #nlfs-ink, html.nl.nl-full.nl-phone #nlfs-veil { display:none !important; } html.nl.nl-full.nl-phone #nlfs-bar button { min-height:40px; }
html.nl.nl-full.nl-phone #nl-side { bottom:0; padding-bottom:calc(12px + env(safe-area-inset-bottom,0px)); border-left:0; border-top:1px solid rgba(160,220,210,.3); max-height:52%; box-sizing:border-box; } html.nl.nl-full.nl-phone #nl-side.open { height:52%; padding-bottom:env(safe-area-inset-bottom,0px); }
html.nl.nl-full.nl-phone .nlb-st { height:calc(100vh - 52px); height:calc(100dvh - 52px); } html.nl.nl-full.nl-phone:not(.nl-full-bare) .nlb-st { height:calc(100dvh - 52px - 94px); } html.nl.nl-full.nl-phone:not(.nl-full-bare):has(#nl-side.open) .nlb-st { height:calc((100dvh - 52px) * .48 - 26px); }
html.nl.nl-full.nl-phone:not(.nl-full-bare) .content { padding-bottom:90px; } html.nl.nl-full.nl-phone:not(.nl-full-bare) .content:has(.nlb-st) { padding-bottom:0; }
@media (max-width:1100px){ #nlfs-bar b { display:none; } #nlfs-bar button { padding:0 11px; } }
/* A phone on its side: the details stand at the right, where there is room to read them */
@media (max-height:500px) and (orientation:landscape){ html.nl.nl-full.nl-phone #nl-side.open { left:auto; right:0; top:52px; bottom:0; width:46%; height:auto; max-height:none; border-radius:0; border-left:1px solid rgba(160,220,210,.3); border-top:0; } html.nl.nl-full.nl-phone:has(#nl-side.open) .content { margin-right:46%; width:54%; padding-bottom:0; } html.nl.nl-full.nl-phone:not(.nl-full-bare):has(#nl-side.open) .nlb-st { height:calc(100dvh - 52px); } html.nl.nl-full.nl-phone #nl-side.open .nl-face > .nl-black { position:static; box-shadow:none; } }
@media (max-width:860px){ html.nl .nlx-fsb span { display:none; } html.nl.nl-phone .nlb-ctl { gap:4px; left:8px; right:8px; justify-content:flex-end; flex-wrap:wrap; pointer-events:none; } html.nl.nl-phone .nlb-ctl button { pointer-events:auto; } html.nl.nl-phone .nlb-ctl > button { padding-left:10px; padding-right:10px; } html.nl.nl-phone .nlb-ctl [data-b="fit"] { min-width:52px; padding-left:4px; padding-right:4px; } html.nl.nl-phone .nlt-t .cmd .nlx-fsb { min-height:40px; min-width:40px; justify-content:center; } }
@media print { #nlfs-bar, #nlfs-ink, #nlfs-veil { display:none !important; } }`);
})();
