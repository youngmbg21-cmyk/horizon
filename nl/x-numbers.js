/* ══ NEW LOOK (L+S) · The key numbers, for Today › Brain and Today › Terminal ═
   One list of every key number (KPI): its name, value and words come from the
   very same cards the pages show (NLP.cardsOf), so the two tabs can never say
   something else than the page. Here only the details are added: a sentence, a
   few lines, and which other numbers it is connected to.
     NLK.list()        the numbers, worked out once and kept until the plan changes
     NLK.panel(k, …)   the side panel of one number
     NLK.open(id)      the page the number lives on, with its line chosen
   Reads only. Nothing here changes the plan. Design rules: docs/LS-DESIGN.md. */
(function(){
  'use strict';
  if(!window.NLX || !NLP.cardsOf) return;
  const K = window.NLK = {}, H = NLP.h, X = NLX;
  const num = v => Number(v) || 0, M = v => NLP.money(Math.round(num(v))), MS = v => NLP.moneyShort(num(v)), pct = (a, b) => b > 0 ? Math.round(a / b * 100) : 0;
  const mon = k => NLFX.monthLong(k), many = (n, a, b) => n === 1 ? a : b, cap = s => s.charAt(0).toUpperCase() + s.slice(1);

  // The parts of the plan: name, colour on the dark screen, page.
  K.AREAS = {
    ret:['Retirement', '#AC9CFA', 'nl-future', 'runway'], mon:['This month', '#62D291', 'nl-money', 'plan'], nxt:['Next 12 months', '#E0CB8F', 'nl-money', 'forecast'], sav:['Saving', '#38CDB8', 'nl-money', 'plan'],
    yrs:['Years ahead', '#86B8EA', 'nl-money', 'years'], acc:['Accounts', '#F2B24C', 'nl-future', 'accounts'], trp:['Trips', '#F09274', 'nl-plans', 'trips'], wal:['Life wall', '#A7E8D8', 'nl-future', 'wall'], plc:['Places', '#E4ECEA', 'nl-plans', 'places'] };
  // id: area, the page its card is on, connected to.
  const MAP = {
    odds:['ret', 'nl-future/runway', ['lasts','pens','big','save']], lasts:['ret', 'nl-future/runway', ['odds','big']], work:['ret', 'nl-future/runway', ['odds','years']],
    cost:['mon', 'nl-money/plan', ['left','save']], trip:['mon', 'nl-money/plan', ['short','low','nofit','left']], left:['mon', 'nl-money/plan', ['trip','cost','low']],
    short:['nxt', 'nl-money/forecast', ['trip','low','back','yshort']], low:['nxt', 'nl-money/forecast', ['short','trip']], back:['nxt', 'nl-money/forecast', ['short','kept']],
    save:['sav', 'nl-money/plan', ['kept','big','odds']], kept:['sav', 'nl-money/forecast', ['save','back']],
    years:['yrs', 'nl-money/years', ['yshort','work']],
    big:['acc', 'nl-future/accounts', ['save','odds','add']], add:['acc', 'nl-future/accounts', ['big','save']], pens:['acc', 'nl-future/accounts', ['odds','lasts']],
    done:['trp', 'nl-plans/trips', ['nofit']], nofit:['trp', 'nl-plans/trips', ['trip','short']],
    wall:['wal', 'nl-future/wall', ['odds','years']], fit:['plc', 'nl-plans/places', ['cheap','odds']], cheap:['plc', 'nl-plans/places', ['fit']],
    // No card of their own: the amounts a page shows in its table (own() below).
    fund:['nxt', 'nl-money/forecast', ['left','low','cover']], saved:['sav', 'nl-money/forecast', ['save','net','cover']], cover:['mon', 'nl-money/forecast', ['fund','saved','cost']], net:['acc', 'nl-future/networth', ['saved','big']],
    // Only when a line has an end (nl/x-ends.js). Last in the list, so no other dot in Brain ever moves.
    endnext:['yrs', 'nl-money/years', ['endfree','cost']], endfree:['yrs', 'nl-money/years', ['endnext','fund']], enddebt:['yrs', 'nl-money/years', ['endnext','net']], endinc:['yrs', 'nl-money/years', ['endlow','odds']], endlow:['yrs', 'nl-money/years', ['yshort','endinc']], yshort:['yrs', 'nl-money/years', ['short','trip','years']],
    // Only when a home is typed (nl/x-home.js).
    own:['acc', 'nl-future/networth', ['net','mend']], mend:['acc', 'nl-future/networth', ['own','enddebt','cost']] };
  // The four big amounts, with the same rules as their lines in Today › Terminal.
  function own(m, x){
    const t = m.t, h = NLP.homeOf ? NLP.homeOf() : { value:0, mortgage:0 }, acc = getInvestmentAssets().reduce((s, a) => s + num(a.balance), 0), sav = savedSoFar() + num(x.months[0].sav), fund = num(x.bal[0]), cost = t.cost - t.trips, cov = cost > 0 ? Math.max(0, fund + sav) / cost : null, net = savedSoFar() + acc + h.value - h.mortgage, n = x.shorts.length;
    return { h, acc, sav, fund, cost, cov, net,
      cards:{ fund:{ label:'Fun Fund', value:M(fund), note:`at the end of ${mon(m.v.key)}`, noteTone:fund < -.5 ? 'ruby' : n ? 'amber' : '' }, saved:{ label:'Savings', value:M(sav), note:`at the end of ${mon(m.v.key)}` },
        cover:cov == null ? null : { label:'Costs covered', value:`${cov.toFixed(1)} months`, note:'by the Fun Fund and savings', noteTone:cov < 1 ? 'amber' : '' }, net:{ label:'Net worth', value:MS(net), note:h.value || h.mortgage ? 'what you own minus what you owe' : 'without a home', noteTone:net < 0 ? 'ruby' : '' } } };
  }
  K.IDS = Object.keys(MAP);
  const NAME = { done:'Trips done', add:'Accounts added to', years:'Years that fit' };

  // What is said about each number: { head, bar:[filled, of], rows:[[name, value]] }.
  const TELL = {
    fund(c, d){ const x = d.x, n = x.shorts.length; return { head:n ? `${n} ${many(n, 'month ends', 'months end')} below zero.` : 'The Fun Fund stays above zero.', bar:[12 - n, 12], rows:[['Lowest month', `${mon(x.keys[x.lo])}, ${M(x.bal[x.lo])}`], [`In ${mon(x.keys[11])}`, M(x.bal[11])]] }; },
    saved(c, d){ return { head:d.put > 1 ? `Savings grow to ${M(savedSoFar() + d.put)} by ${mon(d.x.keys[11])}.` : `Savings stay at ${M(savedSoFar())}. Nothing is added.`, rows:[['Saved so far', savedSoFar() ? M(savedSoFar()) : 'Not given'], ['Added this month', M(d.x.months[0].sav)]] }; },
    cover(c, d){ return { head:d.o.cov < 1 ? 'Less than one month of costs is covered.' : `${d.o.cov.toFixed(1)} months of costs are covered.`, bar:[Math.min(12, Math.round(d.o.cov)), 12], rows:[['Saved so far', savedSoFar() ? M(savedSoFar()) : 'Not given'], ['Added this month', M(d.x.months[0].sav)], ['Fun Fund', M(d.o.fund)], ['One month of costs', M(d.o.cost)], ['Not counted', 'Your other accounts']] }; },
    net(c, d){ const o = d.o; return { head:o.net < 0 ? 'You owe more than you own.' : `You own ${MS(o.net)}${o.h.value || o.h.mortgage ? ' after what you owe' : ', without a home'}.`, rows:[['Savings and accounts', MS(savedSoFar() + o.acc)], ['Home', o.h.value ? MS(o.h.value) : 'Not set'], ['Still owed', o.h.mortgage ? MS(o.h.mortgage) : 'Not set']] }; },
    odds(c, d){ const p = d.f.pct, L = d.f.lifeExp; if(p == null) return { head:'Your odds are not known yet.', rows:[['Missing', 'What you will spend when retired']] };
      return { head:`${p} of 100 futures last to ${L}.`, bar:[p, 100], rows:[['Tried', '1 000 different futures'], ['Money runs out in', `${100 - p} of 100`]].concat(d.pens ? [['Pensions counted', String(d.pens)]] : [['Not counted yet', 'Your pensions']]) }; },
    lasts(c, d){ const out = d.f.runout && d.f.runout < d.f.lifeExp; return { head:out ? `Your money runs out at ${d.f.runout}.` : 'Your money outlives the plan.', bar:[out ? Math.max(0, d.f.runout - d.f.retAge) : 1, out ? Math.max(1, d.f.lifeExp - d.f.retAge) : 1], good:true, rows:[['The plan runs until', `Age ${d.f.lifeExp}`], out ? ['Years too few', String(d.f.lifeExp - d.f.runout)] : [`Left at ${d.f.lifeExp}`, MS(d.f.atEnd)], ['When you stop work', MS(d.f.atRet)]] }; },
    work(c, d){ const y = Math.max(0, d.f.retAge - d.f.cur); return { head:y ? `${y} ${many(y, 'year', 'years')} until you stop.` : 'You have stopped working.', bar:[d.f.cur, d.f.retAge], rows:[['You are', String(d.f.cur)], ['You stop at', `${d.f.retAge}, in ${CY + y}`]] }; },
    cost(c, d){ const t = d.m.t, big = d.m.rows.filter(r => r.kind === 'line' && r.list === 'expenses').sort((a, b) => b.amount - a.amount)[0]; return { head:`Costs take ${c.value} of what comes in.`, bar:[pct(t.cost - t.trips, t.inc), 100], rows:[['Comes in', M(t.inc)], ['Costs', M(t.cost - t.trips)]].concat(big ? [['Biggest line', big.name]] : []) }; },
    trip(c, d){ const t = d.m.t, ts = d.m.trips; return { head:`${ts.length > 1 ? 'Trips take' : 'One trip takes'} ${c.value} of what comes in in ${mon(d.m.v.key)}.`, bar:[pct(t.trips, t.inc), 100], rows:ts.map(x => [x.name, M(x.total)]).concat([['Paid', `In ${mon(d.m.v.key)}, just once`]]) }; },
    left(c, d){ const t = d.m.t, n = mon(d.m.v.key); return { head:t.left < 0 ? `${n} spends more than comes in.` : `${n} leaves ${M(t.left)} for fun.`, bar:[t.left < 0 ? 100 : pct(t.left, t.inc), 100], rows:[['Comes in', M(t.inc)], ['Costs', M(t.cost - t.trips)]].concat(t.trips ? [['Trips', M(t.trips)]] : [], [['Saving', M(t.sav)], ['Fun Fund after', M(t.end)]]) }; },
    short(c, d){ const x = d.x, n = x.shorts.length, last = n ? x.shorts[n - 1].key : ''; const o = n && x.options.slice().sort((a, b) => a.shorts - b.shorts)[0];
      return { head:n ? `${n} of 12 months ${many(n, 'ends', 'end')} short.` : 'No month ends short.', bar:[n, 12], good:x.bal.map(v => v >= -.5), rows:n ? [['Short', n === 1 ? mon(last) : `${mon(x.shorts[0].key)} to ${mon(last)}`]].concat(x.cause ? [['Cause', x.cause.name]] : [], o ? [['A way out', o.label]] : []) : [['Lowest month', `${mon(x.keys[x.lo])}, ${M(x.bal[x.lo])}`]] }; },
    low(c, d){ const x = d.x, i = x.lo; return { head:`${mon(x.keys[i])} is the lowest point.`, bar:[1, 12], rows:[0, 1, 2].filter(j => i + j < 12).map(j => [mon(x.keys[i + j]), M(x.bal[i + j])]) }; },
    back(c, d){ const x = d.x, i = x.bal.map(v => v < -0.5).lastIndexOf(true); if(i < 0) return { head:'The Fun Fund never goes below zero.', bar:[12, 12], rows:[['Lowest month', `${mon(x.keys[x.lo])}, ${M(x.bal[x.lo])}`]] };
      if(i === 11) return { head:'Still short after 12 months.', bar:[0, 12], rows:[[mon(x.keys[11]), M(x.bal[11])]] };
      return { head:`${mon(x.keys[i + 1])} is back above zero.`, bar:[11 - i, 12], rows:[[mon(x.keys[i + 1]), M(x.bal[i + 1])], [mon(x.keys[11]), M(x.bal[11])]] }; },
    save(c, d){ const t = d.m.t; return { head:`You save ${c.value} of what comes in.`, bar:[pct(t.sav, t.inc), 100], rows:[['Each month', M(t.sav)], ['The next 12 months', M(d.put)]] }; },
    kept(c, d){ const b = Math.max(...d.x.months.map(m => m.sav)), n = d.x.months.filter(m => m.sav >= b - 1).length; return { head:n === 12 ? 'Saving holds all year.' : `Saving is lower in ${12 - n} ${many(12 - n, 'month', 'months')}.`, bar:[n, 12], good:d.x.months.map(m => m.sav >= b - 1), rows:[['Months kept', n === 12 ? 'All 12' : `${n} of 12`], ['Put aside in 12 months', M(d.put)]] }; },
    endnext(c){ const l = NLE.live().filter(x => x.list === 'expenses' && x.e.idx != null); return { head:l.length ? `${l[0].name} ends first.` : 'No cost has an end yet.', rows:l.slice(0, 4).map(x => [x.name, NLE.words(x)]) }; },
    endfree(c){ const l = NLE.live().filter(x => x.list === 'expenses' && x.e.idx != null); return { head:`${c.value} of today’s costs end.`, bar:[parseInt(c.value) || 0, 100], rows:l.slice(0, 4).map(x => [x.name, M(x.amount)]) }; },
    enddebt(c){ const l = NLE.live().filter(x => x.e.debt); return { head:l.some(x => x.e.idx == null) ? 'One payment is too small to clear its debt.' : `Every debt is paid by ${c.value}.`, rows:l.slice(0, 4).map(x => [x.name, NLE.words(x)]) }; },
    endinc(c){ const l = NLE.live().filter(x => x.list === 'income'); return { head:l.length ? `${l[0].name} stops after ${c.value}.` : 'No income has an end.', rows:l.slice(0, 4).map(x => [x.name, NLE.words(x)]) }; },
    endlow(c){ return { head:/short/.test(c.note) ? `${c.value} runs short.` : `${c.value} is the tightest year.`, rows:[['That year', c.note]] }; },
    own(c, d){ const h = d.o.h, own = h.value - h.mortgage; return { head:own < 0 ? 'You owe more than the home is worth.' : `You own ${c.value} of your home.`, bar:[Math.max(0, parseInt(c.value) || 0), 100], rows:[['Worth', MS(h.value)], ['Still owed', MS(h.mortgage)], ['Yours', MS(own)]] }; },
    mend(c, d){ return { head:c.value === 'Paid' ? 'The mortgage is paid.' : c.value === 'Never' ? 'The payment never clears the mortgage.' : c.value === 'Not known' ? 'It is not known when the mortgage is paid.' : `The mortgage ends in ${c.value}.`, rows:[['Still owed', MS(d.o.h.mortgage)], ['When', c.note]] }; },
    years(c, d){ const r = d.y, ok = r.filter(x => x.net >= 0), bad = r.filter(x => x.net < 0); return { head:`${ok.length} of ${r.length} years fit.`, bar:[ok.length, r.length], good:r.map(x => x.net >= 0), rows:(ok.length ? [['From', String(ok[0].year)], ['Until', String(ok[ok.length - 1].year)]] : []).concat(bad.length ? [['Short', bad.slice(0, 3).map(x => x.year).join(', ') + (bad.length > 3 ? ' and more' : '')]] : []) }; },
    yshort(c, d){ const r = d.y, bad = r.filter(x => x.net < 0), a = bad[0]; return a ? { head:bad.length === 1 ? `Only ${a.year} runs short.` : `${bad.length} years run short.`, bar:[bad.length, r.length], good:r.map(x => x.net >= 0), rows:[['Cause', a.net + num(a.trips) >= 0 ? 'Trips' : 'More goes out than comes in']] } : { head:'No year runs short.', bar:[0, r.length], good:r.length ? r.map(() => true) : null, rows:[['Years until you retire', String(r.length)]] }; },
    big(c, d){ const p = d.p, b = p[0]; return b && b.then > 0 ? { head:`${b.name} becomes the biggest part.`, bar:[b.share, 100], rows:[[`At ${d.f.retAge}`, MS(b.then)], ['Gets each month', b.add > 0 ? M(b.add) : 'Nothing'], ['Accounts in all', String(p.length)]] } : { head:'No account has money in it yet.', rows:[['Next step', 'Add an account']] }; },
    add(c, d){ const n = d.p.filter(x => x.add > 0).length; return { head:`${n} of ${d.p.length} accounts ${many(n, 'gets', 'get')} money each month.`, bar:[n, d.p.length], rows:[] }; },
    pens(c, d){ return d.pens ? { head:`${d.pens} ${many(d.pens, 'pension is', 'pensions are')} counted.`, bar:[1, 1], rows:K.pensRows() } : { head:'No pension is counted yet.', bar:[0, 1], rows:[['Effect', 'Your odds are likely better'], ['Next step', K.addPens()]] }; },
    done(c, d){ const l = d.t.filter(x => x.s.key === 'done'); return { head:l.length ? `${l.length} ${many(l.length, 'trip is', 'trips are')} behind you.` : 'No trip is done yet.', bar:[l.length, d.t.length], rows:[] }; },
    nofit(c, d){ const bad = d.t.filter(x => x.s.key === 'nofit'), b = bad[0]; return b ? { head:bad.length === 1 ? 'One trip does not fit.' : `${bad.length} trips do not fit.`, bar:[bad.length, d.t.length], rows:bad.length > 1 ? [] : [['In all', M(b.total)]].concat((b.t.expenses || []).filter(e => num(e.amount) > 0).slice(0, 4).map(e => [`${e.name || 'Cost'}${e.date ? ', ' + mon(e.date) : ''}`, M(e.amount)])) } : { head:'The Fun Fund pays for every trip.', bar:[0, d.t.length], rows:[['Trips in all', String(d.t.length)]] }; },
    wall(c, d){ const [a, b] = K.of(c.value) || [0, 0]; return { head:a === b ? 'Every part of your life holds.' : `${cap(c.note.replace(/^hold, /, ''))}.`, bar:[a, b], good:true, rows:[['Hold', String(a)], ['To watch', String(b - a)]] }; },
    fit(c, d){ const l = d.l, n = l.filter(p => p.verdict === 'feasible').length; return { head:n === l.length ? 'Every place you compare fits.' : `${n} of ${l.length} places fit.`, bar:[n, l.length], good:true, rows:K.fitRows() }; },
    cheap(c, d){ const l = d.l.slice().sort((a, b) => a.ratio - b.ratio), a = l[0], z = l[l.length - 1], p = x => `${Math.round(Math.max(0, x.ratio) * 100)}%`; return { head:`${a.name} leaves you the most.`, bar:[Math.round(a.ratio * 100), 100], rows:[[`${a.name} takes`, p(a)]].concat(l.length > 1 ? [[`${z.name} takes`, p(z)]] : []) }; },
  };
  // The sums under the pensions and the places, the same in both tabs; the names stand in nl/x-meaning.js.
  K.pensRows = () => { const l = (state.externalAssets || []).filter(a => a.assetType === 'pension'), on = l.filter(p => num(p.monthlyPayout) > 0), off = l.filter(p => !(num(p.monthlyPayout) > 0)); return [['Together', `${M(on.reduce((t, p) => t + num(p.monthlyPayout), 0))} a month before tax`]].concat(off.length ? [['Left out', off.map(p => p.name || 'Pension').join(', ')]] : []); };
  K.fitRows = () => { const l = (NLP.placeList ? NLP.placeList() : []).filter(p => p.netIncome > 0).sort((a, b) => a.ratio - b.ratio); return l.length ? [['Your retirement income', `${M(l[0].monthlyIncome)} a month before tax, estimated`], ['Takes the least', `${l[0].name}, ${Math.round(Math.max(0, l[0].ratio) * 100)}%`]] : []; };
  // What to do when no pension is counted: minPension only for people with a Swedish pension, a paper for everyone else.
  K.addPens = () => window.NLMP ? NLMP.button().label : 'Add a pension';
  // The same number has the same colour in both tabs.
  K.toneOf = { cost:p => p > 100 ? 'ruby' : p > 80 ? 'amber' : '', save:p => p < 10 ? 'amber' : '' };
  // The line under the big number, where the card's own words do not stand alone.
  const SAY = { odds:'Chance that your money lasts', done:'Trips done', add:'Accounts that get money each month', big:c => `${c.note}: the biggest at that age` };
  K.hasPlan = () => !window.NLM || NLM.hasPlan();
  K.noPlan = () => ({ headline:'No numbers to show yet.', groups:[], button:{ label:'Set up your plan', onclick:"NLP.go('nl-yourplan')" } });
  K.pageName = at => { const v = NLP.viewOf(...at.split('/')); return v ? (v.sub || v.tab[0]) : ''; };
  K.cause = () => { const m = K.plain(() => NLFX.model()); return m.cause && m.shorts.length ? `${H(m.cause.name)} causes ${m.shorts.length === 1 ? 'the short month' : `the ${m.shorts.length} short months`}. ` : ''; };
  K.of = v => { const m = /^(\d+) of (\d+)$/.exec(v || ''); return m ? [+m[1], +m[2]] : null; };

  // ── The list ─────────────────────────────────────────────────────────────
  const sig = () => JSON.stringify(X.PLAN_FIELDS.map(f => state[f]).concat([state.currency, state.displayMode, state.places || null, state.retireLocations || null, state.home || null, CY, CM]));
  // The cards as they stand in the plan: this month, and no way out being tried.
  // from: keep the later month chosen in Start from (Next 12 months), when that is what is asked about.
  K.plain = function(fn, from){
    const m = NLP.ui('nl-money'), f = NLP.ui('fix'), ym = m.ym, pick = f.pick, was = m.from; m.ym = 0; f.pick = null; m.from = from || 0;
    try { return fn(); } finally { m.ym = ym; f.pick = pick; m.from = was; }
  };
  let kept = { sig:null, list:[] };
  K.list = function(){
    const s = sig(); if(kept.sig === s) return kept.list;
    const list = K.plain(() => {
      const cards = {}; [...new Set(K.IDS.map(id => MAP[id][1]))].forEach(p => NLP.cardsOf(p).forEach(c => { if(c.id && !cards[c.id]) cards[c.id] = c; }));
      const get = (fn, dflt) => { try { return fn() || dflt; } catch(_){ return dflt; } };
      const f = X.figNow(), x = NLFX.model(), d = { f, x, m:NLM.monthNow(), y:get(() => NLM.yearsNow().rows, []), t:get(() => NLP.tripList(), []), p:get(() => NLP.potList(), []), l:get(() => NLP.placeList(), []), pens:(f.pensions || []).filter(p => p.monthly > 0).length, put:x.months.reduce((t, m) => t + m.sav, 0) };
      try { d.o = own(d.m, x); Object.entries(d.o.cards).forEach(([id, c]) => { if(c) cards[id] = c; }); } catch(err){ console.warn('[nl] number', err); }
      return K.IDS.filter(id => cards[id]).map(id => { const c = cards[id], a = MAP[id]; let t = {}; try { t = TELL[id](c, d); } catch(err){ console.warn('[nl] number', id, err); }
        return { id, area:a[0], page:a[1], to:a[2], name:NAME[id] || c.label, val:c.value, words:c.note || '', say:SAY[id] ? (typeof SAY[id] === 'function' ? (c.note && t.bar ? SAY[id](c) : `${c.label}: ${c.note}`) : SAY[id]) : `${c.label}${c.note ? ': ' + c.note : ''}`,
          tone:K.toneOf[id] && t.bar && d.m.t.inc > 0 ? K.toneOf[id](id === 'cost' ? (d.m.t.cost - d.m.t.trips) / d.m.t.inc * 100 : d.m.t.sav / d.m.t.inc * 100) : c.noteTone === 'ruby' ? 'ruby' : c.noteTone === 'amber' ? 'amber' : '', head:t.head || `${c.label}: ${c.value}`, bar:t.bar || null, good:t.good, rows:t.rows || [], go:c.go || '' }; });
    });
    list.forEach(k => { k.to = k.to.filter(id => list.some(z => z.id === id)); });
    kept = { sig:s, list }; return list;
  };

  // ── The side panel, shared by the two tabs ───────────────────────────────
  const BAR = { ruby:'#C2453B', amber:'#E8B45A', '':'#3B8C63' };
  // good: the bar counts what holds, so that part is green and only the rest takes the warning colour. A list of true/false gives each box its own place (one box, one year).
  K.strip = (bar, tone, good) => { if(Array.isArray(good) && good.length) return `<div class="nlk-g" aria-hidden="true">${good.map(x => `<i style="background:${x ? BAR[''] : BAR[tone || 'ruby']}"></i>`).join('')}</div>`; if(!bar || !(bar[1] > 0)) return ''; const m = Math.min(bar[1], 26), f0 = Math.round(Math.min(1, bar[0] / bar[1]) * m), f = good && bar[0] > 0 && bar[0] < bar[1] ? Math.max(1, Math.min(m - 1, f0)) : f0; return `<div class="nlk-g" aria-hidden="true">${Array.from({ length:m }, (_, i) => `<i${i < f || (good && tone) ? ` style="background:${BAR[good && i < f ? '' : tone || '']}"` : ''}></i>`).join('')}</div>`; };
  K.dot = c => `<i class="nlk-d" style="background:${c}"></i>`;
  // One line that chooses another number.
  K.row = (id, name, val, tone, dot) => `<button type="button" class="nl-opt nlk-r" onclick="NLK.pick('${id}')"><span>${dot || ''}${H(name)}</span>${tone ? NLP.badge(val, tone) : `<em>${H(val)}</em>`}</button>`;
  K.rows = (title, html) => html ? `<div class="nl-grp"><h4>${H(title)}</h4>${html}</div>` : '';
  // [name, value, what it is in the plan (only while a change is being tried)]
  K.facts = rows => rows.length ? `<div class="nlk-f">${rows.map(r => `<div class="nl-rc"><span>${H(r[0])}</span><span>${H(r[1])}${r[2] ? `<small>Your plan: ${H(r[2])}</small>` : ''}</span></div>`).join('')}</div>` : '';
  // The black button when costs are counted without the money you already have.
  K.addSaved = () => savedSoFar() ? null : { label:'Add what you have saved', onclick:'NLMN.addSaved()' };
  K.big = (val, words, tone) => `<div class="nlk-big">${H(val)}</div><div class="nlk-w ${tone || 'green'}">${H(words)}</div>`;
  // Press a number: whichever of the two tabs is open chooses it and shows it at the side.
  K.pick = function(id){
    const u = NLP.ui('nl-today'); u.chosen = id || null; u.pressed = null;
    if(window.nlFace && nlFace() === 'chat') nlFlip('overview'); else if(window.nlLeaf && nlLeaf()) nlCloseLeaf(); else NLP.refreshPanel();
    const t = K.tabs[u.tab]; if(t) t(id || null);
  };
  K.tabs = {};
  // Open the page of a number, on its line where it has one.
  K.open = function(id, page){
    const k = K.list().find(x => x.id === id), at = (page || (k && k.page) || '').split('/'); if(!at[0]) return;
    if(at[0] === 'nl-money') NLP.ui('nl-money').ym = 0;
    NLP.view(at[0], at[1]);
    const go = !page && k && /^(NLP\.choose|NLPplans\.choose|NLF\.pickAcc)\('/.test(k.go) ? k.go : ''; if(go) try { new Function(go)(); } catch(_){}
  };

  NLP.css('nlk-css', `
html.nl .nl-side .nlk-g { display:flex; gap:2px; height:20px; margin:12px 0 14px; } html.nl .nl-side .nlk-g i { flex:1; border-radius:2px; background:#E1E1E6; }
html.nl .nl-side .nlk-big { font:500 32px/1.12 var(--nl-serif); letter-spacing:-.01em; font-variant-numeric:tabular-nums; overflow-wrap:anywhere; }
html.nl .nl-side .nlk-w { font-size:13.5px; font-weight:500; margin:3px 0 10px; color:#23714D; } html.nl .nl-side .nlk-w.ruby { color:#8F2A22; } html.nl .nl-side .nlk-w.amber { color:#8A5A0A; }
html.nl .nlk-d { display:inline-block; width:9px; height:9px; border-radius:50%; margin-right:8px; flex:none; box-shadow:0 0 0 1px rgba(17,17,19,.14); }
html.nl .nl-side .nlk-r { align-items:center; } html.nl .nl-side .nlk-r > span:first-child { min-width:0; font-weight:500; } html.nl .nl-side .nlk-r em { font-style:normal; color:var(--nl-detail); text-align:right; }
html.nl .nl-side .nlk-at { font-size:13px; color:var(--nl-detail); font-weight:500; margin:0 0 6px; display:flex; align-items:center; }
html.nl .nl-side .nlk-f + .nl-grp, html.nl .nl-side .nl-grp:has(> .nlk-r), html.nl .nl-side .nl-grp:has(> .nlk-f) { margin-top:16px; }
html.nl .nl-side .nlk-f .nl-rc > span:first-child { color:var(--nl-quiet); } html.nl .nl-side .nlk-f .nl-rc > span:last-child { text-align:right; white-space:normal; font-weight:500; } html.nl .nl-side .nlk-f .nl-rc small { display:block; font-weight:400; font-size:12.5px; color:var(--nl-detail); }
`);
})();
