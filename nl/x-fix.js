/* ══ NEW LOOK (L+S) · Ways to fix a short month, and the 12-month chart ════
   One model shared by Today, Money · Next 12 months and Money · Trips:
   which months end below zero, which trip causes it, and the ways out. Every
   way is worked out by the app's own engine on a copy of the plan
   (NLP.whatIf + get12Months), drawn on the chart, and only then prepared
   with NLP.propose, which waits for the person's yes. Nothing is saved here.  */
(function(){
  'use strict';
  if(!window.NLP) return;
  const F = window.NLFX = {}, H = NLP.h;
  const num = v => Number(v) || 0, money = v => NLP.money(v), clone = v => JSON.parse(JSON.stringify(v));
  const st = () => NLP.ui('fix');
  const long = k => { const m = /^(\d{4})-(\d{2})/.exec(k || ''); return m ? new Date(+m[1], +m[2] - 1, 1).toLocaleString('en-GB', { month:'long' }) : ''; };
  F.monthLong = long;
  const keyOf = e => String((e && e.date) || '').slice(0, 7);
  // "Start from" on Next 12 months: how many months ahead the 12 months begin. 0 (today) everywhere else in the app.
  F.MAX = 12;
  F.from = () => onChart() ? Math.max(0, Math.min(F.MAX, num(NLP.ui('nl-money').from))) : 0;
  F.months = () => { const a = F.from(); return a ? (a + 12 > 23 ? hzLongChain() : _get13MonthChain()).slice(a, a + 12) : get12Months(); };
  // What is saved before the first month shown.
  F.before = () => savedSoFar() + (F.from() ? _get13MonthChain().slice(0, F.from()).reduce((t, m) => t + num(m.savings), 0) : 0);
  // From a later month the year is said too: "May 2028".
  const when = k => long(k) + (F.from() ? ' ' + k.slice(0, 4) : '');
  const bals = () => F.months().map(m => num(m.funFund));
  const shortsOf = b => b.filter(x => x < -0.5).length;
  const plural = (n, a, b) => n === 1 ? a : b;
  F.names = list => list.length < 2 ? (list[0] || '') : list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1];

  let cache = { sig:null, vals:{} };
  F.model = function(){
    const sig = JSON.stringify([CY, CM, state.currency, state.trips, state.baseIncome, state.baseExpenses, state.baseSavings, state.lineEnds, state.lineInfo, state.home, state.monthlyOverrides, state.yearlyBases, state.carryOverrides || null, state.planThen || null, state.funFundStarts || null, state.currentAge, state.retirementAge]);
    const a = F.from(); if(cache.sig === sig && cache.vals[a]) return cache.vals[a];
    const months = F.months().map(m => ({ key:m.key, inc:num(m.pureIncome), out:num(m.pureExpenses), sav:num(m.savings), freed:num(m.freed), bal:num(m.funFund) }));
    const keys = months.map(m => m.key), bal = months.map(m => m.bal), shorts = months.filter(m => m.bal < -0.5);
    const lo = bal.indexOf(Math.min(...bal));
    const val = { months, keys, bal, shorts, lo, cause:shorts.length ? causeOf(keys, bal) : null, options:[] };
    val.options = shorts.length ? optionsOf(val) : [];
    if(cache.sig !== sig) cache = { sig, vals:{} };
    cache.vals[a] = val;
    return val;
  };
  // The trip month that empties the fund: the trip with the most to pay between last month and the first short month (or the lowest).
  function causeOf(keys, bal){
    const firstShort = bal.findIndex(x => x < -0.5), lo = bal.indexOf(Math.min(...bal));
    const from = (() => { const [y, m] = keys[0].split('-').map(Number); const d = new Date(y, m - 2, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; })();
    const pick = upto => { let best = null;
      (state.trips || []).forEach(t => { const by = {}; (t.expenses || []).forEach(e => { const k = keyOf(e); if(k >= from && k <= upto && num(e.amount) > 0) (by[k] = by[k] || []).push(e); });
        Object.keys(by).forEach(k => { const total = by[k].reduce((s, e) => s + num(e.amount), 0); if(!best || total > best.total) best = { id:t.id, name:t.name || 'A trip', key:k, total, costs:by[k].map(e => ({ id:e.id, name:e.name || 'the cost', amount:num(e.amount) })).sort((a, b) => b.amount - a.amount) }; }); });
      return best; };
    const c = pick(keys[firstShort]) || pick(keys[lo]); if(!c) return null;
    c.i = keys.indexOf(c.key);
    // Only a trip that is really behind it: without it, fewer months are short.
    const without = NLP.whatIf(s => { const t = (s.trips || []).find(x => x.id === c.id); if(t) t.expenses.forEach(e => { if(keyOf(e) === c.key) e.amount = 0; }); }, bals);
    if(shortsOf(without) >= shortsOf(bal)) return null;
    c.fixesAll = shortsOf(without) === 0;
    return c;
  }
  function optionsOf(M){
    const out = [], c = M.cause, base = shortsOf(M.bal);
    const add = (o, mut) => { const b = NLP.whatIf(mut, bals), n = shortsOf(b); if(n > base || (n === base && Math.min(...b) <= Math.min(...M.bal) + 1)) return false; out.push(Object.assign({ bal:b, shorts:n }, o)); return true; };
    const inTrip = (s, fn) => { const t = (s.trips || []).find(x => x.id === c.id); if(t) t.expenses.forEach(fn); };
    if(c && c.i >= 0){
      // Pay later: the biggest cost, or all of that month's costs when one is not enough.
      const later = ids => { let best = null; for(let i = c.i + 1; i < M.keys.length; i++){ const b = NLP.whatIf(s => inTrip(s, e => { if(ids.includes(e.id)) e.date = M.keys[i]; }), bals), n = shortsOf(b); if(!best || n < best.n) best = { i, n }; if(!n) break; } return best; };
      let ids = [c.costs[0].id], w = later(ids);
      if(c.costs.length > 1 && (!w || w.n)){ const all = c.costs.map(x => x.id), w2 = later(all); if(w2 && (!w || w2.n < w.n)){ ids = all; w = w2; } }
      if(w){ const to = M.keys[w.i], one = ids.length === 1, what = one ? c.costs[0].name.charAt(0).toLowerCase() + c.costs[0].name.slice(1) : 'the trip’s costs';
        add({ id:'later', label:`Pay ${/^(the|my|our) /i.test(what) || !one ? what : 'the ' + what} in ${when(to)}`, sub:one ? 'Only if they agree to wait' : `All ${ids.length} costs move, if they can wait`, at:w.i,
          changes:c.costs.filter(x => ids.includes(x.id)).map(x => ({ kind:'set_trip_cost', trip:c.name, cost:x.name, to_month:to, why:`Paid in ${when(to)}, the Fun Fund has had time to fill up again.` })) },
          s => inTrip(s, e => { if(ids.includes(e.id)) e.date = to; })); }
    }
    // Save less in the first short month only.
    const f = M.shorts[0];
    if(f.sav > 0){
      const keep = Math.max(0, Math.floor(f.sav + f.bal)), stays = f.sav - keep;
      add({ id:'save', label:keep ? `Save ${money(keep)} in ${when(f.key)}, not ${money(f.sav)}` : `Save nothing in ${when(f.key)}`, sub:`${money(stays)} stays in the Fun Fund`,
        changes:[{ kind:'set_savings', where:'month', month:f.key, amount:keep, why:`${when(f.key)} ends short. What is not saved that month stays in the Fun Fund.` }] },
        s => { s.monthlyOverrides = s.monthlyOverrides || {}; (s.monthlyOverrides[f.key] || (s.monthlyOverrides[f.key] = {})).savings = keep; });
    }
    if(c && c.i >= 0){
      // Spend less on that month of the trip: the most the fund can carry.
      const need = -Math.min(...M.bal.slice(c.i)), step = c.total > 20000 ? 1000 : 100, to = Math.floor((c.total - need) / step) * step;
      if(to > 0){ let cut = c.total - to; const amt = {}; c.costs.forEach(x => { const less = Math.min(cut, x.amount); cut -= less; amt[x.id] = Math.round(x.amount - less); });
        add({ id:'trim', label:`Spend ${money(to)} on the trip in ${when(c.key)}, not ${money(c.total)}`, sub:`The most ${when(c.key)} can carry`,
          changes:c.costs.filter(x => amt[x.id] !== x.amount).map(x => ({ kind:'set_trip_cost', trip:c.name, cost:x.name, amount:amt[x.id], why:`The most the Fun Fund can carry in ${when(c.key)}.` })) },
          s => inTrip(s, e => { if(amt[e.id] != null) e.amount = amt[e.id]; })); }
    }
    // Nothing clears every month yet: save a little less each month until the lowest one.
    if(!out.some(o => !o.shorts)){
      const upto = M.months.slice(0, M.lo + 1), need = -M.bal[M.lo], per = Math.ceil(need / upto.length / 100) * 100;
      if(upto.every(m => m.sav >= per)) add({ id:'less', label:`Save ${money(per)} less a month until ${when(M.keys[M.lo])}`, sub:'Then your saving is back to normal',
        changes:upto.map(m => ({ kind:'set_savings', where:'month', month:m.key, amount:Math.round(m.sav - per), why:`Keeps the Fun Fund above zero until ${when(M.keys[M.lo])}.` })) },
        s => { s.monthlyOverrides = s.monthlyOverrides || {}; upto.forEach(m => { (s.monthlyOverrides[m.key] || (s.monthlyOverrides[m.key] = {})).savings = Math.max(0, Math.round(m.sav - per - m.freed)); }); });
    }
    return out;
  }
  F.picked = function(){ const M = F.model(), id = st().pick; return id ? M.options.find(o => o.id === id) || null : null; };
  // The months as shown now: the plan, or the way out being tried.
  F.bal = () => { const p = F.picked(); return p ? p.bal : F.model().bal; };
  F.shorts = () => shortsOf(F.bal());
  // Savings: what is put aside each month, and adding up from the first month shown. It starts from "Saved so far" (Future, Accounts). The other accounts' money is not in it.
  const sumUp = a => { let t = 0; return a.map(x => t += x); };
  F.sav = () => { const p = F.picked(); return F.model().months.map(m => { const c = p && p.changes.find(x => x.kind === 'set_savings' && x.month === m.key); return c ? num(c.amount) : m.sav; }); };
  F.put = () => { const b = F.before(); return sumUp(F.sav()).map(v => v + b); };
  F.pick = id => { st().pick = id || null; if(window.nlLeaf && nlLeaf()) nlCloseLeaf(); NLP.rerender();
    // "Watch the chart": on a small screen it sits under the list, so bring the whole chart into view.
    const ch = document.querySelector('.panel.active .nl-bars'), c = ch && ch.closest('.content'); if(!ch || !c) return; const r = ch.getBoundingClientRect(), b = c.getBoundingClientRect(); if(r.bottom > b.bottom || r.top < b.top + NLP.headH()) c.scrollTop += r.bottom - b.bottom + 24; };
  F.prepare = function(){
    const p = F.picked(); if(!p) return;
    const r = NLP.propose(p.label + '.', clone(p.changes));
    if(r && r.error) NLP.toast('Nothing was prepared: ' + r.error, 'warn'); else { st().ready = p.id; NLP.toast('Prepared. Nothing is saved until you press Apply.'); NLP.refreshPanel(); }
  };

  // ── The chart: the Fun Fund at the end of each month ──────────────────────
  const k = v => { const r = (typeof rate === 'function' ? Number(rate()) : 1) || 1, x = v * r / 1000; return (x < 0 ? '−' : '') + (Math.abs(x) < 10 && Math.round(x * 10) % 10 ? Math.abs(x).toFixed(1) : Math.abs(Math.round(x)).toLocaleString('en-GB').replace(/,/g, '\u00a0')) + 'k'; };
  // o.sav: the savings instead (what is put aside, adding up). o.press(key) makes each month a button; o.lit is the month chosen.
  F.chart = function(o){
    o = o || {};
    const M = F.model(), p = F.picked(), sav = !!o.sav, v = sav ? F.put() : F.bal(), was = sav ? sumUp(M.months.map(m => m.sav)).map(v => v + F.before()) : M.bal, max = Math.max(1, ...v, ...was) , min = Math.min(0, ...v, ...was), span = (max - min) || 1, y = x => (max - x) / span * 100;
    const big = isBig(v);   // −1.4M, not −1 389k
    // Long amounts side by side would run into each other: then the first, the lowest and the last carry theirs.
    const lowAt = v.indexOf(Math.min(...v)), few = big && shortsOf(v) > 4;
    const name = sav ? 'Savings so far' : 'Fun Fund', tag = o.press ? 'button' : 'div';
    return `<div class="nl-bars${sav ? ' sav' : ''}" role="${o.press ? 'group' : 'img'}" aria-label="${sav ? 'Your savings, adding up month by month' : `The Fun Fund at the end of each month; ${shortsOf(v)} of 12 below zero`}">${v.map((x, i) => { const neg = x < -0.5, top = y(Math.max(x, 0)), hgt = Math.max(1.2, Math.abs(x) / span * 100), on = o.lit === M.keys[i], lab = (neg && (!few || i === 0 || i === lowAt)) || i === 11 || (p && p.at === i) || on;
      return `<${tag}${o.press ? ` type="button" class="b${on ? ' on' : ''}" aria-pressed="${on}" aria-label="${H(`${long(M.keys[i])}: ${money(x)}`)}" onclick="${H(o.press(M.keys[i]))}"` : ''} data-tip="${H(`${long(M.keys[i])} ${M.keys[i].slice(0, 4)}\n${name}: ${money(x)}${p ? `\nWithout this fix: ${money(was[i])}` : ''}`)}"><span class="p"><u style="top:${y(0)}%"></u><i class="${neg ? 'lo' : ''}" style="top:${top}%;height:${hgt}%"></i>${lab ? `<em class="${neg ? 'neg' : ''}" style="${neg ? `top:${top + hgt}%` : `bottom:${100 - top}%`}">${big ? short(x) : k(x)}</em>` : ''}</span><span class="m">${H(NLP.monthShort(M.keys[i]))}</span></${tag}>`; }).join('')}</div>`;
  };
  const short = v => { const r = (typeof rate === 'function' ? Number(rate()) : 1) || 1, a = Math.abs(v * r); return (v < 0 ? '−' : '') + (a >= 999500 ? (a / 1e6).toFixed(a >= 99.5e6 ? 0 : 1) + 'M' : Math.round(a / 1000) + 'K'); };
  const isBig = v => Math.max(...v.map(Math.abs)) * ((typeof rate === 'function' ? Number(rate()) : 1) || 1) >= 999500;
  F.unit = sav => (isBig(sav ? F.put() : F.bal()) ? 'in ' : 'thousand ') + NLX.curWord();
  F.showing = () => { const p = F.picked(); return p ? `. Showing: ${p.label}` : ''; };

  // ── The panel: what is behind it, and the ways out ───────────────────────
  // The 12-month chart is on Money, Next 12 months; the ways out also show on Today, which has no chart.
  const onChart = () => { const a = NLP.activePage(); return !!a && a.panel === 'nl-money' && NLP.ui(a.panel).tab === 'forecast'; };
  F.panel = function(){
    const M = F.model(), p = F.picked(), n = M.shorts.length, c = M.cause;
    // From a later month: the months before it can still be short, and that is said.
    const soon = F.from() ? shortsOf(get12Months().map(m => num(m.funFund))) : 0;
    if(!n) return { headline:F.from() ? 'None of these 12 months ends short.' : 'No month ends short.', graphic:`<p class="nl-say">The Fun Fund stays above zero ${F.from() ? 'in these 12 months' : 'for the next 12 months'}. The lowest is ${H(when(M.keys[M.lo]))}, at ${H(money(M.bal[M.lo]))}.${soon ? ` From today, ${soon} of the next 12 months still ${plural(soon, 'ends', 'end')} short.` : ''}</p>`, button:F.from() ? { label:`Open ${when(M.keys[0])}’s lines`, onclick:`NLM.goMonth('${M.keys[0]}')` } : { label:'See the next 12 months', onclick:"NLP.view('nl-money','forecast')" } };
    const now = p ? p.shorts : n, all = plural(n, when(M.shorts[0].key), `all ${n} short months`);
    const headline = !p ? (c ? (c.fixesAll ? `One trip causes ${n === 1 ? `the short month, ${when(M.shorts[0].key)}` : all}.` : `${H(c.name)} is the biggest reason for ${n === 1 ? 'the short month' : 'the short months'}.`) : `${n === 1 ? when(M.shorts[0].key) + ' ends' : n + ' months end'} short.`)
      : !now ? `That fixes ${all}.` : `That helps, but ${now === 1 ? when(M.keys[p.bal.findIndex(x => x < -0.5)]) + ' still ends' : now + ' months still end'} short.`;
    const why = c ? `${H(c.name)} costs ${H(money(c.total))} in ${when(c.key)}. ${c.i >= 0 ? `The Fun Fund ${M.bal[c.i] + c.total > 0 ? `only has ${H(money(M.bal[c.i] + c.total))} by then` : 'is empty by then'}.` : 'The gap carries into this month.'}`
      : `${when(M.shorts[0].key)} takes more than it has: ${H(money(M.shorts[0].out + M.shorts[0].sav))} goes out and ${H(money(M.shorts[0].inc))} comes in.`;
    const res = s => s ? NLP.badge(`${s} short ${plural(s, 'month', 'months')}`, s >= n ? 'ruby' : 'amber') : NLP.badge('Fits', 'green');
    const opt = (id, label, sub, s) => `<button type="button" class="nl-opt" aria-pressed="${(p ? p.id : '') === id}" onclick="NLFX.pick('${id}')"><span><b>${H(label)}</b><span class="sub">${H(sub)}</span></span>${res(s)}</button>`;
    const none = opt('', 'Leave it as it is', c ? `${money(c.total)} is paid in ${when(c.key)}` : 'The gap carries into the next month', n);
    const best = M.options.slice().sort((a, b) => a.shorts - b.shorts)[0];
    return { headline, own:!!p && st().ready !== p.id, graphic:`<p class="nl-say">${why}${M.options.length ? ' ' + (onChart() ? 'Press a way out and watch the chart.' : 'Press a way out to see what it does.') : ''}</p><div class="nl-grp" style="margin-top:14px"><h4>Ways to fix it</h4>${none}${M.options.map(o => opt(o.id, o.label, o.sub, o.shorts)).join('')}</div>${p && !onChart() ? `<p class="nl-say"><button class="nl-link" type="button" onclick="NLP.view('nl-money','forecast')">See it on the chart</button></p>` : ''}${M.options.length ? '' : `<p class="nl-say">No single change ${F.from() ? 'in these months' : 'this year'} is enough. Look at the lines that cost most.</p>`}`,
      button:p ? { label:'Prepare this change', onclick:'NLFX.prepare()' } : best ? { label:best.shorts ? 'Show what helps most' : 'Show a fix that works', onclick:`NLFX.pick('${best.id}')` } : { label:'See what goes out', onclick:"NLP.view('nl-money','plan')" } };
  };

  // ── Small pieces every table uses ────────────────────────────────────────
  // The name cell: a symbol or state mark, the name, a line under it.
  NLP.cell = (mark, name, sub, more) => `<div class="nl-cell${sub || more ? '' : ' mid'}">${mark || ''}<div><span class="nm">${H(name)}</span>${sub ? `<span class="sub">${H(sub)}</span>` : ''}${more || ''}</div></div>`;
  // A sum, line by line: [[label, amount], …]; the last line is the total when tot is set.
  NLP.receipt = (rows, tot) => `<div>${rows.map((r, i) => `<div class="nl-rc${tot && i === rows.length - 1 ? ' tot' : ''}"><span>${H(r[0])}</span><span class="${num(r[1]) < 0 && tot && i === rows.length - 1 ? 'neg' : ''}">${H(typeof r[1] === 'string' ? r[1] : money(r[1]))}</span></div>`).join('')}</div>`;

  NLP.css('nl-fix-css', `
.nl-bars { display:grid; grid-template-columns:repeat(12,minmax(0,1fr)); gap:clamp(4px,.9cqw,16px); height:clamp(210px,16vw,380px); margin-top:20px; }
.nl-bars > div { display:flex; flex-direction:column; min-width:0; }
.nl-bars .p { position:relative; flex:1; margin:16px 0; }
.nl-bars u { position:absolute; left:calc(clamp(4px,.9cqw,16px) / -2); right:calc(clamp(4px,.9cqw,16px) / -2); border-top:1px solid #B9BBC4; }
.nl-bars i { position:absolute; left:0; right:0; background:#2C8875; border-radius:3px 3px 0 0; } .nl-bars i.lo { background:#C2453B; border-radius:0 0 3px 3px; }
.nl-bars em { position:absolute; left:-8px; right:-8px; text-align:center; font:500 12px/16px var(--nl-sans); color:#23714D; white-space:nowrap; font-variant-numeric:tabular-nums; } .nl-bars em.neg { color:#8F2A22; }
.nl-bars.sav i { background:#6F86BF; } .nl-bars.sav em { color:#48639A; }
.nl-page .nl-bars > .b { display:flex; flex-direction:column; min-width:0; border:0; background:transparent; padding:0; margin:0; font:inherit; color:inherit; cursor:pointer; border-radius:6px; } .nl-page .nl-bars > .b:hover { background:#EEF8F4; } .nl-page .nl-bars > .b.on { background:var(--nl-chosen); } .nl-page .nl-bars > .b.on .m { color:var(--nl-ink); font-weight:600; }
.nl-bars .m { text-align:center; font-size:12px; color:var(--nl-detail); }
@container (max-width:560px){ .nl-bars em { font-size:11px; } .nl-bars .m { font-size:11px; } }
`);
})();
