/* ══ NEW LOOK (L+S) · Money ════════════════════════════════════════════════
   This month (plan) · Next 12 months (forecast) · Years ahead (years), and
   behind links: Bank files (bank) · Changes to the plan (history). Trips is
   in nl/plans.js. The menu and the number cards' frame: nl/doors.js.
   Every number comes from the app's engine (getEffective, resolveYearBase,
   get12Months / the month chain, getYearlyPlan) and from state.transactions.
   Changes the person makes here go through NLP.record (History + Undo);
   changes the page prepares go through NLP.propose (the person applies).
   Nothing here shows or styles anything while the new look is off.
   Design rules: docs/LS-DESIGN.md.                                        */
(function(){
  'use strict';
  if(!window.NLP) return;
  const NLP = window.NLP, H = NLP.h, PANEL = 'nl-money';
  const NLM = window.NLM = {};
  const ui = () => NLP.ui(PANEL);
  const money = v => NLP.money(v);
  const norm = s => String(s || '').trim().toLowerCase();
  const clone = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  const keyOf = (y, m) => `${y}-${String(m + 1).padStart(2, '0')}`;
  const parseKey = k => { const x = /^(\d{4})-(\d{2})$/.exec(k || ''); return x ? { y:+x[1], m:+x[2] - 1 } : null; };
  const monLong = k => { const p = parseKey(k); return p ? new Date(p.y, p.m, 1).toLocaleString('en-GB', { month:'long' }) : ''; };
  const monLabel = k => NLP.monthLabel(k);
  const monShort = k => NLP.monthShort(k);
  const rateNow = () => (typeof rate === 'function' ? rate() : 1) || 1;
  const curSym = () => sym();
  const toShown = v => Math.round((Number(v) || 0) * rateNow());
  const fromShown = v => hzTidy(parseMoney(v) / rateNow(), rateNow());
  const nlHistory = () => (state.nl && Array.isArray(state.nl.history)) ? state.nl.history : [];
  const txs = () => Array.isArray(state.transactions) ? state.transactions : [];
  const LISTF = { expenses:{ base:'baseExpenses', eff:'expenseItems' }, income:{ base:'baseIncome', eff:'incomeItems' } };

  // ── The month being looked at (Plan tab) ──────────────────────────────
  const MIN_OFF = -1, MAX_OFF = 35;
  function viewMonth(){
    const st = ui();
    if(st.ym == null) st.ym = 0;               // offset from the app's current month
    st.ym = Math.max(MIN_OFF, Math.min(MAX_OFF, st.ym));
    const d = new Date(CY, CM + st.ym, 1);
    return { y:d.getFullYear(), m:d.getMonth(), key:keyOf(d.getFullYear(), d.getMonth()), off:st.ym };
  }
  // The engine's view of a month: the 23-month chain (with trips and the
  // carried-over line) when it covers the month, else getEffective().
  function monthEntry(y, m){
    const key = keyOf(y, m);
    try {
      const chain = (typeof _get13MonthChain === 'function') ? _get13MonthChain() : get12Months();
      // Further ahead than that: the same chain, three years long, so what is left over still comes along.
      const hit = chain.find(e => e.key === key) || hzLongChain().find(e => e.key === key);
      if(hit) return { key, incomeItems:hit.incomeItems, expenseItems:hit.expenseItems, savings:hit.savings, chained:true, entry:hit };
    } catch(_){}
    const prev = (typeof getPrevMonthEntry === 'function') ? getPrevMonthEntry() : null;
    if(prev && prev.key === key) return { key, incomeItems:prev.incomeItems, expenseItems:prev.expenseItems, savings:prev.savings, chained:false, entry:prev };
    const e = getEffective(y, m);
    // Months outside the chain (earlier this year): add their trip costs too, as the chain does.
    const trips = [];
    (state.trips || []).forEach(t => (t.expenses || []).forEach(ex => { if(String(ex.date || '').slice(0, 7) !== key || !(Number(ex.amount) > 0)) return;
      trips.push({ id:`trip-${t.id}-${ex.id}`, name:`${t.icon || '✈️'} ${t.name || 'Trip'} · ${ex.name || 'Cost'}`, amount:Number(ex.amount) || 0, type:'variable', fromTrip:true, tripId:t.id, tripExpenseId:ex.id }); }));
    return { key, incomeItems:e.incomeItems.slice(), expenseItems:e.expenseItems.slice().concat(trips), savings:e.savings, chained:false, entry:null };
  }

  // ── The bank file, read for each plan line ────────────────────────────
  const KW = {
    groceries:['ica','willys','coop','hemköp','hemkop','lidl','city gross','mathem','netto','grocer'],
    food:['ica','willys','coop','hemköp','lidl'],
    mortgage:['bolån','bolan','mortgage','sbab','stadshypotek','landshypotek'],
    rent:['hyra','rent'],
    insurance:['försäkr','forsakr','insurance','folksam','trygg-hansa','if skadef','länsförsäkr'],
    cleaning:['hemfrid','städ','cleaning'],
    avgift:['avgift','brf '],
    electricity:['vattenfall','ellevio','e.on','tibber','elräkning'],
    akassa:['a-kassa','akassa','unionens'],
    gym:['sats','friskis','gym'],
    phone:['telia','tele2','telenor','comviq','tre '],
    transport:['sl ','sj ','uber','bolt','circle k','preem'],
  };
  const STOP = new Set(['bills','bill','allowance','other','monthly','plan','home','fund','the','and','for','costs','cost','line','extra']);
  function keywordsFor(name){
    const n = norm(name), words = n.split(/[^a-zåäöéü0-9-]+/).filter(Boolean);
    const out = new Set();
    words.forEach(w => { if(w.length >= 4 && !STOP.has(w)) out.add(w); if(KW[w]) KW[w].forEach(k => out.add(k)); });
    if(KW[n]) KW[n].forEach(k => out.add(k));
    return [...out];
  }
  const hasWord = (text, kw) => { const i = text.indexOf(kw); if(i < 0) return false; return i === 0 || /[^a-zåäöéü0-9]/.test(text[i - 1]); };
  // Both are read once until the plan or the bank rows change: every page asks for them, line by line.
  const bankMonths = () => memoSelect('nlBankMonths', bankMonths0).slice();
  function bankFor(name, list){ const m = memoSelect('nlBankFor', () => ({})), k = (list || '') + '|' + name; return k in m ? m[k] : (m[k] = bankFor0(name, list)); }
  function bankMonths0(){
    const dates = txs().map(t => String(t.date || '')).filter(d => /^\d{4}-\d{2}-\d{2}/.test(d)).sort();
    let ms = [...new Set(txs().map(t => String(t.date || '').slice(0, 7)).filter(k => /^\d{4}-\d{2}$/.test(k)))].sort();
    // A file usually starts and ends part-way through a month. A part-month would
    // be averaged as if it were a whole one (and make a line look cheaper than it
    // is), so it is left out when whole months remain.
    if(ms.length > 1 && dates.length && +dates[dates.length - 1].slice(8, 10) < 25 && dates[dates.length - 1].slice(0, 7) === ms[ms.length - 1]) ms = ms.slice(0, -1);
    if(ms.length > 1 && dates.length && +dates[0].slice(8, 10) > 7 && dates[0].slice(0, 7) === ms[0]) ms = ms.slice(1);
    return ms.slice(-3);
  }
  // { found, names:[bank words], avg (SEK a month), months:[keys], count }
  function bankFor0(name, list){
    const all = txs(); if(!all.length) return { found:false };
    const kws = keywordsFor(name), nn = norm(name);
    const last = bankMonths(); if(!last.length) return { found:false };
    const want = list === 'income' ? (a => a > 0) : (a => a < 0);
    const hits = all.filter(t => {
      const a = Number(t.amount) || 0; if(!want(a)) return false;
      if(!last.includes(String(t.date || '').slice(0, 7))) return false;
      const cat = norm(t.category);
      if(cat && cat !== 'other' && (cat === nn || (nn.length >= 4 && cat.includes(nn)))) return true;
      const tn = norm(t.name);
      return kws.some(k => hasWord(tn, k));
    });
    if(!hits.length) return { found:false };
    const total = hits.reduce((s, t) => s + Math.abs(Number(t.amount) || 0), 0);
    const freq = {}; hits.forEach(t => { const k = String(t.name || '').trim(); if(k) freq[k] = (freq[k] || 0) + 1; });
    const names = Object.keys(freq).sort((a, b) => freq[b] - freq[a]).slice(0, 2).map(s => s.length > 28 ? s.slice(0, 27) + '…' : s);
    // Average over the months of the file's last three in which the line shows up,
    // so a line that started recently is not diluted by months before it began.
    const seen = last.filter(k => hits.some(t => String(t.date || '').slice(0, 7) === k));
    const byMonth = seen.map(k => ({ key:k, total:hits.filter(t => String(t.date || '').slice(0, 7) === k).reduce((s, t) => s + Math.abs(Number(t.amount) || 0), 0) }));
    return { found:true, names, avg:total / seen.length, months:seen, count:hits.length, byMonth };
  }
  const rangeText = months => months.length ? (months.length === 1 ? monShort(months[0]) : `${monShort(months[0])}–${monShort(months[months.length - 1])}`) : '';
  function bankStatus(plan, b){
    if(!b.found) return { text:'Plan only', kind:'grey', key:'plan' };
    if(!(plan > 0)) return { text:'Higher at bank', kind:'amber', key:'high' };
    const r = b.avg / plan;
    if(r > 1.1) return { text:'Higher at bank', kind:'amber', key:'high', pct:Math.round((r - 1) * 100) };
    if(r < 0.9) return { text:'Lower at bank', kind:'steel', key:'low', pct:Math.round((1 - r) * 100) };
    return { text:'Matches bank', kind:'green', key:'match' };
  }
  const quotes = names => names.map(n => NLP.quote(n)).join(', ');
  const roundTo = v => Math.round(v / 100) * 100;

  // ── Suggestions from the assistant that touch a row ───────────────────
  function pendingList(){
    const p = NLP.pending(); if(!p) return [];
    return p.changes.map((c, idx) => ({ c, idx, pid:p.id, live:p.changes.filter(x => !x.dropped).length })).filter(x => !x.c.dropped);
  }
  // Does a change written at its scope reach this month?
  function scopeHits(c, field, y, m){
    const key = keyOf(y, m), ov = state.monthlyOverrides && state.monthlyOverrides[key];
    const ovHas = field === 'savings' ? !!(ov && ov.savings != null) : !!(ov && Array.isArray(ov[field]));
    const src = resolveYearBase(y).source[field];
    if(c.where === 'month') return c.month === key;
    if(c.where === 'year'){
      if(y < c.year || (src != null && src > c.year)) return false;
      if(!ovHas) return true;
      // A month with its own list follows a "from YEAR" change where the line still matches the year's plan.
      const plan = resolveYearBase(y), r = x => Math.round(Number(x) || 0);
      if(field === 'savings') return r(ov.savings) === r(plan.savings);
      const amt = l => { const it = (l || []).find(x => norm(x.name) === norm(c.name)); return it ? r(it.amount) : null; };
      return amt(ov[field]) === amt(plan[field]);
    }
    if(c.where === 'plan') return !ovHas && src == null;
    return false;
  }
  function sugFor(list, name, y, m){
    return pendingList().filter(x => x.c.list === list && ['set_amount','remove_line'].includes(x.c.kind) && norm(x.c.name) === norm(name) && scopeHits(x.c, list, y, m));
  }
  const sugLinks = s => `<span class="nl-inrow">${NLP.link('Keep it', (typeof nlApplyOne === 'function') ? `nlApplyOne('${s.pid}',${s.idx})` : `nlApply('${s.pid}')`)}${NLP.link('Drop', `nlDrop('${s.pid}',${s.idx})`)}</span>`;
  const whereWords = c => c.where === 'plan' ? 'In your plan, every month.' : c.where === 'year' ? `From ${c.year} on.` : `${monLabel(c.month)} only.`;

  // ── Plan rows for the month ───────────────────────────────────────────
  function planRows(){
    const v = viewMonth(), e = monthEntry(v.y, v.m);
    const base = resolveYearBase(v.y), ov = (state.monthlyOverrides || {})[v.key];
    const rows = [];
    const sourceText = (field, item) => {
      if(ov && Array.isArray(ov[field])){
        const b = (base[field] || []).find(x => norm(x.name) === norm(item.name));
        if(!b || Math.round(b.amount) !== Math.round(item.planAmount ?? item.amount)) return { only:true, text:`Changed for ${monLabel(v.key)} only` };
        return { only:false, text:`${monLabel(v.key)} has its own list` };
      }
      const src = base.source[field];
      if(src != null) return { only:false, text:src === v.y ? `From your ${src} plan` : `Follows your ${src} plan` };
      return { only:false, text:'From your plan' };
    };
    ['expenses','income'].forEach(list => {
      const items = list === 'expenses' ? e.expenseItems : e.incomeItems;
      items.forEach(it => {
        if(it.carryForward){
          rows.push({ id:'carry:' + list, kind:'carry', list, name:it.fromKey ? `${list === 'expenses' ? 'Carried over' : 'Left over'} from ${monLong(it.fromKey)}` : it.name, amount:it.amount, item:it });
          return;
        }
        if(it.fromTrip){
          rows.push({ id:'trip:' + it.id, kind:'trip', list, name:it.name.replace(/^\S+\s/, ''), amount:it.amount, item:it });
          return;
        }
        const b = bankFor(it.name, list), s = sourceText(list, it);
        rows.push({ id:(list === 'expenses' ? 'e:' : 'i:') + norm(it.name), kind:'line', list, name:it.name, amount:Number(it.amount) || 0, plan:Number(it.planAmount ?? it.amount) || 0, type:it.type === 'fixed' ? 'Fixed' : 'Variable',
          item:it, bank:b, src:s, status:bankStatus(Number(it.amount) || 0, b), sugs:sugFor(list, it.name, v.y, v.m) });
      });
    });
    // Savings target
    const savSugs = pendingList().filter(x => x.c.kind === 'set_savings' && scopeHits(x.c, 'savings', v.y, v.m));
    const savSrc = ov && ov.savings != null ? { only:Math.round(ov.savings) !== Math.round(base.savings), text:`Set for ${monLabel(v.key)} only` }
      : (base.source.savings != null ? { only:false, text:`From your ${base.source.savings} plan` } : { only:false, text:'From your plan' });
    rows.push({ id:'sav', kind:'savings', list:'savings', name:'Savings target', amount:e.savings, plan:getPlanned(v.y, v.m).savings, type:'Fixed', src:savSrc, sugs:savSugs });
    // Suggested new lines
    pendingList().filter(x => x.c.kind === 'add_line' && scopeHits(x.c, x.c.list, v.y, v.m)).forEach(x => {
      rows.push({ id:'new:' + x.idx, kind:'newsug', list:x.c.list, name:x.c.name, amount:x.c.amount, type:x.c.type === 'fixed' ? 'Fixed' : 'Variable', sugs:[x] });
    });
    return { v, e, rows };
  }
  const isSug = r => r.sugs && r.sugs.length;
  // The month's sum: what comes in, minus costs and
  // saving, what is left for the Fun Fund, then any carry-over and where the month ends.
  function monthSum(v){
    const e = monthEntry(v.y, v.m), it = (e && e.incomeItems) || [], ex = (e && e.expenseItems) || [];
    const inc = it.filter(x => !x.carryForward).reduce((t, x) => t + (Number(x.amount) || 0), 0);
    const cost = ex.filter(x => !x.carryForward).reduce((t, x) => t + (Number(x.amount) || 0), 0);
    const sav = Number(e && e.savings) || 0, left = inc - cost - sav;
    const cOut = ex.find(x => x.carryForward), cIn = it.find(x => x.carryForward);
    const carry = (cIn ? Number(cIn.amount) || 0 : 0) - (cOut ? Number(cOut.amount) || 0 : 0);
    return { inc, cost, sav, left, carry, carryFrom:(cOut || cIn || {}).fromKey, end:left + carry, trips:ex.filter(x => x.fromTrip).reduce((t, x) => t + (Number(x.amount) || 0), 0) };
  }
  // ── Editing a line (second press) ─────────────────────────────────────
  function yearTarget(v){ return v.y > CY ? v.y : CY + 1; }
  function defaultWhere(r, v){
    const ov = (state.monthlyOverrides || {})[v.key];
    const field = r.list;
    if(field === 'savings' ? (ov && ov.savings != null) : (ov && Array.isArray(ov[field]))) return 'month';
    if(r.list !== 'savings' && resolveYearBase(v.y).source[field] != null) return 'year';
    if(r.list === 'savings' && resolveYearBase(v.y).source.savings != null) return 'year';
    return 'plan';
  }
  function whereLabel(w, v){ return w === 'plan' ? 'Every month (your plan)' : w === 'month' ? `Only ${monLabel(v.key)}` : `From ${yearTarget(v)} on`; }
  function whereNote(w, v){
    if(w === 'plan') return v.off < 0 ? `Changes ${monLabel(v.key)} and every month from now on. Where you changed this line on purpose, that change stays.` : `Changes ${monLabel(keyOf(CY, CM))} and every month after. Earlier months stay as they were. Where you changed this line on purpose, that change stays.`;
    if(w === 'month') return `Changes ${monLabel(v.key)} only. That month then keeps its own list, so later plan changes skip it.`;
    return `Changes ${yearTarget(v)} and every later year that follows it, until another change. Months with their own list change too, unless you changed this line there on purpose.`;
  }
  // The list a change at this scope writes to (same rules as the assistant's changes).
  function writable(st, field, where, v){
    if(where === 'plan'){ const k = LISTF[field].base; if(!Array.isArray(st[k])) st[k] = []; return st[k]; }
    if(where === 'year'){
      const Y = yearTarget(v);
      if(!st.yearlyBases) st.yearlyBases = {};
      const b = st.yearlyBases[String(Y)] || (st.yearlyBases[String(Y)] = {});
      if(!Array.isArray(b[field])) b[field] = clone(resolveYearBase(Y)[field] || []);
      b.cascade = true;
      return b[field];
    }
    if(!st.monthlyOverrides) st.monthlyOverrides = {};
    const ov = st.monthlyOverrides[v.key] || (st.monthlyOverrides[v.key] = {});
    if(!Array.isArray(ov[field])) ov[field] = clone(getPlanned(v.y, v.m)[LISTF[field].eff] || []);
    return ov[field];
  }
  // "From YEAR on": the shared rule (hzYearPlanApply in index.html) changes that year
  // and each later year that follows it, and the months that keep their own list.
  // The month on screen always takes the change: that is the one the person sees.
  function yearApply(v, edit){ hzYearPlanApply(yearTarget(v), [edit], { months:true, force:v.key }); }
  function writeSavings(st, where, v, amount){
    if(where === 'plan'){ st.baseSavings = amount; return; }
    if(where === 'year'){ yearApply(v, { field:'savings', to:amount }); return; }
    if(!st.monthlyOverrides) st.monthlyOverrides = {};
    (st.monthlyOverrides[v.key] || (st.monthlyOverrides[v.key] = {})).savings = amount;
  }
  // "Every month": the plan, and every month and year still to come that keeps its own copy of the
  // list, where the line still has the plan's amount (or the amount the person sees). A line changed
  // there on purpose is left alone. The month on screen always takes the change.
  // to:null removes the line. An earlier month's page changes that month too.
  function planPut(s, v, field, name, to, o){
    o = o || {};
    const nowKey = keyOf(CY, CM), R = x => Math.round(Number(x) || 0), sav = field === 'savings', base = sav ? null : (s[LISTF[field].base] || (s[LISTF[field].base] = []));
    const at = l => l.findIndex(x => norm(x.name) === norm(name)), i0 = sav ? -1 : at(base), was = sav ? R(s.baseSavings) : i0 >= 0 ? R(base[i0].amount) : null;
    const hits = amt => R(amt) === was || (o.seen != null && R(amt) === R(o.seen));
    const boxes = [];
    // A plan made for an earlier year may still rule this one: this year gets its own copy, so that year keeps its record.
    const src = resolveYearBase(CY).source[field];
    if(src != null && src < CY){ const y = s.yearlyBases[CY] || (s.yearlyBases[CY] = {}); y[field] = JSON.parse(JSON.stringify(s.yearlyBases[src][field])); y.cascade = true; }
    Object.keys(s.yearlyBases || {}).filter(y => +y >= CY).forEach(y => boxes.push([s.yearlyBases[y], false]));
    Object.keys(s.monthlyOverrides || {}).filter(k => k >= nowKey || k === v.key).forEach(k => boxes.push([s.monthlyOverrides[k], k === v.key]));
    if(v.off < 0){ if(sav) writeSavings(s, 'month', v, to); else writable(s, field, 'month', v); if(!boxes.some(b => b[1])) boxes.push([s.monthlyOverrides[v.key], true]); }
    if(sav){ s.baseSavings = to; boxes.forEach(([b, mine]) => { if(b && b.savings != null && (mine || hits(b.savings))) b.savings = to; }); return true; }
    let done = false;
    const put = (l, all) => {
      const i = at(l), it = l[i];
      if(o.add){ if(i < 0){ l.push({ id:genId(), name, amount:to, type:o.type }); done = true; } return; }
      if(i < 0 || !(all || hits(it.amount))) return;
      done = true;
      if(to == null) l.splice(i, 1); else { it.amount = to; if(o.type) it.type = o.type; }
    };
    boxes.forEach(([b, mine]) => { if(b && Array.isArray(b[field]) && b[field] !== base) put(b[field], mine); });
    put(base, true);
    return done;
  }
  const whereShort = (w, v) => w === 'plan' ? 'your plan' : w === 'month' ? `${monLabel(v.key)} only` : `from ${yearTarget(v)}`;

  // Redraw the page but keep what is typed in the boxes (a choice such as
  // "Where" or "Only 2027" must never put back the old amount).
  function redrawKeepTyped(){
    const box = document.getElementById(PANEL), kept = {};
    if(box) box.querySelectorAll('input[id^="nlm-"]').forEach(i => { kept[i.id] = i.value; });
    NLP.renderPage(PANEL);
    let changed = false;
    Object.keys(kept).forEach(id => { const i = document.getElementById(id); if(i && i.value !== kept[id]){ i.value = kept[id]; changed = true; } });
    if(changed){ const b = document.querySelector('#nl-side .nl-black'), lab = editLabel(); if(b && lab) b.textContent = lab; NLP.refreshPanel(); }
  }
  // For nl/x-ends.js: amounts as typed and shown, and a try of the typed amount on a copy of the plan.
  NLM.toShown = toShown; NLM.fromShown = fromShown; NLM.curSym = () => curSym(); NLM.parseNum = x => parseNum(x); NLM.editAmount = () => editAmount();
  NLM.tryAmount = (s, r, list, name, amount, ed) => {
    const v = viewMonth(), add = r === 'add';
    if(!add && Math.round(amount) === Math.round(r.plan)) return;
    if(ed.where === 'year') yearApply(v, { field:list, name, to:amount });
    else if(ed.where === 'plan') planPut(s, v, list, name, amount, add ? { add:true, type:'variable' } : { seen:r.plan });
    else { const l = writable(s, list, 'month', v), it = l.find(x => norm(x.name) === norm(name)); if(it) it.amount = amount; else l.push({ id:genId(), name, amount, type:'variable' }); }
  };
  // ── A line typed and not saved waits: leaving the page never throws it away ──
  // ui().wip: what was typed, by line and month. Gone when it is saved, cancelled or thrown away.
  const WAIT = 'horizon-finance-os-v1:waiting', wip = () => ui().wip || (ui().wip = (() => { try { const o = JSON.parse(localStorage.getItem(WAIT) || '{}'); return o && typeof o === 'object' ? o : {}; } catch(_){ return {}; } })());
  const wipKept = () => { try { const w = wip(); if(Object.keys(w).length) localStorage.setItem(WAIT, JSON.stringify(w)); else localStorage.removeItem(WAIT); } catch(_){} };   // on this device, so a reload does not lose it
  const wipKey = id => id == null ? '' : `${id}|${CY * 12 + CM + (ui().ym || 0)}`, onPlan = () => state.activePanel === PANEL && (ui().tab || 'plan') === 'plan', wipOpenKey = () => onPlan() ? wipKey(ui().open) : '';
  const BOXES = ['nlm-name', 'nlm-amt', 'nlm-owe', 'nlm-rate'];
  function keepWip(){
    const st = ui(), k = st.open, ed = st.edit, r = k === 'add' ? 'add' : (NLM._rows || {})[k]; if(!k || !ed || !r) return;
    const vals = {}; BOXES.forEach(id => { const i = document.getElementById(id); if(i) vals[id] = i.value; });
    let on = false;
    if(k === 'add') on = Object.values(vals).some(x => x.trim());
    else { on = vals['nlm-amt'] != null && vals['nlm-amt'].trim() !== String(toShown(r.plan)) || (ed.type != null && ed.type !== (r.type === 'Fixed' ? 'fixed' : 'variable') && r.kind === 'line');
      try { if(!on && window.NLE && r.kind === 'line' && ed.eMode != null){ const d = NLE.draft(r, r.list, ed); on = !!d.why || NLE.changed(r, d); } if(!on && window.NLO && r.list === 'income' && r.kind === 'line' && ed.oHow != null) on = NLO.changed(r, NLO.draft(r, ed)); } catch(_){} }
    if(!on){ delete wip()[wipKey(k)]; wipKept(); return; }
    wip()[wipKey(k)] = { id:k, at:CY * 12 + CM + (st.ym || 0), edit:JSON.parse(JSON.stringify(ed)), vals, cur:state.currency, base:editAmount(), owe:/\d/.test(vals['nlm-owe'] || '') ? fromShown(vals['nlm-owe']) : null, name:k === 'add' ? '' : r.name }; wipKept();
  }
  const wipSay = (k, w) => { const n = w.name || (w.vals['nlm-name'] || '').trim() || 'A new line', twin = Object.values(wip()).some(x => x !== w && x.id === w.id && w.id !== 'add'); return `${n}${w.base != null ? `, ${money(w.base)}` : ''}${twin || w.edit.where === 'month' ? `, ${NLP.monthLabel(`${Math.floor(w.at / 12)}-${String(w.at % 12 + 1).padStart(2, '0')}`)}` : ''}`; };
  function wipHtml(){ const l = Object.keys(wip()).filter(k => k !== wipOpenKey());
    return l.map(k => `<p class="nlm-wait"><span>Not saved yet: <b>${H(wipSay(k, wip()[k]))}</b></span>${NLP.pill('Carry on', `NLM.wipOpen('${NLX.js(k)}')`)}${NLP.link('Throw it away', `NLM.wipDrop('${NLX.js(k)}')`)}</p>`).join(''); }
  // Said once, when the line is left.
  function wipTell(){
    // On This month the row itself says it, and an older message must not lie over it.
    if(onPlan()){ const t = document.getElementById('nl-toast'); if(t && /It waits in This month/.test(t.textContent)) t.className = 'nl-toast'; Object.keys(wip()).forEach(k => { if(k !== wipOpenKey()) wip()[k].told = true; }); return; }
    Object.keys(wip()).forEach(k => { const w = wip()[k]; if(w.told) return; w.told = true; wipKept(); NLP.toast(`${wipSay(k, w)}: not saved yet. It waits in This month.`, '', { label:'Go back', fn:() => NLM.wipOpen(k) }); }); }
  NLM.wipOpen = function(k){
    const w = wip()[k]; if(!w) return; const id = w.id, st = ui(); st.open = null; st.edit = null; NLP.view(PANEL, 'plan'); st.ym = Math.max(MIN_OFF, Math.min(MAX_OFF, w.at - CY * 12 - CM)); NLP.renderPage(PANEL);
    if(wipKey(id) !== k){
      if(wip()[wipKey(id)]){ NLP.toast('Another change to this line waits. Finish that one first.', 'warn'); return NLM.wipOpen(wipKey(id)); }
      const was = w.at; setTimeout(() => NLP.toast(`${new Date(Math.floor(was / 12), was % 12, 1).toLocaleString('en-GB', { month:'long' })} has passed, so this is now for ${monLong(viewMonth().key)}.`), 0);
      delete wip()[k]; w.at = CY * 12 + CM + st.ym; wip()[wipKey(id)] = w; }   // its month has passed: this month
    if(id !== 'add' && !(NLM._rows || {})[id]){ delete wip()[wipKey(id)]; wipKept(); NLP.toast(`${w.name} is no longer in your plan.`, 'warn'); NLP.renderPage(PANEL); return; }
    w.told = false; st.open = id; st.edit = JSON.parse(JSON.stringify(w.edit)); NLP.renderPage(PANEL);
    BOXES.forEach(id => { const i = document.getElementById(id); if(i && w.vals[id] != null) i.value = w.cur !== state.currency && id === 'nlm-amt' && w.base != null ? toShown(w.base) : w.cur !== state.currency && id === 'nlm-owe' && w.owe != null ? toShown(w.owe) : w.vals[id]; });
    if(w.cur !== state.currency && w.base != null){ const i = document.getElementById('nlm-amt'); if(i) st.edit.kept = { raw:i.value.trim(), cur:state.currency, v:w.base }; }
    NLM.typing(); NLP.refreshPanel(); setTimeout(() => { const i = document.getElementById(id === 'add' && !(w.vals['nlm-name'] || '').trim() ? 'nlm-name' : 'nlm-amt'); if(i){ i.scrollIntoView({ block:'center' }); i.focus({ preventScroll:true }); } }, 60);
  };
  NLM.wipDrop = k => { delete wip()[k]; wipKept(); NLP.renderPage(PANEL); };
  if(typeof bus !== 'undefined') bus.on('panel:changed', () => setTimeout(wipTell, 0));
  NLM.set = function(k, val){ const st = ui(); st.edit = st.edit || {}; st.edit[k] = val; redrawKeepTyped(); keepWip(); };
  NLM.close = function(){ const st = ui(); delete wip()[wipKey(st.open)]; wipKept(); st.open = String(st.open || '').startsWith('m:') ? String(CY) : null; st.edit = null; NLP.renderPage(PANEL); };
  // While an amount is typed: the side panel's button and preview follow it.
  let typingT = null;
  NLM.typing = function(){
    const b = document.querySelector('#nl-side .nl-black'), lab = editLabel();
    if(b && lab) b.textContent = lab;
    if(window.NLE){ const st = ui(), r = st.open === 'add' ? 'add' : (NLM._rows || {})[st.open]; if(r) NLE.refresh(r, r === 'add' ? (st.edit && st.edit.list) || 'expenses' : r.list, st.edit); }
    keepWip();
    clearTimeout(typingT); typingT = setTimeout(() => NLP.refreshPanel(), 500);
  };
  function editAmount(){ const el = document.getElementById('nlm-amt'); const raw = el ? el.value.trim() : ''; return raw !== '' && /\d/.test(raw) && parseNum(raw) >= 0 ? (kept => kept && kept.raw === raw && kept.cur === state.currency ? kept.v : fromShown(raw))((ui().edit || {}).kept) : null; }   // kept: a waiting amount shown in another currency is worth what was typed
  const perWords = how => how === 'once' ? ', one time' : how === 'year' ? ' a year' : ' a month';
  function editLabel(){
    const st = ui(); if(!st.open) return null;
    const a = editAmount();
    const ed = st.edit || {};
    if(st.open === 'add') return window.NLE && NLE.shortWhy('add', ed.list || 'expenses', ed) || (a != null ? `Add ${money(a)}${perWords(ed.list === 'income' && ed.oHow || 'month')}` : 'Add this line');
    const r = (NLM._rows || {})[st.open]; if(!r) return null;
    if(window.NLE && r.kind === 'line' && ed.eMode != null){ const why = NLE.shortWhy(r, r.list, ed); if(why) return why; const d = NLE.draft(r, r.list, ed); if(NLE.changed(r, d) && a != null && toShown(r.plan) === parseMoney(document.getElementById('nlm-amt').value)) return 'Save when it ends'; }
    if(window.NLO && r.list === 'income' && r.kind === 'line' && ed.oHow != null){ const d = NLO.draft(r, ed); if(NLO.changed(r, d) && a != null && toShown(r.plan) === parseMoney(document.getElementById('nlm-amt').value)) return 'Save this line'; if(d.how !== 'month') return a != null ? `Save ${money(a)} each time` : `Save ${r.name}`; }
    return a != null ? `Save ${money(a)}${perWords(r.list === 'income' && (ed.oHow || (window.NLO && NLO.how(r.name))) || 'month')}` : `Save ${r.name}`;
  }
  // The key "Back to …" knows a plan line by: the saving, or the line's id in your plan.
  function backKey(r){
    if(!r) return null;
    if(r.kind === 'savings') return 'baseSavings';
    if(r.kind !== 'line') return null;
    const list = r.list === 'income' ? state.baseIncome : state.baseExpenses, it = (list || []).find(x => norm(x.name) === norm(r.name));
    return it && it.id != null ? (r.list === 'income' ? 'i:' : 'e:') + it.id : null;
  }
  function backHtml(r){
    const k = viewMonth().off < 0 ? null : backKey(r), b = k && window.NLX && NLX.beforeOf ? NLX.beforeOf(k) : null;
    return b ? `<span class="nl-inrow"><span class="nlm-was">Before your change: ${H(b.text)}</span>${NLP.link(b.linkText, `NLX.backTo('${k}')`)}</span>` : '';
  }
  function editingOverview(){
    const st = ui(), v = viewMonth(), ed = st.edit || {}, a = editAmount();
    const isAdd = st.open === 'add', r = isAdd ? null : (NLM._rows || {})[st.open];
    const name = isAdd ? 'the new line' : (r ? r.name : 'this line');
    const groups = [];
    let headline = isAdd ? 'A new line for your plan.' : `Change ${name}.`, graphic = '';
    // What it would do, worked out on a copy (only for a change to the plan itself).
    if(a != null && ed.where === 'plan' && window.NLXE && NLXE.preview && (isAdd || (r && Math.round(a) !== Math.round(r.plan)))){
      const field = isAdd ? (ed.list || 'expenses') : r.list;
      const nmEl = document.getElementById('nlm-name'), newName = isAdd ? (nmEl ? nmEl.value.trim() : '') || 'New line' : r.name;
      const mut = s => {
        planPut(s, v, field, newName, a, isAdd ? { add:true, type:'variable' } : { seen:r.plan });
      };
      const pv = NLXE.preview(mut, [field === 'savings' ? 'baseSavings' : field === 'income' ? 'baseIncome' : 'baseExpenses']);
      if(pv){ headline = pv.headline; graphic = pv.graphic; pv.groups.forEach(g => groups.push({ title:g.title, rows:g.rows })); }
    } else if(a != null && ed.where !== 'plan'){
      groups.push({ title:'Where', rows:[door(H(whereNote(ed.where, v)))] });
    }
    // When the line ends, and where its money goes then: first in the panel.
    const endOn = window.NLE && (isAdd || (r && r.kind === 'line')), nmBox = document.getElementById('nlm-name'), el = endOn ? NLE.editing(isAdd ? 'add' : r, isAdd ? (ed.list || 'expenses') : r.list, isAdd ? (nmBox ? nmBox.value.trim() : '') : r.name, a, ed) : null;
    if(el){ if(graphic) groups.unshift({ title:'The new amount', rows:[door(H(headline))] }); headline = H(el.headline); graphic = el.graphic; }
    const k = viewMonth().off < 0 ? null : backKey(r), b = k && window.NLX && NLX.beforeOf ? NLX.beforeOf(k) : null;
    if(b) groups.push({ title:'Before your change', rows:[door(H(`${b.label}: ${b.text}`), null, { label:b.linkText, onclick:`NLX.backTo('${k}')` })] });
    return { headline, graphic, groups, button:{ label:editLabel() || 'Save', onclick:'NLM.saveLine()' }, links:[{ label:'Cancel', short:'Cancel', onclick:'NLM.close()' }] };
  }
  NLM.editingOverview = () => editingOverview();
  function openRow(id){
    const st = ui();
    if(st.open !== id && (st.tab || 'plan') === 'plan' && wip()[wipKey(id)]) return NLM.wipOpen(wipKey(id));   // it opens with what was typed
    if(st.open === id){ st.open = String(id).startsWith('m:') ? String(CY) : null; st.edit = null; }
    else { st.open = id; st.edit = null; }
    NLP.renderPage(PANEL);
    setTimeout(() => { const i = document.getElementById(id === 'add' ? 'nlm-name' : 'nlm-amt'); if(i){ i.focus(); i.select && i.select(); } }, 0);
  }
  NLM.open = openRow;
  NLM.addLine = function(){ const st = ui(); if(state.activePanel !== PANEL || st.tab !== 'plan') NLP.view(PANEL, 'plan'); openRow('add'); };

  function editorHtml(r, v){
    const st = ui(), ed = st.edit || (st.edit = {});
    const isAdd = r === 'add';
    if(isAdd && ed.list == null) ed.list = 'expenses';
    const field = isAdd ? ed.list : r.list;
    if(ed.where == null) ed.where = isAdd ? 'plan' : defaultWhere(r, v);
    if(ed.type == null) ed.type = isAdd ? 'variable' : (r.type === 'Fixed' ? 'fixed' : 'variable');
    const pills = (key, opts) => `<div class="nlm-pills">${opts.map(o => `<button type="button" class="nl-gp${ed[key] === o[0] ? ' on' : ''}" aria-pressed="${ed[key] === o[0]}" onclick="NLM.set('${key}','${o[0]}')">${H(o[1])}</button>`).join('')}</div>`;
    const amt = isAdd ? '' : toShown(r.plan);
    const nm = isAdd ? 'the new line' : r.name;
    let h = `<tr class="nlm-ed"><td colspan="${txs().length ? 4 : 3}"><div class="nlm-edbox">`;
    if(isAdd){
      h += `<div class="nl-field"><span class="lb">Name</span><input type="text" id="nlm-name" placeholder="For example Gym" maxlength="60" oninput="NLM.typing()"><span></span></div>`;
      h += `<div class="nl-field"><span class="lb">Kind</span>${pills('list', [['expenses','Expense'],['income','Income']])}<span></span></div>`;
    }
    h += `<div class="nl-field"><span class="lb">${field === 'income' && window.NLO && (ed.oHow || (isAdd ? 'month' : NLO.how(r.name))) !== 'month' ? 'Amount each time' : 'Amount each month'}</span><span class="nlm-amtw"><input type="text" inputmode="decimal" id="nlm-amt" class="nl-num-in" value="${H(amt)}" aria-label="Amount each month" oninput="NLM.typing()" onkeydown="if(event.key==='Enter'){event.preventDefault();NLM.saveLine();}"> <span class="nlm-cur">${H(curSym())}</span></span><span></span></div>`;
    if(isAdd && !state.homeBase && hzPlanEmpty()) h += `<p class="nl-note">Your plan will be kept in ${H(baseCur())}. To use another currency, choose it at the top of the page before you add this.</p>`;
    if(field === 'income' && window.NLO && (isAdd || r.kind === 'line')) h += NLO.field(r, ed);
    if(window.NLE && (isAdd || r.kind === 'line')) h += NLE.field(r, field, ed);
    if(r === 'add' || r.kind !== 'savings') h += `<div class="nl-field"><span class="lb">Type</span>${pills('type', [['fixed','Fixed'],['variable','Variable']])}<span></span></div>`;
    h += `<div class="nl-field"><span class="lb">Where</span>${pills('where', [['plan', whereLabel('plan', v)], ['month', whereLabel('month', v)], ['year', whereLabel('year', v)]])}<span></span></div>`;
    h += `<p class="nl-note">${H(whereNote(ed.where, v))}</p>`;
    if(!isAdd && r.kind === 'savings' && Math.round(r.amount - r.plan) > 0) h += `<p class="nl-note">On top of this, ${H(money(r.amount - r.plan))} a month comes from lines that have ended.</p>`;
    h += `<div class="nlm-edacts"><span class="nl-note nlm-savehint">${H(isAdd ? 'Add it' : 'Save it')} with the black button in the side panel, or press Enter.</span>`;
    if(!isAdd && r.kind === 'line') h += NLP.link('Remove this line', 'NLM.removeLine()');
    h += NLP.link('Cancel', 'NLM.close()') + `</div></div></td></tr>`;
    void field;
    return h;
  }
  NLM.saveLine = function(){
    const st = ui(), v = viewMonth(), ed = st.edit || {};
    const amtEl = document.getElementById('nlm-amt');
    const raw = amtEl ? amtEl.value.trim() : '';
    if(raw === '' || !(/\d/.test(raw) && parseNum(raw) >= 0)){ NLP.toast('Type an amount of 0 or more.', 'warn'); amtEl && amtEl.focus(); return; }
    const amount = editAmount();
    if(st.open === 'add'){
      const nameEl = document.getElementById('nlm-name'), name = nameEl ? nameEl.value.trim() : '';
      if(!name){ NLP.toast('Give the new line a name.', 'warn'); nameEl && nameEl.focus(); return; }
      const field = ed.list || 'expenses';
      const exists = (getPlanned(v.y, v.m)[LISTF[field].eff] || []).some(x => norm(x.name) === norm(name)), over = exists && (hzEndOf(field, name) || {}).over;
      if(exists){ NLP.toast(over ? `${name} has ended. Bring it back under Years ahead.` : `There is already a line called ${name}.`, 'warn'); return; }
      const dr = window.NLE ? NLE.draft('add', field, ed) : { e:null }; if(dr.why){ NLP.toast(dr.why, 'warn'); return; }
      const inf = field === 'income' && window.NLO ? NLO.draft('add', ed) : null, often = inf && inf.how !== 'month';
      const ok = NLP.record(`${name}: new ${field === 'income' ? 'income' : 'line'}, ${money(amount)}${often ? ', ' + NLO.words({ how:inf.how, at:inf.at }) : ' a month'} · ${whereShort(ed.where, v)}${dr.e ? ', with an end' : ''}`, s => {
        if(dr.e) NLE.put(s, field, name, dr.e);
        if(inf && NLO.changed('add', inf)) NLO.put(s, 'income', name, inf, amount);
        if(ed.where === 'year'){ yearApply(v, { field, name, to:amount, type:ed.type === 'fixed' ? 'fixed' : 'variable' }); return; }
        const type = ed.type === 'fixed' ? 'fixed' : 'variable';
        if(ed.where === 'plan'){ planPut(s, v, field, name, amount, { add:true, type }); return; }
        writable(s, field, ed.where, v).push({ id:genId(), name, amount, type });
      });
      if(ok !== false){ st.open = null; st.edit = null; st.chosen = (field === 'expenses' ? 'e:' : 'i:') + norm(name); NLP.renderPage(PANEL); }
      return;
    }
    const r0 = (NLM._rows || {})[st.open]; if(!r0) return;
    // The box shows a rounded amount in the chosen currency. Left untouched, the
    // stored amount must stay exactly as it was (4 415 kr must not become 4 418).
    const amountKept = parseMoney(raw) === toShown(r0.plan) ? (Number(r0.plan) || 0) : amount;
    return saveLineAs(st, v, ed, r0, amountKept);
  };
  function saveLineAs(st, v, ed, r, amount){
    if(r.kind === 'savings'){
      const ok = NLP.record(`Savings target: ${money(r.plan)} → ${money(amount)} a month · ${whereShort(ed.where, v)}`, s => { if(ed.where === 'plan') planPut(s, v, 'savings', null, amount, { seen:r.plan }); else writeSavings(s, ed.where, v, amount); });
      if(ok !== false){ st.open = null; st.edit = null; NLP.renderPage(PANEL); }
      return;
    }
    const type = ed.type === 'fixed' ? 'fixed' : 'variable';
    const typeChanged = type !== (r.type === 'Fixed' ? 'fixed' : 'variable');
    // Its end: saved on its own when the amount and the type are left as they were.
    const dr = window.NLE ? NLE.draft(r, r.list, ed) : { e:null }; if(dr.why){ NLP.toast(dr.why, 'warn'); return; }
    const endCh = window.NLE && NLE.changed(r, dr), inf = r.list === 'income' && window.NLO ? NLO.draft(r, ed) : null, infCh = !!inf && NLO.changed(r, inf), endPut = s => { if(endCh) NLE.put(s, r.list, r.name, dr.e); if(infCh || (inf && inf.how !== 'month')) NLO.put(s, 'income', r.name, inf, amount); };
    if((endCh || infCh) && !typeChanged && toShown(amount) === toShown(r.plan)){
      if(NLP.record([endCh ? NLE.toWords(r.name, r.list, dr.e) : '', infCh ? `${endCh ? '' : r.name + ': '}${NLO.words(Object.assign({ said:true }, inf))}` : ''].filter(Boolean).join(', '), endPut) !== false){ st.open = null; st.edit = null; NLP.renderPage(PANEL); }
      return;
    }
    const label = `${r.name}: ${money(r.plan)} → ${money(amount)}${perWords(inf && inf.how || 'month')}${typeChanged ? ', ' + type : ''} · ${whereShort(ed.where, v)}${endCh ? (dr.e ? ', with an end' : ', no end date') : ''}`;
    const ok = NLP.record(label, s => {
      endPut(s);
      if(ed.where === 'year'){ yearApply(v, { field:r.list, name:r.name, to:amount, type, setType:true }); return; }
      if(ed.where === 'plan'){ planPut(s, v, r.list, r.name, amount, { type, seen:r.plan }); if(!(s[LISTF[r.list].base] || []).some(x => norm(x.name) === norm(r.name))) planPut(s, v, r.list, r.name, amount, { add:true, type }); return; }
      const arr = writable(s, r.list, ed.where, v);
      let it = arr.find(x => norm(x.name) === norm(r.name));
      if(!it){ it = { id:genId(), name:r.name, amount, type }; arr.push(it); }
      it.amount = amount; it.type = type;
    });
    if(ok !== false){ st.open = null; st.edit = null; NLP.renderPage(PANEL); }
  }
  NLM.removeLine = function(){
    const st = ui(), v = viewMonth(), ed = st.edit || {};
    const r = (NLM._rows || {})[st.open]; if(!r || r.kind !== 'line') return;
    const where = ed.where || defaultWhere(r, v);
    const id = hzEndId(r.list, r.name), timed = r.list === 'income' && window.NLO && NLO.how(r.name) !== 'month', inBase = (state.baseIncome || []).some(x => norm(x.name) === norm(r.name));
    const ok = NLP.record(`${r.name}: removed (was ${money(r.plan)}${timed ? '' : ' a month'}) · ${whereShort(where, v)}`, s => {
      // A yearly one taken out of one month only: that month is remembered, the other years stay.
      if(timed && where !== 'plan' && where !== 'year' && NLO.how(r.name) === 'year'){ const e = s.lineInfo[id], k = `${Math.floor((CY * 12 + CM + (ui().ym || 0)) / 12)}-${String((CY * 12 + CM + (ui().ym || 0)) % 12 + 1).padStart(2, '0')}`; e.skip = [...new Set((e.skip || []).concat(k))]; const o = (s.monthlyOverrides || {})[k]; if(o && Array.isArray(o.income)) o.income = o.income.filter(x => norm(x.name) !== norm(r.name)); return; }
      // A one time income has only that one month: it goes for good.
      if(timed && NLO.how(r.name) === 'once'){ delete s.lineInfo[id]; [s.baseIncome].concat(Object.values(s.yearlyBases || {}).concat(Object.values(s.monthlyOverrides || {})).map(b => b && b.income)).forEach(l => { if(Array.isArray(l)) for(let k = l.length - 1; k >= 0; k--) if(norm(l[k].name) === norm(r.name)) l.splice(k, 1); }); return; }
      if(timed && (where === 'plan' || r.item.timed)){ delete (s.lineInfo || {})[id]; if(!inBase || r.item.timed) { Object.values(s.monthlyOverrides || {}).forEach(b => { if(b && Array.isArray(b.income)) b.income = b.income.filter(x => norm(x.name) !== norm(r.name)); }); if(!inBase) return; } }
      if(where === 'year'){ yearApply(v, { field:r.list, name:r.name, to:null }); return; }
      if(where === 'plan'){ if(!planPut(s, v, r.list, r.name, null, { seen:r.plan })) throw new Error(`${r.name} is not in your plan`); return; }
      const arr = writable(s, r.list, where, v);
      const i = arr.findIndex(x => norm(x.name) === norm(r.name));
      if(i < 0) throw new Error(`${r.name} is not in ${whereShort(where, v)}`);
      arr.splice(i, 1);
    });
    if(ok !== false){ st.open = null; st.edit = null; st.chosen = null; NLP.renderPage(PANEL); }
  };
  // Saved or removed: nothing waits any more. While it is being saved it is not called unsaved.
  ['saveLine', 'removeLine'].forEach(f => { const was = NLM[f]; NLM[f] = function(){ const id = ui().open, k = wipKey(id), w = wip()[k]; delete wip()[k]; const r = was.apply(this, arguments); if(w && ui().open === id) wip()[k] = w; wipKept(); return r; }; });
  NLM.month = function(step){ const st = ui(); st.ym = Math.max(MIN_OFF, Math.min(MAX_OFF, (st.ym || 0) + step)); st.chosen = null; st.open = null; st.edit = null; NLP.renderPage(PANEL); };
  NLM.goMonth = function(key){
    const p = parseKey(key); if(!p) return;
    const st = ui(); st.ym = (p.y - CY) * 12 + (p.m - CM); NLP.view(PANEL, 'plan');
  };
  NLM.tab = t => NLP.view(PANEL, t);

  // ── Lines where the bank file differs from the plan (for proposals) ──
  function bankDiffs(){
    if(!txs().length) return [];
    const out = [];
    hzStill('expenses').forEach(it => {
      const b = bankFor(it.name, 'expenses'), s = bankStatus(Number(it.amount) || 0, b);
      if(s.key === 'high' || s.key === 'low') out.push({ name:it.name, plan:Number(it.amount) || 0, bank:b, status:s });
    });
    return out;
  }
  function proposalFor(d){
    return { kind:'set_amount', where:'plan', list:'expenses', name:d.name, amount:roundTo(d.bank.avg),
      why:`Your bank file shows ${d.bank.names.map(n => '“' + n + '”').join(', ')} at about ${money(roundTo(d.bank.avg))} a month (${rangeText(d.bank.months)}).` };
  }
  // For the other tabs (nl/x-week.js): the lines that differ from the bank, and a line's row.
  NLM.bankDiffs = () => bankDiffs();
  NLM.rowIdFor = name => 'e:' + norm(name);
  NLM.proposeBank = function(name){
    const list = bankDiffs().filter(d => !name || norm(d.name) === norm(name));
    if(!list.length){ NLP.toast('Nothing to prepare: the plan already matches the bank.', 'warn'); return; }
    const r = NLP.propose(list.length === 1 ? `Use the bank's amount for ${list[0].name}.` : `Use the bank's amounts for ${list.length} lines.`, list.map(proposalFor));
    if(r && r.error) NLP.toast('Nothing was prepared: ' + r.error, 'warn');
  };

  // ── This month: the lines, gathered in a few groups ──────────────────
  // Which group a line belongs to, from its own name. A line Horizon does not
  // know stands on its own; when more than three do, they share one row.
  const KINDS = [
    ['home', '', /mortgage|\brent\b|\bhyra\b|bol[åa]n|huslån|bostadsl|amort|avgift|\bbrf\b|electric|\bel\b|elräkn|heating|värme|\bwater\b|vatten|property|house|household|fastighet|villa|garden/i],
    ['live', 'food', /grocer|\bfood\b|\bmat\b|livsmedel|lunch/i], ['live', 'cleaning', /clean|städ|hemfrid/i],
    ['live', 'insurance', /insur|försäkr|forsakr|a-?kassa|union\b|fack/i], ['live', 'phone and internet', /phone|mobil|internet|bredband|broadband|telia|streaming|netflix|spotify|\btv\b/i],
    ['live', 'transport', /transport|\bcar\b|\bbil\b|fuel|petrol|bensin|parking|\bsl\b|\bbus|train/i], ['live', 'health', /gym|health|medic|dentist|tandl|doctor|läkar|pharmac/i],
  ];
  const FAMILY = /madre|mother|father|\bmum\b|\bmom\b|\bdad\b|mamma|pappa|parents|förälder|family|familj|\bgift|grand/i;
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  function whoNames(){
    const out = [], add = n => { n = String(n || '').trim().split(/\s+/)[0]; if(n.length > 1 && !/^(income|salary|lön|inkomst|other|rent|child|pension|bonus|job|work)$/i.test(n) && !out.some(x => norm(x) === norm(n))) out.push(n); };
    (state.baseIncome || []).forEach(i => add(i.name)); if(state.partner) add(state.partner.name); if(window.NLX) NLX.store().people.forEach(add); (state.children || []).forEach(c => add(c.name));
    return out;
  }
  function monthGroups(rows){
    const costs = rows.filter(r => r.list === 'expenses' && (r.kind === 'line' || r.kind === 'newsug')), who = whoNames();
    const G = { home:{ id:'g:home', name:'Home', mark:['office-building','steel'], rows:[] }, live:{ id:'g:live', name:'', mark:['receipt','amber'], rows:[], kinds:{} }, us:{ id:'g:us', name:'', mark:['busts-in-silhouette','violet'], rows:[], who:[] } };
    let rest = [];
    costs.forEach(r => {
      const w = who.find(n => norm(r.name).split(/[^\p{L}0-9]+/u).includes(norm(n))), k = KINDS.find(x => x[2].test(r.name));
      if(w){ G.us.rows.push(r); if(!G.us.who.includes(w)) G.us.who.push(w); }
      else if(k){ G[k[0]].rows.push(r); if(k[1]) G.live.kinds[k[1]] = (G.live.kinds[k[1]] || 0) + r.amount; }
      else rest.push(r);
    });
    G.us.name = G.us.who.length > 2 ? 'Each person’s own' : who.filter(n => G.us.who.includes(n)).join(' and ');
    const kinds = Object.keys(G.live.kinds).sort((a, b) => G.live.kinds[b] - G.live.kinds[a]); G.live.name = cap(kinds.slice(0, 3).join(', ') + (kinds.length > 3 ? ' and more' : ''));
    const out = [G.home, G.live, G.us].filter(g => g.rows.length);
    const single = r => ({ id:r.id, name:r.name, mark:FAMILY.test(r.name) ? ['red-heart','pink'] : ['label','grey'], rows:[r], one:true });
    if(rest.length > 3){ const fam = rest.filter(r => FAMILY.test(r.name)); rest = rest.filter(r => !fam.includes(r)); fam.forEach(r => out.push(single(r))); if(rest.length > 1) out.push({ id:'g:other', name:'Other costs', mark:['label','grey'], rows:rest }); else rest.forEach(r => out.push(single(r))); }
    else rest.forEach(r => out.push(single(r)));
    // A group of one line is that line.
    out.forEach(g => { g.rows.sort((a, b) => b.amount - a.amount); if(g.rows.length === 1 && !g.one){ g.one = true; g.id = g.rows[0].id; g.name = g.rows[0].name; } g.total = g.rows.reduce((t, r) => t + (Number(r.amount) || 0), 0); });
    return out;
  }
  // What is special about a line: a suggestion, this month only, an answer waited for, the bank.
  function lineNote(r){
    const out = [];
    if(isSug(r)) out.push(NLP.badge('Suggested', 'amber'));
    else if(r.src && r.src.only) out.push(NLP.badge('This month only', 'steel'));
    if(r.kind === 'line' && r.list === 'income' && window.NLO && NLO.note(r.name)) out.push(NLP.badge(NLO.note(r.name).replace(/^./, c => c.toUpperCase()), 'steel'));
    if(r.kind === 'line' && window.NLT && NLT.waitsOn && NLT.waitsOn(r.name, r.list)) out.push(NLP.badge('Waiting for an answer', 'amber'));
    if(r.kind === 'line' && r.status && (r.status.key === 'high' || r.status.key === 'low')) out.push(NLP.badge(r.status.text, r.status.kind));
    return out.join(' ');
  }
  function sugHtml(r){ if(!isSug(r)) return ''; const s = r.sugs[0]; return `<span class="sub">${H(s.c.why ? s.c.why + ' ' : '')}${H(whereWords(s.c))}</span>${sugLinks(s)}`; }
  function amountCell(r){
    const s = isSug(r) ? r.sugs[0].c : null;
    if(s && s.kind === 'remove_line') return `<span class="nl-was">${H(money(r.amount))}</span>Removed`;
    if(s && s.kind !== 'add_line' && s.amount != null) return `<span class="nl-was">${H(money(r.amount))}</span>${H(money(s.amount))}`;
    return H(money(r.amount));
  }
  const bankCell = r => txs().length ? `<td class="r nlm-bk">${r && r.bank && r.bank.found ? H(money(roundTo(r.bank.avg))) : ''}</td>` : '';
  function planModel(){
    const { v, rows } = planRows(), groups = monthGroups(rows), t = monthSum(v), inc = rows.filter(r => r.list === 'income' && r.kind !== 'carry');
    const trips = {}; rows.filter(r => r.kind === 'trip').forEach(r => { const id = r.item.tripId || r.item.name, tr = (state.trips || []).find(x => x.id === r.item.tripId); (trips[id] = trips[id] || { id:'t:' + id, trip:r.item.tripId, name:tr && tr.name || r.name.split(' · ')[0], rows:[], total:0 }).rows.push(r); trips[id].total += Number(r.amount) || 0; });
    return { v, rows, groups, t, inc, sav:rows.find(r => r.id === 'sav'), trips:Object.values(trips) };
  }
  function renderPlan(){
    const st = ui(), P = planModel(), { v, rows, t } = P, cols = txs().length ? 3 : 2;
    NLM._rows = {}; rows.forEach(r => { NLM._rows[r.id] = r; });
    NLM._groups = {}; P.groups.filter(g => !g.one).forEach(g => { NLM._groups[g.id] = g; });
    if(P.inc.length > 1) NLM._groups['g:in'] = { id:'g:in', name:'Comes in', rows:P.inc, total:t.inc };
    P.trips.forEach(x => { NLM._groups[x.id] = x; });
    // A chosen or open line shows its group open.
    Object.values(NLM._groups).forEach(g => { if(g.rows.some(r => r.id === st.open || r.id === st.chosen)) st.grp = g.id; });
    NLP.firstRow(PANEL, ['end', 'costs', 'sav', 'g:in'].concat(Object.keys(NLM._groups), Object.keys(NLM._rows)));
    const pc = x => t.inc > 0 ? x / t.inc * 100 : 0, all = pc(t.cost + t.sav), mon = monLong(v.key);
    const title = !(t.inc > 0) ? `Nothing comes in in ${mon}` : `${mon} plans to spend ${Math.round(all)}% of what comes in`;
    const full = Math.max(100, all), w = x => (pc(x) / full * 100).toFixed(1);
    const C = NLP.C, plain = t.cost - t.trips;
    const bar = t.inc > 0 ? `<div class="nl-over"><div class="nl-share" role="img" aria-label="Costs ${Math.round(pc(plain))}%${t.trips ? `, trips ${Math.round(pc(t.trips))}%` : ''}, saving ${Math.round(pc(t.sav))}% of what comes in"><i style="width:${w(plain)}%;background:${C.s}"></i>${t.trips ? `<i style="width:${w(t.trips)}%;background:${C.a}"></i>` : ''}<i style="width:${w(t.sav)}%;background:${C.g}"></i></div><u${100 / full > .7 ? ' class="lft"' : ''} style="left:${(10000 / full).toFixed(1)}%">What comes in</u></div>` +
      `<div class="nl-key"><span><i style="background:${C.s}"></i>Costs</span>${t.trips ? `<span><i style="background:${C.a}"></i>${P.trips.length > 1 ? 'Trips' : 'Trip'}</span>` : ''}<span><i style="background:${C.g}"></i>Saving</span></div>` : '';
    const mk = m => NLP.mk(m[0], m[1]);
    const endOf = r => window.NLE && r.kind === 'line' ? NLE.pill(r) : '', endCell = x => `<td class="nlm-end">${x || ''}</td>`;
    const line = (r, kid) => { const note = lineNote(r), pill = endOf(r), body = `${pill ? `<span class="nlm-endm">${pill}</span>` : ''}${note ? `<span class="nlm-bd">${note}</span>` : ''}${sugHtml(r)}`;
      return `<tr data-nl-row="${H(r.id)}" class="${kid ? 'kid' : ''}${isSug(r) ? ' sug' : ''}"><td>${kid ? `<span class="nm">${H(r.name)}</span>${body}` : NLP.cell(mk(kid === undefined ? r.mark : ['receipt','grey']), r.name, '', body)}</td>${endCell(pill)}${bankCell(r)}<td class="r">${amountCell(r)}</td></tr>` + (st.open === r.id && (r.kind === 'line' || r.kind === 'savings') ? editorHtml(r, v) : ''); };
    const group = (id, name, mark, list, total, sub) => { const on = st.grp === id; return `<tr data-nl-row="${H(id)}" aria-expanded="${on}"><td>${NLP.cell(mk(mark), name, sub || `${list.length} lines, press again to ${on ? 'close' : 'open'}`, window.NLE && NLE.group(list) ? `<span class="nlm-endm">${NLE.group(list)}</span>` : '')}</td>${endCell(window.NLE && NLE.group(list))}${bankCell()}<td class="r">${H(money(total))}</td></tr>` + (on ? list.map(r => line(r, true)).join('') : ''); };
    setTimeout(wipTell, 0);
    let h = wipHtml() + `<section class="nlm-top"><h2 class="nl-h2">${H(title)}</h2>${bar}</section><div class="nl-tbl-wrap" id="nlm-plan"><table class="nl-tbl nlm-plan"><thead><tr><th>${H(new Date(v.y, v.m, 1).toLocaleString('en-GB', { month:'long', year:'numeric' }))}</th><th class="nlm-end">Ends</th>${txs().length ? '<th class="r nlm-bk">At the bank</th>' : ''}<th class="r">This month</th></tr></thead><tbody>`;
    if(P.inc.length > 1) h += group('g:in', 'Comes in', ['inbox-tray','green'], P.inc, t.inc);
    else if(P.inc.length) h += line(Object.assign({}, P.inc[0], { mark:['inbox-tray','green'] }));
    P.groups.forEach(g => { h += g.one ? line(Object.assign({}, g.rows[0], { mark:g.mark })) : group(g.id, g.name, g.mark, g.rows, g.total); });
    P.trips.forEach(x => { h += `<tr data-nl-row="${H(x.id)}"><td>${NLP.cell(mk(['beach-with-umbrella','amber']), 'Trip: ' + x.name, 'From Trips')}</td>${endCell()}${bankCell()}<td class="r">${H(money(x.total))}</td></tr>`; });
    h += line(Object.assign({}, P.sav, { name:'Saving', mark:['dollar-banknote','green'] }));
    if(st.open === 'add') h += editorHtml('add', v);
    const co = t.carry ? (t.carry > 0 ? `With ${money(t.carry)} left over from ${monLong(t.carryFrom)}` : `After ${monLong(t.carryFrom)}’s gap of ${money(-t.carry)}`) : '';
    h += `<tr data-nl-row="end" class="tot"><td>${NLP.cell(mk(['chequered-flag', t.end < 0 ? 'ruby' : 'green']), `Fun Fund at the end of ${mon}`, co)}</td>${endCell()}${bankCell()}<td class="r${t.end < 0 ? ' neg' : ''}">${H(money(t.end))}</td></tr>`;
    void cols;
    h += `</tbody></table></div><p class="nlm-foot nl-inrow">${NLP.link(txs().length ? 'Bank files' : 'Bank files, none yet', "NLP.view('nl-money','bank')")}${NLP.link('Changes to the plan', "NLP.view('nl-money','history')")}${window.NLT ? NLP.link('Waiting for you two', "NLP.view('nl-money','waiting')") : ''}</p>`;
    return h;
  }
  // This month as the plan has it, whatever month is being looked at (for Brain and Terminal).
  NLM.monthAt = off => { const st = ui(), was = st.ym; if(off < MIN_OFF || off > MAX_OFF) return null; st.ym = off; try { return planModel(); } finally { st.ym = was; } };
  NLM.monthNow = () => { const st = ui(), was = st.ym; st.ym = 0; try { return planModel(); } finally { st.ym = was; } };
  NLM.group = id => { const st = ui(); st.grp = st.grp === id ? null : id; st.open = null; st.edit = null; if(!st.grp) st.chosen = id; NLP.renderPage(PANEL); };
  // The amount box of a group: its lines open, the biggest one ready to type in.
  NLM.openGroup = id => { const g = (NLM._groups || {})[id]; if(!g) return; const st = ui(), r = g.rows.find(x => x.kind === 'line'); st.grp = id; if(r){ st.chosen = r.id; st.open = null; openRow(r.id); } };
  NLP.kpiRow('nl-money/plan', () => {
    const P = planModel(), { t } = P, C = NLP.C, pc = x => t.inc > 0 ? Math.round(x / t.inc * 100) : 0, plain = t.cost - t.trips, go = id => `NLP.choose('${PANEL}','${NLX.js(id)}')`, over = pc(t.cost + t.sav) - 100;
    if(!(t.inc > 0)) return [NLP.kpi({ icon:'inbox-tray', tone:'amber', label:'Comes in', value:'Nothing yet', note:'add your income first', noteTone:'amber', graphic:NLP.track([0, C.s]), go:'NLM.addLine()' })];
    return [
      NLP.kpi({ id:'cost', icon:'receipt', tone:'steel', label:'Costs', value:pc(plain) + '%', note:'of what comes in', graphic:NLP.track([pc(plain), C.s]), go:go('costs') }),
      t.trips ? NLP.kpi({ id:'trip', icon:'beach-with-umbrella', tone:'amber', label:P.trips.length > 1 ? 'Trips' : 'Trip', value:pc(t.trips) + '%', note:'of what comes in, just once', noteTone:'amber', graphic:NLP.track([pc(t.trips), C.a]), go:go(P.trips[0].id) }) : null,
      NLP.kpi({ id:'save', icon:'dollar-banknote', tone:'green', label:'Saving', value:pc(t.sav) + '%', note:'of what comes in', noteTone:'green', graphic:NLP.track([pc(t.sav), C.g]), go:go('sav') }),
      NLP.kpi({ id:'left', icon:'chequered-flag', tone:t.end < 0 ? 'ruby' : 'green', label:'Left at the end', value:t.end < 0 ? 'Short' : t.left < 0 ? 'Covered' : pc(t.left) + '%', note:over > 0 ? `${over}% over what comes in` : t.end < 0 ? `${monLong(t.carryFrom) || 'last month'}’s gap carries in` : 'of what comes in', noteTone:t.end < 0 ? 'ruby' : t.left < 0 ? 'amber' : 'green', graphic:NLP.track([t.left < 0 ? 100 : pc(t.left), t.end < 0 ? C.r : t.left < 0 ? C.a : C.g]), go:go('end') }),
    ];
  });
  function monthChooser(){
    const v = viewMonth();
    const prevDis = v.off <= MIN_OFF, nextDis = v.off >= MAX_OFF;
    return `<span class="nlm-mon"><button type="button" class="nl-gp" onclick="NLM.month(-1)" ${prevDis ? 'disabled title="The plan starts last month"' : ''} aria-label="Previous month">‹</button><span class="nlm-mon-l">${H(monLabel(v.key))}</span><button type="button" class="nl-gp" onclick="NLM.month(1)" ${nextDis ? 'disabled title="The chooser goes 3 years ahead"' : ''} aria-label="Next month">›</button></span>`;
  }

  // ── Next 12 months ──────────────────────────────────────────────────────
  function monthsInfo(){
    const ms = NLFX.months();
    let savSum = 0;
    return ms.map((m, i) => {
      savSum += Number(m.savings) || 0;
      const trips = m.expenseItems.filter(x => x.fromTrip);
      const carry = m.expenseItems.find(x => x.carryForward) || null;
      const carryIn = m.incomeItems.find(x => x.carryForward) || null;
      const short = (m.funFund || 0) < 0;
      return { i, m, key:m.key, trips, carry, carryIn, short, trip:trips.length > 0, fun:m.pureFunFund, bal:m.funFund, savBal:savSum };
    });
  }
  const tripNames = list => [...new Set(list.map(t => (state.trips || []).find(tr => tr.id === t.tripId)?.name || t.name.replace(/^\S+\s/, '').split(' · ')[0]))].join(' and ');
  // A month pressed in a chart lights up in both charts and in the table; pressed again, it lets go.
  const monthPress = key => `NLM.lit('${key}')`;
  NLM.lit = key => { if(window.nlLeaf && nlLeaf()) nlCloseLeaf(); NLP.choose(PANEL, ui().chosen === key ? null : key); if(ui().chosen && document.documentElement.classList.contains('nl-phone') && NLP.openSheet) NLP.openSheet(); };
  // ── Start from: the same page, seen from a later month (state is not touched) ──
  const lookFrom = () => NLFX.from(), offKey = n => { const d = new Date(CY, CM + n, 1); return keyOf(d.getFullYear(), d.getMonth()); };
  NLM.keyAt = offKey;
  NLM.startFrom = function(n, at){
    const st = ui(), was = lookFrom(), to = Math.max(0, Math.min(NLFX.MAX, n)); if(window.nlLeaf && nlLeaf()) nlCloseLeaf();
    st.from = to; st.chosen = null; st.pressed = null; if(to !== was) NLP.ui('fix').pick = null; NLP.renderPage(PANEL); if(window.nlFace && nlFace() === 'chat') nlFlip('overview'); else NLP.refreshPanel();
    // The button that was pressed keeps the focus; at the end of the row, the one beside it.
    const el = at && document.querySelector(`#nlm-from [data-at="${at}"]`), e2 = el && !el.disabled ? el : document.querySelector('#nlm-from button:not(:disabled)'); if(at && e2) e2.focus({ preventScroll:true });
  };
  function fromHtml(){
    const a = lookFrom(), step = (d, t, l, end) => `<button type="button" data-at="${d < 0 ? 'less' : 'more'}" onclick="NLM.startFrom(${a + d},'${d < 0 ? 'less' : 'more'}')" ${end ? `disabled title="${d < 0 ? 'The page starts with this month' : 'Start from goes up to a year ahead. For later, open Years ahead.'}"` : ''} aria-label="${l}">${t}</button>`;
    return `<div class="nlm-from" id="nlm-from" role="group" aria-label="Start from"><span class="lb">Start from</span><span class="st">${step(-1, '‹', 'One month earlier', !a)}<b aria-live="polite">${H(monLabel(offKey(a)))}</b>${step(1, '›', 'One month later', a >= NLFX.MAX)}</span>${[[0, 'Today'], [3, 'In 3 months'], [6, 'In 6 months'], [12, 'In a year']].map(x => `<button type="button" class="nl-gp" data-at="p${x[0]}" aria-pressed="${a === x[0]}" onclick="NLM.startFrom(${x[0]},'p${x[0]}')">${x[1]}</button>`).join('')}${a ? `<button type="button" class="nl-black" data-at="back" onclick="NLM.startFrom(0,'back')">Back to today</button>` : ''}</div>`;
  }
  function renderForecast(){
    const a = lookFrom(), before = NLFX.before(), info = monthsInfo(), bal = NLFX.bal(), tried = !!NLFX.picked(), n = bal.filter(x => x < -0.5).length, d0 = parseKey(offKey(a)), prev = monthSum({ y:d0.y, m:d0.m, key:offKey(a) }).carry, put = NLFX.put(), first = monLong(offKey(0));
    let h = fromHtml() + `<div class="nlm-two"><section><h2 class="nl-h2">${n ? `${n} of 12 months end short` : 'All 12 months end above zero'}</h2><span class="nl-sub2">${a ? H(`Fun Fund, ${monLabel(info[0].key)} to ${monLabel(info[11].key)}`) : 'Fun Fund at the end of each month'}, ${NLFX.unit()}${H(NLFX.showing())}</span>${NLFX.chart({ press:monthPress, lit:ui().chosen })}</section><section><h2 class="nl-h2">${put[11] > 0 ? (before ? `Savings ${put[11] > before + 1 ? 'grow to' : 'stay at'} ${H(money(put[11]))}` : `Savings grow by ${H(money(put[11]))}`) : 'Nothing is put aside yet'}</h2><span class="nl-sub2">${savedSoFar() ? 'What you have, plus what you put aside' : 'What you put aside, adding up' + (a ? ` from ${H(monLabel(offKey(0)))}` : '')}, ${NLFX.unit(true)}</span>${NLFX.chart({ sav:true, press:monthPress, lit:ui().chosen })}</section></div>`;
    h += `<div class="nl-tbl-wrap nl-block" id="nlm-fc"><table class="nl-tbl"><thead><tr><th>Month</th><th>Status</th><th class="r nl-hide">Comes in</th><th class="r nl-hide">Goes out</th><th class="r">Fun Fund</th><th class="r">Savings</th></tr></thead><tbody>`;
    info.forEach((x, i) => {
      const low = bal[i] < -0.5, out = tried ? x.m.pureIncome - (bal[i] - (i ? bal[i - 1] : prev)) : x.m.pureExpenses + x.m.savings;
      const was = x.m.pureExpenses + x.m.savings, sub = tried && out < was - 1 ? 'Less to pay with this fix' : tried && out > was + 1 ? 'More to pay with this fix' : x.trip ? `${tripNames(x.trips)} is paid` : window.NLE && NLE.inMonth(x.key) ? NLE.inMonth(x.key) : x.m.hasOverride ? 'Has its own changes' : '';
      h += `<tr data-nl-row="${x.key}"><td>${NLP.cell(NLP.sap(low ? 'ruby' : 'green'), monLabel(x.key), sub)}</td><td>${low ? NLP.badge('Short', 'ruby') : ''}</td><td class="r nl-hide">${H(money(x.m.pureIncome))}</td><td class="r nl-hide">${H(money(out))}</td><td class="r${low ? ' neg' : ''}" data-l="Fun Fund">${H(money(bal[i]))}</td><td class="r nlm-sv" data-l="Savings">${H(money(put[i]))}</td></tr>`;
    });
    return h + `</tbody></table></div><p class="nlm-foot nl-note">Goes out is costs, trips and saving. ${savedSoFar() ? `Savings starts from the ${H(money(savedSoFar()))} you have saved, plus what you put aside each month, before growth; your other accounts are not in it.${NLF.savOld() ? ` You typed that in ${H(NLF.savOld())}. ${NLP.link('Update it', 'NLF.savOpen()')}.` : ''}` : `Savings is what you put aside, adding up from ${H(a ? monLabel(offKey(0)) : first)}. ${NLP.link('Add what you have saved so far', 'NLF.savOpen()')}`} Press a month twice to open its lines.</p>`;
  }
  NLP.kpiRow('nl-money/forecast', () => {
    const M = NLFX.model(), v = NLFX.bal(), p = NLFX.picked(), C = NLP.C, n = v.filter(x => x < -0.5).length, a = lookFrom(), end = M.keys[11], put = NLFX.put(), lo = v.indexOf(Math.min(...v)), last = v.map(x => x < -0.5).lastIndexOf(true), freed = M.keys.map(k => Number(getEffective(+k.slice(0, 4), +k.slice(5) - 1).freed) || 0), base = Math.max(...M.months.map((m, i) => m.sav - freed[i]));
    // Money freed by a line that ended comes on top; it does not raise the bar for the other months.
    const sav = NLFX.sav().map((x, i) => x - freed[i]), kept = sav.filter(x => x >= base - 1).length, go = i => `NLP.choose('${PANEL}','${M.keys[i]}')`;
    return [
      NLP.kpi({ id:'short', icon:'calendar', tone:n ? 'ruby' : 'green', label:'Short months', value:`${n} of 12`, note:n ? (M.cause && M.cause.fixesAll ? 'one trip causes them' : 'the Fun Fund ends below zero') : 'every month ends above zero', noteTone:n ? 'ruby' : 'green', graphic:NLP.cells(v.map(x => x < -0.5 ? C.r : C.m)), go:go(n ? v.findIndex(x => x < -0.5) : 0) }),
      NLP.kpi({ id:'low', icon:'warning', tone:'amber', label:'Lowest month', value:a ? monLabel(M.keys[lo]) : monLong(M.keys[lo]), note:`${money(v[lo])} in the Fun Fund`, noteTone:v[lo] < -0.5 ? 'ruby' : 'green', graphic:NLP.spark(v, C.g, i => v[i] < -0.5 ? C.r : C.g), go:go(lo) }),
      // From a later month: what you have when those 12 months are over.
      a ? NLP.kpi({ id:'funend', icon:'chequered-flag', tone:v[11] < -0.5 ? 'ruby' : 'green', label:'Fun Fund at the end', value:money(v[11]), note:`in ${monLabel(end)}`, noteTone:v[11] < -0.5 ? 'ruby' : 'green', graphic:NLP.spark(v, C.g, i => v[i] < -0.5 ? C.r : C.g), go:go(11) }) : null,
      a ? NLP.kpi({ id:'savend', icon:'dollar-banknote', tone:'steel', label:'Savings at the end', value:money(put[11]), note:`in ${monLabel(end)}`, graphic:NLP.spark(put, C.s), go:go(11) }) : null,
      a && !ui().allCards ? null : NLP.kpi({ id:'back', icon:'repeat-button', tone:'steel', label:n ? 'Back above zero' : 'Below zero', value:!n ? 'Never' : last < 11 ? (a ? monLabel : monLong)(M.keys[last + 1]) : a ? 'Not in these 12 months' : 'Not this year', note:!n ? a ? 'in these 12 months' : 'in the next 12 months' : last < 11 ? 'and it stays there' : 'still short after 12 months', noteTone:n && last === 11 ? 'ruby' : 'green', graphic:NLP.cells(v.map((x, i) => i <= last ? C.n : C.s)), go:last < 11 && n ? go(last + 1) : null }),
      base > 0 && (!a || ui().allCards) ? NLP.kpi({ id:'kept', icon:'dollar-banknote', tone:'green', label:'Saving kept up', value:`${kept} of 12`, note:`months at ${money(base)}`, noteTone:kept < 12 ? 'amber' : 'green', graphic:NLP.cells(sav.map(x => x >= base - 1 ? C.m : C.n)), go:"NLP.to('nl-money','plan','sav')" }) : null,
    ];
  });

  // ── Years ahead tab ───────────────────────────────────────────────────
  function yearSource(row){
    const s = row.source || {}, vals = ['income','expenses','savings'].map(f => s[f]);
    const word = v => v == null ? 'your plan' : v === row.year ? `changed for ${row.year}` : `follows ${v}`;
    if(vals.every(v => v === vals[0])){ const w = word(vals[0]); return { text:w[0].toUpperCase() + w.slice(1), key:String(vals[0]) }; }
    const name = { income:'Income', expenses:'Costs', savings:'Saving' };
    const own = ['income','expenses','savings'].filter(f => s[f] != null).map(f => `${name[f]} ${word(s[f])}`);
    return { text:own.join(' · ') + (own.length < 3 ? ', the rest from your plan' : ''), key:vals.join('/') };
  }
  function yearSugs(y){ return pendingList().filter(x => x.c.where === 'year' && (x.c.year === y)); }
  // Every line of a year in one list, each with its own box (like the retirement
  // spending list under Future), and one choice: only this year, or this year on.
  // The Save button is the side panel's black button, as on the Plan tab.
  function yearLines(year){
    const base = resolveYearBase(year), on = yearEnds(year, base);
    return [{ id:'sav', group:'Saving', name:'Savings target', amount:Number(base.savings) || 0, n:12 }]
      .concat((base.expenses || []).map((x, i) => ({ id:'e' + i, group:'Costs', name:x.name, amount:Number(x.amount) || 0, n:on.n('expenses', x.name), more:on.more[hzEndId('expenses', x.name)] || 0 })))
      .concat((base.income || []).map((x, i) => ({ id:'i' + i, group:'Income', name:x.name, amount:Number(x.amount) || 0, n:on.n('income', x.name) }))).filter(l => l.n > 0);
  }
  // Lines that end: how many months of the year each still counts, what a debt's last month (or money
  // from another line) changes in the costs, and what goes to the saving instead.
  function yearEnds(year, base){
    const cut = {}, out = { n:(list, name) => 12 - (cut[hzEndId(list, name)] || 0), costs:0, saving:0, more:{} };
    if(!hzHasEnds()) return out;
    for(let m = 0; m < 12; m++){
      const fx = _hzEffect(year * 12 + m, base.income, base.expenses); if(!fx) continue;
      new Set(fx.drop).forEach(id => { cut[id] = (cut[id] || 0) + 1; }); out.saving += fx.save;
      Object.keys(fx.pay).forEach(id => { const x = (base.expenses || []).find(z => hzEndId('expenses', z.name) === id); const d = fx.pay[id] - (Number(x && x.amount) || 0); out.costs += d; out.more[id] = (out.more[id] || 0) + d; });
    }
    return out;
  }
  // What has been typed, as plan amounts; only lines that differ from the year as it is.
  function yearTyped(year){
    const out = [];
    yearLines(year).forEach(l => {
      const el = document.getElementById('nlm-yamt-' + l.id); if(!el) return;
      const raw = el.value.trim();
      if(raw === '' || !(/\d/.test(raw) && parseNum(raw) >= 0)) return;
      const shownNow = toShown(l.amount);
      if(parseMoney(raw) === shownNow) return;          // untouched: keep the exact stored amount
      out.push(Object.assign({}, l, { to:fromShown(raw), only:scopeOf(l.id) === 'only' }));
    });
    return out;
  }
  function scopeOf(id){ const ed = ui().edit || {}; return (ed.yScopes && ed.yScopes[id]) || 'from'; }
  // Every line's amount as it stands in the boxes (typed, or as it was).
  function yearNow(year){
    return yearLines(year).map(l => {
      const el = document.getElementById('nlm-yamt-' + l.id), raw = el ? el.value.trim() : '';
      const ok = raw !== '' && /\d/.test(raw) && parseNum(raw) >= 0;
      return Object.assign({}, l, { now:ok ? (parseMoney(raw) === toShown(l.amount) ? l.amount : fromShown(raw)) : l.amount });
    });
  }
  // The year's typed amounts as edits for the shared rule (hzYearPlanApply in index.html).
  const editsOf = ch => ch.map(c => ({ field:c.id === 'sav' ? 'savings' : c.id[0] === 'e' ? 'expenses' : 'income', name:c.name, to:c.to, only:c.only }));
  function endsTyped(year){
    const ch = hzHasEnds() ? yearTyped(year) : [], ends = () => yearEnds(year, resolveYearBase(year));
    return ch.length ? NLP.whatIf(() => hzYearPlanApply(year, editsOf(ch)), ends) : ends();
  }
  const withEnds = (year, on) => yearNow(year).map(l => l.id === 'sav' ? l : Object.assign({}, l, { n:on.n(l.group === 'Income' ? 'income' : 'expenses', l.name), more:l.group === 'Income' ? 0 : on.more[hzEndId('expenses', l.name)] || 0 }));
  function yearSum(year, trips){
    // A typed payment moves the month a debt is paid off, so the ends are worked out with it.
    const on = endsTyped(year), ls = withEnds(year, on), sum = g => ls.filter(l => l.group === g).reduce((t, l) => t + (Number(l.now) || 0) * l.n / 12, 0);
    const inc = sum('Income'), cost = sum('Costs') + on.costs / 12, sav = sum('Saving') + on.saving / 12, left = inc - cost - sav;
    return { inc, cost, sav, left, trips:Number(trips) || 0, yearLeft:left * 12 - (Number(trips) || 0) };
  }
  // The guard rail: is the money going out more than what comes in?
  function yearRail(t){
    const pc = v => t.inc > 0 ? Math.round(v / t.inc * 100) : 0;
    if(!(t.inc > 0)) return { kind:'ruby', badge:'No income', text:'Nothing comes in this year, so every cost and the saving is short.' };
    if(t.left < 0) return { kind:'ruby', badge:'Short', text:`Costs and saving are ${money(-t.left * 12)} a year more than what comes in. Lower a cost or the saving.` };
    if(t.yearLeft < 0) return { kind:'ruby', badge:'Short this year', text:`The year leaves ${money(t.left * 12)}, but the trips this year (${money(t.trips)}) take more than that.` };
    if(pc(t.left) < 5) return { kind:'amber', badge:'Tight', text:`Only ${money(t.left * 12)} a year is left for fun: ${pc(t.left)}% of what comes in.` };
    return { kind:'green', badge:'OK', text:`${money(t.left * 12)} a year is left for fun: ${pc(t.left)}% of what comes in.` };
  }
  function yearTotalsHtml(year, trips){
    const t = yearSum(year, trips), r = yearRail(t), pc = v => t.inc > 0 ? Math.max(0, Math.min(100, v / t.inc * 100)) : 0;
    const row = (sign, name, m, y, cls) => `<div class="nlm-ysum ${cls || ''}"><span class="sg">${sign}</span><span class="nm">${H(name)}</span><span class="r">${m == null ? '' : H(money(m))}</span><span class="r">${y == null ? '' : H(money(y))}</span></div>`;
    let h = `<div class="nlm-ysum hd"><span></span><span></span><span class="r">The year</span><span class="r">About a month</span></div>`;
    h += row('', 'Comes in', t.inc * 12, t.inc);
    h += row('−', 'Costs', t.cost * 12, t.cost);
    h += row('−', 'Saving', t.sav * 12, t.sav);
    h += row('=', 'Left for the Fun Fund', t.left * 12, t.left, 'tot' + (t.left < 0 ? ' neg' : ''));
    if(t.trips) h += row('−', 'Trips this year, from Plans', t.trips, null) + row('=', 'Fun Fund for the year', t.yearLeft, null, 'tot' + (t.yearLeft < 0 ? ' neg' : ''));
    // Where each kr goes: costs, saving, fun (a thin bar), and the guard rail in words.
    const over = t.left < 0;
    h += `<div class="nlm-ybar" role="img" aria-label="Costs ${Math.round(pc(t.cost))}%, saving ${Math.round(pc(t.sav))}%, left ${Math.round(pc(Math.max(0, t.left)))}% of what comes in"><i class="c" style="width:${pc(t.cost)}%"></i><i class="s" style="width:${over ? Math.max(0, 100 - pc(t.cost)) : pc(t.sav)}%"></i><i class="f" style="width:${pc(Math.max(0, t.left))}%"></i></div>`;
    h += `<div class="nlm-ykey"><span><s class="c"></s>Costs ${Math.round(t.inc > 0 ? t.cost / t.inc * 100 : 0)}%</span><span><s class="s"></s>Saving ${Math.round(t.inc > 0 ? t.sav / t.inc * 100 : 0)}%</span><span><s class="f"></s>Left for fun ${String(Math.round(t.inc > 0 ? t.left / t.inc * 100 : 0)).replace('-', '−')}%</span></div>`;
    h += `<div class="nlm-yrail">${NLP.badge(r.badge, r.kind)}<span>${H(r.text)}</span></div>`;
    return h;
  }
  NLM.yearTotalsHtml = yearTotalsHtml;
  // Where what comes in goes, as a thin bar, and a one-line verdict (in a year's or a month's editor).
  function sumBar(inc, cost, sav, left){
    const pc = v => inc > 0 ? Math.max(0, Math.min(100, v / inc * 100)) : 0, n = v => String(Math.round(inc > 0 ? v / inc * 100 : 0)).replace('-', '−');
    return `<div class="nlm-ybar" role="img" aria-label="Costs ${n(cost)}%, saving ${n(sav)}%, left for fun ${n(left)}% of what comes in"><i class="c" style="width:${pc(cost)}%"></i><i class="s" style="width:${left < 0 ? Math.max(0, 100 - pc(cost)) : pc(sav)}%"></i><i class="f" style="width:${pc(Math.max(0, left))}%"></i></div>` +
      `<div class="nlm-ykey"><span><s class="c"></s>Costs ${n(cost)}%</span><span><s class="s"></s>Saving ${n(sav)}%</span><span><s class="f"></s>Left for fun ${n(left)}%</span></div>`;
  }
  const railHtml = r => `<div class="nlm-yrail">${NLP.badge(r.badge, r.kind)}<span>${H(r.text)}</span></div>`;
  function yearEditor(row){
    const st = ui(); if(!st.edit) st.edit = {};
    let h = `<tr class="nlm-ed"><td colspan="3"><div class="nlm-edbox nlm-yed">`;
    h += `<p class="nl-note">Type what each line costs a month in ${row.year}; beside it you see what it comes to in the year. The others stay as they are. Each line has its own choice: <b>only ${row.year}</b>, or <b>${row.year} and the years after</b> (until another change).</p>`;
    let grp = '';
    yearLines(row.year).forEach(l => {
      if(l.group !== grp){ grp = l.group; h += `<div class="nlm-ygrp">${H(grp)}</div>`; }
      const only = scopeOf(l.id) === 'only';
      h += `<div class="nlm-yline"><span class="nm">${H(l.name)}</span><span class="nlm-amtw"><input type="text" inputmode="decimal" id="nlm-yamt-${l.id}" class="nl-num-in" value="${H(toShown(l.amount))}" aria-label="${H(l.name)}, each month in ${row.year}" oninput="NLM.yTyping(${row.year})" onkeydown="if(event.key==='Enter'){event.preventDefault();NLM.saveYear(${row.year});}"> <span class="nlm-cur">${H(curSym())} a month</span></span><span class="nlm-yhint nlm-yrsum" id="nlm-yhint-${l.id}">${H(yearHint(l.amount, l.n, l.more))}</span>` +
        `<span class="nl-seg nlm-yscope" role="group" aria-label="${H(l.name)}: which years"><button type="button" aria-pressed="${only}" onclick="NLM.yScope('${l.id}','only')">Only ${row.year}</button><button type="button" aria-pressed="${!only}" onclick="NLM.yScope('${l.id}','from')">From ${row.year} on</button></span></div>`;
    });
    h += `<div class="nlm-ygrp">The year’s sum</div><div class="nlm-ytot" id="nlm-ytot" data-year="${row.year}" data-trips="${Math.round(Number(row.trips) || 0)}">${yearTotalsHtml(row.year, row.trips)}</div>`;
    h += `<div class="nlm-edacts"><span class="nl-note nlm-savehint">Save with the black button in the side panel, or press Enter.</span>${NLP.link('Cancel', 'NLM.close()')}</div></div></td></tr>`;
    return h;
  }
  const whenOf = (c, year) => c.only ? `${year} only` : `from ${year} on`;
  function yearSaveLabel(year){
    const ch = yearTyped(year);
    if(!ch.length) return `Nothing changed yet`;
    if(ch.length === 1) return `Save ${ch[0].name.replace(/ \(income\)$/, '')}, ${whenOf(ch[0], year)}`;
    const all = ch.every(c => c.only) ? `, ${year} only` : ch.every(c => !c.only) ? `, from ${year} on` : '';
    return `Save ${ch.length} changes${all}`;
  }
  // `more`: a last payment that is smaller, or money passed on from a cost that ended.
  const yearHint = (a, n, more) => { const d = Math.round(more || 0), sum = money(a * n + d), why = d > 0 ? ', with money from a cost that ended' : d < 0 ? ', the last payment is smaller' : '';
    return n === 12 ? `= ${sum} a year${why}` : `= ${sum}, it ends after ${n} ${n === 1 ? 'month' : 'months'}${why}`; };
  let yT = null;
  NLM.yTyping = function(year){
    const tb = document.getElementById('nlm-ytot'); if(tb) tb.innerHTML = yearTotalsHtml(year, Number(tb.dataset.trips) || 0);
    withEnds(year, endsTyped(year)).forEach(l => { const e = document.getElementById('nlm-yhint-' + l.id); if(e) e.textContent = yearHint(l.now, l.n, l.more); });
    const b = document.querySelector('#nl-side .nl-face > .nl-black'); const asleep = !!(b && b.disabled); if(b) b.textContent = yearSaveLabel(year);
    // The first change wakes the Save button at once, so a quick press is never lost.
    clearTimeout(yT); yT = setTimeout(() => { const a = document.activeElement, id = a && a.id, pos = a && a.selectionStart; NLP.refreshPanel(); const n = id && document.getElementById(id); if(n){ n.focus(); try { n.setSelectionRange(pos, pos); } catch(_){} } }, asleep ? 0 : 600);
  };
  function yearEditOverview(year){
    const ch = yearTyped(year), tb = document.getElementById('nlm-ytot'), rail = yearRail(yearSum(year, tb ? Number(tb.dataset.trips) || 0 : 0));
    const railDoor = { title:'The year’s sum', rows:[door(H(rail.text), { text:rail.badge, kind:rail.kind })] };
    const rows = ch.slice(0, 6).map(c => door(H(c.name), { text:c.only ? `${year} only` : `From ${year} on`, kind:c.only ? 'amber' : 'steel' }, null, H(`${money(c.amount * 12)} → ${money(c.to * 12)} a year`)));
    return { headline:ch.length ? `${ch.length} line${ch.length > 1 ? 's' : ''} to change in ${year}.` : `Change ${year}: type new amounts in the list.`,
      groups:rows.length ? [railDoor, { title:'What will change', rows }] : [railDoor, { title:'How it works', rows:[door('Every line has its own box and its own years', null, null, H(`Change as many as you like, then save them together. Each line says “Only ${year}” or “From ${year} on”.`))] }],
      button:ch.length ? { label:yearSaveLabel(year), onclick:`NLM.saveYear(${year})` } : { label:'Nothing changed yet', disabledWhy:'Type a new amount in a line first.' },
      links:[{ label:'Cancel', short:'Cancel', onclick:'NLM.close()' }] };
  }
  NLM.yScope = function(id, v){ const ed = ui().edit || (ui().edit = {}); if(!ed.yScopes) ed.yScopes = {}; ed.yScopes[id] = v; redrawKeepTyped(); };
  NLM.saveYear = function(year){
    const st = ui(), ch = yearTyped(year);
    if(!ch.length){ NLP.toast('Type a new amount in a line first.', 'warn'); return; }
    const label = ch.length === 1 ? `${ch[0].name}: ${money(ch[0].amount * 12)} → ${money(ch[0].to * 12)} a year · ${whenOf(ch[0], year)}`
      : `${year}: ${ch.length} lines changed (${ch.map(c => `${c.name} ${whenOf(c, year)}`).join(', ')})`;
    // The shared rule (hzYearPlanApply in index.html): "Only YEAR" changes that year;
    // "From YEAR on" changes it and each later year that follows it, until another change.
    const resolved = resolveYearBase(year);
    const edits = ch.map(c => {
      const field = c.id === 'sav' ? 'savings' : c.id[0] === 'e' ? 'expenses' : 'income';
      if(field !== 'savings' && !(resolved[field] || []).some(x => norm(x.name) === norm(c.name))) throw new Error(`${c.name} is no longer in ${year}`);
      return { field, name:c.name, to:c.to, only:c.only };
    });
    const ok = NLP.record(label, () => hzYearPlanApply(year, edits));
    if(ok !== false){ st.open = null; st.edit = null; NLP.renderPage(PANEL); }
  };
  // ── This year, month by month ──────────────────────────────────────────
  // The current year is not typed "a month for the whole year": pressing it
  // opens its 12 months, and each month opens its own table of lines.
  const cyOpen = () => { const o = String(ui().open || ''); return o === String(CY) || o.startsWith('m:'); };
  function tripsIn(key){
    let t = 0; const names = [];
    (state.trips || []).forEach(tr => { let hit = false; (tr.expenses || []).forEach(ex => { if(String(ex.date || '').slice(0, 7) === key){ t += Number(ex.amount) || 0; hit = true; } }); if(hit) names.push(tr.name || tr.destination || 'A trip'); });
    return { amount:t, names };
  }
  function cyMonths(){
    return Array.from({ length:12 }, (_, m) => {
      const e = getEffective(CY, m), key = keyOf(CY, m), tr = tripsIn(key);
      const inc = Number(e.income) || 0, cost = Number(e.expenses) || 0, sav = Number(e.savings) || 0;
      return { key, m, inc, cost, sav, trips:tr.amount, tripNames:tr.names, left:inc - cost - sav - tr.amount, own:!!e.hasOverride };
    });
  }
  function monthBadge(x){
    if(x.left < 0) return NLP.badge('Short', 'ruby');
    if(x.inc > 0 && x.left / x.inc < 0.05) return NLP.badge('Tight', 'amber');
    return NLP.badge('OK', 'green');
  }
  NLM.cyAll = function(){ const st = ui(); st.cyAll = !st.cyAll; NLP.renderPage(PANEL); };
  function monthRowsHtml(){
    const st = ui(), ms = cyMonths(), from = st.cyAll ? 0 : Math.max(0, CM - 1);
    let h = '';
    if(from > 0) h += `<tr class="nlm-mrow kid"><td colspan="3"><span class="sub nlm-runs">${H(monLong(keyOf(CY, 0)))}${from > 1 ? ' to ' + H(monLong(keyOf(CY, from - 1))) : ''}: ${from} earlier month${from > 1 ? 's' : ''}. ${NLP.link('Show all 12 months', 'NLM.cyAll()')}</span></td></tr>`;
    ms.slice(from).forEach(x => {
      const sub = x.trips ? `${x.tripNames.join(', ')}, ${money(x.trips)}` : x.own ? 'Has its own changes' : x.m < CM ? 'Past month' : x.m === CM ? 'This month' : 'Your plan';
      h += `<tr data-nl-row="m:${x.key}" class="nlm-mrow kid"><td><span class="nm">${H(monLabel(x.key))}</span><span class="sub">${H(sub)}</span></td><td>${monthBadge(x)}</td><td class="r${x.left < 0 ? ' neg' : ''}">${H(money(x.left))}</td></tr>`;
      if(st.open === 'm:' + x.key) h += monthEditor(x);
    });
    if(st.cyAll && CM > 1) h += `<tr class="nlm-mrow kid"><td colspan="3"><span class="sub nlm-runs">${NLP.link('Show fewer months', 'NLM.cyAll()')}</span></td></tr>`;
    return h;
  }
  function monthLines(key){
    const p = parseKey(key), e = getPlanned(p.y, p.m), fx = hzHasEnds() || e.then ? hzEffect(e) : null, on = (list, x) => !fx || !fx.drop.includes(hzEndId(list, x.name));
    return [{ id:'sav', group:'Saving', name:'Savings target', amount:Number(e.savings) || 0 }]
      .concat((e.expenseItems || []).map((x, i) => on('expenses', x) ? { id:'e' + i, group:'Costs', name:x.name, amount:Number(x.amount) || 0 } : null))
      .concat((e.incomeItems || []).map((x, i) => on('income', x) ? { id:'i' + i, group:'Income', name:x.name, amount:Number(x.amount) || 0 } : null)).filter(Boolean);
  }
  // What the ends add to a month's own lines: a debt that takes more or less than its payment, and money to the saving.
  function monthEnds(key){
    const p = parseKey(key), e = getEffective(p.y, p.m); return { costs:(e.expenseItems || []).reduce((t, x) => t + (x.planAmount != null ? x.amount - x.planAmount : 0), 0), saving:e.freed || 0 };
  }
  function mScopeOf(id){ const ed = ui().edit || {}; return (ed.mScopes && ed.mScopes[id]) || 'only'; }
  NLM.mScope = function(id, v){ const ed = ui().edit || (ui().edit = {}); if(!ed.mScopes) ed.mScopes = {}; ed.mScopes[id] = v; redrawKeepTyped(); };
  const boxOk = raw => raw !== '' && /\d/.test(raw) && parseNum(raw) >= 0;
  function monthTyped(key){
    const out = [];
    monthLines(key).forEach(l => {
      const el = document.getElementById('nlm-mamt-' + l.id); if(!el) return;
      const raw = el.value.trim(); if(!boxOk(raw) || parseMoney(raw) === toShown(l.amount)) return;
      out.push(Object.assign({}, l, { to:fromShown(raw), only:mScopeOf(l.id) === 'only' }));
    });
    return out;
  }
  function monthSumOf(key){
    const ls = monthLines(key).map(l => { const el = document.getElementById('nlm-mamt-' + l.id), raw = el ? el.value.trim() : ''; return Object.assign({}, l, { now:boxOk(raw) ? (parseMoney(raw) === toShown(l.amount) ? l.amount : fromShown(raw)) : l.amount }); });
    const sum = g => ls.filter(l => l.group === g).reduce((t, l) => t + (Number(l.now) || 0), 0);
    const on = monthEnds(key), inc = sum('Income'), cost = sum('Costs') + on.costs, sav = sum('Saving') + on.saving, trips = tripsIn(key).amount;
    return { inc, cost, sav, trips, left:inc - cost - sav - trips };
  }
  function monthEdRail(t, key){
    const pc = v => t.inc > 0 ? Math.round(v / t.inc * 100) : 0, mon = monLong(key);
    if(!(t.inc > 0)) return { kind:'ruby', badge:'No income', text:`Nothing comes in in ${mon}, so every cost and the saving is short.` };
    if(t.left < 0) return { kind:'ruby', badge:'Short', text:`Costs${t.trips ? ', trips' : ''} and saving are ${money(-t.left)} more than what comes in in ${mon}.` };
    if(pc(t.left) < 5) return { kind:'amber', badge:'Tight', text:`Only ${money(t.left)} is left for fun in ${mon}: ${pc(t.left)}% of what comes in.` };
    return { kind:'green', badge:'OK', text:`${money(t.left)} is left for fun in ${mon}: ${pc(t.left)}% of what comes in.` };
  }
  function monthTotalsHtml(key){
    const t = monthSumOf(key), r = monthEdRail(t, key);
    const row = (sign, name, v, cls) => `<div class="nlm-ysum ${cls || ''}"><span class="sg">${sign}</span><span class="nm">${H(name)}</span><span class="r"></span><span class="r">${H(money(v))}</span></div>`;
    let h = `<div class="nlm-ysum hd"><span></span><span></span><span class="r"></span><span class="r">${H(monLong(key))}</span></div>`;
    h += row('', 'Comes in', t.inc) + row('−', 'Costs', t.cost);
    if(t.trips) h += row('−', 'Trips', t.trips);
    h += row('−', 'Saving', t.sav) + row('=', 'Left for the Fun Fund', t.left, 'tot' + (t.left < 0 ? ' neg' : ''));
    return h + sumBar(t.inc, t.cost + t.trips, t.sav, t.left) + railHtml(r);
  }
  function monthEditor(x){
    const st = ui(); if(!st.edit) st.edit = {};
    const mon = monShort(x.key);
    let h = `<tr class="nlm-ed"><td colspan="3"><div class="nlm-edbox nlm-yed">`;
    h += `<p class="nl-note">Type what each line is in ${H(monLabel(x.key))}. The others stay as they are. Each line has its own choice: <b>only ${H(mon)}</b>, or <b>${H(mon)} and every month after</b> (into the years ahead, until another change).</p>`;
    let grp = '';
    monthLines(x.key).forEach(l => {
      if(l.group !== grp){ grp = l.group; h += `<div class="nlm-ygrp">${H(grp)}</div>`; }
      const only = mScopeOf(l.id) === 'only';
      h += `<div class="nlm-yline"><span class="nm">${H(l.name)}</span><span class="nlm-amtw"><input type="text" inputmode="decimal" id="nlm-mamt-${l.id}" class="nl-num-in" value="${H(toShown(l.amount))}" aria-label="${H(l.name)}, ${H(monLabel(x.key))}" oninput="NLM.mTyping('${x.key}')" onkeydown="if(event.key==='Enter'){event.preventDefault();NLM.saveMonth('${x.key}');}"> <span class="nlm-cur">${H(curSym())}</span></span><span class="nlm-yhint"></span>` +
        `<span class="nl-seg nlm-yscope" role="group" aria-label="${H(l.name)}: which months"><button type="button" aria-pressed="${only}" onclick="NLM.mScope('${l.id}','only')">Only ${H(mon)}</button><button type="button" aria-pressed="${!only}" onclick="NLM.mScope('${l.id}','from')">${H(mon)} and after</button></span></div>`;
    });
    const tr = tripsIn(x.key);
    if(tr.amount){ h += `<div class="nlm-ygrp">Trips</div><div class="nlm-yline"><span class="nm">${H(tr.names.join(', '))}</span><span class="nlm-amtw">${H(money(tr.amount))}</span><span class="nlm-yhint"></span><span>${NLP.link('Change it in Trips', "NLP.view('nl-plans','trips')")}</span></div>`; }
    h += `<div class="nlm-ygrp">The month’s sum</div><div class="nlm-ytot" id="nlm-mtot" data-key="${x.key}">${monthTotalsHtml(x.key)}</div>`;
    h += `<div class="nlm-edacts"><span class="nl-note nlm-savehint">Save with the black button in the side panel, or press Enter.</span>${NLP.link('Open it in This month', `NLM.goMonth('${x.key}')`)}${NLP.link('Cancel', 'NLM.close()')}</div></div></td></tr>`;
    return h;
  }
  const mWhen = (c, key) => c.only ? `${monLabel(key)} only` : `from ${monLabel(key)} on`;
  function monthSaveLabel(key){
    const ch = monthTyped(key), mon = monLong(key);
    if(!ch.length) return 'Nothing changed yet';
    if(ch.length === 1) return `Save ${ch[0].name}, ${ch[0].only ? mon + ' only' : 'from ' + mon + ' on'}`;
    return `Save ${ch.length} changes to ${mon}`;
  }
  let mT = null;
  NLM.mTyping = function(key){
    const tb = document.getElementById('nlm-mtot'); if(tb) tb.innerHTML = monthTotalsHtml(key);
    const b = document.querySelector('#nl-side .nl-face > .nl-black'); const asleep = !!(b && b.disabled); if(b) b.textContent = monthSaveLabel(key);
    // The first change wakes the Save button at once, so a quick press is never lost.
    clearTimeout(mT); mT = setTimeout(() => { const a = document.activeElement, id = a && a.id, pos = a && a.selectionStart; NLP.refreshPanel(); const n = id && document.getElementById(id); if(n){ n.focus(); try { n.setSelectionRange(pos, pos); } catch(_){} } }, asleep ? 0 : 600);
  };
  function monthEditOverview(key){
    const ch = monthTyped(key), t = monthSumOf(key), rail = monthEdRail(t, key), mon = monLong(key);
    const railDoor = { title:`${mon}’s sum`, rows:[door(H(rail.text), { text:rail.badge, kind:rail.kind })] };
    const rows = ch.slice(0, 6).map(c => door(H(c.name), { text:c.only ? `${mon} only` : `${mon} and after`, kind:c.only ? 'amber' : 'steel' }, null, H(`${money(c.amount)} → ${money(c.to)}`)));
    return { headline:t.left < 0 ? `${mon} runs short.` : ch.length ? `${ch.length} line${ch.length > 1 ? 's' : ''} to change in ${mon}.` : `Change ${mon}: type new amounts in the list.`,
      groups:rows.length ? [railDoor, { title:'What will change', rows }] : [railDoor, { title:'Your changes', rows:[door('None yet', null, null, 'Type in a box; the sum updates as you type.')] }],
      button:ch.length ? { label:monthSaveLabel(key), onclick:`NLM.saveMonth('${key}')` } : { label:'Nothing changed yet', disabledWhy:'Type a new amount in a line first.' },
      links:[{ label:`Back to ${CY}`, short:'Back', onclick:'NLM.close()' }] };
  }
  NLM.saveMonth = function(key){
    const st = ui(), ch = monthTyped(key), p = parseKey(key);
    if(!ch.length){ NLP.toast('Type a new amount in a line first.', 'warn'); return; }
    const label = ch.length === 1 ? `${ch[0].name}: ${money(ch[0].amount)} → ${money(ch[0].to)} · ${mWhen(ch[0], key)}`
      : `${monLabel(key)}: ${ch.length} lines changed (${ch.map(c => `${c.name} ${mWhen(c, key)}`).join(', ')})`;
    const effs = Array.from({ length:12 }, (_, m) => getPlanned(p.y, m));
    const nextBase = resolveYearBase(p.y + 1);
    const ok = NLP.record(label, s => {
      if(!s.monthlyOverrides) s.monthlyOverrides = {};
      ch.forEach(c => {
        const field = c.id === 'sav' ? 'savings' : c.id[0] === 'e' ? 'expenses' : 'income';
        const upto = c.only ? p.m : 11;
        for(let m = p.m; m <= upto; m++){
          const k = keyOf(p.y, m), ov = s.monthlyOverrides[k] || (s.monthlyOverrides[k] = {});
          if(field === 'savings'){ ov.savings = c.to; continue; }
          if(!Array.isArray(ov[field])) ov[field] = clone(effs[m][field === 'expenses' ? 'expenseItems' : 'incomeItems'] || []);
          const it = m === p.m ? ov[field][+c.id.slice(1)] : ov[field].find(x => norm(x.name) === norm(c.name));
          if(it) it.amount = c.to; else if(m === p.m) throw new Error(`${c.name} is no longer in ${monLabel(key)}`);
        }
      });
      // "and after" goes on into the years ahead: next year (and the years that follow it) takes the new amount.
      const on = ch.filter(c => !c.only); if(!on.length) return;
      // The shared rule (hzYearPlanApply in index.html), as in saveYear.
      const edits = on.map(c => ({ field:c.id === 'sav' ? 'savings' : c.id[0] === 'e' ? 'expenses' : 'income', name:c.name, to:c.to }))
        .filter(c => c.field === 'savings' || (nextBase[c.field] || []).some(x => norm(x.name) === norm(c.name)));
      if(edits.length) hzYearPlanApply(p.y + 1, edits, { months:true });
    });
    if(ok !== false){ st.open = String(CY); st.edit = null; NLP.renderPage(PANEL); }
  };
  NLM.yearsAll = function(){ const st = ui(); st.yearsAll = !st.yearsAll; NLP.renderPage(PANEL); };
  function yearsModel(){
    const rows = getYearlyPlan();
    const retireYear = rows.length ? rows[rows.length - 1].year : CY;
    return { rows, retireYear };
  }
  // Years that are all the same share one line. A year gets its own when it has
  // changes of its own, a suggestion waits for it, or it is open.
  function yearRuns(){
    const st = ui(), { rows, retireYear } = yearsModel();
    const sig = r => yearSource(r).key + '|' + Math.round(r.income) + '|' + Math.round(r.expenses + r.trips) + '|' + Math.round(r.savings) + '|' + r.overrideMonths;
    const alone = r => st.yearsAll || r.year === CY || r.year === retireYear || st.open === String(r.year) || yearSugs(r.year).length > 0 || !!(window.NLE && NLE.inYear(r.year));
    const out = [];
    rows.forEach(r => { const l = out[out.length - 1]; if(l && !l.alone && !alone(r) && l.sig === sig(r)) l.rows.push(r); else out.push({ rows:[r], sig:sig(r), alone:alone(r) }); });
    out.forEach(x => { x.id = String(x.rows[0].year); x.r = x.rows[0]; x.name = x.rows.length > 1 ? `${x.r.year} to ${x.rows[x.rows.length - 1].year}` : x.id; });
    return { runs:out, rows, retireYear };
  }
  const tripsWord = n => n === 1 ? 'one trip' : ['','one','two','three','four','five','six'][n] ? `${['','one','two','three','four','five','six'][n]} trips` : `${n} trips`;
  const tripsOf = y => (state.trips || []).filter(t => (t.expenses || []).some(e => String(e.date || '').slice(0, 4) === String(y) && Number(e.amount) > 0)).length;
  function renderYears(){
    const st = ui(), { runs, rows, retireYear } = yearRuns();
    if(!rows.length) return NLP.empty('No years to show yet. Set your age and retirement age in Settings, Your plan.');
    if(st.chosen != null && /^\d{4}$/.test(String(st.chosen)) && !runs.some(x => x.id === String(st.chosen))){ const x = runs.find(z => z.rows.some(r => String(r.year) === String(st.chosen))); if(x) st.chosen = x.id; }
    if(st.chosen == null) NLP.firstRow(PANEL, [runs[0].id]);
    let h = '';
    if(st.askYear) h += `<div class="nlm-ask"><label for="nlm-year">Which year?</label><select id="nlm-year" class="nlx-in">${rows.filter(r => r.year > CY).map(r => `<option>${r.year}</option>`).join('')}</select>${NLP.pill('Open it', "NLM.openYear(document.getElementById('nlm-year').value)")}${NLP.link('Cancel', 'NLM.askYear()')}<span class="nl-note">You then choose, line by line, if later years follow.</span></div>`;
    h += `${window.NLE && hasPlan() ? NLE.years(rows) : ''}<div class="nl-tbl-wrap" id="nlm-yr"><table class="nl-tbl"><thead><tr><th>Year</th><th>Status</th><th class="r">Left for fun, each year</th></tr></thead><tbody>`;
    runs.forEach(x => {
      const r = x.r, sugs = yearSugs(r.year), n = x.rows.length, own = Object.values(r.source || {}).some(v => v === r.year), tn = tripsOf(r.year), stops = window.NLE && n === 1 ? NLE.inYear(r.year) : '';
      const sub = r.year === retireYear ? `You retire this year, at ${r.age}` : r.net < 0 ? (tn && r.net + r.trips >= 0 ? `Short because of ${tripsWord(tn)}` : stops || 'More goes out than comes in') : n > 1 ? `${n} years that are all the same, so they share one line`
        : stops ? stops : own ? 'Has its own changes' : r.year === CY ? 'This year, press again to see its months' : yearSource(r).text;
      const badge = sugs.length ? NLP.badge('Suggested', 'amber') : r.net < 0 ? NLP.badge('Short', 'ruby') : r.year === retireYear ? NLP.badge('Retire', 'steel') : own ? NLP.badge('Changed', 'steel') : '';
      const extra = sugs.length ? `<span class="sub">${sugs.map(z => H(z.c.label || z.c.name || '')).join('<br>')}</span>${sugLinks(sugs[0])}` : '';
      h += `<tr data-nl-row="${x.id}" class="${sugs.length ? 'sug' : ''}"><td>${NLP.cell(NLP.sap(r.net < 0 ? 'ruby' : r.year === retireYear ? 'steel' : 'green'), x.name, sub, extra)}</td><td>${badge}</td><td class="r${r.net < 0 ? ' neg' : ''}">${H(money(r.net))}</td></tr>`
        + (r.year === CY ? (cyOpen() ? monthRowsHtml() : '') : st.open === x.id ? yearEditor(r) : '');
    });
    return h + `</tbody></table></div><p class="nlm-foot nl-note">Whole years, in today’s money, with no raises unless you add them. ${rows.length > runs.length ? NLP.link('Show every year', 'NLM.yearsAll()') : st.yearsAll ? NLP.link('Show fewer years', 'NLM.yearsAll()') : ''}</p>`;
  }
  NLM.askYear = () => { const st = ui(); st.askYear = !st.askYear; NLP.renderPage(PANEL); if(st.askYear) setTimeout(() => document.getElementById('nlm-year')?.focus(), 0); };
  NLM.openYear = y => { const st = ui(); st.askYear = false; st.chosen = String(y); if(st.open !== String(y)){ st.open = null; openRow(String(y)); } else NLP.renderPage(PANEL); setTimeout(() => document.querySelector(`#nlm-yr [data-nl-row="${y}"]`)?.scrollIntoView({ block:'start' }), 0); };
  const hasPlan = NLM.hasPlan = () => [].concat(state.baseIncome || [], state.baseExpenses || []).some(x => Number(x && x.amount) > 0);
  NLM.yearsNow = () => yearsModel();
  NLP.kpiRow('nl-money/years', () => {
    const { rows, retireYear } = yearsModel(), C = NLP.C; if(!rows.length) return [];
    if(!hasPlan()) return [NLP.kpi({ icon:'inbox-tray', tone:'amber', label:'Years that fit', value:'Not known', note:'add what comes in and your costs', noteTone:'amber', graphic:NLP.track([0, C.g]), go:'NLM.addLine()' }), NLP.kpi({ icon:'footprints', tone:'steel', label:'Until you retire', value:`${retireYear - CY} years`, note:String(retireYear), graphic:NLP.track([0, C.s]) })];
    const bad = rows.filter(r => r.net < 0), ok = rows.length - bad.length, left = retireYear - CY, age = Number(state.currentAge) || 0, ra = Number(state.retirementAge) || 0, go = y => `NLP.choose('${PANEL}','${y}')`, firstOk = rows.find(r => r.net >= 0);
    const own = [
      NLP.kpi({ id:'years', icon:'check-mark-button', tone:'green', label:'Years that fit', value:`${ok} of ${rows.length}`, note:'until you retire', noteTone:ok ? 'green' : 'ruby', graphic:NLP.cells(rows.map(r => r.net < 0 ? C.r : C.m)), go:firstOk && go(firstOk.year) }),
      NLP.kpi({ id:'yshort', icon:'warning', tone:bad.length ? 'ruby' : 'green', label:'Short years', value:bad.length ? String(bad.length) : 'None', note:bad.length ? (bad.length === 1 ? `${bad[0].year}, ${bad[0].net + bad[0].trips >= 0 ? 'because of trips' : 'more goes out'}` : `the first is ${bad[0].year}`) : 'every year has money left', noteTone:bad.length ? 'ruby' : 'green', graphic:NLP.track([bad.length / rows.length * 100, C.r]), go:bad[0] && go(bad[0].year) }),
      NLP.kpi({ icon:'footprints', tone:'steel', label:'Until you retire', value:left === 1 ? '1 year' : `${left} years`, note:`${retireYear}, at ${ra}`, graphic:NLP.track([ra > 0 ? age / ra * 100 : 0, C.s]), go:go(retireYear) }),
    ];
    // With ends typed: when they come first, then the years (eight cards, two even rows).
    if(!window.NLE) return own;
    const ends = NLE.cards(rows); return ends.length > 1 ? ends.slice(0, 4).concat(own, ends.slice(4)) : own.concat(ends);
  });

  // ── Bank files tab ────────────────────────────────────────────────────
  const needsYou = t => (Number(t.amount) || 0) < 0 && (!t.category || norm(t.category) === 'other');
  function planLineFor(t){
    const lines = (state.baseExpenses || []);
    const tn = norm(t.name), cat = norm(t.category);
    return lines.find(l => { const nn = norm(l.name); if(cat && cat !== 'other' && (cat === nn || (nn.length >= 4 && cat.includes(nn)))) return true; return keywordsFor(l.name).some(k => hasWord(tn, k)); }) || null;
  }
  function categories(){
    const set = new Set(); txs().forEach(t => { const c = String(t.category || '').trim(); if(c && norm(c) !== 'other' && norm(c) !== 'income') set.add(c); });
    (state.baseExpenses || []).forEach(l => set.add(l.name));
    return [...set].sort((a, b) => a.localeCompare(b));
  }
  NLM.pickFile = function(){ const i = document.getElementById('nlm-file'); if(i) i.click(); };
  NLM.fileChosen = function(input){
    const f = input && input.files && input.files[0]; if(!f) return;
    if(typeof siHandleFile !== 'function'){ NLP.toast('The bank file reader is not available.', 'warn'); return; }
    siHandleFile(f); input.value = '';
    setTimeout(() => { const st = ui(); st.tab = 'bank'; st.chosen = null; st.open = null; NLP.renderPage(PANEL); if(txs().length) NLP.toast(`${txs().length} bank rows read. The file stays on this device.`); }, 400);
  };
  NLM.readPaste = function(){
    const box = document.getElementById('nlm-paste'), text = box ? box.value.trim() : '';
    if(!text){ NLP.toast('Paste some rows from your bank first.', 'warn'); box && box.focus(); return; }
    if(typeof _siIngestText !== 'function'){ NLP.toast('The bank file reader is not available.', 'warn'); return; }
    const before = txs();
    _siIngestText(text, 'pasted rows');
    if(txs() !== before){ box.value = ''; NLP.toast(`${txs().length} bank rows read. They stay on this device.`); }
    NLP.renderPage(PANEL);
  };
  NLM.bankChip = function(k){
    const st = ui();
    if(k === 'need'){ st.bNeed = !st.bNeed; st.bPick = null; }
    else if(k === 'cat'){ if(st.bCat){ st.bCat = null; st.bPick = null; } else st.bPick = st.bPick === 'cat' ? null : 'cat'; }
    else if(k === 'mon'){ if(st.bMon){ st.bMon = null; st.bPick = null; } else st.bPick = st.bPick === 'mon' ? null : 'mon'; }
    st.chosen = null; st.open = null; st.bShow = 0; NLP.renderPage(PANEL);
  };
  NLM.bankPick = function(i){
    const st = ui(), list = st.bPick === 'cat' ? NLM._bankCats : NLM._bankMons; const val = list && list[i]; if(val == null) return;
    if(st.bPick === 'cat') st.bCat = val; else st.bMon = val;
    st.bPick = null; st.chosen = null; st.open = null; NLP.renderPage(PANEL);
  };
  NLM.bankMore = function(){ const st = ui(); st.bShow = (st.bShow || 0) + 1; NLP.renderPage(PANEL); };
  NLM.setCat = function(i){
    const st = ui(), cats = NLM._editCats || [], cat = i === -1 ? (document.getElementById('nlm-newcat')?.value || '').trim() : cats[i];
    if(!cat){ NLP.toast('Type a name for the new category.', 'warn'); return; }
    const t = txs().find(x => String(x.id) === String(st.open)); if(!t) return;
    const same = txs().filter(x => x !== t && norm(x.name) === norm(t.name) && needsYou(x));
    t.category = cat; same.forEach(x => { x.category = cat; });
    state.spendInsights = null;
    st.open = null; st.edit = null;
    save();
    NLP.toast(same.length ? `${same.length + 1} rows sorted as ${cat}` : `Sorted as ${cat}`);
    NLP.renderPage(PANEL);
  };
  NLM.chooseFirstNeed = function(){
    const t = txs().filter(needsYou).sort((a, b) => String(b.date).localeCompare(String(a.date)))[0]; if(!t) return;
    const st = ui(); st.tab = 'bank'; st.bNeed = true; st.chosen = String(t.id); st.open = String(t.id); NLP.renderPage(PANEL);
  };
  function emptyBank(){
    return `<div class="nlm-emptybank">
      <h2 class="nl-ct">Add a bank file to compare your plan with what really goes out.</h2>
      <p class="nl-cs">A CSV or TSV export from your bank, or rows copied from your bank's website. The file is read on this device and stays here.</p>
      <div class="nlm-edacts"><button type="button" class="nl-black" onclick="NLM.pickFile()">Choose a bank file</button></div>
      <div class="nl-field nlm-paste"><span class="lb">Or paste rows</span><textarea id="nlm-paste" rows="4" placeholder="2026-11-14   ICA Maxi   -842,50"></textarea><span></span></div>
      <div class="nlm-edacts">${NLP.pill('Read these rows', 'NLM.readPaste()')}</div></div>`;
  }
  function catBars(){
    const all = txs(), mons = [...new Set(all.map(t => String(t.date || '').slice(0, 7)).filter(k => /^\d{4}-\d{2}$/.test(k)))].sort();
    const last = mons[mons.length - 1]; if(!last) return '';
    const by = {}; all.forEach(t => { const a = Number(t.amount) || 0; if(a >= 0 || String(t.date || '').slice(0, 7) !== last) return; const c = String(t.category || 'Other').trim() || 'Other'; by[c] = (by[c] || 0) + Math.abs(a); });
    let cats = Object.entries(by).sort((a, b) => b[1] - a[1]);
    if(!cats.length) return '';
    if(cats.length > 7){ const rest = cats.slice(6).reduce((s, c) => s + c[1], 0); cats = cats.slice(0, 6).concat([['Everything else', rest]]); }
    const total = cats.reduce((s, c) => s + c[1], 0), mx = cats[0][1];
    const top = cats.filter(c => c[0] !== 'Everything else').slice(0, 2), share = Math.round(top.reduce((s, c) => s + c[1], 0) / total * 100);
    const title = top.length === 2 ? `${monLong(last)}: ${top[0][0]} and ${top[1][0]} are ${share}% of what went out.` : `${monLong(last)}: ${top[0][0]} is ${share}% of what went out.`;
    const bars = cats.map(c => `<div class="nlm-cb"><span class="nlm-cbn">${H(c[0])}</span><span class="nlm-cbt"><i style="width:${Math.max(1, c[1] / mx * 100).toFixed(1)}%"></i></span><span class="nlm-cbv">${H(money(c[1]))}</span></div>`).join('');
    return NLP.card(title, 'Spending by category in the latest month of your bank file.', bars);
  }
  function renderBank(){
    if(!txs().length) return emptyBank();
    const st = ui(), all = txs().slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const need = all.filter(needsYou).length;
    let list = all;
    if(st.bNeed) list = list.filter(needsYou);
    if(st.bCat) list = list.filter(t => String(t.category || 'Other') === st.bCat);
    if(st.bMon) list = list.filter(t => String(t.date || '').slice(0, 7) === st.bMon);
    NLM._bankCats = [...new Set(all.filter(t => !st.bMon || String(t.date || '').slice(0, 7) === st.bMon).map(t => String(t.category || 'Other')))].sort();
    NLM._bankMons = [...new Set(all.filter(t => !st.bCat || String(t.category || 'Other') === st.bCat).map(t => String(t.date || '').slice(0, 7)).filter(k => /^\d{4}-\d{2}$/.test(k)))].sort().reverse();
    let h = catBars();
    const chip = (on, label, fn) => `<button type="button" class="nl-chip${on ? ' on' : ''}" aria-pressed="${!!on}" onclick="${fn}">${H(label)}</button>`;
    h += `<div class="nl-chips">${need || st.bNeed ? chip(st.bNeed, st.bNeed ? `Needs you · ${need} ×` : `+ Needs you · ${need}`, "NLM.bankChip('need')") : ''}${chip(st.bCat, st.bCat ? `${st.bCat} ×` : '+ Category', "NLM.bankChip('cat')")}${chip(st.bMon, st.bMon ? `${monLabel(st.bMon)} ×` : '+ Month', "NLM.bankChip('mon')")}</div>`;
    if(st.bPick){
      const vals = st.bPick === 'cat' ? NLM._bankCats : NLM._bankMons;
      h += `<div class="nlm-pills nlm-pick">${vals.map((v, i) => `<button type="button" class="nl-gp" onclick="NLM.bankPick(${i})">${H(st.bPick === 'cat' ? v : monLabel(v))}</button>`).join('')}</div>`;
    }
    const limit = 100 * ((st.bShow || 0) + 1), shown = list.slice(0, limit);
    const fileWord = state.spendMeta && state.spendMeta.accountType === 'credit' ? 'Card file' : 'Bank file';
    h += `<div class="nl-tbl-wrap" id="nlm-bank"><table class="nl-tbl"><thead><tr><th></th><th>Bank row, in the bank's own words</th><th>Sorted into</th><th>Status</th><th class="r">Amount</th></tr></thead><tbody>`;
    const cats = categories(); NLM._editCats = cats;
    shown.forEach(t => {
      const id = String(t.id != null ? t.id : (t.date + t.name + t.amount)), a = Number(t.amount) || 0, nu = needsYou(t);
      const line = !nu && a < 0 ? planLineFor(t) : null;
      const badge = nu ? NLP.badge('Needs you', 'ruby') : a > 0 ? NLP.badge('Money in', 'steel') : line ? NLP.badge('Matches plan', 'green') : NLP.badge('Sorted', 'grey');
      const d = String(t.date || ''), day = d.slice(8, 10).replace(/^0/, '');
      const sub = `${H(d ? new Date(d + 'T12:00').toLocaleDateString('en-GB', { day:'numeric', month:'short', year:'numeric' }) : '')} · ${fileWord}${line ? ' · plan line ' + H(line.name) : ''}`;
      h += `<tr data-nl-row="${H(id)}"><td class="mk">${H(day)}</td><td><span class="nm nlm-bw">“${H(t.name || 'Transaction')}”</span><span class="sub">${sub}</span></td><td>${nu ? '<span class="sub nlm-m0">Not sure</span>' : H(t.category || '')}</td><td>${badge}</td><td class="r${a < 0 ? '' : ' nlm-pos'}">${H(money(a))}</td></tr>`;
      if(st.open === id){
        const same = all.filter(x => x !== t && norm(x.name) === norm(t.name) && needsYou(x)).length;
        h += `<tr class="nlm-ed"><td></td><td colspan="4"><div class="nlm-edbox"><div class="nl-field"><span class="lb">Sort into</span><div class="nlm-pills">${cats.map((c, i) => `<button type="button" class="nl-gp${norm(c) === norm(t.category) ? ' on' : ''}" onclick="NLM.setCat(${i})">${H(c)}</button>`).join('')}</div><span></span></div>
          <div class="nl-field"><span class="lb">Or a new category</span><input type="text" id="nlm-newcat" maxlength="40" placeholder="For example Cleaning tip"><span>${NLP.pill('Use it', 'NLM.setCat(-1)')}</span></div>
          <p class="nl-note">${same ? `${same} more row${same > 1 ? 's' : ''} with the same words will be sorted too. ` : ''}Bank rows are not part of Undo.</p><div class="nlm-edacts">${NLP.link('Cancel', 'NLM.close()')}</div></div></td></tr>`;
      }
    });
    if(!shown.length) h += `<tr><td></td><td colspan="4"><span class="sub">No rows match these filters.</span></td></tr>`;
    h += `</tbody></table></div>`;
    if(list.length > shown.length) h += `<p class="nlm-foot">${NLP.link(`Show ${Math.min(100, list.length - shown.length)} more of ${list.length - shown.length}`, 'NLM.bankMore()')}</p>`;
    return h;
  }

  // ── History tab ───────────────────────────────────────────────────────
  const timeLabel = at => { const d = new Date(at); return new Date().toDateString() === d.toDateString() ? 'Today ' + d.toLocaleTimeString('en-GB', { hour:'2-digit', minute:'2-digit' }) : d.toLocaleDateString('en-GB', { day:'numeric', month:'short' }); };
  NLM.histWho = function(w){ const st = ui(); st.hWho = st.hWho === w ? null : w; st.chosen = null; NLP.renderPage(PANEL); };
  function renderHistory(){
    const st = ui(), all = nlHistory();
    if(!all.length) return NLP.empty('No changes yet. Changes you make here, and changes Horizon prepares that you apply, are listed here.');
    const u = typeof window.nlUndoState === 'function' ? window.nlUndoState() : { ok:false, why:'' };
    const nH = all.filter(e => e.by !== 'You').length, nY = all.length - nH;
    const chip = (k, label) => `<button type="button" class="nl-chip${st.hWho === k ? ' on' : ''}" aria-pressed="${st.hWho === k}" onclick="NLM.histWho('${k}')">${H(st.hWho === k ? label + ' ×' : '+ ' + label)}</button>`;
    let h = `<div class="nl-chips">${nH ? chip('Horizon', `Prepared by Horizon · ${nH}`) : ''}${nY ? chip('You', `Made by you · ${nY}`) : ''}</div>`;
    h += `<div class="nl-tbl-wrap" id="nlm-hist"><table class="nl-tbl"><thead><tr><th></th><th>What changed</th><th>Who</th><th class="r">When</th></tr></thead><tbody>`;
    all.forEach((e, i) => {
      const by = e.by === 'You' ? 'You' : 'Horizon';
      if(st.hWho && st.hWho !== by) return;
      const more = e.items.length > 1 ? `<span class="sub">${e.items.slice(1).map(H).join('<br>')}</span>` : '';
      let sub = by === 'You' ? 'Changed by you' : 'Prepared by Horizon, applied by you';
      if(e.ask) sub += ` · from your message ${NLP.quote(String(e.ask).slice(0, 80))}`;
      let act = '';
      if(i === 0 && !e.undone) act = u.ok ? `<span class="nl-inrow">${NLP.link('Undo this change', 'nlUndo()')}</span>` : `<span class="sub">${H(u.why)}</span>`;
      h += `<tr data-nl-row="${H(e.id)}"><td class="mk">${i + 1}</td><td><span class="nm">${H(e.items[0] || '')}</span>${more}<span class="sub">${sub}</span>${act}</td><td>${NLP.badge(by, by === 'You' ? 'grey' : 'steel')}${e.undone ? ' ' + NLP.badge('Undone', 'grey') : ''}</td><td class="r nlm-when">${H(timeLabel(e.at))}</td></tr>`;
    });
    h += `</tbody></table></div><p class="nlm-foot nl-note">Nothing changes without your press, so every line here was approved by you.</p>`;
    return h;
  }

  // ── The page ──────────────────────────────────────────────────────────
  function render(host){
    const st = ui(), tab = st.tab || (st.tab = 'plan'), nb = txs().length;
    let actions = '';
    if(tab === 'plan') actions = `${monthChooser()}${NLP.pill(nb ? 'New bank file' : 'Add a bank file', 'NLM.pickFile()')}${NLP.pill('+ Add a line', 'NLM.addLine()')}`;
    if(tab === 'years') actions = NLP.pill('Change one year', 'NLM.askYear()');
    if(tab === 'bank' && nb) actions = NLP.pill('Load a new bank file', 'NLM.pickFile()', 'title="A new file replaces the rows you have now"');
    const body = tab === 'forecast' ? renderForecast() : tab === 'years' ? renderYears() : tab === 'bank' ? renderBank() : tab === 'history' ? renderHistory() : renderPlan();
    host.innerHTML = `<div class="nl-wrap">${NLP.head({ title:'Money', tabs:[{ key:tab, on:true }], actions, panel:PANEL })}${body}<input type="file" id="nlm-file" accept=".csv,.tsv,.txt,text/csv,text/plain" hidden onchange="NLM.fileChosen(this)"></div>`;
    const wrap = host.querySelector('.nl-tbl-wrap');
    if(tab === 'plan') NLP.rows(wrap, PANEL, id => { const g = NLM._groups[id], r = NLM._rows[id]; if(/^t:/.test(id)) NLM.toTrip(id); else if(g) NLM.group(id); else if(r && (r.kind === 'line' || r.kind === 'savings')) openRow(id); });
    if(tab === 'forecast'){
      NLP.rows(wrap, PANEL, id => NLM.goMonth(id));
      // A row pressed: the same month lights up in the two charts.
      const lit = st.chosen, light = () => { if(st.tab !== 'forecast' || st.chosen === lit) return; NLP.renderPage(PANEL); const r = document.querySelector(`#nlm-fc [data-nl-row="${st.chosen}"]`); if(r) r.focus({ preventScroll:true }); };
      ['click','keydown'].forEach(ev => wrap.addEventListener(ev, light));
    }
    if(tab === 'years') NLP.rows(host.querySelector('.nl-wrap') /* the timeline and the table */, PANEL, id => /^end:/.test(id) ? NLE.open(id.slice(4)) : openRow(id));
    if(tab === 'bank' && wrap) NLP.rows(wrap, PANEL, id => openRow(id));
    if(tab === 'history' && wrap) NLP.rows(wrap, PANEL, null);
  }
  NLM.toTrip = id => { const g = (NLM._groups || {})[id]; if(g) NLP.to('nl-plans', 'trips', g.trip || null); };

  // ── The side panel's Overview ──────────────────────────────────────────
  const door = (text, badge, link, why) => ({ text, badge, link, why });
  const plan0 = r => Number(r.amount) || 0;

  // A line's total over the calendar year of the month shown (each month as it really is).
  function yearLineTotals(y){
    const out = { e:{}, i:{}, sav:0, inc:0, cost:0 };
    for(let m = 0; m < 12; m++){
      let e; try { e = monthEntry(y, m); } catch(_){ e = null; } if(!e) continue;
      (e.expenseItems || []).forEach(x => { if(x.carryForward) return; const k = norm(x.fromTrip ? 'trip:' + x.id : x.name); out.e[k] = (out.e[k] || 0) + (Number(x.amount) || 0); out.cost += Number(x.amount) || 0; });
      (e.incomeItems || []).forEach(x => { if(x.carryForward) return; const k = norm(x.name); out.i[k] = (out.i[k] || 0) + (Number(x.amount) || 0); out.inc += Number(x.amount) || 0; });
      out.sav += Number(e.savings) || 0;
    }
    return out;
  }
  // Where a line's number comes from: this month, the year, and the bank's rows.
  function lineOverview(r, v){
    const groups = [], inPlan = (state.baseExpenses || []).some(x => norm(x.name) === norm(r.name)), Y = yearLineTotals(v.y), b = r.bank, s = r.status || {};
    if(r.kind === 'newsug') return { headline:`${H(r.name)} is a new line, waiting for you.`, graphic:`<p class="nl-say">Keep it or drop it in its row.</p>`, groups:[], button:null };
    if(isSug(r)) return { headline:`${H(r.name)} has a change waiting for you.`, graphic:NLP.receipt([['Now', r.amount], ['Would be', r.sugs[0].c.amount != null ? r.sugs[0].c.amount : 'Removed']]), groups:[], button:null };
    const yr = r.kind === 'savings' ? Y.sav : (r.list === 'income' ? Y.i : Y.e)[norm(r.name)] || 0, name = r.kind === 'savings' ? 'Saving each month' : r.name;
    let headline = r.kind === 'savings' ? 'Saved before the Fun Fund gets anything.' : r.list === 'income' ? `${H(r.name)}: ${H(money(r.amount))} comes in.` : `${H(r.name)}: ${H(money(r.amount))} a month.`;
    if(s.key === 'high' || s.key === 'low') headline = `${H(r.name)} runs about ${s.pct || ''}% ${s.key === 'high' ? 'higher' : 'lower'} at the bank than in your plan.`;
    const list = [[name, r.amount], [`In all of ${v.y}`, yr]]; if(b && b.found) list.push([`At the bank, ${rangeText(b.months)}`, roundTo(b.avg)]);
    groups.push({ title:'Where the number comes from', rows:[door(H(r.src.text) + '.', r.src.only ? { text:'This month only', kind:'steel' } : null, null, b && b.found ? `${quotes(b.names)}, ${b.count} bank row${b.count > 1 ? 's' : ''}` : txs().length && r.kind === 'line' ? 'Not seen in the bank file.' : '')] });
    if(b && b.found && b.byMonth && b.byMonth.length > 1){
      const mx = Math.max(1, plan0(r), ...b.byMonth.map(x => x.total));
      const bars = `<div class="nlm-mb" style="--plan:${Math.round(plan0(r) / mx * 100)}%">${b.byMonth.map(x => `<i style="height:${Math.max(4, Math.round(x.total / mx * 100))}%" data-tip="${H(monLong(x.key))}\nAt the bank: ${H(money(Math.round(x.total)))}\nYour plan: ${H(money(plan0(r)))}"></i>`).join('')}<s></s></div><div class="nlm-mbl">${b.byMonth.map(x => `<span>${H(monShort(x.key))}</span>`).join('')}</div>`;
      groups.push({ title:'At the bank, month by month', rows:[door(bars, null, { label:'See the bank rows', onclick:"NLM.tab('bank')" }, 'Dashed line: your plan.')] });
    }
    const more = [];
    if((s.key === 'high' || s.key === 'low') && r.list === 'expenses' && inPlan) more.push(NLP.link(`Change it to ${money(roundTo(b.avg))}`, `NLM.proposeBank('${NLX.js(r.name)}')`));
    if(window.NLT && NLT.addFor && inPlan && r.kind === 'line' && r.list === 'expenses') more.push(NLP.link(NLT.entry(), `NLT.addFor('${NLX.js('e:' + r.item.name)}')`));
    const le = r.kind === 'line' && window.NLE ? NLE.line(r) : null;
    if(r.kind === 'line' && window.NLE) more.push(NLP.link(le ? (r.list === 'income' ? 'Change when it stops' : 'Change when it ends') : r.list === 'income' ? 'Say when it stops' : 'Say when it ends', `NLM.open('${NLX.js(r.id)}')`));
    if(le && s.key !== 'high' && s.key !== 'low') headline = H(le.headline);
    const back = backHtml(r); if(back) more.push(back);
    return { headline, graphic:(le && r.list !== 'income' ? le.html + '<div style="height:12px"></div>' : '') + NLP.receipt(list) + (le && r.list === 'income' ? '<div style="height:12px"></div>' + le.html : '') + (more.length ? `<div class="nl-inrow" style="margin-top:12px">${more.join('')}</div>` : ''), groups, button:{ label:'Change this amount', onclick:`NLM.open('${NLX.js(r.id)}')` } };
  }
  function overviewPlan(){
    if(ui().open && document.getElementById('nlm-amt')) return editingOverview();
    const st = ui(), P = planModel(), { v, t } = P, id = st.chosen, mon = monLong(v.key), short = NLFX.model().shorts.length;
    if(id === 'costs'){
      const gs = P.groups.filter(x => x.id !== 'g:in' && !/^t:/.test(x.id)), sum = t.cost - t.trips, top = gs.slice().sort((a, b) => b.total - a.total)[0];
      return { headline:`Your costs are ${H(money(sum))} a month.`, graphic:NLP.receipt(gs.map(x => [x.name, x.total]).concat([['Together', sum]]), true) + (top ? `<p class="nl-say" style="margin-top:12px">${H(top.name)} is the biggest part.</p>` : ''), groups:[], button:{ label:'+ Add a line', onclick:'NLM.addLine()' } };
    }
    const g = (NLM._groups || {})[id], r = (NLM._rows || {})[id];
    if(g && !/^t:/.test(id)){
      const isIn = id === 'g:in', rows = g.rows.map(x => [x.name, x.amount]).concat([['Together', g.total]]);
      return { headline:isIn ? `${g.rows.length} incomes, after tax: ${H(money(g.total))}.` : `${H(g.name)}: ${H(money(g.total))} a month.`, graphic:NLP.receipt(rows, true), groups:[], button:{ label:'Change an amount', onclick:`NLM.openGroup('${NLX.js(id)}')` } };
    }
    const fixBtn = { label:'See ways to fix it', onclick:"NLP.today.go('short')" };
    if(g){
      const M = NLFX.model(), mine = M.cause && M.cause.key === v.key && M.cause.id === g.trip;
      return { headline:mine ? `This is what empties ${H(mon)}.` : `${H(g.name)} is paid from the Fun Fund.`, graphic:NLP.receipt(g.rows.map(x => [x.name.split(' · ').slice(1).join(' · ') || x.name, x.amount]).concat(g.rows.length > 1 ? [['Together', g.total]] : []), g.rows.length > 1), groups:[], button:mine ? fixBtn : { label:'Open the trip', onclick:`NLM.toTrip('${NLX.js(id)}')` } };
    }
    if(r && r.kind !== 'carry') return lineOverview(r, v);
    // The month's own sum.
    const rows = [['Comes in', t.inc], ['Costs', -(t.cost - t.trips)]]; if(t.trips) rows.push([P.trips.length > 1 ? 'Trips' : 'Trip', -t.trips]); rows.push(['Saving', -t.sav]);
    if(t.carry) rows.push([t.carry > 0 ? `Left over from ${monLong(t.carryFrom)}` : `${monLong(t.carryFrom)}’s gap`, t.carry]); rows.push(['Fun Fund at the end', t.end]);
    const groups = [], diffs = bankDiffs();
    if(diffs.length) groups.push({ title:'The bank says something else', rows:diffs.slice(0, 4).map(d => door(H(d.name), { text:d.status.text, kind:d.status.kind }, { label:`Change it to ${money(roundTo(d.bank.avg))}`, onclick:`NLM.proposeBank('${NLX.js(d.name)}')` })) });
    return { headline:t.end < 0 ? `${mon} ends ${H(money(-t.end))} short.` : t.left < 0 ? `${mon} uses ${H(money(-t.left))} of the Fun Fund.` : `${mon} leaves ${H(money(t.left))} for fun.`, graphic:NLP.receipt(rows, true), groups,
      button:t.end < 0 && short ? fixBtn : diffs.length ? { label:diffs.length > 1 ? `Prepare ${diffs.length} changes from the bank` : 'Prepare the bank’s amount', onclick:'NLM.proposeBank()' } : { label:'+ Add a line', onclick:'NLM.addLine()' } };
  }
  // Said in the panel for as long as the page is seen from a later month.
  function lookBox(){ const a = lookFrom(); return a ? `<p class="nlm-look">You are looking from <b>${H(monLabel(offKey(a)))}</b>, ${a === 12 ? 'a year' : a === 1 ? '1 month' : a + ' months'} from today. Looking changes nothing in your plan.</p>` : ''; }
  function ends12(info, bal){
    const put = NLFX.put(), lo = bal.indexOf(Math.min(...bal)), part = i => `<div class="nl-grp"${i ? ' style="margin-top:16px"' : ''}><h4>${H(`${i ? 'The last month' : 'The first month'}, ${monLabel(info[i].key)}`)}</h4>${NLP.receipt([['Fun Fund at the end', bal[i]], ['Savings', put[i]]].concat(i ? [['Lowest month', `${monLabel(info[lo].key)}, ${money(bal[lo])}`]] : []))}</div>`;
    return part(0) + part(11);
  }
  function overviewForecast(){
    const info = monthsInfo(), x = info.find(z => z.key === ui().chosen), bal = NLFX.bal();
    const first = monLong(offKey(0)), look = lookBox();
    if(!x){ const o = NLFX.panel(); if(look) o.graphic = look + ends12(info, bal) + `<div style="margin-top:14px">${o.graphic}</div>`; return o; }
    if(bal[x.i] < -0.5 || NLFX.picked()){ const o = NLFX.panel(); o.graphic = look + NLP.receipt([[`Fun Fund, end of ${monLong(x.key)}`, bal[x.i]], ['Savings so far', NLFX.put()[x.i]]]) + `<div style="margin-top:14px">${o.graphic}</div>`; return o; }
    const rows = [['Comes in', x.m.pureIncome], ['Costs and trips', -x.m.pureExpenses], ['Saving', -x.m.savings]], c = (x.carryIn ? Number(x.carryIn.amount) || 0 : 0) - (x.carry ? Number(x.carry.amount) || 0 : 0);
    if(c) rows.push([c > 0 ? 'Left over from the month before' : 'The gap from the month before', c]); rows.push(['Fun Fund at the end', x.bal]); const put = NLFX.put()[x.i];
    const n = NLFX.model().shorts.length;
    return { headline:`${look ? monLabel(x.key) : monLong(x.key)} ends above zero.`, graphic:look + NLP.receipt(rows, true) + `<p class="nl-say" style="margin-top:12px">Savings so far: ${H(money(put))}${savedSoFar() ? '' : `, put aside since ${H(look ? monLabel(offKey(0)) : first)}`}.</p>` + (n ? `<div class="nl-inrow" style="margin-top:12px">${NLP.link('See ways to fix the short months', `NLP.choose('${PANEL}','${NLFX.model().shorts[0].key}')`)}</div>` : ''), groups:[], button:{ label:`Open ${monLong(x.key)}’s lines`, onclick:`NLM.goMonth('${x.key}')` } };
  }
  function overviewYears(){
    if(ui().open && /^\d{4}$/.test(String(ui().open)) && document.getElementById('nlm-yamt-sav')) return yearEditOverview(+ui().open);
    if(String(ui().open || '').startsWith('m:') && document.getElementById('nlm-mamt-sav')) return monthEditOverview(String(ui().open).slice(2));
    const st = ui(), { rows, retireYear } = yearsModel();
    if(!rows.length) return { headline:'No years to show yet.', groups:[] };
    if(String(st.chosen || '').startsWith('m:')){
      const key = String(st.chosen).slice(2), x = cyMonths().find(z => z.key === key);
      if(x){ const mon = monLong(key), list = [['Comes in', x.inc], ['Costs', -x.cost]]; if(x.trips) list.push([x.tripNames.join(', '), -x.trips]); list.push(['Saving', -x.sav], ['Left for fun', x.left]);
        return { headline:x.left < 0 ? `${mon} spends ${H(money(-x.left))} more than comes in.` : `${mon} leaves ${H(money(x.left))} for fun.`, graphic:NLP.receipt(list, true), groups:[],
          button:{ label:`Open ${mon}’s lines`, onclick:`NLM.open('m:${key}')` }, links:[{ label:`Back to ${CY}`, short:'Back', onclick:`NLP.choose('${PANEL}','${CY}')` }] }; }
    }
    const eo = window.NLE && /^end:/.test(String(st.chosen || '')) ? NLE.overview(String(st.chosen)) : null; if(eo) return eo;
    const { runs } = yearRuns(), x = runs.find(z => z.id === String(st.chosen)) || runs[0], r = x.r, next = rows.find(z => z.year > CY);
    const list = [['Comes in', r.income], ['Costs', -r.expenses]]; if(r.trips) list.push(['Trips', -r.trips]); list.push(['Saving', -r.savings], ['Left for fun', r.net]);
    const after = runs.find(z => z.rows.length > 1 && z.r.net >= 0), a = v => H(money(roundTo(v)));
    // "Every year from then on" is only true when nothing changes later (the year you retire has its own line).
    const lastRun = z => runs.slice(runs.indexOf(z) + 1).every(q => Math.round(q.r.net) === Math.round(z.r.net));
    const headline = r.year === CY && r.net < 0 ? `${CY} spends ${a(-r.net)} more than comes in.` : x.rows.length > 1 ? lastRun(x) ? `After ${r.year - 1}, every year leaves about ${a(r.net)} for fun.` : `${x.name}: each year leaves about ${a(r.net)} for fun.` : r.year === retireYear ? `You retire in ${retireYear}, at ${r.age}.` : `${x.name} leaves about ${a(r.net)} for fun.`;
    const say = r.year === CY && after ? lastRun(after) ? `From ${after.r.year}, every year leaves about ${a(after.r.net)} for fun.` : `Then ${after.name}: about ${a(after.r.net)} each year for fun.` : r.year === retireYear ? 'After it, your retirement budget takes over.' : x.rows.length > 1 ? 'A year gets a line of its own only when you change something in it.' : yearSource(r).text + '.';
    const yr = r.year === CY ? (cyOpen() || !next ? CY : CY) : r.year;
    return { headline, graphic:NLP.receipt(list, true) + `<p class="nl-say" style="margin-top:12px">${say}</p>`, groups:[],
      button:r.year === CY ? { label:cyOpen() ? `Close ${CY}’s months` : `See ${CY} month by month`, onclick:`NLM.open('${CY}')` } : { label:`Change ${yr}`, onclick:`NLM.open('${yr}')` } };
  }
  function overviewBank(){
    const all = txs();
    if(!all.length) return { headline:'No bank file yet.', groups:[{ title:'What a bank file adds', rows:[door('Each plan line shows what the bank really took, in its own words.', { text:'Plan', kind:'grey' }), door('Lines that differ from the bank can be prepared as changes for you to apply.', { text:'Bank', kind:'steel' })] }], button:{ label:'Choose a bank file', onclick:'NLM.pickFile()' } };
    const st = ui(), need = all.filter(needsYou), debits = all.filter(t => (Number(t.amount) || 0) < 0);
    const sorted = debits.length - need.length, pct = debits.length ? Math.round(sorted / debits.length * 100) : 100;
    const graphic = `<div class="nlm-gl">Rows sorted into a category</div><div class="nlm-cap"><i style="width:${pct}%"></i></div><div class="nlm-gl">${sorted} of ${debits.length} spending rows</div>`;
    const diffs = bankDiffs(), groups = [];
    const t = st.chosen && all.find(x => String(x.id) === String(st.chosen));
    if(t){
      const line = planLineFor(t);
      groups.push({ title:'This row', rows:[door(NLP.quote(t.name || ''), needsYou(t) ? { text:'Needs you', kind:'ruby' } : { text:t.category || 'Sorted', kind:'green' }, { label:needsYou(t) ? 'Choose a category' : 'Change its category', onclick:`NLM.open(${JSON.stringify(String(t.id))})` }, line ? H(`Counts toward your plan line ${line.name}.`) : '')] });
    }
    if(diffs.length) groups.push({ title:'What the file tells your plan', rows:diffs.slice(0, 3).map(d => door(H(`${d.name} runs ${d.status.key === 'high' ? 'higher' : 'lower'} than planned`), { text:`${d.status.pct}% ${d.status.key === 'high' ? 'more' : 'less'}`, kind:d.status.kind }, { label:'Prepare this change', onclick:`NLM.proposeBank(${JSON.stringify(d.name)})` })) });
    const unseen = (state.baseExpenses || []).filter(l => !bankFor(l.name, 'expenses').found);
    if(unseen.length && !t) groups.push({ title:'Not seen in the file', rows:unseen.slice(0, 2).map(l => door(H(`${l.name} is not in this file`), { text:'Info', kind:'steel' }, null, 'Perhaps paid from another account.')) });
    const headline = need.length ? `${need.length} row${need.length > 1 ? 's need' : ' needs'} a category.${sorted ? ` The other ${sorted} ${sorted > 1 ? 'are' : 'is'} sorted.` : ''}` : diffs.length ? `${diffs.length} plan line${diffs.length > 1 ? 's differ' : ' differs'} from the bank.` : 'Every row is sorted, and the plan matches the bank.';
    const button = t && needsYou(t) ? { label:'Choose a category', onclick:`NLM.open(${JSON.stringify(String(t.id))})` } : need.length ? { label:'Sort the newest row', onclick:'NLM.chooseFirstNeed()' } : diffs.length ? { label:`Prepare ${diffs.length} change${diffs.length > 1 ? 's' : ''} from the bank`, onclick:'NLM.proposeBank()' } : { label:'Load a new bank file', onclick:'NLM.pickFile()' };
    return { headline, graphic, groups, button, links:[{ label:'Your file stays on this device', short:'On this device', onclick:"NLP.toast('The bank file is read and kept on this device only.')" }] };
  }
  function overviewHistory(){
    const st = ui(), all = nlHistory(), u = typeof window.nlUndoState === 'function' ? window.nlUndoState() : { ok:false, why:'' };
    if(!all.length) return { headline:'No changes yet.', groups:[{ title:'How changes arrive', rows:[door('You change a line yourself in This month or Years ahead.', { text:'You', kind:'grey' }), door('Or Horizon prepares a change and you press Apply.', { text:'Horizon', kind:'steel' })] }], button:{ label:'Open the plan', onclick:"NLM.tab('plan')" } };
    const nH = all.filter(e => e.by !== 'You').length, today = all.filter(e => new Date(e.at).toDateString() === new Date().toDateString()).length;
    const graphic = NLP.counts([{ value:all.length, label:'changes' }, { value:nH, label:'by Horizon' }, { value:today, label:'today', kind:today ? 'ok' : '' }]);
    const e = st.chosen && all.find(x => String(x.id) === String(st.chosen));
    const groups = [];
    if(e){
      groups.push({ title:'Chosen change', rows:e.items.map(t => door(H(t), e.undone ? { text:'Undone', kind:'grey' } : { text:'Saved', kind:'green' }))
        .concat(e.by !== 'You' ? [door('Prepared by Horizon from your message.', { text:'Horizon', kind:'steel' }, { label:'See the conversation', onclick:"nlFlip('chat')" }, e.ask ? NLP.quote(String(e.ask).slice(0, 120)) : '')] : []) });
    }
    groups.push({ title:'Effect', rows:[door('Next 12 months and Years ahead already show the latest plan.', null, { label:'See the next 12 months', onclick:"NLM.tab('forecast')" })] });
    const latest = all[0];
    const button = u.ok ? { label:'Undo the latest change', onclick:'nlUndo()' } : { label:'Undo the latest change', disabledWhy:latest.undone ? 'The latest change is already undone.' : u.why };
    return { headline:`${all.length} change${all.length > 1 ? 's' : ''} so far. ${nH} ${nH === 1 ? 'was' : 'were'} prepared by Horizon.`, graphic, groups, button };
  }
  function overview(){
    const tab = ui().tab || 'plan';
    const o = tab === 'forecast' ? overviewForecast() : tab === 'years' ? overviewYears() : tab === 'bank' ? overviewBank() : tab === 'history' ? overviewHistory() : overviewPlan();
    return o;
  }

  NLP.register({ panel:PANEL, section:'money', label:'Money', render, overview });

  NLP.css('nl-money-css', `
html.nl .nlm-wait { display:flex; gap:6px 12px; align-items:center; flex-wrap:wrap; margin:0 0 14px; padding:10px 14px; border-radius:10px; background:#FBF3E3; color:#6B4606; font-weight:400; } html.nl .nlm-wait .nl-gp { background:var(--nl-surface); }

#panel-nl-money { --nlm-cost:#C9CED8; --nlm-fun:#9FD2BF; --nlm-short:#E3A49C; --nlm-retire:#8A5A0A; }
#panel-nl-money .nlm-mon { display:inline-flex; align-items:center; gap:4px; }
#panel-nl-money .nlm-mon .nl-gp { padding:6px 10px; }
#panel-nl-money .nlm-mon .nl-gp:disabled { color:var(--nl-edge); cursor:default; background:var(--nl-pill); }
#panel-nl-money .nlm-mon-l { font:500 13px var(--nl-sans); white-space:nowrap; min-width:64px; text-align:center; font-variant-numeric:tabular-nums; }
#panel-nl-money .nl-head { flex-wrap:nowrap; }
#panel-nl-money .nlm-two { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:18px 36px; } @container (max-width:760px){ #panel-nl-money .nlm-two { grid-template-columns:minmax(0,1fr); } }
#panel-nl-money .nlm-from { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin:4px 0 18px; font-size:13.5px; } #panel-nl-money .nlm-from .lb { font-weight:500; margin-right:2px; }
#panel-nl-money .nlm-from .st { display:inline-flex; align-items:center; background:var(--nl-pill); border-radius:999px; } #panel-nl-money .nlm-from .st b { min-width:78px; text-align:center; font-weight:600; font-variant-numeric:tabular-nums; }
#panel-nl-money .nlm-from .st button { border:0; background:transparent; color:var(--nl-ink); width:34px; height:32px; border-radius:999px; font:500 16px var(--nl-sans); cursor:pointer; } #panel-nl-money .nlm-from .st button:hover:not(:disabled) { background:var(--nl-chosen); } #panel-nl-money .nlm-from .st button:disabled { color:#A9ADB8; cursor:default; }
#panel-nl-money .nlm-from .nl-black { padding:7px 15px; font-size:13px; margin-left:auto; }
html.nl.nl-phone #panel-nl-money .nlm-from .st button { width:44px; height:44px; } html.nl.nl-phone #panel-nl-money .nlm-from .nl-gp, html.nl.nl-phone #panel-nl-money .nlm-from .nl-black { min-height:44px; } html.nl.nl-phone #panel-nl-money .nlm-from .nl-black { margin-left:0; } html.nl.nl-phone #panel-nl-money .nlm-from:has([data-at=back]) [data-at=p0] { display:none; } html.nl.nl-phone #panel-nl-money .nlm-from .nl-gp { padding:7px 11px; }
html.nl .nl-side .nlm-look { background:var(--nl-chosen); border-radius:10px; padding:11px 13px; margin:0 0 14px; font-size:13.5px; line-height:1.5; } html.nl .nl-side .nlm-look b { font-weight:600; }
#panel-nl-money .nlm-sv { color:#48639A; font-weight:500; } #panel-nl-money #nlm-fc th.r + th.r, #panel-nl-money #nlm-fc td.r + td.r { padding-left:16px; }
html.nl.nl-phone #panel-nl-money #nlm-fc td[data-l]::before { content:attr(data-l) ' '; color:var(--nl-detail); font-weight:400; }
#panel-nl-money .nl-head .nl-tabs-row { flex:1 1 auto; }
#panel-nl-money .nlm-was { color:var(--nl-detail); font-size:13px; }
#panel-nl-money .nlm-savehint { margin:0 8px 0 0; }
#panel-nl-money .nlm-yed .nlm-ygrp { font:500 11.5px/1.4 var(--nl-sans); letter-spacing:.07em; text-transform:uppercase; color:var(--nl-quiet); margin:14px 0 2px; }
#panel-nl-money .nlm-yed .nlm-yline { display:grid; grid-template-columns:minmax(0,1fr) auto 190px auto; gap:8px 16px; align-items:center; padding:6px 0; border-bottom:1px solid var(--nl-line); max-width:960px; }
#panel-nl-money .nlm-yed .nlm-yscope button { padding:3px 10px; font-size:12.5px; }
#panel-nl-money .nlm-ytot { max-width:860px; }
#panel-nl-money .nlm-ybar, #panel-nl-money .nlm-ykey, #panel-nl-money .nlm-yrail { max-width:860px; }
#panel-nl-money table.nl-tbl tr.nlm-mrow td:nth-child(2) { padding-left:26px; }
#panel-nl-money .nlm-yhint { font-size:12.5px; color:var(--nl-detail); white-space:nowrap; }
#panel-nl-money .nlm-yhint.nlm-yrsum { font-size:14px; font-weight:600; color:var(--nl-ink); text-align:right; font-variant-numeric:tabular-nums; }
#panel-nl-money .nlm-ysum { display:grid; grid-template-columns:22px minmax(0,1fr) 140px 150px; gap:12px; align-items:baseline; padding:6px 0; border-bottom:1px solid var(--nl-line); font-variant-numeric:tabular-nums; }
#panel-nl-money .nlm-ysum.hd { font-size:12.5px; color:var(--nl-detail); padding-top:2px; }
#panel-nl-money .nlm-ysum .sg { color:var(--nl-quiet); text-align:center; }
#panel-nl-money .nlm-ysum .nm { font-weight:500; }
#panel-nl-money .nlm-ysum .r { text-align:right; white-space:nowrap; }
#panel-nl-money .nlm-ysum.tot { background:var(--nl-chosen); font-weight:600; border-radius:6px; padding-left:4px; padding-right:8px; }
#panel-nl-money .nlm-ysum.tot.neg { background:#FBE5E3; color:#8F2A22; }
#panel-nl-money .nlm-ybar { display:flex; height:12px; border-radius:4px; overflow:hidden; background:var(--nl-pill); margin:12px 0 5px; }
#panel-nl-money .nlm-ybar i { display:block; height:100%; }
#panel-nl-money .nlm-ybar .c, #panel-nl-money .nlm-ykey s.c { background:#9A9AA2; }
#panel-nl-money .nlm-ybar .s, #panel-nl-money .nlm-ykey s.s { background:var(--nl-accent); }
#panel-nl-money .nlm-ybar .f, #panel-nl-money .nlm-ykey s.f { background:#B9A77E; }
#panel-nl-money .nlm-ykey { display:flex; flex-wrap:wrap; gap:4px 16px; font-size:12.5px; color:var(--nl-detail); }
#panel-nl-money .nlm-ykey s { display:inline-block; width:9px; height:9px; border-radius:2px; margin-right:5px; vertical-align:-1px; text-decoration:none; }
#panel-nl-money .nlm-yrail { display:flex; gap:10px; align-items:baseline; margin:10px 0 4px; font-size:13.5px; }
@container (max-width:760px){ #panel-nl-money .nlm-ysum { grid-template-columns:18px minmax(0,1fr) 110px 120px; gap:8px; } }
@container (max-width:760px){ #panel-nl-money .nlm-yed .nlm-yline { grid-template-columns:minmax(0,1fr) auto; } #panel-nl-money .nlm-yed .nlm-yhint { grid-column:1 / -1; } #panel-nl-money .nlm-yed .nlm-yhint:empty { display:none; } #panel-nl-money .nlm-yed .nlm-yscope { grid-column:1 / -1; justify-self:start; } }
#panel-nl-money .nlm-yed .nlm-yline .nm { font-weight:500; overflow-wrap:anywhere; }
#panel-nl-money .nlm-yed .nlm-yline .nl-num-in { width:120px; }
#panel-nl-money table.nl-tbl .nlm-bk { color:var(--nl-quiet); width:1%; padding-left:18px; }
html.nl .nl-side .nlm-mb { position:relative; display:flex; gap:8px; align-items:flex-end; height:56px; border-bottom:1px solid var(--nl-edge); }
html.nl .nl-side .nlm-mb i { flex:1; background:var(--nl-accent); opacity:.8; border-radius:3px 3px 0 0; }
html.nl .nl-side .nlm-mb s { position:absolute; left:0; right:0; bottom:var(--plan); height:0; border-top:1px dashed #8A5A0A; }
html.nl .nl-side .nlm-mbl { display:flex; gap:8px; font-size:11.5px; color:var(--nl-detail); margin-top:3px; }
html.nl .nl-side .nlm-mbl span { flex:1; text-align:center; white-space:nowrap; }
#panel-nl-money table.nl-tbl td.r { width:1%; }
#panel-nl-money table.nl-tbl .sub .nl-q { font-size:13.5px; }
#panel-nl-money table.nl-tbl .nl-inrow .sub { margin:0; }
#panel-nl-money .nlm-top { margin:0 0 6px; } #panel-nl-money .nlm-bd { display:flex; gap:6px; flex-wrap:wrap; margin-top:3px; } #panel-nl-money .nlm-bk { font-size:13px; }
#panel-nl-money .nlm-ask { display:flex; align-items:center; gap:12px; flex-wrap:wrap; background:var(--nl-ground); border:1px solid var(--nl-line); border-radius:10px; padding:10px 14px; margin:0 0 14px; font-size:13.5px; } #panel-nl-money .nlm-ask .nl-note { margin:0; }
#panel-nl-money .nlm-foot { margin:10px 0 0; }
#panel-nl-money .nlm-pos { color:#1F4D3B; }
#panel-nl-money .nlm-m0 { margin:0; }
#panel-nl-money .nlm-when { color:var(--nl-detail); font-size:13px; }
#panel-nl-money tr.nlm-ed > td { background:var(--nl-ground); border-bottom:1px solid var(--nl-line); padding-top:4px; padding-bottom:12px; }
#panel-nl-money .nlm-edbox { max-width:720px; }
#panel-nl-money .nlm-endm { display:none; margin-top:4px; } #panel-nl-money table.nl-tbl .nlm-end { width:1%; white-space:nowrap; }
html.nl.nl-phone #panel-nl-money .nlm-endm { display:block; } html.nl.nl-phone #panel-nl-money .nlm-end { display:none; }
html.nl.nl-phone #panel-nl-money .nlm-edbox .nl-field > .nlm-pills, html.nl.nl-phone #panel-nl-money .nlm-edbox .nl-field > .nle-when { grid-column:1 / -1; }
html.nl .nl-side .nlm-pills { display:flex; flex-wrap:wrap; gap:6px; margin:2px 0 8px; }
#panel-nl-money .nlm-edbox.nlm-yed { max-width:960px; }
#panel-nl-money .nlm-edbox .nl-field { grid-template-columns:150px minmax(0,1fr) auto; }
#panel-nl-money .nlm-edbox .nl-note { margin:8px 0 0; }
#panel-nl-money .nlm-edbox input.nl-num-in { width:130px; border-bottom:1px solid var(--nl-edge); text-align:right; }
#panel-nl-money .nlm-edbox input.nl-num-in:focus { border-bottom-color:var(--nl-accent); }
#panel-nl-money .nlm-amtw { white-space:nowrap; }
#panel-nl-money .nlm-edbox input#nlm-name, #panel-nl-money .nlm-edbox input#nlm-newcat { border-bottom:1px solid var(--nl-edge); max-width:320px; }
#panel-nl-money .nlm-pills { display:flex; flex-wrap:wrap; gap:6px; min-width:0; }
#panel-nl-money .nlm-pick { margin:-2px 0 10px; }
#panel-nl-money .nlm-edacts { display:flex; align-items:center; gap:16px; margin-top:10px; flex-wrap:wrap; }
#panel-nl-money .nlm-cur { color:var(--nl-detail); font-size:13px; }
#panel-nl-money .nlm-runs { color:var(--nl-detail); }
#panel-nl-money .nlm-cb { display:grid; grid-template-columns:minmax(90px,160px) minmax(0,1fr) auto; gap:12px; align-items:center; padding:3px 0; font-size:13px; }
#panel-nl-money .nlm-cbn { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
#panel-nl-money .nlm-cbt { height:10px; background:var(--nl-pill); border-radius:3px; overflow:hidden; }
#panel-nl-money .nlm-cbt i { display:block; height:100%; background:var(--nl-accent); opacity:.8; }
#panel-nl-money .nlm-cbv { text-align:right; font-variant-numeric:tabular-nums; white-space:nowrap; min-width:80px; }
#panel-nl-money .nlm-emptybank { max-width:760px; margin:0 auto; padding:18px 0; }
#panel-nl-money .nlm-emptybank .nl-cs { font-size:13.5px; margin:6px 0 4px; }
#panel-nl-money .nlm-paste { margin-top:18px; align-items:start; }
#panel-nl-money .nlm-paste textarea { border:0; border-bottom:1px solid var(--nl-edge); font:13px/1.5 ui-monospace,Menlo,monospace; resize:vertical; min-height:72px; }
html.nl .nl-side .nlm-gl { font-size:12.5px; color:var(--nl-detail); margin:0 0 6px; }
html.nl .nl-side .nlm-gl + .nl-minibars + .nl-mbl, html.nl .nl-side .nlm-cap + .nlm-gl { margin-top:4px; }
html.nl .nl-side .nlm-cap { height:8px; background:var(--nl-pill); border-radius:999px; overflow:hidden; margin-bottom:4px; }
html.nl .nl-side .nlm-cap i { display:block; height:100%; background:var(--nl-accent); }
`);
})();
