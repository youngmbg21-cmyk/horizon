/* ══ NEW LOOK (L+S) · Today ═════════════════════════════════════════════════
   One page: the number cards, one list of what needs you (most important
   first: the plan's own checks, what is new this week, reminders). Press a
   row and the side panel says why and offers the way out. The Fun Fund chart
   lives in Money, Next 12 months. "Write a full review" opens nl/review.js.
   Also here: the money-over-your-life chart (NLP.life), drawn on
   Future · Retirement, and the assistant's show_what_if.
   Every number comes from the app's own engine. New look only.             */
(function(){
  'use strict';
  if(!window.NLP) return;
  const NLP = window.NLP, H = NLP.h, P = 'nl-today';
  const st = () => NLP.ui(P);

  // ── Small helpers ─────────────────────────────────────────────────────
  const num = v => Number(v) || 0;
  const nom = () => typeof FE !== 'undefined' && !!(FE.display && FE.display.isNominal());
  const lensWords = () => nom() ? 'future money' : 'today’s money';
  const lifeExp = () => num(state.lifeExp) || 90;
  const ageTxt = a => (Math.round(a * 10) / 10).toString();
  const plural = (n, one, many) => n === 1 ? one : many;
  // "a, b and c".
  const listWords = arr => arr.length <= 1 ? (arr[0] || '') : arr.slice(0, -1).join(', ') + ' and ' + arr[arr.length - 1];

  // ── Money over your life: accumulation joined to the retirement sim ──────
  // x = age (fractional for the projection's year-ends), y = everything you
  // own, in today's or future money as the app-wide setting says.
  function lifeSeries(){
    const isNom = nom();
    const proj = getProjection();
    const nums = FE.retirement.numbers();
    const sim = nums._simResult || { labels:[], balData:[] };
    const cur = num(state.currentAge), ret = num(state.retirementAge), L = lifeExp();
    const ytr = Math.max(0, ret - cur);
    const nowV = savedSoFar() + (typeof getInvestmentAssets === 'function' ? getInvestmentAssets() : []).reduce((s, a) => s + num(a.balance), 0);
    const pts = [[cur, nowV]];
    if(ytr > 0){
      proj.forEach((p, y) => {
        // Year 0 ends in December; middle years end in December; the
        // retirement year ends this month, ytr years from now.
        const x = (y === ytr) ? cur + ytr : cur + y + (12 - CM) / 12;
        const v = isNom ? p.total : p.realTotal;
        if(x > pts[pts.length - 1][0]) pts.push([x, v]);
      });
    }
    const atRet = ytr > 0 ? pts[pts.length - 1][1] : num(nums.nestEgg);
    if(ytr === 0) pts[0] = [cur, atRet];
    const retStart = pts.length;
    sim.labels.forEach((age, i) => {
      if(age <= pts[pts.length - 1][0]) return;
      const real = num(sim.balData[i]);
      pts.push([age, isNom ? real * FE.inflation.factor(age - cur) : real]);
    });
    const end = pts[pts.length - 1];
    return {
      pts, retStart, cur, ret, L, now:nowV, atRet, atEnd:end[1], endAge:end[0],
      // With no retirement spending there is nothing to fund, so no verdict:
      // 'empty' asks for the numbers instead of saying "Well funded".
      runout: nums.runoutAge || null, verdict: nums.verdict, verdictKey: num(nums.totalExp) > 0 ? nums.verdictKey : 'empty',
      coverage: num(nums.coveragePct),
    };
  }

  NLP.lifeSeries = lifeSeries;   // shared with the extra tabs (nl/x-*.js)

  // ── What-ifs: computed on a temporary copy, never saved ───────────────
  const WI = {
    save_more:      { dflt:5000, min:100, max:1e6, chip:v => `Save ${NLP.money(v)} more a month`, short:v => `you save ${NLP.money(v)} more a month`,
                      apply:(s, v) => {
                        s.baseSavings = num(s.baseSavings) + v;
                        Object.values(s.yearlyBases || {}).forEach(b => { if(b && b.savings != null) b.savings = num(b.savings) + v; });
                        Object.values(s.monthlyOverrides || {}).forEach(o => { if(o && o.savings != null) o.savings = num(o.savings) + v; });
                      } },
    retire_earlier: { dflt:3, min:1, max:30, chip:v => `Retire ${v} ${plural(v, 'year', 'years')} earlier`, short:v => `you retire ${v} ${plural(v, 'year', 'years')} earlier, at ${num(state.retirementAge) - v}`,
                      apply:(s, v) => { s.retirementAge = num(s.retirementAge) - v; } },
    growth_lower:   { dflt:2, min:0.5, max:6, chip:v => `Markets ${ageTxt(v)}% weaker`, short:v => `markets grow ${ageTxt(v)}% a year less, before and after you retire`,
                      apply:(s, v) => {
                        s.growthRate = Math.max(0, num(s.growthRate) - v);
                        s.retirementPostGrowth = Math.max(0, (s.retirementPostGrowth == null ? 4 : num(s.retirementPostGrowth)) - v);
                        (s.externalAssets || []).forEach(a => { if(a && a.growthRate != null) a.growthRate = Math.max(0, num(a.growthRate) - v); });
                      } },
  };
  function wiLimit(kind, v){
    const d = WI[kind]; let x = v == null || v === '' || !isFinite(+v) ? d.dflt : +v;
    if(kind === 'retire_earlier') x = Math.round(x);
    x = Math.min(d.max, Math.max(d.min, x));
    if(kind === 'retire_earlier') x = Math.min(x, Math.max(0, num(state.retirementAge) - num(state.currentAge) - 1));
    return x;
  }
  const retireEarlierPossible = () => num(state.retirementAge) - num(state.currentAge) - 1 >= 1;
  // NLP.whatIf restores its own list of fields; retirementPostGrowth is put back here as well.
  function runWhatIf(kind, v){
    const keepPost = state.retirementPostGrowth;
    try { return NLP.whatIf(s => WI[kind].apply(s, v), () => lifeSeries()); }
    finally {
      if(keepPost === undefined) delete state.retirementPostGrowth; else state.retirementPostGrowth = keepPost;   // already put back by NLP.whatIf
    }
  }
  function activeWI(){
    const w = st().wi; if(!w || !WI[w.kind]) return null;
    // A save-more what-if ends once the plan's savings change (for example after Apply).
    if(w.kind === 'save_more' && w.base !== state.baseSavings){ st().wi = null; return null; }
    if(w.kind === 'retire_earlier' && !retireEarlierPossible()){ st().wi = null; return null; }
    return w;
  }
  function setWI(kind, v){
    if(!kind || kind === 'off' || !WI[kind]){ st().wi = null; return null; }
    if(kind === 'retire_earlier' && !retireEarlierPossible()) return null;
    st().wi = { kind, val:wiLimit(kind, v), base:state.baseSavings };
    return st().wi;
  }

  // ── Trips that take the Fun Fund below zero ───────────────────────────
  function tripsInWindow(months){
    const keys = new Set(months.map(m => m.key)), out = [];
    (state.trips || []).forEach(t => (t.expenses || []).forEach(ex => {
      const k = String(ex.date || '').slice(0, 7);
      if(keys.has(k) && num(ex.amount) > 0) out.push({ trip:t.name || 'Trip', name:ex.name || '', key:k, amount:num(ex.amount) });
    }));
    return out;
  }

  // ── Everything the page and the panel read, from real data ────────────
  function model(){
    const nums = FE.retirement.numbers();
    const life = lifeSeries();
    const months = get12Months();
    const ti12 = months.reduce((s, m) => s + num(m.pureIncome), 0);
    const sv12 = months.reduce((s, m) => s + num(m.savings), 0);
    const savePct = ti12 > 0 ? sv12 / ti12 * 100 : 0;
    const bricks = (typeof getLifeWallData === 'function' ? getLifeWallData(2) : []) || [];
    const green = bricks.filter(b => b.verdict === 'green').length;
    const amber = bricks.filter(b => b.verdict === 'amber').length;
    const red = bricks.filter(b => b.verdict === 'red').length;
    const run = months.map(m => num(m.funFund));
    const short = months.filter(m => num(m.funFund) < 0);
    const trips = tripsInWindow(months);
    // Trips that don't fit: the same check Plans › Trips uses, so both pages agree.
    const noFit = (state.trips || []).filter(t => window.NLPplans && NLPplans.statusOf && NLPplans.statusOf(t).key === 'nofit').map(t => t.name);
    const tripCause = noFit.length > 0;
    return { noFit, nums, life, months, ti12, sv12, savePct, bricks, green, amber, red, run, short, trips, tripCause, items:needs({ nums, life, months, short, trips, tripCause, noFit }).concat(reminders()) };
  }

  // ── Needs you: each item says what, why, and where it is fixed ────────
  // Open a page on a given tab (a link lands on ONE target, not the last tab used).
  const goTab = (panel, tab) => { const u = NLP.ui(panel); u.tab = tab; u.chosen = null; u.open = null; NLP.go(panel); };
  const GO = {
    pending:() => { if(typeof window.nlFlip === 'function') window.nlFlip('chat'); },
    short:() => goTab('nl-money', 'forecast'), trips:() => goTab('nl-plans', 'trips'),
    runout:() => goTab('nl-future', 'runway'), pension:() => { goTab('nl-future', 'accounts'); if(window.NLMP) NLMP.start(); }, profile:() => NLP.go('nl-yourplan'),
    rates:() => nlSettingsOpen('rates'),
  };
  function needs(d){
    const out = [];
    const pend = NLP.pendingChanges();
    if(pend.length) out.push({
      id:'pending', text:`Approve ${pend.length} suggested ${plural(pend.length, 'change', 'changes')}`,
      detail:pend.slice(0, 2).map(c => c.label).join(' · ') + (pend.length > 2 ? ` · and ${pend.length - 2} more` : ''),
      why:'Horizon prepared these. Nothing changes until you press Apply.',
      badge:{ text:'Waiting for you', kind:'amber' }, act:'See them in the conversation', go:"NLP.today.go('pending')",
    });
    const fm = NLFX.model(), cause = fm.cause, names = fm.shorts.map(x => NLFX.monthLong(x.key));
    if(fm.shorts.length) out.push({
      id:'short', fix:true, text:cause ? `${cause.name} empties the Fun Fund` : names.length === 1 ? `${names[0]} runs short` : `${names.length} months run short`,
      detail:cause ? `${names.length > 4 ? names.length + ' months' : NLFX.names(names)} ${plural(names.length, 'ends', 'end')} below zero because of it`
        : `The Fun Fund ends ${names.length > 4 ? names.length + ' months' : NLFX.names(names)} below zero`,
      why:'The Fun Fund pays for trips and extras. Below zero, the month costs more than you have.',
      badge:{ text:'Needs you now', kind:'ruby' }, act:'See the ways to fix it', go:"NLP.today.go('short')",
    });
    const other = d.noFit.filter(x => !cause || x !== cause.name);
    if(other.length) out.push({
      id:'trips', text:other.length === 1 ? `${other[0]} doesn’t fit the next 12 months` : `${other.length} trips don’t fit the next 12 months`,
      detail:other.length === 1 ? 'The Fun Fund cannot pay for it in time' : NLFX.names(other.slice(0, 3)) + (other.length > 3 ? ' and more' : ''),
      why:'A smaller budget or a later month usually makes a trip fit.',
      badge:{ text:'Doesn’t fit', kind:'ruby' }, act:'Open your trips', go:"NLP.today.go('trips')",
    });
    const L = lifeExp();
    if(d.life.runout && d.life.runout < L){
      out.push({
        id:'runout', text:`Your money runs out at ${d.life.runout}`,
        detail:`${L - d.life.runout} ${plural(L - d.life.runout, 'year', 'years')} before ${L}, on your ${String(state.retirementScenario || 'baseline')} retirement costs`,
        why:`On today’s plan your savings are used up ${L - d.life.runout} ${plural(L - d.life.runout, 'year', 'years')} before age ${L}.`,
        badge:{ text:'Needs you now', kind:'ruby' }, act:'Open your retirement plan', go:"NLP.today.go('runout')",
      });
    }
    // An income that ends leaves a later year short: the odds do not show it, so say it here.
    const gap = window.NLE ? NLE.shortFrom() : null, gone = gap ? NLE.all().filter(x => x.list === 'income' && x.e.idx != null && x.e.idx < gap.year * 12 + 11) : [], stop = gone.reduce((t, x) => t + x.amount, 0) >= (gap ? gap.amount : 0) - .5 && gone.length ? gone.reduce((a, b) => b.e.idx >= a.e.idx ? b : a) : null;
    if(stop) out.push({
      id:'endshort', text:`${gap.year} runs short when ${stop.name} stops`, detail:`${NLP.money(Math.round(gap.amount))} short each month that year`,
      head:`${stop.name} stops after ${NLP.monthLabel(stop.e.end)}, and ${gap.year} runs short.`, why:'Your odds above still count your full saving that year, so they look better than they are.',
      badge:{ text:'Look at this', kind:'amber' }, act:'Open Years ahead', run:() => NLP.view('nl-money', 'years'), go:"NLP.view('nl-money','years')",
    });
    const miss = [];
    if(!String(state.userName || '').trim()) miss.push('your name');
    if(!state.citizenship) miss.push('citizenship');
    if(!state.homeBase) miss.push('home base');
    if(!(state.retirementExpenses || []).some(e => num(e.amount) > 0)) miss.push('retirement costs');
    const profile = miss.length ? {
      id:'profile', text:miss.length === 1 ? `Your profile is missing ${miss[0]}` : `Your profile is missing ${miss.length} things`,
      detail:`Not filled in yet: ${listWords(miss)}`,
      why:state.homeBase ? 'Horizon uses these to size taxes, places and your retirement.' : 'Until Horizon knows where you live, no country’s rules are looked up for you.',
      badge:{ text:'Missing', kind:'amber' }, act:'Fill in your profile', go:"NLP.today.go('profile')",
    } : null, onlyName = miss.length === 1 && miss[0] === 'your name';
    if(window.NLM && NLM.hasPlan && !(state.baseIncome || []).some(x => num(x && x.amount) > 0)) out.push({
      id:'income', text:'No income is added yet', detail:'Every number in Horizon starts from what comes in',
      why:'Without it, Horizon can’t say if your months or years fit.', badge:{ text:'Missing', kind:'amber' }, act:'Add your income', go:"NLP.view('nl-yourplan');NLY.pick_row('income')",
    });
    if(profile && !onlyName) out.push(profile);
    if(state.pendingRates) out.push({
      id:'rates', text:'New exchange rates are ready',
      detail:'Your other currencies still use the rates from ' + (state.ratesUpdatedAt ? new Date(state.ratesUpdatedAt).toLocaleDateString('en-GB', { day:'numeric', month:'short', year:'numeric' }) : 'when you set them up'),
      why:'Nothing changes until you approve them in Settings.',
      badge:{ text:'Waiting for you', kind:'amber' }, act:'Review the rates', go:"NLP.today.go('rates')",
    });
    if(typeof getPensionAssets === 'function' && !getPensionAssets().length) out.push({
      id:'pension', text:'No pension is counted',
      detail:'Retirement rests on savings alone',
      why:'Your odds rest on savings alone. State and work pensions usually lift them.', head:'No pension is counted yet.',
      badge:{ text:'Missing', kind:'amber' }, act:window.NLMP ? NLMP.button().label : 'Add a pension', go:"NLP.today.go('pension')", also:[{ label:'Type it in yourself', onclick:'NLP.today.penForm()' }],
    });
    if(profile && onlyName) out.push(profile);   // a missing name changes no number, so it comes last
    return out;
  }


  // ── Reminders: shown on Needs you only when due ────────────────────────
  // Kept per household in state.nlReminders: done (id → the period it was
  // done for), later (id → hidden until), off (id → turned off for good).
  const RS = () => { if(!state.nlReminders || typeof state.nlReminders !== 'object') state.nlReminders = {}; const r = state.nlReminders; r.done = r.done || {}; r.later = r.later || {}; r.off = r.off || {}; return r; };
  const ymKey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  const REM_KINDS = { bank:'Every month', backup:'Every month', trip:'Trip', pension:'Every year', tax:'Every year', insurance:'Every year', report:'Every year' };
  const REM_NAMES = { bank:'Bank file', backup:'Backup file', trip:'Trip payments', pension:'Pensions', tax:'Tax return', insurance:'Insurance and beneficiaries', report:'Old place reports' };
  function reminders(){
    const r = RS(), now = new Date(), out = [];
    const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1), prevKey = ymKey(prev), yr = String(now.getFullYear());
    const add = (type, o) => {
      if(r.off[type]) return;
      const id = 'rem:' + type + (o.sub ? ':' + o.sub : '');
      if(r.done[id] === o.period) return;
      if(r.later[id] && Date.parse(r.later[id]) > Date.now()) return;
      out.push(Object.assign({ id, rem:true, type, every:REM_KINDS[type] }, o));
    };
    // 1. Last month's bank file (clears by itself once a file covers that month).
    const txs = Array.isArray(state.transactions) ? state.transactions : [];
    if(!txs.some(t => String(t.date || '').slice(0, 7) === prevKey))
      add('bank', { period:prevKey, text:`${prev.toLocaleDateString('en-GB', { month:'long' })}’s bank file`, detail:'So Money can compare plan and bank', head:`${prev.toLocaleDateString('en-GB', { month:'long' })}’s bank file is not in yet.`, why:'With it, each line shows what the bank really took. Until then Money shows your plan only.', badge:{ text:'Due', kind:'amber' }, act:'Add a bank file', run:() => { goTab('nl-money', 'bank'); if(window.NLM) NLM.pickFile(); } });
    // 2. A copy saved as a file in the last month (clears by itself after a download).
    const lf = Date.parse((typeof window.nlAutoInfo === 'function' && window.nlAutoInfo().lastFile) || '');
    if(!lf || Date.now() - lf > 30 * 864e5)
      add('backup', { period:ymKey(now), text:'Save a backup file', detail:lf ? 'No file saved in the last month' : 'No file saved yet', head:'Your plan is only in this browser.', why:'If the browser is cleared, the copies go too. One file a month is enough.', badge:{ text:'Due', kind:'amber' }, act:'Save a backup file', run:() => { if(typeof exportSlice === 'function') exportSlice('all'); } });
    // 3. Trip costs due in the next 14 days.
    (state.trips || []).forEach(t => (t.expenses || []).forEach(e => {
      const d = Date.parse(e.date || ''); if(!d) return;
      const days = Math.ceil((d - Date.now()) / 864e5); if(days < 0 || days > 14) return;
      add('trip', { sub:String(t.id) + ':' + String(e.id || e.name), period:String(e.date), text:`${t.name}: ${e.name}, ${NLP.money(e.amount)}`, detail:`Due ${new Date(d).toLocaleDateString('en-GB', { day:'numeric', month:'short' })}, from your trips`, why:'A trip cost is coming up soon.', badge:{ text:days === 0 ? 'Today' : `In ${days} ${plural(days, 'day', 'days')}`, kind:'steel' }, act:'Open the trip', run:() => { goTab('nl-plans', 'trips'); setTimeout(() => { if(window.NLPplans && NLPplans.choose) NLPplans.choose(t.id); }, 80); } });
    }));
    // 4. Pensions: each April, when the yearly statements arrive.
    if(now.getMonth() === 3)
      add('pension', { period:yr, text:'Check your pensions', detail:'The yearly statements have arrived. Update the amounts under Accounts', why:'Pension amounts change every year.', badge:{ text:'Due', kind:'amber' }, act:'Open your accounts', run:() => goTab('nl-future', 'accounts') });
    // 5. Tax return: asked about each spring; no country's own date is built in.
    const md = (now.getMonth() + 1) * 100 + now.getDate();
    if(md >= 315 && md <= 504)
      add('tax', { period:yr, text:'Look at your tax return', detail:'The last day to send it depends on the country you live in', why:'Once a year. Many countries want it in the spring.', badge:{ text:'Check', kind:'amber' }, act:'Ask when it is due', run:() => NLP.ask('When is our tax return due where we live, and what should we check before we send it?') });
    // 6. Insurance and beneficiaries: each September.
    if(now.getMonth() === 8)
      add('insurance', { period:yr, text:'Check insurance and beneficiaries', detail:'Life insurance, insurance from work and who gets the money', why:'Once a year, so cover and beneficiaries stay right.', badge:{ text:'Due', kind:'amber' }, act:'Check my files', run:() => NLP.ask('Check our insurance and beneficiaries in my files. Is anything missing or out of date?') });
    // 7. Place reports more than a year old.
    (Array.isArray(state.vault) ? state.vault : []).filter(v => v && v.type === 'deepdive').forEach(v => {
      const d = Date.parse(v.date || ''); if(!d || Date.now() - d < 365 * 864e5) return;
      const months = Math.round((Date.now() - d) / (30.44 * 864e5));
      add('report', { sub:String(v.id), period:String(v.date), text:`${v.location || 'A place'} report is ${months} months old`, detail:`Deep dive saved ${new Date(d).toLocaleDateString('en-GB', { month:'short', year:'numeric' })}`, why:'Costs, taxes and rules change. A new deep dive brings it up to date.', badge:{ text:'Worth a look', kind:'grey' }, act:'Open the report', run:() => { if(window.NBK) NBK.openReport(String(v.id)); } });
    });
    return out;
  }
  // The year at a glance for the side panel.
  function remYear(){
    const r = RS(), m = new Date().getMonth();
    const yearly = { 2:!r.off.tax, 3:!r.off.pension || !r.off.tax, 4:!r.off.tax, 8:!r.off.insurance };
    const monthly = !r.off.bank || !r.off.backup;
    const cells = ['J','F','M','A','M','J','J','A','S','O','N','D'].map((l, i) => `<span><i class="${yearly[i] ? 'y' : monthly ? 'm' : ''}${i === m ? ' n' : ''}"></i>${l}</span>`).join('');
    const parts = [monthly ? 'Light: every month (' + [!r.off.bank ? 'bank file' : '', !r.off.backup ? 'backup' : ''].filter(Boolean).join(', ') + ')' : '', Object.values(yearly).some(Boolean) ? 'Dark: ' + [!r.off.tax ? 'tax return Mar–May' : '', !r.off.pension ? 'pensions Apr' : '', !r.off.insurance ? 'insurance Sep' : ''].filter(Boolean).join(', ') : ''].filter(Boolean).join('. ');
    return `<div class="tdy-cap">Reminders this year</div><div class="tdy-cal">${cells}</div><div class="nlp-small tdy-cal-t">${H(parts)}.</div>`;
  }
  function comingUp(){
    const r = RS(), now = new Date(), y = now.getFullYear();
    const list = [['tax', new Date(y, 2, 15), 'Tax return opens'], ['pension', new Date(y, 3, 1), 'Check pensions'], ['insurance', new Date(y, 8, 1), 'Check insurance']]
      .filter(x => !r.off[x[0]]).map(x => { if(x[1] < now && !(x[0] === 'tax' && now < new Date(y, 4, 5)) && !(x[0] !== 'tax' && now.getMonth() === x[1].getMonth())) x[1] = new Date(y + 1, x[1].getMonth(), x[1].getDate()); return x; })
      .filter(x => x[1] > now).sort((a, b) => a[1] - b[1]).slice(0, 2);
    return list.map(x => ({ text:H(x[2]), badge:{ text:x[1].toLocaleDateString('en-GB', x[0] === 'tax' ? { day:'numeric', month:'short' } : { month:'long' }), kind:'grey' } }));
  }
  // ── Chart: money over your life ────────────────────────────────────────
  function lifeChart(m, alt){
    const r = m.life;
    return (w, h) => {
      const all = r.pts.concat(alt ? alt.life.pts : []);
      const yMax = Math.max(1, ...all.map(q => q[1])) * 1.1;
      const T = NLP.ticks(0, yMax, w < 520 ? 3 : 4, v => v === 0 ? '0' : NLP.moneyShort(v));
      const xt = [[r.cur, String(r.cur)]];
      for(let a = Math.ceil((r.cur + 1) / 10) * 10; a < r.L; a += 10) xt.push([a, String(a)]);
      xt.push([r.ret, String(r.ret)], [r.L, String(r.L)]);
      const xs = xt.sort((a, b) => a[0] - b[0]).filter((t, i, arr) => {
        if(t[0] === r.cur || t[0] === r.ret || t[0] === r.L) return arr.findIndex(u => u[0] === t[0]) === i;
        return Math.abs(t[0] - r.ret) >= 3 && Math.abs(t[0] - r.L) >= 3 && Math.abs(t[0] - r.cur) >= 3;
      });
      return NLP.chart({ w, h, x:[r.cur, r.L], y:[T.min, T.max], pad:{ l:58, r:14, t:12, b:24 }, yt:T.ticks, xt:xs,
        label:'Money over your life',
        hover:{ n:r.pts.length, x:i => r.pts[i][0],
          title:i => `Age ${Math.round(r.pts[i][0])}${r.pts[i][0] >= r.ret ? ' · retired' : ''}`,
          rows:i => { const out = [{ name:'Your plan', value:NLP.money(r.pts[i][1]), color:'var(--nl-accent)' }];
            if(alt){ const q = alt.life.pts.reduce((b, p) => Math.abs(p[0] - r.pts[i][0]) < Math.abs(b[0] - r.pts[i][0]) ? p : b, alt.life.pts[0]); if(q) out.push({ name:'What if (not saved)', value:NLP.money(q[1]), color:'#48639A' }); }
            return out; },
          y:i => { const out = [{ v:r.pts[i][1], color:'var(--nl-accent)' }]; if(alt){ const q = alt.life.pts.reduce((b, p) => Math.abs(p[0] - r.pts[i][0]) < Math.abs(b[0] - r.pts[i][0]) ? p : b, alt.life.pts[0]); if(q) out.push({ v:q[1], color:'#48639A' }); } return out; } },
        draw:({ sx, sy, line, area }) => {
          const all2 = r.pts;
          let s = `<rect x="${sx(r.ret).toFixed(1)}" y="${sy(T.max).toFixed(1)}" width="${Math.max(0, sx(r.L) - sx(r.ret)).toFixed(1)}" height="${(sy(T.min) - sy(T.max)).toFixed(1)}" class="tdy-ret"/>`;
          s += `<text x="${(sx(r.ret) + 6).toFixed(1)}" y="${(sy(T.max) + 14).toFixed(1)}" class="am">Retired, from ${r.ret}</text>`;
          s += `<path d="${area(all2, 0)}" class="tdy-area"/><path d="${line(all2)}" class="tdy-line"/>`;
          if(alt){
            s += `<path d="${line(alt.life.pts)}" class="tdy-dash"/>`;
            if(alt.life.ret !== r.ret && alt.life.ret > r.cur){
              const ax = sx(alt.life.ret), ay = sy(alt.life.atRet);
              s += `<circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="3.5" class="tdy-dot-st"/><text class="lab st" x="${(ax - 8).toFixed(1)}" y="${Math.max(12, ay - 10).toFixed(1)}" text-anchor="end">${H(NLP.moneyShort(alt.life.atRet))} at ${alt.life.ret}</text>`;
            }
          }
          // Now
          s += `<circle cx="${sx(r.cur).toFixed(1)}" cy="${sy(r.now).toFixed(1)}" r="4" class="tdy-dot-ink"/>`;
          const nowAbove = sy(r.now) > h - 50;
          // The highest point of the line over a label's width, so words never sit on it.
          const topOver = (a, b) => Math.min(...r.pts.filter(q => sx(q[0]) >= a - 12 && sx(q[0]) <= b + 12).map(q => sy(q[1])), 1e6), nowT = `Now, ${NLP.moneyShort(r.now)}`, nx = sx(r.cur) + 8;
          s += `<text class="lab" x="${nx.toFixed(1)}" y="${(nowAbove ? Math.max(12, Math.min(sy(r.now), topOver(nx, nx + nowT.length * 6.6)) - 10) : sy(r.now) + 18).toFixed(1)}">${H(nowT)}</text>`;
          // At retirement
          if(r.ret > r.cur){
            const rx = sx(r.ret), ry = sy(r.atRet);
            s += `<circle cx="${rx.toFixed(1)}" cy="${ry.toFixed(1)}" r="4" class="tdy-dot"/>`;
            s += `<text class="lab" x="${(rx - 8).toFixed(1)}" y="${Math.max(12, ry - 10).toFixed(1)}" text-anchor="end">${H(NLP.moneyShort(r.atRet))} at ${r.ret}</text>`;
          }
          // At the end (or where it runs out)
          const altEnd = alt ? alt.life.atEnd : null, planAbove = alt ? r.atEnd >= altEnd : false;
          if(r.runout && r.runout < r.L){
            s += `<circle cx="${sx(r.runout).toFixed(1)}" cy="${sy(0).toFixed(1)}" r="4" class="tdy-dot-rb"/><text class="lab rb" x="${(sx(r.runout) - 6).toFixed(1)}" y="${(sy(0) - 10).toFixed(1)}" text-anchor="end">Runs out at ${r.runout}</text>`;
          } else {
            const ey = sy(r.atEnd), txt = `${NLP.moneyShort(r.atEnd)} at ${r.L}`;
            let dy = alt ? (planAbove ? -12 : 18) : (ey < 40 ? 18 : -14);
            // Keep clear of the retirement label when the chart is narrow.
            if(!alt && r.ret > r.cur && sx(r.L) - 2 - txt.length * 6.6 < sx(r.ret) + 4 && Math.abs(ey + dy - (sy(r.atRet) - 10)) < 16) dy = 18;
            let ly = ey + dy; if(dy < 0) ly = Math.min(ly, topOver(sx(r.L) - txt.length * 6.6, sx(r.L)) - 8);
            s += `<text class="lab" x="${(sx(r.L) - 2).toFixed(1)}" y="${Math.min(h - 30, Math.max(12, ly)).toFixed(1)}" text-anchor="end">${H(txt)}</text>`;
          }
          if(alt){
            const ay = sy(altEnd), dy = planAbove ? 18 : -10;
            s += `<text class="lab st" x="${(sx(r.L) - 2).toFixed(1)}" y="${Math.min(h - 30, Math.max(12, ay + dy)).toFixed(1)}" text-anchor="end">What if: ${alt.life.runout && alt.life.runout < r.L ? 'runs out at ' + alt.life.runout : H(NLP.moneyShort(altEnd)) + ' at ' + r.L} · prepared, not saved</text>`;
          }
          return s;
        } });
    };
  }
  function lifeTitle(r){
    if(!(num(r.now) > 0) && !(num(r.atRet) > 0) && !(num(r.atEnd) > 0)) return 'Add your savings and accounts to see your money over your life.';
    const grow = r.ret > r.cur ? `Your money grows to about ${NLP.moneyShort(r.atRet)} by ${r.ret}` : `You have about ${NLP.moneyShort(r.atRet)} now`;
    if(r.runout && r.runout < r.L) return `${grow}, but runs out at ${r.runout}, ${r.L - r.runout} ${plural(r.L - r.runout, 'year', 'years')} before ${r.L}.`;
    if(r.runout) return `${grow}, and lasts until about ${r.runout}.`;
    return `${grow}, and still holds ${NLP.moneyShort(r.atEnd)} at ${r.L}.`;
  }

  // ── The page ───────────────────────────────────────────────────────────
  // One list. What is new this week (nl/x-week.js) joins it, unless the list already says it.
  const TONE = { ruby:0, amber:1, steel:2, green:2, grey:2 };
  function listOf(m){
    const week = window.NLX && NLX.weekItems ? NLX.weekItems() : [];
    const all = m.items.concat(week);
    return all.map((it, i) => ({ it, i })).sort((a, b) => ((a.it.id === 'pending' ? -1 : TONE[a.it.badge.kind] ?? 2) - (b.it.id === 'pending' ? -1 : TONE[b.it.badge.kind] ?? 2)) || a.i - b.i).map(x => x.it);
  }
  const actOf = it => it.go || (it.rem ? `NLP.today.remAct('${it.id}')` : '');
  function render(host){
    const m = model(), ui = st(), review = ui.tab === 'review' && NLP.review;
    if(review){
      host.innerHTML = `<div class="nl-wrap tdy">${NLP.head({ title:'Today', panel:P, tabs:[{ key:'review', on:true }], actions:NLP.review.actions() })}${NLP.review.body(m)}</div>`;
      NLP.review.wire(host); return;
    }
    ui.tab = 'now';
    const items = listOf(m);
    NLP.firstRow(P, items.map(it => it.id));
    const table = items.length ? `<div class="nl-tbl-wrap"><table class="nl-tbl tdy-needs"><thead><tr><th>What needs you, most important first</th><th class="r">Status</th></tr></thead><tbody>${items.map(it =>
      `<tr data-nl-row="${H(it.id)}"><td>${NLP.cell(NLP.sap(it.badge.kind === 'grey' ? 'steel' : it.badge.kind), it.text, it.detail)}</td><td class="r">${NLP.badge(it.badge.text, it.badge.kind)}</td></tr>`).join('')}</tbody></table></div>`
      : `<div class="nl-cell mid tdy-ok">${NLP.sap('green')}<div><span class="nm">Nothing needs you right now.</span></div></div>`;
    host.innerHTML = `<div class="nl-wrap tdy">${NLP.head({ title:'Today', panel:P, tabs:[{ key:'now', on:true }], actions:NLP.review ? NLP.pill('Write a full review', 'NLP.today.report()') : '' })}${table}</div>`;
    NLP.rows(host.querySelector('.tdy-needs tbody'), P, id => { const it = listOf(model()).find(x => x.id === String(id)); if(it) NLP.today.act(it.id); });
  }
  // The number cards: how the retirement, the saving and the life wall are doing.
  const oddsTone = p => p == null ? 'grey' : p >= 85 ? 'green' : p >= 70 ? 'amber' : 'ruby';
  NLP.oddsTone = oddsTone;
  NLP.kpis = {
    odds(go){ const r = lifeSeries(), f = NLX.figNow(); if(r.verdictKey === 'empty') return NLP.kpi({ id:'odds', icon:'bullseye', tone:'green', label:`Retire at ${state.retirementAge}`, value:'Not yet', note:'add what you’ll spend then', noteTone:'amber', graphic:NLP.track([0, NLP.C.g]), go:"NLP.to('nl-future','runway','spend')" });
      const p = f.pct == null ? Math.round(Math.min(100, r.coverage)) : f.pct; return NLP.kpi({ id:'odds', icon:'bullseye', tone:'green', label:`Retire at ${state.retirementAge}`, value:`${p} in 100`, note:'sure your money lasts', noteTone:oddsTone(p), graphic:NLP.track([p, NLP.C.g], [100 - p, p >= 70 ? NLP.C.a : NLP.C.r]), go }); },
    lasts(go){ const r = lifeSeries(), out = r.runout && r.runout < r.L; if(r.verdictKey === 'empty') return null;
      return NLP.kpi({ id:'lasts', icon:'hourglass-done', tone:'violet', label:'Money lasts', value:out ? `Until ${r.runout}` : `Past ${r.L}`, note:out ? `${r.L - r.runout} ${plural(r.L - r.runout, 'year', 'years')} too few` : `${NLP.moneyShort(r.atEnd)} still there`, noteTone:out ? 'ruby' : 'green', graphic:NLP.spark(r.pts.map(q => q[1]), NLP.C.v, i => out && r.pts[i][0] >= r.runout ? NLP.C.r : NLP.C.v), go }); },
    wall(go){ const b = (typeof getLifeWallData === 'function' ? getLifeWallData(2) : []) || []; if(!b.length || lifeSeries().verdictKey === 'empty') return null; const ok = b.filter(x => x.verdict === 'green').length, odd = b.filter(x => x.verdict !== 'green'), red = odd.some(x => x.verdict === 'red');
      return NLP.kpi({ id:'wall', icon:'shield', tone:'amber', label:'Life wall', value:`${ok} of ${b.length}`, note:odd.length ? `hold, ${odd.length} to watch${odd.length === 1 ? ` at ${odd[0].startAge}` : ''}` : 'parts of your life hold', noteTone:!odd.length ? 'green' : red ? 'ruby' : 'amber', graphic:NLP.cells(b.map(x => x.verdict === 'green' ? NLP.C.m : x.verdict === 'red' ? NLP.C.r : NLP.C.a)), go }); },
  };
  NLP.kpiRow('nl-today/now', () => { const m = model(), sp = Math.round(m.savePct);
    return [NLP.kpis.odds("NLP.view('nl-future','runway')"), NLP.kpis.lasts("NLP.view('nl-future','runway')"),
      NLP.kpi({ icon:'dollar-banknote', tone:'steel', label:'Saving', value:m.ti12 > 0 ? sp + '%' : 'No income yet', note:m.ti12 > 0 ? 'of income each month' : 'add what comes in', noteTone:m.ti12 <= 0 ? 'amber' : sp >= 20 ? 'green' : sp >= 10 ? 'amber' : 'ruby', graphic:NLP.track([sp, NLP.C.s]), go:"NLP.to('nl-money','plan','sav')" }),
      NLP.kpis.wall("NLP.view('nl-future','wall')")]; });

  // ── The side panel: the chosen row, why it matters, one button ──────────
  function overview(){
    if(st().tab === 'review' && NLP.review) return NLP.review.overview(model());
    const m = model(), items = listOf(m), it = items.find(x => x.id === String(st().chosen)) || items[0];
    if(!it){
      const up = comingUp();
      return { headline:'You’re on track. Nothing waits for you.', graphic:remYear(), groups:up.length ? [{ title:'Coming up', rows:up }] : [], button:{ label:'Open your retirement', onclick:"NLP.view('nl-future','runway')" } };
    }
    if(it.fix) return NLFX.panel();
    if(it.over) return it.over();
    const o = { headline:H(it.head || it.text + '.'), graphic:`<p class="nl-say">${H(it.why)}</p>${it.head ? '' : `<p class="nl-say" style="margin-top:8px">${H(it.detail)}.</p>`}`, groups:[], button:{ label:it.act, onclick:actOf(it) } };
    const more = (it.also || []).map(a => NLP.link(a.label, a.onclick));
    if(it.rem) more.push(NLP.link('Done', `NLP.today.remDone('${it.id}')`), NLP.link('Later', `NLP.today.remLater('${it.id}')`), NLP.link('Not for us', `NLP.today.remOff('${it.type}')`));
    if(more.length) o.graphic += `<div class="nl-inrow" style="margin-top:12px">${more.join('')}</div>`;
    if(it.rem) o.graphic += `<div style="margin-top:22px">${remYear()}</div>`;
    return o;
  }

  // ── Actions (called from the page and the panel) ──────────────────────
  NLP.today = {
    mode(m){ if(typeof window.applyDisplayMode === 'function') window.applyDisplayMode(m); else { state.displayMode = m; save(); } },
    wi(kind){ const w = st().wi; if(!kind || w && w.kind === kind) st().wi = null; else setWI(kind); NLP.rerender(); },
    act(id){ const it = listOf(model()).find(x => x.id === String(id)); if(!it) return; if(it.rem) NLP.today.remAct(id); else if(it.fix) NLP.view('nl-money', 'forecast'); else if(it.run) it.run(); else NLP.today.go(id); },
    penForm(){ NLP.view('nl-future', 'accounts'); if(window.NLF) NLF.penOpen(); },
    go(id){ const f = GO[String(id)]; if(f) f(); },
    remAct(id){ const it = reminders().find(x => x.id === id); if(it && it.run) it.run(); },
    remDone(id){ const it = reminders().find(x => x.id === id); if(!it) return; RS().done[id] = it.period; st().chosen = null; save(); NLP.toast(`${it.text}: done`, '', { label:'Undo', fn:() => { delete RS().done[id]; save(); } }); },
    remLater(id){ RS().later[id] = new Date(Date.now() + 7 * 864e5).toISOString(); st().chosen = null; save(); NLP.toast('Hidden for a week', '', { label:'Undo', fn:() => { delete RS().later[id]; save(); } }); },
    remOff(type){ RS().off[type] = true; st().chosen = null; save(); NLP.toast(`${REM_NAMES[type] || 'This'} reminder is off. Turn it back on in Settings.`, '', { label:'Undo', fn:() => { delete RS().off[type]; save(); } }); },
    remOn(type){ delete RS().off[type]; save(); NLP.toast(`${REM_NAMES[type] || 'This'} reminder is on`); },
    remNames:REM_NAMES,
    prepare(){
      const w = activeWI(); if(!w || w.kind !== 'save_more') return;
      const to = Math.round(num(state.baseSavings) + w.val);
      const r = NLP.propose(`Save ${NLP.money(w.val)} more a month in your plan`, [{ kind:'set_savings', where:'plan', amount:to,
        why:`From the what-if “Save ${NLP.money(w.val)} more a month”. Years or months with their own savings amount keep it.` }]);
      if(r && r.error) NLP.toast('That couldn’t be prepared: ' + r.error, 'warn');
      else { NLP.toast('Prepared. Nothing is saved until you press Apply.'); NLP.refreshPanel(); }
    },
    report(){
      NLP.view(P, 'review'); if(NLP.review.keep) NLP.review.keep();
    },
    model:() => model(),
  };

  // For Future · Retirement: the chart of everything you own, and the assistant's what-if on it.
  NLP.life = {
    now:() => { const wi = activeWI(), life = lifeSeries(); return { life, alt:wi ? { w:wi, life:runWhatIf(wi.kind, wi.val) } : null }; },
    chart:lifeChart, title:lifeTitle, lens:lensWords, chip:w => WI[w.kind].chip(w.val), canSave:w => w.kind === 'save_more',
  };
  NLP.register({ panel:P, section:'today', label:'Today', render, overview });

  // ── The assistant: draw a what-if on the Today chart ───────────────────
  const keyNums = r => ({
    retire_age:r.ret, life_expectancy:r.L,
    value_at_retirement:NLP.money(r.atRet), value_at_retirement_sek:Math.round(r.atRet),
    value_at_life_expectancy:NLP.money(r.atEnd), value_at_life_expectancy_sek:Math.round(r.atEnd),
    runs_out_at_age:r.runout || null, verdict:r.verdict, coverage_pct:Math.round(Math.min(100, r.coverage)),
  });
  NLP.addTool({
    def:{ name:'show_what_if',
      description:'Draw a what-if as a dashed line on the chart of everything you own over your life (opens Future, Retirement) and get its key numbers next to the plan’s. Never saved. kind: save_more (amount_or_years = extra SEK saved a month, default 5000), retire_earlier (years earlier, default 3), growth_lower (percentage points less market growth every year, default 2), off (removes the line).',
      input_schema:{ type:'object', properties:{
        kind:{ type:'string', enum:['save_more','retire_earlier','growth_lower','off'] },
        amount_or_years:{ type:'number', description:'SEK a month for save_more, years for retire_earlier, percentage points for growth_lower.' },
      }, required:['kind'], additionalProperties:false } },
    label:i => i && i.kind === 'off' ? 'Removing the what-if' : 'Drawing the what-if',
    run(input){
      const kind = input && input.kind;
      if(kind !== 'off' && !WI[kind]) return { error:'kind must be save_more, retire_earlier, growth_lower or off' };
      if(kind === 'retire_earlier' && !retireEarlierPossible()) return { error:'They are already at or within a year of their retirement age, so retiring earlier cannot be shown.' };
      const w = setWI(kind, input.amount_or_years);
      if(NLP.isOn()) NLP.view('nl-future', 'runway');
      const plan = lifeSeries();
      if(!w) return { shown:false, note:'The what-if line is off. The chart shows the plan only.', plan:keyNums(plan) };
      const alt = runWhatIf(w.kind, w.val);
      return { shown:true, what_if:WI[w.kind].chip(w.val), money_shown_in:lensWords(), plan:keyNums(plan), what_if_result:keyNums(alt),
        note:'Not saved. Drawn dashed on the chart under Future, Retirement. Only saving more can be prepared as a real change (propose_changes, set_savings, where plan).' };
    },
  });
  NLP.addSystem('\n- show_what_if draws a what-if (save more, retire earlier, weaker markets) as a dashed line on the Retirement chart and returns its key numbers. What-ifs are never saved; say so.');

  // ── Styles (new look only, scoped to this page and its panel graphic) ──
  NLP.css('nl-today-css', `
html.nl { --tdy-steel:#48639A; --tdy-amber:#8A5A0A; --tdy-amber-bg:#FBEEDB; --tdy-ruby:#8F2A22; --tdy-ruby-bg:#FBE5E3; --tdy-cost:#C9CED8; --tdy-fun:#9FD2BF; --tdy-green:#9FD2BF; --tdy-wall-amber:#E9C38A; --tdy-wall-red:#E0A39C; }
.nl-page svg.nl-svg .tdy-line { fill:none; stroke:var(--nl-accent); stroke-width:2.5; stroke-linejoin:round; }
.nl-page svg.nl-svg .tdy-area { fill:var(--nl-accent); opacity:.13; }
.nl-page svg.nl-svg .tdy-dash { fill:none; stroke:var(--tdy-steel); stroke-width:2; stroke-dasharray:5 4; }
.nl-page svg.nl-svg .tdy-ret { fill:var(--tdy-amber-bg); opacity:.6; }
.nl-page svg.nl-svg .tdy-dot { fill:var(--nl-accent); }
.nl-page svg.nl-svg .tdy-dot-ink { fill:var(--nl-ink); }
.nl-page svg.nl-svg .tdy-dot-rb { fill:var(--tdy-ruby); }
.nl-page svg.nl-svg .tdy-dot-st { fill:var(--tdy-steel); }
.nl-page svg.nl-svg text.am { fill:var(--tdy-amber); }
.nl-page svg.nl-svg text.rb { fill:var(--tdy-ruby); font-weight:500; }
.nl-page svg.nl-svg text.lab.st { fill:var(--tdy-steel); }
.nl-page svg.nl-svg text.lab.rb { fill:var(--tdy-ruby); }
html.nl.nl-phone #panel-nl-today .nl-wrap { --wl:12px; --wr:12px; }
#panel-nl-today .tdy-ok { padding:6px 0 10px; } #panel-nl-today .tdy-ok .nm { font-weight:600; }
html.nl .tdy-why { margin:0; color:var(--nl-quiet); font-size:13.5px; }
#panel-nl-today .tdy-needs .nl-inrow { display:flex; flex-wrap:wrap; gap:4px 14px; margin-top:4px; }
html.nl .tdy-cal { display:grid; grid-template-columns:repeat(12,minmax(0,1fr)); gap:4px; font-size:11px; color:var(--nl-detail); text-align:center; margin-top:4px; }
html.nl .tdy-cal i { display:block; height:20px; border-radius:4px; background:#EDEDF0; margin-bottom:2px; }
html.nl .tdy-cal i.m { background:#A9D7CB; } html.nl .tdy-cal i.y { background:var(--nl-accent); } html.nl .tdy-cal i.n { outline:2px solid var(--nl-ink); outline-offset:-1px; }
html.nl .tdy-cal-t { margin-top:4px; }
`);
})();
