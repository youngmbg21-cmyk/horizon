// Future › Accounts › Your home and net worth: what the home is worth, what is left on the mortgage,
// and the part that is yours. The sums are in index.html ("THE HOME"). The mortgage is the one on its
// own cost line in This month (owed, interest and end), so it is never typed or counted twice.
// What is typed here is tried on the page at once and kept only when Save is pressed.
(function(){
  'use strict';
  const NLP = window.NLP, X = window.NLX; if(!NLP || !X) return;
  const Q = window.NLQ = {}, P = 'nl-future', H = NLP.h, C = NLP.C, num = v => Number(v) || 0, M = v => NLP.money(num(v)), MS = v => NLP.moneyShort(num(v));
  const NOW = () => CY * 12 + CM, keyOf = i => `${Math.floor(i / 12)}-${String(i % 12 + 1).padStart(2, '0')}`, lab = i => NLP.monthLabel(keyOf(i));
  const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], YEARS = 15;
  // The graph: how many years ahead, and how much the home's value grows a year. Kept with the plan; they change only this graph.
  const seen = () => { const g = (X.store().homeGraph || {}), n = g.years === 'paid' ? 'paid' : Math.max(1, Math.min(40, Math.round(num(g.years)) || YEARS)); return { years:n, grow:Math.max(0, Math.min(3, num(g.grow))) }; };
  const paidIn = f => f.owe > 0 && f.end != null ? Math.max(1, Math.ceil((f.end + 1 - NOW()) / 12)) : null;
  const ahead = f => { const n = seen().years; return n === 'paid' ? paidIn(f) || YEARS : n; }, valueIn = (f, y) => f.value * Math.pow(1 + seen().grow / 100, y);
  const pct = (a, b) => b > 0 ? Math.round(a / b * 100) : 0, age0 = () => num(state.currentAge) || 30, lifeEnd = () => num(state.lifeExp) || 90;
  const shown = v => X.shown(v).toLocaleString('en-GB').replace(/,/g, '\u00a0'), rateTxt = v => String(Math.round(num(v) * 100) / 100);

  // ── What is typed and not saved yet ──────────────────────────────────────
  // d holds only what was touched: { value, owe, rate, age: the words in the boxes; src, am, ay, line, sell, r }; null when nothing is typed.
  // The rest always comes from the plan, so a loan changed on its cost line meanwhile is not put back.
  let d = null, year = 0, pick = false;
  const saved = () => { const h = hzHome(), at = h.at ? h.at.split('-').map(Number) : [CY, CM + 1]; return {
    value:h.value ? shown(h.value) : '', owe:h.linked || h.owe ? shown(h.owe) : (state.home && state.home.mortgage === 0 ? '0' : ''), rate:h.rate == null ? '' : rateTxt(h.rate),
    age:String(h.sellAge || (num(state.retirementAge) > age0() ? num(state.retirementAge) : age0() + 1)), src:h.value ? h.src : 'app', am:at[1] - 1, ay:at[0], line:h.line ? h.line.name : '', sell:!!h.sellAge, r:X.rate() }; };
  // Another currency was chosen meanwhile: what was typed is worth the same.
  const form = () => { if(d && d.r !== X.rate()){ if(!d.orig) d.orig = { r:d.r, value:d.value, owe:d.owe }; const k = X.rate() / d.orig.r; ['value','owe'].forEach(f => { if(d[f] == null) return; const o = d.orig[f], n = parseMoney(o); if(X.rate() === d.orig.r) d[f] = o; else if(/\d/.test(o) && isFinite(n)) d[f] = Math.round(n * k).toLocaleString('en-GB').replace(/,/g, '\u00a0'); }); d.r = X.rate(); } return d ? Object.assign(saved(), d) : saved(); };
  const edit = o => { form(); const was = saved(), n = Object.assign({}, d, o); const same = k => n[k] === was[k] || (/^(value|owe)$/.test(k) && /\d/.test(n[k]) && /\d/.test(was[k]) && amount(n[k]) === amount(was[k]));
    Object.keys(n).forEach(k => { if(k === 'r' || k === 'orig' || same(k)) delete n[k]; }); if(!('sell' in n ? n.sell : was.sell)) delete n.age; d = Object.keys(n).length ? Object.assign(n, { r:X.rate() }) : null; };
  const amount = raw => { const t = String(raw).trim(); if(!t) return null; if(!/\d/.test(t)) return NaN; const n = parseMoney(t); return isFinite(n) ? Math.round(n / X.rate() * 100) / 100 : NaN; };
  // The total net worth further down the page counts what is typed as well.
  Q.tried = fn => { const r = d && read(form()); return r && !r.why ? NLP.whatIf(s => put(s, r), fn) : fn(); };
  Q.waiting = () => !!d;
  // The boxes as numbers, or why they cannot be saved.
  function read(f){
    const was = saved(), h = hzHome(), r = { src:f.src, line:f.line, sell:f.sell };
    r.value = f.value === was.value ? h.value : amount(f.value); r.owe = f.owe === was.owe ? (f.owe === '' ? null : h.owe) : amount(f.owe);
    if(r.value == null || !(r.value > 0)) return { why:'Type what the home is worth.' };
    if(r.owe == null && h.linked) return { why:'Type what is left on the mortgage, or 0 if it is paid.' };
    if(r.owe != null && !(r.owe >= 0)) return { why:'What is left on the mortgage is an amount, or 0.' };
    const rt = String(f.rate).trim(); r.rate = rt === '' ? null : /\d/.test(rt) ? parseFloat(rt.replace(/[^\d.,-]/g, '').replace(',', '.')) : NaN;
    if(r.rate != null && !(r.rate >= 0 && r.rate <= 100)) return { why:'Interest is a number from 0 to 100.' };
    if(f.src === 'app'){ if(f.ay * 12 + f.am > NOW()) return { why:'The appraisal cannot be in a later month.' }; r.at = keyOf(f.ay * 12 + f.am); }
    if(f.sell){ const a = String(f.age).trim(); r.age = /^\d{1,3}$/.test(a) ? +a : 0; if(age0() >= lifeEnd()) return { why:'Your plan ends this year, so a later sale cannot be counted. Choose “No, I keep it”.' }; if(!(r.age > age0() && r.age <= lifeEnd())) return { why:`Sell at an age from ${age0() + 1} to ${lifeEnd()}.` }; }
    return r;
  }
  // Into the plan: the home, and the loan on its cost line.
  function put(s, r){
    const past = hzHome(), old = s.home || {}, h = { value:r.value, src:r.src }, from = hzMortgage(), moved = from && (s.lineEnds || {})[from.id];
    if(r.at) h.at = r.at; if(r.sell) h.sell = { age:r.age };
    h.line = r.line || ''; s.home = h;
    const to = hzMortgage(), had = to && (s.lineEnds || {})[to.id], loan = moved && moved.owe != null ? moved : null;
    if(loan && (!to || to.id !== from.id)) hzSetEnd(s, 'expenses', from.name, null);
    if(!to){ if(!h.line) delete h.line; if(from) h.line = ''; if(r.owe != null){ h.mortgage = r.owe; h.rate = r.rate; if(r.rate === 0) h.free = true; h.mAt = keyOf(NOW()); } return; }
    // The interest is not known, or the loan was taken off this cost on purpose and is not touched here: it stays with the home, and no end is worked out for the cost.
    const off = old.apart === to.id && r.owe != null && Math.abs(r.owe - past.owe) < .01 && r.rate === past.rate;
    if(r.owe > 0 && (r.rate == null || off)){ if(had && had.owe != null) hzSetEnd(s, 'expenses', to.name, null); h.mortgage = r.owe; h.rate = r.rate; h.mAt = keyOf(NOW()); if(off) h.apart = old.apart; return; }
    if(r.owe > 0){ if(!had || had.owe == null || Math.abs(hzHome0(s, to.id) - r.owe) > .01 || num(had.rate) !== r.rate) hzSetEnd(s, 'expenses', to.name, { owe:r.owe, rate:r.rate, at:keyOf(NOW()), to:(had && had.to) || (loan && loan.to) || 'fun' }); }
    else if(r.owe === 0){ if(had && had.owe != null) hzSetEnd(s, 'expenses', to.name, null); h.mortgage = 0; }
    else if(old.mortgage != null){ h.mortgage = old.mortgage; h.rate = old.rate; if(old.mAt) h.mAt = old.mAt; }
    if(r.owe > 0){ delete h.mortgage; delete h.rate; }
  }
  const hzHome0 = (s, id) => { const e = s.lineEnds[id], b = hzDebts()[id]; return b && b.left[NOW()] != null ? b.left[NOW()] : num(e.owe); };

  // ── Everything the page says, for the plan or for what is typed ──────────
  function figures(plain){
    const h = hzHome(), s = hzSale(), now = NOW(), wrong = !h.value; let odds = null; if(plain !== true) try { const m = getMonteCarlo(); odds = m && m.pct; } catch(_){}
    const e = h.linked ? hzEndOf('expenses', h.line.name) : null, n = s ? Math.min(ahead(h) + 1, s.y + 1) : ahead(h) + 1;
    return { value:h.value, src:h.src, at:h.at, owe:h.owe, rate:num(h.rate), noRate:h.owe > 0 && !h.linked && !(h.rate > 0) && !(state.home && state.home.free), loose:h.owe > 0 && !h.linked && !!h.line && h.line.pays > 0 && !((state.lineEnds || {})[h.line.id] || {}).end, end:h.end, own:h.value - h.owe, line:h.line && { id:h.line.id, name:h.line.name, pays:h.line.pays }, wrong, dated:!h.linked && h.line && ((state.lineEnds || {})[h.line.id] || {}).end || null, stops:e && e.stops, rest:e && e.rest,
      left:Array.from({ length:n }, (_, y) => h.left(now + y * 12)), sale:s && Object.assign({}, s), sellAge:h.sellAge, odds,
      // A cost pays a mortgage, but what is left was never typed: say so, do not call it paid.
      unk:!!h.value && !h.linked && !h.owe && !!h.line && h.line.pays > 0 && !(state.home && state.home.mortgage === 0) };
  }
  let kept = { sig:'' };
  function now(){
    form();
    const sig = JSON.stringify([d, X.PLAN_FIELDS.map(f => state[f]), state.currency, state.displayMode, seen(), CY, CM]); if(kept.sig === sig) return kept.f;
    const r = d ? read(form()) : null, base = figures(), f = r && !r.why ? NLP.whatIf(s => put(s, r), figures) : Object.assign({}, base);
    f.base = base; f.why = r && r.why; kept = { sig, f }; return f;
  }
  const ago = at => { const [y, m] = at.split('-').map(Number), n = (CY - y) * 12 + CM + 1 - m; return n < 1 ? 'this month' : n < 24 ? `${n} ${n === 1 ? 'month' : 'months'} ago` : `${Math.floor(n / 12)} years ago`; };
  const old = at => { const [y, m] = at.split('-').map(Number); return (CY - y) * 12 + CM + 1 - m > 24; };
  const when = f => f.src === 'app' && f.at ? `${NLP.monthLabel(f.at)}, ${ago(f.at)}` : 'your own estimate';
  const worth = f => f.src === 'app' ? 'Appraised value' : 'My estimate', ageAt = i => age0() + Math.floor((i - NOW()) / 12);

  // ── Number cards ─────────────────────────────────────────────────────────
  // plain: the saved plan (Accounts, Terminal and Brain); otherwise with what is typed.
  const face = plain => plain ? figures(true) : now();
  function kOwn(f, go){
    const p = pct(f.own, f.value);
    return NLP.kpi({ id:f.wrong ? undefined : 'own', icon:'office-building', tone:f.wrong ? 'amber' : p < 0 ? 'ruby' : 'steel', label:'My part of the home', value:f.wrong ? 'Not typed' : f.unk ? 'Not known' : p + '%', note:f.wrong ? 'add what it is worth' : f.unk ? 'type what is left to pay' : p < 0 ? `you owe ${MS(-f.own)} more than it is worth` : `${MS(f.own)} of ${MS(f.value)}`, noteTone:f.wrong || f.unk ? 'amber' : p < 0 ? 'ruby' : 'green', graphic:NLP.track([f.unk ? 0 : Math.max(0, p), '#2C8875']), go });
  }
  function kEnd(f, go){
    if(f.wrong && !f.owe) return null;
    const sold = f.sale && (f.end == null || f.end > f.sale.idx), paid = !f.owe && !f.unk, dated = f.unk && f.dated ? f.dated.split('-').reduce((y, m) => y * 12 + +m - 1) : null, no = !paid && !sold && f.end == null && dated == null, pays = f.line && f.line.pays > 0;
    if(f.loose && !sold) return NLP.kpi({ id:'mend', icon:'calendar', tone:'amber', label:'Mortgage paid off', value:'Not known', note:f.noRate ? 'type the interest' : 'its cost has no end', noteTone:'amber', graphic:NLP.track([0, C.g]), go });
    return NLP.kpi({ id:'mend', icon:'calendar', tone:no ? pays && !f.unk ? 'ruby' : 'amber' : 'green', label:'Mortgage paid off', value:paid ? 'Paid' : sold ? lab(f.sale.idx) : no ? f.unk ? 'Not known' : pays ? 'Never' : 'Not known' : lab(dated ?? f.end), note:paid ? 'nothing left to pay' : sold ? 'when you sell the home' : no ? f.unk ? 'type what is left on it' : !pays ? 'choose the cost that pays it' : f.stops != null ? 'the plan stops paying it' : 'the payment is too small' : dated != null ? 'from the line in your costs' : `when you are ${ageAt(f.end)}`,
      noteTone:no ? pays && !f.unk ? 'ruby' : 'amber' : 'green', graphic:NLP.track([paid ? 100 : no ? 0 : Math.max(8, 100 - ((sold ? f.sale.idx : dated ?? f.end) - NOW()) / 3.6), C.g]), go });
  }
  Q.cards = () => [kOwn(face(true), "NLP.view('nl-future','networth')")];
  NLP.kpiRow('nl-future/networth', () => {
    const f = face(state.activePanel !== P), o = pct(f.owe, f.value);
    return [kOwn(f), f.wrong ? null : NLP.kpi({ icon:'credit-card', tone:f.owe || f.unk ? 'amber' : 'green', label:'Still owed', value:f.unk ? 'Not typed' : o + '%', note:f.unk ? 'type what is left' : `${MS(f.owe)} of ${MS(f.value)}`, noteTone:f.owe || f.unk ? 'amber' : 'green', graphic:NLP.track([Math.min(100, o), '#E0A33C']) }), kEnd(f),
      f.sellAge && !f.sale && !f.wrong ? NLP.kpi({ icon:'chequered-flag', tone:'amber', label:'In retirement odds', value:'Not yet', note:f.unk ? 'type what is left to pay' : 'did you sell it?', noteTone:'amber', graphic:NLP.track([0, C.s]) }) :
      NLP.kpi({ icon:'chequered-flag', tone:f.sale ? 'green' : 'steel', label:'In retirement odds', value:f.sale ? `From ${f.sale.age}` : 'No', note:f.sale ? 'you sell it then' : f.wrong ? 'the home is not counted' : 'you keep the home', noteTone:f.sale ? 'green' : 'grey', graphic:NLP.track([f.sale ? 100 : 0, C.s]) })];
  });

  // ── The page ─────────────────────────────────────────────────────────────
  const box = (id, label, val, unit, small, mode) => `<label>${H(label)}<span class="nlq-in"><input type="text" inputmode="${mode || 'decimal'}" id="nlq-${id}" data-nl-keep="no" autocomplete="off" value="${H(val)}" oninput="NLQ.type('${id}',this.value)" onchange="NLQ.done()"> <i>${H(unit)}</i></span><small>${small}</small></label>`;
  const chip = (on, label, call) => `<button type="button" class="nl-gp${on ? ' on' : ''}" aria-pressed="${!!on}" onclick="${call}">${H(label)}</button>`;
  function fields(f, v){
    const app = v.src === 'app', at = keyOf(v.ay * 12 + v.am), ln = f.line, list = (state.baseExpenses || []).map(x => x.name).filter(Boolean);
    const choose = `<select id="nlq-line" data-nl-keep="no" aria-label="Which cost pays the mortgage" onchange="NLQ.line(this.value)"><option value="">${list.length ? 'Choose the cost' : 'No costs yet'}</option>${list.map(n => `<option${n === (ln ? ln.name : v.line) ? ' selected' : ''}>${H(n)}</option>`).join('')}</select>`;
    const pay = ln && !pick ? `<b>${H(M(ln.pays))}</b><small>${NLP.link('Open the mortgage line', 'NLQ.openLine()')}</small><small>from “${H(ln.name)}”. ${NLP.link('Another cost', 'NLQ.other()')}</small>` : `${choose}<small>${NLP.link('Add the payment to your costs', 'NLQ.addLine()')}</small>`;
    return `<div class="nlq-set"><div class="wide"><div class="nl-chips">${chip(app, 'Appraised value', "NLQ.set('src','app')")}${chip(!app, 'My own estimate', "NLQ.set('src','est')")}</div><span class="nlq-nt">${app ? 'From a bank, a broker or a valuer. Better than a guess.' : 'Use this until you have an appraisal.'}</span></div>
      ${box('value', app ? 'Appraised value' : 'My estimate', v.value, X.sym(), app ? 'on the appraisal' : 'what you think it would sell for')}
      ${app ? `<div>Appraised in<span class="nlq-in"><select id="nlq-am" data-nl-keep="no" aria-label="Month of the appraisal" onchange="NLQ.set('am',+this.value)">${MON.map((m, i) => `<option value="${i}"${i === v.am ? ' selected' : ''}>${m}</option>`).join('')}</select> <select id="nlq-ay" data-nl-keep="no" aria-label="Year of the appraisal" onchange="NLQ.set('ay',+this.value)">${Array.from({ length:Math.max(11, CY - v.ay + 1) }, (_, i) => CY - i).map(y => `<option${y === v.ay ? ' selected' : ''}>${y}</option>`).join('')}</select></span><small${old(at) ? ' class="warn"' : ''}>${old(at) ? 'over 2 years old, ask for a new one' : v.ay * 12 + v.am > NOW() ? 'a later month' : H(ago(at))}</small></div>` : ''}
      ${box('owe', 'Left on the mortgage', v.owe, X.sym(), 'from your bank')}
      ${box('rate', 'Interest', v.rate, '%', (v.rate === '' || f.noRate) && f.owe > 0 ? '<span class="warn">type it, so the plan knows when it ends</span>' : 'a year')}
      <div class="nlq-pay">You pay each month${pay}</div>
      ${dateSay(f)}
      ${f.why ? `<p class="wide nlq-why" role="alert">${H(f.why)}</p>` : ''}</div>`;
  }
  // The cost line says a date of its own: say which of the two counts before it is saved.
  function dateSay(f){
    const at = f.base.dated; if(!at || !f.line || !(state.lineEnds || {})[f.line.id]) return '';
    const t = f.owe > 0 ? f.noRate ? `Your “${f.line.name}” line ends in ${NLP.monthLabel(at)}. Type the interest, and Horizon checks that date for you.` : f.end != null ? `Your “${f.line.name}” line says it ends in ${NLP.monthLabel(at)}. With what is left here, it is paid off in ${lab(f.end)}. If you save, ${lab(f.end)} is used in both places.` : `Your “${f.line.name}” line says it ends in ${NLP.monthLabel(at)}, but with what is left here the payment never clears it.` : `Your “${f.line.name}” line ends in ${NLP.monthLabel(at)}. Type what is left, and Horizon checks that date for you.`;
    return `<p class="wide nlq-nt warn">${H(t)}</p>`;
  }
  function chart(f){
    if(f.unk) return '<section class="nlq-grow"><h2 class="nl-ct">Type what is left on the mortgage</h2><p class="nl-cs">Then you see how much of the home is yours, and how that part grows each year.</p></section>';
    const N = f.left.length, val = y => valueIn(f, y), own = y => val(y) - f.left[y], base = Math.max(...f.left.map((l, y) => Math.max(val(y), l)), 1), stuck = f.owe > 0 && f.end == null, y0 = Math.min(year, N - 1), g = seen(), po = paidIn(f), at = year ? y0 : N - 1;
    const thin = Math.ceil(N / 16), thinP = Math.ceil(N / 6), cut = f.sale && N < ahead(f) + 1;
    const title = f.own < 0 ? 'You owe more than the home is worth' : !f.owe ? 'The whole home is yours' : stuck ? 'The part you own does not grow to the end' : 'The part you own grows every year', month = f.owe * f.rate / 1200;
    const say = stuck ? !(f.line && f.line.pays > 0) ? 'Horizon does not know what you pay on the mortgage. Choose the cost that pays it, above.' : f.stops != null ? `The plan stops paying it after ${lab(f.stops)}, with ${M(f.rest)} still left.` : month > 1 ? `The interest alone is ${M(month)} a month. Pay more than that.` : 'At this pace it takes more than 60 years. Check that the right cost pays it.' : `Press a year to see it, or move over it. ${g.grow ? `The home’s value grows ${rateTxt(g.grow)}% a year here, your own guess.` : 'The home’s value stays as you typed it.'}${cut ? ` You sell it in ${CY + f.sale.y}.` : ''}`;
    return `<section class="nlq-grow"><h2 class="nl-ct">${H(title)}</h2><p class="nl-cs">${H(say)}</p>
      <p class="nlq-say" aria-live="polite">In ${CY + at} your part of the home is worth <b>${H(M(own(at)))}</b>. That is ${pct(own(at), val(at))}% of it.</p>
      <div class="nlq-yrs"><div class="nl-chips" role="group" aria-label="How many years to show">${[5, 10, 15, 20, 30].map(n => chip(g.years === n, `${n} years`, `NLQ.years(${n})`)).join('')}${po ? chip(g.years === 'paid', 'Until it is paid off', "NLQ.years('paid')") : ''}</div>
        <label class="nlq-rg">Years ahead <input type="range" id="nlq-years" min="1" max="40" step="1" value="${Math.min(40, ahead(f))}" data-nl-keep="no" oninput="NLQ.years(+this.value, true)" onchange="NLQ.years(+this.value)"><b id="nlq-yv">${ahead(f)}</b></label></div>
      <div class="nlq-yrs"><span>The home’s value grows</span><div class="nl-chips" role="group" aria-label="How much the home’s value grows a year">${[0, 1, 2, 3].map(n => chip(g.grow === n, n ? `${n}% a year` : 'Not at all', `NLQ.grow(${n})`)).join('')}</div></div>
      <div class="nlq-key"><span><i style="background:#2C8875"></i>You own</span><span><i style="background:#C5CCDF"></i>Mortgage left</span></div>
      <div class="nlq-ch${N > 24 ? ' many' : ''}">${f.left.map((l, y) => `<button type="button" id="nlq-y${y}" class="${[y === y0 && year ? 'on' : '', y % thin ? 'h1' : '', y % thinP ? 'h2' : ''].filter(Boolean).join(' ')}" aria-pressed="${!!year && y === y0}" onclick="NLQ.year(${y})" data-tip="${H(`${CY + y}\nYou own: ${M(own(y))}\nMortgage left: ${M(l)}\nHome worth: ${M(val(y))}`)}" aria-label="${CY + y}: you own ${pct(own(y), val(y))}%, ${H(M(own(y)))}"><b>${pct(own(y), val(y))}%</b><u><i class="m" style="height:${(Math.min(l, base) / base * 100).toFixed(2)}%"></i><i class="o" style="height:${(Math.max(0, own(y)) / base * 100).toFixed(2)}%"></i></u><em>${CY + y}</em></button>`).join('')}</div></section>`;
  }
  function sell(f, v){
    const s = f.sale, a = `<p class="nlq-age"><label>I sell it when I am <input type="text" inputmode="numeric" id="nlq-age" data-nl-keep="no" value="${H(v.age)}" oninput="NLQ.type('age',this.value)" onchange="NLQ.done()"></label></p>`;
    if(f.sellAge && !s && !f.unk && !f.why && v.sell) return `<section class="nlq-sell"><h2 class="nl-ct">Does the home count for retirement?</h2><div class="nl-chips">${chip(false, 'No, I keep it', "NLQ.set('sell',false)")}${chip(true, 'Yes, I sell it at an age', "NLQ.set('sell',true)")}</div>${a}<p><b>You planned to sell at ${f.sellAge}. Did you sell it?</b> Until you answer, the sale is not in your retirement odds.</p><p>${NLP.pill('Yes, it is sold', 'NLQ.sold()')} ${NLP.link('Not yet, pick a later age', "NLQ.focus('age')")}</p><p>If it is sold, the home and its mortgage leave your net worth. Then add the money you got to your accounts, and take the mortgage out of your costs.</p></section>`;
    return `<section class="nlq-sell"><h2 class="nl-ct">Does the home count for retirement?</h2><div class="nl-chips">${chip(!v.sell, 'No, I keep it', "NLQ.set('sell',false)")}${chip(v.sell, 'Yes, I sell it at an age', "NLQ.set('sell',true)")}</div>${!v.sell ? '<p><b>Your home is not in your retirement odds.</b> It counts in your net worth only, because you cannot spend a home you live in.</p>'
      : a + (s ? `<p><b>${s.short ? `Nothing goes into your retirement money at ${s.age}.</b> The price does not cover the ${H(M(s.left))} mortgage left and ${H(M(s.fee))} to sell.` : `About ${H(M(s.real))} goes into your retirement money at ${s.age}.</b> That is ${H(M(f.value))}, minus ${s.left > 0 ? `${H(M(s.left))} mortgage left and ` : ''}${H(M(s.fee))} (3%) to sell.${num(state.inflationRate) ? ' All in today’s money: the price of the home is taken to rise like other prices.' : ''}`} Tax on the sale is not counted.${f.line && (f.end == null || f.end > s.idx) ? ` The ${H(f.line.name)} cost stops then too.` : ''}</p>` : f.why ? '' : f.unk ? '<p><b>The sale is not counted yet.</b> Type what is left on the mortgage first, above.</p>' : '') + `<p>You will need somewhere to live after that. ${NLP.link('Add the rent to your retirement costs', "NLP.view('nl-future','runway')")}, or the odds look too good.</p>`}</section>`;
  }
  // total: { html of the whole net worth below }, drawn by nl/future.js.
  Q.html = total => {
    const f = now(), v = form(), p = pct(f.own, f.value), w = Math.max(28, Math.min(72, p));
    const top = f.wrong ? '<h2 class="nl-ct">What is your home worth?</h2><p class="nl-cs">Type the appraised value and what is left on the mortgage. The rest is worked out for you.</p>'
      : `<h2 class="nl-ct">Your net worth in the home is ${H(M(f.own))}</h2><div class="nlq-eq"><div><span>${worth(f)}</span><b>${H(M(f.value))}</b><small>${H(when(f))}</small></div><i>−</i><div><span>Mortgage owed</span><b>${f.unk ? 'Not typed' : H(M(f.owe))}</b><small>${f.unk ? '<span class="warn">so the sum is too high</span>' : f.owe ? 'left today' : 'nothing left'}</small></div><i>=</i><div class="tot${f.own < 0 ? ' neg' : ''}"><span>Net worth in the home</span><b>${H(M(f.own))}</b><small>${f.unk ? 'before the mortgage' : `${p}% of the value`}</small></div></div>
        ${f.unk ? '' : p < 0 ? `<div class="nlq-own"><div class="m">The mortgage is ${pct(f.owe, f.value)}% of what the home is worth</div></div>` : `<div class="nlq-own" role="img" aria-label="You own ${p}%, the mortgage is ${pct(f.owe, f.value)}%"><div class="o" style="width:${f.owe ? w : 100}%">You own ${p}%</div>${f.owe ? `<div class="m">Mortgage left ${pct(f.owe, f.value)}%</div>` : ''}</div>`}`;
    return `<div class="nlq">${top}${fields(f, v)}${d ? `<p class="nlq-wait">Not saved yet. ${NLP.pill('Save', 'NLQ.save()', f.why ? 'disabled' : '')} ${NLP.link('Put it back', 'NLQ.drop()')}</p>` : ''}${f.wrong ? '' : chart(f) + sell(f, v)}${total}</div>`;
  };

  // ── The side panel ───────────────────────────────────────────────────────
  const say = t => `<p class="nl-say">${t}</p>`;
  Q.overview = rest => {
    const f = now();
    if(f.why) return { headline:H(f.why), graphic:say('Nothing is saved until this is right.'), groups:[], button:{ label:'Put it back', onclick:'NLQ.drop()' } };
    if(f.wrong) return { headline:f.owe ? 'Only the mortgage is counted.' : 'Your home is not counted yet.', graphic:NLP.receipt([['Savings and investments', rest]].concat(f.owe ? [['Mortgage left', -f.owe]] : [], [['Net worth', rest - f.owe]]), true) + say('Type what the home is worth. It counts in your net worth, not in your retirement odds.'), groups:[], button:{ label:'Start with the value', onclick:"NLQ.focus('value')" } };
    const y = Math.min(year, f.left.length - 1), val = valueIn(f, y), own = val - f.left[y], p = pct(own, val), b = f.base.odds, o = f.odds;
    const rows = [[y && val !== f.value ? `Home worth in ${CY + y}` : worth(f), val], ['Mortgage left', -f.left[y]], ['Net worth in the home', own]].concat(y ? [['More than today', own - f.own]] : []);
    const odds = f.sale ? `The sale at ${f.sale.age} is counted, about ${H(MS(f.sale.real))}.${b != null && o != null && o !== b ? ` Your odds go from ${b} to ${o} in 100.` : o != null ? ` Your odds are ${o} in 100.` : ''}` : f.sellAge ? (f.unk ? 'The sale is not counted until you type what is left on the mortgage.' : `You planned to sell at ${f.sellAge}. The sale is not counted until you say if it is sold.`) : `The home is not counted. You keep it.${b != null && o != null && o !== b ? ` Your odds go from ${b} to ${o} in 100.` : ''}`;
    return { headline:y ? `In ${CY + y} you own ${p}% of your home.` : f.unk ? 'Type what is left on the mortgage.' : `You own ${p}% of your home today.`, graphic:NLP.receipt(rows, true) + (y ? '' : `<h3 class="nlx-sec">Your total net worth</h3>` + NLP.receipt([['Savings and investments', rest], ['Net worth in the home', own], ['Net worth', rest + own]], true)) + `<h3 class="nlx-sec">Your retirement odds</h3>` + say(odds), groups:[],
      button:d ? { label:'Save', onclick:'NLQ.save()' } : f.line ? { label:'Open the mortgage line', onclick:'NLQ.openLine()' } : null, links:d ? [{ label:'Put it back', short:'Put it back', onclick:'NLQ.drop()' }] : y ? [{ label:'Back to today', short:'Today', onclick:'NLQ.year(0)' }] : [] };
  };
  // The group on Accounts: the total, with and without the home.
  Q.total = rest => { const f = face(true); return f.wrong ? '' : `<h3 class="nlx-sec">Your net worth</h3>${NLP.receipt([['Accounts and savings', rest], ['Net worth in the home', f.own], ['Total net worth', rest + f.own]], true)}${say(f.sale ? `The home counts for retirement from ${f.sale.age}, when you sell it.` : 'Only the accounts count for retirement.')}`; };
  Q.row = () => face(true);

  // ── Presses ──────────────────────────────────────────────────────────────
  const redraw = () => { NLP.renderPage(P); NLP.refreshPanel(); };
  Q.type = (k, v) => { const had = !!d; edit({ [k]:v }); if(had !== !!d) NLP.refreshPanel(); };
  Q.done = () => setTimeout(redraw, 0);   // after the next box has the cursor
  Q.set = (k, v) => { edit({ [k]:v }); redraw(); };
  Q.line = v => { pick = false; edit({ line:v }); redraw(); };
  Q.other = () => { pick = true; NLP.renderPage(P); Q.focus('line'); };
  const setGraph = (o, quiet) => { const x = X.store(); x.homeGraph = Object.assign({}, x.homeGraph, o); if(!quiet) save(); };
  Q.years = (n, live) => { setGraph({ years:n }, live); year = 0; if(!live) return redraw(); const b = document.getElementById('nlq-yv'); if(b) b.textContent = n; };
  Q.grow = n => { setGraph({ grow:n }); redraw(); };
  Q.year = y => { year = y === year ? 0 : y; redraw(); };
  Q.drop = () => { d = null; pick = false; redraw(); };
  Q.focus = id => setTimeout(() => { const e = document.getElementById('nlq-' + id); if(e){ e.scrollIntoView({ block:'center' }); e.focus({ preventScroll:true }); if(e.select) e.select(); } }, 80);
  Q.openLine = () => { const l = now().line || hzMortgage(); if(l) NLE.open(l.id); };
  Q.sold = () => { const l = hzMortgage(); d = null; pick = false; NLP.record('Your home is sold', s => { if(l && (s.lineEnds || {})[l.id]) hzSetEnd(s, 'expenses', l.name, null); s.home = { line:'' }; }); redraw(); };
  // A mortgage typed before Horizon kept its month is paid down from now on.
  setTimeout(() => { const h = state.home; if(h && Number(h.mortgage) > 0 && !h.mAt) h.mAt = keyOf(NOW()); }, 3500);
  Q.addLine = () => { NLM.addLine(); const n = document.getElementById('nlm-name'); if(n && !n.value) n.value = 'Mortgage'; };
  Q.save = () => {
    if(!d) return; const v = form(), r = read(v), b = saved(), was = d; if(r.why){ NLP.toast(r.why, 'warn'); return; }
    const say = []; if(v.value !== b.value) say.push(`worth ${M(r.value)}`); if(v.owe !== b.owe && r.owe != null) say.push(`mortgage left ${M(r.owe)}`); if(v.rate !== b.rate) say.push(`interest ${rateTxt(r.rate)}%`);
    if(r.line !== b.line) say.push(r.line ? `paid by “${r.line}”` : 'no cost pays it'); if(v.sell !== b.sell || (v.sell && v.age !== b.age)) say.push(v.sell ? `sold at ${r.age}` : 'kept, not sold'); if(!say.length) say.push(r.src === 'app' ? `appraised in ${NLP.monthLabel(r.at)}` : 'my own estimate');
    d = null; pick = false; if(NLP.record(`Your home: ${say.join(', ')}`, s => put(s, r)) === false) d = was;
    if(window.NLF && NLF.savFollow) NLF.savFollow(); redraw();
  };
  // In the mortgage line's own editor: it is the same loan.
  Q.note = (list, name) => { const h = state.home, l = list === 'expenses' && h && Number(h.value) > 0 && hzMortgage(); return l && l.id === hzEndId('expenses', name) ? `<p class="nl-note">The same loan as in ${NLP.link('Your home', "NLP.view('nl-future','networth')")}. Change it here or there.</p>` : ''; };

  NLP.css('nlx-home-css', `
html.nl .nlq { font-size:14px; } html.nl .nlq small, html.nl .nlq .nlq-nt { font-size:13px; color:var(--nl-detail); }
html.nl .nlq-eq { display:flex; align-items:center; gap:10px 20px; margin:12px 0 4px; flex-wrap:wrap; } html.nl .nlq-eq > i { font:500 26px var(--nl-serif); color:var(--nl-detail); }
html.nl .nlq-eq span, html.nl .nlq-eq small { display:block; font-size:13px; color:var(--nl-quiet); } html.nl .nlq-eq b { font:500 24px/1.3 var(--nl-serif); white-space:nowrap; } html.nl .nlq-eq .tot b { color:#1F6847; } html.nl .nlq-eq .neg b { color:#A8322A; }
html.nl .nlq-own { display:flex; border-radius:10px; overflow:hidden; margin:14px 0 6px; font-weight:500; font-size:13px; } html.nl .nlq-own div { padding:13px 16px; line-height:20px; } html.nl .nlq-own .o { background:#2C8875; color:#fff; box-sizing:border-box; } html.nl .nlq-own .m { flex:1; background:#DDE1EC; color:#33415F; }
html.nl .nlq-set { display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); gap:18px 20px; margin:20px 0 26px; padding:16px 0; border-block:1px solid var(--nl-line); } html.nl .nlq-set .wide { grid-column:1/-1; display:flex; gap:6px 14px; align-items:center; flex-wrap:wrap; margin:0; } html.nl .nlq-set .nl-chips { margin:0; }
html.nl .nlq-set label, html.nl .nlq-set > div:not(.wide) { font-size:13px; color:var(--nl-quiet); min-width:0; } html.nl .nlq-in { display:flex; align-items:baseline; gap:6px; } html.nl .nlq-in i { font-style:normal; }
html.nl .nlq input, html.nl .nlq-set select { font:500 17px var(--nl-sans); border:0; border-bottom:1px solid #8A8A90; border-radius:0; background:none; padding:5px 2px; min-height:40px; margin-top:4px; color:var(--nl-ink); box-shadow:none; } html.nl .nlq-in input { width:100%; max-width:170px; min-width:0; } html.nl .nlq-set select { font-size:16px; max-width:100%; }
html.nl .nlq input:focus-visible, html.nl .nlq-set select:focus-visible { outline:2px solid var(--nl-accent); outline-offset:2px; }
html.nl .nlq-set small { display:block; margin-top:4px; } html.nl .nlq-pay b { display:block; font:500 17px/1.3 var(--nl-sans); color:var(--nl-ink); padding:13px 0 4px; } html.nl .nlq .warn { color:#8A5A0A; } html.nl .nlq-why { color:#A8322A; font-weight:500; }
html.nl .nlq-wait { display:flex; gap:12px; align-items:center; flex-wrap:wrap; margin:-12px 0 24px; padding:10px 14px; border-radius:10px; background:#FBF3E3; color:#6B4606; font-weight:500; } html.nl .nlq-wait .nl-gp { background:var(--nl-ink); color:#fff; } html.nl .nlq-wait .nl-gp:disabled { opacity:.45; }
html.nl.nl-phone .nlq-wait { position:sticky; bottom:2px; z-index:5; box-shadow:0 4px 16px rgba(0,0,0,.14); }
html.nl .nlq-key { display:flex; gap:18px; font-size:13px; color:var(--nl-quiet); margin-top:8px; } html.nl .nlq-key i { display:inline-block; width:11px; height:11px; border-radius:3px; margin-right:7px; vertical-align:-1px; }
html.nl .nlq-ch { display:flex; gap:5px; height:clamp(230px,30vh,420px); margin-top:14px; align-items:stretch; }
html.nl .nlq-ch button { all:unset; box-sizing:border-box; cursor:pointer; flex:1; min-width:0; display:flex; flex-direction:column; text-align:center; font-size:12px; color:var(--nl-detail); border-radius:6px; padding-top:4px; } html.nl .nlq-ch button:hover { background:#F3F8F6; } html.nl .nlq-ch button.on { background:var(--nl-chosen); color:var(--nl-ink); font-weight:600; } html.nl .nlq-ch button:focus-visible { outline:2px solid var(--nl-accent); }
html.nl .nlq-ch b { font-weight:500; color:#1F6847; } html.nl .nlq-ch u { flex:1; display:flex; flex-direction:column; justify-content:flex-end; margin:3px 0 5px; text-decoration:none; } html.nl .nlq-ch u i { display:block; } html.nl .nlq-ch .m { background:#C5CCDF; border-radius:3px 3px 0 0; } html.nl .nlq-ch .o { background:#2C8875; } html.nl .nlq-ch em { font-style:normal; white-space:nowrap; } html.nl .nlq-ch button.h1:not(.on) :is(b,em) { visibility:hidden; } html.nl .nlq-ch.many { gap:2px; } html.nl .nlq-ch.many :is(b,em) { margin:0 -14px; }
html.nl .nlq-say { font-size:15px; margin:12px 0 4px; } html.nl .nlq-yrs { display:flex; align-items:center; gap:8px 22px; flex-wrap:wrap; margin:10px 0; font-size:13px; color:var(--nl-quiet); } html.nl .nlq-yrs .nl-chips { margin:0; flex-wrap:wrap; } html.nl .nlq-rg { display:flex; align-items:center; gap:10px; } html.nl .nlq-rg input { all:revert; accent-color:#2C8875; width:180px; min-height:32px; } html.nl .nlq-rg b { min-width:2ch; color:var(--nl-ink); }
html.nl .nlq-sell { margin:28px 0; border-top:1px solid var(--nl-line); padding-top:20px; } html.nl .nlq-sell .nl-chips { margin:12px 0; } html.nl .nlq-sell p { max-width:70ch; color:var(--nl-quiet); margin:8px 0; } html.nl .nlq-sell input { width:60px; }
html.nl .nlq-tot { border-top:1px solid var(--nl-line); padding-top:20px; }
html.nl .nlq-go { cursor:pointer; } html.nl .nlq-go:hover td { background:#F3F8F6; } html.nl .nlq-go:focus-visible { outline:2px solid var(--nl-accent); outline-offset:-2px; }
html.nl .nlf-acct tr.nlq-sec td { padding-top:22px; font-size:13px; font-weight:600; color:var(--nl-quiet); }
@container (max-width:900px){ html.nl .nlq-set { grid-template-columns:repeat(3,minmax(0,1fr)); } }
@container (max-width:560px){ html.nl .nlq-set { grid-template-columns:repeat(2,minmax(0,1fr)); gap:14px 16px; } html.nl .nlq-eq { display:grid; grid-template-columns:18px minmax(0,1fr); gap:4px 8px; } html.nl .nlq-eq > div:first-child { grid-column:2; } html.nl .nlq-eq b, html.nl .nlq-eq > i { font-size:20px; } html.nl .nlq-own div { padding:12px 10px; }
 html.nl .nlq-ch { gap:2px; height:210px; } html.nl .nlq-ch button { font-size:11px; } html.nl .nlq-ch button.h2:not(.on) :is(b,em) { visibility:hidden; } html.nl .nlq-ch button.h1:not(.h2) :is(b,em) { visibility:visible; } html.nl .nlq-ch button :is(b,em) { margin:0 -12px; } html.nl .nlq-ch.many { gap:1px; } html.nl .nlq-rg { width:100%; } html.nl .nlq-rg input { flex:1; } }`);
})();
