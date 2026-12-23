// When a cost or an income ends (state.lineEnds; the rules are in index.html, "WHEN A LINE ENDS").
// The words on a line, the "Ends" part of a line's editor and its side panel, and on
// Money › Years ahead the timeline of what ends when and how tight each year is.
(function(){
  'use strict';
  const NLP = window.NLP; if(!NLP || !window.NLM) return;
  const E = window.NLE = {}, H = NLP.h, X = window.NLX, C = NLP.C, PANEL = 'nl-money', M = v => NLP.money(Math.round(v)), num = v => Number(v) || 0;
  const NOW = () => CY * 12 + CM, keyOf = i => `${Math.floor(i / 12)}-${String(i % 12 + 1).padStart(2, '0')}`;
  const lab = i => NLP.monthLabel(keyOf(i)), norm = x => String(x || '').trim().toLowerCase();
  const MON = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const retIdx = () => (CY + Math.max(0, num(state.retirementAge) - num(state.currentAge))) * 12 + CM;

  // ── Every line with an end ───────────────────────────────────────────────
  // { id, list, name, amount, e (hzEndOf) }, the soonest first; one that never clears is last.
  E.all = function(){
    if(!hzHasEnds()) return [];
    const out = [], seen = new Set(), add = (l, list) => (Array.isArray(l) ? l : []).forEach(x => {
      const e = hzEndOf(list, x.name); if(!e || seen.has(e.id)) return; seen.add(e.id); out.push({ id:e.id, list, name:x.name, amount:num(x.amount), e });
    });
    const p = getPlanned(CY, CM); add(p.incomeItems, 'income'); add(p.expenseItems, 'expenses'); add(state.baseIncome, 'income'); add(state.baseExpenses, 'expenses');
    Object.values(state.yearlyBases || {}).concat(Object.values(state.monthlyOverrides || {})).forEach(b => { if(b){ add(b.income, 'income'); add(b.expenses, 'expenses'); } });
    return out.sort((a, b) => (a.e.idx ?? 1e9) - (b.e.idx ?? 1e9));
  };
  E.live = () => E.all().filter(x => !x.e.over);
  // The words on a line, as [text, colour].
  function words(e, list){
    if(!e) return ['No end date', 'grey'];
    if(e.sold) return [`Until ${lab(e.idx)}, home sold`, 'steel'];
    if(e.debt) return e.idx == null ? [e.stops != null ? `Stops ${lab(e.stops)}, not paid off` : 'Never paid off', 'ruby'] : [`Paid off ${lab(e.idx)}`, 'green'];
    return [`${e.about ? 'About' : 'Until'} ${lab(e.idx)}`, list === 'income' ? 'amber' : 'steel'];
  }
  E.words = x => words(x.e, x.list)[0];
  E.pill = r => { const w = words(hzEndOf(r.list, r.name), r.list); return `<span class="nle-p ${w[1]}">${H(w[0])}</span>`; };
  // A closed group says how many of its lines end.
  E.group = rows => { const n = rows.filter(r => r.kind === 'line' && hzEndOf(r.list, r.name)).length; return n ? `<span class="nle-p steel">${n} of ${rows.length} end${n === 1 ? 's' : ''}</span>` : ''; };

  // ── The editor ───────────────────────────────────────────────────────────
  // ed.eMode: no / about / date / debt; ed.eM (0-11), ed.eY; ed.to. "Still to pay" and
  // "Interest" are boxes (nlm-owe, nlm-rate), kept like the amount while the page redraws.
  const stored = r => r === 'add' || !r ? null : hzEndOf(r.list, r.name);
  function start(r, ed){
    if(ed.eMode != null) return;
    const e = stored(r), i = e && !e.debt && e.idx != null ? e.idx : NOW() + 24;
    ed.eMode = !e ? 'no' : e.debt ? 'debt' : e.about ? 'about' : 'date'; ed.eM = i % 12; ed.eY = Math.floor(i / 12); ed.to = e ? e.to : 'fun';
  }
  const pct = v => String(Math.round(v * 100) / 100);
  E.field = function(r, list, ed){
    start(r, ed);
    if(list === 'income' && ed.eMode === 'debt') ed.eMode = 'no';
    const e = stored(r), opts = [['no','No end date'],['about','About…'],['date','On a date']].concat(list === 'expenses' ? [['debt','When it is paid off']] : []);
    const last = Math.max(Math.floor(retIdx() / 12) + 1, CY + 15, ed.eY), years = []; for(let y = CY; y <= last; y++) years.push(y);
    let h = `<div class="nl-field"><span class="lb">Ends</span><div class="nlm-pills">${opts.map(o => `<button type="button" class="nl-gp${ed.eMode === o[0] ? ' on' : ''}" aria-pressed="${ed.eMode === o[0]}" onclick="NLM.set('eMode','${o[0]}')">${H(o[1])}</button>`).join('')}</div><span></span></div>`;
    if(ed.eMode === 'about' || ed.eMode === 'date'){
      h += `<div class="nl-field"><span class="lb">${ed.eMode === 'about' ? 'Last month, about' : 'Last month'}</span><span class="nle-when"><select aria-label="Month" onchange="NLM.set('eM',+this.value)">${MON.map((m, i) => `<option value="${i}"${i === ed.eM ? ' selected' : ''}>${m}</option>`).join('')}</select><select aria-label="Year" onchange="NLM.set('eY',+this.value)">${years.map(y => `<option${y === ed.eY ? ' selected' : ''}>${y}</option>`).join('')}</select></span><span></span></div>`;
    } else if(ed.eMode === 'debt'){
      const d = e && e.debt ? e : null;
      h += `<div class="nl-field"><span class="lb">Still to pay</span><span class="nlm-amtw"><input type="text" inputmode="decimal" id="nlm-owe" class="nl-num-in" value="${d ? H(NLM.toShown(d.owe)) : ''}" placeholder="What is left today" aria-label="Still to pay" oninput="NLM.typing()" onkeydown="if(event.key==='Enter'){event.preventDefault();NLM.saveLine();}"> <span class="nlm-cur">${H(NLM.curSym())}</span></span><span></span></div>`;
      h += `<div class="nl-field"><span class="lb">Interest</span><span class="nlm-amtw"><input type="text" inputmode="decimal" id="nlm-rate" class="nl-num-in" value="${d ? H(pct(d.rate)) : ''}" placeholder="0" aria-label="Interest, percent a year" oninput="NLM.typing()" onkeydown="if(event.key==='Enter'){event.preventDefault();NLM.saveLine();}"> <span class="nlm-cur">% a year</span></span><span></span></div>`;
    }
    return h + (window.NLQ && r && r !== 'add' ? NLQ.note(list, r.name) : '') + `<p class="nl-note nle-say" id="nle-say" aria-live="polite">${ed.eMode === 'debt' || ed.eMode === 'about' ? sayOf(r, list, ed) : ''}</p>`;
  };
  // What the boxes say now: { e:the end to store (null for none) } or { why:what is missing }.
  E.draft = function(r, list, ed){
    start(r, ed);
    const to = list === 'expenses' ? (ed.to || 'fun') : undefined, now = NOW();
    if(ed.eMode === 'no') return { e:null };
    if(ed.eMode !== 'debt'){
      const i = ed.eY * 12 + ed.eM; if(i < now) return { why:`${NLP.monthLabel(keyOf(i))} is already over. Pick ${NLP.monthLabel(keyOf(now))} or later.`, short:'Pick a later month' };
      const e = { end:keyOf(i) }; if(ed.eMode === 'about') e.about = true; if(to) e.to = to; return { e };
    }
    const a = document.getElementById('nlm-owe'), b = document.getElementById('nlm-rate'), d = stored(r), rawA = a ? a.value.trim() : d && d.debt ? String(NLM.toShown(d.owe)) : '', rawB = b ? b.value.trim() : d && d.debt ? pct(d.rate) : '';
    if(!/\d/.test(rawA) || !(NLM.parseNum(rawA) > 0)) return { why:'Type what is still left to pay.', short:'Type what is left to pay' };
    const rate = rawB === '' ? 0 : parseFloat(rawB.replace(/[^\d.,-]/g, '').replace(',', '.'));
    if(!(rate >= 0 && rate <= 100)) return { why:'Interest is a number from 0 to 100.', short:'Check the interest' };
    const owe = d && d.debt && rawA === String(NLM.toShown(d.owe)) ? d.owe : NLM.fromShown(rawA);
    return { e:{ owe, rate, at:keyOf(now), to } };
  };
  const plain = e => !e ? 'none' : e.debt != null || e.owe != null ? `d${Math.round(num(e.owe))}|${num(e.rate)}|${e.to || 'fun'}` : `${e.end}|${!!e.about}|${e.to || 'fun'}`;
  E.changed = (r, d) => { const e = stored(r); return plain(d.e) !== plain(e && !e.debt ? { end:e.end, about:e.about, to:e.to } : e); };
  E.put = (s, list, name, e) => hzSetEnd(s, list, name, e);
  // The end as words for History and the toast.
  E.toWords = (name, list, e) => { if(!e) return `${name}: no end date`; const o = NLP.whatIf(s => hzSetEnd(s, list, name, e), () => hzEndOf(list, name)); const w = words(o, list)[0]; return `${name}: ${w.charAt(0).toLowerCase() + w.slice(1)}`; };
  // The plan with the typed amount and end in it: what the panel talks about.
  function tryIt(r, list, name, amount, ed, compute){
    const d = E.draft(r, list, ed); if(!d.e) return null;
    return NLP.whatIf(s => { hzSetEnd(s, list, name, d.e); if(amount != null) NLM.tryAmount(s, r, list, name, amount, ed); }, () => compute(hzEndOf(list, name)));
  }
  function sayOf(r, list, ed){
    if(ed.eMode === 'about') return 'An estimate. Move it whenever you know more; the plan follows.';
    const d = E.draft(r, list, ed); if(d.why) return H(d.why + (/left to pay/.test(d.why) ? ' Horizon works out the month it ends.' : ''));
    const name = r === 'add' || !r ? 'New line' : r.name, a = NLM.editAmount(), amount = a != null ? a : r && r !== 'add' ? r.plan : null;
    if(!(amount > 0)) return 'Type the amount each month first.';
    return tryIt(r, list, name, amount, ed, e => {
      if(!e) return '';
      if(e.idx == null && e.stops != null) return `<b>The plan stops paying it after ${H(lab(e.stops))}</b>, with ${H(M(e.rest))} still left.`;
      if(e.idx == null) return `<b>${H(M(e.pays))} a month never clears it.</b> The interest alone is ${H(M(e.month))} a month. Pay more than that.`;
      if(e.sold) return `<b>It stops in ${H(lab(e.idx))}, when you sell the home.</b> What is left of the loan then is taken from the price.`;
      const n = e.alone != null ? e.alone - e.idx : null;
      return `<b>Paid off in ${H(lab(e.idx))}</b>, with ${H(M(e.interest))} in interest.${n > 0 ? ` That is ${n} ${n === 1 ? 'month' : 'months'} sooner, with the money freed by another line.` : e.alone == null ? ' Only the money freed by another line clears it.' : ''}`;
    }) || '';
  }
  E.refresh = function(r, list, ed){ const el = document.getElementById('nle-say'); if(el && ed && ed.eMode === 'debt') el.innerHTML = sayOf(r, list, ed); };

  // ── The side panel ───────────────────────────────────────────────────────
  // What is left in a month after costs and saving (trips are not in it).
  const leftIn = i => { const e = getEffective(Math.floor(i / 12), i % 12); return e.income - e.expenses - num(e.savings); };
  const savedTo = i => { let t = 0; for(let k = NOW(); k <= i; k++) t += num(getEffective(Math.floor(k / 12), k % 12).freed); return t; };
  const otherDebt = (id, after) => E.all().some(x => x.id !== id && x.e.debt && !x.e.over && (x.e.idx == null || x.e.idx > after));
  const TO = { fun:'Fun Fund', save:'My saving', next:'Next debt' };
  const toSay = (to, others) => to === 'save' ? 'Your saving grows by this much, so your retirement odds can rise.' : to === 'next' ? (others ? 'It pays off the next debt sooner, then goes to the Fun Fund.' : 'No debt is left by then, so it goes to the Fun Fund.') : 'You get more to spend. Your retirement odds stay the same.';
  function head(name, list, e){
    if(e.over) return e.debt ? `${name} was paid off in ${lab(e.idx)}.` : `${name} ended in ${lab(e.idx)}.`;
    if(e.sold) return `${name} stops in ${lab(e.idx)}, when you sell the home.`;
    if(e.debt) return e.idx == null ? (e.stops != null ? `${name} stops in ${lab(e.stops)}, but it is not paid off.` : `${name} is never paid off.`) : `${name} is paid off in ${lab(e.idx)}.`;
    return list === 'income' ? `${name} stops after ${e.about ? 'about ' : ''}${lab(e.idx)}.` : `${name} ends ${e.about ? 'about' : 'after'} ${lab(e.idx)}.`;
  }
  // press: the choice where the freed money goes can be pressed (in the editor); otherwise it is said in words.
  function body(id, name, list, amount, e, press){
    if(e.debt && e.idx == null && e.stops != null) return `<p class="nl-say">After ${H(lab(e.stops))} the plan has no payment for it. ${H(M(e.rest))} would still be left to pay.</p>`;
    if(e.debt && e.idx == null) return `<p class="nl-say">${H(M(e.pays))} a month is not more than the interest, ${H(M(e.month))}. Pay more than that and it starts to go down.</p>`;
    if(list === 'income'){
      const b = leftIn(e.idx), a = leftIn(e.idx + 1);
      return NLP.receipt([['Left each month before', b], ['Left each month after', a]], true) + `<p class="nl-say" style="margin-top:12px">${a < 0 ? 'Each month then runs short. Lower the saving from that month, or plan for new income.' : 'It still fits, with less to spare.'}</p>`;
    }
    const others = otherDebt(id, e.idx), opts = ['fun','save'].concat(others || e.to === 'next' ? ['next'] : []), till = Math.max(retIdx(), e.idx), more = savedTo(till);
    return `<div class="nle-big">${H(M(amount))}</div><p class="nl-say">free each month after that</p><h3 class="nlx-sec">Where ${press ? 'should' : 'does'} it go?</h3>` +
      (press ? `<div class="nlm-pills">${opts.map(k => `<button type="button" class="nl-gp${e.to === k ? ' on' : ''}" aria-pressed="${e.to === k}" onclick="NLM.set('to','${k}')">${H(TO[k])}</button>`).join('')}</div>` : `<p class="nle-to">${H(TO[e.to])}</p>`) +
      `<p class="nl-say">${H(toSay(e.to, others))}</p>` + (more > 0 && e.to !== 'fun' ? NLP.receipt([[`Extra saved by ${Math.floor(till / 12)}, all lines`, more]]) : '');
  }
  // While a line is being changed: the end on top of the panel, when there is one.
  E.editing = function(r, list, name, amount, ed){
    if(ed.eMode == null || ed.eMode === 'no') return null;
    const d = E.draft(r, list, ed); if(d.why) return { headline:d.why, graphic:'' };
    const nm = name || 'New line';
    return tryIt(r, list, nm, amount, ed, e => e ? { headline:head(nm, list, e), graphic:body(e.id, nm, list, amount != null ? amount : r && r.plan || 0, e, true) } : null);
  };
  E.shortWhy = (r, list, ed) => { const d = E.draft(r, list, ed); return d.why ? d.short : null; };
  // A line that is only looked at (This month).
  E.line = function(r){ const e = hzEndOf(r.list, r.name); return e ? { headline:head(r.name, r.list, e), html:body(e.id, r.name, r.list, r.plan, e, false) } : null; };
  // A line pressed in the timeline.
  E.overview = function(id){
    const x = E.all().find(z => 'end:' + z.id === id); if(!x) return null;
    const back = X.js(x.id);
    if(x.e.over) return { headline:H(head(x.name, x.list, x.e)), graphic:`<p class="nl-say">The plan no longer counts it. Its ${H(M(x.amount))} a month ${x.list === 'income' ? 'is gone from what comes in' : x.e.to === 'save' ? 'goes to your saving' : 'is free'}.</p>`, groups:[], button:{ label:'Bring it back', onclick:`NLE.back('${back}')` } };
    return { headline:H(head(x.name, x.list, x.e)), graphic:body(x.id, x.name, x.list, x.amount, x.e, false), groups:[], button:{ label:'Change when it ends', onclick:`NLE.open('${back}')` } };
  };
  E.back = function(id){ const x = E.all().find(z => z.id === id); if(!x) return; NLP.record(`${x.name}: back in the plan, no end date`, s => hzSetEnd(s, x.list, x.name, null)); };
  // Open a line's editor, in the first month that has it.
  E.open = function(id){
    const i0 = NOW(), at = Array.from({ length:36 }, (_, k) => k).find(k => { const e = getEffective(Math.floor((i0 + k) / 12), (i0 + k) % 12); return (id[0] === 'i' ? e.incomeItems : e.expenseItems).some(x => hzEndId(id[0] === 'i' ? 'income' : 'expenses', x.name) === id); });
    if(at == null){ NLP.toast('That line is not in the next 3 years of your plan. Open it under its year.', 'warn'); return; }
    NLP.ui(PANEL).ym = at; NLP.view(PANEL, 'plan'); NLP.ui(PANEL).chosen = id; NLP.ui(PANEL).open = null; NLM.open(id);
  };

  // ── Years ahead: the cards ───────────────────────────────────────────────
  const strip = (n, c) => NLP.cells(Array.from({ length:12 }, (_, i) => i < n ? c : C.n));
  E.cards = function(rows){
    const all = E.live(), go = x => `NLP.choose('${PANEL}','${X.js('end:' + x.id)}')`, i0 = NOW();
    if(!all.length) return [NLP.kpi({ icon:'calendar', tone:'grey', label:'Next to end', value:'Nothing yet', note:'press a line in This month', graphic:strip(0, C.s), go:"NLP.view('nl-money','plan')" })];
    const costs = all.filter(x => x.list === 'expenses'), ends = costs.filter(x => x.e.idx != null), debts = costs.filter(x => x.e.debt), inc = all.filter(x => x.list === 'income')[0], nx = ends[0];
    const e0 = getEffective(CY, CM), tot = e0.expenses, inNow = e0.income, f = ends.reduce((t, x) => t + (e0.expenseItems.some(z => hzEndId('expenses', z.name) === x.id) ? x.amount : 0), 0), share = tot > 0 ? Math.min(100, Math.round(f / tot * 100)) : 0;
    const paid = !debts.length && E.all().some(x => x.e.debt), bad = debts.find(x => x.e.idx == null), lastD = debts.length ? debts.filter(x => x.e.idx != null).slice(-1)[0] : null, near = i => Math.max(1, 12 - Math.min(11, Math.round((i - i0) / 6)));
    return [
      NLP.kpi({ id:'endnext', icon:'calendar', tone:'steel', label:'Next to end', value:nx ? lab(nx.e.idx) : 'No cost', note:nx ? nx.name : 'no cost has an end yet', graphic:strip(nx ? near(nx.e.idx) : 0, C.s), go:nx && go(nx) }),
      NLP.kpi({ id:'endfree', icon:'dollar-banknote', tone:'green', label:'Freed when they end', value:share + '%', note:'of today’s costs', noteTone:share ? 'green' : 'grey', graphic:NLP.track([share, C.g]), go:nx && go(nx) }),
      NLP.kpi({ id:debts.length ? 'enddebt' : undefined, icon:'credit-card', tone:bad ? 'ruby' : 'green', label:'Free of debt', value:paid ? 'Now' : !debts.length ? 'No debt typed' : bad ? 'Never' : lab(lastD.e.idx), note:paid ? 'every debt is paid' : !debts.length ? 'choose “When it is paid off”' : bad ? (bad.e.stops != null ? `${bad.name} stops too early` : `${bad.name} pays too little`) : 'every debt paid', noteTone:paid ? 'green' : !debts.length ? 'grey' : bad ? 'ruby' : 'green', graphic:strip(paid ? 12 : !debts.length ? 0 : bad ? 12 : near(lastD.e.idx), bad ? C.r : C.g), go:debts.length ? go(bad || lastD) : "NLP.view('nl-money','plan')" }),
      NLP.kpi({ id:'endinc', icon:'warning', tone:inc ? 'amber' : 'green', label:'Income ending', value:inc ? lab(inc.e.idx) : 'None', note:inc ? inc.name : 'all pay goes on', noteTone:inc ? 'amber' : 'green', graphic:NLP.track([inc && inNow > 0 ? inc.amount / inNow * 100 : 0, C.a]), go:inc && go(inc) }),
      ...tight(rows),
    ];
  };

  // The years to come with what is left each month, before trips: [year, amount].
  const yearsLeft = rows => (rows || []).filter(r => r.year > CY).map(r => [r.year, (r.income - r.expenses - r.savings) / 12]);
  // The first year before retirement that runs short, when lines end: the odds still count on the full saving, so Retirement says it.
  E.shortFrom = () => { if(!hzHasEnds()) return null; const y = yearsLeft(getYearlyPlan()).find(x => x[1] < -0.5 && x[0] < Math.floor(retIdx() / 12)); return y ? { year:y[0], amount:-y[1] } : null; };
  const tight = rows => { const f = yearsLeft(rows); if(!f.length) return []; const low = f.reduce((a, b) => b[1] < a[1] ? b : a), neg = low[1] < -0.5;
    return [NLP.kpi({ id:'endlow', icon:'warning', tone:neg ? 'ruby' : 'amber', label:'Tightest year', value:String(low[0]), note:neg ? `${M(-low[1])} short each month` : `${M(low[1])} left each month`, noteTone:neg ? 'ruby' : 'grey', graphic:NLP.spark(f.map(x => x[1]), neg ? C.r : C.g), go:`NLP.choose('${PANEL}','${low[0]}')` })]; };

  // ── Years ahead: what ends, and when · which year is the tightest ────────
  const markOf = x => NLP.mk(...(x.list === 'income' ? ['inbox-tray','steel'] : x.e.debt ? ['credit-card','green'] : /madre|mother|father|\bmum\b|\bmom\b|\bdad\b|mamma|pappa|parents|förälder|family|familj/i.test(x.name) ? ['red-heart','pink'] : ['receipt','grey']));
  E.years = function(rows){
    const over = E.all().filter(x => x.e.over), all = E.live().concat(over), chosen = NLP.ui(PANEL).chosen, full = yearsLeft(rows);
    const i0 = NOW(), endY = Math.max(CY + 5, rows.length ? rows[rows.length - 1].year : CY, ...all.filter(x => x.e.idx != null).map(x => Math.min(Math.floor(x.e.idx / 12), CY + 40))), span = (endY + 1) * 12 - i0, pc = i => Math.max(0, Math.min(100, (i + 1 - i0) / span * 100));
    let h = `<div class="nle-two${all.length ? '' : ' one'}"><section><h2 class="nl-h2">What ends, and when</h2>`;
    if(!all.length) h += `<p class="nl-note nle-none">Nothing in your plan has an end yet. A loan, support for someone, or pay for a set time can get one: press the line in This month and choose “Ends”. ${NLP.link('Open This month', "NLP.view('nl-money','plan')")}</p>`;
    else {
      const first = CY + 1, step = Math.max(1, Math.ceil((endY - first + 1) / 8)), ticks = []; for(let y = first; y <= endY; y += step) ticks.push(y);
      h += `<span class="nl-sub2">Blue is income, green is a debt, violet is another cost. A bar that fades is an estimate.</span><div class="nle-tl"><div class="ax" aria-hidden="true"><span></span><div>${ticks.map(y => `<i style="left:${pc(y * 12 - 1).toFixed(2)}%">${y}</i>`).join('')}</div></div>`;
      all.forEach(x => {
        const e = x.e, p = e.idx == null ? 100 : e.over ? 0 : pc(e.idx), c = x.list === 'income' ? C.s : e.debt ? C.g : C.v, inside = p > 55, t = e.over ? `${e.debt ? 'paid off' : 'ended'} ${lab(e.idx)}` : e.idx == null ? (e.stops != null ? `stops ${lab(e.stops)}, not paid off` : 'never at this pace') : (e.about ? 'about ' : '') + lab(e.idx), id = 'end:' + x.id;
        h += `<div class="rw${chosen === id ? ' on' : ''}" data-nl-row="${H(id)}"><span class="nm">${markOf(x)}<b>${H(x.name)}</b></span><div class="tkb" role="img" aria-label="${H(head(x.name, x.list, e))}"><i class="${e.about ? 'est' : ''}" style="width:${p.toFixed(2)}%;--c:${c}"></i><em class="${inside ? 'in' : ''}" style="${inside ? `right:${(100 - p).toFixed(2)}%` : `left:${p.toFixed(2)}%`}">${H(t)}</em></div></div>`;
      });
      h += `</div>`;
    }
    h += `</section>`;
    if(all.length && full.length){
      const mx = Math.max(1, ...full.map(x => Math.abs(x[1]))), low = full.reduce((a, b) => b[1] < a[1] ? b : a), hi = full.reduce((a, b) => b[1] > a[1] ? b : a), same = Math.abs(low[1] - hi[1]) < 1;
      const thin = full.length > 26 ? 5 : full.length > 13 ? 2 : 1, top = Math.max(0, hi[1]), bot = Math.max(0, -low[1]), all1 = top + bot || 1, rt = X.rate(), big = mx * rt >= 999500, cur = { SEK:'kr', USD:'dollars', EUR:'euro', KES:'shillings' }[state.currency] || state.currency;
      const short = v => { const a = Math.abs(v * rt); return (v < 0 ? '−' : '') + (big ? (a >= 999500 ? (a / 1e6).toFixed(1) + 'M' : Math.round(a / 1000) + 'K') : a < 9950 && Math.round(a / 100) % 10 ? (a / 1000).toFixed(1) + 'k' : Math.round(a / 1000) + 'k'); };
      h += `<section><h2 class="nl-h2">${same ? 'Every year is the same' : low[1] < -0.5 ? `${low[0]} runs short` : `${low[0]} is the tightest year`}</h2><span class="nl-sub2">Left each month after costs and saving, before trips, ${big ? 'in' : 'thousand'} ${cur}</span><div class="nle-yr" style="--n:${full.length}">` +
        full.map((x, i) => { const k = x === low || x === hi || i === 0, ht = Math.max(1.5, Math.abs(x[1]) / all1 * 100); return `<button type="button" class="${k ? 'k' : ''}" onclick="NLP.choose('${PANEL}','${x[0]}')" data-tip="${x[0]}\n${H(M(x[1]))} a month left" aria-label="${x[0]}, ${H(M(x[1]))} a month left"><span class="p"><i class="${x[1] < 0 ? 'lo' : ''}" style="height:${ht.toFixed(1)}%;${x[1] < 0 ? `top:${(top / all1 * 100).toFixed(1)}%` : `bottom:${(bot / all1 * 100).toFixed(1)}%`}"></i>${k ? `<b style="${x[1] < 0 ? `top:calc(${(top / all1 * 100 + ht).toFixed(1)}% + 2px)` : `bottom:calc(${(bot / all1 * 100 + ht).toFixed(1)}% + 2px)`}">${H(short(x[1]))}</b>` : ''}</span><u class="${i / thin % 2 ? 'alt' : ''}">${i % thin === 0 ? x[0] : ''}</u></button>`; }).join('') + `</div></section>`;
    }
    return h + `</div>`;
  };
  // What ends in one year or month, as words: "Support for Mum ends" (for the rows under the charts).
  E.inYear = y => says(E.live().filter(x => x.e.idx != null && Math.floor(x.e.idx / 12) === y));
  E.inMonth = key => says(E.live().filter(x => x.e.end === key));
  const ends = x => `${x.name} ${x.e.sold ? 'stops, the home is sold' : x.e.debt ? 'is paid off' : x.e.about ? 'ends, an estimate' : 'ends'}`;
  const says = l => !l.length ? '' : l.length > 2 ? `${l.length} lines end` : l.map(x => `${ends(x)}`).join(', ');
  // The next 12 months, for Terminal's "Coming up": [month index, words, amount, good?].
  E.coming = () => E.live().filter(x => x.e.idx != null && x.e.idx < NOW() + 12).map(x => [x.e.idx - NOW(), ends(x), x.list === 'income' ? -x.amount : x.amount, x.list !== 'income']);

  NLP.css('nle-css', `
.nle-p { display:inline-block; font-size:12px; font-weight:500; border-radius:99px; padding:2px 10px; white-space:nowrap; background:#EDEDF0; color:#5A5A60; } .nle-p.steel { background:#E6ECF6; color:#3B5387; } .nle-p.amber { background:#FBEEDB; color:#8A5A0B; } .nle-p.green { background:#DFF2E7; color:#1F6847; } .nle-p.ruby { background:#FBE3E0; color:#A0342A; }
.nle-when { display:flex; flex-wrap:wrap; gap:10px; } #panel-nl-money .nle-when select { width:auto; font:500 14px var(--nl-sans); border-bottom:1px solid var(--nl-edge); padding:4px 2px; cursor:pointer; color:var(--nl-ink); }
#panel-nl-money .nle-say:empty { display:none; } #panel-nl-money .nle-say b { color:var(--nl-ink); font-weight:600; }
.nle-big { font:500 26px/1.15 var(--nl-serif); margin:2px 0 4px; } .nle-to { font-weight:500; margin:0 0 4px; }
.nle-two { display:grid; grid-template-columns:minmax(0,1fr); gap:28px; margin:0 0 26px; } @container (min-width:1240px){ .nle-two { grid-template-columns:repeat(2,minmax(0,1fr)); gap:36px; } .nle-two.one { grid-template-columns:minmax(0,1fr); } }
.nle-none { max-width:70ch; margin-top:6px; }
.nle-tl { margin-top:12px; } .nle-tl > div { display:grid; grid-template-columns:200px minmax(0,1fr); align-items:center; min-height:46px; border-bottom:1px solid var(--nl-line); }
.nle-tl .ax { min-height:24px; border:0; } .nle-tl .ax div { position:relative; height:16px; } .nle-tl .ax i { position:absolute; font:400 12px var(--nl-sans); color:var(--nl-detail); transform:translateX(-50%); }  .nle-tl .ax i:last-child:not(:first-child) { transform:translateX(-70%); } .nle-tl .ax i:first-child { transform:none; }
.nle-tl .rw { cursor:pointer; } .nle-tl .rw:hover, .nle-tl .rw.on { background:var(--nl-chosen); } .nle-tl .nm { display:flex; align-items:center; gap:10px; padding:4px 8px 4px 4px; min-width:0; } .nle-tl .nm b { font-weight:500; overflow-wrap:anywhere; }
.nle-tl .tkb { position:relative; height:18px; } .nle-tl .tkb i { position:absolute; inset:0 auto 0 0; border-radius:4px; background:var(--c); } .nle-tl .tkb i.est { background:linear-gradient(90deg,var(--c) calc(100% - 56px),transparent); }
.nle-tl .tkb em { position:absolute; top:1px; font:500 12px/16px var(--nl-sans); white-space:nowrap; color:var(--nl-quiet); padding:0 7px; } .nle-tl .tkb em.in { color:#fff; } .nle-tl .tkb i.est + em.in { color:var(--nl-ink); }
.nle-yr { display:grid; grid-template-columns:repeat(var(--n),minmax(0,1fr)); gap:clamp(2px,.5cqw,8px); height:clamp(190px,15vw,320px); margin-top:12px; } .nle-yr button { all:unset; cursor:pointer; display:flex; flex-direction:column; min-width:0; } .nle-yr button:focus-visible { outline:2px solid var(--nl-accent); outline-offset:2px; border-radius:4px; }
.nle-yr .p { position:relative; flex:1; margin:20px 0 18px; } .nle-yr .p i { position:absolute; left:0; right:0; border-radius:3px; background:#CDE8DF; } .nle-yr .k .p i, .nle-yr button:hover .p i { background:#7FC4B0; } .nle-yr .p i.lo, .nle-yr button:hover .p i.lo { background:${C.r}; }
.nle-yr .p b { position:absolute; left:50%; transform:translateX(-50%); font:500 12px/16px var(--nl-sans); white-space:nowrap; color:var(--nl-ink); } .nle-yr u { font:400 12px var(--nl-sans); color:var(--nl-detail); text-decoration:none; text-align:center; height:16px; white-space:nowrap; display:flex; justify-content:center; }
@container (max-width:620px){ .nle-tl > div { grid-template-columns:118px minmax(0,1fr); } .nle-tl .nl-mk { display:none; } .nle-tl .nm { font-size:13px; } .nle-tl .ax i:nth-child(even) { display:none; } .nle-yr u.alt { visibility:hidden; } }
`);
})();
