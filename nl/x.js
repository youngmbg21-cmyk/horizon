/* ══ NEW LOOK (L+S) · shared helpers for the extra tabs (nl/x-*.js) ════════
   - NLX.store(): where the extra tabs keep their own data (state.nl.x), so
     it saves and syncs with everything else and never touches the plan.
   - NLX.figNow() / NLX.figIf(mutate): the plan's headline figures, from the
     app's own engine (FE.retirement.monteCarlo, getProjection through
     NLP.lifeSeries). "If" figures are worked out on a temporary copy of the
     plan (NLP.whatIf) and never saved.
   Nothing here shows when the new look is off. Design rules: docs/LS-DESIGN.md. */
(function(){
  'use strict';
  if(!window.NLP || !NLP.addTab) return;
  const X = window.NLX = {};
  const H = NLP.h;

  // ── Saved data ───────────────────────────────────────────────────────────
  X.store = function(){
    if(!state.nl || typeof state.nl !== 'object') state.nl = {};
    const n = state.nl;
    if(!n.x || typeof n.x !== 'object') n.x = {};
    const x = n.x;
    ['goals','decisions','asks','people'].forEach(k => { if(!Array.isArray(x[k])) x[k] = []; });
    if(!x.week || typeof x.week !== 'object') x.week = {};
    if(!x.week.snaps || typeof x.week.snaps !== 'object') x.week.snaps = {};
    if(!x.week.left || typeof x.week.left !== 'object') x.week.left = {};
    return x;
  };
  X.id = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  X.js = s => String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  X.day = at => new Date(at).toLocaleDateString('en-GB', { day:'numeric', month:'short' });
  X.monthYear = at => new Date(at).toLocaleDateString('en-GB', { month:'short', year:'numeric' });
  X.rate = () => (typeof rate === 'function' ? rate() : 1) || 1;
  X.sym = () => sym();
  X.curWord = () => ({ SEK:'kr', USD:'dollars', EUR:'euro', GBP:'pounds', KES:'shillings' }[state.currency] || state.currency);
  X.egSum = () => state.currency === 'SEK' ? '600 000 kr' : NLP.money(cityCost(600000) || 50000);   // the sum in “… by 2030” examples
  X.step = () => cityCost(3000) || Math.max(1, _round2((Number(state.baseSavings) || 1000) / 5));   // “save … more a month”, a round sum in the plan's own money
  X.shown = v => Math.round((Number(v) || 0) * X.rate());                       // plan amount → the number shown in a box
  X.typed = v => { const s = String(v == null ? '' : v).trim(); if(!s || !/\d/.test(s)) return null; const n = (typeof parseMoney === 'function' ? parseMoney(s) : Number(s.replace(/[^\d.-]/g, ''))); return isFinite(n) ? hzTidy(n / X.rate(), X.rate()) : null; };
  // The same, exact in every currency (12 345 shillings stay 12 345): for the boxes where an amount is tried.
  X.typedExact = v => { const n = X.typed(v), r = X.rate(); return n == null || r === 1 ? n : Math.round((typeof parseMoney === 'function' ? parseMoney(String(v)) : n * r) / r * 100) / 100; };   // money: "27.500" is 27 500; letters only = nothing typed
  X.plural = (n, one, many) => n === 1 ? one : many;
  X.go = (panel, tab) => { const u = NLP.ui(panel); u.tab = tab; u.chosen = null; u.open = null; NLP.go(panel); };

  // ── The plan's figures ───────────────────────────────────────────────────
  const EXTRA = ['lifeExp','retirementPostGrowth','growthRate'];
  const clone = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  X.whatIf = function(mutate, compute){
    const keep = {}; EXTRA.forEach(f => { keep[f] = clone(state[f]); });
    try { return NLP.whatIf(mutate, compute); }
    finally { EXTRA.forEach(f => { if(keep[f] === undefined) delete state[f]; else state[f] = keep[f]; }); if(typeof invalidateSelectors === 'function') invalidateSelectors(); }
  };
  // Every saved field the figures read (the "money" in the plan).
  X.PLAN_FIELDS = ['baseIncome','baseExpenses','baseSavings','savingsNow','lineEnds','lineInfo','home','yearlyBases','monthlyOverrides','trips','retirementAge','currentAge','retirementExpenses','retirementScenario',
    'externalAssets','growthRate','inflationRate','retirementPostGrowth','lifeExp','pensionTaxRate','savingsAccountType','savingsTaxRate'];
  const figCache = new Map();
  const figKey = () => JSON.stringify([CY, CM, state.displayMode, state.currency, state.baseIncome, state.baseExpenses, state.baseSavings, state.savingsNow, state.lineEnds, state.lineInfo, state.home, state.yearlyBases, state.monthlyOverrides, state.trips, state.retirementAge, state.currentAge,
    state.retirementExpenses, state.retirementScenario, state.externalAssets, state.growthRate, state.inflationRate, state.retirementPostGrowth, state.lifeExp, state.pensionTaxRate, state.savingsAccountType, state.savingsTaxRate]);
  function compute(){
    const k = figKey();
    if(figCache.has(k)) return figCache.get(k);
    if(figCache.size > 60) figCache.clear();
    let mc = null; try { mc = FE.retirement.monteCarlo ? FE.retirement.monteCarlo() : null; } catch(_){ mc = null; }
    let life = null; try { life = NLP.lifeSeries ? NLP.lifeSeries() : null; } catch(_){ life = null; }
    let months = []; try { months = get12Months(); } catch(_){ months = []; }
    // Retirement spending (each month, after tax) and the share pensions pay once they all pay.
    let spendM = null, penShare = null;
    try {
      const n = FE.retirement.numbers(), sim = n && n._simResult;
      spendM = n ? Number(n.totalExp) || 0 : null;
      if(sim && sim.labels && sim.labels.length && spendM > 0){
        const starts = (typeof getPensionAssets === 'function' ? getPensionAssets() : []).filter(a => (Number(a.monthlyPayout) || 0) > 0).map(a => Number(a.startAge ?? state.retirementAge) || 0);
        const age = Math.max(Number(state.retirementAge) || 0, ...starts);
        let i = sim.labels.indexOf(age); if(i < 0) i = sim.labels.length - 1;
        penShare = Math.max(0, Math.min(1, (Number(sim.pensionNet[i]) || 0) / (spendM * 12)));
      }
    } catch(_){ spendM = null; penShare = null; }
    const f = {
      pct: mc ? mc.pct : null,
      retAge: Number(state.retirementAge) || 0, cur: Number(state.currentAge) || 0, lifeExp: Number(state.lifeExp) || 90,
      scenario: state.retirementScenario || 'baseline', save: Number(state.baseSavings) || 0,
      atRet: life ? life.atRet : null, atEnd: life ? life.atEnd : null, endAge: life ? life.endAge : null, runout: life ? life.runout : null,
      pts: life ? life.pts : [], retStart: life ? life.retStart : 0,
      saved: savedSoFar(),
      shortN: months.filter(m => (Number(m.funFund) || 0) < 0).length,
      ffLow: months.length ? Math.min(...months.map(m => Number(m.funFund) || 0)) : 0,
      // A full year ahead (next year), as Years ahead shows it: what comes in, is saved and is left for fun.
      yr: (() => { try { const r = (getYearlyPlan() || []).find(x => x.year === CY + 1); return r ? { year:r.year, inc:Number(r.income) || 0, cost:(Number(r.expenses) || 0) + (Number(r.trips) || 0), sav:Number(r.savings) || 0, fun:Number(r.net) || 0 } : null; } catch(_){ return null; } })(),
      spendM, penShare,
      income: hzStill('income').reduce((s, i) => s + (Number(i.amount) || 0), 0),
      // Pensions: a pension with no start age of its own starts when you retire.
      pensions: (typeof getPensionAssets === 'function' ? getPensionAssets() : []).map(a => ({
        name:a.name || 'Pension', start:Number(a.startAge ?? state.retirementAge) || 0, end:a.endAge ? Number(a.endAge) : null, monthly:Number(a.monthlyPayout) || 0, follows:a.startAge == null })),
      costs: hzStill('expenses').reduce((s, i) => s + (Number(i.amount) || 0), 0),
    };
    figCache.set(k, f);
    return f;
  }
  X.figNow = () => compute();
  X.figIf = mutate => X.whatIf(mutate, compute);
  // The same "save more" change the Future page uses: the plan's amount and every
  // year or month that has its own amount move together.
  X.addSaving = (s, d) => {
    s.baseSavings = Math.max(0, (Number(s.baseSavings) || 0) + d);
    Object.values(s.yearlyBases || {}).forEach(b => { if(b && b.savings != null) b.savings = Math.max(0, (Number(b.savings) || 0) + d); });
    Object.values(s.monthlyOverrides || {}).forEach(o => { if(o && o.savings != null) o.savings = Math.max(0, (Number(o.savings) || 0) + d); });
  };
  // Saving more than what is left after the costs can be tried, but it is always said how much is missing each month (trips not counted).
  // Asked of the plan as it is, or of a copy with the change in it (X.whatIf): the next 12 months, each with
  // its own costs, income and saving. A trip is not counted here; it is paid once, by the Fun Fund.
  X.saveGap = () => {
    const l = Array.from({ length:12 }, (_, i) => { const at = CY * 12 + CM + i, y = Math.floor(at / 12), m = at % 12, e = getEffective(y, m); return { key:`${y}-${String(m + 1).padStart(2, '0')}`, left:e.income - e.expenses, save:Number(e.savings) || 0 }; });
    l.forEach(x => { x.gap = x.save - x.left; });
    const bad = l.filter(x => x.gap > .5); if(!bad.length) return null;
    const w = bad.reduce((a, x) => x.gap > a.gap + .5 ? x : a), same = bad.length === 12 && l.every(x => Math.abs(x.gap - w.gap) < 1);
    return { n:bad.length, same, gap:w.gap, left:w.left, save:w.save, key:w.key, first:bad[0].key, covered:get12Months().every(m => Number(m.funFund) > -.5) };
  };
  X.saveGapSay = g => gapWords(g) + (g && g.covered ? ' Your Fun Fund pays the difference, so no month ends below zero.' : '');
  const gapWords = g => { if(!g) return ''; const m = v => NLP.money(v), mon = k => NLP.monthLabel(k);
    if(g.same) return g.left < 0 ? `Your costs are already ${m(-g.left)} a month more than what comes in. Saving ${m(g.save)} as well, you would be ${m(g.gap)} short every month.` : `Saving ${m(g.save)} a month is ${m(g.gap)} more than you have: ${m(g.left)} is left after your costs. You would be ${m(g.gap)} short every month.`;
    return `${g.n === 1 ? `You would be ${m(g.gap)} short in ${mon(g.key)}.` : `You would be short in ${g.n === 12 ? 'all' : g.n + ' of'} the next 12 months. The worst is ${mon(g.key)}, ${m(g.gap)} short.`} ${g.left < 0 ? 'What comes in does not cover your costs then.' : `Then ${m(g.left)} is left after your costs, and ${m(g.save)} goes to saving.`}`; };
  // Pension income each month at an age (before tax), and when the first one starts.
  X.lastPension = f => (f.pensions || []).filter(p => p.monthly > 0).reduce((m, p) => Math.max(m, p.start), -Infinity);
  X.of100 = p => p == null ? 'no answer yet' : `${p} of 100`;
  X.SC = { lean:'Lean', baseline:'Baseline', comfortable:'Comfortable' };

  // ── Small pieces of the side panel ───────────────────────────────────────
  X.steps = items => `<div class="nlx-steps">${items.map(i => `<div class="${i[1] || ''}">${H(i[0])}</div>`).join('')}</div>`;
  X.bars2 = rows => `<div class="nlx-two">${rows.map(r => `<span>${H(r.label)}</span><u><b class="${r.soft ? 'soft' : ''}" style="width:${Math.max(2, Math.min(100, Math.round(r.pct || 0)))}%"></b></u><em>${H(r.value)}</em>`).join('')}</div>`;
  X.door = (text, badge, link, why) => ({ text, badge, link, why });
  X.sec = t => `<h3 class="nlx-sec">${H(t)}</h3>`;

  NLP.css('nlx-css', `
.nlx-body { min-width:0; }
.nlx-sec { font:500 11.5px/1.4 var(--nl-sans); letter-spacing:.07em; text-transform:uppercase; color:var(--nl-quiet); margin:22px 0 4px; }
.nlx-body > .nlx-sec:first-child { margin-top:4px; }
.nlx-body table.nl-tbl .st { width:1%; white-space:nowrap; }
.nlx-body table.nl-tbl td.mk { width:34px; }
.nlx-pills { display:flex; gap:8px; flex-wrap:wrap; margin:6px 0 12px; }
.nlx-form { max-width:820px; margin:0 0 6px; }
.nlx-form .nl-field { grid-template-columns:190px minmax(0,1fr) auto; }
.nlx-form .nl-field input[type=text] { border-bottom:1px solid var(--nl-edge); }
.nlx-form .nl-field input::placeholder, .nlx-body input::placeholder { color:var(--nl-detail); font-weight:400; }
.nlx-form .acts { display:flex; gap:16px; align-items:center; padding:12px 0 4px; }
.nlx-body .nlx-in { border:0; border-bottom:1px solid var(--nl-edge); background:transparent; font:500 14px var(--nl-sans); color:var(--nl-ink); padding:2px 0; width:100%; outline:0; min-width:0; }
.nlx-body .nlx-in:focus { border-bottom-color:var(--nl-accent); }
.nlx-body .nlx-unit { color:var(--nl-detail); font-size:13px; margin-left:5px; white-space:nowrap; }
.nlx-body select.nlx-in { width:auto; max-width:100%; }
.nlx-who { display:inline-flex; width:22px; height:22px; border-radius:50%; align-items:center; justify-content:center; font:600 11px/1 var(--nl-sans); background:#E6ECF6; color:#48639A; }
.nlx-who.b { background:#FBEEDB; color:#8A5A0A; }
.nlx-ctl { display:flex; gap:10px 28px; flex-wrap:wrap; align-items:center; margin:0 0 12px; }
.nlx-ctl label { display:inline-flex; align-items:baseline; gap:8px; color:var(--nl-detail); font-size:13.5px; white-space:nowrap; }
.nlx-ctl .nl-num-in { width:74px; } .nlx-ctl #nlc-more { width:110px; }
.nl-page .nlx-gap, .nl-side .nlx-gap { color:#A0342A; margin:0 0 12px; max-width:75ch; }
html.nl .nl-side .nlx-steps { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:6px; }
html.nl .nl-side .nlx-steps div { border-top:3px solid var(--nl-edge); padding-top:5px; font-size:12.5px; color:var(--nl-detail); overflow-wrap:anywhere; }
html.nl .nl-side .nlx-steps div.ok { border-color:var(--nl-accent); color:var(--nl-ink); }
html.nl .nl-side .nlx-steps div.now { border-color:#8A5A0A; color:var(--nl-ink); font-weight:500; }
html.nl .nl-side .nlx-two { display:grid; grid-template-columns:minmax(0,auto) minmax(40px,1fr) auto; gap:6px 10px; align-items:center; font-size:12.5px; color:var(--nl-detail); }
html.nl .nl-side .nlx-two u { display:block; height:10px; border-radius:5px; background:var(--nl-pill); text-decoration:none; overflow:hidden; }
html.nl .nl-side .nlx-two b { display:block; height:100%; border-radius:5px; background:var(--nl-accent); }
html.nl .nl-side .nlx-two b.soft { background:#9FD0C0; }
html.nl .nl-side .nlx-two em { font-style:normal; color:var(--nl-ink); font-variant-numeric:tabular-nums; white-space:nowrap; }
`);
})();
