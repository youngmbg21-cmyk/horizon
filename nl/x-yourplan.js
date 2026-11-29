/* ══ NEW LOOK (L+S) · Set up your plan ══════════════════════════════════════
   One page with every setting of the plan, in the order you would set them
   up: about you · money in · money out · saving · retirement · assumptions.
   Each row says what the setting does, where else it shows, its status and
   its value. Press a row: the side panel explains it and, for a simple value,
   lets you change it right there (the black button at the bottom saves it;
   it shows what the change would do first). Bigger things (income lines,
   costs, accounts, pensions) open the page where they live.
   Values are the app's own: nothing here is stored twice.                 */
(function(){
  'use strict';
  if(!window.NLX) return;
  const P = 'nl-yourplan', H = NLP.h, X = NLX;
  const U = () => NLP.ui(P);
  const M = v => NLP.money(Math.round(Number(v) || 0));
  const num = v => Number(v) || 0;
  const STEPS = ['About you', 'Money in', 'Money out', 'Saving', 'Retirement', 'Assumptions'];
  const inv = () => (state.externalAssets || []).filter(a => (a.assetType || 'investment') === 'investment');
  const pens = () => (state.externalAssets || []).filter(a => a.assetType === 'pension');
  const sum = list => (list || []).reduce((t, i) => t + num(i.amount), 0);
  const names = (list, n) => { const a = (list || []).map(i => i.name).filter(Boolean); return a.slice(0, n).join(', ') + (a.length > n ? '…' : ''); };
  const pct = v => (Math.round(num(v) * 10) / 10).toLocaleString('en-GB') + '% a year';
  const goMoney = filt => { const u = NLP.ui('nl-money'); u.tab = 'plan'; u.filt = filt; u.chosen = filt === 'savings' ? 'sav' : null; u.open = null; NLP.go('nl-money'); };
  const goFuture = (tab, row) => { const u = NLP.ui('nl-future'); u.tab = tab; u.chosen = row || null; u.open = null; NLP.go('nl-future'); };
  const ST = { done:['Done', 'green'], needed:['Needed', 'amber'], check:['Check', 'amber'], dflt:['Default', 'grey'], opt:['Optional', 'grey'] };

  // ── The settings ─────────────────────────────────────────────────────────
  // edit: { kind:'money'|'int'|'pct'|'text'|'pick', key (for "Back to"), get, apply(s, v), record (saved through History), min, max, opts }
  const ROWS = [
    { id:'name', step:0, name:'Your name', what:'What Horizon calls you', where:'Setup', go:() => NLP.go('nl-setup'),
      status:() => String(state.userName || '').trim() ? 'done' : 'opt', value:() => String(state.userName || '').trim() || 'Not given',
      edit:{ kind:'text', get:() => state.userName || '', apply:(s, v) => { s.userName = v; } } },
    { id:'home', step:0, name:'Citizenship and home', what:'Sets the tax and pension rules', where:'Setup', go:() => NLP.go('nl-setup'),
      status:() => state.citizenship && state.homeBase ? 'done' : 'needed', value:() => state.citizenship ? [state.citizenship, state.homeBase].filter(Boolean).join(' · ') : 'Not given' },
    { id:'age', step:0, name:'Your age', what:'Counts the years until you retire', where:'Setup', go:() => NLP.go('nl-setup'),
      status:() => num(state.currentAge) > 0 ? 'done' : 'needed', value:() => num(state.currentAge) > 0 ? String(state.currentAge) : 'Not given' },
    { id:'income', step:1, name:'Income', what:'Each person’s pay, each month, after tax', where:'Money plan › Income', go:() => goMoney('income'),
      status:() => sum(state.baseIncome) > 0 ? 'done' : 'needed', value:() => M(sum(state.baseIncome)) },
    { id:'costs', step:2, name:'Monthly costs', what:() => (state.baseExpenses || []).length ? `${(state.baseExpenses || []).length} lines: ${names(state.baseExpenses, 3)}` : 'Rent or mortgage, food, bills', where:'Money plan › Expenses', go:() => goMoney('expenses'),
      status:() => (state.baseExpenses || []).length ? 'done' : 'needed', value:() => M(sum(state.baseExpenses)) },
    { id:'trips', step:2, name:'Trips', what:'Paid from the Fun Fund', where:'Plans › Trips', go:() => X.go('nl-plans', 'trips'),
      status:() => (state.trips || []).length ? 'done' : 'opt', value:() => { const n = (state.trips || []).length; return n ? `${n} ${X.plural(n, 'trip', 'trips')}` : 'None yet'; } },
    { id:'saving', step:3, name:'Saving each month', what:'Put aside before the Fun Fund. It grows until you retire', where:'Money plan › Savings', go:() => goMoney('savings'),
      status:() => num(state.baseSavings) > 0 ? 'done' : 'check', value:() => M(state.baseSavings),
      edit:{ kind:'money', key:'baseSavings', record:true, get:() => num(state.baseSavings), apply:(s, v) => { s.baseSavings = v; } } },
    { id:'accounts', step:3, name:'Accounts', what:() => inv().length ? names(inv(), 3) : 'Savings and investment accounts you already have', where:'Future › Accounts', go:() => goFuture('accounts'),
      status:() => inv().length ? 'done' : 'opt', value:() => inv().length ? `${inv().length} ${X.plural(inv().length, 'account', 'accounts')}` : 'None yet' },
    { id:'growth', step:3, name:'How fast your savings grow', what:'Each year, until you retire', where:'Future › Accounts', go:() => goFuture('accounts', 'sav'),
      status:() => num(state.growthRate) === 7 ? 'dflt' : 'done', value:() => pct(state.growthRate),
      edit:{ kind:'pct', key:'growthRate', min:0, max:30, get:() => num(state.growthRate), apply:(s, v) => { s.growthRate = v; } } },
    { id:'pensions', step:3, name:'Pensions', what:'What each pays, and from what age', where:'Future › Accounts', go:() => goFuture('accounts'),
      status:() => pens().length ? 'done' : 'needed', value:() => pens().length ? `${pens().length} ${X.plural(pens().length, 'pension', 'pensions')}` : 'None' },
    { id:'retire', step:4, name:'Retire at', what:'The age you stop work', where:'Setup', go:() => NLP.go('nl-setup'),
      status:() => num(state.retirementAge) > 0 ? 'done' : 'needed', value:() => String(state.retirementAge || ''),
      edit:{ kind:'int', key:'retirementAge', record:true, min:() => num(state.currentAge) + 1, max:() => num(state.lifeExp || 90) - 1, get:() => num(state.retirementAge), apply:(s, v) => { s.retirementAge = v; } } },
    { id:'spend', step:4, name:'Spending in retirement', what:'Each month, after tax, in today’s money', where:'Future › Runway', go:() => goFuture('runway', 'spend'),
      status:() => num(X.figNow().spendM) > 0 ? 'done' : 'needed', value:() => num(X.figNow().spendM) > 0 ? M(X.figNow().spendM) : 'Not given' },
    { id:'lifestyle', step:4, name:'Lifestyle in retirement', what:'Lean, Baseline or Comfortable spending', where:'Future › Runway', go:() => goFuture('runway'),
      status:() => 'done', value:() => X.SC[state.retirementScenario || 'baseline'],
      edit:{ kind:'pick', key:'retirementScenario', record:true, opts:[['lean', 'Lean'], ['baseline', 'Baseline'], ['comfortable', 'Comfortable']], get:() => state.retirementScenario || 'baseline', apply:(s, v) => { s.retirementScenario = v; } } },
    { id:'inflation', step:5, name:'Inflation', what:'How fast prices rise', where:'Settings › General', go:() => window.nlSettingsShow && nlSettingsShow('inflationRate'),
      status:() => num(state.inflationRate) === 2 ? 'dflt' : 'done', value:() => pct(state.inflationRate),
      edit:{ kind:'pct', key:'inflationRate', min:0, max:30, get:() => num(state.inflationRate), apply:(s, v) => { s.inflationRate = v; } } },
    { id:'postgrowth', step:5, name:'Growth after retiring', what:'Usually lower: money is kept safer once you live on it', where:'Settings › General', go:() => window.nlSettingsShow && nlSettingsShow('retirementPostGrowth'),
      status:() => num(state.retirementPostGrowth ?? 4) === 4 ? 'dflt' : 'done', value:() => pct(state.retirementPostGrowth ?? 4),
      edit:{ kind:'pct', key:'retirementPostGrowth', min:0, max:30, get:() => num(state.retirementPostGrowth ?? 4), apply:(s, v) => { s.retirementPostGrowth = v; } } },
    { id:'lifeexp', step:5, name:'Plan until age', what:'How long the money must last', where:'Settings › General', go:() => window.nlSettingsShow && nlSettingsShow('lifeExp'),
      status:() => num(state.lifeExp || 90) === 90 ? 'dflt' : 'done', value:() => String(state.lifeExp || 90),
      edit:{ kind:'int', key:'lifeExp', record:true, min:() => Math.max(50, num(state.retirementAge) + 1), max:() => 120, get:() => num(state.lifeExp || 90), apply:(s, v) => { s.lifeExp = v; } } },
  ];
  const txt = (r, k) => typeof r[k] === 'function' ? r[k]() : r[k];
  const byId = id => ROWS.find(r => r.id === String(id)) || null;
  const stOf = r => { try { return r.status(); } catch(_){ return 'opt'; } };
  const isOpen = r => ['needed', 'check'].includes(stOf(r));
  const minOf = e => typeof e.min === 'function' ? e.min() : e.min;
  const maxOf = e => typeof e.max === 'function' ? e.max() : e.max;

  // ── The page ─────────────────────────────────────────────────────────────
  function render(host){
    const u = U(), tab = NLP.tabOf(P, 'all');
    const nNeed = ROWS.filter(isOpen).length, nDone = ROWS.length - nNeed;
    const shown = ROWS.filter(r => tab === 'needed' ? isOpen(r) : tab === 'done' ? !isOpen(r) : true);
    let body = '', n = 0;
    STEPS.forEach((step, si) => {
      const rows = shown.filter(r => r.step === si); if(!rows.length) return;
      body += `<tr class="nly-grp"><td colspan="4">${si + 1} · ${H(step)}</td></tr>`;
      rows.forEach(r => { n++; const s = ST[stOf(r)];
        body += `<tr data-nl-row="${r.id}"><td class="mk">${ROWS.indexOf(r) + 1}</td><td><span class="nm">${H(r.name)}</span><span class="sub">${H(txt(r, 'what'))} · on ${H(r.where)}</span></td><td class="st">${NLP.badge(s[0], s[1])}</td><td class="r">${H(txt(r, 'value'))}</td></tr>`; });
    });
    host.innerHTML = `<div class="nl-wrap nly">${NLP.head({ title:'Set up your plan', panel:P, tabs:[
      { key:'all', label:'All', count:ROWS.length, on:tab === 'all' },
      { key:'needed', label:'Needed', count:nNeed, on:tab === 'needed' },
      { key:'done', label:'Done', count:nDone, on:tab === 'done' } ] })}
      ${n ? `<div class="nl-tbl-wrap"><table class="nl-tbl nly-tbl"><thead><tr><th></th><th>Setting, what it does and where else it shows</th><th class="st">Status</th><th class="r">Now</th></tr></thead><tbody>${body}</tbody></table></div>`
        : NLP.empty(tab === 'needed' ? 'Nothing is needed. Your plan is set up.' : 'Nothing here yet.')}</div>`;
    NLP.rows(host.querySelector('.nly-tbl tbody'), P, () => setTimeout(() => { const i = document.getElementById('nly-in'); if(i){ i.focus(); if(i.select) i.select(); } }, 0));
    void u;
  }

  // ── The side panel ───────────────────────────────────────────────────────
  const stepBar = now => `<div class="nly-steps">${STEPS.map((s, i) => `<i class="${i < now ? 'ok' : i === now ? 'now' : ''}"></i>`).join('')}</div><p class="nly-stepn">Step ${now + 1} of 6: ${H(STEPS[now])}</p>`;
  const shownOf = (e, v) => e.kind === 'money' ? String(X.shown(v)) : e.kind === 'pct' ? String(v) : String(v == null ? '' : v);
  function typed(r){
    const e = r.edit, u = U();
    if(e.kind === 'pick') return u.pick != null ? u.pick : e.get();
    const el = document.getElementById('nly-in'); if(!el) return e.get();
    const raw = el.value.trim();
    if(e.kind === 'text') return raw;
    if(raw === '') return null;
    if(e.kind === 'money') return X.typed(raw);
    const v = Number(raw.replace(',', '.').replace(/[^\d.]/g, ''));
    return isFinite(v) ? (e.kind === 'int' ? Math.round(v) : Math.round(v * 10) / 10) : null;
  }
  function problem(r, v){
    const e = r.edit;
    if(e.kind === 'text' || e.kind === 'pick') return null;
    if(v == null) return 'Type a number.';
    const lo = minOf(e), hi = maxOf(e);
    if(e.kind === 'money' && v < 0) return 'Type 0 or more.';
    if(lo != null && v < lo) return `Choose ${lo} or more.`;
    if(hi != null && v > hi) return `Choose ${hi} or less.`;
    return null;
  }
  const showVal = (r, v) => r.edit.kind === 'money' ? M(v) + ' a month' : r.edit.kind === 'pct' ? pct(v) : r.edit.kind === 'pick' ? (X.SC[v] || v) : String(v);
  function saveLabel(r){
    const v = typed(r), e = r.edit;
    if(problem(r, v)) return `Save ${r.name.toLowerCase()}`;
    if(String(v) === String(e.get())) return 'Nothing to save yet';
    if(e.kind === 'text') return 'Save your name';
    if(e.kind === 'int') return `Save: ${r.name.toLowerCase()} ${v}`;
    if(e.kind === 'pick') return `Save: ${showVal(r, v)} lifestyle`;
    return `Save ${showVal(r, v)}`;
  }
  function editorHtml(r){
    const e = r.edit, cur = e.get();
    if(e.kind === 'pick'){ const sel = typed(r);
      return `<div class="nly-field"><span class="lb">${H(r.name)}</span><span class="nl-seg" role="group" aria-label="${H(r.name)}">${e.opts.map(o => `<button type="button" aria-pressed="${sel === o[0]}" onclick="NLY.pick('${o[0]}')">${H(o[1])}</button>`).join('')}</span></div>`; }
    const unit = e.kind === 'money' ? H(X.sym()) + ' a month' : e.kind === 'pct' ? '% a year' : '';
    const el = document.getElementById('nly-in'), keepVal = el && U().editFor === r.id ? el.value : shownOf(e, cur);
    return `<div class="nly-field"><span class="lb">${H(e.kind === 'text' ? 'Name' : 'Change to')}</span><span><input type="text" id="nly-in" class="${e.kind === 'text' ? 'nly-text' : 'nl-num-in'}" ${e.kind === 'text' ? 'maxlength="40" placeholder="What should Horizon call you?"' : 'inputmode="decimal"'} value="${H(keepVal)}" aria-label="${H(r.name)}" oninput="NLY.typing()" onkeydown="if(event.key==='Enter'){event.preventDefault();NLY.save();}"> <span class="nly-unit">${unit}</span></span></div>`;
  }
  function overview(){
    const u = U(), r = u.chosen != null ? byId(u.chosen) : null;
    if(!r){
      const open = ROWS.filter(isOpen), done = ROWS.length - open.length, first = open[0];
      return { headline:open.length ? `${done} of ${ROWS.length} settings are done. ${open.length} ${X.plural(open.length, 'needs', 'need')} a look.` : `All ${ROWS.length} settings are done.`,
        graphic:stepBar(first ? first.step : 5),
        groups:[{ title:'Needs a look', rows:open.slice(0, 4).map(x => X.door(H(x.name), { text:ST[stOf(x)][0], kind:ST[stOf(x)][1] }, { label:'Show me', onclick:`NLY.pick_row('${x.id}')` }, H(txt(x, 'what')))) },
          { title:'How it works', rows:[X.door('Press a setting to change it here', null, null, H('Simple values change in this panel. The black button at the bottom saves, and shows first what the change would do.'))] }],
        button:first ? { label:`Show ${first.name.toLowerCase()}`, onclick:`NLY.pick_row('${first.id}')` } : { label:'See how you are doing', onclick:"NLX.go('nl-today','how')" },
        links:[{ label:'What Horizon can do', short:'What it can do', onclick:"NLP.go('nl-cando')" }] };
    }
    if(u.editFor !== r.id){ u.editFor = r.id; u.pick = null; }
    const next = ROWS[ROWS.indexOf(r) + 1];
    const links = next ? [{ label:'Next: ' + next.name, short:'Next', onclick:`NLY.pick_row('${next.id}')` }] : [];
    const groups = [];
    let headline = `${r.name}: ${txt(r, 'what').charAt(0).toLowerCase() + txt(r, 'what').slice(1)}.`, graphic = stepBar(r.step), button;
    if(r.edit){
      graphic += editorHtml(r);
      const v = typed(r), bad = problem(r, v), changed = !bad && String(v) !== String(r.edit.get());
      if(bad && v != null) groups.push({ title:'Check the number', rows:[X.door(H(bad))] });
      // What it would do, before saving (worked out on a copy of the plan).
      if(changed && r.edit.kind !== 'text' && window.NLXE && NLXE.preview){
        const pv = NLXE.preview(s => r.edit.apply(s, v), [r.edit.key]);
        if(pv){ headline = pv.headline; graphic += pv.graphic; pv.groups.forEach(g => groups.push(g)); }
      }
      groups.push({ title:'Where else it shows', rows:[X.door(H(r.where), null, { label:'Open ' + r.where.split(' › ')[0], onclick:`NLY.open('${r.id}')` })] });
      const back = r.edit.key ? X.backDoors([r.edit.key]) : [];
      if(back.length) groups.push({ title:'Before your change', rows:back });
      button = changed ? { label:saveLabel(r), onclick:'NLY.save()' } : { label:saveLabel(r), disabledWhy:r.edit.kind === 'pick' ? 'Press another choice above to change it.' : 'Type a new value above to change it.' };
    } else {
      groups.push({ title:'Now', rows:[X.door(H(txt(r, 'value')), { text:ST[stOf(r)][0], kind:ST[stOf(r)][1] })] });
      groups.push({ title:'Where you change it', rows:[X.door(H(r.where), null, null, H('It has more than one value, so it is changed on its own page.'))] });
      button = { label:'Open ' + r.where.split(' › ')[0], onclick:`NLY.open('${r.id}')` };
    }
    return { headline, graphic, groups, button, links };
  }

  let tT = null;
  window.NLY = {
    pick_row(id){ const u = U(); u.chosen = String(id); u.pick = null; u.editFor = null; NLP.renderPage(P); const row = document.querySelector(`#panel-${P} [data-nl-row="${id}"]`); if(row) row.scrollIntoView({ block:'nearest' }); setTimeout(() => { const i = document.getElementById('nly-in'); if(i){ i.focus(); if(i.select) i.select(); } }, 30); },
    pick(v){ U().pick = v; NLP.refreshPanel(); },
    typing(){ const u = U(), r = byId(u.chosen); if(!r || !r.edit) return; const b = document.querySelector('#nl-side .nl-face > .nl-black'); if(b){ b.textContent = saveLabel(r); }
      clearTimeout(tT); tT = setTimeout(() => { const el = document.getElementById('nly-in'), pos = el ? el.selectionStart : null; NLP.refreshPanel(); const n = document.getElementById('nly-in'); if(n){ n.focus(); if(pos != null) try { n.setSelectionRange(pos, pos); } catch(_){} } }, 600); },
    open(id){ const r = byId(id); if(r && r.go) r.go(); },
    save(){
      const u = U(), r = byId(u.chosen); if(!r || !r.edit) return;
      const e = r.edit, v = typed(r), bad = problem(r, v);
      if(bad){ NLP.toast(bad, 'warn'); return; }
      if(String(v) === String(e.get())) return;
      const label = `${r.name}: ${showVal(r, e.get())} → ${showVal(r, v)}`;
      let ok;
      if(e.record) ok = NLP.record(label, s => e.apply(s, v));
      else {
        const keep = e.kind === 'text' ? state.userName : state[e.key];
        e.apply(state, v); if(typeof invalidateSelectors === 'function') invalidateSelectors(); save(); ok = true;
        NLP.toast(label + ' · saved', '', { label:'Undo', fn:() => { if(e.kind === 'text') state.userName = keep; else state[e.key] = keep; if(typeof invalidateSelectors === 'function') invalidateSelectors(); save(); } });
      }
      if(ok !== false){ u.pick = null; const el = document.getElementById('nly-in'); if(el) el.removeAttribute('id'); u.editFor = null; NLP.renderPage(P); }
    },
  };
  X.setupRows = () => ROWS.map(r => ({ id:r.id, name:r.name, status:stOf(r) }));

  NLP.register({ panel:P, label:'Set up your plan', render, overview });
  NLP.css('nly-css', `
#panel-nl-yourplan tr.nly-grp td { padding:14px 8px 5px; font:500 11.5px/1.4 var(--nl-sans); letter-spacing:.07em; text-transform:uppercase; color:var(--nl-quiet); border-bottom:1px solid var(--nl-line); cursor:default; }
#panel-nl-yourplan table.nl-tbl .st { width:1%; white-space:nowrap; }
html.nl .nl-side .nly-steps { display:grid; grid-template-columns:repeat(6,minmax(0,1fr)); gap:4px; }
html.nl .nl-side .nly-steps i { display:block; height:3px; border-radius:2px; background:var(--nl-edge); }
html.nl .nl-side .nly-steps i.ok { background:var(--nl-accent); }
html.nl .nl-side .nly-steps i.now { background:#8A5A0A; }
html.nl .nl-side .nly-stepn { margin:5px 0 8px; font-size:12.5px; color:var(--nl-detail); }
html.nl .nl-side .nly-field { display:grid; grid-template-columns:88px minmax(0,1fr); gap:10px; align-items:center; padding:8px 0; border-bottom:1px solid var(--nl-line); font-size:13.5px; }
html.nl .nl-side .nly-field .lb { color:var(--nl-detail); }
html.nl .nl-side .nly-field .nl-num-in { width:110px; border:0; border-bottom:1px solid var(--nl-accent); background:transparent; font:500 15px var(--nl-sans); text-align:right; font-variant-numeric:tabular-nums; outline:0; color:var(--nl-ink); }
html.nl .nl-side .nly-field .nly-text { width:100%; border:0; border-bottom:1px solid var(--nl-accent); background:transparent; font:500 14px var(--nl-sans); outline:0; color:var(--nl-ink); }
html.nl .nl-side .nly-unit { color:var(--nl-detail); font-size:12.5px; white-space:nowrap; }
html.nl .nl-side .nly-field .nl-seg { flex-wrap:wrap; }
`);
})();
