/* ══ NEW LOOK (L+S) · What this change means ════════════════════════════════
   After any saved change to the money in the plan (a line, the saving, the
   retirement age, the lifestyle, a trip, an account or a pension), the side
   panel says what it means for three things: the next 12 months, your
   savings and your pension, and whether the retirement spending you planned
   is still affordable. Worked out by the app's own engine on the plan before
   and after (no AI, no key), so it is instant and the same every time.
   It only explains: it never changes anything. Changes made in a row become
   one explanation. It goes away when you choose a row, change tab or page,
   or press Close. "Turn these off" (or Settings › General) stops it; the
   choice is saved in state.nl.x.explainOff.                               */
(function(){
  'use strict';
  if(!window.NLX) return;
  const X = NLX, H = NLP.h;
  const F = X.PLAN_FIELDS;
  const clone = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  const sigNow = () => JSON.stringify(F.map(k => state[k] === undefined ? null : state[k]));
  const snapNow = () => Object.fromEntries(F.map(k => [k, clone(state[k])]));
  const ready = () => typeof state !== 'undefined' && NLP.isOn() && !!(state.citizenship && state.homeBase);
  const isOff = () => !!X.store().explainOff;
  const ctxNow = () => { const p = state.activePanel, u = NLP.ui(p); return { panel:p, tab:u.tab || null, chosen:u.chosen == null ? null : String(u.chosen) }; };
  const sameCtx = (a, b) => a.panel === b.panel && a.tab === b.tab && a.chosen === b.chosen;

  // The plan's figures for a saved copy of the plan: put it in, read, put today's back.
  function figsFor(snap){
    const keep = snapNow(), memo = typeof selectorsSnapshot === 'function' ? selectorsSnapshot() : null;
    try {
      F.forEach(k => { if(snap[k] === undefined) delete state[k]; else state[k] = clone(snap[k]); });
      if(typeof invalidateSelectors === 'function') invalidateSelectors();
      return X.figNow();
    } finally {
      F.forEach(k => { if(keep[k] === undefined) delete state[k]; else state[k] = keep[k]; });
      if(memo && typeof selectorsRestore === 'function') selectorsRestore(memo);
      else if(typeof invalidateSelectors === 'function') invalidateSelectors();
    }
  }

  // ── Watching for a saved change ──────────────────────────────────────────
  let base = null;      // { sig, snap, at } the plan as last explained
  let cur = null;       // the explanation on show
  function settle(){
    if(!ready()) return;
    const sig = sigNow();
    if(!base){ base = { sig, snap:snapNow(), at:Date.now() }; return; }
    if(sig === base.sig) return;
    const snap = snapNow(), now = Date.now();
    if(isOff()){ base = { sig, snap, at:now }; cur = null; return; }
    // Back to where the explanation started (Undo): nothing to explain any more.
    if(cur && sig === cur.fromSig){ cur = null; base = { sig, snap, at:now }; NLP.refreshPanel(); return; }
    // Changes in a row, on the same screen, become one explanation.
    const keepFrom = cur && now - cur.at < 3 * 60 * 1000 && sameCtx(cur.ctx, ctxNow());
    const from = keepFrom ? { sig:cur.fromSig, snap:cur.fromSnap, f:cur.f0 } : { sig:base.sig, snap:base.snap, f:null };
    let f0, f1;
    try { f0 = from.f || figsFor(from.snap); f1 = X.figNow(); }
    catch(err){ console.warn('[nl] explain', err); base = { sig, snap, at:now }; return; }
    const hist = (state.nl && state.nl.history) || [], h0 = hist[0];
    const what = h0 && !h0.undone && h0.at >= base.at - 2000 ? String((h0.items || [])[0] || '') : '';
    cur = { at:now, ctx:ctxNow(), fromSig:from.sig, fromSnap:from.snap, f0, f1, what:keepFrom && cur.what ? (what && what !== cur.what ? cur.what + ' · and more' : cur.what) : what,
      changed:F.filter(k => JSON.stringify(from.snap[k] === undefined ? null : from.snap[k]) !== JSON.stringify(state[k] === undefined ? null : state[k])), histAt:h0 ? h0.at : 0 };
    base = { sig, snap, at:now };
    NLP.refreshPanel();
  }
  let t = null;
  const later = () => { clearTimeout(t); t = setTimeout(() => { if(NLP.typingDelay() > 100){ later(); return; } try { settle(); } catch(err){ console.warn('[nl] explain', err); } }, 1200); };
  if(typeof bus !== 'undefined') bus.on('state:changed', later);
  setTimeout(() => { try { settle(); } catch(_){} }, 1600);

  // ── Words ────────────────────────────────────────────────────────────────
  const pctOf = v => v == null ? null : Math.round(v * 100);
  const rel = (a, b) => (a == null || b == null || !a) ? 0 : (b - a) / Math.abs(a);
  const penSig = f => JSON.stringify((f.pensions || []).map(p => [p.start, p.end, p.monthly]));
  const WHAT = { baseSavings:'Your saving', yearlyBases:'A future year', monthlyOverrides:'One month', baseIncome:'Your income', baseExpenses:'Your costs', trips:'A trip',
    retirementAge:'Your retirement age', retirementScenario:'Your lifestyle', retirementExpenses:'Your retirement spending', externalAssets:'An account or pension',
    growthRate:'Growth', retirementPostGrowth:'Growth after you retire', inflationRate:'Inflation', lifeExp:'How long the plan runs', currentAge:'Your age', pensionTaxRate:'Pension tax', savingsAccountType:'Your savings account', savingsTaxRate:'Savings tax' };
  function whatLine(e){
    if(e.what) return e.what;
    const names = [...new Set(e.changed.map(k => WHAT[k]).filter(Boolean))];
    return names.length ? names.slice(0, 2).join(' and ') + (names.length > 2 ? ' and more' : '') + ' changed' : 'Your plan changed';
  }
  function spendBar(f0, f1){
    const sh = pctOf(f1.penShare), was = pctOf(f0.penShare);
    if(sh == null || !(f1.spendM > 0)) return '';
    const age = Math.max(f1.retAge, ...((f1.pensions || []).filter(p => p.monthly > 0).map(p => p.start)));
    const wasTxt = was != null && was !== sh ? ` (was ${was}%)` : '';
    return `<div class="nlxe-spend"><div class="lab"><span>Your retirement spending, each month</span><span>from ${age}</span></div><div class="bar" role="img" aria-label="Pensions pay ${sh}%, your savings ${100 - sh}%"><i class="pen" style="width:${sh}%"></i><i class="sav" style="width:${100 - sh}%"></i></div>` +
      `<div class="key"><span><s class="pen"></s>Pensions ${sh}%${H(wasTxt)}</span><span><s class="sav"></s>Your savings ${100 - sh}%</span></div></div>`;
  }
  function overview(){
    const e = cur, f0 = e.f0, f1 = e.f1, L = f1.lifeExp;
    const dPct = (f0.pct != null && f1.pct != null) ? f1.pct - f0.pct : 0;
    const dRet = rel(f0.atRet, f1.atRet), dEnd = rel(f0.atEnd, f1.atEnd);
    const gapOf = f => { const l = X.lastPension(f); return isFinite(l) ? Math.max(0, l - f.retAge) : 0; };
    const gap0 = gapOf(f0), gap1 = gapOf(f1);
    const penSame = penSig(f0) === penSig(f1) && pctOf(f0.penShare) === pctOf(f1.penShare) && gap0 === gap1;
    const retSame = !dPct && Math.abs(dRet) < 0.005 && Math.abs(dEnd) < 0.005 && f0.retAge === f1.retAge && f0.scenario === f1.scenario && penSame && f0.spendM === f1.spendM;
    const nowSame = f0.shortN === f1.shortN && Math.round(f0.ffLow) === Math.round(f1.ffLow);
    // Headline: the answer first.
    let headline;
    const tail = dPct ? `, ${Math.abs(dPct) === 1 ? 'one' : Math.abs(dPct)} ${dPct > 0 ? 'more' : 'fewer'}` : ', the same as before';
    if(retSame) headline = nowSame ? 'This change does not touch your retirement or the next 12 months.' : 'This change does not touch your retirement. It changes the next 12 months.';
    else if(f1.pct == null) headline = 'Horizon can’t say yet: your plan has no retirement spending.';
    else if(f1.pct >= 80) headline = `You can still afford your retirement spending: ${f1.pct} of 100 futures last to ${L}${tail}.`;
    else if(f1.pct >= 50) headline = `Your retirement spending is at risk: ${f1.pct} of 100 futures last to ${L}${tail}.`;
    else headline = `Your retirement spending is not covered in most futures: ${f1.pct} of 100 last to ${L}${tail}.`;
    const graphic = `<p class="nlxe-what">${H(whatLine(e))}</p>` + spendBar(f0, f1);
    const groups = [];
    // Now: the next 12 months.
    let now;
    if(f0.shortN !== f1.shortN){ const better = f1.shortN < f0.shortN;
      now = X.door(better ? 'More room in the Fun Fund' : 'Less room in the Fun Fund', { text:`${f1.shortN} short, was ${f0.shortN}`, kind:better ? 'green' : 'amber' }, null, H('Money plan › Forecast')); }
    else if(Math.round(f0.ffLow) !== Math.round(f1.ffLow)){ const better = f1.ffLow > f0.ffLow;
      now = X.door(better ? 'A little more room in the Fun Fund' : 'A little less room in the Fun Fund', { text:f1.shortN ? `Still ${f1.shortN} short` : 'Never short', kind:f1.shortN ? 'amber' : 'green' }, null, H('Money plan › Forecast')); }
    else now = X.door('Nothing changes in the next 12 months', { text:'Same', kind:'grey' }, null, H('Money plan › Forecast'));
    groups.push({ title:'Now', rows:[now] });
    // Your savings: what you have when you stop work.
    let sav;
    const moved = f1.retAge !== f0.retAge, when = moved ? ` at ${f1.retAge} than at ${f0.retAge}` : ' when you stop work';
    if(Math.abs(dRet) < 0.005) sav = X.door(H(moved ? `The same at ${f1.retAge} as at ${f0.retAge}` : 'The same when you stop work'), { text:'Same', kind:'grey' }, null, H('Future › Runway'));
    else { const p = Math.max(1, Math.round(Math.abs(dRet) * 100));
      sav = X.door(H(`About ${p}% ${dRet > 0 ? 'more' : 'less'}${when}`), { text:dRet > 0 ? 'Higher' : 'Lower', kind:dRet > 0 ? 'green' : 'amber' }, null, H('Future › Runway')); }
    groups.push({ title:'Your savings', rows:[sav] });
    // Your pension.
    const ps = (f1.pensions || []).filter(p => p.monthly > 0), sh = pctOf(f1.penShare), was = pctOf(f0.penShare);
    const list = ps.map(p => `${p.name} from ${p.start}`).join(', ');
    let pen;
    if(!ps.length) pen = X.door('No pension added', { text:'Missing', kind:'amber' }, { label:'Add a pension in Future', onclick:"NLX.go('nl-future','accounts')" }, H('So your savings pay for all your retirement spending.'));
    else if(penSame) pen = X.door(H(sh != null ? `Not touched: still ${sh}% of your spending` : 'Not touched by this change'), { text:'Same', kind:'grey' }, null, H('Future › Accounts · ' + list));
    else {
      const words = gap1 !== gap0 ? (gap1 > gap0 ? `${gap1 - gap0} more ${X.plural(gap1 - gap0, 'year', 'years')} before all your pensions pay` : `All your pensions pay ${gap0 - gap1} ${X.plural(gap0 - gap1, 'year', 'years')} sooner`) : sh != null && was != null && sh !== was ? `Pays ${sh}% of your spending, was ${was}%` : 'Your pensions changed';
      const worse = gap1 > gap0 || (sh != null && was != null && sh < was);
      pen = X.door(H(words), { text:worse ? 'Later' : 'Changed', kind:worse ? 'amber' : 'steel' }, null, H('Future › Accounts'));
    }
    groups.push({ title:'Your pension', rows:[pen] });
    // The one next step.
    const cmpOK = window.NLC && e.changed.every(k => ['baseSavings','retirementAge','retirementScenario'].includes(k)) && !retSame;
    const button = retSame ? { label:'See the next 12 months', onclick:"NLX.go('nl-money','forecast')" }
      : cmpOK ? { label:'Compare with before', onclick:'NLXE.compare()' } : { label:'See it on Runway', onclick:"NLX.go('nl-future','runway')" };
    const links = [];
    const u = typeof window.nlUndoState === 'function' ? window.nlUndoState() : { ok:false }, h0 = ((state.nl && state.nl.history) || [])[0];
    if(u.ok && h0 && h0.at === e.histAt && h0.at >= e.at - 5 * 60 * 1000) links.push({ label:'Undo', short:'Undo', onclick:'nlUndo()' });
    links.push({ label:'Close', short:'Close', onclick:'NLXE.close()' }, { label:'Turn these off', short:'Turn off', onclick:'NLXE.set(false)' });
    return { headline, graphic, groups, button, links };
  }

  window.NLXE = {
    // Shown while the person stays where the change was made.
    active(){ if(!cur || isOff() || !NLP.isOn()) return false; if(!sameCtx(cur.ctx, ctxNow())){ cur = null; return false; } return true; },
    overview(){ try { return overview(); } catch(err){ console.warn('[nl] explain', err); cur = null; return null; } },
    close(){ cur = null; NLP.refreshPanel(); },
    on:() => !isOff(),
    set(v){
      const x = X.store(), before = !!x.explainOff;
      x.explainOff = !v; if(!v) cur = null;
      base = null; settle();
      save(); NLP.refreshPanel();
      NLP.toast(v ? 'Horizon will explain your changes' : 'Explanations turned off. Turn them on in Settings › General.', '', { label:'Undo', fn:() => { X.store().explainOff = before; save(); NLP.refreshPanel(); } });
    },
    compare(){ if(!cur || !window.NLC) return; const f0 = cur.f0, f1 = cur.f1; cur = null; NLC.open({ age:f0.retAge, more:Math.round(f0.save - f1.save), sc:f0.scenario }); },
  };

  NLP.css('nlx-explain-css', `
html.nl .nl-side .nlxe-what { margin:0 0 8px; font-size:12.5px; color:var(--nl-detail); overflow-wrap:anywhere; }
html.nl .nl-side .nlxe-spend { margin:0 0 4px; }
html.nl .nl-side .nlxe-spend .lab { display:flex; justify-content:space-between; gap:8px; font-size:12px; color:var(--nl-detail); margin-bottom:4px; }
html.nl .nl-side .nlxe-spend .bar { display:flex; height:14px; border-radius:4px; overflow:hidden; background:var(--nl-pill); }
html.nl .nl-side .nlxe-spend .bar i { display:block; height:100%; }
html.nl .nl-side .nlxe-spend .pen { background:#48639A; }
html.nl .nl-side .nlxe-spend .sav { background:var(--nl-accent); }
html.nl .nl-side .nlxe-spend .key { display:flex; flex-wrap:wrap; gap:4px 12px; font-size:12px; color:var(--nl-detail); margin-top:5px; }
html.nl .nl-side .nlxe-spend .key s { display:inline-block; width:9px; height:9px; border-radius:2px; margin-right:5px; vertical-align:-1px; }
`);
})();
