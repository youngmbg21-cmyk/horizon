/* ══ NEW LOOK (L+S) · Today › Brain ════════════════════════════════════════
   A dark screen with a brain made of dots. Each bright dot is one key number
   (nl/x-numbers.js); press one and its details open in the side panel.
   IT RESTS UNTIL ASKED. It opens still, every time. Only "Turn" makes it spin,
   and leaving the page stops it. At rest nothing is drawn at all: a press, a
   drag, a zoom or a pointer on a dot wakes it for a moment (wake), and the loop
   ends by itself. Whether it was turning is never remembered.
   The cloud of dots is the one from HaTi. Design rules: docs/LS-DESIGN.md.   */
(function(){
  'use strict';
  if(!window.NLK) return;
  const P = 'nl-today', K = NLK, H = NLP.h, AREAS = K.AREAS, U = () => NLP.ui(P);
  const RING = { ruby:'#FF7A6E', amber:'#FFC25C' }, FONT = 'Inter,system-ui,sans-serif';
  const LOBE = { ai:'ret', sign:'mon', in:'nxt', nego:'sav', read:'yrs', time:'acc', out:'trp', see:'wal', wall:'plc' };

  // ── The shape, made once, the first time the tab is opened ───────────────
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  let dots = [], lines = [], spot = {};
  function shape(){
    if(dots.length) return;
    const R = rng(11), ga = () => (R() + R() + R() - 1.5) / 1.5;
    const lobe = (x, y, z) => { const a = x / 150, b = y / 108, c = z / 178; if(c > .5) return b > -.05 ? 'ai' : 'see'; if(c < -.55) return 'read'; if(b < -.12 && Math.abs(a) > .5 && c > -.5 && c < .45) return 'nego'; if(b > .34 && c > .08 && c < .3) return 'sign'; if(b > .34 && c > -.17 && c <= .08) return 'in'; return null; };
    const put = (x, y, z, l) => dots.push({ x, y, z, area:l ? LOBE[l] : null, heat:0, s:.6 + R() * .8 });
    let n = 0;
    while(n < 1120){
      const u = R() * 2 - 1, th = R() * 6.2832, s = Math.sqrt(1 - u * u), r = .8 + .2 * Math.sqrt(R()); let x = s * Math.cos(th) * 150 * r, y = u * 108 * r, z = s * Math.sin(th) * 178 * r;
      if(y < -62 + Math.max(0, -z - 60) * .15 || (Math.abs(x) < 8 && y > -34)) continue;
      const w = 1 + .05 * Math.sin(x * .09 + z * .02) * Math.sin(z * .085 + y * .06); x *= w; y *= w; z *= w; x += Math.sign(x) * 4; put(x, y, z, lobe(x, y, z)); n++;
    }
    for(let i = 0; i < 130; i++) put((i % 2 ? 1 : -1) * 36 + ga() * 18, -24 + ga() * 14, -8 + ga() * 42, 'wall');
    for(let i = 0; i < 180; i++){ const u = R() * 2 - 1, th = R() * 6.2832, s = Math.sqrt(1 - u * u), r = .82 + .18 * R(), x = s * Math.cos(th) * 96 * r, y = u * 40 * r + Math.sin(x * .12) * 3, z = s * Math.sin(th) * 54 * r; if(y <= 22) put(x, y - 80, z - 118, 'time'); }
    for(let i = 0; i < 72; i++){ const a = R() * 6.2832, r = 13 + R() * 6, y = -72 - R() * 100; put(Math.cos(a) * r, y, -50 + Math.sin(a) * r - (y + 72) * .08, 'out'); }
    const seen = new Set();
    dots.forEach((p, i) => { const b = []; dots.forEach((q, j) => { if(i === j) return; const d = dist(p, q); if(d < 30){ b.push([d, j]); b.sort((a, c) => a[0] - c[0]); if(b.length > 2) b.pop(); } }); b.forEach(([, j]) => { const k = Math.min(i, j) + '_' + Math.max(i, j); if(!seen.has(k)){ seen.add(k); lines.push([i, j]); } }); });
    // Every number has its own place, whether or not the plan has that number today, so none of them ever moves.
    const Q = rng(5), got = [], areaOf = { odds:'ret', lasts:'ret', work:'ret', cost:'mon', trip:'mon', left:'mon', short:'nxt', low:'nxt', back:'nxt', save:'sav', kept:'sav', years:'yrs', yshort:'yrs', big:'acc', add:'acc', pens:'acc', done:'trp', nofit:'trp', wall:'wal', fit:'plc', cheap:'plc', fund:'nxt', saved:'sav', cover:'mon', net:'acc', endnext:'yrs', endfree:'yrs', enddebt:'yrs', endinc:'yrs', endlow:'yrs', own:'acc', mend:'acc' };
    K.IDS.forEach(id => { const pool = dots.filter(p => p.area === areaOf[id]); let best = pool[0], bd = -1; for(let t = 0; t < 60; t++){ const p = pool[Math.floor(Q() * pool.length)], m = got.reduce((m, q) => Math.min(m, dist(p, q)), 1e9); if(m > bd){ bd = m; best = p; } } got.push(best); const o = { x:best.x * 1.04, y:best.y * 1.04, z:best.z * 1.04 }; o.near = dots.map(p => [p, 1 - dist(p, o) / 48]).filter(a => a[1] > 0); spot[id] = o; });
  }

  // ── What is on the screen ────────────────────────────────────────────────
  let nums = [], by = {}, stage = null, cv = null, ctl = null, c = null, keys = null;
  let W = 0, Hh = 0, rot = -1.05, tilt = .2, zoom = 1, panX = 0, panY = 0, panTo = null, spin = false, sel = null, hov = null, area = null, need = false, goal = null, drag = null, tap = null, pulses = [], tick = 0, idle = 1, last = 0, SC = 1, cr = 1, sr = 0, ct = 1, st = 0;
  let on = false, until = 0, sent = false, frames = 0;
  // Zoom: 100% is the normal size. It zooms towards a point, so what is under the mouse stays under it.
  const ZMIN = .6, ZMAX = 4, sv = () => state.lang === 'sv';
  const midX = () => W / 2 + panX, midY = () => Hh * .46 + panY;
  function zoomAt(k, x, y){
    const nz = Math.max(ZMIN, Math.min(ZMAX, zoom * k)); k = nz / zoom; if(!(k > 0) || k === 1) return;
    panTo = null; panX = x - W / 2 - (x - midX()) * k; panY = y - Hh * .46 - (y - midY()) * k; zoom = nz;
    if(Math.abs(zoom - 1) < 1e-6) zoom = 1;   // no wider: a slow pinch is many tiny steps
    if(zoom <= 1){ panX *= .6; panY *= .6; }
    const lx = W * zoom * .5, ly = Hh * zoom * .5; panX = Math.max(-lx, Math.min(lx, panX)); panY = Math.max(-ly, Math.min(ly, panY));
    hov = null; paintZoom(); wake();
  }
  function zoomReset(){ zoom = 1; panX = panY = 0; panTo = null; paintZoom(); wake(); }
  function paintZoom(){ const b = stage && stage.querySelector('[data-b="fit"]'); if(!b) return; const t = Math.round(zoom * 100) + '%'; b.textContent = t; const l = sv() ? `Zoom ${t}. Tryck för normal storlek` : `Zoom ${t}. Press for normal size`; b.title = l; b.setAttribute('aria-label', l);
    [['out', 'Zoom out', 'Zooma ut'], ['in', 'Zoom in', 'Zooma in']].forEach(([k, en, s]) => { const x = stage.querySelector(`[data-b="${k}"]`); x.title = sv() ? s : en; x.setAttribute('aria-label', x.title); }); }
  const calm = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function load(){
    const list = K.list(); if(nums.src === list) return;
    nums = list.map(k => Object.assign({}, k, spot[k.id], { heat:0 })); nums.src = list; by = Object.fromEntries(nums.map(k => [k.id, k]));
    if(sel) sel = by[sel.id] || null; hov = null; pulses = [];
  }
  const col = a => a ? AREAS[a][1] : '#2F6C63';
  const rgba = (h, a) => { const v = parseInt(h.slice(1), 16); return `rgba(${v >> 16 & 255},${v >> 8 & 255},${v & 255},${a})`; };
  const sprites = {};
  const glow = h => { if(sprites[h]) return sprites[h]; const o = document.createElement('canvas'); o.width = o.height = 64; const g = o.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.16, rgba(h, .95)); r.addColorStop(.42, rgba(h, .32)); r.addColorStop(1, rgba(h, 0)); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return sprites[h] = o; };
  const proj = p => { const x = p.x * cr - p.z * sr, z = p.x * sr + p.z * cr, y = p.y * ct - z * st, z2 = p.y * st + z * ct, f = 820 / (820 - z2); return [midX() + x * f * SC, midY() - y * f * SC, f, z2]; };
  const lit = k => (!area || k.area === area) && (!need || k.tone) && (!sel || k === sel || sel.to.includes(k.id));
  const flare = (k, s) => { k.heat = Math.max(k.heat, s); k.near.forEach(([p, w]) => { p.heat = Math.max(p.heat, s * w); }); };
  const curve = (a, b, u) => { const v = 1 - u, m = { x:(a.x + b.x) * .25, y:(a.y + b.y) * .25 - 12, z:(a.z + b.z) * .25 }; return { x:v * v * a.x + 2 * v * u * m.x + u * u * b.x, y:v * v * a.y + 2 * v * u * m.y + u * u * b.y, z:v * v * a.z + 2 * v * u * m.z + u * u * b.z }; };
  const spark = (h, x, y, s, a) => { c.globalAlpha = a; c.drawImage(glow(h), x - s / 2, y - s / 2, s, s); };
  const near01 = (z, o, d) => Math.max(0, Math.min(1, (z + o) / d));

  function draw(){
    cr = Math.cos(rot); sr = Math.sin(rot); ct = Math.cos(tilt); st = Math.sin(tilt); SC = Math.min(W, Hh * 1.15) / 600 * 1.34 * zoom; const S = SC / Math.pow(zoom, .65) * Math.min(1, Math.pow(1.7 / (SC / zoom), .4));
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, W, Hh);
    dots.forEach(p => { p.q = proj(p); }); nums.forEach(k => { k.q = proj(k); k.box = null; });
    c.lineWidth = .6; c.strokeStyle = 'rgba(120,200,188,.085)'; c.beginPath(); lines.forEach(([i, j]) => { const a = dots[i].q, b = dots[j].q; c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }); c.stroke();
    c.globalCompositeOperation = 'lighter';
    lines.forEach(([i, j]) => { const h = Math.max(dots[i].heat, dots[j].heat); if(h < .18) return; c.strokeStyle = rgba(col(dots[i].area || dots[j].area), h * .55); c.lineWidth = .9; c.beginPath(); c.moveTo(dots[i].q[0], dots[i].q[1]); c.lineTo(dots[j].q[0], dots[j].q[1]); c.stroke(); });
    dots.forEach(p => { const q = p.q, d = near01(q[3], 260, 520), s = (1 + p.s * 1.2) * q[2] * S * 1.05; c.globalAlpha = ((p.area ? .32 : .22) + .5 * d) * (area && p.area !== area ? .4 : 1); c.fillStyle = col(p.area); c.fillRect(q[0] - s / 2, q[1] - s / 2, s, s); if(p.heat > .12) spark(col(p.area), q[0], q[1], (5 + p.heat * 16) * q[2] * S, Math.min(1, p.heat)); });
    if(sel) sel.to.forEach(id => { if(!by[id]) return; c.globalAlpha = .6; c.strokeStyle = rgba(col(by[id].area), .75); c.lineWidth = 1.4; c.beginPath(); for(let i = 0; i <= 16; i++){ const q = proj(curve(sel, by[id], i / 16)); if(i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); } c.stroke(); });
    nums.forEach(k => { const q = k.q, d = near01(q[3], 260, 520), l = lit(k), h = k === sel || k === hov ? 1 : k.heat; spark(col(k.area), q[0], q[1], (24 + h * 34) * q[2] * S, l ? .6 + .4 * d : .18);
      if(k.tone && l){ c.globalAlpha = .45 + .5 * d; c.strokeStyle = RING[k.tone]; c.lineWidth = 1.6; c.beginPath(); c.arc(q[0], q[1], (9 + (spin && !calm() ? 1.5 * Math.sin(tick * 2.4) : 0)) * q[2] * S, 0, 6.3); c.stroke(); } });
    pulses.forEach(p => { for(let k = 10; k >= 0; k--){ const q = proj(curve(p.a, p.b, Math.max(0, p.u - k * .022))); spark(col(p.b.area), q[0], q[1], (p.hot ? 22 : 12) * (1 - k / 12) * q[2] * S, (p.hot ? 1 : .45) * (1 - k / 11)); } });
    labels(S);
  }
  // Names and values. The chosen one first, then those that need you, then those nearest; one that would cover another is left out.
  function labels(S){
    c.globalCompositeOperation = 'source-over'; const used = [], linked = k => !!(sel && sel.to.includes(k.id));
    const list = nums.filter(lit).sort((a, b) => (b === sel) - (a === sel) || (b === hov) - (a === hov) || linked(b) - linked(a) || (b.tone === 'ruby') - (a.tone === 'ruby') || b.q[3] - a.q[3]);
    const fs = window.NLFS ? NLFS.k : 1, top = Math.max(54 * fs, ctl.offsetHeight + 18), z = Math.max(1, Math.min(1.25 * fs, SC / zoom / 2.1)), px = v => Math.round(v * z * 2) / 2, f1 = `500 ${px(12)}px ${FONT}`, f2 = `600 ${px(13)}px ${FONT}`, bot = Hh - (keys.offsetHeight + 18);
    list.forEach(k => {
      const q = k.q, hot = k === sel || k === hov, d = near01(q[3], 200, 400); if(q[0] < -6 || q[0] > W + 6 || q[1] < -6 || q[1] > Hh + 6) return;   // zoomed out of the picture
      if(!hot && !sel && !area && !need && k.tone !== 'ruby' && d < .3) return;
      c.font = f1; const nw = c.measureText(k.name).width; c.font = f2; const w = nw + c.measureText(k.val).width + 26, h = px(26);
      let x = q[0] + 12 * q[2] * S, y = q[1] - h / 2; if(x + w > W - 8) x = q[0] - w - 12 * q[2] * S; x = Math.max(8, Math.min(W - w - 8, x)); y = Math.max(top, Math.min(bot - h, y));
      if(!hot && used.some(u => x < u[0] + u[2] + 4 && x + w + 4 > u[0] && y < u[1] + h + 4 && y + h + 4 > u[1])) return;
      used.push([x, y, w]); k.box = [x, y, w, h];
      c.globalAlpha = hot ? 1 : .8 + .2 * d; c.fillStyle = hot ? '#D5E4E0' : '#041615'; c.strokeStyle = k.tone && !hot ? RING[k.tone] : rgba(col(k.area), hot ? 1 : .5); c.lineWidth = hot ? 1.6 : 1; c.beginPath(); if(c.roundRect) c.roundRect(x, y, w, h, 6); else c.rect(x, y, w, h); c.fill(); c.stroke();
      c.textBaseline = 'middle'; c.font = f1; c.fillStyle = hot ? '#04191A' : '#C9DAD6'; c.fillText(k.name, x + 9, y + h / 2 + .5); c.font = f2; c.fillStyle = hot ? '#04191A' : '#fff'; c.fillText(k.val, x + 17 + nw, y + h / 2 + .5);
    });
    c.globalAlpha = 1;
  }
  function step(dt){
    tick += dt;
    if(panTo){ const u = calm() ? 1 : Math.min(1, dt * 4), dx = panTo[0] - panX, dy = panTo[1] - panY; panX += dx * u; panY += dy * u; if(Math.hypot(dx, dy) < 1) panTo = null; }
    if(goal != null){ const d = ((goal - rot + Math.PI) % 6.28319 + 6.28319) % 6.28319 - Math.PI; rot += calm() ? d : d * Math.min(1, dt * 4); if(Math.abs(d) < .01) goal = null; }
    else if(spin && !drag && !sel) rot += dt * .14;
    idle -= dt;
    if(idle <= 0 && !calm()){
      if(sel){ if(!sent){ sel.to.forEach(id => { if(by[id]) pulses.push({ a:sel, b:by[id], u:0, hot:1 }); }); sent = true; } }
      else if(spin){ const a = nums[Math.floor(Math.random() * nums.length)]; if(a && by[a.to[0]]) pulses.push({ a, b:by[a.to[0]], u:0 }); idle = 1.1; }
    }
    pulses = pulses.filter(p => { p.u += dt / (p.hot ? 1 : 1.5); if(p.u >= 1) flare(p.b, p.hot ? .9 : .4); return p.u < 1; });
    dots.forEach(p => { p.heat = p.heat > .002 ? p.heat * Math.pow(.16, dt) : 0; }); nums.forEach(k => { k.heat *= Math.pow(.3, dt); });
    if(spin && !calm() && Math.random() < dt * 6) dots[Math.floor(Math.random() * dots.length)].heat = .55;
  }
  // ── The loop: runs only while there is something to show ─────────────────
  const seen = () => !!stage && stage.isConnected && stage.offsetParent !== null && !document.hidden && NLP.isOn();
  function frame(t){
    if(!seen()){ rest(); return; }
    const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; frames++; step(dt); draw();
    if((spin && !sel) || goal != null || panTo || drag || pulses.length || t < until) requestAnimationFrame(frame); else on = false;
  }
  function wake(ms){ until = Math.max(until, performance.now() + (ms || 60)); if(!on && seen() && W){ on = true; last = performance.now(); requestAnimationFrame(frame); } }
  function turn(v){ spin = !!v; const b = stage && stage.querySelector('[data-b="turn"]'); if(b){ b.textContent = v ? 'Stop' : 'Turn'; b.setAttribute('aria-pressed', String(!!v)); } if(v && sel) K.pick(null); if(seen()) wake(400); }
  const fingers = new Map(); let pinch = null;   // two fingers on a touch screen
  // The page is left: it stops, and it is still when the person comes back.
  function rest(){ on = false; until = 0; pulses = []; goal = null; panTo = null; drag = null; fingers.clear(); pinch = null; if(spin) turn(false); }

  // ── The stage: made once, then moved into the page each time it is drawn ─
  function build(){
    stage = document.createElement('div'); stage.className = 'nlb-st';
    stage.innerHTML = `<canvas role="img" aria-label="A brain made of dots. Each bright dot is a key number. The same numbers are listed in the side panel."></canvas><div class="nlb-ctl"><button type="button" data-b="need" aria-pressed="false">Needs a look</button><button type="button" data-b="turn" aria-pressed="false">Turn</button><span class="z" role="group" aria-label="Zoom"><button type="button" data-b="out" aria-label="Zoom out">−</button><button type="button" data-b="fit">100%</button><button type="button" data-b="in" aria-label="Zoom in">+</button></span>${NLP.fullBtn ? NLP.fullBtn() : ''}</div><div class="nlb-key" role="group" aria-label="Parts of the plan"></div>`;
    cv = stage.firstChild; ctl = cv.nextElementSibling; c = cv.getContext('2d'); keys = stage.lastChild;
    stage.querySelector('.nlb-ctl').addEventListener('click', e => { const b = e.target.closest('[data-b]'); if(!b) return; const k = b.dataset.b;
      if(k === 'turn') turn(!spin); else if(k === 'need'){ need = !need; area = null; drawKeys(); K.pick(null); wake(); } else if(k === 'fit') zoomReset(); else zoomAt(k === 'in' ? 1.2 : 1 / 1.2, W / 2, Hh * .46); });
    // The wheel, and a pinch on a touchpad (the browser sends it as a wheel with Ctrl). The page stays still.
    stage.addEventListener('wheel', e => { e.preventDefault(); const r = cv.getBoundingClientRect(), d = Math.max(-240, Math.min(240, e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 240 : 1))); if(d) zoomAt(Math.exp(-d * (e.ctrlKey ? .012 : .0015)), e.clientX - r.left, e.clientY - r.top); }, { passive:false });
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(t => stage.addEventListener(t, e => e.preventDefault()));
    ['touchstart', 'touchmove'].forEach(t => cv.addEventListener(t, e => { if(e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive:false }));
    const two = () => { const [a, b] = [...fingers.values()], r = cv.getBoundingClientRect(); return { d:Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, x:(a[0] + b[0]) / 2 - r.left, y:(a[1] + b[1]) / 2 - r.top }; };
    const lift = e => { fingers.delete(e.pointerId); const was = !!pinch; if(fingers.size < 2) pinch = null; if(was){ drag = null; tap = null; cv.className = ''; } return was; };
    keys.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if(!b) return; area = area === b.dataset.a ? null : b.dataset.a; const now = area; need = false; K.pick(null); area = now; drawKeys(); if(area){ const m = nums.filter(k => k.area === area); if(m[0]) goal = Math.atan2(m[0].x, m[0].z); m.forEach(k => flare(k, 1)); } wake(2600); });
    const at = e => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; const hit = nums.filter(k => k.box && x >= k.box[0] && x <= k.box[0] + k.box[2] && y >= k.box[1] && y <= k.box[1] + k.box[3]); if(hit.length) return hit.includes(sel) ? sel : hit[0]; let d = e.pointerType === 'touch' ? 28 : 20, b = null; nums.forEach(k => { if(!k.q || !lit(k)) return; const m = Math.hypot(k.q[0] - x, k.q[1] - y); if(m < d){ d = m; b = k; } }); return b; };
    cv.addEventListener('pointerdown', e => { if(e.button) return; if(e.pointerType === 'touch'){ fingers.set(e.pointerId, [e.clientX, e.clientY]); if(fingers.size === 2){ drag = null; tap = null; pinch = two(); return; } if(fingers.size > 2) return; } drag = { x:e.clientX, y:e.clientY, r:rot, t:tilt, m:0, k:at(e) }; try { cv.setPointerCapture(e.pointerId); } catch(_){} wake(); });
    cv.addEventListener('pointermove', e => { if(fingers.has(e.pointerId)) fingers.set(e.pointerId, [e.clientX, e.clientY]); if(pinch && fingers.size === 2){ const n = two(); zoomAt(n.d / pinch.d, n.x, n.y); panX += n.x - pinch.x; panY += n.y - pinch.y; pinch = n; return; } if(drag){ const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.m = Math.max(drag.m, Math.hypot(dx, dy)); if(drag.m > 5){ goal = null; hov = null; rot = drag.r - dx * .007; if(e.pointerType !== 'touch') tilt = Math.max(-.4, Math.min(1, drag.t + dy * .005)); cv.className = 'grab'; } } else if(e.pointerType !== 'touch'){ const h = at(e); cv.className = h ? 'hot' : ''; if(h !== hov){ hov = h; wake(); } } });
    cv.addEventListener('pointerup', e => { if(lift(e)) return; const d = drag; drag = null; cv.className = ''; tap = d && d.m <= 5 ? d : null; });
    // The press acts on the click that follows, so on a phone the same tap can never land on the sheet it opens.
    cv.addEventListener('click', () => { const d = tap; tap = null; if(!d) return; if(d.k) K.pick(d.k === sel ? null : d.k.id); else if(sel) K.pick(null); if(d.k && sel && document.documentElement.classList.contains('nl-phone') && NLP.openSheet) NLP.openSheet(); });
    cv.addEventListener('pointercancel', e => { lift(e); drag = null; }); cv.addEventListener('pointerleave', () => { if(!drag && hov){ hov = null; wake(); } });
    const fit = () => { const r = stage.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); if(r.width < 40 || (r.width === W && r.height === Hh)) return; W = r.width; Hh = r.height; cv.width = Math.round(W * d); cv.height = Math.round(Hh * d); c.setTransform(d, 0, 0, d, 0, 0); wake(); };
    if(window.ResizeObserver) new ResizeObserver(fit).observe(stage); stage.fit = fit;
    if(window.IntersectionObserver) new IntersectionObserver(e => { if(!e[e.length - 1].isIntersecting) rest(); else wake(); }).observe(stage);
    document.addEventListener('visibilitychange', () => { if(document.hidden) rest(); else wake(); });
    if(document.fonts && document.fonts.ready) document.fonts.ready.then(() => wake());
  }
  function drawKeys(){ keys.innerHTML = Object.keys(AREAS).filter(a => nums.some(k => k.area === a)).map(a => `<button type="button" data-a="${a}" aria-pressed="${area === a}">${K.dot(AREAS[a][1])}${H(AREAS[a][0])}</button>`).join(''); const b = stage.querySelector('[data-b="need"]'); b.setAttribute('aria-pressed', String(need)); }

  // Zoomed in, the chosen number may turn to a place outside the picture: the picture moves to it.
  function reach(k){
    if(zoom <= 1) return; const was = rot, p = [panX, panY]; rot = goal; cr = Math.cos(rot); sr = Math.sin(rot); ct = Math.cos(tilt); st = Math.sin(tilt); SC = Math.min(W, Hh * 1.15) / 600 * 1.34 * zoom; const q = proj(k); rot = was;
    if(q[0] < W * .2 || q[0] > W * .8 || q[1] < Hh * .2 || q[1] > Hh * .75) panTo = [p[0] + W / 2 - q[0], p[1] + Hh * .46 - q[1]];
  }
  // A number was chosen or let go (here, in the side panel, or with Esc).
  function choose(id){
    if(!stage) return; const k = id && by[id] || null; if(k === sel) return;
    sel = k; area = null; if(k && need && !k.tone) need = false; drawKeys();
    if(k){ if(spin) turn(false); goal = Math.atan2(k.x, k.z) + .25; reach(k); flare(k, 1); idle = .35; sent = false; }
    wake(2600);
  }
  K.tabs.brain = choose;

  // ── The tab ──────────────────────────────────────────────────────────────
  function wire(body){
    if(!K.hasPlan() || !K.list().length) return;
    shape(); if(!stage) build(); load(); drawKeys(); paintZoom(); body.querySelector('.nlb-host').replaceWith(stage);
    const id = U().chosen; if((id || null) !== (sel ? sel.id : null)) choose(id); stage.fit(); wake();
  }
  function overview(){
    if(!K.hasPlan()) return K.noPlan();
    const list = K.list(), k = list.find(x => x.id === U().chosen), a = k && AREAS[k.area];
    const row = x => K.row(x.id, x.name, x.val, x.tone, K.dot(AREAS[x.area][1]));
    if(k) return { headline:H(k.head), graphic:`<p class="nlk-at">${K.dot(a[1])}${H(a[0])}</p>${K.big(k.val, k.say, k.tone)}${K.strip(k.bar, k.tone, k.good)}${NLMN.boxHtml(NLMN.byCard(k.id))}${K.facts(k.rows)}${NLMN.itemsHtml(k.id)}${K.rows('Connected to', k.to.map(id => row(list.find(x => x.id === id))).join(''))}`, groups:[],
      button:k.id === 'cover' && K.addSaved() || { label:`Open ${K.pageName(k.page)}`, onclick:`NLK.open('${k.id}')` }, links:[{ label:'Back to all numbers', short:'All numbers', onclick:'NLK.pick()' }] };
    const of = t => list.filter(x => x.tone === t), r = of('ruby').length, w = of('amber').length;
    return { headline:r || w ? `${r ? `${r} of ${list.length} numbers ${r === 1 ? 'needs' : 'need'} you` : 'Nothing needs you'}${w ? `, ${w} to watch` : ''}.` : 'All your numbers look good.', graphic:`<p class="nl-say">${K.cause()}Press a number, or a bright dot, to see its details.</p>${K.rows('Needs you', of('ruby').map(row).join(''))}${K.rows('To watch', of('amber').map(row).join(''))}${K.rows('Doing well', of('').map(row).join(''))}`, groups:[] };
  }
  NLP.addTab(P, { key:'brain', label:'Brain', render:() => K.hasPlan() && K.list().length ? '<div class="nlb-host"></div>' : NLP.empty('Add what comes in and your costs first. Then each number shows here.', NLP.pill('Set up your plan', "NLP.go('nl-yourplan')")), wire, overview });
  // For the tests: how many times it has drawn, and whether it is turning.
  window.NLB = { state:() => ({ frames, spin, on, sel:sel && sel.id, need, area, zoom, pan:[panX, panY], rot, at:nums.map(k => ({ id:k.id, q:k.q, box:k.box })) }) };

  NLP.css('nlb-css', `
html.nl .nlb-st { position:relative; height:max(420px, calc(100vh - 49px - var(--nl-head-h, 68px) - 32px)); background:radial-gradient(ellipse at 50% 42%,#0A302F 0,#04191A 62%,#031213 100%); border-radius:12px; overflow:hidden; }
html.nl .nlx-brain { margin-bottom:-30px; }
html.nl .nlb-st canvas { position:absolute; inset:0; width:100%; height:100%; display:block; cursor:grab; touch-action:pan-y; } html.nl .nlb-st canvas.grab { cursor:grabbing; } html.nl .nlb-st canvas.hot { cursor:pointer; }
html.nl .nlb-ctl { position:absolute; right:12px; top:12px; display:flex; gap:6px; } html.nl .nlb-ctl .z { display:flex; } html.nl .nlb-ctl .z button { border-radius:0; margin-left:-1px; } html.nl .nlb-ctl .z button:first-child { border-radius:999px 0 0 999px; margin:0; } html.nl .nlb-ctl .z button:last-child { border-radius:0 999px 999px 0; } html.nl .nlb-ctl .z button:focus-visible { position:relative; z-index:1; } html.nl .nlb-ctl [data-b="fit"] { min-width:58px; padding:6px 8px; font-variant-numeric:tabular-nums; }
html.nl .nlb-key { position:absolute; left:12px; right:12px; bottom:12px; display:flex; flex-wrap:wrap; gap:6px; justify-content:center; }
html.nl .nlb-st button { white-space:nowrap; background:rgba(4,25,26,.82); color:#D5E4E0; border:1px solid rgba(160,220,210,.26); border-radius:999px; font:500 13px/1.4 var(--nl-sans); padding:6px 13px; min-height:34px; cursor:pointer; } html.nl .nlb-key button { display:inline-flex; align-items:center; font-size:12.5px; padding:6px 11px; } html.nl .nlb-key .nlk-d { margin-right:7px; box-shadow:none; }
html.nl .nlb-st button:hover { border-color:rgba(160,220,210,.7); } html.nl .nlb-st button[aria-pressed="true"] { background:#D5E4E0; color:#04191A; } html.nl .nlb-st button:focus-visible { outline:2px solid #FFC25C; outline-offset:2px; }
html.nl.nl-phone .nlb-st { height:max(340px, calc(100vh - 47px - var(--nl-head-h, 94px) - 58px - 126px - 30px)); }
html.nl.nl-phone .nlb-key { flex-wrap:nowrap; overflow-x:auto; justify-content:flex-start; left:0; right:0; padding:0 12px; scrollbar-width:none; } html.nl.nl-phone .nlb-key button { flex:none; min-height:40px; } html.nl.nl-phone .nlb-ctl button { min-height:40px; min-width:40px; }
`);
})();
