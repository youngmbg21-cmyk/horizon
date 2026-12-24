/* ══ NEW LOOK (L+S) · The four doors ═══════════════════════════════════════
   The menu: Today · Money · Future · Papers, and Settings at the right. Each
   door has at most four tabs. The pages behind them are still nl/today.js,
   nl/money.js and so on; this file only says which page sits behind which tab,
   and draws the head row and the row of number cards (KPIs) under it.
     NLP.view(panel, tab)          open a page on a tab (the way every link goes)
     NLP.kpiRow('panel/tab', fn)   the cards of one page: fn() → [NLP.kpi({…}), …]
     NLP.placeOf(panel, tab)       "Money · This month", for texts and links
   Only the new look. Design rules: docs/LS-DESIGN.md.                        */
(function(){
  'use strict';
  if(!window.NLP) return;
  const H = NLP.h;

  // tabs: [label, page, the page's own tab, sub-views that belong under it]
  const DOORS = NLP.DOORS = [
    { key:'today', label:'Today', mark:['bullseye','green'], tabs:[['Overview','nl-today','now',['review']], ['Brain','nl-today','brain'], ['Terminal','nl-today','terminal']] },
    { key:'money', label:'Money', mark:['credit-card','steel'], tabs:[
      ['This month','nl-money','plan',['bank','history','waiting']], ['Next 12 months','nl-money','forecast'], ['Trips','nl-plans','trips'], ['Years ahead','nl-money','years']] },
    { key:'future', label:'Future', mark:['compass','violet'], tabs:[
      ['Retirement','nl-future','runway',['wall','family']], ['Accounts','nl-future','accounts',['networth']], ['Try a change','nl-future','change',['goals']], ['Places','nl-plans','places']] },
    { key:'papers', label:'Papers', mark:['card-index-dividers','amber'], tabs:[['Papers','nl-notebook','papers']] },
    { key:'settings', label:'Settings', mark:['gear','grey'], tabs:[['Your plan','nl-yourplan',''], ['This app','nl-settings','app']] },
  ];
  // Names of the views that have no tab of their own.
  const SUB = { 'nl-today/review':'Full review', 'nl-money/bank':'Bank files', 'nl-money/history':'Changes to the plan', 'nl-money/waiting':'Waiting for you two', 'nl-future/goals':'Goals', 'nl-future/wall':'Life wall', 'nl-future/family':'If something happens', 'nl-future/networth':'Your home and net worth' };
  const first = d => d.tabs[0];
  const same = (t, panel, tab) => t[1] === panel && (!t[2] || t[2] === tab || (t[3] || []).includes(tab));
  // { door, tab, sub } of a page. A page with no known tab belongs to the first tab that shows it.
  NLP.viewOf = function(panel, tab){
    for(const d of DOORS){ const t = d.tabs.find(x => same(x, panel, tab)); if(t) return { door:d, tab:t, sub:t[2] && t[2] !== tab && SUB[panel + '/' + tab] ? SUB[panel + '/' + tab] : null }; }
    for(const d of DOORS){ const t = d.tabs.find(x => x[1] === panel); if(t) return { door:d, tab:t, sub:null }; }
    return null;
  };
  NLP.doorOf = panel => { const v = NLP.viewOf(panel, NLP.ui(panel).tab); return v ? v.door.key : panel === 'nl-cando' || panel === 'nl-setup' ? 'settings' : null; };
  NLP.placeOf = function(panel, tab){ const v = NLP.viewOf(panel, tab); if(!v) return ''; return v.door.label + (v.door.tabs.length > 1 ? ' · ' + v.tab[0] : '') + (v.sub ? ' · ' + v.sub : ''); };
  NLP.defaultTab = panel => { for(const d of DOORS){ const t = d.tabs.find(x => x[1] === panel); if(t) return t[2]; } return ''; };

  // Names of tabs from before the four doors (remembered on a device, or in an old link).
  const WAS = { 'nl-today/how':'now', 'nl-today/needs':'now', 'nl-today/week':'now', 'nl-future/compare':'change', 'nl-settings/general':'app', 'nl-settings/assistant':'app', 'nl-settings/sync':'app', 'nl-yourplan/all':'', 'nl-yourplan/needed':'', 'nl-yourplan/optional':'', 'nl-yourplan/done':'', 'nl-plans/goals':'trips', 'nl-plans/life':'trips' };
  const MOVED = { 'nl-plans/goals':['nl-future','goals'], 'nl-plans/life':['nl-future','change'] };
  NLP.tabNow = (panel, tab) => { const k = panel + '/' + tab; return k in WAS ? WAS[k] : tab; };
  NLP.view = function(panel, tab, keep){
    const mv = MOVED[panel + '/' + tab]; if(mv) [panel, tab] = mv; else if(tab) tab = NLP.tabNow(panel, tab);
    const u = NLP.ui(panel);
    if(!keep){ u.chosen = null; u.open = null; u.edit = null; if(u.from){ u.from = 0; NLP.ui('fix').pick = null; }   /* Next 12 months opens from today */ if(u.adding) u.adding = null; }
    if(tab) u.tab = tab;
    if(panel === 'nl-notebook' && window.NBK && NBK.home) NBK.home();
    if(state.activePanel === panel){ if(window.nlFlip && (nlFace() === 'chat' || nlLeaf && nlLeaf())) nlFlip('overview'); NLP.renderPage(panel); } else NLP.go(panel);
    if(window.nlSyncBar) nlSyncBar();
    const c = document.querySelector('#app .content'); if(c) c.scrollTop = 0;
  };
  // A device last left on Plans › Goals or Life changes opens where those live now.
  { const u = NLP.ui('nl-plans'), mv = MOVED['nl-plans/' + u.tab]; if(mv){ u.tab = 'trips'; NLP.ui(mv[0]).tab = mv[1]; const b0 = NLP.boot; NLP.boot = function(){ b0.apply(this, arguments); if(NLP.isOn() && state.activePanel === 'nl-plans') NLP.go(mv[0]); }; } }
  NLP.openDoor = key => { const d = DOORS.find(x => x.key === key); if(d) NLP.view(first(d)[1], first(d)[2]); };

  // ── The number cards ─────────────────────────────────────────────────────
  NLP.C = { g:'#3A8A62', a:'#E0A63C', r:'#C2453B', s:'#6F86BF', v:'#7A44B8', n:'#DFE0E4', m:'#9FD4C2' };
  // How this works, for the page that is open: what it shows, where the numbers come from, what a press does.
  const HOW = {
    'nl-today/now':['How Today works', 'The four cards sum up your plan. Press one to open its page.', 'The list shows what needs you, most pressing first. Several warnings with one cause share one row.'],
    'nl-today/brain':['How Brain works', 'Each bright dot is one of the numbers on your pages, in the colour of its part of the plan. Press one to see here what it means and what it is made of.', 'A red or amber ring means it needs a look. Lines run to the numbers it is connected to.', 'It stays still until you press Turn, and it stops when you leave the page.'],
    'nl-today/terminal':['How Terminal works', 'Every key number on one screen. Press a line, or type its code or a word at the top. The arrow keys move in the list. This panel then says what the number means.', 'The trends show your plan ahead, not the past.', 'Try a change runs your whole plan again with it. Nothing is saved until you press the black button. Back to my plan, in the yellow bar, takes it away.'],
    'nl-today/review':['How the full review works', 'Horizon reads your whole plan and sorts it into what goes well, what needs care and what to do next. Every line says which number it rests on.'],
    'nl-money/plan':['How This month works', 'Your plan’s lines are gathered in groups. Press a group to see its lines, and a line to change it.', 'Ends says how long a line stays. After its last month the plan drops it by itself. For a debt, type what is left to pay and the interest, and Horizon works out the month.', 'On an income you can say whose it is, and if it comes every month, once a year or one time.', 'What comes in, less costs, trips and saving, is what is left. It goes to the Fun Fund.'],
    'nl-money/forecast':['How Next 12 months works', 'The green bars are what the Fun Fund holds at the end of each month. What is left one month carries over to the next.', 'The blue bars are your savings: what you have saved so far (Future, Accounts), plus what you put aside each month.', 'Below zero means the month is short.', 'Start from moves the whole page to 12 months from a later month, up to a year ahead. What you have built up by then comes with it. Your plan is not changed.'],
    'nl-money/years':['How Years ahead works', 'Whole years, in today’s money, from your plan. Years that are the same share one line.', 'What ends, and when shows every line with an end. A bar that fades is an estimate you can move. Press a line to see what it frees, or what goes missing.', 'A change can count for one year or for that year and on.'],
    'nl-money/bank':['How bank files work', 'The file is read on this device. Horizon sorts each row and compares it with your plan. It never changes the plan by itself.'],
    'nl-money/waiting':['How Waiting for you two works', 'One of you proposes a change, the other says yes or no. Nothing changes before the yes.'],
    'nl-plans/trips':['How Trips works', 'A trip’s costs count in the month you pay them. A trip fits when the Fun Fund stays above zero.'],
    'nl-future/runway':['How Retirement works', 'Your accounts and saving grow each year until you retire, then pay for your life. The chart is one likely path.', 'The odds test your plan against 1 000 different futures on the market, shown as a number out of 100.'],
    'nl-future/wall':['How the life wall works', 'Each brick is a part of your life. Green holds, amber wobbles, red runs short.'],
    'nl-future/family':['How If something happens works', 'It shows what the one who is left gets, pays and does first. Choose who at the top.', 'It uses each month of your plan, your papers and whose each income is. What is not known is said, never guessed.', 'Trying other children or another country does not change your plan.'],
    'nl-future/accounts':['How Accounts works', 'Each account is what it holds now, plus what you add, with its own growth until you retire. It is an estimate.'],
    'nl-future/networth':['How your home and net worth work', 'The value minus the mortgage is your net worth in the home. The mortgage is the same loan as on its line in This month. The home is not in your retirement odds unless you choose to sell it.'],
    'nl-future/change':['How Try a change works', 'Horizon runs your whole plan again with the change and shows both side by side. Nothing is saved until you press the black button.'],
    'nl-future/goals':['How goals work', 'Say a goal in your own words. Horizon lists the changes it needs, and you apply them when you agree.'],
    'nl-plans/places':['How Places works', 'Each place’s monthly cost is set against your retirement income. Up to 70% fits.'],
    'nl-notebook/papers':['How Papers works', 'Letters, notes, decisions and reports in one list. Files stay on this device, and the assistant can read and quote them.'],
    'nl-yourplan/':['How Your plan works', 'Everything your plan rests on, in six parts. An orange dot means something is missing.'],
    'nl-settings/app':['How This app works', 'How Horizon looks, speaks, keeps your data safe and thinks. Press a line and change it in this panel.'],
  };
  NLP.howOf = () => { const p = typeof state !== 'undefined' && state.activePanel, spec = NLP.page && NLP.page(p); if(!spec) return null;
    const x = HOW[p + '/' + (NLP.ui(p).tab || NLP.defaultTab(p) || '')] || HOW[p + '/' + (NLP.defaultTab(p) || '')]; return x ? { title:x[0], lines:x.slice(1) } : null; };

  // Tiny pictures: a share bar, a row of parts, a line.
  NLP.track = (...p) => `<span class="nl-tr">${p.map(x => `<i style="width:${Math.max(0, Math.min(100, x[0])).toFixed(1)}%;background:${x[1]}"></i>`).join('')}</span>`;
  NLP.cells = colours => colours.map(c => `<i style="background:${c}"></i>`).join('');
  // A small line in pieces, each in the colour of its own value. A piece changes colour where the line crosses zero, or else halfway between two points.
  // P: the points [x, y], v: their values, hue(i): the colour of point i. Gives [{ c, d }], ready for <path>.
  NLP.pieces = (P, v, hue) => {
    const ix = v.map((x, i) => i).filter(i => v[i] != null), out = [], at = q => q[0].toFixed(1) + ' ' + q[1].toFixed(1);
    const cut = (a, b) => { const f = (v[a] < 0) !== (v[b] < 0) ? v[a] / (v[a] - v[b]) : .5; return [P[a][0] + (P[b][0] - P[a][0]) * f, P[a][1] + (P[b][1] - P[a][1]) * f]; };
    ix.forEach((i, j) => { const q = P[i], from = j ? cut(ix[j - 1], i) : q, to = j < ix.length - 1 ? cut(i, ix[j + 1]) : q, c = hue(i), l = out[out.length - 1]; if(l && l.c === c) l.d += `L${at(q)}L${at(to)}`; else out.push({ c, d:`M${at(from)}L${at(q)}L${at(to)}` }); });
    return out;
  };
  // hue(i): the colour of each point, when the line is not one colour.
  NLP.spark = (v, c, hue) => { if(!v || v.length < 2) return ''; const a = Math.min(...v), z = Math.max(...v), y = x => 22 - (x - a) / ((z - a) || 1) * 19; return `<svg viewBox="0 0 160 26" preserveAspectRatio="none">${NLP.pieces(v.map((x, i) => [i * 160 / (v.length - 1), y(x)]), v, hue || (() => c)).map(p => `<path d="${p.d}" fill="none" stroke="${p.c}" stroke-width="2" vector-effect="non-scaling-stroke"/>`).join('')}</svg>`; };
  // { icon, tone, label, value, note, noteTone, graphic, go (onclick), hint }
  // A card that counts things: after its press the side panel lists them by name (NLMN.show in nl/x-meaning.js).
  NLP.kpi = k => { const tag = k.go ? 'button' : 'div', go = k.go && k.id && window.NLMN && NLMN.counts(k.id) ? (k.id === 'kept' ? (NLMN.items('kept').length ? "NLMN.show('kept')" : k.go) : `${k.go};NLMN.show('${k.id}')`) : k.go;
    return `<${tag} class="nl-kpi"${k.go ? ` type="button" onclick="${H(go)}"` : ''}><span class="l">${NLP.mk(k.icon, k.tone)}<span>${H(k.label)}</span></span><b>${H(k.value)}</b><span class="n ${k.noteTone || 'grey'}">${H(k.note || '')}</span><span class="g" aria-hidden="true" data-tip="${H(`${k.label}\nNow: ${k.value}${k.note ? `\n${String(k.note).charAt(0).toUpperCase() + String(k.note).slice(1)}` : ''}`)}">${k.graphic || ''}</span></${tag}>`; };
  const rows = {};
  NLP.kpiRow = (key, fn) => { rows[key] = fn; };
  // The same cards as plain facts (value, words, tone…), for Brain and Terminal: one source, so they can never differ from the pages.
  NLP.cardsOf = key => { const fn = rows[key], draw = NLP.kpi; if(!fn) return []; NLP.kpi = k => k; try { return (fn() || []).filter(Boolean); } catch(err){ console.warn('[nl] number cards', key, err); return []; } finally { NLP.kpi = draw; } };

  // ── The head row ─────────────────────────────────────────────────────────
  NLP.dressDoor = function(head, panel, tab){
    const v = NLP.viewOf(panel, tab); if(!v) return;
    const d = v.door, h1 = head.querySelector('.nl-title');
    const ph = document.createElement('div'); ph.className = 'nl-ph'; ph.innerHTML = NLP.mk(d.mark[0], d.mark[1]);
    h1.textContent = d.label; h1.before(ph); ph.appendChild(h1);
    if(d.tabs.length > 1) ph.insertAdjacentHTML('afterend', `<div class="nl-tabs-row" role="tablist" aria-label="${H(d.label)}">${d.tabs.map(t => `<button type="button" role="tab" class="nl-tab${t === v.tab ? ' on' : ''}" aria-selected="${t === v.tab}" onclick="NLP.view('${t[1]}','${t[2]}')">${H(t[0])}</button>`).join('')}</div>`);
    const on = head.querySelector('.nl-tab.on'); if(on && on.offsetLeft + on.offsetWidth > on.parentNode.clientWidth) on.parentNode.scrollLeft = on.offsetLeft - 12;
    let at = head;
    if(v.sub && tab !== 'wall' && tab !== 'family'){
      head.insertAdjacentHTML('afterend', `<div class="nl-crumb"><button type="button" class="nl-gp" onclick="NLP.view('${v.tab[1]}','${v.tab[2]}')">‹ ${H(v.tab[0])}</button><h2>${H(v.sub)}</h2></div>`);
      at = head.nextSibling;
    }
    const fn = rows[panel + '/' + tab]; if(!fn) return;
    let list = []; try { list = (fn() || []).filter(Boolean); } catch(err){ console.warn('[nl] number cards', panel, tab, err); }
    if(list.length) at.insertAdjacentHTML('afterend', `<div class="nl-kpis n${list.length}">${list.join('')}</div>`);
  };

  // ── The bar: how money is shown, one menu ────────────────────────────────
  const btn = () => document.getElementById('nl-money-btn'), pop = () => document.getElementById('nl-money-pop');
  const lens = () => (state.displayMode || 'real') === 'real' ? 'Today’s money' : 'Future money';
  function drawMoney(){
    const b = btn(), p = pop(); if(!b || !p || typeof state === 'undefined') return;
    b.innerHTML = `${H(state.currency || 'SEK')}<span class="nl-lens"> · ${H(lens())}</span> ▾`;
    const seg = (label, list, cur, fn) => `<div class="nl-seg" role="group" aria-label="${label}">${list.map(x => `<button type="button" aria-pressed="${x[0] === cur}" onclick="${fn}('${x[0]}')">${H(x[1])}</button>`).join('')}</div>`;
    p.innerHTML = `<b>How money is shown</b>${seg('Currency', hzCurrencies().map(c => [c, c]), state.currency, 'applyCurrency')}${NLP.curSelect()}${seg('Today’s or future money', [['real','Today’s money'],['nominal','Future money']], state.displayMode || 'real', 'applyDisplayMode')}<span class="sub">Today’s money takes out ${H(state.inflationRate)}% inflation a year, so money then buys what it buys now.</span>`;
  }
  NLP.curSelect = () => `<select id="nl-cur-more" class="nl-cur-more" data-nl-keep="no" aria-label="Another currency" onchange="NLP.pickCurrency(this.value)"><option value="">Another currency…</option>${hzAllCurrencies().filter(c => !hzCurrencies().includes(c.code)).map(c => `<option value="${c.code}">${H(c.name)} (${c.code})</option>`).join('')}</select>`;
  NLP.pickCurrency = async c => { if(!c) return; const ok = await hzPickCurrency(c); if(!ok) NLP.toast(`Today’s rate for ${c} couldn’t be fetched, so nothing changed. Try again when you are online.`, 'warn'); drawMoney(); setTimeout(() => NLP.rerender(), 30); };
  const close = () => { const p = pop(); if(p) p.hidden = true; const b = btn(); if(b) b.setAttribute('aria-expanded', 'false'); };
  window.nlMoneyMenu = function(){ const p = pop(); if(!p) return; if(!p.hidden){ close(); return; } drawMoney(); p.hidden = false; btn().setAttribute('aria-expanded', 'true'); };
  document.addEventListener('click', e => { const p = pop(); if(p && !p.hidden && !(e.target.closest && e.target.closest('#nl-money-pop,#nl-money-btn')) && document.contains(e.target)) close(); });
  document.addEventListener('keydown', e => { const p = pop(); if(e.key === 'Escape' && p && !p.hidden){ close(); e.nlDone = true; const b = btn(); if(b) b.focus(); } }, true);
  if(typeof bus !== 'undefined'){ bus.on('state:changed', drawMoney); bus.on('panel:changed', () => { close(); drawMoney(); }); }
  if(typeof renderPanel === 'function'){ const was = renderPanel; renderPanel = function(){ const r = was.apply(this, arguments); drawMoney(); return r; }; }   // a new currency or money view redraws the open page: the bar follows
  drawMoney();

  // ── "+ Add": one button that asks which kind ──────────────────────────────
  NLP.addMenu = (label, items) => `<span class="nl-addw"><button type="button" class="nl-gp" aria-haspopup="true" aria-expanded="false" onclick="NLP.openMenu(this)">${H(label)}</button><span class="nl-pop nl-addpop" hidden>${items.map(x => `<button type="button" class="nl-opt" onclick="NLP.closeMenus();${H(x.go)}">${NLP.mk(x.icon, 'grey', 's')}<span><b>${H(x.label)}</b><span class="sub">${H(x.sub || '')}</span></span></button>`).join('')}</span></span>`;
  NLP.closeMenus = () => { let n = 0; document.querySelectorAll('.nl-addpop:not([hidden])').forEach(p => { p.hidden = true; n++; p.previousElementSibling.setAttribute('aria-expanded', 'false'); }); return n; };
  NLP.openMenu = b => { const p = b.nextElementSibling, was = !p.hidden; NLP.closeMenus(); if(was) return; p.hidden = false; b.setAttribute('aria-expanded', 'true'); const f = p.querySelector('button'); if(f) f.focus(); };
  document.addEventListener('click', e => { if(!(e.target.closest && e.target.closest('.nl-addw'))) NLP.closeMenus(); });
  document.addEventListener('keydown', e => { if(e.key !== 'Escape') return; const b = document.querySelector('.nl-addw [aria-expanded="true"]'); if(b && NLP.closeMenus()){ e.nlDone = true; b.focus(); } }, true);

  // ── The quiet waves over the side panel ──────────────────────────────────
  (function(){
    const side = document.getElementById('nl-side'); if(!side || side.querySelector('.nl-wave')) return;
    let p = '';
    for(let i = 0; i < 15; i++){ let d = ''; for(let x = 0; x <= 340; x += 10) d += (x ? 'L' : 'M') + x + ' ' + (38 + Math.sin(x / 54 + i * .17) * (8 + i * 1.7) + Math.cos(x / 31 - i * .12) * 7).toFixed(1); p += `<path d="${d}" stroke="hsl(${165 + i * 10} 42% 58%)" stroke-opacity="${(.36 - i * .012).toFixed(2)}" fill="none"/>`; }
    side.insertAdjacentHTML('afterbegin', `<svg class="nl-wave" viewBox="0 0 340 96" preserveAspectRatio="none" aria-hidden="true">${p}</svg>`);
  })();

  NLP.css('nl-doors-css', `
.nl-mk { display:inline-flex; align-items:center; justify-content:center; width:34px; height:34px; border-radius:50%; flex:none; position:relative; }
.nl-mk svg { width:19px; height:19px; display:block; }
.nl-mk.s { width:22px; height:22px; background:transparent; } .nl-mk.s svg { width:17px; height:17px; }
.nl-mk.owed::after { content:''; position:absolute; right:-2px; top:-2px; width:10px; height:10px; border-radius:50%; background:#C98A14; border:2px solid #fff; box-sizing:content-box; width:8px; height:8px; }
.nl-mk.t-green { background:#DFF2E7; } .nl-mk.t-amber { background:#FBEEDB; } .nl-mk.t-ruby { background:#FBE5E3; } .nl-mk.t-steel { background:#E6ECF6; } .nl-mk.t-violet { background:#F2EDFA; } .nl-mk.t-pink { background:#FBEAF3; } .nl-mk.t-grey { background:#F0F0F3; }
.nl-sap { display:inline-flex; align-items:center; justify-content:center; width:22px; height:22px; border-radius:50%; flex:none; margin-top:1px; }
.nl-sap svg { width:13px; height:13px; fill:none; stroke:#fff; stroke-width:2.6; stroke-linecap:round; stroke-linejoin:round; }
.nl-sap.green { background:#3A8A62; } .nl-sap.amber { background:#C98A14; } .nl-sap.ruby { background:#C2453B; } .nl-sap.steel { background:#6F86BF; }
.nl-cell { display:flex; gap:11px; align-items:flex-start; min-width:0; } .nl-cell.mid { align-items:center; } .nl-cell > div { min-width:0; flex:1; }
.nl-b::before, .nl-badge::before { content:''; width:6px; height:6px; border-radius:50%; background:currentColor; opacity:.75; flex:none; }
.nl-badge { display:inline-flex; align-items:center; gap:6px; padding:2px 10px 2px 8px; }
.nl-ph { display:flex; align-items:center; gap:11px; padding-bottom:11px; } .nl-ph .nl-title { padding-bottom:0; }
.nl-crumb { display:flex; align-items:center; gap:14px; margin:0 0 14px; } .nl-crumb h2 { font:600 18px/1.3 var(--nl-serif); margin:0; }
.nl-kpis { display:grid; grid-template-columns:repeat(auto-fit,minmax(170px,1fr)); gap:12px; margin:2px 0 20px; }
.nl-kpis.n4, .nl-kpis.n8 { grid-template-columns:repeat(4,minmax(0,1fr)); } .nl-kpis.n3 { grid-template-columns:repeat(3,minmax(0,1fr)); } .nl-kpis.n2 { grid-template-columns:repeat(2,minmax(0,1fr)); }
.nl-kpi { display:flex; flex-direction:column; text-align:left; border:1px solid var(--nl-line); border-radius:10px; background:var(--nl-surface); padding:14px 16px 12px; min-width:0; font:400 14px/1.4 var(--nl-sans); color:var(--nl-ink); }
button.nl-kpi { cursor:pointer; transition:border-color .12s, background .12s; } button.nl-kpi:hover { border-color:#8DB2A2; background:#F7FBF9; }
.nl-kpi .l { display:flex; align-items:center; gap:9px; font-size:13px; color:var(--nl-quiet); min-width:0; } .nl-kpi .nl-mk { width:28px; height:28px; } .nl-kpi .nl-mk svg { width:16px; height:16px; }
.nl-kpi b { font:500 24px/1.2 var(--nl-serif); letter-spacing:-.01em; margin:9px 0 2px; overflow-wrap:anywhere; font-variant-numeric:tabular-nums; }
.nl-kpi .n { font-size:12.5px; font-weight:500; color:var(--nl-detail); } .nl-kpi .n.green { color:#23714D; } .nl-kpi .n.amber { color:#8A5A0A; } .nl-kpi .n.ruby { color:#8F2A22; }
.nl-kpi .g { display:flex; gap:2px; align-items:flex-end; height:26px; margin-top:auto; padding-top:8px; box-sizing:border-box; } .nl-kpi .g > i { flex:1; height:100%; border-radius:2px; min-width:1px; } .nl-kpi .g svg { width:100%; height:100%; display:block; overflow:visible; }
.nl-tr { display:flex; width:100%; height:8px; border-radius:4px; overflow:hidden; background:#EDEDF1; } .nl-tr i { display:block; height:100%; }
.nl-kpis.n5 { grid-template-columns:repeat(5,minmax(0,1fr)); }
@container (max-width:1010px){ .nl-kpis.n5 { grid-template-columns:repeat(6,minmax(0,1fr)); } .nl-kpis.n5 .nl-kpi { grid-column:span 2; } .nl-kpis.n5 .nl-kpi:nth-child(n+4) { grid-column:span 3; } }
@container (max-width:960px){ .nl-kpis.n4 { grid-template-columns:repeat(2,minmax(0,1fr)); } }
@container (max-width:560px){ .nl-kpis.n5 .nl-kpi:nth-child(n) { grid-column:auto; } .nl-kpis.n5 .nl-kpi:last-child { grid-column:1/-1; } .nl-kpis, .nl-kpis.n5, .nl-kpis.n3, .nl-kpis.n4, .nl-kpis.n8 { grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; } .nl-kpi { padding:11px 12px 10px; } .nl-kpi b { font-size:20px; } .nl-kpis.n3 .nl-kpi:last-child { grid-column:1 / -1; } }
/* the bar */
html.nl .nl-bar .nl-txt { border:0; background:transparent; color:rgba(255,255,255,.72); font:500 13.5px var(--nl-sans); border-radius:999px; padding:7px 13px; cursor:pointer; white-space:nowrap; }
html.nl .nl-bar .nl-txt:hover, html.nl .nl-bar .nl-txt[aria-expanded="true"], html.nl .nl-bar .nl-txt[aria-current="page"] { background:rgba(255,255,255,.14); color:#fff; }
.nl-pop { position:absolute; right:20px; top:46px; width:min(340px, calc(100vw - 24px)); background:var(--nl-surface); color:var(--nl-ink); border:1px solid var(--nl-line); border-radius:10px; box-shadow:0 10px 30px rgba(0,0,0,.14); padding:14px 16px; z-index:60; display:flex; flex-direction:column; gap:10px; font:14px/1.45 var(--nl-sans); box-sizing:border-box; }
.nl-pop[hidden] { display:none; } select.nl-cur-more { font:500 13px var(--nl-sans); min-height:36px; border:1px solid #C9CAD2; border-radius:9px; padding:5px 10px; background:#fff; color:var(--nl-ink); max-width:230px; align-self:flex-start; box-shadow:none; } .nl-pop .nl-seg { align-self:flex-start; } .nl-pop .sub { font-size:12.5px; color:var(--nl-detail); }
html.nl .nl-addw { position:relative; display:inline-flex; } html.nl .nl-addpop { top:calc(100% + 6px); right:0; width:min(290px, calc(100vw - 32px)); padding:6px; gap:0; text-align:left; } html.nl .nl-addpop .nl-opt { justify-content:flex-start; border-top:0; border-radius:8px; }
html.nl .nl-flinks { margin:16px 0 0; font-size:13.5px; display:flex; gap:18px; flex-wrap:wrap; }
html.nl .nl-pop :focus-visible { outline-color:var(--nl-accent); }
/* the side panel */
.nl-wave { position:absolute; left:0; right:0; top:0; width:100%; height:84px; pointer-events:none; }
html.nl .nl-side > *:not(.nl-wave):not(.nl-resize) { position:relative; }
html.nl .nl-face-hd { border-bottom:0; padding:14px 0 40px; }
html.nl .nl-face-hd.chat { padding-bottom:26px; }
html.nl .nl-face { padding-top:0; }
html.nl .nl-ask { border-radius:24px; border-color:#5E9E8C; padding:6px 7px 6px 16px; }
html.nl.nl-phone .nl-side:not(.open) .nl-wave { display:none; }
.nl-opt { display:flex; justify-content:space-between; align-items:flex-start; gap:10px; width:100%; text-align:left; border:0; border-top:1px solid var(--nl-line); background:transparent; padding:10px 8px; margin:0; font:400 13.5px/1.45 var(--nl-sans); color:var(--nl-ink); cursor:pointer; }
.nl-opt b { font-weight:500; display:block; } .nl-opt .sub { font-size:12.5px; color:var(--nl-detail); display:block; } .nl-opt .nl-b { flex:none; }
.nl-opt:hover { background:#EEF8F4; } .nl-opt[aria-pressed="true"] { background:var(--nl-chosen); }
.nl-rc { display:flex; justify-content:space-between; gap:12px; border-top:1px solid var(--nl-line); padding:8px 0; font-size:13.5px; } .nl-rc:first-child { border-top:0; } .nl-rc.tot { font-weight:600; } .nl-rc span:last-child { white-space:nowrap; font-variant-numeric:tabular-nums; } .nl-rc .neg, .nl-page .neg { color:#8F2A22; }
html.nl .nl-side p.nl-say { margin:0; color:var(--nl-quiet); font-size:13.5px; line-height:1.5; }
/* page pieces shared by the doors */
.nl-h2 { font:600 19px/1.3 var(--nl-serif); margin:0; letter-spacing:-.005em; } .nl-sub2 { display:block; font-size:13px; color:var(--nl-detail); margin-top:2px; }
.nl-block { margin-top:26px; }
.nl-page table.nl-tbl th.r { text-align:right; }
.nl-page table.nl-tbl tr.tot td { font-weight:600; }
.nl-page table.nl-tbl tr.kid td { background:#FAFAFB; padding-top:7px; padding-bottom:7px; font-size:13.5px; } .nl-page table.nl-tbl tr.kid td:first-child { padding-left:53px; }
.nl-share { display:flex; height:30px; border-radius:6px; overflow:hidden; background:#EDEDF1; } .nl-share i { display:block; height:100%; }
.nl-over { position:relative; margin:12px 0 6px; padding-bottom:20px; } .nl-over u { position:absolute; top:-5px; bottom:0; border-left:2px dashed var(--nl-ink); text-decoration:none; font:500 12px var(--nl-sans); display:flex; align-items:flex-end; padding-left:6px; white-space:nowrap; } .nl-over u.lft { border-left:0; border-right:2px dashed var(--nl-ink); padding:0 6px 0 0; transform:translateX(-100%); }
.nl-key { display:flex; gap:16px; flex-wrap:wrap; font-size:12.5px; color:var(--nl-detail); margin:2px 0 16px; } .nl-key i { display:inline-block; width:10px; height:10px; border-radius:2px; margin-right:6px; vertical-align:-1px; }
@container (max-width:620px){ .nl-hide { display:none !important; } }
`);
})();
