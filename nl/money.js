/* ══ NEW LOOK (L+S) · Money plan ═══════════════════════════════════════════
   One page, five tabs: Plan · Forecast · Years ahead · Bank files · History.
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
  const curSym = () => (typeof CURRENCY_SYMBOLS !== 'undefined' && CURRENCY_SYMBOLS[state.currency]) || state.currency || 'kr';
  const toShown = v => Math.round((Number(v) || 0) * rateNow());
  const fromShown = v => Math.round(parseMoney(v) / rateNow());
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
      const hit = chain.find(e => e.key === key);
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
  function bankMonths(){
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
  function bankFor(name, list){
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
        if(!b || Math.round(b.amount) !== Math.round(item.amount)) return { only:true, text:`Changed for ${monLabel(v.key)} only` };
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
        rows.push({ id:(list === 'expenses' ? 'e:' : 'i:') + norm(it.name), kind:'line', list, name:it.name, amount:Number(it.amount) || 0, type:it.type === 'fixed' ? 'Fixed' : 'Variable',
          item:it, bank:b, src:s, status:bankStatus(Number(it.amount) || 0, b), sugs:sugFor(list, it.name, v.y, v.m) });
      });
    });
    // Savings target
    const savSugs = pendingList().filter(x => x.c.kind === 'set_savings' && scopeHits(x.c, 'savings', v.y, v.m));
    const savSrc = ov && ov.savings != null ? { only:Math.round(ov.savings) !== Math.round(base.savings), text:`Set for ${monLabel(v.key)} only` }
      : (base.source.savings != null ? { only:false, text:`From your ${base.source.savings} plan` } : { only:false, text:'From your plan' });
    rows.push({ id:'sav', kind:'savings', list:'savings', name:'Savings target', amount:e.savings, type:'Fixed', src:savSrc, sugs:savSugs });
    // Suggested new lines
    pendingList().filter(x => x.c.kind === 'add_line' && scopeHits(x.c, x.c.list, v.y, v.m)).forEach(x => {
      rows.push({ id:'new:' + x.idx, kind:'newsug', list:x.c.list, name:x.c.name, amount:x.c.amount, type:x.c.type === 'fixed' ? 'Fixed' : 'Variable', sugs:[x] });
    });
    return { v, e, rows };
  }
  const isSug = r => r.sugs && r.sugs.length;
  function filterRows(rows){
    const f = ui().filt || 'expenses';
    if(f === 'suggested') return rows.filter(isSug);
    if(f === 'savings') return rows.filter(r => r.list === 'savings');
    return rows.filter(r => r.list === f);
  }

  function badgeFor(r){
    if(isSug(r)) return NLP.badge('Suggested', 'amber');
    if(r.kind === 'carry') return NLP.badge(`${monShort(viewMonth().key)} only`, r.list === 'expenses' ? 'ruby' : 'green');
    if(r.kind === 'trip') return NLP.badge('Trip', 'steel');
    if(r.src && r.src.only) return NLP.badge('This month only', 'steel');
    if(r.kind === 'savings') return NLP.badge('Plan', 'grey');
    return NLP.badge(r.status.text, r.status.kind);
  }
  function detailFor(r){
    const v = viewMonth();
    if(r.kind === 'carry'){
      const from = r.item.fromKey ? monLong(r.item.fromKey) : 'last month';
      return r.list === 'expenses' ? `${from} spent more than it had, so the gap moves into ${monLong(v.key)}. Only affects ${monLong(v.key)}.`
        : `Money left over from ${from}. Only affects ${monLong(v.key)}.`;
    }
    if(r.kind === 'trip') return `From your trips in Plans. Change it there.`;
    if(r.kind === 'savings') return r.src.text + '.';
    if(r.kind === 'newsug') return 'A new line.';
    const b = r.bank;
    if(b && b.found) return `${quotes(b.names)}, about ${H(money(roundTo(b.avg)))} a month, ${H(rangeText(b.months))}`;
    return H(r.src.text) + (txs().length ? ', not seen in the bank file' : '');
  }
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
  function yearCell(r, Y){
    if(r.kind === 'carry') return '';
    if(r.kind === 'savings') return money(Y.sav);
    if(r.kind === 'trip') return money(Y.e[norm('trip:' + r.item.id)] || 0);
    if(r.kind !== 'line') return '';
    return money((r.list === 'income' ? Y.i : Y.e)[norm(r.name)] || 0);
  }
  // The month's sum at the foot of the Plan table: what comes in, minus costs and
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
  function monthRail(t, v){
    const pc = x => t.inc > 0 ? Math.round(x / t.inc * 100) : 0;
    if(!(t.inc > 0)) return { kind:'ruby', badge:'No income', text:`Nothing comes in in ${monLong(v.key)}.` };
    // A month is short when its Fun Fund ENDS below zero (as on Forecast and Today).
    // Spending more than comes in, with the Fun Fund covering it, is not short.
    if(t.left < 0 && t.end >= 0) return { kind:'amber', badge:'Uses the Fun Fund', text:`Costs and saving are ${money(-t.left)} more than what comes in this month${t.trips ? ` (the trips cost ${money(t.trips)})` : ''}. The Fun Fund covers it and ends ${monLong(v.key)} at ${money(t.end)}.` };
    if(t.left < 0) return { kind:'ruby', badge:'Short', text:`Costs and saving are ${money(-t.left)} more than what comes in this month.${t.trips ? ` The trips this month cost ${money(t.trips)}.` : ''}` };
    if(t.end < 0) return { kind:'ruby', badge:'Short this month', text:`The month leaves ${money(t.left)} for fun, but ${t.carryFrom ? monLong(t.carryFrom) + '’s gap' : 'a gap'} of ${money(-t.carry)} uses it all: ${monLong(v.key)} ends at ${money(t.end)}.` };
    if(pc(t.left) < 5) return { kind:'amber', badge:'Tight', text:`Only ${money(t.left)} is left for fun this month: ${pc(t.left)}% of what comes in.` };
    return { kind:'green', badge:'OK', text:`${money(t.left)} is left for fun this month: ${pc(t.left)}% of what comes in.` };
  }
  function monthSumRows(v, span){
    const t = monthSum(v), Y = yearLineTotals(v.y), extra = span - 5;   // span = all columns but the first
    const pad = extra > 0 ? '<td></td>'.repeat(extra) : '';
    const row = (cls, sign, name, sub, badge, m, y) => `<tr class="nlm-sumr ${cls}"><td class="mk nlm-sg">${sign}</td><td><span class="nm">${H(name)}</span>${sub ? `<span class="sub">${H(sub)}</span>` : ''}</td><td></td><td>${badge || ''}</td><td class="r">${m == null ? '' : H(money(m))}</td><td class="r nlm-yrc${y != null && y >= 0 ? ' ok' : ''}">${y == null ? '' : H(money(y))}</td>${pad}</tr>`;
    const pct = x => t.inc > 0 ? Math.round(x / t.inc * 100) : 0;
    let h = row('first', '', 'Comes in', 'Your income lines', '', t.inc, Y.inc);
    h += row('', '−', 'Costs', t.trips ? `Your cost lines, with ${money(t.trips)} of trips` : 'Your cost lines', '', t.cost, Y.cost);
    h += row('', '−', 'Saving', 'Savings target', '', t.sav, Y.sav);
    h += row('tot' + (t.left < 0 ? ' neg' : ''), '=', 'Left for the Fun Fund', `${String(pct(t.left)).replace('-', '−')}% of what comes in`, t.left < 0 ? (t.end >= 0 ? NLP.badge('Uses the Fun Fund', 'amber') : NLP.badge('Short', 'ruby')) : '', t.left, Y.inc - Y.cost - Y.sav);
    if(t.carry){
      h += row('', t.carry < 0 ? '−' : '+', t.carry < 0 ? `Carried over from ${monLong(t.carryFrom)}` : `Left over from ${monLong(t.carryFrom)}`, t.carry < 0 ? `${monLong(t.carryFrom)} spent more than it had` : '', t.carry < 0 ? NLP.badge('Short', 'ruby') : '', Math.abs(t.carry), null);
      h += row('tot' + (t.end < 0 ? ' neg' : ''), '=', `Fun Fund at the end of ${monLong(v.key)}`, '', t.end < 0 ? NLP.badge('Short', 'ruby') : '', t.end, null);
    }
    h += `<tr class="nlm-sumbar"><td></td><td colspan="${span}">${sumBar(t.inc, t.cost, t.sav, t.left)}${railHtml(monthRail(t, v))}</td></tr>`;
    return h;
  }
  function amountCell(r){
    const s = isSug(r) ? r.sugs[0].c : null;
    if(s && s.kind === 'remove_line') return `<span class="nl-was">${H(money(r.amount))}</span>Removed`;
    if(s && s.kind !== 'add_line' && s.amount != null) return `<span class="nl-was">${H(money(r.amount))}</span>${H(money(s.amount))}`;
    return H(money(r.amount));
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
    if(w === 'plan') return 'Changes every month that follows your plan. Months and years with their own changes keep them.';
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
    if(!Array.isArray(ov[field])) ov[field] = clone(getEffective(v.y, v.m)[LISTF[field].eff] || []);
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
  NLM.set = function(k, val){ const st = ui(); st.edit = st.edit || {}; st.edit[k] = val; redrawKeepTyped(); };
  NLM.close = function(){ const st = ui(); st.open = String(st.open || '').startsWith('m:') ? String(CY) : null; st.edit = null; NLP.renderPage(PANEL); };
  // While an amount is typed: the side panel's button and preview follow it.
  let typingT = null;
  NLM.typing = function(){
    const b = document.querySelector('#nl-side .nl-black'), lab = editLabel();
    if(b && lab) b.textContent = lab;
    clearTimeout(typingT); typingT = setTimeout(() => NLP.refreshPanel(), 500);
  };
  function editAmount(){ const el = document.getElementById('nlm-amt'); const raw = el ? el.value.trim() : ''; return raw !== '' && /\d/.test(raw) && parseNum(raw) >= 0 ? fromShown(raw) : null; }
  function editLabel(){
    const st = ui(); if(!st.open) return null;
    const a = editAmount();
    if(st.open === 'add') return a != null ? `Add ${money(a)} a month` : 'Add this line';
    const r = (NLM._rows || {})[st.open]; if(!r) return null;
    return a != null ? `Save ${money(a)} a month` : `Save ${r.name}`;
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
    const k = backKey(r), b = k && window.NLX && NLX.beforeOf ? NLX.beforeOf(k) : null;
    return b ? `<span class="nl-inrow"><span class="nlm-was">Before your change: ${H(b.text)}</span>${NLP.link(b.linkText, `NLX.backTo('${k}')`)}</span>` : '';
  }
  function editingOverview(){
    const st = ui(), v = viewMonth(), ed = st.edit || {}, a = editAmount();
    const isAdd = st.open === 'add', r = isAdd ? null : (NLM._rows || {})[st.open];
    const name = isAdd ? 'the new line' : (r ? r.name : 'this line');
    const groups = [];
    let headline = isAdd ? 'A new line for your plan.' : `Change ${name}.`, graphic = '';
    // What it would do, worked out on a copy (only for a change to the plan itself).
    if(a != null && ed.where === 'plan' && window.NLXE && NLXE.preview && (isAdd || (r && Math.round(a) !== Math.round(r.amount)))){
      const field = isAdd ? (ed.list || (st.filt === 'income' ? 'income' : 'expenses')) : r.list;
      const nmEl = document.getElementById('nlm-name'), newName = isAdd ? (nmEl ? nmEl.value.trim() : '') || 'New line' : r.name;
      const mut = s => {
        if(field === 'savings'){ s.baseSavings = a; return; }
        const arr = field === 'income' ? (s.baseIncome || (s.baseIncome = [])) : (s.baseExpenses || (s.baseExpenses = []));
        const it = arr.find(x => norm(x.name) === norm(newName));
        if(it) it.amount = a; else arr.push({ id:'preview', name:newName, amount:a, type:'variable' });
      };
      const pv = NLXE.preview(mut, [field === 'savings' ? 'baseSavings' : field === 'income' ? 'baseIncome' : 'baseExpenses']);
      if(pv){ headline = pv.headline; graphic = pv.graphic; pv.groups.forEach(g => groups.push({ title:g.title, rows:g.rows })); }
    } else if(a != null && ed.where !== 'plan'){
      groups.push({ title:'Where', rows:[door(H(whereNote(ed.where, v)))] });
    }
    const k = backKey(r), b = k && window.NLX && NLX.beforeOf ? NLX.beforeOf(k) : null;
    if(b) groups.push({ title:'Before your change', rows:[door(H(`${b.label}: ${b.text}`), null, { label:b.linkText, onclick:`NLX.backTo('${k}')` })] });
    return { headline, graphic, groups, button:{ label:editLabel() || 'Save', onclick:'NLM.saveLine()' }, links:[{ label:'Cancel', short:'Cancel', onclick:'NLM.close()' }] };
  }
  NLM.editingOverview = () => editingOverview();
  function openRow(id){
    const st = ui();
    if(st.open === id){ st.open = String(id).startsWith('m:') ? String(CY) : null; st.edit = null; }
    else { st.open = id; st.edit = null; }
    NLP.renderPage(PANEL);
    setTimeout(() => { const i = document.getElementById(id === 'add' ? 'nlm-name' : 'nlm-amt'); if(i){ i.focus(); i.select && i.select(); } }, 0);
  }
  NLM.open = openRow;
  NLM.addLine = function(){ const st = ui(); st.tab = 'plan'; if((st.filt || 'expenses') === 'savings' || st.filt === 'suggested') st.filt = 'expenses'; st.chosen = null; openRow('add'); };

  function editorHtml(r, v){
    const st = ui(), ed = st.edit || (st.edit = {});
    const isAdd = r === 'add';
    const field = isAdd ? (ed.list || (ui().filt === 'income' ? 'income' : 'expenses')) : r.list;
    if(ed.where == null) ed.where = isAdd ? 'plan' : defaultWhere(r, v);
    if(ed.type == null) ed.type = isAdd ? 'variable' : (r.type === 'Fixed' ? 'fixed' : 'variable');
    const pills = (key, opts) => `<div class="nlm-pills">${opts.map(o => `<button type="button" class="nl-gp${ed[key] === o[0] ? ' on' : ''}" aria-pressed="${ed[key] === o[0]}" onclick="NLM.set('${key}','${o[0]}')">${H(o[1])}</button>`).join('')}</div>`;
    const amt = isAdd ? '' : toShown(r.amount);
    const nm = isAdd ? 'the new line' : r.name;
    let h = `<tr class="nlm-ed"><td></td><td colspan="${txs().length ? 6 : 5}"><div class="nlm-edbox">`;
    if(isAdd){
      h += `<div class="nl-field"><span class="lb">Name</span><input type="text" id="nlm-name" placeholder="For example Gym" maxlength="60"><span></span></div>`;
      h += `<div class="nl-field"><span class="lb">Kind</span>${pills('list', [['expenses','Expense'],['income','Income']])}<span></span></div>`;
    }
    h += `<div class="nl-field"><span class="lb">Amount each month</span><span class="nlm-amtw"><input type="text" inputmode="decimal" id="nlm-amt" class="nl-num-in" value="${H(amt)}" aria-label="Amount each month" oninput="NLM.typing()" onkeydown="if(event.key==='Enter'){event.preventDefault();NLM.saveLine();}"> <span class="nlm-cur">${H(curSym())}</span></span><span></span></div>`;
    if(r === 'add' || r.kind !== 'savings') h += `<div class="nl-field"><span class="lb">Type</span>${pills('type', [['fixed','Fixed'],['variable','Variable']])}<span></span></div>`;
    h += `<div class="nl-field"><span class="lb">Where</span>${pills('where', [['plan', whereLabel('plan', v)], ['month', whereLabel('month', v)], ['year', whereLabel('year', v)]])}<span></span></div>`;
    h += `<p class="nl-note">${H(whereNote(ed.where, v))}</p>`;
    h += `<div class="nlm-edacts"><span class="nl-note nlm-savehint">${H(isAdd ? 'Add it' : 'Save it')} with the black button at the bottom of the side panel, or press Enter.</span>`;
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
    const amount = fromShown(raw);
    if(st.open === 'add'){
      const nameEl = document.getElementById('nlm-name'), name = nameEl ? nameEl.value.trim() : '';
      if(!name){ NLP.toast('Give the new line a name.', 'warn'); nameEl && nameEl.focus(); return; }
      const field = ed.list || (st.filt === 'income' ? 'income' : 'expenses');
      const exists = (getEffective(v.y, v.m)[LISTF[field].eff] || []).some(x => norm(x.name) === norm(name));
      if(exists){ NLP.toast(`There is already a line called ${name}.`, 'warn'); return; }
      const ok = NLP.record(`${name}: new ${field === 'income' ? 'income' : 'line'}, ${money(amount)} a month · ${whereShort(ed.where, v)}`, s => {
        if(ed.where === 'year'){ yearApply(v, { field, name, to:amount, type:ed.type === 'fixed' ? 'fixed' : 'variable' }); return; }
        writable(s, field, ed.where, v).push({ id:genId(), name, amount, type:ed.type === 'fixed' ? 'fixed' : 'variable' });
      });
      if(ok !== false){ st.open = null; st.edit = null; st.filt = field; st.chosen = (field === 'expenses' ? 'e:' : 'i:') + norm(name); NLP.renderPage(PANEL); }
      return;
    }
    const r0 = (NLM._rows || {})[st.open]; if(!r0) return;
    // The box shows a rounded amount in the chosen currency. Left untouched, the
    // stored amount must stay exactly as it was (4 415 kr must not become 4 418).
    const amountKept = parseMoney(raw) === toShown(r0.amount) ? (Number(r0.amount) || 0) : amount;
    return saveLineAs(st, v, ed, r0, amountKept);
  };
  function saveLineAs(st, v, ed, r, amount){
    if(r.kind === 'savings'){
      const ok = NLP.record(`Savings target: ${money(r.amount)} → ${money(amount)} a month · ${whereShort(ed.where, v)}`, s => writeSavings(s, ed.where, v, amount));
      if(ok !== false){ st.open = null; st.edit = null; NLP.renderPage(PANEL); }
      return;
    }
    const type = ed.type === 'fixed' ? 'fixed' : 'variable';
    const typeChanged = type !== (r.type === 'Fixed' ? 'fixed' : 'variable');
    const label = `${r.name}: ${money(r.amount)} → ${money(amount)} a month${typeChanged ? ', ' + type : ''} · ${whereShort(ed.where, v)}`;
    const ok = NLP.record(label, s => {
      if(ed.where === 'year'){ yearApply(v, { field:r.list, name:r.name, to:amount, type, setType:true }); return; }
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
    const ok = NLP.record(`${r.name}: removed (was ${money(r.amount)} a month) · ${whereShort(where, v)}`, s => {
      if(where === 'year'){ yearApply(v, { field:r.list, name:r.name, to:null }); return; }
      const arr = writable(s, r.list, where, v);
      const i = arr.findIndex(x => norm(x.name) === norm(r.name));
      if(i < 0) throw new Error(`${r.name} is not in ${whereShort(where, v)}`);
      arr.splice(i, 1);
    });
    if(ok !== false){ st.open = null; st.edit = null; st.chosen = null; NLP.renderPage(PANEL); }
  };
  NLM.month = function(step){ const st = ui(); st.ym = Math.max(MIN_OFF, Math.min(MAX_OFF, (st.ym || 0) + step)); st.chosen = null; st.open = null; st.edit = null; NLP.renderPage(PANEL); };
  NLM.filt = function(f){ const st = ui(); st.filt = (st.filt || 'expenses') === f && f === 'suggested' ? 'expenses' : f; st.chosen = null; st.open = null; st.edit = null; NLP.renderPage(PANEL); };
  NLM.goMonth = function(key){
    const p = parseKey(key); if(!p) return;
    const st = ui(); st.ym = (p.y - CY) * 12 + (p.m - CM); st.tab = 'plan'; st.chosen = null; st.open = null; st.edit = null;
    NLP.renderPage(PANEL);
  };
  NLM.tab = function(t){ NLP.tab(PANEL, t); };

  // ── Lines where the bank file differs from the plan (for proposals) ──
  function bankDiffs(){
    if(!txs().length) return [];
    const out = [];
    (state.baseExpenses || []).forEach(it => {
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

  // ── Plan tab ──────────────────────────────────────────────────────────
  function renderPlan(){
    const st = ui(), { v, rows } = planRows();
    NLM._rows = {}; rows.forEach(r => { NLM._rows[r.id] = r; });
    if(st.filt === 'suggested' && !rows.some(isSug)) st.filt = 'expenses';
    const shown = filterRows(rows);
    const f = st.filt || 'expenses';
    const n = k => rows.filter(r => r.list === k && r.kind === 'line').length;
    const sugN = rows.filter(isSug).length;
    const chip = (key, label) => `<button type="button" class="nl-chip${f === key ? ' on' : ''}" aria-pressed="${f === key}" onclick="NLM.filt('${key}')">${H(label)}</button>`;
    const hasBank = txs().length > 0, span = hasBank ? 6 : 5;
    const yearOf = yearLineTotals(v.y);
    let h = `<div class="nlm-chiprow"><div class="nl-chips">${chip('expenses', `Expenses · ${n('expenses')}`)}${chip('income', `Income · ${n('income')}`)}${chip('savings', 'Savings')}${sugN ? chip('suggested', f === 'suggested' ? `Suggested · ${sugN} ×` : `+ Suggested · ${sugN}`) : ''}</div><span class="nlm-narrow">${monthChooser()}</span></div>`;
    h += `<div class="nl-tbl-wrap" id="nlm-plan"><table class="nl-tbl nlm-plan"><thead><tr><th></th><th>Line and where the number comes from</th><th class="nlm-type">Type</th><th class="nlm-st">Status</th><th class="r">Each month</th><th class="r nlm-yrc">In ${v.y}</th>${hasBank ? '<th class="r nlm-bk">Bank shows</th>' : ''}</tr></thead><tbody>`;
    let i = 0;
    shown.forEach(r => {
      const s = isSug(r) ? r.sugs[0] : null;
      const mk = r.kind === 'carry' || r.kind === 'trip' ? '·' : String(++i);
      let sub = `<span class="sub">${detailFor(r)}</span>`;
      if(s) sub += `<span class="sub">${H(s.c.why ? s.c.why : '')}${s.c.why ? ' ' : ''}${H(whereWords(s.c))}</span>${sugLinks(s)}`;
      if(r.kind === 'trip') sub += `<span class="nl-inrow">${NLP.link('Open trips in Plans', "NLP.go('nl-plans')")}</span>`;
      if(!s && st.open !== r.id) sub += backHtml(r);
      h += `<tr data-nl-row="${H(r.id)}" class="${s ? 'sug' : ''}"><td class="mk">${mk}</td><td><span class="nm">${H(r.name)}</span>${sub}</td><td class="nlm-type">${H(r.kind === 'carry' || r.kind === 'trip' ? '' : (r.kind === 'savings' ? '' : r.type))}</td><td>${badgeFor(r)}</td><td class="r">${amountCell(r)}</td><td class="r nlm-yrc">${H(yearCell(r, yearOf))}</td>${hasBank ? `<td class="r nlm-bk">${r.kind === 'line' && r.bank && r.bank.found ? H(money(Math.round(r.bank.avg))) : ''}</td>` : ''}</tr>`;
      if(st.open === r.id && (r.kind === 'line' || r.kind === 'savings')) h += editorHtml(r, v);
    });
    if(st.open === 'add') h += editorHtml('add', v);
    if(!shown.length && st.open !== 'add') h += `<tr><td></td><td colspan="${span}"><span class="sub">No ${f === 'suggested' ? 'suggested' : f === 'expenses' ? 'expense' : f} lines in ${H(monLabel(v.key))}.</span></td></tr>`;
    h += monthSumRows(v, span);
    h += `</tbody></table></div>`;
    if(f !== 'savings' && f !== 'suggested' && st.open !== 'add') h += `<p class="nlm-foot">${NLP.link(f === 'income' ? '+ Add an income line' : '+ Add a line', 'NLM.addLine()')}</p>`;
    return h;
  }
  function monthChooser(){
    const v = viewMonth();
    const prevDis = v.off <= MIN_OFF, nextDis = v.off >= MAX_OFF;
    return `<span class="nlm-mon"><button type="button" class="nl-gp" onclick="NLM.month(-1)" ${prevDis ? 'disabled title="The plan starts last month"' : ''} aria-label="Previous month">‹</button><span class="nlm-mon-l">${H(monLabel(v.key))}</span><button type="button" class="nl-gp" onclick="NLM.month(1)" ${nextDis ? 'disabled title="The chooser goes 3 years ahead"' : ''} aria-label="Next month">›</button></span>`;
  }

  // ── Forecast tab ──────────────────────────────────────────────────────
  function monthsInfo(){
    const ms = get12Months();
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
  function whyShort(x){
    const parts = [];
    if(x.carry && x.carry.amount > 0) parts.push(`${monLong(x.carry.fromKey)} ended short and the gap carries in`);
    if(x.trip) parts.push(`${tripNames(x.trips)} is paid this month`);
    if(x.m.pureFunFund < 0 && !x.trip) parts.push('costs and saving are more than income');
    return parts.length ? parts.join('; ') : 'costs and saving are more than what comes in';
  }
  const tripNames = list => [...new Set(list.map(t => (state.trips || []).find(tr => tr.id === t.tripId)?.name || t.name.replace(/^\S+\s/, '').split(' · ')[0]))].join(' and ');
  // Lower savings in one month only, so that month's Fun Fund is not below zero.
  function savingsFix(x){
    const need = Math.ceil(-(x.bal || 0));
    if(!(need > 0) || !(x.m.savings > 0)) return null;
    const amount = Math.max(0, Math.round(x.m.savings - need));
    const res = NLP.whatIf(s => {
      if(!s.monthlyOverrides) s.monthlyOverrides = {};
      (s.monthlyOverrides[x.key] || (s.monthlyOverrides[x.key] = {})).savings = amount;
    }, () => get12Months().filter(m => (m.funFund || 0) < 0).map(m => m.key));
    return { key:x.key, amount, cut:x.m.savings - amount, still:res, fixesIt:!res.includes(x.key), full:amount === 0 && x.m.savings < need };
  }
  // A fix already prepared for a month waits in the conversation: say so
  // instead of offering "Prepare this" again.
  const fixPrepared = key => pendingList().some(x => x.c.kind === 'set_savings' && x.c.where === 'month' && x.c.month === key);
  const openChat = () => { if(typeof window.nlFlip === 'function') window.nlFlip('chat'); else if(typeof window.nlOpenAssistant === 'function') window.nlOpenAssistant(); };
  NLM.seeFix = () => openChat();
  NLM.proposeFix = function(key){
    if(fixPrepared(key)){ NLP.toast(`The fix for ${monLabel(key)} is already prepared. It waits for you in the conversation.`); openChat(); return; }
    const x = monthsInfo().find(q => q.key === key); if(!x) return;
    const f = savingsFix(x); if(!f){ NLP.toast('There is no saving in that month to lower.', 'warn'); return; }
    const r = NLP.propose(`Save less in ${monLabel(key)} only, so it is not short.`, [{ kind:'set_savings', where:'month', month:key, amount:f.amount,
      why:`${monLabel(key)} runs short because ${whyShort(x)}. Saving ${money(f.cut)} less that month covers it${f.fixesIt ? '' : ' only partly'}.` }]);
    if(r && r.error) NLP.toast('Nothing was prepared: ' + r.error, 'warn');
    else { NLP.toast(`Fix for ${monLabel(key)} prepared. Nothing is saved until you press Apply.`); NLP.refreshPanel(); }
  };
  // The side-panel row for a month's fix: "Prepare this", or "Prepared" once it waits.
  const fixLink = key => fixPrepared(key) ? { label:'See it in the conversation', onclick:'NLM.seeFix()' } : { label:'Prepare this', onclick:`NLM.proposeFix('${key}')` };
  const fixBadge = (key, f) => fixPrepared(key) ? { text:'Prepared', kind:'steel' } : f.fixesIt ? (f.still.length ? { text:`${f.still.length} still short`, kind:'amber' } : { text:'No short month', kind:'green' }) : { text:'Helps', kind:'amber' };
  function forecastChart(info){
    return NLP.chartBox((w, hgt) => {
      const tops = info.map(x => Math.max(x.m.pureIncome, x.m.pureExpenses + x.m.savings));
      const t = NLP.ticks(0, Math.max(1, ...tops), 4, NLP.moneyShort);
      return NLP.chart({ w, h:hgt, x:[-0.5, 11.5], y:[0, t.max], yt:t.ticks, xt:info.map((x, i) => [i, monShort(x.key)]), label:'Next 12 months, stacked by costs, saved and Fun Fund',
        hover:{ n:info.length, x:i => i, title:i => monLabel(info[i].key) + (info[i].short ? ' · short' : ''),
          rows:i => { const m = info[i].m; return [{ name:'Comes in', value:money(m.pureIncome), color:'transparent' }, { name:'Costs', value:money(m.pureExpenses), color:'#C9CED8' }, { name:'Saved', value:money(m.savings), color:'var(--nl-accent)' }, { name:'Fun Fund', value:money(m.pureFunFund), color:'#9FD2BF' }, { name:'Fun balance', value:money(info[i].bal), color:info[i].bal < 0 ? '#E3A89F' : 'transparent' }, { name:'Savings total', value:money(info[i].savBal), color:'transparent' }]; } },
        draw:({ sx, sy }) => {
          const bw = (sx(1) - sx(0)) * 0.62; let s = '';
          info.forEach((x, i) => {
            const cost = x.m.pureExpenses, sav = x.m.savings, fun = Math.max(0, x.m.pureFunFund), x0 = (sx(i) - bw / 2).toFixed(1);
            const rect = (a, b, cls) => b > a ? `<rect class="${cls}" x="${x0}" y="${sy(b).toFixed(1)}" width="${bw.toFixed(1)}" height="${(sy(a) - sy(b)).toFixed(1)}"/>` : '';
            s += rect(0, cost, x.short ? 'nlm-short' : 'nlm-cost') + rect(cost, cost + sav, 'nlm-saved') + rect(cost + sav, cost + sav + fun, 'nlm-fun');
            s += `<title>${H(monLabel(x.key))}</title>`;
          });
          return s;
        } });
    }, 200, 'Next 12 months');
  }
  // ── This month, step by step: what comes in, where it goes, what is left ──
  function monthFlow(x){
    const m = x.m, sum = a => a.reduce((t, i) => t + (Number(i.amount) || 0), 0);
    const incomeLines = (m.incomeItems || []).filter(i => !i.carryForward);
    const carriedIn = (m.incomeItems || []).filter(i => i.carryForward);
    const costs = (m.expenseItems || []).filter(e => !e.fromTrip && !e.carryForward && Number(e.amount) > 0).sort((a, b) => b.amount - a.amount);
    const steps = [];
    steps.push({ label:'Comes in', sub:incomeLines.map(i => i.name).slice(0, 3).join(' + ') || 'Income', amount:sum(incomeLines), kind:'in' });
    carriedIn.forEach(c => steps.push({ label:`Left over from ${monLong(c.fromKey)}`, amount:Number(c.amount) || 0, kind:'in' }));
    costs.slice(0, 4).forEach(c => steps.push({ label:c.name, amount:c.amount, kind:'cost' }));
    if(costs.length > 4) steps.push({ label:`${costs.length - 4} other costs`, sub:costs.slice(4, 7).map(c => c.name).join(', ') + (costs.length > 7 ? '…' : ''), amount:sum(costs.slice(4)), kind:'cost' });
    if(x.trips.length) steps.push({ label:'Trips', sub:tripNames(x.trips), amount:sum(x.trips), kind:'trip' });
    if(x.carry && x.carry.amount > 0) steps.push({ label:`Carried over from ${monLong(x.carry.fromKey)}`, sub:'The gap from last month', amount:x.carry.amount, kind:'carry' });
    if(m.savings > 0) steps.push({ label:'Saved', amount:m.savings, kind:'save' });
    let run = 0; const rows = [];
    steps.forEach(st => { const a = run; run += st.kind === 'in' ? st.amount : -st.amount; rows.push(Object.assign({ from:Math.min(a, run), to:Math.max(a, run) }, st)); });
    return { rows, left:run };
  }
  function monthFlowCard(x){
    const f = monthFlow(x), lo = Math.min(0, ...f.rows.map(r => r.from), f.left), hi = Math.max(1, ...f.rows.map(r => r.to));
    const pct = v => ((v - lo) / (hi - lo) * 100).toFixed(2) + '%';
    const name = monLong(x.key);
    const title = f.left < 0 ? `${name} leaves you ${money(-f.left)} short.` : `${name} leaves ${money(f.left)} for fun.`;
    const zero = lo < 0 ? `<i class="nlm-flow-zero" style="left:${pct(0)}"></i>` : '';
    const bar = (a, b, cls) => `<span class="nlm-flow-track">${zero}<i class="nlm-flow-bar ${cls}" style="left:${pct(a)};width:${(Math.max(0.4, (b - a) / (hi - lo) * 100)).toFixed(2)}%"></i></span>`;
    let rowsH = f.rows.map(r => `<div class="nlm-flow-row" data-tip="${H(r.label)}${r.sub ? '\n' + H(r.sub) + ': ' : '\nAmount: '}${H((r.kind === 'in' ? '' : '−') + money(r.amount))}"><span class="nlm-flow-l"><b>${H(r.label)}</b>${r.sub ? `<span>${H(r.sub)}</span>` : ''}</span>${bar(r.from, r.to, 'k-' + r.kind)}<span class="nlm-flow-v">${r.kind === 'in' ? '' : '−'}${H(money(r.amount))}</span></div>`).join('');
    rowsH += `<div class="nlm-flow-row nlm-flow-end"><span class="nlm-flow-l"><b>${f.left < 0 ? 'Short' : 'Left for fun'}</b></span>${bar(Math.min(0, f.left), Math.max(0, f.left), f.left < 0 ? 'k-short' : 'k-left')}<span class="nlm-flow-v${f.left < 0 ? ' neg' : ''}">${H(money(f.left))}</span></div>`;
    const chosen = x.i !== 0;
    return NLP.card(title, `${chosen ? monLabel(x.key) + ', the month you chose' : 'This month'}: what comes in, where it goes, and what is left.${chosen ? '' : ' Press a month below to see that one.'}`, `<div class="nlm-flow">${rowsH}</div>`);
  }
  function renderForecast(){
    const info = monthsInfo(), shortM = info.filter(x => x.short);
    const title = !shortM.length ? 'Every month covers costs, saving and fun.'
      : shortM.length === 1 ? `Every month but ${monLong(shortM[0].key)} covers costs, saving and fun.`
      : `${shortM.length} of 12 months run short: ${shortM.map(x => monShort(x.key)).join(', ')}.`;
    const pick = info.find(x => x.key === NLP.chosen(PANEL)) || info[0];
    let h = `<div class="nlm-fc-top">${pick ? monthFlowCard(pick) : ''}` + NLP.card(title, 'Next 12 months. Grey: costs. Green: saved. Light green: Fun Fund. Red: a short month.', forecastChart(info) +
      NLP.legend([{ label:'Costs', color:'var(--nlm-cost)' }, { label:'Saved', color:'var(--nl-accent)' }, { label:'Fun Fund', color:'var(--nlm-fun)' }, { label:'Short month', color:'var(--nlm-short)' }])) + `</div>`;
    h += `<div class="nl-tbl-wrap" id="nlm-fc"><table class="nl-tbl"><thead><tr><th></th><th>Month</th><th>Status</th><th class="r">Comes in</th><th class="r">Costs</th><th class="r">Saved</th><th class="r">Left for fun</th><th class="r">Fun balance</th><th class="r">Savings total</th></tr></thead><tbody>`;
    info.forEach((x, i) => {
      const bits = [];
      if(x.carry && x.carry.amount > 0) bits.push(`Includes ${money(x.carry.amount)} carried over from ${monLong(x.carry.fromKey)}`);
      if(x.trip) bits.push(`${tripNames(x.trips)}, ${money(x.trips.reduce((s, t) => s + t.amount, 0))}, paid from Fun Fund`);
      if(x.m.hasOverride) bits.push('This month has its own changes');
      const sub = bits.length ? bits.join('. ') : 'Same as your plan';
      const badge = x.short ? NLP.badge('Short', 'ruby') : x.trip ? NLP.badge('Trip', 'amber') : NLP.badge('OK', 'green');
      h += `<tr data-nl-row="${x.key}"><td class="mk">${i + 1}</td><td><span class="nm">${H(monLabel(x.key))}</span><span class="sub">${H(sub)}</span></td><td>${badge}</td><td class="r">${H(money(x.m.pureIncome))}</td><td class="r">${H(money(x.m.pureExpenses))}</td><td class="r">${H(money(x.m.savings))}</td><td class="r${x.fun < 0 ? ' nlm-neg' : ''}">${H(money(x.fun))}</td><td class="r${x.bal < 0 ? ' nlm-neg' : ''}">${H(money(x.bal))}</td><td class="r">${H(money(x.savBal))}</td></tr>`;
    });
    // The 12 months together.
    const T = info.reduce((t, x) => ({ inc:t.inc + (Number(x.m.pureIncome) || 0), cost:t.cost + (Number(x.m.pureExpenses) || 0), sav:t.sav + (Number(x.m.savings) || 0), fun:t.fun + (Number(x.fun) || 0) }), { inc:0, cost:0, sav:0, fun:0 });
    const last = info[info.length - 1];
    h += `<tr class="nlm-sumr first tot${T.fun < 0 ? ' neg' : ''}"><td class="mk"></td><td><span class="nm">Next 12 months</span><span class="sub">Added up, month by month</span></td><td>${T.fun < 0 ? NLP.badge('Short', 'ruby') : ''}</td><td class="r">${H(money(T.inc))}</td><td class="r">${H(money(T.cost))}</td><td class="r">${H(money(T.sav))}</td><td class="r">${H(money(T.fun))}</td><td class="r">${last ? H(money(last.bal)) : ''}</td><td class="r">${last ? H(money(last.savBal)) : ''}</td></tr>`;
    const pc = v => T.inc > 0 ? Math.round(v / T.inc * 100) : 0;
    const rail = !(T.inc > 0) ? { kind:'ruby', badge:'No income', text:'Nothing comes in over the next 12 months.' }
      : T.fun < 0 ? { kind:'ruby', badge:'Short', text:`Over the 12 months, costs and saving are ${money(-T.fun)} more than what comes in.` }
      : shortM.length ? { kind:'ruby', badge:`Short in ${shortM.length} ${shortM.length === 1 ? 'month' : 'months'}`, text:`The 12 months leave ${money(T.fun)} for fun, but the Fun Fund is below zero in ${shortM.map(x => monShort(x.key)).join(', ')}.` }
      : pc(T.fun) < 5 ? { kind:'amber', badge:'Tight', text:`Only ${money(T.fun)} is left for fun over the 12 months: ${pc(T.fun)}% of what comes in.` }
      : { kind:'green', badge:'OK', text:`The 12 months leave ${money(T.fun)} for fun: ${pc(T.fun)}% of what comes in, and no month runs short.` };
    h += `<tr class="nlm-sumbar"><td></td><td colspan="8">${sumBar(T.inc, T.cost, T.sav, T.fun)}${railHtml(rail)}</td></tr>`;
    h += `</tbody></table></div><p class="nlm-foot nl-note">Press a month to choose it; press again to open its lines.</p>`;
    return h;
  }

  // ── Years ahead tab ───────────────────────────────────────────────────
  function yearSource(row){
    const s = row.source || {}, vals = ['income','expenses','savings'].map(f => s[f]);
    const word = v => v == null ? 'your plan' : v === row.year ? `changed for ${row.year}` : `follows ${v}`;
    if(vals.every(v => v === vals[0])){ const w = word(vals[0]); return { text:w[0].toUpperCase() + w.slice(1), key:String(vals[0]) }; }
    const name = { income:'Income', expenses:'Costs', savings:'Saving' };
    const own = ['income','expenses','savings'].filter(f => s[f] != null).map(f => `${name[f]} ${word(s[f])}`);
    return { text:own.join(' · ') + (own.length < 3 ? ', the rest from your plan' : ''), key:vals.join('/') };
  }
  function yearBadge(row){
    const s = row.source || {}, vals = ['income','expenses','savings'].map(f => s[f]);
    if(vals.some(v => v === row.year)) return NLP.badge(`Changed for ${row.year}`, 'amber');
    const fol = vals.filter(v => v != null);
    if(fol.length) return NLP.badge(`Follows ${Math.max(...fol)}`, 'grey');
    return NLP.badge('Your plan', 'green');
  }
  function yearSugs(y){ return pendingList().filter(x => x.c.where === 'year' && (x.c.year === y)); }
  function yearsChart(rows, retireYear){
    return NLP.chartBox((w, hgt) => {
      const tops = rows.map(r => Math.max(r.income, r.expenses + r.trips + r.savings));
      const t = NLP.ticks(0, Math.max(1, ...tops), 4, NLP.moneyShort);
      const y0 = rows[0].year, y1 = rows[rows.length - 1].year, span = y1 - y0;
      const step = span > 24 ? 5 : span > 12 ? 4 : span > 6 ? 2 : 1;
      const xt = rows.filter(r => (r.year - y0) % step === 0 && r.year !== retireYear).map(r => [r.year, String(r.year)]);
      return NLP.chart({ w, h:hgt, x:[y0 - 0.6, y1 + 0.6], y:[0, t.max], yt:t.ticks, xt, pad:{ r:44 }, label:'Each year until you retire',
        hover:{ n:rows.length, x:i => rows[i].year, title:i => `${rows[i].year}${rows[i].age ? ' · age ' + rows[i].age : ''} · the whole year`,
          rows:i => { const r = rows[i]; return [{ name:'Comes in', value:money(r.income), color:'transparent' }, { name:'Costs', value:money(r.expenses + r.trips), color:'#C9CED8' }, { name:'Saved', value:money(r.savings), color:'var(--nl-accent)' }, { name:r.net < 0 ? 'Short by' : 'Fun Fund', value:money(Math.abs(r.net)), color:r.net < 0 ? '#E3A89F' : '#9FD2BF' }]; } },
        draw:({ sx, sy }) => {
          const bw = Math.max(2, (sx(1) - sx(0)) * 0.64); let s = '';
          rows.forEach(r => {
            const cost = r.expenses + r.trips, sav = r.savings, fun = Math.max(0, r.net), x0 = (sx(r.year) - bw / 2).toFixed(1);
            const rect = (a, b, cls) => b > a ? `<rect class="${cls}" x="${x0}" y="${sy(b).toFixed(1)}" width="${bw.toFixed(1)}" height="${(sy(a) - sy(b)).toFixed(1)}"/>` : '';
            s += rect(0, cost, r.net < 0 ? 'nlm-short' : 'nlm-cost') + rect(cost, cost + sav, 'nlm-saved') + rect(cost + sav, cost + sav + fun, 'nlm-fun');
          });
          const rx = sx(retireYear).toFixed(1);
          s += `<line class="nlm-retire" x1="${rx}" x2="${rx}" y1="${sy(t.max)}" y2="${sy(0)}"/><text x="${rx}" y="${hgt - 6}" text-anchor="middle" class="lab">Retire</text>`;
          return s;
        } });
    }, 210, 'Years ahead');
  }
  // Every line of a year in one list, each with its own box (like the retirement
  // spending list on Future), and one choice: only this year, or this year on.
  // The Save button is the side panel's black button, as on the Plan tab.
  function yearLines(year){
    const base = resolveYearBase(year);
    return [{ id:'sav', group:'Saving', name:'Savings target', amount:Number(base.savings) || 0 }]
      .concat((base.expenses || []).map((x, i) => ({ id:'e' + i, group:'Costs', name:x.name, amount:Number(x.amount) || 0 })))
      .concat((base.income || []).map((x, i) => ({ id:'i' + i, group:'Income', name:x.name, amount:Number(x.amount) || 0 })));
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
  function yearSum(year, trips){
    const ls = yearNow(year), sum = g => ls.filter(l => l.group === g).reduce((t, l) => t + (Number(l.now) || 0), 0);
    const inc = sum('Income'), cost = sum('Costs'), sav = sum('Saving'), left = inc - cost - sav;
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
  // Where what comes in goes, as a thin bar, and a one-line verdict (shared by Plan and Forecast).
  function sumBar(inc, cost, sav, left){
    const pc = v => inc > 0 ? Math.max(0, Math.min(100, v / inc * 100)) : 0, n = v => String(Math.round(inc > 0 ? v / inc * 100 : 0)).replace('-', '−');
    return `<div class="nlm-ybar" role="img" aria-label="Costs ${n(cost)}%, saving ${n(sav)}%, left for fun ${n(left)}% of what comes in"><i class="c" style="width:${pc(cost)}%"></i><i class="s" style="width:${left < 0 ? Math.max(0, 100 - pc(cost)) : pc(sav)}%"></i><i class="f" style="width:${pc(Math.max(0, left))}%"></i></div>` +
      `<div class="nlm-ykey"><span><s class="c"></s>Costs ${n(cost)}%</span><span><s class="s"></s>Saving ${n(sav)}%</span><span><s class="f"></s>Left for fun ${n(left)}%</span></div>`;
  }
  const railHtml = r => `<div class="nlm-yrail">${NLP.badge(r.badge, r.kind)}<span>${H(r.text)}</span></div>`;
  function yearEditor(row){
    const st = ui(); if(!st.edit) st.edit = {};
    let h = `<tr class="nlm-ed"><td></td><td colspan="6"><div class="nlm-edbox nlm-yed">`;
    h += `<p class="nl-note">Type what each line costs a month in ${row.year}; beside it you see what it comes to in the year. The others stay as they are. Each line has its own choice: <b>only ${row.year}</b>, or <b>${row.year} and the years after</b> (until another change).</p>`;
    let grp = '';
    yearLines(row.year).forEach(l => {
      if(l.group !== grp){ grp = l.group; h += `<div class="nlm-ygrp">${H(grp)}</div>`; }
      const only = scopeOf(l.id) === 'only';
      h += `<div class="nlm-yline"><span class="nm">${H(l.name)}</span><span class="nlm-amtw"><input type="text" inputmode="decimal" id="nlm-yamt-${l.id}" class="nl-num-in" value="${H(toShown(l.amount))}" aria-label="${H(l.name)}, each month in ${row.year}" oninput="NLM.yTyping(${row.year})" onkeydown="if(event.key==='Enter'){event.preventDefault();NLM.saveYear(${row.year});}"> <span class="nlm-cur">${H(curSym())} a month</span></span><span class="nlm-yhint nlm-yrsum" id="nlm-yhint-${l.id}">= ${H(money(l.amount * 12))} a year</span>` +
        `<span class="nl-seg nlm-yscope" role="group" aria-label="${H(l.name)}: which years"><button type="button" aria-pressed="${only}" onclick="NLM.yScope('${l.id}','only')">Only ${row.year}</button><button type="button" aria-pressed="${!only}" onclick="NLM.yScope('${l.id}','from')">From ${row.year} on</button></span></div>`;
    });
    h += `<div class="nlm-ygrp">The year’s sum</div><div class="nlm-ytot" id="nlm-ytot" data-year="${row.year}" data-trips="${Math.round(Number(row.trips) || 0)}">${yearTotalsHtml(row.year, row.trips)}</div>`;
    h += `<div class="nlm-edacts"><span class="nl-note nlm-savehint">Save with the black button at the bottom of the side panel, or press Enter.</span>${NLP.link('Cancel', 'NLM.close()')}</div></div></td></tr>`;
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
  let yT = null;
  NLM.yTyping = function(year){
    const tb = document.getElementById('nlm-ytot'); if(tb) tb.innerHTML = yearTotalsHtml(year, Number(tb.dataset.trips) || 0);
    yearNow(year).forEach(l => { const e = document.getElementById('nlm-yhint-' + l.id); if(e) e.textContent = `= ${money(l.now * 12)} a year`; });
    const b = document.querySelector('#nl-side .nl-face > .nl-black'); if(b) b.textContent = yearSaveLabel(year);
    clearTimeout(yT); yT = setTimeout(() => { const a = document.activeElement, id = a && a.id, pos = a && a.selectionStart; NLP.refreshPanel(); const n = id && document.getElementById(id); if(n){ n.focus(); try { n.setSelectionRange(pos, pos); } catch(_){} } }, 600);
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
    if(from > 0) h += `<tr class="nlm-mrow"><td class="mk"></td><td colspan="6"><span class="sub nlm-runs">${H(monLong(keyOf(CY, 0)))}${from > 1 ? ' to ' + H(monLong(keyOf(CY, from - 1))) : ''}: ${from} earlier month${from > 1 ? 's' : ''}. ${NLP.link('Show all 12 months', 'NLM.cyAll()')}</span></td></tr>`;
    ms.slice(from).forEach(x => {
      const sub = x.trips ? `${x.tripNames.join(', ')}, ${money(x.trips)}` : x.own ? 'Has its own changes' : x.m < CM ? 'Past month' : x.m === CM ? 'This month' : 'Your plan';
      h += `<tr data-nl-row="m:${x.key}" class="nlm-mrow"><td class="mk"></td><td><span class="nm">${H(monLabel(x.key))}</span><span class="sub">${H(sub)}</span></td><td>${monthBadge(x)}</td><td class="r">${H(money(x.inc))}</td><td class="r">${H(money(x.cost + x.trips))}</td><td class="r">${H(money(x.sav))}</td><td class="r${x.left < 0 ? ' nlm-neg' : ''}">${H(money(x.left))}</td></tr>`;
      if(st.open === 'm:' + x.key) h += monthEditor(x);
    });
    if(st.cyAll && CM > 1) h += `<tr class="nlm-mrow"><td class="mk"></td><td colspan="6"><span class="sub nlm-runs">${NLP.link('Show fewer months', 'NLM.cyAll()')}</span></td></tr>`;
    return h;
  }
  function monthLines(key){
    const p = parseKey(key), e = getEffective(p.y, p.m);
    return [{ id:'sav', group:'Saving', name:'Savings target', amount:Number(e.savings) || 0 }]
      .concat((e.expenseItems || []).map((x, i) => ({ id:'e' + i, group:'Costs', name:x.name, amount:Number(x.amount) || 0 })))
      .concat((e.incomeItems || []).map((x, i) => ({ id:'i' + i, group:'Income', name:x.name, amount:Number(x.amount) || 0 })));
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
    const inc = sum('Income'), cost = sum('Costs'), sav = sum('Saving'), trips = tripsIn(key).amount;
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
    if(t.trips) h += row('−', 'Trips, from Plans', t.trips);
    h += row('−', 'Saving', t.sav) + row('=', 'Left for the Fun Fund', t.left, 'tot' + (t.left < 0 ? ' neg' : ''));
    return h + sumBar(t.inc, t.cost + t.trips, t.sav, t.left) + railHtml(r);
  }
  function monthEditor(x){
    const st = ui(); if(!st.edit) st.edit = {};
    const mon = monShort(x.key);
    let h = `<tr class="nlm-ed"><td></td><td colspan="6"><div class="nlm-edbox nlm-yed">`;
    h += `<p class="nl-note">Type what each line is in ${H(monLabel(x.key))}. The others stay as they are. Each line has its own choice: <b>only ${H(mon)}</b>, or <b>${H(mon)} and every month after</b> (into the years ahead, until another change).</p>`;
    let grp = '';
    monthLines(x.key).forEach(l => {
      if(l.group !== grp){ grp = l.group; h += `<div class="nlm-ygrp">${H(grp)}</div>`; }
      const only = mScopeOf(l.id) === 'only';
      h += `<div class="nlm-yline"><span class="nm">${H(l.name)}</span><span class="nlm-amtw"><input type="text" inputmode="decimal" id="nlm-mamt-${l.id}" class="nl-num-in" value="${H(toShown(l.amount))}" aria-label="${H(l.name)}, ${H(monLabel(x.key))}" oninput="NLM.mTyping('${x.key}')" onkeydown="if(event.key==='Enter'){event.preventDefault();NLM.saveMonth('${x.key}');}"> <span class="nlm-cur">${H(curSym())}</span></span><span class="nlm-yhint"></span>` +
        `<span class="nl-seg nlm-yscope" role="group" aria-label="${H(l.name)}: which months"><button type="button" aria-pressed="${only}" onclick="NLM.mScope('${l.id}','only')">Only ${H(mon)}</button><button type="button" aria-pressed="${!only}" onclick="NLM.mScope('${l.id}','from')">${H(mon)} and after</button></span></div>`;
    });
    const tr = tripsIn(x.key);
    if(tr.amount){ h += `<div class="nlm-ygrp">Trips</div><div class="nlm-yline"><span class="nm">${H(tr.names.join(', '))}</span><span class="nlm-amtw">${H(money(tr.amount))}</span><span class="nlm-yhint"></span><span>${NLP.link('Change it in Plans', "NLP.go('nl-plans')")}</span></div>`; }
    h += `<div class="nlm-ygrp">The month’s sum</div><div class="nlm-ytot" id="nlm-mtot" data-key="${x.key}">${monthTotalsHtml(x.key)}</div>`;
    h += `<div class="nlm-edacts"><span class="nl-note nlm-savehint">Save with the black button at the bottom of the side panel, or press Enter.</span>${NLP.link('Open it in the Plan tab', `NLM.goMonth('${x.key}')`)}${NLP.link('Cancel', 'NLM.close()')}</div></div></td></tr>`;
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
    const b = document.querySelector('#nl-side .nl-face > .nl-black'); if(b) b.textContent = monthSaveLabel(key);
    clearTimeout(mT); mT = setTimeout(() => { const a = document.activeElement, id = a && a.id, pos = a && a.selectionStart; NLP.refreshPanel(); const n = id && document.getElementById(id); if(n){ n.focus(); try { n.setSelectionRange(pos, pos); } catch(_){} } }, 600);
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
    const effs = Array.from({ length:12 }, (_, m) => getEffective(p.y, m));
    const nextBase = resolveYearBase(p.y + 1), afterBase = resolveYearBase(p.y + 2);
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
      const sav = on.find(c => c.id === 'sav');
      if(sav) putYearField(s, p.y + 1, 'savings', sav.to, false, afterBase.savings);
      ['expenses', 'income'].forEach(field => {
        const mine = on.filter(c => c.id[0] === (field === 'expenses' ? 'e' : 'i')); if(!mine.length) return;
        const list = clone(nextBase[field] || []); let hit = false;
        mine.forEach(c => { const it = list.find(x => norm(x.name) === norm(c.name)); if(it){ it.amount = c.to; hit = true; } });
        if(hit) putYearField(s, p.y + 1, field, list, false, afterBase[field] || []);
      });
    });
    if(ok !== false){ st.open = String(CY); st.edit = null; NLP.renderPage(PANEL); }
  };
  NLM.yearsAll = function(){ const st = ui(); st.yearsAll = !st.yearsAll; NLP.renderPage(PANEL); };
  function yearsModel(){
    const rows = getYearlyPlan();
    const retireYear = rows.length ? rows[rows.length - 1].year : CY;
    return { rows, retireYear };
  }
  function renderYears(){
    const st = ui(), { rows, retireYear } = yearsModel();
    if(!rows.length) return NLP.empty('No years to show yet. Set your age and retirement age in Settings.');
    const r0 = rows[0], ref = rows.find(r => r.year === CY + 1) || r0;
    const later = rows.find(r => r.year > ref.year && Math.round(r.net / 12) !== Math.round(ref.net / 12));
    const avg = r => r.net;
    const title = later ? `From ${later.year} you keep about ${money(roundTo(Math.abs(avg(later) - avg(ref))))} ${avg(later) > avg(ref) ? 'more' : 'less'} a year for fun than in ${ref.year}.`
      : avg(ref) >= 0 ? `From ${ref.year} until you retire, every year leaves about ${money(roundTo(avg(ref)))} for fun.`
      : `From ${ref.year} until you retire, every year runs short.`;
    let h = NLP.card(title, `Each year from ${r0.year} to ${retireYear}, as whole years, in today's money. ${r0.year === CY ? `${CY} goes month by month: press it to see its months. ` : ''}No raises unless you add them.`, yearsChart(rows, retireYear) +
      NLP.legend([{ label:'Costs', color:'var(--nlm-cost)' }, { label:'Saved', color:'var(--nl-accent)' }, { label:'Fun Fund', color:'var(--nlm-fun)' }, { label:'Short year', color:'var(--nlm-short)' }]));
    h += `<div class="nl-tbl-wrap" id="nlm-yr"><table class="nl-tbl"><thead><tr><th></th><th>Year, and where its numbers come from</th><th>Status</th><th class="r">Comes in</th><th class="r">Costs</th><th class="r">Saved</th><th class="r">Fun Fund</th></tr></thead><tbody>`;
    // Group long runs of identical years that follow the same source.
    const sig = r => { const s = yearSource(r); return s.key + '|' + Math.round(r.income) + '|' + Math.round(r.expenses + r.trips) + '|' + Math.round(r.savings) + '|' + r.overrideMonths; };
    const hide = new Set();
    if(!st.yearsAll){
      let i = 0;
      while(i < rows.length){
        let j = i; while(j + 1 < rows.length && sig(rows[j + 1]) === sig(rows[i]) && yearSugs(rows[j + 1].year).length === 0) j++;
        // keep the first two of a run and the retirement year
        for(let k = i + 2; k <= j; k++) if(rows[k].year !== retireYear) hide.add(rows[k].year);
        i = j + 1;
      }
    }
    const rowHtml = (r, n) => {
      const src = yearSource(r), sugs = yearSugs(r.year);
      let sub = r.year === CY ? `This year, month by month · ${H(src.text.toLowerCase())}` : H(src.text);
      if(r.overrideMonths) sub += ` · ${r.overrideMonths} ${r.overrideMonths > 1 ? 'months with their own changes' : 'month with its own changes'}`;
      if(r.trips) sub += ` · trips ${H(money(r.trips))}`;
      if(r.year === retireYear) sub += `. You retire this year, at ${r.age}. <span class="nl-inrow">${NLP.link('See retirement on Future', "NLP.go('nl-future')")}</span>`;
      let extra = '';
      if(sugs.length) extra = `<span class="sub">${sugs.map(x => H(x.c.label || x.c.name || '')).join('<br>')}</span>${sugLinks(sugs[0])}`;
      const badge = sugs.length ? NLP.badge('Suggested', 'amber') : r.year === retireYear ? NLP.badge('Retire', 'steel') : r.year === CY && r.net < 0 ? NLP.badge('Short', 'ruby') : yearBadge(r);
      return `<tr data-nl-row="${r.year}" class="${sugs.length ? 'sug' : ''}"><td class="mk">${n}</td><td><span class="nm">${r.year}</span><span class="sub">${sub}</span>${extra}</td><td>${badge}</td><td class="r">${H(money(r.income))}</td><td class="r">${H(money(r.expenses + r.trips))}</td><td class="r">${H(money(r.savings))}</td><td class="r${r.net < 0 ? ' nlm-neg' : ''}">${H(money(r.net))}</td></tr>`
        + (r.year === CY ? (cyOpen() ? monthRowsHtml() : '') : st.open === String(r.year) ? yearEditor(r) : '');
    };
    let k = 0;
    while(k < rows.length){
      const r = rows[k];
      if(hide.has(r.year)){
        let j = k; while(j + 1 < rows.length && hide.has(rows[j + 1].year)) j++;
        const first = rows[k].year, last = rows[j].year, cnt = j - k + 1, src = yearSource(r).text.toLowerCase();
        h += `<tr><td class="mk">·</td><td colspan="6"><span class="sub nlm-runs">${first === last ? first : first + ' to ' + last}: ${cnt} more year${cnt === 1 ? '' : 's'}, ${H(src)}. ${NLP.link('Show all', 'NLM.yearsAll()')}</span></td></tr>`;
        k = j + 1; continue;
      }
      h += rowHtml(r, k + 1); k++;
    }
    h += `</tbody></table></div><p class="nlm-foot nl-note">Amounts are whole years. Press a year to choose it, press again to change it (${CY} opens its months). Changing a year makes every later year follow it, until another change.${st.yearsAll ? ' ' + NLP.link('Show fewer years', 'NLM.yearsAll()') : ''}</p>`;
    return h;
  }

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
    const st = ui(), tab = st.tab || 'plan';
    let counts = { plan:0, years:0 };
    try { const pr = planRows(); counts.plan = pr.rows.filter(r => r.kind === 'line').length; } catch(_){}
    try { counts.years = getYearlyPlan().length; } catch(_){}
    const nb = txs().length, nh = nlHistory().length;
    const tabs = [
      { key:'plan', label:'Plan', count:counts.plan, on:tab === 'plan', keep:true },
      { key:'forecast', label:'Forecast', count:12, on:tab === 'forecast' },
      { key:'years', label:'Years ahead', count:counts.years || null, on:tab === 'years' },
      { key:'bank', label:'Bank files', count:nb || null, on:tab === 'bank' },
      { key:'history', label:'History', count:nh || null, on:tab === 'history' },
    ];
    let actions = '';
    if(tab === 'plan') actions = `<span class="nlm-wide">${monthChooser()}${NLP.pill(nb ? 'Load a new bank file' : 'Add a bank file', 'NLM.pickFile()')}</span>`;
    if(tab === 'bank' && nb) actions = NLP.pill('Load a new bank file', 'NLM.pickFile()', 'title="A new file replaces the rows you have now"');
    let body = '';
    if(tab === 'plan') body = renderPlan();
    else if(tab === 'forecast') body = renderForecast();
    else if(tab === 'years') body = renderYears();
    else if(tab === 'bank') body = renderBank();
    else body = renderHistory();
    host.innerHTML = `<div class="nl-wrap">${NLP.head({ title:'Money plan', tabs, actions, panel:PANEL })}${body}<input type="file" id="nlm-file" accept=".csv,.tsv,.txt,text/csv,text/plain" hidden onchange="NLM.fileChosen(this)"></div>`;
    const wrap = host.querySelector('.nl-tbl-wrap');
    if(tab === 'plan') NLP.rows(wrap, PANEL, id => { const r = NLM._rows[id]; if(!r) return; if(r.kind === 'line' || r.kind === 'savings') openRow(id); else if(r.kind === 'trip') NLP.go('nl-plans'); });
    if(tab === 'forecast') NLP.rows(wrap, PANEL, id => NLM.goMonth(id));
    // Choosing a month also shows it in the 'this month' card above.
    if(tab === 'forecast' && wrap){ let last = NLP.chosen(PANEL); wrap.addEventListener('click', () => setTimeout(() => { const c = NLP.chosen(PANEL); if(c !== last){ last = c; NLP.renderPage(PANEL); } }, 0)); }
    if(tab === 'years') NLP.rows(wrap, PANEL, id => openRow(id));
    if(tab === 'bank' && wrap) NLP.rows(wrap, PANEL, id => openRow(id));
    if(tab === 'history' && wrap) NLP.rows(wrap, PANEL, null);
  }

  // ── The side panel's Overview (never money: counts, %, words) ─────────
  const door = (text, badge, link, why) => ({ text, badge, link, why });
  const plan0 = r => Number(r.amount) || 0;

  // The month's expenses as a pie. The chosen row's slice comes out; every
  // slice has a tooltip (name, amount, share of the month's costs).
  const PIE_COLS = ['#2F7F6F','#5FA595','#8FC3B6','#48639A','#7C93BE','#A9B8D6','#B9A77E','#D4C6A3','#9A9AA2','#C4C4CA','#6B7F8F','#A3B1BB'];
  function expensePie(rows, v, chosenId){
    const items = rows.filter(r => r.list === 'expenses' && Number(r.amount) > 0).map(r => ({ id:r.id, name:r.name, amount:Number(r.amount) }));
    if(items.length < 1) return '';
    items.sort((a, b) => b.amount - a.amount);
    const total = items.reduce((t, x) => t + x.amount, 0);
    const W = 220, Rr = 88, Ri = 54, cx = W / 2, cy = W / 2, pull = 10;
    const chosen = items.find(x => x.id === chosenId) || null;
    let a0 = -Math.PI / 2;
    const pt = (r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    const slices = items.map((x, i) => {
      const share = x.amount / total, a1 = a0 + share * Math.PI * 2, mid = (a0 + a1) / 2;
      const on = chosen && chosen.id === x.id, dx = on ? Math.cos(mid) * pull : 0, dy = on ? Math.sin(mid) * pull : 0;
      // A ring piece: outer arc forward, inner arc back (a donut, not a full pie).
      const big = share > 0.5 ? 1 : 0, e = share >= 0.9999 ? 0.0001 : 0, b1 = a1 - e;
      const [x0, y0] = pt(Rr, a0), [x1, y1] = pt(Rr, b1), [x2, y2] = pt(Ri, b1), [x3, y3] = pt(Ri, a0);
      const d = `M${x0.toFixed(2)} ${y0.toFixed(2)}A${Rr} ${Rr} 0 ${big} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}A${Ri} ${Ri} 0 ${big} 0 ${x3.toFixed(2)} ${y3.toFixed(2)}Z`;
      const pctTxt = Math.round(share * 100) || '<1';
      const tip = `${x.name}\nThis month: ${money(x.amount)}\nShare of costs: ${pctTxt}%`;
      a0 = a1;
      return `<path d="${d}" transform="translate(${dx.toFixed(2)} ${dy.toFixed(2)})" fill="${on ? 'var(--nl-accent)' : PIE_COLS[i % PIE_COLS.length]}" stroke="#fff" stroke-width="1.5"${chosen && !on ? ' opacity=".55"' : ''} data-tip="${H(tip)}"/>`;
    }).join('');
    const top = items.slice(0, 3).map(x => `${H(x.name)} ${Math.round(x.amount / total * 100)}%`).join(' · ');
    const say = chosen ? `${H(chosen.name)}: ${H(money(chosen.amount))}, ${Math.round(chosen.amount / total * 100) || '<1'}% of ${H(monLong(v.key))}’s costs.` : `Biggest: ${top}.`;
    return `<div class="nlm-gl">Expenses in ${H(NLP.monthLabel(v.key))}: ${H(money(total))} across ${items.length} line${items.length > 1 ? 's' : ''}</div>
      <div class="nlm-pie"><svg viewBox="0 0 ${W} ${W}" width="${W}" height="${W}" role="img" aria-label="Expenses in ${H(monLong(v.key))} as a donut">${slices}${chosen
        ? `<text x="${cx}" y="${cy - 2}" text-anchor="middle" class="nlm-pie-big">${Math.round(chosen.amount / total * 100) || '<1'}%</text><text x="${cx}" y="${cy + 16}" text-anchor="middle" class="nlm-pie-sm">${H(chosen.name.length > 16 ? chosen.name.slice(0, 15) + '…' : chosen.name)}</text>`
        : `<text x="${cx}" y="${cy - 2}" text-anchor="middle" class="nlm-pie-big">${H(NLP.moneyShort(total))}</text><text x="${cx}" y="${cy + 16}" text-anchor="middle" class="nlm-pie-sm">costs in ${H(monShort(v.key))}</text>`}</svg></div>
      <div class="nlp-small nlm-pie-t">${say}</div>`;
  }
  function overviewPlan(){
    if(ui().open && document.getElementById('nlm-amt')) return editingOverview();
    const st = ui(), { v, rows } = planRows(), info = monthsInfo();
    const bal = info.map(x => x.bal);
    const graphic = expensePie(rows, v, st.chosen) || `<div class="nlm-gl">Fun Fund balance, next 12 months</div>${NLP.minibars(bal, [monShort(info[0].key), monShort(info[info.length - 1].key)])}`;
    const r = st.chosen && (NLM._rows || {})[st.chosen];
    const diffs = bankDiffs();
    const me = info.find(x => x.key === v.key);
    if(r){
      const groups = [];
      let headline, button;
      if(r.kind === 'carry'){
        headline = r.list === 'expenses' ? `${monLong(v.key)} starts with a gap carried over from ${monLong(r.item.fromKey)}.` : `${monLong(v.key)} starts with money left over from ${monLong(r.item.fromKey)}.`;
        const prev = info.find(x => x.key === r.item.fromKey);
        groups.push({ title:'Why', rows:[door(H(prev ? (prev.short ? `${monLong(prev.key)} was short: ${whyShort(prev)}.` : `${monLong(prev.key)} ended with money left.`) : `It comes from ${monLong(r.item.fromKey)}.`), null, { label:'See it on Forecast', onclick:"NLM.tab('forecast')" })] });
        if(me && me.short){ const f = savingsFix(me); if(f) groups.push({ title:'A way to fix it', rows:[door(H(`Save less in ${monLong(v.key)} only`), fixBadge(v.key, f), fixLink(v.key))] }); button = fixPrepared(v.key) ? { label:'See the prepared fix', onclick:'NLM.seeFix()' } : { label:`Prepare a fix for ${monLong(v.key)}`, onclick:`NLM.proposeFix('${v.key}')` }; }
        return { headline, graphic, groups, button:button || { label:'See it on Forecast', onclick:"NLM.tab('forecast')" } };
      }
      if(r.kind === 'trip') return { headline:`${H(r.name)} is a trip cost from Plans.`, graphic, groups:[{ title:'This line', rows:[door('Trip costs are kept with the trip, so change them there.', { text:'Trip', kind:'steel' }, { label:'Open trips in Plans', onclick:"NLP.go('nl-plans')" })] }], button:{ label:'Open trips in Plans', onclick:"NLP.go('nl-plans')" } };
      if(isSug(r)) return { headline:`${H(r.name)} has a change waiting for you.`, graphic, groups:[], button:null };
      if(r.kind === 'savings') return { headline:`Your savings target, ${monLong(v.key)}.`, graphic, groups:[{ title:'Where it comes from', rows:[door(H(r.src.text), r.src.only ? { text:'This month only', kind:'steel' } : { text:'Plan', kind:'grey' })] }], button:{ label:'Change the savings target', onclick:`NLM.open('sav')` } };
      const b = r.bank, s = r.status;
      headline = s.key === 'high' ? `${H(r.name)} runs about ${s.pct}% higher at the bank than in your plan.` : s.key === 'low' ? `${H(r.name)} runs about ${s.pct}% lower at the bank than in your plan.` : s.key === 'match' ? `${H(r.name)} matches the bank.` : txs().length ? `${H(r.name)} is not seen in the bank file.` : `${H(r.name)} comes from your plan.`;
      if(b && b.found) groups.push({ title:'In the bank file', rows:[door(quotes(b.names), { text:s.text, kind:s.kind }, null, H(`${b.count} row${b.count > 1 ? 's' : ''}, ${rangeText(b.months)}, averaged over ${b.months.length} month${b.months.length > 1 ? 's' : ''}.`))] });
      if(b && b.found && b.byMonth && b.byMonth.length){
        const mx = Math.max(1, plan0(r), ...b.byMonth.map(x => x.total));
        const bars = `<div class="nlm-mb" style="--plan:${Math.round(plan0(r) / mx * 100)}%">${b.byMonth.map(x => `<i style="height:${Math.max(4, Math.round(x.total / mx * 100))}%" data-tip="${H(monLong(x.key))}\nAt the bank: ${H(money(Math.round(x.total)))}\nYour plan: ${H(money(plan0(r)))}"></i>`).join('')}<s></s></div><div class="nlm-mbl">${b.byMonth.map(x => `<span>${H(monShort(x.key))} ${H(money(Math.round(x.total)))}</span>`).join('')}</div>`;
        const sum = b.byMonth.length > 1 ? `(${b.byMonth.map(x => money(Math.round(x.total))).join(' + ')}) ÷ ${b.byMonth.length} = ${money(Math.round(b.avg))}` : `${money(Math.round(b.avg))} in ${monLong(b.byMonth[0].key)}, the one month it shows up in`;
        groups.push({ title:'The sum, month by month', rows:[door(bars, null, { label:`See the ${b.count} bank ${b.count > 1 ? 'rows' : 'row'}`, onclick:"NLM.tab('bank')" }, H(sum + '. Dashed line: your plan.'))] });
      }
      groups.push({ title:'Where the number comes from', rows:[door(H(r.src.text), r.src.only ? { text:'This month only', kind:'steel' } : null, { label:`Change ${r.name}`, onclick:`NLM.open(${JSON.stringify(r.id)})` })] });
      const inPlan = (state.baseExpenses || []).some(x => norm(x.name) === norm(r.name));
      if((s.key === 'high' || s.key === 'low') && r.list === 'expenses' && inPlan) button = { label:'Prepare the bank amount', onclick:`NLM.proposeBank(${JSON.stringify(r.name)})` };
      else button = { label:`Change ${r.name}`, onclick:`NLM.open(${JSON.stringify(r.id)})` };
      const links = window.NLT && NLT.addFor && inPlan ? [{ label:'Propose it', short:'Propose', onclick:`NLT.addFor(${JSON.stringify('e:' + r.item.name)})` }] : [];
      return { headline, graphic, groups, button, links };
    }
    const shorts = info.filter(x => x.short);
    const headline = !me ? `${monLabel(v.key)}: the lines in your plan.` : me.short ? `${monLong(v.key)} runs short.` : diffs.length ? `${diffs.length} line${diffs.length > 1 ? 's' : ''} differ${diffs.length > 1 ? '' : 's'} from the bank.` : shorts.length ? `${monLong(v.key)} covers every line.` : `${monLong(v.key)} covers every line, and so does every month ahead.`;
    const groups = [];
    const fix = me && me.short ? savingsFix(me) : null;
    if(fix) groups.push({ title:'A way to fix it, prepared for you', rows:[door(H(`Save less in ${monLong(v.key)} only`), fixBadge(v.key, fix), fixLink(v.key), H(whyShort(me)[0].toUpperCase() + whyShort(me).slice(1) + '.'))] });
    if(diffs.length) groups.push({ title:'Worth a look', rows:diffs.slice(0, 5).map(d => door(H(d.name), { text:d.status.text, kind:d.status.kind }, { label:'Prepare this change', onclick:`NLM.proposeBank(${JSON.stringify(d.name)})` }, H(`About ${d.status.pct}% ${d.status.key === 'high' ? 'more' : 'less'} at the bank than in your plan.`))) });
    if(shorts.length) groups.push({ title:'Short months', rows:shorts.filter(x => x.key !== v.key).slice(0, 2).map(x => door(H(`${monLong(x.key)} runs short`), { text:'Short', kind:'ruby' }, { label:'See why on Forecast', onclick:"NLM.tab('forecast')" })) });
    if(window.NLT && NLT.entry) groups.push({ title:'Plan together', rows:[door(H(NLT.entry()), null, { label:'Propose a change', onclick:'NLT.add(true)' }, H('It is saved only when the other person says yes.'))] });
    if(!txs().length) groups.push({ title:'Bank file', rows:[door('No bank file yet, so lines show your plan only.', { text:'Plan only', kind:'grey' }, { label:'Add a bank file', onclick:'NLM.pickFile()' })] });
    const button = fix ? (fixPrepared(v.key) ? { label:'See the prepared fix', onclick:'NLM.seeFix()' } : { label:`Prepare a fix for ${monLong(v.key)}`, onclick:`NLM.proposeFix('${v.key}')` }) : diffs.length ? { label:`Prepare ${diffs.length} change${diffs.length > 1 ? 's' : ''} from the bank`, onclick:'NLM.proposeBank()' } : { label:'Add a line', onclick:'NLM.addLine()' };
    return { headline, graphic, groups, button };
  }
  // Fun Fund balance and savings adding up, 12 months on from a month (the
  // same picture as Today's chart). The engine's chain runs 23 months ahead,
  // so any month of the forecast can be projected a full 12 months.
  function aheadChart(start){
    const chain = (typeof _get13MonthChain === 'function' ? _get13MonthChain() : get12Months());
    const ms = chain.slice(start, start + 12); if(ms.length < 2) return '';
    const run = ms.map(m => Number(m.funFund) || 0);
    let c = 0; const sav = ms.map(m => (c += Number(m.savings) || 0));
    const n = ms.length - 1, lo = run.indexOf(Math.min(...run));
    const fn = (w, h) => {
      const T = NLP.ticks(Math.min(0, ...run), Math.max(1, ...run, ...sav), 3, v => v === 0 ? '0' : NLP.moneyShort(v));
      const xt = ms.map((x, i) => [i, monShort(x.key)]).filter((_, i) => i === 0 || i === n || i % 3 === 0 && n - i >= 2);
      return NLP.chart({ w, h, x:[0, n], y:[T.min, T.max], pad:{ l:56, r:10, t:16, b:22 }, yt:T.ticks, xt, label:'Fun Fund balance and savings, 12 months ahead',
        hover:{ n:ms.length, x:i => i, title:i => monLong(ms[i].key), rows:i => [{ name:'Fun Fund balance', value:money(run[i]), color:'var(--nl-accent)' }, { name:'Savings so far', value:money(sav[i]), color:'#48639A' }],
          y:i => [{ v:run[i], color:'var(--nl-accent)' }, { v:sav[i], color:'#48639A' }] },
        draw:({ sx, sy, line, area }) => {
          let g = `<line x1="${sx(0)}" x2="${sx(n)}" y1="${sy(0).toFixed(1)}" y2="${sy(0).toFixed(1)}" stroke="var(--nl-quiet)" stroke-width="1"/>`;
          if(Math.min(...run) < 0) g += `<path d="${area(run.map((v, i) => [i, Math.min(0, v)]), 0)}" fill="#B73A2E" opacity=".16"/>`;
          g += `<path d="${line(run.map((v, i) => [i, v]))}" fill="none" stroke="var(--nl-accent)" stroke-width="2.4" stroke-linejoin="round"/>`;
          g += `<path d="${line(sav.map((v, i) => [i, v]))}" fill="none" stroke="#48639A" stroke-width="2.1" stroke-linejoin="round"/>`;
          g += `<circle cx="${sx(n).toFixed(1)}" cy="${sy(sav[n]).toFixed(1)}" r="3.2" fill="#48639A"/>`;
          g += `<circle cx="${sx(lo).toFixed(1)}" cy="${sy(run[lo]).toFixed(1)}" r="3.6" fill="${run[lo] < 0 ? '#B73A2E' : 'var(--nl-accent)'}"/>`;
          g += `<text class="lab" x="${(sx(n) - 4).toFixed(1)}" y="${Math.max(11, sy(sav[n]) - 8).toFixed(1)}" text-anchor="end">Saved ${H(NLP.moneyShort(sav[n]))}</text>`;
          return g;
        } });
    };
    const neg = run.some(v => v < 0);
    const head = `${neg ? 'Fun Fund dips below zero' : 'Fun Fund stays above zero'}, lowest ${NLP.moneyShort(run[lo])} in ${monShort(ms[lo].key)}; savings reach ${NLP.moneyShort(sav[n])}.`;
    return `<div class="nlm-gl">${H(head)} 12 months from ${H(NLP.monthLabel(ms[0].key))}.</div>${NLP.chartBox(fn, 150, 'Fun Fund balance and savings, 12 months ahead')}${NLP.legend([{ label:'Fun Fund', color:'var(--nl-accent)' }, { label:'Savings', color:'#48639A' }])}`;
  }
  function overviewForecast(){
    const st = ui(), info = monthsInfo(), shorts = info.filter(x => x.short);
    const chosen = st.chosen && info.find(x => x.key === st.chosen);
    const graphic = aheadChart(chosen ? chosen.i : 0) || `<div class="nlm-gl">Fun Fund balance, next 12 months</div>${NLP.minibars(info.map(x => x.bal), [monShort(info[0].key), monShort(info[11].key)])}`;
    const fixRows = list => list.map(x => { const f = savingsFix(x); return f ? door(H(`Save less in ${monLong(x.key)} only`), fixBadge(x.key, f), fixLink(x.key)) : null; }).filter(Boolean);
    if(chosen){
      const groups = [];
      if(chosen.short){
        groups.push({ title:'Why', rows:[door(H(whyShort(chosen)[0].toUpperCase() + whyShort(chosen).slice(1) + '.'), { text:'Short', kind:'ruby' })] });
        const fr = fixRows([chosen]); if(fr.length) groups.push({ title:'A way to fix it, prepared for you', rows:fr });
      } else if(chosen.trip) groups.push({ title:'This month', rows:[door(H(`${tripNames(chosen.trips)} is paid from Fun Fund.`), { text:'Trip', kind:'amber' }, { label:'Open trips in Plans', onclick:"NLP.go('nl-plans')" })] });
      else groups.push({ title:'This month', rows:[door(chosen.m.hasOverride ? 'This month has its own changes.' : 'Same as your plan.', { text:'OK', kind:'green' })] });
      return { headline:chosen.short ? `${monLong(chosen.key)} runs short.` : `${monLong(chosen.key)} covers costs, saving and fun.`, graphic, groups,
        button:chosen.short && savingsFix(chosen) ? (fixPrepared(chosen.key) ? { label:'See the prepared fix', onclick:'NLM.seeFix()' } : { label:`Prepare a fix for ${monLong(chosen.key)}`, onclick:`NLM.proposeFix('${chosen.key}')` }) : { label:`Open ${monLong(chosen.key)}'s lines`, onclick:`NLM.goMonth('${chosen.key}')` } };
    }
    if(!shorts.length) return { headline:'No month runs short in the next 12.', graphic, groups:[{ title:'Trips', rows:info.filter(x => x.trip).map(x => door(H(`${monLong(x.key)}: ${tripNames(x.trips)}`), { text:'Trip', kind:'amber' }, { label:'Open its lines', onclick:`NLM.goMonth('${x.key}')` })) }], button:{ label:'Plan years ahead', onclick:"NLM.tab('years')" } };
    const groups = [];
    const fr = fixRows(shorts.slice(0, 1)); if(fr.length) groups.push({ title:'A way to fix it, prepared for you', rows:fr });
    groups.push({ title:shorts.length > 3 ? `Short months, first 3 of ${shorts.length}` : 'Short months', rows:shorts.slice(0, 3).map(x => door(H(monLong(x.key)), { text:'Short', kind:'ruby' }, { label:'Open its lines', onclick:`NLM.goMonth('${x.key}')` }, H(whyShort(x)[0].toUpperCase() + whyShort(x).slice(1) + '.'))) });
    return { headline:shorts.length === 1 ? `${monLong(shorts[0].key)} is the only short month.` : `${shorts.length} months run short.`, graphic, groups,
      button:fr.length ? (fixPrepared(shorts[0].key) ? { label:'See the prepared fix', onclick:'NLM.seeFix()' } : { label:`Prepare a fix for ${monLong(shorts[0].key)}`, onclick:`NLM.proposeFix('${shorts[0].key}')` }) : { label:`Open ${monLong(shorts[0].key)}'s lines`, onclick:`NLM.goMonth('${shorts[0].key}')` } };
  }
  function overviewYears(){
    if(ui().open && /^\d{4}$/.test(String(ui().open)) && document.getElementById('nlm-yamt-sav')) return yearEditOverview(+ui().open);
    if(String(ui().open || '').startsWith('m:') && document.getElementById('nlm-mamt-sav')) return monthEditOverview(String(ui().open).slice(2));
    const st = ui(), { rows, retireYear } = yearsModel();
    if(!rows.length) return { headline:'No years to show yet.', groups:[] };
    const changed = rows.filter(r => Object.values(r.source || {}).some(v => v === r.year));
    const shortY = rows.filter(r => r.net < 0);
    const graphic = `<div class="nlm-gl">Fun Fund each year, ${rows[0].year} to ${retireYear}</div>${NLP.minibars(rows.map(r => r.net), [String(rows[0].year), String(retireYear)])}`;
    if(String(st.chosen || '').startsWith('m:')){
      const key = String(st.chosen).slice(2), x = cyMonths().find(z => z.key === key);
      if(x){ const mon = monLong(key), r = monthEdRail({ inc:x.inc, cost:x.cost, sav:x.sav, trips:x.trips, left:x.left }, key);
        return { headline:x.left < 0 ? `${mon} runs short.` : `${mon}: ${money(x.left)} left for fun.`, graphic, groups:[{ title:`${mon}’s sum`, rows:[door(H(r.text), { text:r.badge, kind:r.kind })] }, ...(x.trips ? [{ title:'Trips', rows:[door(H(x.tripNames.join(', ')), { text:'Trip', kind:'amber' }, { label:'Open Plans', onclick:"NLP.go('nl-plans')" }, H(money(x.trips)))] }] : [])],
          button:{ label:`Open ${mon}’s lines`, onclick:`NLM.open('m:${key}')` }, links:[{ label:`Back to ${CY}`, short:'Back', onclick:`NLP.choose('${PANEL}','${CY}')` }] }; }
    }
    const chosen = st.chosen && rows.find(r => String(r.year) === String(st.chosen));
    if(chosen){
      const src = yearSource(chosen);
      return { headline:`${chosen.year}: ${src.text[0].toLowerCase() + src.text.slice(1)}.`, graphic, groups:[{ title:'This year', rows:[
        door(H(src.text), chosen.net < 0 ? { text:'Short', kind:'ruby' } : null, { label:chosen.year === CY ? `See its months` : `Change ${chosen.year}`, onclick:`NLM.open('${chosen.year}')` }, chosen.overrideMonths ? H(`${chosen.overrideMonths} month${chosen.overrideMonths > 1 ? 's have' : ' has'} its own changes.`) : ''),
        ...(chosen.year === retireYear ? [door('You retire this year. After it, your retirement budget takes over.', { text:'Retire', kind:'steel' }, { label:'Open Future', onclick:"NLP.go('nl-future')" })] : [])] }],
        button:{ label:chosen.year === CY ? (cyOpen() ? `Close ${CY}’s months` : `See ${CY} month by month`) : `Change ${chosen.year}`, onclick:`NLM.open('${chosen.year}')` } };
    }
    const groups = [];
    if(changed.length) groups.push({ title:'Years with their own changes', rows:changed.slice(0, 5).map(r => door(String(r.year), { text:'Changed', kind:'amber' }, { label:'Show in table', onclick:`NLP.choose('${PANEL}','${r.year}')` })) });
    if(shortY.length) groups.push({ title:'Short years', rows:shortY.slice(0, 3).map(r => door(String(r.year), { text:'Short', kind:'ruby' }, { label:'Show in table', onclick:`NLP.choose('${PANEL}','${r.year}')` })) });
    groups.push({ title:'Worth a look', rows:[door(`From ${retireYear + 1} your retirement budget takes over.`, { text:'Info', kind:'steel' }, { label:'Open Future', onclick:"NLP.go('nl-future')" })] });
    const headline = shortY.length ? `${shortY.length} year${shortY.length > 1 ? 's run' : ' runs'} short before you retire.` : changed.length ? `${changed.length} year${changed.length > 1 ? 's have' : ' has'} its own changes; later years follow them.` : `Every year follows your plan until you retire in ${retireYear}.`;
    const next = rows.find(r => r.year > CY) || rows[0];
    return { headline, graphic, groups, button:{ label:`Change ${next.year}`, onclick:`NLP.choose('${PANEL}','${next.year}');NLM.open('${next.year}')` } };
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
    if(!all.length) return { headline:'No changes yet.', groups:[{ title:'How changes arrive', rows:[door('You change a line yourself on Plan or Years ahead.', { text:'You', kind:'grey' }), door('Or Horizon prepares a change and you press Apply.', { text:'Horizon', kind:'steel' })] }], button:{ label:'Open the plan', onclick:"NLM.tab('plan')" } };
    const nH = all.filter(e => e.by !== 'You').length, today = all.filter(e => new Date(e.at).toDateString() === new Date().toDateString()).length;
    const graphic = NLP.counts([{ value:all.length, label:'changes' }, { value:nH, label:'by Horizon' }, { value:today, label:'today', kind:today ? 'ok' : '' }]);
    const e = st.chosen && all.find(x => String(x.id) === String(st.chosen));
    const groups = [];
    if(e){
      groups.push({ title:'Chosen change', rows:e.items.map(t => door(H(t), e.undone ? { text:'Undone', kind:'grey' } : { text:'Saved', kind:'green' }))
        .concat(e.by !== 'You' ? [door('Prepared by Horizon from your message.', { text:'Horizon', kind:'steel' }, { label:'See the conversation', onclick:"nlFlip('chat')" }, e.ask ? NLP.quote(String(e.ask).slice(0, 120)) : '')] : []) });
    }
    groups.push({ title:'Effect', rows:[door('Forecast and Years ahead already show the latest plan.', null, { label:'See it on Forecast', onclick:"NLM.tab('forecast')" })] });
    const latest = all[0];
    const button = u.ok ? { label:'Undo the latest change', onclick:'nlUndo()' } : { label:'Undo the latest change', disabledWhy:latest.undone ? 'The latest change is already undone.' : u.why };
    return { headline:`${all.length} change${all.length > 1 ? 's' : ''} so far. ${nH} ${nH === 1 ? 'was' : 'were'} prepared by Horizon.`, graphic, groups, button };
  }
  function overview(){
    const tab = ui().tab || 'plan';
    const o = tab === 'forecast' ? overviewForecast() : tab === 'years' ? overviewYears() : tab === 'bank' ? overviewBank() : tab === 'history' ? overviewHistory() : overviewPlan();
    return o;
  }

  NLP.register({ panel:PANEL, section:'money', label:'Money plan', render, overview });

  NLP.css('nl-money-css', `
#panel-nl-money .nlm-fc-top { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1.7fr); gap:14px; align-items:stretch; }
#panel-nl-money .nlm-fc-top > .nl-cc { margin-bottom:14px; }
@container (max-width:900px){ #panel-nl-money .nlm-fc-top { grid-template-columns:minmax(0,1fr); } }
#panel-nl-money .nlm-flow { display:flex; flex-direction:column; gap:2px; margin-top:6px; }
#panel-nl-money .nlm-flow-row { display:grid; grid-template-columns:minmax(0,9.5em) minmax(60px,1fr) max-content; gap:10px; align-items:center; padding:4px 0; font-size:13px; }
#panel-nl-money .nlm-flow-l { min-width:0; line-height:1.25; }
#panel-nl-money .nlm-flow-l b { display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; font-weight:500; overflow:hidden; overflow-wrap:anywhere; }
#panel-nl-money .nlm-flow-l span { display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; font-size:11.5px; color:var(--nl-detail); overflow:hidden; overflow-wrap:anywhere; }
#panel-nl-money .nlm-flow-track { position:relative; height:14px; border-radius:3px; background:#F4F4F6; }
#panel-nl-money .nlm-flow-bar { position:absolute; top:0; bottom:0; border-radius:3px; }
#panel-nl-money .nlm-flow-zero { position:absolute; top:-3px; bottom:-3px; width:1px; background:var(--nl-quiet); z-index:1; }
#panel-nl-money .k-in { background:var(--nl-accent); opacity:.85; }
#panel-nl-money .k-cost { background:var(--nlm-cost); }
#panel-nl-money .k-trip { background:#C9A56A; }
#panel-nl-money .k-carry { background:#E3A89F; }
#panel-nl-money .k-save { background:#48639A; opacity:.85; }
#panel-nl-money .k-left { background:var(--nlm-fun); }
#panel-nl-money .k-short { background:var(--nlm-short); }
#panel-nl-money .nlm-flow-v { font-variant-numeric:tabular-nums; white-space:nowrap; text-align:right; color:var(--nl-ink); }
#panel-nl-money .nlm-flow-v.neg { color:#8F2A22; font-weight:600; }
#panel-nl-money .nlm-flow-end { border-top:1px solid var(--nl-line); margin-top:4px; padding-top:8px; }
#panel-nl-money .nlm-flow-end b { font-weight:600; }

#panel-nl-money { --nlm-cost:#C9CED8; --nlm-fun:#9FD2BF; --nlm-short:#E3A49C; --nlm-retire:#8A5A0A; }
#panel-nl-money .nlm-mon { display:inline-flex; align-items:center; gap:4px; }
#panel-nl-money .nlm-mon .nl-gp { padding:6px 10px; }
#panel-nl-money .nlm-mon .nl-gp:disabled { color:var(--nl-edge); cursor:default; background:var(--nl-pill); }
#panel-nl-money .nlm-mon-l { font:500 13px var(--nl-sans); white-space:nowrap; min-width:64px; text-align:center; font-variant-numeric:tabular-nums; }
#panel-nl-money .nl-head { flex-wrap:nowrap; }
#panel-nl-money .nlm-wide { display:inline-flex; gap:8px; align-items:center; }
#panel-nl-money .nlm-chiprow { display:flex; align-items:flex-start; gap:12px; }
#panel-nl-money .nlm-chiprow .nl-chips { flex:1; min-width:0; }
#panel-nl-money .nlm-narrow { display:none; margin-top:-3px; flex-shrink:0; }
@media (max-width:1340px){ #panel-nl-money .nlm-wide { display:none; } #panel-nl-money .nlm-narrow { display:block; } }
#panel-nl-money .nl-head .nl-tabs-row { flex:1 1 auto; }
#panel-nl-money table.nl-tbl .nlm-type { width:76px; color:var(--nl-detail); font-size:13px; }
#panel-nl-money table.nl-tbl .nlm-st { width:134px; }
#panel-nl-money .nlm-was { color:var(--nl-detail); font-size:13px; }
#panel-nl-money .nlm-savehint { margin:0 8px 0 0; }
#panel-nl-money .nlm-yed .nlm-ygrp { font:500 11.5px/1.4 var(--nl-sans); letter-spacing:.07em; text-transform:uppercase; color:var(--nl-quiet); margin:14px 0 2px; }
#panel-nl-money .nlm-yed .nlm-yline { display:grid; grid-template-columns:minmax(0,1fr) auto 190px auto; gap:8px 16px; align-items:center; padding:6px 0; border-bottom:1px solid var(--nl-line); max-width:960px; }
#panel-nl-money .nlm-yed .nlm-yscope button { padding:3px 10px; font-size:12.5px; }
#panel-nl-money .nlm-ytot { max-width:860px; }
#panel-nl-money table.nl-tbl tr.nlm-sumr td { background:#FAFAFB; padding-top:7px; padding-bottom:7px; cursor:default; }
#panel-nl-money table.nl-tbl tr.nlm-sumr.first td { border-top:2px solid var(--nl-edge); }
#panel-nl-money table.nl-tbl tr.nlm-sumr td.nlm-sg { font-size:15px; color:var(--nl-quiet); text-align:center; }
#panel-nl-money table.nl-tbl tr.nlm-sumr.tot td { background:var(--nl-chosen); }
#panel-nl-money table.nl-tbl tr.nlm-sumr.tot td.r { font-weight:600; }
#panel-nl-money table.nl-tbl tr.nlm-sumr.tot.neg td { background:#FBE5E3; color:#8F2A22; }
#panel-nl-money table.nl-tbl tr.nlm-sumbar td { border-bottom:0; padding-top:4px; cursor:default; }
#panel-nl-money .nlm-ybar, #panel-nl-money .nlm-ykey, #panel-nl-money .nlm-yrail { max-width:860px; }
#panel-nl-money table.nl-tbl .nlm-yrc { color:var(--nl-quiet); }
#panel-nl-money table.nl-tbl tr.nlm-mrow td:nth-child(2) { padding-left:26px; }
#panel-nl-money .nlm-yhint { font-size:12.5px; color:var(--nl-detail); white-space:nowrap; }
#panel-nl-money .nlm-yhint.nlm-yrsum { font-size:14px; font-weight:600; color:var(--nl-ink); text-align:right; font-variant-numeric:tabular-nums; }
#panel-nl-money table.nl-tbl tr.nlm-sumr.tot.neg td.nlm-yrc.ok { color:var(--nl-ink, #1a1a1a); }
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
#panel-nl-money .nlm-foot { margin:10px 0 0; }
#panel-nl-money .nlm-neg { color:#8F2A22; }
#panel-nl-money .nlm-pos { color:#1F4D3B; }
#panel-nl-money .nlm-m0 { margin:0; }
#panel-nl-money .nlm-bw { font-family:var(--nl-serif); font-weight:600; }
#panel-nl-money .nlm-when { color:var(--nl-detail); font-size:13px; }
#panel-nl-money tr.nlm-ed > td { background:var(--nl-ground); border-bottom:1px solid var(--nl-line); padding-top:4px; padding-bottom:12px; }
#panel-nl-money .nlm-edbox { max-width:720px; }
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
#panel-nl-money svg .nlm-cost { fill:var(--nlm-cost); }
#panel-nl-money svg .nlm-saved { fill:var(--nl-accent); }
#panel-nl-money svg .nlm-fun { fill:var(--nlm-fun); }
#panel-nl-money svg .nlm-short { fill:var(--nlm-short); }
#panel-nl-money svg .nlm-retire { stroke:var(--nlm-retire); stroke-width:2; }
#panel-nl-money .nlm-cb { display:grid; grid-template-columns:minmax(90px,160px) minmax(0,1fr) auto; gap:12px; align-items:center; padding:3px 0; font-size:13px; }
#panel-nl-money .nlm-cbn { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
#panel-nl-money .nlm-cbt { height:10px; background:var(--nl-pill); border-radius:3px; overflow:hidden; }
#panel-nl-money .nlm-cbt i { display:block; height:100%; background:var(--nl-accent); opacity:.8; }
#panel-nl-money .nlm-cbv { text-align:right; font-variant-numeric:tabular-nums; white-space:nowrap; min-width:80px; }
#panel-nl-money .nlm-emptybank { max-width:760px; margin:0 auto; padding:18px 0; }
html.nl .nlm-pie { display:flex; justify-content:center; margin:6px 0 2px; }
html.nl .nlm-pie svg { max-width:100%; height:auto; overflow:visible; }
html.nl .nlm-pie path { transition:transform .18s ease, opacity .18s ease; cursor:default; }
html.nl .nlm-pie-t { text-align:center; }
html.nl .nlm-pie .nlm-pie-big { font:600 20px var(--nl-serif); fill:var(--nl-ink); }
html.nl .nlm-pie .nlm-pie-sm { font:12px var(--nl-sans); fill:var(--nl-detail); }
@media (prefers-reduced-motion: reduce){ html.nl .nlm-pie path { transition:none; } }
#panel-nl-money .nlm-emptybank .nl-cs { font-size:13.5px; margin:6px 0 4px; }
#panel-nl-money .nlm-paste { margin-top:18px; align-items:start; }
#panel-nl-money .nlm-paste textarea { border:0; border-bottom:1px solid var(--nl-edge); font:13px/1.5 ui-monospace,Menlo,monospace; resize:vertical; min-height:72px; }
html.nl .nl-side .nlm-gl { font-size:12.5px; color:var(--nl-detail); margin:0 0 6px; }
html.nl .nl-side .nlm-gl + .nl-minibars + .nl-mbl, html.nl .nl-side .nlm-cap + .nlm-gl { margin-top:4px; }
html.nl .nl-side .nlm-cap { height:8px; background:var(--nl-pill); border-radius:999px; overflow:hidden; margin-bottom:4px; }
html.nl .nl-side .nlm-cap i { display:block; height:100%; background:var(--nl-accent); }
`);
})();
