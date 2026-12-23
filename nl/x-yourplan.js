/* ══ NEW LOOK (L+S) · Settings › Your plan ═══════════════════════════════════
   The plan in six parts: about you · money in · money out · saving · pensions
   · retirement. Press a part: the side panel lists what is in it, each with its
   value; press one to change it right there (the black button saves, and shows
   first what the change would do). Bigger things (income lines, costs,
   accounts) open the page where they live. Values are the app's own: nothing
   here is stored twice.                                                    */
(function(){
  'use strict';
  if(!window.NLX) return;
  const P = 'nl-yourplan', H = NLP.h, X = NLX;
  const U = () => NLP.ui(P);
  const M = v => NLP.money(Math.round(Number(v) || 0));
  const num = v => Number(v) || 0;
  const STEPS = ['About you', 'Money in', 'Money out', 'Saving', 'Pensions', 'Retirement'];
  const ICON = ['bust-in-silhouette', 'inbox-tray', 'outbox-tray', 'dollar-banknote', 'shield', 'beach-with-umbrella'];
  // The chosen row is a part ('p3'); the setting being changed in the panel is u.set.
  const part = i => 'p' + i;
  const cur = () => { const u = U(), r = u.set ? byId(u.set) : null; return r && part(r.step) === u.chosen && (!r.hidden || !r.hidden()) ? r : null; };
  const inv = () => (state.externalAssets || []).filter(a => (a.assetType || 'investment') === 'investment');
  const pens = () => (state.externalAssets || []).filter(a => a.assetType === 'pension');
  const sum = list => (list || []).reduce((t, i) => t + num(i.amount), 0);
  const names = (list, n) => { const a = (list || []).map(i => i.name).filter(Boolean); return a.slice(0, n).join(', ') + (a.length > n ? '…' : ''); };
  const pct = v => (Math.round(num(v) * 10) / 10).toLocaleString('en-GB') + '% a year';
  const goMoney = filt => { if(filt === 'savings') NLP.to('nl-money', 'plan', 'sav'); else NLP.view('nl-money', 'plan'); };
  const goFuture = (tab, row) => { if(row) NLP.to('nl-future', tab, row); else NLP.view('nl-future', tab); };
  const ST = { done:['Done', 'green'], needed:['Missing', 'amber'], check:['Check', 'amber'], dflt:['Default', 'grey'], opt:['Optional', 'grey'], unsaved:['Not saved', 'steel'] };
  // About you: answered with Setup's own editors (nl/setup.js, window.NLS).
  const S = () => window.NLS || null;
  const setupStatus = keys => { const s = S(); if(!s) return 'opt'; if(keys.some(k => s.drafted(k))) return 'unsaved'; const st = keys.map(k => s.state(k)); return st.includes('needed') ? 'needed' : st.every(x => x === 'filled') ? 'done' : 'opt'; };
  const short = (t, n) => { t = String(t || '').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; };

  // ── The settings ─────────────────────────────────────────────────────────
  // edit: { kind:'money'|'int'|'pct'|'text'|'pick', key (for "Back to"), get, apply(s, v), record (saved through History), min, max, opts }
  const ROWS = [
    { id:'name', step:0, name:'Your name', what:'What Horizon calls you', setup:['name'],
      status:() => setupStatus(['name']), value:() => short(S() ? S().val('name') : state.userName, 28) || 'Not given' },
    { id:'home', step:0, name:'Citizenship and home', what:'So the assistant looks up the right country’s rules', setup:['citizenship','homeBase'],
      status:() => setupStatus(['citizenship','homeBase']), value:() => { const s = S(), c = s ? s.val('citizenship') : state.citizenship, h = s ? s.val('homeBase') : state.homeBase; return c || h ? [c, h !== c ? h : ''].filter(Boolean).map(x => s ? s.countryName(x) : x).join(' · ') : 'Not given'; } },
    { id:'age', step:0, name:'Your date of birth', what:'Counts the years until you retire', setup:['age'],
      status:() => setupStatus(['age']), value:() => { const a = S() ? S().curAge() : num(state.currentAge); return a ? String(a) : 'Not given'; } },
    { id:'household', step:0, name:'Household', what:'Single, partner, married… and how many of you', setup:['household'],
      status:() => setupStatus(['household']), value:() => { const s = S(); if(!s) return 'Not given'; const m = s.maritalLabel(s.val('marital')), p = s.val('people'); return [m, p === 1 ? 'Just me' : p === 2 ? 'Two of us' : ''].filter(Boolean).join(' · ') || 'Not given'; } },
    { id:'partner', step:0, name:'Your partner', what:'Their name and date of birth', setup:['partner'], hidden:() => !S() || !S().shown('partner'),
      status:() => setupStatus(['partner']), value:() => { const s = S(); if(!s) return ''; const b = s.val('partnerBirth'), a = b ? s.ageFrom(b) : null; return [short(s.val('partnerName'), 18), a != null ? String(a) : ''].filter(Boolean).join(' · ') || 'Not given'; } },
    { id:'children', step:0, name:'Children', what:'Shows the year each turns 18 on your life wall', setup:['children'],
      status:() => setupStatus(['children']), value:() => { const s = S(); if(!s) return ''; const k = s.kids(); return k.has === false ? 'No children' : k.has ? `${k.list.length} ${X.plural(k.list.length, 'child', 'children')}` : 'Not given'; } },
    { id:'goals', step:0, name:'Goals', what:'A house, a long trip, retiring early…', setup:['goals'],
      status:() => setupStatus(['goals']), value:() => short(S() ? S().val('goals') : '', 28) || 'Not given' },
    { id:'income', step:1, name:'Income', what:'Each person’s pay, each month, after tax', where:'Money, This month', go:() => goMoney('income'),
      status:() => sum(hzStill('income')) > 0 ? 'done' : 'needed', value:() => M(sum(hzStill('income'))) },
    { id:'costs', step:2, name:'Monthly costs', what:() => (state.baseExpenses || []).length ? `${(state.baseExpenses || []).length} lines: ${names(state.baseExpenses, 3)}` : 'Rent or mortgage, food, bills', where:'Money, This month', go:() => goMoney('expenses'),
      status:() => (state.baseExpenses || []).length ? 'done' : 'needed', value:() => M(sum(hzStill('expenses'))) },
    { id:'trips', step:2, name:'Trips', what:'Paid from the Fun Fund', where:'Money, Trips', go:() => NLP.view('nl-plans', 'trips'),
      status:() => (state.trips || []).length ? 'done' : 'opt', value:() => { const n = (state.trips || []).length; return n ? `${n} ${X.plural(n, 'trip', 'trips')}` : 'None yet'; } },
    { id:'saving', step:3, name:'Saving each month', what:'Put aside before the Fun Fund. It grows until you retire', where:'Money, This month', go:() => goMoney('savings'),
      status:() => num(state.baseSavings) > 0 ? 'done' : 'check', value:() => M(state.baseSavings),
      edit:{ kind:'money', key:'baseSavings', record:true, get:() => num(state.baseSavings), apply:(s, v) => { s.baseSavings = v; } } },
    { id:'saved', step:3, name:'Saved so far', what:'Money you already have that is not in an account below', where:'Future, Accounts', go:() => goFuture('accounts', 'sav'),
      status:() => savedSoFar() > 0 ? 'done' : 'opt', value:() => savedSoFar() > 0 ? M(savedSoFar()) : 'Not given',
      edit:{ kind:'money', once:true, key:'savingsNow', record:true, get:() => savedSoFar(), apply:(s, v) => { s.savingsNow = v; NLF.savSeen(s, v); } } },
    { id:'accounts', step:3, name:'Accounts', what:() => inv().length ? names(inv(), 3) : 'Savings and investment accounts you already have', where:'Future, Accounts', go:() => goFuture('accounts'),
      status:() => inv().length ? 'done' : 'opt', value:() => inv().length ? `${inv().length} ${X.plural(inv().length, 'account', 'accounts')}` : 'None yet' },
    { id:'growth', step:3, name:'How fast your savings grow', what:'Each year, until you retire', where:'Future, Accounts', go:() => goFuture('accounts', 'sav'),
      status:() => num(state.growthRate) === 7 ? 'dflt' : 'done', value:() => pct(state.growthRate),
      edit:{ kind:'pct', key:'growthRate', min:0, max:30, get:() => num(state.growthRate), apply:(s, v) => { s.growthRate = v; } } },
    { id:'pensions', step:4, name:'Pensions', what:'What each pays, and from what age', where:'Future, Accounts', go:() => goFuture('accounts'),
      status:() => pens().length ? 'done' : 'needed', value:() => pens().length ? `${pens().length} ${X.plural(pens().length, 'pension', 'pensions')}` : 'None' },
    { id:'retire', step:5, name:'Retire at', what:'The age you stop work', where:'Future, Retirement', go:() => goFuture('runway'),
      status:() => num(state.retirementAge) > 0 ? 'done' : 'needed', value:() => String(state.retirementAge || ''),
      edit:{ kind:'int', key:'retirementAge', record:true, min:() => num(state.currentAge) + 1, max:() => num(state.lifeExp || 90) - 1, get:() => num(state.retirementAge), apply:(s, v) => { s.retirementAge = v; } } },
    { id:'spend', step:5, name:'Spending in retirement', what:'Each month, after tax, in today’s money', where:'Future, Retirement', go:() => goFuture('runway', 'spend'),
      status:() => num(X.figNow().spendM) > 0 ? 'done' : 'needed', value:() => num(X.figNow().spendM) > 0 ? M(X.figNow().spendM) : 'Not given' },
    { id:'lifestyle', step:5, name:'Lifestyle in retirement', what:'Lean, Baseline or Comfortable spending', where:'Future, Retirement', go:() => goFuture('runway'),
      status:() => 'done', value:() => X.SC[state.retirementScenario || 'baseline'],
      edit:{ kind:'pick', key:'retirementScenario', record:true, opts:[['lean', 'Lean'], ['baseline', 'Baseline'], ['comfortable', 'Comfortable']], get:() => state.retirementScenario || 'baseline', apply:(s, v) => { s.retirementScenario = v; } } },
    { id:'inflation', step:5, name:'Inflation', what:'How fast prices rise', where:'Settings, This app', go:() => window.nlSettingsShow && nlSettingsShow('inflationRate'),
      status:() => num(state.inflationRate) === 2 ? 'dflt' : 'done', value:() => pct(state.inflationRate),
      edit:{ kind:'pct', key:'inflationRate', min:0, max:30, get:() => num(state.inflationRate), apply:(s, v) => { s.inflationRate = v; } } },
    { id:'postgrowth', step:5, name:'Growth after retiring', what:'Usually lower: money is kept safer once you live on it', where:'Settings, This app', go:() => window.nlSettingsShow && nlSettingsShow('retirementPostGrowth'),
      status:() => num(state.retirementPostGrowth ?? 4) === 4 ? 'dflt' : 'done', value:() => pct(state.retirementPostGrowth ?? 4),
      edit:{ kind:'pct', key:'retirementPostGrowth', min:0, max:30, get:() => num(state.retirementPostGrowth ?? 4), apply:(s, v) => { s.retirementPostGrowth = v; } } },
    { id:'lifeexp', step:5, name:'Plan until age', what:'How long the money must last', where:'Settings, This app', go:() => window.nlSettingsShow && nlSettingsShow('lifeExp'),
      status:() => num(state.lifeExp || 90) === 90 ? 'dflt' : 'done', value:() => String(state.lifeExp || 90),
      edit:{ kind:'int', key:'lifeExp', record:true, min:() => Math.max(50, num(state.retirementAge) + 1), max:() => 120, get:() => num(state.lifeExp || 90), apply:(s, v) => { s.lifeExp = v; } } },
  ];
  const txt = (r, k) => typeof r[k] === 'function' ? r[k]() : r[k];
  const byId = id => ROWS.find(r => r.id === String(id)) || null;
  const stOf = r => { try { return r.status(); } catch(_){ return 'opt'; } };
  const isOpen = r => ['needed', 'check', 'unsaved'].includes(stOf(r));
  const vis = () => ROWS.filter(r => !r.hidden || !r.hidden());
  const minOf = e => typeof e.min === 'function' ? e.min() : e.min;
  const maxOf = e => typeof e.max === 'function' ? e.max() : e.max;

  // ── The page ─────────────────────────────────────────────────────────────
  const inPart = i => vis().filter(r => r.step === i);
  const FALL = ['Name, home, household', 'Pay and other income', 'Costs and trips', 'Savings and investments', 'None added', 'Age, lifestyle and spending'];
  function partState(i){
    const rows = inPart(i), st = rows.map(stOf);
    if(i === 4 && !pens().length) return { key:'missing', text:'Missing', kind:'amber' };
    if(st.includes('needed')) return { key:'missing', text:'Missing', kind:'amber' };
    if(st.includes('unsaved')) return { key:'unsaved', text:'Not saved', kind:'amber' };
    if(st.includes('check')) return { key:'check', text:'Check', kind:'amber' };
    return { key:'done', text:'Done', kind:'green' };
  }
  const val = id => { const r = byId(id); try { return String(txt(r, 'value')); } catch(_){ return ''; } };
  const partSub = i => i === 0 ? [val('name'), val('home').replace(' · ', ', '), Number(state.currentAge) ? 'age ' + state.currentAge : ''].filter(v => v && v !== 'Not given').join(' · ') || FALL[0]
    : i === 1 ? (sum(hzStill('income')) ? `${val('income')} a month` : FALL[1]) : i === 2 ? `${val('costs')} a month, ${(state.baseExpenses || []).length} lines, ${(state.trips || []).length ? val('trips') : 'no trips'}`
    : i === 3 ? `${val('saving')} a month${savedSoFar() ? `, ${val('saved')} saved` : ''}, plus ${inv().length ? val('accounts') : 'no accounts yet'}` : i === 4 ? (pens().length ? val('pensions') : FALL[4]) : `Stop work at ${val('retire')}, ${val('lifestyle').toLowerCase()} lifestyle, until ${Number(state.lifeExp) || 90}`;
  function render(host){
    const u = U(), ids = STEPS.map((_, i) => part(i));
    if(u.chosen != null && !ids.includes(u.chosen)){ const r = byId(u.chosen); if(r){ u.set = r.id; u.chosen = part(r.step); } }   // an older link to one setting
    if(u.chosen == null || !ids.includes(u.chosen)){ const i = STEPS.findIndex((_, k) => partState(k).key !== 'done'); u.chosen = part(S() && S().firstRun() ? 0 : i < 0 ? 0 : i); u.set = null; }
    host.innerHTML = `<div class="nl-wrap nly">${NLP.head({ title:'Settings', panel:P, tabs:[{ key:'', on:true }] })}
      <div class="nl-tbl-wrap"><table class="nl-tbl nly-tbl"><thead><tr><th>Your plan in six parts</th><th class="st">Status</th></tr></thead><tbody>${STEPS.map((x, i) => { const s = partState(i), ok = s.key === 'done';
        return `<tr data-nl-row="${part(i)}"><td>${NLP.cell(NLP.mk(ICON[i], ok ? 'green' : 'amber', ok ? '' : 'owed'), x, partSub(i))}</td><td class="st">${NLP.badge(s.text, s.kind)}</td></tr>`; }).join('')}</tbody></table></div></div>`;
    const body = host.querySelector('.nly-tbl tbody');
    // A press on a part always shows the whole part first.
    body.addEventListener('click', e => { if(e.target.closest('[data-nl-row]')) U().set = null; }, true);
    NLP.rows(body, P, () => { U().set = null; NLP.refreshPanel(); });
  }

  // ── The side panel ───────────────────────────────────────────────────────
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
  const showVal = (r, v) => r.edit.kind === 'money' ? M(v) + (r.edit.once ? '' : ' a month') : r.edit.kind === 'pct' ? pct(v) : r.edit.kind === 'pick' ? (X.SC[v] || v) : String(v);
  function saveLabel(r){
    const v = typed(r), e = r.edit;
    if(problem(r, v)) return r.id === 'saved' ? 'Save this amount' : `Save ${r.name.toLowerCase()}`;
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
    const unit = e.kind === 'money' ? H(X.sym()) + (e.once ? '' : ' a month') : e.kind === 'pct' ? '% a year' : '';
    const el = document.getElementById('nly-in'), keepVal = el && U().editFor === r.id ? el.value : shownOf(e, cur);
    return `<div class="nly-field"><span class="lb">${H(e.kind === 'text' ? 'Name' : 'Change to')}</span><span><input type="text" id="nly-in" class="${e.kind === 'text' ? 'nly-text' : 'nl-num-in'}" ${e.kind === 'text' ? 'maxlength="40" placeholder="What should Horizon call you?"' : 'inputmode="decimal"'} value="${H(keepVal)}" aria-label="${H(r.name)}" oninput="NLY.typing()" onkeydown="if(event.key==='Enter'){event.preventDefault();NLY.save();}"> <span class="nly-unit">${unit}</span></span></div>`;
  }
  function overview(){
    const u = U(), r = cur(), pi = Math.max(0, STEPS.findIndex((_, i) => part(i) === u.chosen));
    const s = S(), all = vis();
    if(!r && s && s.firstRun() && pi === 0){
      // The first visit starts with where they live. It can wait: no page is closed without it.
      const home = byId('home'), nd = s.draftCount(), block = s.saveBlock();
      return { headline:'Welcome to Horizon. Start with About you: citizenship and home base tell Horizon which country’s rules to look up.',
        groups:[{ title:'Start here', rows:all.filter(x => x.step === 0 && ['needed', 'unsaved'].includes(stOf(x))).map(x => X.door(H(x.name), { text:ST[stOf(x)][0], kind:ST[stOf(x)][1] }, { label:'Show me', onclick:`NLY.pick_row('${x.id}')` }, H(txt(x, 'what')))) },
          talkGroup()],
        button:nd ? (block ? { label:'Save and start', disabledWhy:block } : { label:'Save and start', onclick:'nlSetupSave()' }) : { label:'Show citizenship and home', onclick:`NLY.pick_row('${home.id}')` },
        links:[{ label:'Skip for now', short:'Skip', onclick:'nlSetupSkip()' }] };
    }
    if(!r){
      const ps = partState(pi), rows = inPart(pi), bad = STEPS.filter((_, i) => partState(i).key !== 'done'), first = rows.find(isOpen) || rows.find(x => x.edit || x.setup) || rows[0], nd = pi === 0 && s ? s.draftCount() : 0;
      const isAre = bad.length === 1 && /s$/.test(bad[0]) ? 'are' : 'is';
      const headline = ps.key === 'done' ? `${STEPS[pi]} is done.`.replace('Pensions is', 'Pensions are') : bad.length === 1 ? `5 of 6 parts are done. ${bad[0]} ${isAre} ${ps.key === 'check' ? 'worth a look' : 'missing'}.` : `${6 - bad.length} of 6 parts are done. ${STEPS[pi]} ${/s$/.test(STEPS[pi]) ? 'are' : 'is'} ${ps.key === 'check' ? 'worth a look' : ps.key === 'unsaved' ? 'not saved yet' : 'missing'}.`;
      return { headline, graphic:`<p class="nl-say">${H(partSub(pi))}. Press a line to change it here.</p>`,
        groups:[{ title:STEPS[pi], rows:rows.map(x => ({ text:`${H(x.name)}: ${H(txt(x, 'value'))}`, badge:isOpen(x) ? { text:ST[stOf(x)][0], kind:ST[stOf(x)][1] } : null, why:H(txt(x, 'what')), link:{ label:x.edit || x.setup ? 'Change' : 'Open ' + x.where.split(', ')[1], onclick:x.edit || x.setup ? `NLY.pick_row('${x.id}')` : `NLY.open('${x.id}')` } })) }].concat(pi === 0 ? [talkGroup()] : []),
        button:nd ? { label:'Save my changes', onclick:'nlSetupSave()' } : pi === 4 && ps.key !== 'done' && window.NLMP ? NLMP.button() : { label:pi === 4 ? 'Open Accounts' : 'Change it', onclick:first.edit || first.setup ? `NLY.pick_row('${first.id}')` : `NLY.open('${first.id}')` },
        links:[{ label:'What Horizon can do', short:'What it can do', onclick:"NLP.go('nl-cando')" }] };
    }
    if(u.editFor !== r.id){ u.editFor = r.id; u.pick = null; }
    const links = [{ label:'‹ ' + STEPS[r.step], short:'‹ Back', onclick:'NLY.back()' }];
    const groups = [];
    let headline = `${r.name}: ${txt(r, 'what').charAt(0).toLowerCase() + txt(r, 'what').slice(1)}.`, graphic = '', button;
    if(r.setup && s){
      // About you: Setup's own editors. Changes are drafts until the black button saves them all.
      const keys = r.setup.reduce((a, k) => a.concat(k === 'household' ? ['household'] : k === 'partner' ? ['partner'] : [k]), []);
      graphic += s.editor(keys);
      const nd = s.draftCount(), block = s.saveBlock(), labels = s.draftLabels();
      if(nd) groups.push({ title:'Not saved yet', rows:[X.door(H(labels.join(', ')), { text:'Not saved', kind:'steel' }, null, H('Saved together when you press the black button.'))] });
      groups.push(talkGroup());
      const label = s.firstRun() ? 'Save and start' : !nd ? 'Nothing to save yet' : labels.length === 1 ? 'Save ' + labels[0].toLowerCase() : `Save ${labels.length} changes`;
      button = !nd && !s.firstRun() ? { label, disabledWhy:'Change something above to save it.' } : block ? { label, disabledWhy:block } : { label, onclick:'nlSetupSave()' };
      if(nd && !s.firstRun()) links.push({ label:'Leave without saving', short:'Leave', onclick:'NLY.discard()' });
    }
    else if(r.edit){
      graphic += editorHtml(r);
      const v = typed(r), bad = problem(r, v), changed = !bad && String(v) !== String(r.edit.get());
      if(bad && v != null) groups.push({ title:'Check the number', rows:[X.door(H(bad))] });
      // What it would do, before saving (worked out on a copy of the plan).
      if(changed && r.edit.kind !== 'text' && window.NLXE && NLXE.preview){
        const pv = NLXE.preview(s => r.edit.apply(s, v), [r.edit.key]);
        if(pv){ headline = pv.headline; graphic += pv.graphic; pv.groups.forEach(g => groups.push(g)); }
      }
      groups.push({ title:'Where else it shows', rows:[X.door(H(r.where), null, { label:'Open ' + r.where.split(', ')[1], onclick:`NLY.open('${r.id}')` })] });
      const back = r.edit.key ? X.backDoors([r.edit.key]) : [];
      if(back.length) groups.push({ title:'Before your change', rows:back });
      button = changed ? { label:saveLabel(r), onclick:'NLY.save()' } : { label:saveLabel(r), disabledWhy:r.edit.kind === 'pick' ? 'Press another choice above to change it.' : 'Type a new value above to change it.' };
    } else {
      groups.push({ title:'Now', rows:[X.door(H(txt(r, 'value')), { text:ST[stOf(r)][0], kind:ST[stOf(r)][1] })] });
      groups.push({ title:'Where you change it', rows:[X.door(H(r.where), null, null, H('It has more than one value, so it is changed on its own page.'))] });
      button = { label:'Open ' + r.where.split(', ')[1], onclick:`NLY.open('${r.id}')` };
    }
    return { headline, graphic, groups, button, links };
  }

  function talkGroup(){
    return { title:'Talk instead', rows:[X.door('Tell Horizon in your own words', null, { label:'Start talking', onclick:"NLP.ask('Help me set up Horizon. Ask me one question at a time.')" }, H('It asks one question at a time and fills the lines for you to check.'))] };
  }
  let tT = null;
  window.NLY = {
    discard(){ NLP.ui('nl-setup').draft = {}; NLP.renderPage(P); NLP.toast('Changes not saved'); },
    partOf(id){ const r = byId(id) || ROWS[0]; return { id:part(r.step), name:STEPS[r.step], setting:r.name }; },
    back(){ const u = U(); u.set = null; u.pick = null; u.editFor = null; NLP.renderPage(P); },
    pick_row(id){ const u = U(), q = byId(id); if(!q) return; u.chosen = part(q.step); u.set = q.id; u.pick = null; u.editFor = null; NLP.renderPage(P); const row = document.querySelector(`#panel-${P} [data-nl-row="${u.chosen}"]`); if(row) row.scrollIntoView({ block:'nearest' }); const ov = document.getElementById('nl-ov'); if(ov) ov.scrollTop = 0;   /* another line: from its top */ setTimeout(() => { const i = document.getElementById('nly-in'); if(i){ i.focus(); if(i.select) i.select(); } }, 30); },
    pick(v){ U().pick = v; NLP.refreshPanel(); },
    typing(){ const u = U(), r = cur(); if(!r || !r.edit) return; const b = document.querySelector('#nl-side .nl-face > .nl-black'); if(b){ b.textContent = saveLabel(r); }
      clearTimeout(tT); tT = setTimeout(() => { const el = document.getElementById('nly-in'), pos = el ? el.selectionStart : null; NLP.refreshPanel(); const n = document.getElementById('nly-in'); if(n){ n.focus(); if(pos != null) try { n.setSelectionRange(pos, pos); } catch(_){} } }, 600); },
    open(id){ const r = byId(id); if(r && r.go) r.go(); },
    save(){
      const u = U(), r = cur(); if(!r || !r.edit) return;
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
  X.setupRows = () => vis().map(r => ({ id:r.id, name:r.name, status:stOf(r) }));

  NLP.register({ panel:P, label:'Your plan', render, overview });
  NLP.css('nly-css', `
#panel-nl-yourplan table.nl-tbl .st { width:1%; white-space:nowrap; }
html.nl .nl-side .nly-field { display:grid; grid-template-columns:88px minmax(0,1fr); gap:10px; align-items:center; padding:8px 0; border-bottom:1px solid var(--nl-line); font-size:13.5px; }
html.nl .nl-side .nly-field .lb { color:var(--nl-detail); }
html.nl .nl-side .nly-field .nl-num-in { width:110px; border:0; border-bottom:1px solid var(--nl-accent); background:transparent; font:500 15px var(--nl-sans); text-align:right; font-variant-numeric:tabular-nums; outline:0; color:var(--nl-ink); }
html.nl .nl-side .nly-field .nly-text { width:100%; border:0; border-bottom:1px solid var(--nl-accent); background:transparent; font:500 14px var(--nl-sans); outline:0; color:var(--nl-ink); }
html.nl .nl-side .nly-unit { color:var(--nl-detail); font-size:12.5px; white-space:nowrap; }
html.nl .nl-side .nly-field .nl-seg { flex-wrap:wrap; }
`);
})();
