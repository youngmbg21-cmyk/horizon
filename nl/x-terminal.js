/* ══ NEW LOOK (L+S) · Today › Terminal ═════════════════════════════════════
   Every key number of the plan on one dark screen: a box where you type a code
   or a word, six tiles, the list, one big chart, and at the bottom where this
   month goes, what is coming up, and "Try a change".
   The numbers come from the app's own engine (get12Months, NLX.figNow,
   getProjection) and from the same cards as the pages (nl/x-numbers.js). A
   change being tried runs the whole plan again on a temporary copy
   (NLX.whatIf); nothing is saved until the black button in the side panel,
   and that save is in History with Undo.
   It sits still: it redraws only when something is pressed.
   Design rules: docs/LS-DESIGN.md.                                          */
(function(){
  'use strict';
  if(!window.NLK) return;
  const P = 'nl-today', K = NLK, X = NLX, H = NLP.h, U = () => NLP.ui(P);
  const num = v => Number(v) || 0, GR = '#5FD49A', AM = '#FFB547', RD = '#FF8A7E', BL = '#8FB8FF';
  const long = k => NLFX.monthLong(k), minus = s => String(s).replace('-', '−'), many = (n, a, b) => n === 1 ? a : b;
  const mon = k => NLP.monthLabel(k);
  const kr = v => NLP.money(num(v)), ks = v => NLP.moneyShort(num(v)), pc = v => minus(Math.round(v)) + '%', mo = v => v.toFixed(1) + ' mo';
  const same = (a, b) => Math.abs(num(a) - num(b)) < .5;

  // ── A change being tried ─────────────────────────────────────────────────
  let T = {};                                     // { save, age, pay } — only what differs from the plan
  const base = () => ({ save:num(state.baseSavings), age:num(state.retirementAge), cur:num(state.currentAge) });
  const later = () => K.plain(() => { const m = NLFX.model(), o = m.options.find(x => x.id === 'later'); return o && m.cause ? { o, cause:m.cause } : null; });
  const trying = () => { const b = base(); return (T.save != null && !same(T.save, b.save)) || (T.age != null && T.age !== b.age) || !!(T.pay && later()); };
  function mutOf(t){
    const b = base(), l = t.pay ? later() : null;
    return s => { if(t.save != null && !same(t.save, b.save)) X.addSaving(s, t.save - b.save); if(t.age != null) s.retirementAge = t.age;
      if(l) l.o.changes.forEach(ch => { const tr = (s.trips || []).find(x => x.id === l.cause.id), ids = l.cause.costs.filter(x => x.name === ch.cost).map(x => x.id); if(tr) (tr.expenses || []).forEach(e => { if(ids.includes(e.id)) e.date = ch.to_month; }); }); };
  }

  // ── The numbers, worked out on the plan or on a copy with the change ─────
  function figures(){
    const ms = get12Months(), f = X.figNow(), n = ms.length, sum = [], trips = [];
    const trip = ms.map((m, i) => m.expenseItems.filter(x => x.fromTrip).reduce((t, x) => { const tr = (state.trips || []).find(z => z.id === x.tripId), e = tr && (tr.expenses || []).find(z => z.id === x.tripExpenseId); trips.push({ i, name:`${e && e.name || 'Cost'}, ${tr && tr.name || 'trip'}`, amount:num(x.amount) }); return t + num(x.amount); }, 0));
    const inc = ms.map(m => num(m.pureIncome)), all = ms.map(m => num(m.pureExpenses)), sav = ms.map(m => num(m.savings)), cst = all.map((v, i) => v - trip[i]), fun = ms.map(m => num(m.funFund));
    sav.reduce((t, v, i) => sum[i] = t + v, savedSoFar());
    const share = (a, b) => a.map((v, i) => b[i] > 0 ? v / b[i] * 100 : null), out = all.map((v, i) => v + sav[i]);
    // Money over life at whole ages; from your saving only while you still save.
    const ages = []; for(let a = f.cur; a <= Math.round(f.endAge || f.lifeExp); a++) ages.push(a);
    const at = a => { const p = f.pts; if(!p.length) return null; let i = p.findIndex(q => q[0] >= a - 1e-6); if(i < 0) return p[p.length - 1][1]; if(i === 0 || p[i][0] - a < 1e-6) return p[i][1]; const q = p[i - 1], r = p[i]; return q[1] + (r[1] - q[1]) * (a - q[0]) / (r[0] - q[0]); };
    let proj = []; try { proj = getProjection() || []; } catch(_){}
    const own = ages.map(a => { if(a === f.cur) return savedSoFar(); if(a > f.retAge) return null; const y = Math.min(a - f.cur, proj.length - 1); return y < 0 ? null : FE.display.discount(num(proj[y].appSavings), y); });
    const cards = {}; K.plain(() => ['nl-money/years', 'nl-future/wall', 'nl-future/networth', 'nl-future/accounts', 'nl-plans/places'].forEach(p => NLP.cardsOf(p).forEach(c => { if(c.id) cards[c.id] = c; })));
    const part = id => cards[id] ? K.of(cards[id].value) : null;
    let years = []; try { years = NLM.yearsNow().rows; } catch(_){}
    const hm = NLP.homeOf ? NLP.homeOf() : { value:0, mortgage:0 }, saved = savedSoFar(), acc = getInvestmentAssets().reduce((t, a) => t + num(a.balance), 0);
    return { gap:X.saveGap(), fitRows:K.fitRows(), pensRows:K.pensRows(), keys:ms.map(m => m.key), fun, sav, put:sum, inc, cst, out, trp:trip, trips, left:inc.map((v, i) => v - out[i]), crt:share(cst, inc), srt:share(sav, inc), cov:fun.map((v, i) => cst[i] > 0 ? Math.max(0, v + sum[i]) / cst[i] : null),
      f, pct:f.pct, ages, all:ages.map(at), own, short:fun.filter(v => v < -.5).length, hm, saved, acc, net:saved + acc + hm.value - hm.mortgage, cards, years, yrs:part('years'), wal:part('wall'), plc:part('fit'), pens:(f.pensions || []).filter(p => p.monthly > 0).length };
  }
  let B = null, C = null, sigB = '';
  const planSig = () => JSON.stringify(X.PLAN_FIELDS.map(f => state[f]).concat([state.currency, state.displayMode, state.places || null, state.home || null, CY, CM]));
  function work(){
    const s = planSig(); if(s !== sigB){ sigB = s; B = figures(); B.oddsAt = {}; curves.clear(); if(!trying()) T = {}; }
    C = trying() ? X.whatIf(mutOf(T), figures) : B;
  }
  // The odds if you retire at each age: eleven runs of the plan, so it waits until the slider rests, and is kept.
  const curves = new Map();
  const agesAll = () => { const b = base(), L = C.f.lifeExp, out = []; if(b.age > b.cur) for(let a = b.cur + 1; a <= L - 1; a++) out.push(a); return out; };
  // Eleven ages around today's; they move along when an age further away is tried.
  const ageList = () => { const b = base(), t = T.age ?? b.age, lo = t < b.age - 7 ? t : t > b.age + 3 ? t - 10 : b.age - 7; return agesAll().filter(a => a >= lo && a <= lo + 10); };
  const curveKey = t => JSON.stringify([t.save == null ? null : Math.round(t.save), !!t.pay, ageList()[0]]);
  function curve(t){
    if(C.pct == null || !(FE.retirement.monteCarlo)) return null;
    const k = curveKey(t); if(curves.has(k)) return curves.get(k);
    const v = ageList().map(a => X.whatIf(mutOf({ save:t.save, pay:t.pay, age:a }), () => { try { return FE.retirement.monteCarlo().pct; } catch(_){ return null; } })); curves.set(k, v); return v;
  }

  // ── The list ─────────────────────────────────────────────────────────────
  // axis: m = the 12 months, r = retiring at each age, a = age, none = a count of parts
  const N = (code, name, grp, page, axis, key, fmt, o) => Object.assign({ code, name, grp, page, axis, key, fmt, val:c => c[key] ? c[key][0] : null, tone:() => '', rows:() => [], to:[] }, o);
  const month = () => long(C.keys[0]), last = () => long(C.keys[11]), lowTone = c => c.left[0] < -.5 ? (c.fun[0] < -.5 ? 'ruby' : 'amber') : '';
  const LIST = [
    N('FUN', 'Fun Fund', 'm', 'nl-money/forecast', 'm', 'fun', kr, { tone:c => c.fun[0] < -.5 ? 'ruby' : c.short ? 'amber' : '', head:c => c.short ? `${c.short} ${many(c.short, 'month ends', 'months end')} below zero.` : 'The Fun Fund stays above zero.', rows:c => { const i = c.fun.indexOf(Math.min(...c.fun)); return [['Lowest month', `${long(c.keys[i])}, ${kr(c.fun[i])}`], [`In ${last()}`, kr(c.fun[11])]]; }, to:['LFT','TRP','SAV'], tile:() => `end of ${month()}` }),
    N('LFT', 'Left this month', 'm', 'nl-money/plan', 'm', 'left', kr, { tone:lowTone, head:c => c.left[0] < -.5 ? `${month()} spends more than comes in.` : `${month()} leaves money for fun.`, rows:c => [['Comes in', kr(c.inc[0])], ['Costs', kr(c.cst[0])]].concat(c.trp[0] ? [['Trips', kr(c.trp[0])]] : [], [['Saving', kr(c.sav[0])]]), to:['OUT','INC','FUN'], tile:() => `in ${month()}` }),
    N('OUT', 'Goes out', 'm', 'nl-money/plan', 'm', 'out', kr, { tone:lowTone, less:true, head:c => `${kr(c.out[0])} goes out in ${month()}.`, rows:c => [['Costs', kr(c.cst[0])], ['Saving', kr(c.sav[0])]].concat(c.trp[0] ? [['Trips', kr(c.trp[0])]] : []), to:['CST','TRP','SAV'] }),
    N('INC', 'Comes in', 'm', 'nl-money/plan', 'm', 'inc', kr, { tone:c => c.inc[0] > 0 ? '' : 'amber', head:c => c.inc[0] > 0 ? `${kr(c.inc[0])} comes in in ${month()}.` : `Nothing comes in in ${month()}.`, rows:c => [[month(), kr(c.inc[0])], ['In 12 months', kr(c.inc.reduce((a, b) => a + b, 0))]], to:['LFT','CRT'] }),
    N('CST', 'Costs', 'm', 'nl-money/plan', 'm', 'cst', kr, { less:true, head:c => c.cst.every(v => same(v, c.cst[0])) ? 'Costs are the same every month.' : 'Costs change over the year.', rows:c => [[month(), kr(c.cst[0])], ['In 12 months', kr(c.cst.reduce((a, b) => a + b, 0))], ['Trips', 'Not in it']], to:['CRT','OUT'] }),
    N('CRT', 'Costs, share', 'm', 'nl-money/plan', 'm', 'crt', pc, { less:true, tone:c => K.toneOf.cost(num(c.crt[0])), head:c => c.crt[0] == null ? 'Add what comes in first.' : `Costs take ${pc(c.crt[0])} of what comes in.`, rows:c => [['Costs', kr(c.cst[0])], ['Comes in', kr(c.inc[0])]], to:['CST','SRT'] }),
    N('SRT', 'Saving, share', 'm', 'nl-money/plan', 'm', 'srt', pc, { tone:c => c.srt[0] == null ? '' : K.toneOf.save(c.srt[0]), head:c => c.srt[0] == null ? 'Add what comes in first.' : `You save ${pc(c.srt[0])} of what comes in.`, rows:c => [['Each month', kr(c.sav[0])], ['In 12 months', kr(c.put[11] - c.saved)]], to:['SAV','ODD','OWN'], tile:() => 'of what comes in' }),
    N('SHT', 'Short months', 'm', 'nl-money/forecast', '', 'short', null, { one:c => `${c.short}/12`, part:c => [12 - c.short, 12], tone:c => c.short ? 'ruby' : '', head:c => c.short ? `${c.short} of 12 months ${many(c.short, 'ends', 'end')} short.` : 'No month ends short.', rows:c => { const i = c.fun.indexOf(Math.min(...c.fun)), s = c.keys.filter((_, j) => c.fun[j] < -.5); return (s.length ? [['Short', s.length === 1 ? long(s[0]) : c.keys.indexOf(s[s.length - 1]) - c.keys.indexOf(s[0]) === s.length - 1 ? `${long(s[0])} to ${long(s[s.length - 1])}` : s.length < 5 ? s.map(long).join(', ') : `${s.length} months, ${long(s[0])} first`]] : []).concat([['Lowest month', `${long(c.keys[i])}, ${kr(c.fun[i])}`]]); }, to:['FUN','TRP'] }),
    N('SAV', 'Savings', 'm', 'nl-money/forecast', 'm', 'put', kr, { head:c => c.saved ? (c.put[11] > c.saved + 1 ? `Savings grow to ${kr(c.put[11])} by ${last()}.` : `Savings stay at ${kr(c.saved)}. Nothing is added.`) : `${kr(c.put[11])} put aside in 12 months.`, rows:c => [['Saved so far', c.saved ? kr(c.saved) : 'Not given'], [`Added in ${month()}`, kr(c.sav[0])], [`By ${last()}`, kr(c.put[11])]], to:['SRT','FUN','OWN'] }),
    N('COV', 'Costs covered', 'm', 'nl-money/forecast', 'm', 'cov', mo, { tone:c => c.cov[0] != null && c.cov[0] < 1 ? 'amber' : '', head:c => c.cov[0] == null ? 'Add your costs first.' : c.cov[0] < 1 ? 'Less than one month of costs is covered.' : `${c.cov[0].toFixed(1)} months of costs are covered.`, rows:c => [['Saved so far', c.saved ? kr(c.saved) : 'Not given'], ['Added this month', kr(c.sav[0])], ['Fun Fund', kr(c.fun[0])], ['One month of costs', kr(c.cst[0])], ['Not counted', 'Your other accounts']], to:['FUN','SAV','CST'], tile:() => 'without accounts' }),
    N('TRP', 'Trips', 'm', 'nl-plans/trips', 'm', 'trp', kr, { less:true, tone:c => c.trp.some((_, i) => tripShort(c, i)) ? 'amber' : '', head:c => { const s = [...new Set(c.trips.map(x => x.i))]; return !s.length ? 'No trip is paid in the next 12 months.' : `Trips are paid in ${NLFX.names(s.map(i => long(c.keys[i])))}.`; }, rows:c => { const s = c.keys.filter((_, i) => tripShort(c, i)); return (s.length ? [['Trip months that end short', NLFX.names(s.map(long))]] : []).concat(c.trips.slice().sort((a, b) => a.i - b.i).map(x => [`${long(c.keys[x.i])}: ${x.name}`, kr(x.amount)])); }, to:['FUN','LFT'] }),
    N('ODD', 'Retirement odds', 'f', 'nl-future/runway', 'r', 'odds', v => `${Math.round(v)}/100`, { val:c => c.pct, tone:c => c.pct == null ? 'amber' : { green:'', amber:'amber', ruby:'ruby' }[NLP.oddsTone(c.pct)] || '', head:c => c.pct == null ? 'Your odds are not known yet.' : `${c.pct} of 100 futures last to ${c.f.lifeExp}.`, rows:c => { const v = shown(), i = ageList().indexOf(c.f.retAge); return [[c.f.retAge > c.f.cur ? 'Retire at' : 'Stopped work at', String(c.f.retAge)]].concat(v && v[i - 3] != null ? [['Three years earlier', `${v[i - 3]} of 100`]] : [], c.pens ? [['Pensions counted', String(c.pens)]] : [['Not counted yet', 'Pensions']]); }, to:['OWN','SAV','PEN'], tile:c => c.f.retAge > c.f.cur ? `retire at ${c.f.retAge}` : 'your money lasts' }),
    N('ALL', 'All your money', 'f', 'nl-future/runway', 'a', 'all', ks, { tone:c => c.f.runout && c.f.runout < c.f.lifeExp ? 'ruby' : '', head:c => c.f.runout && c.f.runout < c.f.lifeExp ? `It runs out at ${c.f.runout}.` : `${ks(Math.max(...c.all))} at its highest.`, rows:c => [['Today', ks(c.all[0])]].concat(c.f.retAge > c.f.cur ? [[`At ${c.f.retAge}, when you stop work`, ks(c.f.atRet)]] : [], [ [`At ${Math.round(c.f.endAge || c.f.lifeExp)}`, ks(c.f.atEnd)]]), to:['OWN','ODD'] }),
    N('LST', 'Money lasts', 'f', 'nl-future/runway', '', 'last', null, { one:c => c.f.runout && c.f.runout < c.f.lifeExp ? `Until ${c.f.runout}` : c.pct == null ? '–' : `Past ${c.f.lifeExp}`, part:c => { if(c.pct == null) return null; const n = Math.max(1, c.f.lifeExp - c.f.retAge); return [c.f.runout && c.f.runout < c.f.lifeExp ? Math.max(0, c.f.runout - c.f.retAge) : n, n]; }, tone:c => c.f.runout && c.f.runout < c.f.lifeExp ? 'ruby' : '', head:c => c.pct == null ? 'Add what you’ll spend when retired first.' : c.f.runout && c.f.runout < c.f.lifeExp ? `Your money runs out at ${c.f.runout}.` : 'Your money outlives the plan.', rows:c => [[c.f.retAge > c.f.cur ? 'You stop work at' : 'You stopped work at', String(c.f.retAge)], ['The plan runs until', `Age ${c.f.lifeExp}`], [`Left at ${c.f.lifeExp}`, ks(c.f.atEnd)]], what:'One box is one year after you stop work.', to:['ODD','ALL'] }),
    N('NET', 'Net worth', 'f', 'nl-future/networth', '', 'net', ks, { val:c => c.net, part:c => { const own = c.saved + c.acc + c.hm.value; return own > 0 ? [Math.max(0, Math.round(c.net / own * 20)), 20] : null; }, tone:c => c.net < 0 ? 'ruby' : '', head:c => c.net < 0 ? 'You owe more than you own.' : c.hm.value || c.hm.mortgage ? `You own ${ks(c.net)} after what you owe.` : `You own ${ks(c.net)}, without a home.`, rows:c => [['Savings and accounts', ks(c.saved + c.acc)], ['Home', c.hm.value ? ks(c.hm.value) : 'Not set'], ['Still owed', c.hm.mortgage ? ks(c.hm.mortgage) : 'Not set']], bars:c => [['Accounts', c.acc, GR], ['Savings', c.saved, GR], ['Home', c.hm.value, BL], ['Still owed', c.hm.mortgage, RD]], to:['DEB','ALL','SAV'] }),
    N('DEB', 'Still owed', 'f', 'nl-future/networth', '', 'debt', ks, { less:true, val:c => c.hm.mortgage, part:c => c.hm.value > 0 ? [Math.min(20, Math.round(c.hm.mortgage / c.hm.value * 20)), 20] : null, head:c => !c.hm.mortgage ? 'No mortgage is typed in.' : c.hm.value ? `The mortgage is ${pc(c.hm.mortgage / c.hm.value * 100)} of what the home is worth.` : `${ks(c.hm.mortgage)} is still owed.`, rows:c => [['Mortgage', c.hm.mortgage ? ks(c.hm.mortgage) : 'Not set'], ['Home', c.hm.value ? ks(c.hm.value) : 'Not set']].concat(c.cards.own && c.hm.value ? [['My part of the home', c.cards.own.value]] : [], c.cards.mend ? [['Paid off', c.cards.mend.value]] : []), bars:c => [['Home', c.hm.value, BL], ['Still owed', c.hm.mortgage, RD]], to:['NET','CST'] }),
    N('OWN', 'From your saving', 'f', 'nl-future/accounts', 'a', 'own', ks, { head:c => { const m = Math.max(...c.own.map(num)); return m > 0 ? `Your own saving grows to ${ks(m)}.` : 'Nothing comes from your own saving yet.'; }, rows:c => [[`At ${c.f.retAge}`, ks(Math.max(...c.own.map(num)))], ['Comes from', `${kr(c.f.save)} a month`]], to:['SAV','ALL'] }),
    N('YRS', 'Short years', 'f', 'nl-money/years', '', 'yrs', null, { one:c => c.yrs ? `${c.yrs[1] - c.yrs[0]}/${c.yrs[1]}` : '–', part:c => c.yrs, tone:c => c.yrs && c.yrs[0] < c.yrs[1] ? 'ruby' : '', head:c => { const bad = c.years.filter(r => r.net < 0); return !c.yrs ? 'Add what comes in and your costs first.' : bad.length === 1 ? `Only ${bad[0].year} runs short.` : bad.length ? `${bad.length} years run short.` : 'Every year has money left.'; }, rows:c => { return [['Fit', c.yrs ? `${c.yrs[0]} of ${c.yrs[1]}` : '–']]; }, to:['TRP','WAL'] }),
    N('WAL', 'Life wall', 'f', 'nl-future/wall', '', 'wal', null, { tone:c => { const t = c.cards.wall && c.cards.wall.noteTone; return t === 'ruby' || t === 'amber' ? t : ''; }, head:c => !c.wal ? 'Add what you’ll spend when retired first.' : c.wal[0] === c.wal[1] ? 'Every part of your life holds.' : `${c.wal[1] - c.wal[0]} ${many(c.wal[1] - c.wal[0], 'brick', 'bricks')} to watch.`, rows:c => c.wal ? [['Hold', String(c.wal[0])], ['To watch', c.cards.wall.note.replace(/^hold, /, '').replace(/ to watch/, '').replace(/ at /, ', at age ')]] : [], to:['ODD','YRS'], tile:c => c.wal ? c.cards.wall.note : 'not known yet' }),
    N('PEN', 'Pensions counted', 'f', 'nl-future/accounts', '', 'pens', null, { one:c => String(c.pens || 'None'), part:c => [Math.min(1, c.pens), 1], tone:c => c.pens ? '' : 'amber', head:c => c.pens ? `${c.pens} ${many(c.pens, 'pension is', 'pensions are')} counted.` : 'No pension is counted yet.', list:true, rows:c => c.pens ? c.pensRows : [['Effect', 'Your odds are likely better'], ['Next step', K.addPens()]], to:['ODD'] }),
    N('PLC', 'Places that fit', 'f', 'nl-plans/places', '', 'plc', null, { tone:c => { const t = c.cards.fit && c.cards.fit.noteTone; return t === 'ruby' || t === 'amber' ? t : ''; }, head:c => !c.plc ? 'No place to compare yet.' : c.plc[0] === c.plc[1] ? 'Every place you compare fits.' : `${c.plc[0]} of ${c.plc[1]} places fit.`, list:true, rows:c => c.fitRows, to:['ODD'] }),
  ];
  const by = Object.fromEntries(LIST.map(k => [k.code, k]));
  // One box for each month or year, in its own place: true has money left, false runs short. The big picture and the side panel both read it.
  const tripShort = (c, i) => c.trp[i] > 0 && c.fun[i] < -.5;   // a trip is paid and the month ends with the Fun Fund below zero
  // The colour of one month or age: the same rule as the number's own State, asked for that month. The Trend line, the graph and the strip all read it.
  function pointTone(k, i){
    const v = (k.axis === 'r' ? shown() || [] : C[k.key])[i]; if(v == null) return 'none';
    if(k.code === 'TRP') return !(v > 0) ? 'none' : tripShort(C, i) ? 'ruby' : '';
    if(k.code === 'FUN') return v < -.5 ? 'ruby' : '';
    if(k.code === 'LFT' || k.code === 'OUT') return C.left[i] < -.5 ? (C.fun[i] < -.5 ? 'ruby' : 'amber') : '';
    if(k.code === 'INC') return v > 0 ? '' : 'amber';
    if(k.code === 'CRT') return K.toneOf.cost(v);
    if(k.code === 'SRT') return K.toneOf.save(v);
    if(k.code === 'COV') return v < 1 ? 'amber' : '';
    if(k.code === 'ODD') return { amber:'amber', ruby:'ruby' }[NLP.oddsTone(Math.round(v))] || '';
    if(k.code === 'ALL') return C.f.runout && C.f.runout < C.f.lifeExp && C.ages[i] >= C.f.runout ? 'ruby' : '';
    return '';
  }
  const HUE = { ruby:RD, amber:AM, '':GR, none:'#8A979C' };
  const inPlace = k => k.code === 'SHT' ? C.fun.map(x => x >= -.5) : k.code === 'YRS' && C.years.length ? C.years.map(r => r.net >= 0) : null;
  const partOf = (k, c) => k.part ? k.part(c) : c[k.key];
  const now = (k, c) => { c = c || C; if(k.one) return k.one(c); if(!k.fmt){ const p = partOf(k, c); return p ? `${p[0]}/${p[1]}` : '–'; } const v = k.val(c); return v == null ? '–' : k.fmt(v); };
  const top = a => Math.max(...a.map(num));
  const end = (k, c) => { c = c || C; return k.axis === 'm' ? c[k.key][11] : k.axis === 'a' ? top(c[k.key]) : null; };
  const series = (k, c, t) => k.axis === 'r' ? (t ? curve(t) : null) : c[k.key];
  // The odds line as last worked out: while a slider moves it keeps the line it had.
  let lineT = {}; const shown = () => curves.get(curveKey(lineT)) || null;

  // ── What is on the screen ────────────────────────────────────────────────
  let host = null, sel = 'FUN', cmp = null, filt = 'all', sort = null, dir = 1, hov = null, found = [], fi = 0, soon = 0, box = '';
  const $ = s => host && host.querySelector(s), cl = t => t === 'ruby' ? 'rd' : t === 'amber' ? 'am' : '';
  const STATE = { ruby:'Needs you', amber:'To watch', '':'Fine', none:'Not known yet' }, stateOf = k => { const t = k.tone(C); return !t && now(k) === '–' ? 'none' : t; };
  function trend(k){
    if(!k.axis){ const p = partOf(k, C); if(!p || !p[1]) return ''; const each = inPlace(k), bar = each ? each.map((x, i) => `<rect x="${(i * 72 / each.length).toFixed(2)}" width="${(72 / each.length - (each.length > 14 ? .6 : 1.2)).toFixed(2)}" height="6" y="5" fill="${x ? GR : RD}"/>`).join('') : `<rect width="72" height="6" y="5" rx="2" fill="${k.bars ? '#2A3136' : k.tone(C) === 'ruby' ? RD : AM}"/><rect width="${72 * p[0] / p[1]}" height="6" y="5" rx="2" fill="${GR}"/>`; return `<svg class="sp" viewBox="0 0 72 16" aria-hidden="true" data-tip="${H(`${k.name}\nNow: ${now(k)}\nOf the whole: ${Math.round(p[0] / p[1] * 100)}%`)}">${bar}</svg>`; }
    const v = (k.axis === 'r' ? shown() : C[k.key] || []) || [], w = v.filter(x => x != null); if(w.length < 2) return '';
    const lo = Math.min(k.axis === 'r' ? 100 : 0, ...w), hi = Math.max(...w, lo + 1), y = x => 15 - (x - lo) / (hi - lo) * 13, n = v.length;
    const say = x => k.fmt ? k.fmt(x) : String(Math.round(x)); return `<svg class="sp" viewBox="0 0 72 16" aria-hidden="true" data-tip="${H(`${k.name}, the trend ahead\nFirst: ${say(w[0])}\nLowest: ${say(Math.min(...w))}\nHighest: ${say(Math.max(...w))}\nLast: ${say(w[w.length - 1])}`)}">${lo < 0 ? `<path d="M0 ${y(0).toFixed(1)}H72" stroke="#56636A" stroke-dasharray="2 2"/>` : ''}${NLP.pieces(v.map((x, i) => [i * 70 / (n - 1) + 1, x == null ? 0 : y(x)]), v, i => HUE[pointTone(k, i)]).map(q => `<path class="ln1" d="${q.d}" fill="none" stroke="${q.c}" stroke-width="1.7" stroke-linejoin="round"/>`).join('')}</svg>`;
  }
  // While a change is tried: what it does to each number, now or by the end of the line.
  function delta(k){
    if(!k.fmt || k.one){ const a = now(k, C), b = now(k, B); return a === b ? '<span class="qt">same</span>' : `<span>was ${H(b)}</span>`; }
    const a = k.val(C), b = k.val(B), diff = (x, y, tail) => { const up = x > y, d = k.fmt(Math.abs(x - y)); if(!/[1-9]/.test(d)) return `<span>was ${H(k.fmt(y))}${tail || ''}</span>`; return `<span class="${up !== !!k.less ? 'gr' : 'rd'}">${up ? '▲' : '▼'} ${H(k.fmt(Math.abs(x - y)).replace('/100', ''))}${tail || ''}</span>`; };
    if(a != null && b != null && k.fmt(a) !== k.fmt(b)) return diff(a, b);
    const x = end(k, C), y = end(k, B); return x == null || k.fmt(x) === k.fmt(y) ? '<span class="qt">same</span>' : diff(x, y, ' <i>later</i>');
  }
  function lines(){
    let r = LIST.filter(k => filt === 'all' || (filt === 'n' ? k.tone(C) : k.grp === filt));
    if(sort != null){ const val = k => { const v = k.fmt ? k.val(C) : null; return typeof v === 'number' ? v : -Infinity; }, fin = k => { const v = end(k); return v == null ? -Infinity : v; };
      const g = [k => k.code, k => k.name, val, fin, fin, k => ({ ruby:0, amber:1 }[k.tone(C)] ?? 2)][sort]; r = r.slice().sort((a, b) => { const x = g(a), y = g(b); return (x < y ? -1 : x > y ? 1 : 0) * dir; }); }
    return r;
  }
  function tiles(){ const tr = trying(); $('.tape').innerHTML = ['ODD', 'FUN', 'LFT', 'SRT', 'COV', 'WAL'].map(c => { const k = by[c]; return `<button type="button" data-k="${c}" class="${sel === c ? 'on' : ''}" aria-pressed="${sel === c}"><span>${H(k.name)}</span><b class="${cl(k.tone(C)) || 'gr'}">${H(now(k))}</b><small${tr ? ' class="pl"' : ''}>${H(tr ? `your plan: ${now(k) === now(k, B) ? 'the same' : now(k, B)}` : k.tile(C))}</small></button>`; }).join(''); }
  function table(){
    const keepT = $('.lst'), y = keepT ? keepT.scrollTop : 0, tr = trying();
    $('.flt').innerHTML = '<h2>Your numbers</h2>' + [['all','All'], ['m','Money'], ['f','Future'], ['n','Needs a look']].map(x => `<button type="button" data-f="${x[0]}" aria-pressed="${filt === x[0]}">${x[1]}</button>`).join('');
    const heads = ['Code', 'Name', 'Now', tr ? 'Changes by' : 'In 12 months', 'Trend', 'State'];
    const body = lines().map(k => { const t = stateOf(k), e = end(k); return `<tr data-k="${k.code}" tabindex="0" class="${k.code === sel ? 'on' : ''}"><td>${k.code}</td><td>${H(k.name)}</td><td class="${cl(t)}">${H(now(k))}</td><td class="xs${tr ? '' : ' qt'}">${tr ? delta(k) : k.axis === 'm' ? (e == null ? '–' : H(k.fmt(e))) : k.axis === 'a' ? `${H(k.fmt(e))} peak` : '–'}</td><td class="tn">${trend(k)}</td><td><span class="dot ${t}" role="img" aria-label="${STATE[t]}" title="${STATE[t]}"></span></td></tr>`; }).join('');
    $('.lst').innerHTML = `<table><thead><tr>${heads.map((x, i) => `<th class="${i === 3 ? 'xs' : i === 4 ? 'tn' : ''}"${sort === i ? ` aria-sort="${dir > 0 ? 'ascending' : 'descending'}"` : ''}><button type="button" data-s="${i}">${x}${sort === i ? (dir > 0 ? ' ↑' : ' ↓') : ''}</button></th>`).join('')}</tr></thead><tbody>${body || '<tr class="no"><td colspan="6">Nothing needs a look.</td></tr>'}</tbody></table>`;
    $('.lst').scrollTop = y;
  }
  // Round steps for the chart's scale: money in the currency on screen, everything else as it is.
  function scale(k, lo, hi){
    if(k.fmt === kr || k.fmt === ks){ return NLP.ticks(lo, hi, 4, v => { const m = /[\d.,]+([KM])/.exec(ks(v)); return m ? ks(v).replace(m[0], +(Math.abs(v * X.rate()) / (m[1] === 'K' ? 1e3 : 1e6)).toFixed(2) + m[1]) : ks(v); }); }
    if(hi === lo) hi = lo + 1; const raw = (hi - lo) / 4, mag = Math.pow(10, Math.floor(Math.log10(raw))), st = [1, 2, 2.5, 5, 10].map(x => x * mag).find(x => x >= raw - 1e-9), a = Math.floor(lo / st) * st, z = Math.ceil(hi / st - 1e-9) * st, ticks = []; for(let v = a; v <= z + st / 2; v += st) ticks.push([v, minus(+v.toFixed(2)) + (k.fmt === pc ? '%' : '')]); return { min:a, max:z, ticks };
  }
  function chart(){
    const k = by[sel], cw = $('.cw'), can = LIST.filter(x => k.axis && k.axis !== 'r' && x.axis === k.axis && x !== k && x.fmt === k.fmt && !['INC', 'CST'].includes(x.code)); if(cmp && !can.includes(by[cmp])) cmp = null;
    $('.chh').innerHTML = `<h2>${H(k.name)}</h2>` + (can.length ? '<span class="qt">Compare</span>' + can.slice(0, 4).map(x => `<button type="button" data-c="${x.code}" aria-pressed="${cmp === x.code}" title="${H(x.name)}">${x.code}</button>`).join('') : '');
    const w = cw.clientWidth, h = cw.clientHeight; box = w + 'x' + h; if(w < 60 || h < 60) return;
    if(k.bars){
      const b = k.bars(C), mx = Math.max(1, ...b.map(x => x[1])), hh = Math.min(58, (h - 24) / b.length), nw = 92, vw = 96;
      $('.rd1').innerHTML = `<b class="${cl(k.tone(C)) || 'gr'}">${H(now(k))}</b><span>${H(k.head(C))}</span>`;
      cw.innerHTML = `<svg role="img" aria-label="${H(k.head(C))}"><g font-size="13" font-family="Inter,sans-serif" fill="#E8ECEA">${b.map((x, i) => { const y = 14 + i * hh, W = Math.max(2, (w - 28 - nw - vw) * x[1] / mx); return `<text x="14" y="${y + hh / 2 + 4}">${H(x[0])}</text><rect x="${14 + nw}" y="${y + hh * .2}" width="${x[1] ? W : 0}" height="${hh * .6}" rx="3" fill="${x[2]}"/><text x="${14 + nw + (x[1] ? W + 8 : 0)}" y="${y + hh / 2 + 4}">${x[1] ? H(ks(x[1])) : 'Not set'}</text>`; }).join('')}</g></svg>`; return;
    }
    // A number that counts things lists them by name (the names come from nl/x-meaning.js).
    const L0 = k.list ? within(() => NLMN.items(NLMN.byCode(k.code).id)) : [];
    if(L0.length){
      const many9 = L0.some(x => x.bar != null);
      $('.rd1').innerHTML = `<b class="${cl(k.tone(C)) || 'gr'}">${H(now(k))}</b><span>${H(k.head(C))}</span>`;
      cw.innerHTML = `<div class="ls${many9 ? ' bars' : ''}" tabindex="0" role="group" aria-label="${H(k.name)}">${L0.map(x => `<div class="li${x.out ? ' out' : ''}"><span class="nm">${H(x.name)}<small>${H(x.sub || '')}</small></span>${x.bar != null ? `<span class="br" aria-hidden="true"><i class="${x.tone}" style="width:${Math.max(1, Math.min(100, x.bar * 100)).toFixed(1)}%"></i></span>` : ''}<b class="${{ ruby:'rd', amber:'am', green:'gr' }[x.tone] || ''}">${H(x.val)}</b></div>`).join('')}${many9 ? '' : `<div class="li sum"><span class="nm">Together</span><b>${H(k.rows(C)[0][1])}</b></div>`}</div>${many9 ? '<p class="ft">Share of your retirement income. White line: 70%.</p>' : ''}<button type="button" class="mo" hidden>More below ↓</button>`;
      const ls = cw.querySelector('.ls'), mo = cw.querySelector('.mo'), see = () => { mo.hidden = ls.scrollHeight - ls.scrollTop - ls.clientHeight < 8; }; if(ls.scrollHeight > ls.clientHeight + 8) cw.firstChild.classList.add('has'); ls.addEventListener('scroll', see, { passive:true }); mo.onclick = () => ls.scrollBy({ top:ls.clientHeight * .7 }); see(); return;
    }
    if(!k.axis){
      const p = partOf(k, C) || [0, 0], n = Math.min(p[1], 13) || 1, g = 6, s = Math.max(8, Math.min(44, (w - 28 - (n - 1) * g) / n)), rowsN = Math.ceil(p[1] / n), each = inPlace(k), ok = i => each ? each[i] : i < p[0];
      // The words under the boxes go on to a new line where the picture is narrow.
      const lines = (a, b) => { const fit = Math.max(18, Math.floor((w - 28) / 6.8)), out = ['']; `${a} ${b || ''}`.trim().split(' ').forEach(x => { const l = out[out.length - 1]; if(l && l.length + 1 + x.length > fit) out.push(x); else out[out.length - 1] = l ? l + ' ' + x : x; }); return out.map((x, i) => `<tspan x="14" dy="${i ? 18 : 0}">${H(x)}</tspan>`).join(''); };
      $('.rd1').innerHTML = `<b class="${cl(k.tone(C)) || (p[1] ? 'gr' : '')}">${H(now(k))}</b><span>${H(k.head(C))}</span>`;
      cw.innerHTML = `<svg role="img" aria-label="${H(k.head(C))}">${Array.from({ length:p[1] }, (_, i) => `<rect x="${14 + (i % n) * (s + g)}" y="${20 + Math.floor(i / n) * (s + g)}" width="${s}" height="${s}" rx="4" fill="${ok(i) ? '#2F7F5B' : each || k.tone(C) === 'ruby' ? '#E0665C' : AM}"/>`).join('')}<text x="14" y="${46 + rowsN * (s + g)}" fill="#9BA7A6" font-size="12.5" font-family="Inter,sans-serif">${lines(!p[1] ? 'Not known yet.' : each ? `${p[0] === p[1] ? 'Green has money left.' : 'Green has money left. Red runs short.'} The first box is ${k.code === 'YRS' ? C.years[0].year : long(C.keys[0])}.` : p[0] === p[1] ? 'Green holds.' : k.tone(C) === 'ruby' ? 'Green holds. Red needs you.' : 'Green holds. Amber needs a look.', k.what || '')}</text></svg>`; return;
    }
    const v = k.axis === 'r' ? shown() : C[k.key], L = k.axis === 'm' ? C.keys.map(NLP.monthShort) : k.axis === 'r' ? ageList() : C.ages, none = !v || !v.some(x => x != null);
    if(none){ $('.rd1').innerHTML = `<b>${H(now(k))}</b><span>${H(k.head(C))}</span>`; cw.innerHTML = ''; return; }
    const v2 = cmp ? C[by[cmp].key] : null, o = trying() ? (k.axis === 'r' ? curves.get(curveKey({})) : B[k.key]) : null, n = v.length, all = [...v, ...(v2 || []), ...(o || [])].filter(x => x != null), line = k.axis === 'a';
    const lo0 = k.axis === 'r' ? Math.max(0, Math.min(...all) - 8) : Math.min(0, ...all), sc = scale(k, lo0, k.axis === 'r' ? 100 : Math.max(...all, 0)), lo = sc.min, hi = sc.max;
    const l = 14 + Math.max(...sc.ticks.map(t => String(t[1]).length)) * 7.1, r = 12, t = 16, b = 26, XX = i => l + (w - l - r) * (i + .5) / n, Y = x => t + (h - t - b) * (1 - (x - lo) / ((hi - lo) || 1)), bw = (w - l - r) / n * .62;
    let s = sc.ticks.map(q => `<path d="M${l} ${Y(q[0]).toFixed(1)}H${w - r}" stroke="${Math.abs(q[0]) < 1e-9 ? '#6C7B82' : '#1F2529'}"/><text x="${l - 8}" y="${(Y(q[0]) + 4).toFixed(1)}" text-anchor="end">${H(q[1])}</text>`).join('');
    if(hov != null && hov >= n) hov = null;
    const hi1 = hov != null ? hov : k.axis === 'r' ? L.indexOf(C.f.retAge) : null; if(hi1 != null && hi1 >= 0) s += `<rect x="${l + (w - l - r) * hi1 / n}" y="${t}" width="${(w - l - r) / n}" height="${h - t - b}" fill="#1B2228"/>`;
    const path = a => { let d = ''; a.forEach((x, i) => { if(x == null) return; d += (d ? 'L' : 'M') + XX(i).toFixed(1) + ' ' + Y(x).toFixed(1); }); return d; }, lastAt = a => { let j = 0; a.forEach((x, i) => { if(x != null) j = i; }); return j; };
    if(line) s += `<path d="${path(v)}L${XX(lastAt(v))} ${Y(Math.max(0, lo))}L${XX(0)} ${Y(Math.max(0, lo))}Z" fill="${GR}" opacity=".13"/>${NLP.pieces(v.map((x, i) => [XX(i), x == null ? 0 : Y(x)]), v, i => HUE[pointTone(k, i)]).map(q => `<path d="${q.d}" fill="none" stroke="${q.c}" stroke-width="2"/>`).join('')}`;
    else v.forEach((x, i) => { if(x == null) return; const z = Y(Math.max(lo, 0)), y = Y(x); s += `<rect x="${(XX(i) - bw / 2).toFixed(1)}" y="${Math.min(y, z).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1.5, Math.abs(y - z)).toFixed(1)}" rx="2" fill="${{ none:'#6C7B82', ruby:RD, amber:AM, '':'#4DB985' }[pointTone(k, i)]}"${k.axis === 'r' && L[i] !== C.f.retAge ? ' opacity=".62"' : ''}/>`; });
    if(o && o.some((x, i) => x != null && v[i] != null && Math.abs(x - v[i]) > .01 || (x == null) !== (v[i] == null))) s += `<path d="${path(o)}" fill="none" stroke="${AM}" stroke-width="1.6" stroke-dasharray="4 4"/><text x="${w - r}" y="${t - 3}" text-anchor="end" style="fill:${AM}">dashed: your plan today</text>`;
    if(v2) s += `<path d="${path(v2)}" fill="none" stroke="${BL}" stroke-width="2"/>` + (n < 20 ? v2.map((x, i) => x == null ? '' : `<circle cx="${XX(i)}" cy="${Y(x)}" r="2.6" fill="${BL}"/>`).join('') : '');
    const ev = Math.max(1, line ? 5 * Math.ceil(n * 7 / (w - l - r)) : n * 34 > w - l - r ? 2 : 1); L.forEach((x, i) => { const tick = line ? x % ev === 0 : i % ev === 0; if(i === hi1 || (tick && (hi1 == null || Math.abs(i - hi1) * (w - l - r) / n > 30))) s += `<text x="${XX(i).toFixed(1)}" y="${h - 8}" text-anchor="middle"${i === hi1 ? ' style="fill:#fff"' : ''}>${H(x)}</text>`; });
    const cap = { m:'the next 12 months', r:'if you retire at each age', a:'at each age' }[k.axis];
    cw.innerHTML = `<svg role="img" aria-label="${H(`${k.name}, ${cap}. ${k.head(C)}`)}"><g font-family="var(--mono)" font-size="11.5" fill="#9BA7A6">${s}</g></svg>`; cw._at = x => { const cr = cw.getBoundingClientRect(), i = Math.floor(((x - cr.left) * (cw.clientWidth / cr.width || 1) - l) / ((w - l - r) / n)); return i < 0 || i >= n ? null : i; };
    const at = hi1 != null && hi1 >= 0 ? hi1 : line ? v.indexOf(top(v)) : 0, pre = { m:'', r:'Retire at ', a:'Age ' }[k.axis], val = v[at];
    $('.rd1').innerHTML = `<span>${H(pre + (k.axis === 'm' ? NLP.monthLabel(C.keys[at]) : L[at]))}</span><b class="${{ none:'', ruby:'rd', amber:'am', '':'gr' }[pointTone(k, at)]}">${val == null ? '–' : H(k.fmt(val))}</b>` + (v2 ? `<b class="bl">${v2[at] == null ? '–' : H(by[cmp].fmt(v2[at]))}</b><span>${H(by[cmp].name)}</span>` : `<span>${cap}</span>`);
  }
  function bottom(){
    const g = NLM.monthNow().groups, col = { trip:'#F2A65A', cost:BL, sav:GR }, o = g.map(x => [x.name, x.total, 'CST', col.cost]).concat([['Saving', C.sav[0], 'SAV', col.sav], ['Trips', C.trp[0], 'TRP', col.trip]]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]), m = Math.max(1, ...o.map(x => x[1]));
    $('.b1 h2').textContent = `Where ${month()} goes`;
    $('.b1 .sc').innerHTML = o.map(x => `<button type="button" class="ln" data-k="${x[2]}" data-tip="${H(`${x[0]}\nThis month: ${NLP.money(Math.round(x[1]))}\nOf what goes out: ${Math.round(x[1] / o.reduce((t, z) => t + z[1], 0) * 100)}%`)}"><span title="${H(x[0])}">${H(x[0])}</span><i style="width:${(x[1] / m * 100).toFixed(1)}%;background:${x[3]}"></i><span>${H(NLP.money(Math.round(x[1])))}</span></button>`).join('') || '<p class="qt">Nothing goes out yet.</p>';
    const E = C.trips.map(x => [x.i, x.name, -x.amount, 'TRP', 'rd']); C.fun.forEach((x, i) => { if(x < -.5 && (!i || C.fun[i - 1] >= -.5)) E.push([i + .1, 'Fun Fund goes below zero', x, 'FUN', 'rd']); if(i && x >= -.5 && C.fun[i - 1] < -.5) E.push([i, 'Fun Fund is back above zero', x, 'FUN', 'gr']); });
    const rt = X.rate(), mx = top(C.fun) * rt, round = mx > 10 ? Math.pow(10, Math.floor(Math.log10(mx))) : 0, y = round ? C.fun.findIndex(x => x * rt >= round) : -1; if(y > 0) E.push([y + .2, `Fun Fund passes ${NLP.money(round / rt)}`, C.fun[y], 'FUN', 'gr']);
    if(window.NLE) NLE.coming().forEach(x => E.push([x[0] + .3, x[1], x[2], x[3] ? 'CST' : 'INC', x[3] ? 'gr' : 'rd']));
    if(C.put[11] > C.saved + 1) E.push([11.5, 'Your savings reach', C.put[11], 'SAV', 'gr']);
    $('.b2 .sc').innerHTML = E.sort((a, b) => a[0] - b[0]).map(e => { const q = C.keys[Math.floor(e[0])]; return `<button type="button" class="ev" data-k="${e[3]}"><span>${H(NLP.monthShort(q))} ${q.slice(2, 4)}</span><span title="${H(e[1])}">${H(e[1])}</span><span class="${e[4]}">${H(NLP.money(Math.round(e[2])))}</span></button>`; }).join('') || '<p class="qt">Nothing special in the next 12 months.</p>';
  }
  // Steps the slider moves in, in the money on screen: 1 000 kr, $100…
  function saveStep(){ const s = Math.max(1, base().save * X.rate()) , p = base().save > 0 ? Math.pow(10, Math.floor(Math.log10(s)) - 1) : 0; return p ? p / X.rate() : X.step() / 3; }
  // The slider goes up to everything that comes in, or three times today's saving, and further when more is typed.
  const saveTop = (b, st) => Math.ceil((Math.max(C.inc[0] || 0, b.save * 3, T.save || 0, b.save + st * 18) - b.save) / st);
  function tryBox(){
    const b = base(), st = saveStep(), low = Math.max(0, Math.ceil(b.save / st - 1e-6)), ups = saveTop(b, st), l = later(), ages = agesAll();
    let h = `<div class="tr"><span>Save each month</span><span class="amt"><input type="text" inputmode="decimal" class="v1" data-nl-keep="no" aria-label="Save each month, exact amount"> ${H(X.sym())}</span><input type="range" data-t="save" data-nl-keep="no" min="${-low}" max="${ups}" step="1" value="${Math.round(((T.save ?? b.save) - b.save) / st)}" aria-label="Save each month"><p class="sh rd" hidden></p></div>`;
    if(ages.length > 1) h += `<label class="tr"><span>Retire at</span><b class="v2"></b><input type="range" data-t="age" data-nl-keep="no" min="${ages[0]}" max="${ages[ages.length - 1]}" step="1" value="${T.age ?? b.age}" aria-label="Retire at"></label>`;
    if(l){ const c = l.o.changes, one = c.length === 1, n = c[0].cost, what = one ? n.charAt(0).toLowerCase() + n.slice(1) : 'the trip'; h += `<div class="tr"><span title="${H(l.cause.name)}">Pay ${/^(the|my|our) /i.test(what) ? '' : 'the '}${H(what)} in</span><span class="sw" role="group" aria-label="When to pay it"><button type="button" data-h="0">${H(NLP.monthShort(l.cause.key))}</button><button type="button" data-h="1">${H(NLP.monthShort(c[0].to_month))}</button></span></div>`; }
    $('.b3 .sc').innerHTML = h; marks();
  }
  function marks(){
    const b = base(), tr = trying(), set = (s, t) => { const e = $(s); if(e) e.textContent = t; };
    const box1 = $('.v1'); if(box1 && box1 !== document.activeElement) box1.value = X.shown(T.save ?? b.save).toLocaleString('en-GB').replace(/,/g, '\u00a0');
    const sh = $('.sh'); if(sh){ const g = T.save != null && T.save > b.save ? C.gap : null; sh.hidden = !g; sh.textContent = !g ? '' : g.same ? `${NLP.money(g.gap)} short every month` : g.n === 1 ? `${NLP.money(g.gap)} short in ${mon(g.key)}` : `short in ${g.n} months, up to ${NLP.money(g.gap)}`; if(g && g.covered) sh.textContent += ', paid by the Fun Fund'; } set('.v2', String(T.age ?? b.age)); host.querySelectorAll('[data-h]').forEach(x => x.setAttribute('aria-pressed', String((x.dataset.h === '1') === !!T.pay)));
    const say = tr ? `You are trying a change: ${words()}. These are not your real numbers.` : '', tb = $('.tb'), sp = tb.firstChild; if(sp.textContent !== say) sp.textContent = say; tb.hidden = !tr; $('.as').innerHTML = tr ? '' : `From your plan, ${H(new Date().toLocaleDateString('en-GB', { day:'numeric', month:'short' }))}`;
  }
  function draw(){ if(!host || !host.isConnected) return; tiles(); table(); chart(); bottom(); marks(); }
  // The odds line needs eleven runs of the plan: worked out once the screen has rested a moment.
  function settle(ms){ clearTimeout(soon); soon = setTimeout(() => { if(!host || !host.isConnected || !C || C.pct == null) return; const t = { save:T.save, pay:T.pay }; if(trying()) curve({}); curve(t); lineT = t; table(); if(sel === 'ODD') chart(); if(U().chosen === 'ODD') NLP.refreshPanel(); }, ms); }
  let raf = 0;
  function moved(){ if(raf) return; raf = requestAnimationFrame(() => { raf = 0; if(!host || !host.isConnected) return; if(!trying()) T = {}; work(); U().chosen = null; draw(); if(window.nlFace && nlFace() === 'chat') nlFlip('overview'); else NLP.refreshPanel(); settle(260); }); }
  function undo(){ const had = document.activeElement && document.activeElement.classList.contains('rs'); T = {}; U().chosen = null; work(); lineT = {}; if(host && host.isConnected){ tryBox(); draw(); settle(0); } NLP.refreshPanel(); if(had){ const t = $('.b3 input[type=range]'); if(t) t.focus(); } }
  function choose(id){ if(!host || !host.isConnected) return; if(id && by[id]) sel = id; hov = null; draw();
    const r = host.querySelector(`tr[data-k="${sel}"]`), s = $('.lst'); if(r && s && id){ const a = r.offsetTop - 30, z = r.offsetTop + r.offsetHeight; if(a < s.scrollTop) s.scrollTop = a; else if(z > s.scrollTop + s.clientHeight) s.scrollTop = z - s.clientHeight; } }
  K.tabs.terminal = choose;

  // ── Typing a code or a word ──────────────────────────────────────────────
  const WORDS = { ODD:'retire retirement chance age pension odds sure pensionering chans', SAV:'saving savings save put aside spara sparande', SRT:'saving rate sparkvot', FUN:'fun fund leftover buffer nojesfond', CRT:'spending ratio kostnader andel', CST:'spending bills home food expenses kostnader utgifter', INC:'income salary pay inkomst lon', OUT:'spending out utgifter', TRP:'travel holiday trip resor resa', COV:'buffer emergency cushion months runway buffert', ALL:'total everything wealth allt pengar', NET:'net worth wealth property house home nettoformogenhet formogenhet', DEB:'mortgage debt loan owed owe bolan skuld lan', SHT:'short below zero kort', LST:'lasts runway run out racker', OWN:'accounts savings konton', PEN:'pension minpension pensioner', PLC:'live abroad places country platser utomlands', WAL:'bricks wall livsvagg', YRS:'future ahead years framtid ar', LFT:'left over short kvar' };
  const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  function find(q){
    q = fold(q); if(!q) return []; const s = k => { const c = k.code.toLowerCase(), w = WORDS[k.code] || '', n = fold(k.name); return c === q ? 0 : c.startsWith(q) && q.length < 4 ? 1 : w.split(' ').some((x, i) => i < 2 && x.startsWith(q)) ? 1.5 : n.split(' ').some(x => x.startsWith(q)) ? 2 : w.includes(q) || n.includes(q) ? 3 : k.axis === 'm' && C.trips.some(x => k.code === 'TRP' && fold(x.name).includes(q)) ? 3 : 9; };
    const hit = LIST.map(k => [s(k), k]).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0]).slice(0, 5).map(x => x[1]); if(hit.length) return hit;
    const r = NLMN.read(q); return r ? r.list.map(e => by[e.t]).filter(Boolean) : [];   // "what is places that fit", typed here
  }
  function suggest(){ const q = $('.q').value.trim(), s = $('.sug'); found = find(q); s.hidden = !q; $('.q').setAttribute('aria-expanded', String(!!q)); s.innerHTML = found.length ? found.map((k, i) => `<button type="button" role="option" aria-selected="${i === fi}" data-k="${k.code}" class="${i === fi ? 'on' : ''}"><b>${k.code}</b><span>${H(k.name)}</span><i class="${cl(k.tone(C))}">${H(now(k))}</i></button>`).join('') : '<p>No number by that name. Try FUN, SAV or ODD.</p>'; }
  const shut = () => { const q = $('.q'); if(q){ q.value = ''; q.setAttribute('aria-expanded', 'false'); $('.sug').hidden = true; } };

  // ── The tab ──────────────────────────────────────────────────────────────
  const html = () => `<div class="nlt-t"><div class="hd"><div class="cmd"><span aria-hidden="true">&gt;</span><input class="q" id="nlt-q" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="nlt-sug" aria-label="Type a code or a word" placeholder="Type FUN, saving, odds…"><em class="as"></em>${NLP.fullBtn ? NLP.fullBtn() : ''}<div class="sug" id="nlt-sug" role="listbox" hidden></div></div><div class="tb" role="status" hidden><span></span><button type="button" class="rs">Back to my plan</button></div></div>
<div class="tape"></div>
<div class="mid"><div class="p"><div class="ph flt"></div><div class="sc lst"></div></div><div class="p"><div class="ph chh"></div><div class="rd1"></div><div class="cw"></div></div></div>
<div class="bot"><div class="p b1"><div class="ph"><h2></h2></div><div class="sc"></div></div><div class="p b2"><div class="ph"><h2>Coming up</h2></div><div class="sc"></div></div><div class="p b3"><div class="ph"><h2>Try a change</h2></div><div class="sc"></div></div></div></div>`;
  const phone = () => document.documentElement.classList.contains('nl-phone') && !!NLP.openSheet;
  const hasPlan = K.hasPlan;
  function wire(body){
    if(!hasPlan()){ host = null; return; }
    host = body.querySelector('.nlt-t'); work(); const id = U().chosen; if(id && by[id]) sel = id;
    lineT = { save:T.save, pay:T.pay }; tryBox(); draw(); if(!shown()) settle(40);
    host.addEventListener('click', e => {
      if(!e.target.closest('.cmd')) $('.sug').hidden = true;
      const b = e.target.closest('[data-k],[data-f],[data-s],[data-c],[data-h],.rs'); if(!b) return; const d = b.dataset;
      if(b.classList.contains('rs')) undo();
      else if(d.k){ const row = b.tagName === 'TR'; shut(); K.pick(d.k); if(row) focusRow(); if(phone()) NLP.openSheet(); }
      else if(d.f){ filt = d.f; table(); refocus(`[data-f="${d.f}"]`); } else if(d.s){ const i = +d.s; if(sort === i) dir = -dir; else { sort = i; dir = 1; } table(); refocus(`[data-s="${i}"]`); }
      else if(d.c){ cmp = cmp === d.c ? null : d.c; chart(); refocus(`[data-c="${d.c}"]`); } else if(d.h){ T.pay = d.h === '1'; moved(); }
    });
    host.addEventListener('input', e => { const t = e.target; if(t.classList.contains('q')){ fi = 0; suggest(); } else if(t.dataset.t === 'save'){ const b = base(); const st = saveStep(); T.save = +t.value ? (+t.value <= +t.min ? 0 : Math.max(0, Math.round(b.save / st + +t.value) * st)) : null; moved(); } else if(t.dataset.t === 'age'){ T.age = +t.value; moved(); } });
    // An exact amount, typed: Enter or leaving the box tries it.
    host.addEventListener('change', e => { const t = e.target; if(!t.classList.contains('v1')) return; const n = X.typedExact(t.value), b = base(); if(n == null || n < 0){ NLP.toast('Type an amount, such as 5000.', 'warn'); marks(); return; } T.save = same(n, b.save) ? null : n; tryBox(); moved(); });
    host.addEventListener('keydown', e => {
      if(e.target.classList.contains('v1')){ if(e.key === 'Enter'){ e.preventDefault(); e.target.blur(); } else if(e.key === 'Escape'){ e.nlDone = true; e.target.value = ''; marks(); e.target.value = X.shown(T.save ?? base().save); e.target.blur(); } return; }
      const r = e.target.closest('tr[data-k]'), q = e.target.classList.contains('q'), step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
      if(r && step){ e.preventDefault(); const l = lines(), n = l[l.findIndex(k => k.code === sel) + step]; if(n){ K.pick(n.code); focusRow(); } }
      else if(r && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); K.pick(r.dataset.k); focusRow(); }
      else if(q && step){ e.preventDefault(); fi = Math.max(0, Math.min(found.length - 1, fi + step)); suggest(); }
      else if(q && e.key === 'Enter' && found[fi]){ e.preventDefault(); const c = found[fi].code; shut(); K.pick(c); if(phone()){ e.target.blur(); NLP.openSheet(); } }
      else if(!q && e.key === 'Escape' && U().chosen){ e.nlDone = true; K.pick(null); if(r) focusRow(); }
      else if(q && e.key === 'Escape'){ if($('.q').value) e.nlDone = true; shut(); }
    });
    const cw = $('.cw'); cw.setAttribute('data-own-tip', ''); const over = e => { const i = cw._at ? cw._at(e.clientX) : null; if(i !== hov && by[sel].axis){ hov = i; chart(); } };
    cw.addEventListener('pointermove', over); cw.addEventListener('pointerdown', over); cw.addEventListener('pointerleave', e => { if(e.pointerType !== 'touch' && hov != null){ hov = null; chart(); } });
    if(window.ResizeObserver) new ResizeObserver(() => { if(cw.isConnected && cw.clientWidth + 'x' + cw.clientHeight !== box) chart(); }).observe(cw);
  }
  const refocus = s => { const b = $(s); if(b) b.focus({ preventScroll:true }); }, focusRow = () => refocus(`tr[data-k="${sel}"]`);
  document.addEventListener('keydown', e => { if(e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || !host || !host.isConnected || !host.offsetParent || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable) return; e.preventDefault(); $('.q').focus(); });

  // ── The side panel ───────────────────────────────────────────────────────
  function changes(){ const b = base(), out = [], l = T.pay && later(); if(T.save != null && !same(T.save, b.save)) out.push(['Saving each month', kr(b.save), kr(T.save), `saving ${kr(T.save)} a month`]); if(T.age != null && T.age !== b.age) out.push(['Retire at', String(b.age), String(T.age), `retiring at ${T.age}`]);
    if(l) l.o.changes.forEach(c => out.push([c.cost, long(l.cause.key), long(c.to_month), `${c.cost} paid in ${long(c.to_month)}`])); return out; }
  const words = () => changes().map(x => x[3]).join(', ');
  // Something worked out with the change in it (or on the plan when nothing is tried).
  const within = fn => trying() ? X.whatIf(mutOf(T), () => K.plain(fn)) : K.plain(fn);
  function overview(){
    if(!hasPlan()) return K.noPlan();
    if(!C || planSig() !== sigB) work();
    const row = k => K.row(k.code, k.name, now(k), k.tone(C));
    const k = by[U().chosen];
    if(trying() && !k){
      const d = C.pct != null && B.pct != null ? C.pct - B.pct : 0, less = B.short - C.short, say = less > 0 && d < -1 ? 'This helps this year, but lowers your odds later in life.' : less < 0 && d > 1 ? 'This helps later in life, but makes more months end short.' : less > 0 ? (C.short ? 'This helps, but some months still end short.' : 'This clears every short month.') : less < 0 ? 'This makes more months end short.' : d > 0 ? 'This helps later in life, not this year.' : d < 0 ? 'This lowers your odds.' : 'Little changes.';
      const ch = changes(), arrow = (a, b) => a === b ? 'The same' : `${a} → ${b}`, by12 = ['FUN', 'SAV', 'COV'].map(c => { const k = by[c]; return [k.name, end(k, B) == null ? '–' : arrow(k.fmt(end(k, B)), k.fmt(end(k, C)))]; });
      return { own:true, headline:`${C.short ? `${C.short} ${many(C.short, 'month ends', 'months end')} short` : 'No month ends short'}${C.pct == null ? '' : `, odds ${C.pct} in 100`}.`, graphic:`${T.save != null && T.save > B.f.save && C.gap ? `<p class="nl-say nlx-gap">${H(X.saveGapSay(C.gap))}</p>` : ''}<p class="nl-say">${say} Your plan today has ${B.short || 'no'} short ${many(B.short, 'month', 'months')}${B.pct == null ? '' : ` and odds of ${B.pct}`}.</p>${K.rows('What will change', K.facts(ch.map(x => [x[0], `${x[1]} → ${x[2]}`])))}${K.rows('In a year from now', K.facts(by12))}${K.rows('Later in life', K.facts([['Retirement odds', arrow(now(by.ODD, B), now(by.ODD, C))], ['All your money, highest', arrow(ks(top(B.all)), ks(top(C.all)))]]))}`, groups:[],
        button:{ label:'Apply this change', onclick:'NLKT.apply()' }, links:[{ label:'Back to my plan', onclick:'NLKT.undo()' }] };
    }
    if(k){
      const grown = k.code === 'OWN', tr = trying(), was = now(k, B), old = tr ? k.rows(B) : [], facts = k.rows(C).map(r => { const o = old.find(x => x[0] === r[0]); return o && o[1] !== r[1] ? [r[0], r[1], o[1]] : r; }), e = NLMN.byCode(k.code);
      const t = k.tone(C), v = k.axis === 'm' ? C[k.key] : null, where = NLP.viewOf(...k.page.split('/')), page = where ? (where.sub || where.tab[0]) : '';
      const g = v ? `<div class="nlk-g" aria-hidden="true">${v.map((x, i) => `<i data-tip="${H(`${NLP.monthLabel(C.keys[i])}\n${k.name}: ${x == null ? 'Not known' : k.fmt(x)}${/^(TRP|LFT|OUT)$/.test(k.code) ? { ruby:'\nThis month ends short', amber:'\nThe Fun Fund pays the gap' }[pointTone(k, i)] || '' : ''}`)}" style="background:${{ none:'#E1E1E6', ruby:'#C2453B', amber:'#E8B45A', '':'#3B8C63' }[pointTone(k, i)]}"></i>`).join('')}</div>` : K.strip(k.axis === 'r' ? (C.pct == null ? null : [C.pct, 100]) : k.axis ? null : partOf(k, C), t, inPlace(k) || /^(LST|WAL|PLC|PEN)$/.test(k.code));
      return { headline:H(k.head(C)), graphic:`<p class="nlk-at">${k.code} · ${H(page)}</p>${K.big(grown ? facts[0][1] : now(k).replace(/ mo$/, ' months'), `${k.name}${grown ? ', ' + facts[0][0].toLowerCase() : k.axis === 'm' ? ', ' + month() : k.axis === 'a' ? ', today' : ''}`, t)}${tr ? `<p class="nl-say nlk-try">In the change you are trying. Your plan: ${grown ? H(old[0][1]) : now(k) === was ? 'the same' : H(was)}.</p>` : ''}${g}${NLMN.boxHtml(e)}${K.facts(facts)}${k.list && !phone() ? '' : NLMN.itemsHtml(e.id)}${K.rows('Connected to', k.to.map(c => row(by[c])).join(''))}`, groups:[],
        button:k.code === 'COV' && K.addSaved() || { label:`Open ${page}`, onclick:`NLK.open('', '${k.page}')` }, links:tr ? [{ label:'Back to the change', short:'The change', onclick:'NLK.pick()' }, { label:'Back to my plan', short:'My plan', onclick:'NLKT.undo()' }] : [{ label:'Back to all numbers', short:'All numbers', onclick:'NLK.pick()' }] };
    }
    const of = t => LIST.filter(x => x.tone(C) === t), r = of('ruby').length, w = of('amber').length;
    return { headline:r || w ? `${r ? `${r} of ${LIST.length} lines ${many(r, 'needs', 'need')} you` : 'Nothing needs you'}${w ? `, ${w} to watch` : ''}.` : 'All your numbers look good.', graphic:`<p class="nl-say">${K.cause()}Press a line to see its details.</p>${K.rows('Needs you', of('ruby').map(row).join(''))}${K.rows('To watch', of('amber').map(row).join(''))}`, groups:[] };
  }
  window.NLKT = {
    undo, trying:() => !!C && trying(), words:() => words(), within:fn => within(fn),
    // One number for the Ask box: as it stands now, and in the plan while a change is being tried.
    number(code){ if(!C || planSig() !== sigB) work(); const k = by[code], tr = trying(); return { val:now(k), plan:tr ? now(k, B) : null, rows:k.rows(C) }; },
    planRows(code){ if(!C || planSig() !== sigB) work(); return by[code].rows(B); },
    // The same number in another month of the next 12 (null when it is further away).
    month(code, key){ if(!C || planSig() !== sigB) work(); const k = by[code], i = C.keys.indexOf(key); if(i < 0) return null; const cut = c => Object.assign({}, c, Object.fromEntries(['keys', 'fun', 'sav', 'put', 'inc', 'cst', 'out', 'trp', 'left', 'crt', 'srt', 'cov'].map(x => [x, c[x].slice(i)]))), a = cut(C); return { val:now(k, a), plan:trying() ? now(k, cut(B)) : null, rows:code === 'LFT' ? k.rows(a) : [] }; },
    apply(){ if(!trying()) return; const ch = changes(), t = Object.assign({}, T), label = ch.map(x => x[3]).join(', '), mut = mutOf(t); T = {}; U().chosen = null; if(!NLP.record(label.charAt(0).toUpperCase() + label.slice(1), mut)){ T = t; } NLP.renderPage(P); },
    // For the tests.
    state:() => ({ T:Object.assign({}, T), trying:trying(), sel, codes:LIST.map(k => [k.code, now(k), k.tone(C)]) }),
  };
  NLP.addTab(P, { key:'terminal', label:'Terminal', render:() => hasPlan() ? html() : NLP.empty('Add what comes in and your costs first. Then every number shows here.', NLP.pill('Set up your plan', "NLP.go('nl-yourplan')")), wire, overview });

  NLP.css('nlt-css', `
html.nl .nlx-terminal { container-type:inline-size; margin-bottom:-30px; }
html.nl .nlt-t { --k:#0B0D0F; --k2:#13171A; --kl:#2A3136; --kt:#E8ECEA; --kq:#9BA7A6; --am:#FFB547; --gr:#5FD49A; --rd:#FF8A7E; --bl:#8FB8FF; --sel:#22303A; --mono:'JetBrains Mono',ui-monospace,Menlo,monospace;
  height:max(590px, calc(100vh - 49px - var(--nl-head-h, 68px) - 32px)); background:var(--k); color:var(--kt); border-radius:12px; overflow:hidden; display:grid; grid-template-rows:auto auto minmax(0,1fr) auto; font:13px/1.5 var(--nl-sans); color-scheme:dark; }
html.nl .nlt-t * { min-width:0; } html.nl .nlt-t .ph { margin:0; } html.nl .nlt-t button, html.nl .nlt-t input { font:inherit; color:inherit; } html.nl .nlt-t button { cursor:pointer; margin:0; }
html.nl .nlt-t button:focus-visible, html.nl .nlt-t input:focus-visible, html.nl .nlt-t tr:focus-visible { outline:2px solid var(--am); outline-offset:-2px; }
html.nl .nlt-t .cmd { position:relative; display:flex; align-items:center; gap:10px; padding:0 14px; height:44px; border-bottom:1px solid var(--kl); font-family:var(--mono); } html.nl .nlt-t .cmd > span { color:var(--am); font-weight:500; } html.nl .nlt-t .cmd .q { flex:1; background:none; border:0; outline:0 !important; color:var(--am); font-family:var(--mono); font-size:14px; height:42px; padding:0; box-shadow:none !important; border-radius:0; } html.nl .nlt-t .cmd:focus-within { box-shadow:inset 0 0 0 2px var(--am); border-radius:12px 12px 0 0; } html.nl .nlt-t .cmd .q::placeholder { color:var(--kq); opacity:1; } html.nl .nlt-t .cmd em { font-style:normal; color:var(--kq); font-size:12px; white-space:nowrap; }
html.nl .nlt-t .tb { display:flex; align-items:center; gap:14px; padding:7px 14px; background:var(--am); color:#231500; font-size:13.5px; font-weight:500; line-height:1.4; } html.nl .nlt-t .tb[hidden] { display:none; } html.nl .nlt-t .tb span { flex:1; } html.nl .nlt-t .tb .rs { flex:none; background:#231500; color:#fff; border:0; border-radius:999px; padding:5px 14px; min-height:30px; font-weight:600; } html.nl .nlt-t .tb .rs:focus-visible { outline-color:#231500; outline-offset:2px; } html.nl .nlt-t .tape small.pl { color:var(--am); }
html.nl .nlt-t .cw { position:relative; } html.nl .nlt-t .mo { position:absolute; left:50%; transform:translateX(-50%); bottom:6px; border:0; border-radius:999px; background:var(--k); color:#fff; box-shadow:0 0 0 1px var(--kl); font-size:12.5px; padding:5px 12px; min-height:28px; } html.nl .nlt-t .mo[hidden] { display:none; } html.nl .nlt-t .ls.bars ~ .mo { bottom:32px; } html.nl .nlt-t .cw .ls.has { height:calc(100% - 40px); } html.nl .nlt-t .cw .ls.bars.has { height:calc(100% - 68px); } html.nl .nlt-t .ls.bars.has ~ .ft { position:absolute; left:0; right:0; bottom:4px; }
html.nl.nl-phone .nlt-t .li { padding:6px 0; }
html.nl .nlt-t .ls { height:100%; overflow:auto; padding:2px 14px; box-sizing:border-box; } html.nl .nlt-t .ls.bars { height:calc(100% - 28px); } html.nl .nlt-t .ft { margin:0; padding:5px 14px 0; font-size:12.5px; color:var(--kq); }
html.nl .nlt-t .li { display:flex; align-items:center; gap:14px; padding:8px 0; border-bottom:1px solid var(--kl); font-size:14px; } html.nl .nlt-t .li .nm { flex:1; overflow-wrap:anywhere; } html.nl .nlt-t .li small { display:block; font-size:12.5px; color:var(--kq); } html.nl .nlt-t .li b { font-weight:600; font-variant-numeric:tabular-nums; text-align:right; } html.nl .nlt-t .li.out, html.nl .nlt-t .li.out small { color:var(--kq); } html.nl .nlt-t .li.out b { font-weight:500; } html.nl .nlt-t .li.sum { border-bottom:0; } html.nl .nlt-t .li.sum .nm { font-weight:600; }
html.nl .nlt-t .li .br { flex:1.2; height:10px; border-radius:3px; background:#2A3136; position:relative; } html.nl .nlt-t .li .br::after { content:''; position:absolute; left:70%; top:-3px; bottom:-3px; width:2px; background:#fff; } html.nl .nlt-t .li .br i { display:block; height:100%; border-radius:3px; background:var(--gr); } html.nl .nlt-t .li .br i.amber { background:var(--am); } html.nl .nlt-t .li .br i.ruby { background:var(--rd); } html.nl .nlt-t .ls.bars .li b { width:118px; flex:none; }
html.nl .nlt-t .sug { position:absolute; left:8px; top:42px; z-index:5; background:var(--k2); border:1px solid var(--kl); border-radius:8px; width:min(400px, calc(100% - 16px)); overflow:hidden; } html.nl .nlt-t .sug[hidden], html.nl .nlt-t .rs[hidden] { display:none; } html.nl .nlt-t .sug button { display:flex; gap:12px; width:100%; border:0; background:none; padding:9px 12px; text-align:left; } html.nl .nlt-t .sug button:hover, html.nl .nlt-t .sug .on { background:var(--sel); } html.nl .nlt-t .sug b { color:var(--am); width:38px; flex:none; } html.nl .nlt-t .sug i { font-style:normal; margin-left:auto; white-space:nowrap; } html.nl .nlt-t .sug p { margin:0; padding:9px 12px; color:var(--kq); font-family:var(--nl-sans); }
html.nl .nlt-t .tape { display:grid; grid-template-columns:repeat(6,minmax(0,1fr)); border-bottom:1px solid var(--kl); } html.nl .nlt-t .tape button { background:none; border:0; border-right:1px solid var(--kl); text-align:left; padding:8px 12px 9px; } html.nl .nlt-t .tape button:last-child { border-right:0; } html.nl .nlt-t .tape button:hover, html.nl .nlt-t .tape .on { background:var(--k2); } html.nl .nlt-t .tape .on { box-shadow:inset 0 2px 0 var(--am); }
html.nl .nlt-t .tape span, html.nl .nlt-t .tape small { display:block; color:var(--kq); font-size:12px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; } html.nl .nlt-t .tape b { font:500 18px/1.35 var(--mono); display:block; white-space:nowrap; letter-spacing:-.03em; }
html.nl .nlt-t .mid { display:grid; grid-template-columns:minmax(0,1.12fr) minmax(0,1fr); min-height:0; } html.nl .nlt-t .p { border-right:1px solid var(--kl); display:flex; flex-direction:column; min-height:0; } html.nl .nlt-t .p:last-child { border-right:0; }
html.nl .nlt-t .ph { display:flex; align-items:center; gap:4px; padding:5px 12px; border-bottom:1px solid var(--kl); min-height:40px; flex-wrap:wrap; } html.nl .nlt-t .ph h2 { margin:0 auto 0 0; font:600 13px/1.4 var(--nl-sans); color:var(--am); } html.nl .nlt-t .ph .qt { font-size:12.5px; } html.nl .nlt-t .ph button { border:0; background:none; color:var(--kq); padding:4px 9px; border-radius:6px; font-size:12.5px; min-height:28px; } html.nl .nlt-t .ph button:hover { color:#fff; } html.nl .nlt-t .ph [aria-pressed="true"] { background:var(--sel); color:#fff; } html.nl .nlt-t .ph .rs { color:var(--am); text-decoration:underline; }
html.nl .nlt-t .sc { overflow:auto; flex:1; scrollbar-width:thin; scrollbar-color:#3A4449 transparent; } html.nl .nlt-t .sc > p { margin:10px 12px; }
html.nl .nlt-t table { border-collapse:collapse; width:100%; font-size:12.5px; } html.nl .nlt-t th { position:sticky; top:0; background:var(--k); z-index:1; padding:0; } html.nl .nlt-t th button { border:0; background:none; color:var(--kq); font-size:12px; font-weight:500; width:100%; text-align:right; padding:6px 8px; white-space:nowrap; } html.nl .nlt-t th button:hover { color:#fff; } html.nl .nlt-t th:nth-child(-n+2) button, html.nl .nlt-t td:nth-child(-n+2) { text-align:left; } html.nl .nlt-t th:first-child button, html.nl .nlt-t td:first-child { padding-left:12px; }
html.nl .nlt-t td { padding:0 8px; height:clamp(29px, calc((100vh - 640px) / 21), 46px); text-align:right; font-family:var(--mono); font-size:12.5px; letter-spacing:-.03em; white-space:nowrap; border-top:1px solid #181D20; } html.nl .nlt-t td:nth-child(2) { font-family:var(--nl-sans); font-size:13px; letter-spacing:0; overflow:hidden; text-overflow:ellipsis; max-width:0; width:40%; } html.nl .nlt-t td:first-child { color:var(--am); font-weight:500; } html.nl .nlt-t td i { font-style:normal; font-size:11.5px; } html.nl .nlt-t tbody tr { cursor:pointer; } html.nl .nlt-t tbody tr:hover { background:var(--k2); } html.nl .nlt-t tbody tr.on { background:var(--sel); } html.nl .nlt-t tr.no td { width:auto; max-width:none; color:var(--kq); cursor:default; }
html.nl .nlt-t .gr { color:var(--gr); } html.nl .nlt-t .rd { color:var(--rd); } html.nl .nlt-t .am { color:var(--am); } html.nl .nlt-t .bl { color:var(--bl); } html.nl .nlt-t .qt { color:var(--kq); }
html.nl .nlt-t .sp { display:block; margin-left:auto; width:52px; height:16px; } html.nl .nlt-t .dot { display:inline-block; width:8px; height:8px; border-radius:50%; background:var(--gr); } html.nl .nlt-t .dot.none { background:none; border:1px solid var(--kq); } html.nl .nlt-t .dot.amber { background:var(--am); border-radius:1px; } html.nl .nlt-t .dot.ruby { background:var(--rd); border-radius:0; transform:rotate(45deg); }
html.nl .nlt-t .cw { flex:1; position:relative; min-height:130px; } html.nl .nlt-t .cw svg { position:absolute; inset:0; width:100%; height:100%; display:block; touch-action:pan-y; } html.nl .nlt-t .rd1 { display:flex; gap:2px 16px; align-items:baseline; padding:8px 14px 0; font-family:var(--mono); flex-wrap:wrap; } html.nl .nlt-t .rd1 b { font-size:20px; font-weight:500; letter-spacing:-.03em; } html.nl .nlt-t .rd1 span { color:var(--kq); font:12.5px/1.5 var(--nl-sans); }
html.nl .nlt-t .bot { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); border-top:1px solid var(--kl); height:clamp(188px, 23vh, 290px); } @container (min-width:861px){ html.nl .nlt-t:has(.sh:not([hidden])) .bot { height:clamp(214px, 23vh, 290px); } }
html.nl .nlt-t .ln { display:grid; grid-template-columns:minmax(0,108px) minmax(0,1fr) auto; gap:10px; align-items:center; width:100%; background:none; border:0; padding:4px 12px; text-align:left; } html.nl .nlt-t .ln:hover, html.nl .nlt-t .ev:hover { background:var(--k2); } html.nl .nlt-t .ln i { height:9px; border-radius:2px; display:block; } html.nl .nlt-t .ln > span:first-child, html.nl .nlt-t .ev > span:nth-child(2) { overflow-wrap:anywhere; line-height:1.35; } html.nl .nlt-t .ln > span:last-child, html.nl .nlt-t .ev > span:last-child { font-family:var(--mono); text-align:right; font-size:12.5px; letter-spacing:-.03em; white-space:nowrap; }
html.nl .nlt-t .ev { display:grid; grid-template-columns:52px minmax(0,1fr) auto; gap:8px; width:100%; background:none; border:0; padding:5px 12px; text-align:left; } html.nl .nlt-t .ev > span:first-child { font-family:var(--mono); color:var(--kq); font-size:12.5px; letter-spacing:-.03em; white-space:nowrap; }
html.nl .nlt-t .tr { padding:6px 12px 5px; display:grid; grid-template-columns:minmax(0,1fr) auto; gap:2px 10px; align-items:center; } html.nl .nlt-t .tr b { font-family:var(--mono); font-weight:500; letter-spacing:-.03em; } html.nl .nlt-t .tr .amt { font-family:var(--mono); color:var(--kq); white-space:nowrap; } html.nl .nlt-t .tr .amt input { width:auto; border:0; border-bottom:1px solid #5A666C; border-radius:0; background:none; color:var(--kt); font-family:var(--mono); font-weight:500; font-size:13px; text-align:right; padding:2px 3px; height:auto; letter-spacing:-.03em; field-sizing:content; min-width:92px; max-width:150px; } html.nl .nlt-t .tr .sh { grid-column:1 / -1; margin:0; font-size:12.5px; } html.nl .nlt-t .tr .sh[hidden] { display:none; } html.nl .nlt-t .tr input[type=range] { grid-column:1 / -1; width:100%; accent-color:var(--am); height:18px; margin:0; } html.nl .nlt-t .sw { display:flex; border:1px solid var(--kl); border-radius:7px; overflow:hidden; } html.nl .nlt-t .sw button { border:0; background:none; padding:3px 11px; color:var(--kq); font-size:12.5px; } html.nl .nlt-t .sw [aria-pressed="true"] { background:var(--am); color:#0B0D0F; font-weight:600; }
@container (min-width:1500px){
  html.nl .nlt-t { font-size:14px; } html.nl .nlt-t table, html.nl .nlt-t td, html.nl .nlt-t .ln > span:last-child, html.nl .nlt-t .ev > span:last-child, html.nl .nlt-t .ev > span:first-child { font-size:13.5px; } html.nl .nlt-t td:nth-child(2) { font-size:14px; } html.nl .nlt-t .tape b { font-size:22px; } html.nl .nlt-t .ln { grid-template-columns:minmax(0,190px) minmax(0,1fr) auto; } html.nl .nlt-t .ev { grid-template-columns:62px minmax(0,1fr) auto; } html.nl .nlt-t .ln, html.nl .nlt-t .ev { padding-top:6px; padding-bottom:6px; } html.nl .nlt-t .sp { width:90px; }
}
@container (max-width:860px){
  html.nl .nlt-t .mid > .p:last-child { order:-1; } html.nl .nlt-t .mid > .p { border-bottom:1px solid var(--kl); }
  html.nl .nlt-t { display:block; height:auto; } html.nl .nlt-t .tape { grid-template-columns:repeat(3,minmax(0,1fr)); } html.nl .nlt-t .tape button { border-bottom:1px solid var(--kl); }
  html.nl .nlt-t .mid, html.nl .nlt-t .bot { grid-template-columns:minmax(0,1fr); height:auto; } html.nl .nlt-t .p { border-right:0; border-bottom:1px solid var(--kl); } html.nl .nlt-t .sc { flex:none; } html.nl .nlt-t .cw { flex:none; height:250px; } html.nl .nlt-t .bot .sc { padding-bottom:8px; }
}
@container (max-width:520px){
  html.nl .nlt-t .tape { grid-template-columns:repeat(2,minmax(0,1fr)); } html.nl .nlt-t .cmd em { display:none; } html.nl .nlt-t .cmd .q { font-size:16px; } html.nl .nlt-t .tn { display:none; } html.nl .nlt-t td { font-size:12px; height:38px; } html.nl .nlt-t td:nth-child(2) { white-space:normal; line-height:1.3; } html.nl .nlt-t .flt h2 { flex-basis:100%; } html.nl .nlt-t .flt { padding-top:9px; } html.nl .nlt-t td, html.nl .nlt-t th button { padding-left:5px; padding-right:5px; } html.nl .nlt-t td:nth-child(2) { width:38%; }
  html.nl .nlt-t .ph button { min-height:40px; } html.nl .nlt-t .ln, html.nl .nlt-t .ev { padding-top:9px; padding-bottom:9px; } html.nl .nlt-t .tr input[type=range] { height:34px; } html.nl .nlt-t .tr .amt input { font-size:16px; width:112px; min-height:40px; } html.nl .nlt-t .sw button { min-height:40px; padding:4px 16px; }
}
@media (max-height:800px){ html.nl:not(.nl-phone) .nlt-t .li { padding:4px 0; } html.nl:not(.nl-phone) .nlt-t .li small { display:inline; margin-left:8px; } html.nl:not(.nl-phone) .nlt-t .li .br { flex:.42; } }
@container (max-width:340px){ html.nl .nlt-t .ph h2 { flex-basis:100%; } html.nl .nlt-t td:nth-child(2) { white-space:normal; line-height:1.25; overflow:visible; padding:4px 2px 4px 4px; font-size:12px; } html.nl .nlt-t td { padding:0 4px; } }
`);
})();
