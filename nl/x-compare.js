/* ══ NEW LOOK (L+S) · Future › Try a change ════════════════════════════════
   One page for every "what if". Press a change and see it next to your plan:
     · What if we…          retire earlier or later, save more, spend less,
                            or your own numbers (age, saving, lifestyle)
     · Something happened   a new job, a move, a child, an inheritance, one
                            income less (the lines come from nl/x-life.js)
     · a place to retire    from Future › Places, with that place's costs
   The change is worked out on a temporary copy of the plan (NLX.figIf) and is
   never saved until the person presses the black button; that save is in
   History, with Undo. Goals (nl/x-goals.js) sit behind a link here.        */
(function(){
  'use strict';
  if(!window.NLX) return;
  const P = 'nl-future', H = NLP.h, X = NLX;
  const U = () => NLP.ui(P);
  const M = v => NLP.money(Math.round(Number(v) || 0)), MS = v => NLP.moneyShort(Number(v) || 0);
  const place = id => { try { return retirePlaces().map(scoreLocation).find(p => String(p.id) === String(id)) || null; } catch(_){ return null; } };

  // ── The changes ──────────────────────────────────────────────────────────
  function tries(){
    const f = X.figNow(), out = [], top = f.lifeExp - 1;
    const age = (key, a) => { if(a > f.cur && a <= top && a !== f.retAge) out.push({ key, label:`Retire at ${a}`, goal:`Retire at ${a}`, mut:s => { s.retirementAge = a; } }); };
    age('early', f.retAge - 3 > f.cur ? f.retAge - 3 : f.retAge - 1); age('late', f.retAge + 1);
    out.push({ key:'save', label:`Save ${M(X.step())} more a month`, goal:`Save ${M(X.step())} more a month`, mut:s => X.addSaving(s, X.step()) });
    out.push({ key:'spend5', label:'Spend 5% less when retired', goal:'Spend 5% less when retired', mut:s => NLF.spendLess(s) });
    return out;
  }
  function own(){
    const u = U(), f = X.figNow(), c = u.own || (u.own = { age:f.retAge, more:0, sc:f.scenario });
    c.age = Math.max(f.cur + 1, Math.min(f.lifeExp - 1, Math.round(Number(c.age) || f.retAge)));
    c.more = Math.max(-f.save, Math.round(Number(c.more) || 0));
    if(!X.SC[c.sc]) c.sc = f.scenario;
    return c;
  }
  function ownTry(){
    const c = own(), f = X.figNow(), t = [];
    if(c.age !== f.retAge) t.push(`retire at ${c.age}`);
    if(c.more) t.push(`save ${M(Math.abs(c.more))} ${c.more > 0 ? 'more' : 'less'} a month`);
    if(c.sc !== f.scenario) t.push(`${X.SC[c.sc]} lifestyle`);
    const s = t.join(' + '), label = s ? s[0].toUpperCase() + s.slice(1) : 'Your own numbers';
    return { key:'own', label, same:!t.length, goal:c.age !== f.retAge ? `Retire at ${c.age}` : null, mut:st => { st.retirementAge = c.age; if(c.more) X.addSaving(st, c.more); st.retirementScenario = c.sc; } };
  }
  // A place: the plan's retirement lines, moved up or down together until they cost what a month costs there.
  function placeTry(id){
    const p = place(id); if(!p) return null; const f = X.figNow();
    if(!(f.spendM > 0)) return null;
    return { key:'place:' + id, place:p, label:`Retire in ${p.name}`, goal:`Retire in ${p.name}`, mut:s => { const k = p.effCostOfLiving / f.spendM; s.retirementExpenses = (s.retirementExpenses || []).map(x => Object.assign({}, x, { amount:Math.round((Number(x.amount) || 0) * k) })); } };
  }
  function current(){
    const u = U(), k = String(u.tryKey || ''), list = tries();
    if(k === 'own') return ownTry();
    if(k.startsWith('place:')){ const t = placeTry(k.slice(6)); if(t) return t; }
    if(k.startsWith('ev:') && window.NLL && NLL.has(k.slice(3))) return { key:k, ev:k.slice(3) };
    return list.find(x => x.key === k) || list[0];
  }
  // More saving than is left each month: it can be tried, and it is said how much is missing.
  const gapOf = t => { const f = X.figNow(), g = X.figIf(t.mut); return g.save > f.save + .5 ? X.saveGapSay(X.whatIf(t.mut, X.saveGap)) : ''; };
  const odds = p => p == null ? 'Not known yet' : `${p} in 100`;

  // ── The number cards ─────────────────────────────────────────────────────
  NLP.kpiRow('nl-future/change', () => {
    const f = X.figNow(), t = current(), C = NLP.C, n = f.pct, today = NLP.kpi({ icon:'bullseye', tone:'green', label:'Your odds today', value:odds(n), note:t.ev ? 'before this change' : 'as your plan stands', graphic:NLP.track([n || 0, C.g], [n == null ? 0 : 100 - n, C.a]) });
    const g = t.ev ? NLL.fig() : t.same ? null : X.figIf(t.mut);
    const lines = t.ev ? NLL.lines() : 0;
    const first = t.ev ? NLP.kpi({ icon:'magnifying-glass-tilted-left', tone:'steel', label:'To check', value:`${lines} ${X.plural(lines, 'line', 'lines')}`, note:`${NLL.label(t.ev).toLowerCase()} touches these`, graphic:NLP.cells(NLL.touched().map(x => x ? C.s : C.n)) }) : null;
    if(!g || g.pct == null || n == null) return [first, today];
    const d = g.pct - n, bad = d < 0;
    const withIt = NLP.kpi({ icon:'sparkles', tone:bad ? 'amber' : 'violet', label:t.ev ? 'With your amounts' : t.label, value:odds(g.pct), note:'with this change', noteTone:bad ? 'amber' : 'green', graphic:NLP.track([g.pct, C.g], [100 - g.pct, C.a]) });
    const diff = NLP.kpi({ icon:bad ? 'warning' : 'check-mark-button', tone:bad ? 'ruby' : 'green', label:'Difference', value:d ? (bad ? '−' : '+') + Math.abs(d) : 'None', note:d ? (bad ? 'fewer futures last' : 'more futures last') : 'the same odds', noteTone:bad ? 'ruby' : 'green', graphic:NLP.track([Math.min(100, Math.abs(d) * 10), bad ? C.r : C.g]) });
    return first ? [first, today, withIt] : [today, withIt, diff];
  });

  // ── The page ─────────────────────────────────────────────────────────────
  function render(){
    const t = current(), f = X.figNow(), L = f.lifeExp;
    const chip = (key, label, icon) => `<button type="button" class="nl-gp${t.key === key ? ' on' : ''}" aria-pressed="${t.key === key}" onclick="NLC.try('${key}')">${icon ? NLP.mk(icon, 'grey', 's') : ''}${H(label)}</button>`;
    let h = `<h2 class="nl-h2">What if we…</h2><div class="nlx-pills" role="group" aria-label="What if we">${tries().map(x => chip(x.key, x.label)).join('')}${chip('own', 'Your own numbers')}${t.place ? chip(t.key, t.label, 'globe-with-meridians') : ''}</div>`;
    h += `<h2 class="nl-h2">Something happened</h2><div class="nlx-pills" role="group" aria-label="Something happened">${window.NLL ? NLL.events().map(e => chip('ev:' + e.key, e.label, e.icon)).join('') : ''}</div>`;
    if(t.ev) return h + NLL.table();
    if(t.key === 'own'){ const c = own();
      h += `<div class="nlx-ctl"><label>Retire at <input type="text" inputmode="numeric" class="nl-num-in" id="nlc-age" data-nl-keep="no" value="${c.age}" aria-label="Retire at" onchange="NLC.set('age',this.value)"></label><label>Save <input type="text" inputmode="decimal" class="nl-num-in" id="nlc-more" data-nl-keep="no" value="${X.shown(c.more)}" aria-label="Save more each month" onchange="NLC.set('more',this.value)"> ${H(X.sym())} more a month</label><span class="nl-seg" role="group" aria-label="Lifestyle">${Object.keys(X.SC).map(k => `<button type="button" aria-pressed="${c.sc === k}" onclick="NLC.set('sc','${k}')">${X.SC[k]}</button>`).join('')}</span></div>`; }
    const over = t.ev || t.same ? '' : gapOf(t); if(over) h += `<p class="nl-say nlx-gap">${H(over)}</p>`;
    const g = t.same ? f : X.figIf(t.mut), yrs = x => String(Math.max(0, x.retAge - x.cur)), of = x => x.pct == null ? 'Not known yet' : `${x.pct} of 100`;
    const row = (name, a, b, cls) => `<tr class="${cls || ''}"><td>${H(name)}</td><td class="r">${H(a)}</td><td class="r">${H(b)}</td></tr>`;
    h += `<div class="nl-tbl-wrap"><table class="nl-tbl nlc-tbl"><thead><tr><th>What changes</th><th class="r">Today</th><th class="r">${H(t.same ? 'With your numbers' : t.label)}</th></tr></thead><tbody>${row(`Futures that last to ${L}`, of(f), of(g), 'tot')}${row('Years of work left', yrs(f), yrs(g))}${row('Money when you stop work', MS(f.atRet), MS(g.atRet))}${row(`Money at ${L}`, f.runout && f.runout < L ? `Runs out at ${Math.round(f.runout)}` : MS(f.atEnd), g.runout && g.runout < L ? `Runs out at ${Math.round(g.runout)}` : MS(g.atEnd))}</tbody></table></div>`;
    return h;
  }

  // ── The side panel ───────────────────────────────────────────────────────
  function overview(){
    const t = current(), f = X.figNow(), n = X.store().goals.length, goals = [{ label:n ? `Your goals (${n})` : 'Your goals', onclick:"NLP.view('nl-future','goals')" }];
    if(t.ev) return Object.assign(NLL.panel(), { own:true, links:goals });
    if(t.same) return { own:true, headline:'Type an age, an amount or a lifestyle.', graphic:'<p class="nl-say">The table shows it next to your plan. Nothing is saved.</p>', groups:[], button:{ label:'Use this in my plan', disabledWhy:'Change a number first.' }, links:goals };
    if(!(f.spendM > 0)) return { headline:'Add what you’ll spend when retired first.', graphic:'<p class="nl-say">Without it, Horizon cannot say how sure a change is.</p>', groups:[], button:{ label:'Add your first line', onclick:'NLF.rxOpen()' } };
    const g = X.figIf(t.mut), L = f.lifeExp, d = (g.pct == null || f.pct == null) ? null : g.pct - f.pct;
    const headline = d == null ? `${t.label}: the odds are not known yet.` : d ? `${t.label}: your odds ${d < 0 ? 'drop' : 'rise'} from ${f.pct} to ${g.pct} in 100.` : `${t.label}: your odds stay at ${f.pct} in 100.`;
    const notes = [], over = gapOf(t); if(over) notes.push(over); if(t.place) notes.push(`Uses ${t.place.name}’s living costs, ${M(t.place.effCostOfLiving)} a month, with the tax you pay today.`);
    if(!(f.pensions || []).some(p => p.monthly > 0)) notes.push('No pension is counted yet.');
    // First press: every line that changes, as it is and as it would be. The second press is the yes.
    if(U().ask === t.key){
      const rows = []; const add = (n, a, b) => { if(a !== b) rows.push(X.door(H(n), { text:`${a} → ${b}`, kind:'steel' })); };
      add('Retire at', String(f.retAge), String(g.retAge)); add('Saving each month', M(f.save), M(g.save)); add('Lifestyle', X.SC[f.scenario], X.SC[g.scenario]);
      if(f.scenario === g.scenario) add('Spending when retired, a month', M(f.spendM), M(g.spendM));
      return { own:true, headline:`Put “${H(t.label)}” in your plan?`, graphic:'<p class="nl-say">Nothing is saved yet. You can undo it afterwards.</p>', groups:[{ title:'What will change', rows }], button:{ label:`Save ${rows.length === 1 ? 'this change' : 'these changes'}`, onclick:'NLC.use()' }, links:[{ label:'Not now', onclick:'NLC.notNow()' }] };
    }
    return { own:true, headline, graphic:(g.pct == null ? '' : NLF.dots(g.pct) + `<p class="nl-say" style="margin-top:8px">Green futures last to ${L}. Amber ones run out.</p>`) + notes.map(x => `<p class="nl-say" style="margin-top:8px">${H(x)}</p>`).join(''), groups:[],
      button:{ label:'Use this in my plan', onclick:'NLC.ask()' }, links:(t.goal ? [{ label:'Keep as a goal', onclick:'NLC.goal()' }] : []).concat(goals) };
  }

  const show = () => { const u = U(); if(state.activePanel !== P || u.tab !== 'change') NLP.view(P, 'change'); else NLP.renderPage(P); };
  window.NLC = {
    try(key){ const u = U(); u.tryKey = key; u.ask = null; if(key.startsWith('ev:')) NLL.start(key.slice(3)); if(key === 'own') u.own = null; show(); },
    place(id){ NLC.try('place:' + id); },
    // "How would it be with these numbers": from a goal, a decision or a saved change.
    open(c){ const u = U(); u.own = null; Object.assign(own(), c || {}); u.tryKey = 'own'; show(); },
    ask(){ U().ask = current().key; NLP.refreshPanel(); }, notNow(){ U().ask = null; NLP.refreshPanel(); },
    set(k, v){
      U().ask = null;
      const c = own(), f = X.figNow();
      if(k === 'age'){ const n = Math.round(Number(String(v).replace(/[^\d]/g, ''))); if(!(n > f.cur && n < f.lifeExp)) NLP.toast(`Choose an age between ${f.cur + 1} and ${f.lifeExp - 1}.`, 'warn'); else c.age = n; }
      else if(k === 'more'){ const n = X.typedExact(String(v).replace('−', '-')); c.more = n == null ? 0 : n; }
      else if(k === 'sc' && X.SC[v]) c.sc = v;
      NLP.renderPage(P);
    },
    goal(){ const t = current(); if(t.goal && NLG.keep(t.goal)) NLP.toast('Kept as a goal. Nothing in your plan has changed.', '', { label:'See your goals', fn:() => NLP.view(P, 'goals') }); },
    use(){ const t = current(); if(!t.mut || t.same) return; if(NLP.record('Now using: ' + t.label, s => t.mut(s))){ const u = U(); u.own = null; u.ask = null; u.tryKey = 'own'; NLP.renderPage(P); } },
    current,
  };

  NLP.addTab(P, { key:'change', label:'Try a change', render, overview });
  NLP.css('nlc-css', `
html.nl .nlx-pills .nl-gp { display:inline-flex; align-items:center; gap:6px; }
.nlx-change .nlx-pills { margin:10px 0 20px; }
`);
})();
