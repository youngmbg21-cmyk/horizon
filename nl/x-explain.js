/* ══ NEW LOOK (L+S) · What this change means ════════════════════════════════
   After any saved change to the money in the plan (a line, the saving, the
   retirement age, the lifestyle, a trip, an account or a pension), the side
   panel says what it means for three things: the next 12 months, your
   savings and your pension, and whether the retirement spending you planned
   is still affordable. Worked out by the app's own engine on the plan before
   and after (no AI, no key), so it is instant and the same every time.
   It only explains: it never changes anything. Changes made in a row become
   one explanation. It goes away when you choose a row, change tab or page,
   or press Close. "Turn these off" (or Settings, This app) stops it; the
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

  // ── "Back to …": the value each setting or line had before you changed it ──
  // Kept in state.nl.x.before (saved and synced). Unlike Undo, it works even
  // after other changes since. An entry goes away when the value is back.
  const M = v => NLP.money(Math.round(Number(v) || 0));
  const SCALAR = {
    baseSavings:{ name:'Saving each month', show:v => M(v) + ' a month' },
    savingsNow:{ name:'Saved so far', show:v => M(v) },
    retirementAge:{ name:'Retire at', show:v => String(v) },
    retirementScenario:{ name:'Lifestyle', show:v => X.SC[v] || v },
    lifeExp:{ name:'Plan until age', show:v => String(v) },
    inflationRate:{ name:'Inflation', show:v => v + '% a year', direct:true },
    retirementPostGrowth:{ name:'Growth after retiring', show:v => v + '% a year', direct:true },
    growthRate:{ name:'How fast your savings grow', show:v => v + '% a year', direct:true },
  };
  const beforeStore = () => { const x = X.store(); if(!x.before || typeof x.before !== 'object') x.before = {}; return x.before; };
  const same = (a, b) => JSON.stringify(a === undefined ? null : a) === JSON.stringify(b === undefined ? null : b);
  function lineMap(list){ const m = {}; (list || []).forEach(i => { if(i && i.id != null) m[String(i.id)] = i; }); return m; }
  function trackBefore(old){
    const B = beforeStore(), now = Date.now(); let touched = false;
    const note = (key, was, cur, label) => {
      const e = B[key];
      if(e){ if(same(e.was, cur)){ delete B[key]; touched = true; } return; }
      if(!same(was, cur) && was != null){ B[key] = { was, at:now, label }; touched = true; }
      // Saving: also keep what years and months with their own saving had, so
      // "Back to" puts those back too (a "save more" change moves them together).
      if(key === 'baseSavings' && B[key] && B[key].at === now){
        const own = (o, f) => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => v && v.savings != null).map(([k, v]) => [k, Number(v.savings) || 0]));
        B[key].years = own(old.yearlyBases); B[key].months = own(old.monthlyOverrides);
      }
    };
    Object.keys(SCALAR).forEach(k => { if(!same(old[k], state[k])) note(k, old[k], state[k], SCALAR[k].name); });
    [['baseExpenses','e:'], ['baseIncome','i:']].forEach(([f, pre]) => {
      if(same(old[f], state[f])) return;
      const a = lineMap(old[f]), b = lineMap(state[f]);
      Object.keys(b).forEach(id => { if(a[id] && !same(a[id].amount, b[id].amount)) note(pre + id, Number(a[id].amount) || 0, Number(b[id].amount) || 0, b[id].name); });
    });
    // Forget lines that no longer exist, and keep the list short.
    Object.keys(B).forEach(k => { const m = /^([ei]):(.+)$/.exec(k); if(m && !lineMap(state[m[1] === 'e' ? 'baseExpenses' : 'baseIncome'])[m[2]]){ delete B[k]; touched = true; } });
    const keys = Object.keys(B).sort((x, y) => B[y].at - B[x].at); keys.slice(60).forEach(k => { delete B[k]; touched = true; });
    return touched;
  }
  function curOf(key){
    if(SCALAR[key]) return state[key];
    const m = /^([ei]):(.+)$/.exec(key); if(!m) return null;
    const it = lineMap(state[m[1] === 'e' ? 'baseExpenses' : 'baseIncome'])[m[2]]; return it ? Number(it.amount) || 0 : null;
  }
  const showOf = (key, v) => SCALAR[key] ? SCALAR[key].show(v) : M(v) + ' a month';
  X.beforeOf = key => { const e = beforeStore()[key]; if(!e || same(e.was, curOf(key))) return null; return { was:e.was, at:e.at, label:e.label, text:showOf(key, e.was), linkText:'Back to ' + (SCALAR[key] && SCALAR[key].show(e.was).endsWith(' a month') ? M(e.was) : showOf(key, e.was).replace(/ a month$/, '')) }; };
  X.backTo = function(key){
    const b = X.beforeOf(key); if(!b) return;
    const label = `${b.label}: back to ${showOf(key, b.was)}`;
    if(SCALAR[key] && SCALAR[key].direct){
      const keep = state[key]; state[key] = b.was;
      if(typeof invalidateSelectors === 'function') invalidateSelectors(); save();
      NLP.toast(label + ' · saved', '', { label:'Undo', fn:() => { state[key] = keep; if(typeof invalidateSelectors === 'function') invalidateSelectors(); save(); } });
      return;
    }
    const e = beforeStore()[key] || {};
    NLP.record(label, s => {
      if(key === 'baseSavings'){
        // Years and months that moved with the saving go back with it; one changed since on purpose keeps its own amount.
        const delta = (Number(s.baseSavings) || 0) - (Number(b.was) || 0);
        Object.entries(e.years || {}).forEach(([y, v]) => { const yb = s.yearlyBases && s.yearlyBases[y]; if(yb && yb.savings != null && Math.round(yb.savings) === Math.round(v + delta)) yb.savings = v; });
        Object.entries(e.months || {}).forEach(([k, v]) => { const o = s.monthlyOverrides && s.monthlyOverrides[k]; if(o && o.savings != null && Math.round(o.savings) === Math.round(v + delta)) o.savings = v; });
      }
      if(SCALAR[key]){ s[key] = b.was; return; }
      const m = /^([ei]):(.+)$/.exec(key), it = lineMap(s[m[1] === 'e' ? 'baseExpenses' : 'baseIncome'])[m[2]];
      if(!it) throw new Error(`${b.label} is no longer in your plan`);
      // Years and months still to come that moved with the plan go back with it; one changed since on purpose keeps its own amount.
      const f = m[1] === 'e' ? 'expenses' : 'income', now = Math.round(Number(it.amount) || 0), nowKey = `${CY}-${String(CM + 1).padStart(2, '0')}`;
      const own = [...Object.entries(s.yearlyBases || {}).filter(([y]) => +y >= CY), ...Object.entries(s.monthlyOverrides || {}).filter(([k]) => k >= nowKey)];
      own.forEach(([, o]) => { const l = o && Array.isArray(o[f]) && lineMap(o[f])[m[2]]; if(l && Math.round(Number(l.amount) || 0) === now) l.amount = b.was; });
      it.amount = b.was;
    });
  };
  // Doors for the side panel: "Before your change" for the given keys.
  X.backDoors = keys => keys.map(k => [k, X.beforeOf(k)]).filter(x => x[1]).slice(0, 3)
    .map(([k, b]) => X.door(H(`${b.label}: ${b.text}`), null, { label:b.linkText, onclick:`NLX.backTo('${X.js(k)}')` }));
  X.beforeKeys = changed => { const out = []; changed.forEach(f => {
    if(SCALAR[f]) out.push(f);
    if(f === 'baseExpenses' || f === 'baseIncome'){ const pre = f === 'baseExpenses' ? 'e:' : 'i:'; Object.keys(beforeStore()).filter(k => k.startsWith(pre)).sort((a, b) => beforeStore()[b].at - beforeStore()[a].at).forEach(k => out.push(k)); }
  }); return out; };

  // ── Watching for a saved change ──────────────────────────────────────────
  let base = null;      // { sig, snap, at } the plan as last explained
  let cur = null;       // the explanation on show
  function settle(){
    if(!ready()) return;
    const sig = sigNow();
    if(!base){ base = { sig, snap:snapNow(), at:Date.now() }; return; }
    if(sig === base.sig) return;
    const snap = snapNow(), now = Date.now();
    try { if(trackBefore(base.snap)) setTimeout(() => { try { save(); } catch(_){} }, 0); } catch(err){ console.warn('[nl] before', err); }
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
    cur = { at:now, ctx:ctxAtChange || ctxNow(), fromSig:from.sig, fromSnap:from.snap, f0, f1, what:keepFrom && cur.what ? (what && what !== cur.what && !/ · and more$/.test(cur.what) ? cur.what + ' · and more' : cur.what) : what,
      changed:F.filter(k => JSON.stringify(from.snap[k] === undefined ? null : from.snap[k]) !== JSON.stringify(state[k] === undefined ? null : state[k])), histAt:h0 ? h0.at : 0 };
    base = { sig, snap, at:now };
    // Already on to something else since the change: keep the explanation for
    // "Before your change", but don't cover what the person is doing now.
    if(movedOnAt > changedAt + 300 || (ctxAtChange && !sameCtx(ctxAtChange, ctxNow()))) cur = null;
    ctxAtChange = null;
    NLP.refreshPanel();
  }
  let t = null, changedAt = 0, movedOnAt = 0, ctxAtChange = null;
  // The person moved on (pressed or typed in the page, not in the side panel):
  // the explanation steps aside, so the page's own panel (and its button) shows.
  const movedOn = e => {
    const el = e.target; if(!el || !el.closest) return;
    if(el.closest('#nl-side') || !el.closest('#app .content')) return;
    movedOnAt = Date.now();
    if(cur && movedOnAt - cur.at > 300){ cur = null; NLP.refreshPanel(); }
  };
  document.addEventListener('click', movedOn, true);
  document.addEventListener('input', movedOn, true);
  const later = () => { if(!t){ changedAt = Date.now(); ctxAtChange = ctxNow(); } clearTimeout(t); t = setTimeout(() => { if(NLP.typingDelay() > 100){ later(); return; } t = null; try { settle(); } catch(err){ console.warn('[nl] explain', err); } }, 1200); };
  if(typeof bus !== 'undefined') bus.on('state:changed', later);
  setTimeout(() => { try { settle(); } catch(_){} }, 1600);

  // ── Words ────────────────────────────────────────────────────────────────
  const pctOf = v => v == null ? null : Math.round(v * 100);
  const rel = (a, b) => (a == null || b == null || !a) ? 0 : (b - a) / Math.abs(a);
  const penSig = f => JSON.stringify((f.pensions || []).map(p => [p.start, p.end, p.monthly]));
  const WHAT = { baseSavings:'Your saving', savingsNow:'What you have saved so far', yearlyBases:'A future year', monthlyOverrides:'One month', baseIncome:'Your income', baseExpenses:'Your costs', trips:'A trip', lineEnds:'When a line ends', lineInfo:'Whose an income is, and how often it comes', home:'Your home',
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
  function overview(){ return build(cur, false); }
  // e = { f0, f1, changed, what, at, histAt }; preview = before the change is saved.
  function build(e, preview){
    const f0 = e.f0, f1 = e.f1, L = f1.lifeExp;
    const dPct = (f0.pct != null && f1.pct != null) ? f1.pct - f0.pct : 0;
    const dRet = rel(f0.atRet, f1.atRet), dEnd = rel(f0.atEnd, f1.atEnd);
    const gapOf = f => { const l = X.lastPension(f); return isFinite(l) ? Math.max(0, l - f.retAge) : 0; };
    const gap0 = gapOf(f0), gap1 = gapOf(f1);
    const penSame = penSig(f0) === penSig(f1) && pctOf(f0.penShare) === pctOf(f1.penShare) && gap0 === gap1;
    const retSame = !dPct && Math.abs(dRet) < 0.005 && Math.abs(dEnd) < 0.005 && f0.retAge === f1.retAge && f0.scenario === f1.scenario && penSame && f0.spendM === f1.spendM;
    const dSav = Math.round((Number(f1.saved) || 0) - (Number(f0.saved) || 0)), nowSame = f0.shortN === f1.shortN && Math.round(f0.ffLow) === Math.round(f1.ffLow) && !dSav;
    // Headline: the answer first.
    let headline;
    const tail = dPct ? `, ${Math.abs(dPct) === 1 ? 'one' : Math.abs(dPct)} ${dPct > 0 ? 'more' : 'fewer'}` : ', the same as before';
    const would = preview ? 'would ' : '';
    if(retSame) headline = nowSame ? `This change ${preview ? 'would not touch' : 'does not touch'} your retirement or the next 12 months.` : `This change ${preview ? 'would not touch' : 'does not touch'} your retirement. It ${preview ? 'would change' : 'changes'} the next 12 months.`;
    else if(f1.pct == null) headline = 'Horizon can’t say yet: your plan has no retirement spending.';
    else if(f1.pct >= 80) headline = `You ${preview ? 'could' : 'can'} still afford your retirement spending: ${f1.pct} of 100 futures ${preview ? 'would last' : 'last'} to ${L}${tail}.`;
    else if(f1.pct >= 50) headline = `Your retirement spending ${would}${preview ? 'be' : 'is'} at risk: ${f1.pct} of 100 futures ${preview ? 'would last' : 'last'} to ${L}${tail}.`;
    else headline = `Your retirement spending ${preview ? 'would not be' : 'is not'} covered in most futures: ${f1.pct} of 100 ${preview ? 'would last' : 'last'} to ${L}${tail}.`;
    const graphic = (preview ? '' : `<p class="nlxe-what">${H(whatLine(e))}</p>`) + spendBar(f0, f1);
    const groups = [];
    // Now: the next 12 months.
    let now;
    if(f0.shortN !== f1.shortN){ const better = f1.shortN < f0.shortN;
      now = X.door(better ? 'More room in the Fun Fund' : 'Less room in the Fun Fund', { text:`${f1.shortN} short, was ${f0.shortN}`, kind:better ? 'green' : 'amber' }, null, H('Money, Next 12 months')); }
    else if(Math.round(f0.ffLow) !== Math.round(f1.ffLow)){ const better = f1.ffLow > f0.ffLow;
      now = X.door(better ? 'A little more room in the Fun Fund' : 'A little less room in the Fun Fund', { text:f1.shortN ? `Still ${f1.shortN} short` : 'Never short', kind:f1.shortN ? 'amber' : 'green' }, null, H('Money, Next 12 months')); }
    else if(dSav) now = X.door(H(`Your savings line starts ${NLP.money(Math.abs(dSav))} ${dSav > 0 ? 'higher' : 'lower'}`), { text:dSav > 0 ? 'Higher' : 'Lower', kind:dSav > 0 ? 'green' : 'amber' }, null, H('Money, Next 12 months'));
    else now = X.door('Nothing changes in the next 12 months', { text:'Same', kind:'grey' }, null, H('Money, Next 12 months'));
    // Your savings: what you have when you stop work.
    let sav, savWords = '';
    const moved = f1.retAge !== f0.retAge, when = moved ? ` at ${f1.retAge} than at ${f0.retAge}` : ' when you stop work';
    if(Math.abs(dRet) < 0.005) sav = X.door(H(moved ? `The same at ${f1.retAge} as at ${f0.retAge}` : 'The same when you stop work'), { text:'Same', kind:'grey' }, null, H('Future, Retirement'));
    else { const p = Math.max(1, Math.round(Math.abs(dRet) * 100)); savWords = `About ${p}% ${dRet > 0 ? 'more' : 'less'}${when}`;
      sav = X.door(H(savWords), { text:dRet > 0 ? 'Higher' : 'Lower', kind:dRet > 0 ? 'green' : 'amber' }, null, H('Future, Retirement')); }
    // Each year: income, savings and Fun Fund over a whole year, when the change reaches one.
    const y0 = f0.yr, y1 = f1.yr, M = v => NLP.money(Math.round(v)), sgn = v => (v > 0 ? '+' : '−') + M(Math.abs(v));
    const dI = y0 && y1 ? y1.inc - y0.inc : 0, dS = y0 && y1 ? y1.sav - y0.sav : 0, dF = y0 && y1 ? y1.fun - y0.fun : 0;
    if(y0 && y1 && (Math.abs(dI) >= 1 || Math.abs(dS) >= 1 || Math.abs(dF) >= 1)){
      const line = (name, d, upGood, why) => Math.abs(d) < 1 ? X.door(H(`${name}: not touched`), { text:'Same', kind:'grey' }, null, H(why))
        : X.door(H(`${name}: ${M(Math.abs(d))} ${d > 0 ? 'more' : 'less'} a year`), { text:sgn(d), kind:(d > 0) === upGood ? 'green' : 'amber' }, null, H(why));
      const pc = y1.inc > 0 ? Math.round(y1.fun / y1.inc * 100) : 0;
      const rail = !(y1.inc > 0) ? { text:'No income', kind:'ruby', why:`Nothing comes in in ${y1.year}.` }
        : y1.fun < 0 ? { text:'Short', kind:'ruby', why:`Costs and saving are ${M(-y1.fun)} more than what comes in, in ${y1.year}.` }
        : pc < 5 ? { text:'Tight', kind:'amber', why:`Only ${M(y1.fun)} a year left for fun, ${pc}% of what comes in.` }
        : { text:'OK', kind:'green', why:`${M(y1.fun)} a year left for fun, ${pc}% of what comes in.` };
      const shortWhy = f0.shortN !== f1.shortN ? `${f1.shortN} short months instead of ${f0.shortN} · Money, Next 12 months` : 'Money, Years ahead';
      groups.push({ title:`Each year, from ${y1.year}`, rows:[
        line('Income', dI, true, 'Money, This month'),
        line('Savings', dS, true, savWords ? savWords + ' · Future, Retirement' : 'Money, This month'),
        line('Fun Fund', dF, true, shortWhy),
        X.door(H(`The year after the change`), { text:rail.text, kind:rail.kind }, null, H(rail.why)) ] });
      if(moved) groups.push({ title:'Your savings', rows:[sav] });
    } else {
      groups.push({ title:'Now', rows:[now] });
      groups.push({ title:'Your savings', rows:[sav] });
    }
    // Your pension.
    const ps = (f1.pensions || []).filter(p => p.monthly > 0), sh = pctOf(f1.penShare), was = pctOf(f0.penShare);
    const list = ps.map(p => `${p.name} from ${p.start}`).join(', ');
    let pen;
    if(!ps.length) pen = X.door('No pension added', { text:'Missing', kind:'amber' }, { label:'Add a pension in Future', onclick:"NLX.go('nl-future','accounts')" }, H('So your savings pay for all your retirement spending.'));
    else if(penSame) pen = X.door(H(sh != null ? `Not touched: still ${sh}% of your spending` : 'Not touched by this change'), { text:'Same', kind:'grey' }, null, H('Future, Accounts · ' + list));
    else {
      const words = gap1 !== gap0 ? (gap1 > gap0 ? `${gap1 - gap0} more ${X.plural(gap1 - gap0, 'year', 'years')} before all your pensions pay` : `All your pensions pay ${gap0 - gap1} ${X.plural(gap0 - gap1, 'year', 'years')} sooner`) : sh != null && was != null && sh !== was ? `Pays ${sh}% of your spending, was ${was}%` : 'Your pensions changed';
      const worse = gap1 > gap0 || (sh != null && was != null && sh < was);
      pen = X.door(H(words), { text:worse ? 'Later' : 'Changed', kind:worse ? 'amber' : 'steel' }, null, H('Future, Accounts'));
    }
    groups.push({ title:'Your pension', rows:[pen] });
    if(preview) return { headline, graphic, groups };
    const back = X.backDoors(X.beforeKeys(e.changed));
    if(back.length) groups.push({ title:'Before your change', rows:back });
    // The one next step.
    const cmpOK = window.NLC && e.changed.every(k => ['baseSavings','retirementAge','retirementScenario'].includes(k)) && !retSame;
    const button = retSame ? { label:'See the next 12 months', onclick:"NLX.go('nl-money','forecast')" }
      : cmpOK ? { label:'Compare with before', onclick:'NLXE.compare()' } : { label:'See your retirement', onclick:"NLX.go('nl-future','runway')" };
    const links = [];
    const u = typeof window.nlUndoState === 'function' ? window.nlUndoState() : { ok:false }, h0 = ((state.nl && state.nl.history) || [])[0];
    if(u.ok && h0 && h0.at === e.histAt && h0.at >= e.at - 5 * 60 * 1000) links.push({ label:'Undo', short:'Undo', onclick:'nlUndo()' });
    links.push({ label:'Close', short:'Close', onclick:'NLXE.close()' }, { label:'Turn these off', short:'Turn off', onclick:'NLXE.set(false)' });
    return { headline, graphic, groups, button, links };
  }

  window.NLXE = {
    // Shown while the person stays where the change was made.
    follow(){ if(cur && cur.ctx) cur.ctx = ctxNow(); },
    active(){ if(!cur || isOff() || !NLP.isOn()) return false; if(document.getElementById('nlm-amt')) return false; if(!sameCtx(cur.ctx, ctxNow())){ cur = null; return false; } return true; },
    overview(){ try { return overview(); } catch(err){ console.warn('[nl] explain', err); cur = null; return null; } },
    // What a change would do, before it is saved: mutate(state) on a copy.
    preview(mutate, changed){ try { const f0 = X.figNow(), f1 = X.figIf(mutate); return build({ f0, f1, changed:changed || [], what:'', at:Date.now(), histAt:0 }, true); } catch(err){ console.warn('[nl] preview', err); return null; } },
    close(){ cur = null; NLP.refreshPanel(); },
    on:() => !isOff(),
    set(v){
      const x = X.store(), before = !!x.explainOff;
      x.explainOff = !v; if(!v) cur = null;
      base = null; settle();
      save(); NLP.refreshPanel();
      NLP.toast(v ? 'Horizon will explain your changes' : 'Explanations turned off. Turn them on in Settings, This app.', '', { label:'Undo', fn:() => { X.store().explainOff = before; save(); NLP.refreshPanel(); } });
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
