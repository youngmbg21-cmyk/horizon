/* ══ NEW LOOK (L+S) · What is new this week, for the list on Today ═════════
   What changed since last Monday. Horizon keeps a small note of the plan's
   headline figures the first time it is opened each week (state.nl.x.week.snaps)
   and compares today with the note from the week before. It also lists what the
   bank file shows differently from the plan, trip costs that fall due, decisions
   to look at again and changes a partner proposed. The items join the one list
   on Today (nl/today.js) through NLX.weekItems(). A row only MOVES you to the
   place; it never changes anything.                                          */
(function(){
  'use strict';
  if(!window.NLX) return;
  const P = 'nl-today', H = NLP.h, X = NLX;
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const monday = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const weekKey = () => iso(monday(new Date()));
  const keyDate = k => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(k); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(); };
  const dayLong = k => keyDate(k).toLocaleDateString('en-GB', { weekday:'long', day:'numeric', month:'short' });
  const dayShort = d => d.toLocaleDateString('en-GB', { day:'numeric', month:'short' });
  const signed = (v, f) => (v > 0 ? '+' : v < 0 ? '−' : '') + f(Math.abs(v));

  function snapNow(){
    const f = X.figNow();
    return { at:Date.now(), pct:f.pct, atRet:f.atRet == null ? null : Math.round(f.atRet), shortN:f.shortN, save:f.save, costs:f.costs, income:f.income, retAge:f.retAge, scenario:f.scenario };
  }
  function ensure(){
    const W = X.store().week, k = weekKey();
    if(!W.snaps[k]){
      W.snaps[k] = snapNow();
      Object.keys(W.snaps).sort().slice(0, -10).forEach(old => delete W.snaps[old]);
      setTimeout(() => { try { save(); } catch(_){} }, 0);
    }
    return W;
  }
  function base(){
    const W = ensure(), k = weekKey();
    const before = Object.keys(W.snaps).filter(x => x < k).sort();
    const bk = before.length ? before[before.length - 1] : k;
    return { key:bk, snap:W.snaps[bk], first:!before.length };
  }
  // What differs between two notes, as short words.
  function diffs(a, b){
    const out = [];
    if(a.pct != null && b.pct != null && a.pct !== b.pct) out.push({ k:'pct', words:`Futures that last: ${a.pct} → ${b.pct} of 100` });
    if(a.shortN !== b.shortN) out.push({ k:'short', words:`Short months: ${a.shortN} → ${b.shortN}` });
    if(a.retAge !== b.retAge) out.push({ k:'age', words:`Retire at: ${a.retAge} → ${b.retAge}` });
    if(a.scenario !== b.scenario) out.push({ k:'sc', words:`Lifestyle: ${X.SC[a.scenario] || a.scenario} → ${X.SC[b.scenario] || b.scenario}` });
    if(Math.abs((a.save || 0) - (b.save || 0)) >= 1) out.push({ k:'save', words:`Saving each month: ${NLP.money(a.save)} → ${NLP.money(b.save)}` });
    if(Math.abs((a.costs || 0) - (b.costs || 0)) >= 1) out.push({ k:'costs', words:`Monthly costs: ${NLP.money(a.costs)} → ${NLP.money(b.costs)}` });
    if(Math.abs((a.income || 0) - (b.income || 0)) >= 1) out.push({ k:'income', words:`Income: ${NLP.money(a.income)} → ${NLP.money(b.income)}` });
    return out;
  }

  function allItems(){
    const b = base(), was = b.snap, now = snapNow(), out = [];
    const since = dayLong(b.key);
    if(was.pct != null && now.pct != null && was.pct !== now.pct){
      const up = now.pct > was.pct;
      out.push({ id:'fig-pct', v:now.pct, name:up ? 'Your plan got surer' : 'Your plan got less sure', det:H(`${was.pct} of 100 futures lasted on ${since}. ${now.pct} of 100 last today.`),
        badge:up ? { text:'Good', kind:'green' } : { text:'Look', kind:'amber' }, diff:signed(now.pct - was.pct, v => v + ' of 100'),
        head:up ? `Your money now lasts in ${now.pct} of 100 futures, up from ${was.pct}.` : `Your money now lasts in ${now.pct} of 100 futures, down from ${was.pct}.`,
        graphic:X.bars2([{ label:dayShort(keyDate(b.key)), pct:was.pct, value:was.pct + ' of 100', soft:true }, { label:'Today', pct:now.pct, value:now.pct + ' of 100' }]),
        act:'See your retirement', where:['nl-future','runway'] });
    }
    if(was.shortN !== now.shortN){
      const up = now.shortN > was.shortN;
      out.push({ id:'fig-short', v:now.shortN, name:!now.shortN ? 'No month runs short any more' : up ? `${now.shortN} ${X.plural(now.shortN, 'month runs', 'months run')} short, up from ${was.shortN}` : `${now.shortN} ${X.plural(now.shortN, 'month runs', 'months run')} short, down from ${was.shortN}`,
        det:H(now.shortN ? 'The Fun Fund is below zero in those months of the next 12.' : `It was ${was.shortN} on ${since}. The Fun Fund stays above zero for 12 months.`), badge:up ? { text:'Look', kind:'amber' } : { text:'Good', kind:'green' }, diff:signed(now.shortN - was.shortN, v => v + X.plural(v, ' month', ' months')),
        act:'See the short months', where:['nl-money','forecast'] });
    }
    if(was.retAge !== now.retAge) out.push({ id:'fig-age', v:now.retAge, name:`Retirement age is now ${now.retAge}`, det:H(`It was ${was.retAge} on ${since}.`), badge:{ text:'Changed', kind:'steel' }, diff:signed(now.retAge - was.retAge, v => v + X.plural(v, ' year', ' years')), act:'See your retirement', where:['nl-future','runway'] });
    if(was.scenario !== now.scenario) out.push({ id:'fig-sc', v:now.scenario, name:`Lifestyle is now ${X.SC[now.scenario] || now.scenario}`, det:H(`It was ${X.SC[was.scenario] || was.scenario} on ${since}.`), badge:{ text:'Changed', kind:'steel' }, diff:'', act:'See your retirement', where:['nl-future','runway'] });
    const money3 = [['save', 'Saving each month', 'higher', 'lower'], ['costs', 'Monthly costs in your plan', 'higher', 'lower'], ['income', 'Income in your plan', 'higher', 'lower']];
    money3.forEach(([k, label, upW, downW]) => {
      const d = (now[k] || 0) - (was[k] || 0); if(Math.abs(d) < 1) return;
      const good = k === 'costs' ? d < 0 : d > 0;
      out.push({ id:'fig-' + k, v:now[k], name:`${label} went ${d > 0 ? 'up' : 'down'}`, det:H(`${NLP.money(was[k])} on ${since}, ${NLP.money(now[k])} today.`), badge:good ? { text:'Good', kind:'green' } : { text:'Look', kind:'amber' },
        diff:signed(d, NLP.money), act:'See this month', where:['nl-money','plan'] });
    });
    // What the bank file shows differently from the plan.
    let bd = []; try { bd = (window.NLM && NLM.bankDiffs) ? NLM.bankDiffs() : []; } catch(_){ bd = []; }
    bd.slice(0, 4).forEach(d => {
      const hi = d.status.key === 'high';
      out.push({ id:'bank-' + d.name, v:d.status.pct, name:`${d.name} runs ${hi ? 'higher' : 'lower'} at the bank`, det:(d.bank.names || []).map(n => NLP.quote(n)).join(', ') + H(` · ${d.bank.count} bank ${X.plural(d.bank.count, 'row', 'rows')}`),
        badge:hi ? { text:'Look', kind:'amber' } : { text:'Lower', kind:'steel' }, diff:signed(Math.round(d.bank.avg - d.plan), NLP.money) + ' a month',
        head:`${d.name}: your plan says ${NLP.money(d.plan)}. The bank shows about ${NLP.money(Math.round(d.bank.avg / 100) * 100)} a month.`,
        act:'See the line', where:['nl-money','plan'], line:d.name });
    });
    // Trip costs that fall this month or next.
    const k0 = `${CY}-${pad(CM + 1)}`, d1 = new Date(CY, CM + 1, 1), k1 = `${d1.getFullYear()}-${pad(d1.getMonth() + 1)}`;
    (state.trips || []).forEach(t => (t.expenses || []).forEach(ex => {
      const k = String(ex.date || '').slice(0, 7), a = Number(ex.amount) || 0;
      if(a > 0 && (k === k0 || k === k1)) out.push({ id:'trip-' + t.id + '-' + ex.id, v:k + ':' + a, name:`${t.name || 'Trip'}: ${ex.name || 'a cost'} falls in ${NLP.monthLabel(k)}`, det:H('It comes out of the Fun Fund.'),
        badge:k === k0 ? { text:'This month', kind:'amber' } : { text:'Next month', kind:'steel' }, diff:NLP.money(a), act:'See the trip', where:['nl-plans','trips'] });
    }));
    // Tie-ins with the other tabs.
    let chk = []; try { chk = X.decisionsToCheck ? X.decisionsToCheck() : []; } catch(_){ chk = []; }
    chk.slice(0, 2).forEach(d => out.push({ id:'dec-' + d.id, v:d.sig, name:`A decision to look at again: ${d.what}`, det:d.why ? NLP.quote(d.why) : H('No reason written yet.'), badge:{ text:'Check again', kind:'amber' }, diff:'', act:'Open the decision', where:['nl-notebook','decisions'], pick:d.id }));
    let mine = []; try { mine = X.asksForMe ? X.asksForMe() : []; } catch(_){ mine = []; }
    mine.slice(0, 3).forEach(a => out.push({ id:'ask-' + a.id, v:a.at, name:`${a.by} proposes a change: ${a.line}`, det:a.words ? NLP.quote(a.words) : H('No words with it.'), badge:{ text:'Waiting for you', kind:'amber' }, diff:`${NLP.money(a.was)} → ${NLP.money(a.amount)}`, act:'Answer it', where:['nl-money','waiting'], pick:a.id }));
    // What was saved since then.
    const hist = ((state.nl && state.nl.history) || []).filter(e => e.at >= (b.first ? keyDate(b.key).getTime() : was.at) && !e.undone);
    if(hist.length) out.push({ id:'hist', v:hist.length + ':' + hist[0].at, name:`${hist.length} ${X.plural(hist.length, 'change was', 'changes were')} saved`, det:H(hist.slice(0, 2).map(e => (e.items || [])[0]).filter(Boolean).join(' · ') + (hist.length > 2 ? ` · and ${hist.length - 2} more` : '')),
      badge:{ text:'Saved', kind:'grey' }, diff:String(hist.length), act:'See the changes', where:['nl-money','history'] });
    return out;
  }
  const isLeft = it => { const L = X.store().week.left[it.id]; return !!L && String(L.v) === String(it.v); };
  const items = () => allItems().filter(it => !isLeft(it));
  const find = id => allItems().find(it => it.id === String(id)) || null;

  // As rows of Today's list. A short-month or trip row is left out when the plan's own row already says it.
  X.weekItems = function(){
    let list = []; try { list = items(); } catch(err){ console.warn('[nl] week', err); }
    const shortNow = window.NLFX && NLFX.model().shorts.length, plain = t => { const d = document.createElement('div'); d.innerHTML = t; return d.textContent; };
    return list.filter(it => !(shortNow && (it.id === 'fig-short' || /^trip-/.test(it.id)))).map(it => ({
      id:it.id, text:it.name, detail:plain(it.det).replace(/\.$/, '') + (it.diff && !/^\d+$/.test(it.diff) && !plain(it.det).includes(it.diff) ? ` · ${it.diff}` : ''),
      badge:it.badge, act:it.act, go:`NLWK.go('${X.js(it.id)}')`,
      over:() => ({ headline:H(it.head || it.name + '.'), graphic:(it.graphic || `<p class="nl-say">${it.det}</p>`) + `<div class="nl-inrow" style="margin-top:12px">${NLP.link('Leave it for now', `NLWK.leave('${X.js(it.id)}')`)}</div>`,
        groups:earlier().length ? [{ title:'Earlier weeks', rows:earlier() }] : [], button:{ label:it.act, onclick:`NLWK.go('${X.js(it.id)}')` } }) }));
  };
  // Earlier weeks, newest first: one line each.
  function earlier(){
    const W = ensure(), keys = Object.keys(W.snaps).sort(), rows = [];
    for(let i = keys.length - 1; i >= 1 && rows.length < 3; i--){
      const d = diffs(W.snaps[keys[i - 1]], W.snaps[keys[i]]), from = keyDate(keys[i - 1]), to = new Date(keyDate(keys[i]).getTime() - 864e5);
      if(d.length) rows.push(X.door(H(`${dayShort(from)} – ${dayShort(to)}`), { text:`${d.length} ${X.plural(d.length, 'change', 'changes')}`, kind:'steel' }, null, H(d.map(x => x.words).join(' · '))));
    }
    return rows;
  }

  window.NLWK = {
    leave(id){ const it = find(id); if(!it) return; X.store().week.left[it.id] = { at:Date.now(), v:it.v }; NLP.ui(P).chosen = null; save(); NLP.toast('Left alone', '', { label:'Undo', fn:() => NLWK.back(id) }); },
    back(id){ delete X.store().week.left[String(id)]; save(); },
    go(id){
      const it = find(id); if(!it) return;
      NLP.view(it.where[0], it.where[1]);
      let row = it.pick != null ? it.pick : null;
      if(it.line && window.NLM && NLM.rowIdFor) row = NLM.rowIdFor(it.line);
      if(row != null){ NLP.ui(it.where[0]).chosen = row; NLP.renderPage(it.where[0]); }
    },
  };
})();
