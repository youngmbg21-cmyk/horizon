/* ══ NEW LOOK (L+S) · Trips and Places ══════════════════════════════════════
   Money › Trips (the trips the Fun Fund pays for) and Future › Places (where
   to retire). Every number comes from the app's own engine:
     · trip fit / "Doesn't fit"   → _computeTripFit(trip, FE.funFund.summary())
     · ways to fix it             → nl/x-fix.js; for a trip that is not behind
       the short months, waysFor() here (NLP.whatIf + _get13MonthChain())
     · places                     → retirePlaces().map(scoreLocation)
     · deep dive                  → runLocAnalysis(id) (saves into state.vault)
   Nothing here shows when the new look is off: all CSS is scoped to html.nl
   or #panel-nl-plans. Design rules: docs/LS-DESIGN.md.                     */
(function(){
  'use strict';
  if(!window.NLP || !NLP.register) return;
  const PANEL = 'nl-plans';
  const H = NLP.h;
  const S = () => NLP.ui(PANEL);
  const pad2 = n => String(n).padStart(2, '0');
  const curKey = () => `${CY}-${pad2(CM + 1)}`;
  const addMonths = (key, k) => { const m = /^(\d{4})-(\d{2})/.exec(key || ''); if(!m) return key; const d = new Date(+m[1], +m[2] - 1 + k, 1); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`; };
  const keyOf = ex => String((ex && ex.date) || '').slice(0, 7);
  const monthLong = key => { const m = /^(\d{4})-(\d{2})/.exec(key || ''); return m ? new Date(+m[1], +m[2] - 1, 1).toLocaleString('en-GB', { month:'long', year:'numeric' }) : ''; };
  const rateNow = () => (typeof rate === 'function' ? rate() : 1) || 1;
  const symNow = () => (typeof sym === 'function' ? sym() : 'kr');
  const js = s => String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  const trips = () => (typeof state !== 'undefined' && Array.isArray(state.trips)) ? state.trips : [];
  const tripById = id => trips().find(t => String(t.id) === String(id)) || null;
  const costsOf = tr => (tr.expenses || []).filter(ex => Number(ex.amount) > 0 && keyOf(ex));
  const budgetOf = tr => (tr.expenses || []).reduce((s, ex) => s + (Number(ex.amount) || 0), 0);

  // ── Fun Fund, from the engine ────────────────────────────────────────────
  const ffSummary = () => FE.funFund.summary();
  const chainNow = () => _get13MonthChain().map(m => m.funFund || 0);
  const chainKeys = () => _get13MonthChain().map(m => m.key);

  function tripStatus(tr, ff){
    const fit = _computeTripFit(tr, ff || ffSummary());
    const c = costsOf(tr), now = curKey();
    if(c.length && c.every(ex => keyOf(ex) < now)) return { key:'done', text:'Done', kind:'green', fit };
    if(fit.overCapacity) return { key:'nofit', text:'Doesn’t fit', kind:'ruby', fit };
    if(tr.status === 'booked') return { key:'booked', text:'Booked', kind:'steel', fit };
    return { key:'planning', text:'Planning', kind:'amber', fit };
  }
  // A short line, in plain words, of what the trip does to the Fun Fund
  // (the same fit result the classic page shows on each trip card).
  function fitLine(fit){
    if(!(fit.budget > 0)) return 'no costs yet';
    if(fit.fitMessageKey === 'ff.trip.fit.pushesDeficit') return 'pushes the balance to ' + (fit.fitMessageArgs.amt || '');
    if(fit.fitMessageKey === 'ff.trip.fit.oneMonth') return 'fits in one month of Fun Fund';
    const n = fit.fitMessageArgs && fit.fitMessageArgs.n;
    return n && n !== '?' ? `about ${n} month${n > 1 ? 's' : ''} of Fun Fund` : 'more than the Fun Fund puts aside';
  }

  // Ways to make a trip fit: move its largest future cost to a later month,
  // or keep the date and save less until then. Computed on a temporary copy
  // of the plan (NLP.whatIf), so the engine does all the maths.
  let waysCache = { sig:null, val:null };
  function waysFor(tr){
    const sig = JSON.stringify([tr.id, CY, CM, state.trips, state.baseIncome, state.baseExpenses, state.baseSavings, state.lineEnds, state.lineInfo, state.home, state.monthlyOverrides, state.yearlyBases, state.carryOverrides || null, state.planThen || null, state.funFundStarts || null]);
    if(waysCache.sig === sig) return waysCache.val;
    const val = computeWays(tr);
    waysCache = { sig, val };
    return val;
  }
  function computeWays(tr){
    const now = curKey();
    const future = costsOf(tr).filter(ex => keyOf(ex) >= now).sort((a, b) => (Number(b.amount) || 0) - (Number(a.amount) || 0));
    const out = { cost:null, fits:null, short:null, saveLess:null };
    if(!future.length) return out;
    const ex = future[0], from = keyOf(ex), keys = chainKeys(), origIdx = keys.indexOf(from);
    out.cost = { id:ex.id, name:ex.name, date:ex.date, amount:ex.amount };
    if(origIdx < 0) return out;
    const okFrom = s => s.slice(origIdx).every(v => v >= -0.5);
    const series = mutate => NLP.whatIf(mutate, chainNow);
    const moveTo = to => st => { const t = (st.trips || []).find(x => String(x.id) === String(tr.id)); const e = t && (t.expenses || []).find(x => String(x.id) === String(ex.id)); if(e) e.date = to; };
    for(let k = 1; k <= 12 && origIdx + k < keys.length; k++){
      const to = addMonths(from, k);
      if(okFrom(series(moveTo(to)))){
        out.fits = { to, k };
        if(k > 1) out.short = { to:addMonths(from, k - 1) };
        break;
      }
    }
    // Keep the date, save less until the cost month.
    const base = chainNow();
    const need = Math.max(0, -Math.min(...base.slice(origIdx)));
    if(need > 0){
      const months = keys.slice(0, origIdx + 1);
      const per = Math.ceil(need / months.length / 100) * 100;
      const savingsOf = key => { const m = /^(\d{4})-(\d{2})/.exec(key); return getPlanned(+m[1], +m[2] - 1).savings || 0; };
      if(months.every(k => savingsOf(k) >= per)){
        const plan = months.map(k => ({ month:k, amount:Math.max(0, Math.round(savingsOf(k) - per)) }));
        const mut = st => { st.monthlyOverrides = st.monthlyOverrides || {}; plan.forEach(p => { st.monthlyOverrides[p.month] = Object.assign({}, st.monthlyOverrides[p.month] || {}, { savings:p.amount }); }); };
        if(okFrom(series(mut))) out.saveLess = { until:from, plan, mut };
      }
    }
    return out;
  }
  const COLS = 4;   // the widest table here; a row that opens spans it
  function pendingFor(tr){ return NLP.pendingChanges().filter(c => c.kind === 'set_trip_cost' && c.trip === tr.name); }
  // "May to Aug 2026": the first and last month with a cost.
  function spanWords(tr){
    const ks = (tr.expenses || []).map(e => String(e.date || '').slice(0, 7)).filter(k => /^\d{4}-\d{2}$/.test(k)).sort(), a = ks[0], z = ks[ks.length - 1];
    if(!a) return '';
    return a === z ? NLP.monthLabel(a) : `${a.slice(0, 4) === z.slice(0, 4) ? NLP.monthShort(a) : NLP.monthLabel(a)} to ${NLP.monthLabel(z)}`;
  }
  function tripRow(tr, ff){
    const st = S(), s = tripStatus(tr, ff), pend = pendingFor(tr);
    const range = spanWords(tr);
    let extra = '';
    pend.forEach(c => {
      const ex = (tr.expenses || []).find(x => x.name === c.cost);
      const bits = [];
      if(c.to_month) bits.push(`<span class="nl-was">${H(NLP.monthLabel(keyOf(ex)))}</span>${H(NLP.monthLabel(c.to_month))}`);
      if(c.amount != null) bits.push(`<span class="nl-was">${H(NLP.money(ex ? ex.amount : 0))}</span>${H(NLP.money(c.amount))}`);
      extra += `<span class="sub">${H(c.cost)}: ${bits.join(', ')}</span>`;
    });
    const badge = pend.length ? NLP.badge('Suggested', 'amber') : NLP.badge(s.text, s.kind);
    const open = String(st.open) === String(tr.id);
    let html = `<tr data-nl-row="${H(tr.id)}" class="${pend.length ? 'sug' : ''}${open ? ' nlp-isopen' : ''}"><td>${NLP.cell(NLP.mk('beach-with-umbrella', { done:'green', booked:'steel', planning:'steel', nofit:'ruby' }[s.key]), tr.name || 'Untitled trip', range || fitLine(s.fit), extra)}</td><td>${badge}</td><td class="r">${H(NLP.money(budgetOf(tr)))}</td></tr>`;
    if(open) html += `<tr class="nlp-openrow"><td colspan="${COLS}">${tripEditor(tr)}</td></tr>`;
    return html;
  }
  function tripEditor(tr){
    const r = rateNow(), id = H(tr.id);
    const lines = (tr.expenses || []).map(ex => `<div class="nlp-cost" data-ex="${H(ex.id)}">
      <input type="text" id="nlp-cn-${id}-${H(ex.id)}" data-nl-keep="no" data-act="cost" data-f="name" value="${H(ex.name || '')}" aria-label="Cost name" placeholder="Cost name">
      <input type="month" id="nlp-cm-${id}-${H(ex.id)}" data-nl-keep="no" data-act="cost" data-f="date" value="${H(keyOf(ex))}" aria-label="Month">
      <span class="nlp-amt"><input type="number" inputmode="decimal" min="0" step="100" id="nlp-ca-${id}-${H(ex.id)}" data-nl-keep="no" data-act="cost" data-f="amount" value="${Math.round((Number(ex.amount) || 0) * r)}" aria-label="Amount in ${H(symNow())}" class="nl-num-in"><i>${H(symNow())}</i></span>
      <button type="button" class="nl-link" data-act="cost-del">Remove</button></div>`).join('');
    return `<div class="nlp-editor" data-trip="${id}">
      <div class="nlp-erow"><span class="lb">Status</span><span class="nlp-pills">${['planning', 'booked'].map(k => `<button type="button" class="nl-gp" data-act="trip-status" data-v="${k}" aria-pressed="${(tr.status === 'booked' ? 'booked' : 'planning') === k}">${k === 'booked' ? 'Booked' : 'Planning'}</button>`).join('')}</span></div>
      <div class="nlp-erow"><span class="lb">Really paid</span><span class="nlp-amt"><input type="number" inputmode="decimal" min="0" step="100" id="nlp-paid-${id}" data-nl-keep="no" data-act="trip-paid" class="nl-num-in" value="${Math.round((Number(tr.spent) || 0) * r)}" aria-label="Really paid in ${H(symNow())}"><i>${H(symNow())}</i></span></div>
      <div class="nlp-erow top"><span class="lb">Costs</span><div class="nlp-costs">${lines || '<p class="nlp-none">No costs yet.</p>'}</div></div>
      <div class="nlp-eacts"><button type="button" class="nl-link" data-act="cost-add">+ Add a cost</button><button type="button" class="nl-link" data-act="trip-del">Delete this trip</button><button type="button" class="nl-link" data-act="close">Close</button></div>
    </div>`;
  }
  function newTripRow(){
    const st = S(), d = st.draft, tried = !!st.draftTried;
    const lines = d.costs.map((c, i) => `<div class="nlp-cost">
      <input type="text" id="nlp-dcn-${i}" data-act="d-cost" data-i="${i}" data-f="name" value="${H(c.name)}" placeholder="Cost name, e.g. Flights" aria-label="Cost name">
      <input type="month" id="nlp-dcm-${i}" data-act="d-cost" data-i="${i}" data-f="month" value="${H(c.month)}" aria-label="Month">
      <span class="nlp-amt"><input type="number" inputmode="decimal" min="0" step="100" id="nlp-dca-${i}" data-act="d-cost" data-i="${i}" data-f="amount" class="nl-num-in" value="${H(c.amount)}" aria-label="Amount in ${H(symNow())}" placeholder="0"><i>${H(symNow())}</i></span>
      ${d.costs.length > 1 ? `<button type="button" class="nl-link" data-act="d-cost-del" data-i="${i}">Remove</button>` : '<span></span>'}</div>`).join('');
    const hasCost = d.costs.some(c => parseMoney(c.amount) > 0 && c.month);
    return `<tr class="nlp-openrow nlp-new"><td colspan="${COLS}"><div class="nlp-editor">
      <div class="nlp-erow${tried && !d.name.trim() ? ' need' : ''}"><span class="lb">Trip</span><input type="text" id="nlp-dname" data-act="d" data-f="name" value="${H(d.name)}" placeholder="Where to, e.g. Rome" aria-label="Trip name"></div>
      <div class="nlp-erow"><span class="lb">Country</span><input type="text" id="nlp-dcountry" data-act="d" data-f="country" value="${H(d.country)}" placeholder="Optional" aria-label="Country"></div>
      <div class="nlp-erow top${tried && !hasCost ? ' need' : ''}"><span class="lb">Costs</span><div class="nlp-costs">${lines}</div></div>
      <div class="nlp-eacts"><button type="button" class="nl-link" data-act="d-cost-add">+ Add a cost</button><span class="nlp-sp"></span><button type="button" class="nl-gp" data-act="d-cancel">Cancel</button><button type="button" class="nl-black" data-act="d-save">Save trip</button></div>
    </div></td></tr>`;
  }
  // Trips that need you first, then what is ahead, then what is done.
  function sortedTrips(ff){ const O = { nofit:0, booked:1, planning:1, done:2 }; return trips().map((t, i) => ({ t, i, s:tripStatus(t, ff) })).sort((a, b) => O[a.s.key] - O[b.s.key] || a.i - b.i); }
  function renderTrips(){
    const ff = ffSummary(), st = S(), list = sortedTrips(ff);
    if(st.adding !== 'trip') NLP.firstRow(PANEL, list.map(x => x.t.id));
    let rows = trips().map(t => tripRow(t, ff)).join('');
    if(st.adding === 'trip') rows = newTripRow() + rows;
    if(!rows) return NLP.empty('No trips yet. Add one to see what it does to your Fun Fund.', NLP.pill('+ New trip', "NLPplans.newTrip()"));
    return `<div class="nl-tbl-wrap"><table class="nl-tbl nlp-tbl"><thead><tr><th>Trip</th><th>Status</th><th class="r">Budget</th></tr></thead><tbody id="nlp-rows">${rows}</tbody></table></div>`;
  }
  NLP.tripList = () => { const ff = ffSummary(); return trips().map(t => ({ t, s:tripStatus(t, ff), total:budgetOf(t) })); };
  NLP.kpiRow('nl-plans/trips', () => {
    const C = NLP.C, ff = ffSummary(), all = trips().map(t => ({ t, s:tripStatus(t, ff) })), n = all.length; if(!n) return [];
    const go = x => x && `NLPplans.choose('${js(x.t.id)}')`, done = all.filter(x => x.s.key === 'done'), bad = all.filter(x => x.s.key === 'nofit'), paid = all.filter(x => Number(x.t.spent) > 0), M = NLFX.model();
    const solved = bad.length === 1 && NLFX.picked() && !NLFX.shorts() && M.cause && String(M.cause.id) === String(bad[0].t.id), off = bad.length && !solved;
    return [
      NLP.kpi({ id:'done', icon:'check-mark-button', tone:'green', label:'Done', value:`${done.length} of ${n}`, note:'trips', noteTone:'green', graphic:NLP.cells(all.map(x => x.s.key === 'done' ? C.g : C.n)), go:go(done[0]) }),
      NLP.kpi({ id:'nofit', icon:'beach-with-umbrella', tone:off ? 'ruby' : 'green', label:'Doesn’t fit', value:off ? `${bad.length} ${bad.length === 1 ? 'trip' : 'trips'}` : 'None', note:off ? bad.map(x => x.t.name).slice(0, 2).join(', ') : solved ? 'with the fix you are trying' : 'the Fun Fund pays for them all', noteTone:off ? 'ruby' : 'green', graphic:NLP.cells(all.map(x => x.s.key === 'nofit' ? (off ? C.r : C.g) : C.n)), go:go(bad[0] || all.find(x => x.s.key !== 'done')) }),
      NLP.kpi({ id:'real', icon:'receipt', tone:'amber', label:'Real costs added', value:`${paid.length} of ${n}`, note:paid.length < n ? 'add them to plan better' : 'every trip has its real cost', noteTone:paid.length < n ? 'amber' : 'green', graphic:NLP.cells(all.map(x => Number(x.t.spent) > 0 ? C.g : C.n)), go:go(done.find(x => !(Number(x.t.spent) > 0)) || all[0]) }),
    ];
  });

  // ── Places ───────────────────────────────────────────────────────────
  const VERDICT = { feasible:{ text:'Fits', kind:'green', cls:'ok' }, conditional:{ text:'Tight', kind:'amber', cls:'tight' }, infeasible:{ text:'Doesn’t fit', kind:'ruby', cls:'no' } };
  const places = () => (typeof retirePlaces === 'function' ? retirePlaces() : []).map(scoreLocation);
  const deepDiveOf = id => ((typeof state !== 'undefined' && state.vault) || []).find(v => v && v.type === 'deepdive' && v.locationId === id) || null;
  const isRunning = id => { try { return typeof _runningAnalysis !== 'undefined' && _runningAnalysis.has(id); } catch(_){ return false; } };
  const pct = x => Math.round(x * 100);
  const TONES = ['green','steel','violet','amber'];
  function placeRow(p, i){
    const st = S(), v = VERDICT[p.verdict] || VERDICT.infeasible, dd = deepDiveOf(p.id), open = String(st.open) === String(p.id), share = pct(Math.max(0, p.ratio));
    const sub = [p.country || p.notes, dd ? 'deep dive saved' : isRunning(p.id) ? 'deep dive running…' : ''].filter(Boolean).join(' · ');
    let html = `<tr data-nl-row="${H(p.id)}" class="${open ? 'nlp-isopen' : ''}"><td>${NLP.cell(NLP.mk('globe-with-meridians', TONES[i % 4]), p.name || 'New place', sub)}</td><td>${NLP.badge(v.text, v.kind)}</td><td class="r nl-hide">${H(NLP.money(p.effCostOfLiving))}</td><td class="r"><div class="nl-pct" data-tip="${H(`${p.name || 'New place'}\nCost a month: ${NLP.money(p.effCostOfLiving)}\nIncome after tax: ${NLP.money(p.netIncome)}\nOf your income: ${p.netIncome > 0 ? share + '%' : '–'}`)}"><span><i class="${v.cls}" style="width:${Math.min(100, share)}%"></i></span>${p.netIncome > 0 ? share + '%' : '—'}</div></td></tr>`;
    if(open) html += `<tr class="nlp-openrow"><td colspan="${COLS}">${placeEditor(p)}</td></tr>`;
    return html;
  }
  function placeEditor(p){
    const r = rateNow(), id = H(p.id), raw = retirePlaces().find(x => String(x.id) === String(p.id)) || {};
    const colAi = p.colSource === 'ai', taxAi = p.taxSource === 'ai';
    return `<div class="nlp-editor" data-place="${id}">
      <div class="nlp-erow"><span class="lb">Cost a month</span>${colAi ? `<span class="nlp-ro">${H(NLP.money(p.effCostOfLiving))} <em>from the deep dive</em></span>` : `<span class="nlp-amt"><input type="number" inputmode="decimal" min="0" step="500" id="nlp-pc-${id}" data-nl-keep="no" data-act="place" data-f="costOfLiving" class="nl-num-in" value="${Math.round((Number(raw.costOfLiving) || 0) * r)}" aria-label="Cost of living a month in ${H(symNow())}"><i>${H(symNow())}</i></span>`}</div>
      <div class="nlp-erow"><span class="lb">Local tax</span>${taxAi ? `<span class="nlp-ro">${H(String(p.effTaxPct))}% <em>from the deep dive</em></span>` : `<span class="nlp-amt"><input type="number" min="0" max="80" step="1" id="nlp-pt-${id}" data-nl-keep="no" data-act="place" data-f="taxRate" class="nl-num-in" value="${H(raw.taxRate || 0)}" aria-label="Local tax in percent"><i>%</i></span>`}</div>
      <div class="nlp-erow"><span class="lb">Your note</span><input type="text" id="nlp-pn-${id}" data-nl-keep="no" data-act="place" data-f="notes" value="${H(raw.notes || '')}" placeholder="Why this place, e.g. warm winters" aria-label="Your note"></div>
      <div class="nlp-eacts"><button type="button" class="nl-link" data-act="place-del">Remove this place</button><button type="button" class="nl-link" data-act="close">Close</button></div>
    </div>`;
  }
  function addPlaceRow(){
    const st = S(), d = st.pdraft, have = new Set(retirePlaces().map(p => (p.name + '|' + (p.country || '')).toLowerCase()));
    const db = (typeof CITY_DB !== 'undefined' ? CITY_DB : []).filter(c => !have.has((c.name + '|' + c.country).toLowerCase()));
    const quick = db.slice(0, 18).map(c => `<button type="button" class="nl-gp" data-act="p-quick" data-n="${H(c.name)}" data-c="${H(c.country)}" title="${H(c.country)} · ${H(c.climate)}">${H(c.name)}</button>`).join('');
    const tried = !!st.pdraftTried;
    return `<tr class="nlp-openrow nlp-new"><td colspan="${COLS}"><div class="nlp-editor">
      ${quick ? `<div class="nlp-erow top"><span class="lb">Popular places</span><div class="nlp-quick">${quick}</div></div>` : ''}
      <div class="nlp-erow${tried && !d.name.trim() ? ' need' : ''}"><span class="lb">Another place</span><input type="text" id="nlp-pdname" data-act="pd" data-f="name" value="${H(d.name)}" placeholder="City or town" aria-label="Place name"></div>
      <div class="nlp-erow"><span class="lb">Country</span><input type="text" id="nlp-pdcountry" data-act="pd" data-f="country" value="${H(d.country)}" placeholder="Country" aria-label="Country"></div>
      <div class="nlp-erow${tried && !(Number(d.cost) > 0) ? ' need' : ''}"><span class="lb">Cost a month</span><span class="nlp-amt"><input type="number" inputmode="decimal" min="0" step="500" id="nlp-pdcost" data-act="pd" data-f="cost" class="nl-num-in" value="${H(d.cost)}" placeholder="0" aria-label="Cost of living a month in ${H(symNow())}"><i>${H(symNow())}</i></span></div>
      <div class="nlp-eacts"><span class="nlp-sp"></span><button type="button" class="nl-gp" data-act="p-cancel">Cancel</button><button type="button" class="nl-black" data-act="p-save">Add this place</button></div>
    </div></td></tr>`;
  }
  function renderPlaces(){
    const st = S(), list = places();
    if(st.adding !== 'place') NLP.firstRow(PANEL, list.map(p => p.id));
    let rows = list.map(placeRow).join('');
    if(st.adding === 'place') rows = addPlaceRow() + rows;
    return rows ? `<div class="nl-tbl-wrap"><table class="nl-tbl nlp-tbl"><thead><tr><th>Place</th><th>Verdict</th><th class="r nl-hide">Cost a month</th><th class="r">Of your income</th></tr></thead><tbody id="nlp-rows">${rows}</tbody></table></div>` : NLP.empty('No places yet. Add one to see whether your retirement income covers it.', NLP.pill('+ Add a place', 'NLPplans.addPlace()'));
  }
  NLP.placeList = () => places();
  NLP.kpiRow('nl-plans/places', () => {
    const C = NLP.C, list = places(), n = list.length; if(!n || !(list[0].netIncome > 0)) return [];
    const by = list.slice().sort((a, b) => a.ratio - b.ratio), best = by[0], fits = list.filter(p => p.verdict === 'feasible').length, top = by[n - 1], go = p => `NLPplans.choose('${js(p.id)}')`;
    const tops = list.filter(p => pct(p.ratio) === pct(top.ratio)).map(p => p.name);
    return [
      NLP.kpi({ id:'fit', icon:'check-mark-button', tone:fits ? 'green' : 'ruby', label:'Places that fit', value:`${fits} of ${n}`, note:'your retirement income', noteTone:fits === n ? 'green' : fits ? 'amber' : 'ruby', graphic:NLP.cells(list.map(p => p.verdict === 'feasible' ? C.g : p.verdict === 'conditional' ? C.a : C.r)), go:go(best) }),
      NLP.kpi({ id:'cheap', icon:'star', tone:'violet', label:'Leaves you most', value:best.name, note:`takes ${pct(best.ratio)}% of your income`, noteTone:'green', graphic:NLP.track([pct(best.ratio), C.v]), go:go(best) }),
      n > 1 ? NLP.kpi({ icon:'globe-with-meridians', tone:'steel', label:'Takes the most', value:pct(top.ratio) + '%', note:tops.length > 1 && tops.length < 4 ? NLFX.names(tops) : top.name, noteTone:top.verdict === 'feasible' ? 'grey' : 'amber', graphic:NLP.track([pct(top.ratio), top.verdict === 'feasible' ? C.g : C.a]), go:go(top) }) : null,
    ];
  });

  // ── The page ─────────────────────────────────────────────────────────────
  function render(host){
    const st = S(), tab = NLP.tabOf(PANEL, 'trips');
    const act = tab === 'trips'
      ? `<button type="button" class="nl-gp" onclick="NLPplans.newTrip()" aria-expanded="${st.adding === 'trip'}">+ New trip</button>`
      : `<button type="button" class="nl-gp" onclick="NLPplans.addPlace()" aria-expanded="${st.adding === 'place'}">+ Add a place</button>`;
    host.innerHTML = `<div class="nl-wrap nlp">${NLP.head({ title:tab === 'trips' ? 'Money' : 'Future', panel:PANEL, actions:act, tabs:[{ key:tab, on:true }] })}
      ${tab === 'trips' ? renderTrips() : renderPlaces()}</div>`;
    const tb = host.querySelector('#nlp-rows');
    NLP.rows(tb, PANEL, id => { st.open = String(st.open) === String(id) ? null : id; NLP.rerender(); });
    wire(host);
  }

  // One set of listeners on the page host (it lives across redraws).
  function wire(host){
    if(host._nlpWired) return; host._nlpWired = true;
    host.addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); if(!b || !host.contains(b)) return;
      const st = S(), a = b.dataset.act;
      const trEl = b.closest('[data-trip]'), plEl = b.closest('[data-place]');
      const tr = trEl ? tripById(trEl.dataset.trip) : null;
      if(a === 'close'){ st.open = null; NLP.rerender(); return; }
      if(a === 'trip-status' && tr){ const v = b.dataset.v; if((tr.status === 'booked' ? 'booked' : 'planning') === v) return; NLP.record(`${tr.name}: ${v === 'booked' ? 'booked' : 'back to planning'}`, s => { const t = s.trips.find(x => x.id === tr.id); t.status = v; }); return; }
      if(a === 'cost-add' && tr){ NLP.record(`${tr.name}: a cost added`, s => { const t = s.trips.find(x => x.id === tr.id); (t.expenses || (t.expenses = [])).push({ id:genId(), name:'New cost', date:addMonths(curKey(), 1), amount:0 }); }); return; }
      if(a === 'cost-del' && tr){ const exId = b.closest('[data-ex]').dataset.ex; const ex = (tr.expenses || []).find(x => String(x.id) === exId); NLP.record(`${tr.name}: ${ex && ex.name ? ex.name : 'a cost'} removed`, s => { const t = s.trips.find(x => x.id === tr.id); t.expenses = t.expenses.filter(x => String(x.id) !== exId); }); return; }
      if(a === 'trip-del' && tr){ st.open = null; st.chosen = null; NLP.record(`${tr.name} deleted`, s => { s.trips = s.trips.filter(x => x.id !== tr.id); }); return; }
      if(a === 'd-cost-add'){ st.draft.costs.push({ name:'', month:addMonths(curKey(), 1), amount:'' }); NLP.rerender(); return; }
      if(a === 'd-cost-del'){ st.draft.costs.splice(+b.dataset.i, 1); NLP.rerender(); return; }
      if(a === 'd-cancel'){ st.adding = null; NLP.rerender(); return; }
      if(a === 'd-save'){ saveDraftTrip(); return; }
      if(a === 'p-cancel'){ st.adding = null; NLP.rerender(); return; }
      if(a === 'p-quick'){ addPlaceNow({ name:b.dataset.n, country:b.dataset.c }); return; }
      if(a === 'p-save'){ const d = st.pdraft; if(!d.name.trim() || !(Number(d.cost) > 0)){ st.pdraftTried = true; NLP.rerender(); return; } addPlaceNow({ name:d.name.trim(), country:d.country.trim(), cost:Number(d.cost) / rateNow() }); return; }
      if(a === 'place-del' && plEl){ removePlace(plEl.dataset.place); return; }
    });
    host.addEventListener('input', e => {
      const el = e.target, a = el.dataset && el.dataset.act, st = S();
      if(a === 'd') st.draft[el.dataset.f] = el.value;
      if(a === 'd-cost') st.draft.costs[+el.dataset.i][el.dataset.f] = el.value;
      if(a === 'pd') st.pdraft[el.dataset.f] = el.value;
    });
    host.addEventListener('change', e => {
      const el = e.target, a = el.dataset && el.dataset.act; if(!a) return;
      const trEl = el.closest('[data-trip]'), tr = trEl ? tripById(trEl.dataset.trip) : null;
      if(a === 'trip-paid' && tr){ const v = Math.max(0, Math.round((Number(el.value) || 0) / rateNow())); if(v === (Number(tr.spent) || 0)) return; NLP.record(`${tr.name}: what you really paid`, s => { s.trips.find(x => x.id === tr.id).spent = v; }); return; }
      if(a === 'cost' && tr){
        const exId = el.closest('[data-ex]').dataset.ex, f = el.dataset.f, ex = (tr.expenses || []).find(x => String(x.id) === exId); if(!ex) return;
        let v = el.value;
        if(f === 'amount'){
          // An emptied box is not "0", and an untouched rounded amount keeps its exact stored value.
          const shownWas = Math.round((Number(ex.amount) || 0) * rateNow());
          if(String(v).trim() === '' || !isFinite(Number(v))){ el.value = shownWas; return; }
          if(Number(v) === shownWas) return;
          v = Math.max(0, Math.round(parseMoney(v) / rateNow()));
        }
        if(f === 'date' && !/^\d{4}-\d{2}$/.test(v)){ el.value = keyOf(ex); return; }
        if(f === 'name') v = String(v).trim() || ex.name;
        if(String(f === 'date' ? keyOf(ex) : ex[f]) === String(v)) return;
        const what = f === 'amount' ? 'amount' : f === 'date' ? 'month' : 'name';
        NLP.record(`${tr.name}, ${ex.name || 'cost'}: ${what} changed`, s => { const e2 = s.trips.find(x => x.id === tr.id).expenses.find(x => String(x.id) === exId); e2[f] = v; });
        return;
      }
      if(a === 'place'){ const pl = el.closest('[data-place]'); if(pl) editPlace(pl.dataset.place, el.dataset.f, el.value); }
    });
    host.addEventListener('keydown', e => {
      const st = S();
      if(e.key === 'Escape'){
        if(st.adding){ st.adding = null; e.nlDone = true; NLP.rerender(); return; }
      }
      if(e.key === 'Enter' && e.target.matches('.nlp-new input')){ e.preventDefault(); const go = host.querySelector('.nlp-new [data-act="d-save"],.nlp-new [data-act="p-save"]'); if(go) go.click(); }
    });
  }
  function saveDraftTrip(){
    const st = S(), d = st.draft, r = rateNow();
    const costs = d.costs.filter(c => parseMoney(c.amount) > 0 && /^\d{4}-\d{2}$/.test(c.month));
    if(!d.name.trim() || !costs.length){ st.draftTried = true; NLP.rerender(); return; }
    const id = genId();
    const trip = { id, name:d.name.trim(), country:d.country.trim(), spent:0, status:'planning', icon:'✈️',
      expenses:costs.map(c => ({ id:genId(), name:String(c.name || '').trim() || 'Cost', date:c.month, amount:Math.round(parseMoney(c.amount) / r) })) };
    st.adding = null; st.draft = null; st.chosen = id; st.open = null;
    NLP.record(`New trip: ${trip.name}`, s => { if(!Array.isArray(s.trips)) s.trips = []; s.trips.push(trip); });
  }
  // Places live outside the side panel's Undo list, so they carry their own
  // one-step Undo on the toast.
  function placesChanged(){ if(typeof invalidateSelectors === 'function') invalidateSelectors(); save(); }
  async function addPlaceNow(o){
    // The built-in living costs need a rate for the plan's own currency.
    if(o.cost == null && !hzHasRate('SEK') && !await hzFetchRateFor(baseCur())){ NLP.toast('What it costs there is not known now. Type it yourself, or try again when you are online.', 'warn'); return; }
    const st = S();
    const dflt = (typeof _cityDbDefaults === 'function' ? _cityDbDefaults(o.name, o.country || '') : null) || {};
    if(!Array.isArray(state.places)) state.places = [];
    const id = genId();
    state.places.push({ id, kind:'retirement', name:o.name, country:o.country || dflt.country || '', flag:dflt.flag || '🌍',
      costOfLiving:o.cost != null ? Math.round(o.cost) : (dflt.costOfLiving ?? cityCost(40000)), taxRate:dflt.taxRate ?? 15,
      climate:dflt.climate || 'Temperate', healthcare:dflt.healthcare || 'Good', infrastructure:dflt.infrastructure || 'Good',
      medianMonthlyIncome:dflt.medianMonthlyIncome || null, notes:'', lat:dflt.lat || 0, lng:dflt.lng || 0 });
    st.adding = null; st.pdraft = { name:'', country:'', cost:'' }; st.pdraftTried = false; st.chosen = id;
    placesChanged();
    NLP.toast(`${o.name} added`, '', { label:'Undo', fn:() => { state.places = state.places.filter(p => p.id !== id); if(String(S().chosen) === String(id)) S().chosen = null; placesChanged(); } });
  }
  function editPlace(id, f, val){
    const p = (state.places || []).find(x => String(x.id) === String(id)); if(!p) return;
    let v = val;
    if(f === 'costOfLiving'){
      const shownWas = Math.round((Number(p.costOfLiving) || 0) * rateNow());
      if(String(val).trim() === '' || !isFinite(Number(val)) || Number(val) === shownWas){ NLP.rerender(); return; }
      v = Math.max(0, Math.round(parseMoney(val) / rateNow()));
    }
    if(f === 'taxRate' && String(val).trim() === ''){ NLP.rerender(); return; }
    if(f === 'taxRate') v = Math.max(0, Math.min(80, Number(val) || 0));
    if(f === 'notes') v = String(val).trim();
    if(p[f] === v) return;
    const was = p[f]; p[f] = v; placesChanged();
    const what = f === 'costOfLiving' ? 'cost a month' : f === 'taxRate' ? 'local tax' : 'note';
    NLP.toast(`${p.name}: ${what} saved`, '', { label:'Undo', fn:() => { const q = (state.places || []).find(x => x.id === p.id); if(q){ q[f] = was; placesChanged(); } } });
  }
  function removePlace(id){
    const i = (state.places || []).findIndex(x => String(x.id) === String(id)); if(i < 0) return;
    const p = state.places[i], st = S();
    state.places.splice(i, 1); st.open = null; st.chosen = null; placesChanged();
    NLP.toast(`${p.name} removed`, '', { label:'Undo', fn:() => { state.places.splice(Math.min(i, state.places.length), 0, p); placesChanged(); } });
  }

  // ── Side panel: Overview ─────────────────────────────────────────────────
  function wayLabel(ex, to){ return `Move ${ex.name || 'the cost'} to ${monthLong(to)}`; }
  function overviewTrips(){
    const st = S(), ff = ffSummary(), tr = st.chosen != null ? tripById(st.chosen) : null;
    if(st.adding === 'trip') return { headline:'A new trip.', graphic:'<p class="nl-say">Save it, and Horizon says at once if the Fun Fund can pay for it.</p>', groups:[], button:null };
    if(!tr) return { headline:trips().length ? 'Choose a trip.' : 'No trips planned yet.', groups:[], button:{ label:'+ New trip', onclick:'NLPplans.newTrip()' } };
    const s = tripStatus(tr, ff), name = tr.name || 'This trip', C = NLFX.model().cause;
    if(s.key === 'nofit' && C && String(C.id) === String(tr.id)) return NLFX.panel();
    const budget = budgetOf(tr), paid = Number(tr.spent) || 0, list = costsOf(tr).map(e => [`${e.name || 'Cost'}, ${NLP.monthShort(keyOf(e))}`, e.amount]);
    const sum = NLP.receipt(list.concat(list.length > 1 ? [['Together', budget]] : []), list.length > 1);
    const open = { label:'Change its costs', onclick:`NLPplans.open('${js(tr.id)}')` };
    if(s.key === 'done') return { headline:`${H(name)} is done.`, graphic:`<p class="nl-say">Budget ${H(NLP.money(budget))}${paid ? `, really paid ${H(NLP.money(paid))}: ${paid > budget ? H(NLP.money(paid - budget)) + ' more' : paid < budget ? H(NLP.money(budget - paid)) + ' less' : 'just as planned'}` : ''}. Its costs are already in the months they fell.</p><div style="margin-top:12px">${sum}</div>`, groups:[],
      button:{ label:paid ? 'Change what you really paid' : 'Add what you really paid', onclick:`NLPplans.paid('${js(tr.id)}')` } };
    if(s.key !== 'nofit'){
      const n = s.fit.fitMessageArgs && s.fit.fitMessageArgs.n;
      return { headline:!(s.fit.budget > 0) ? `${H(name)} has no costs yet.` : `${H(name)} fits the Fun Fund.`, graphic:`${n && n !== '?' ? `<p class="nl-say">It takes about ${n} month${n > 1 ? 's' : ''} of what is left for fun.</p>` : ''}<div style="margin-top:12px">${sum}</div>`, groups:[], button:open };
    }
    const w = waysFor(tr), ex = w.cost, rows = [];
    if(ex && w.fits) rows.push({ text:H(wayLabel(ex, w.fits.to)), badge:{ text:'Fits', kind:'green' }, link:{ label:'Prepare this', onclick:"NLPplans.prepare('move')" } });
    if(ex && w.short) rows.push({ text:H(wayLabel(ex, w.short.to)), badge:{ text:'A little short', kind:'amber' } });
    if(ex && w.saveLess) rows.push({ text:H(`Keep the date, save less until ${monthLong(w.saveLess.until)}`), badge:{ text:'Saves less', kind:'amber' }, link:{ label:'Prepare this', onclick:"NLPplans.prepare('save')" } });
    if(!rows.length) rows.push({ text:'No later month in the next year makes it fit', badge:{ text:'Too big', kind:'ruby' }, why:'A smaller budget or fewer costs would help.' });
    return { headline:`${H(name)} doesn’t fit the Fun Fund.`, graphic:sum, groups:[{ title:'Ways to fix it', rows }],
      button:ex && (w.fits || w.saveLess) ? { label:'Prepare this change', onclick:`NLPplans.prepare('${w.fits ? 'move' : 'save'}')` } : open };
  }
  function overviewPlaces(){
    const st = S(), list = places();
    const p = st.chosen != null ? list.find(x => String(x.id) === String(st.chosen)) : null;
    const key = typeof state !== 'undefined' && state.aiKeys && state.aiKeys.claude;
    const ctx = typeof state !== 'undefined' && state.citizenship && state.homeBase;
    const ddButton = pl => {
      const dd = deepDiveOf(pl.id), label = short(`${dd ? 'Run a new deep dive on' : 'Deep dive on'} ${pl.name}`, 30);
      if(isRunning(pl.id)) return { label, disabledWhy:`A deep dive on ${pl.name} is running. It is saved when done.` };
      if(!key) return { label, disabledWhy:'Add your Claude key in Settings to run a deep dive.' };
      if(!ctx) return { label, disabledWhy:'Set your citizenship and home country in Settings first.' };
      return { label, onclick:`NLPplans.deepDive('${js(pl.id)}')` };
    };
    if(st.adding === 'place') return { headline:'A new place to compare.', graphic:'<p class="nl-say">Choose one, or type its name and what a month costs there.</p>', groups:[], button:null };
    if(!p) return { headline:list.length ? 'Choose a place.' : 'No places to retire yet.', groups:[], button:{ label:'+ Add a place', onclick:'NLPplans.addPlace()' } };
    const share = pct(Math.max(0, p.ratio)), best = list.slice().sort((a, b) => a.ratio - b.ratio)[0];
    const headline = p.netIncome > 0 ? `${H(p.name)} would take ${share}% of your retirement income.` : 'Your retirement income is not known yet.';
    const graphic = `<p class="nl-say">Up to 70% fits. This is after local tax, in today’s money.</p><div style="margin-top:12px">${NLP.receipt([['Your income there, after tax', p.netIncome], ['Living costs a month', -p.effCostOfLiving], ['Left over', p.netIncome - p.effCostOfLiving]], true)}</div>`;
    const dd = deepDiveOf(p.id), run = isRunning(p.id);
    const rows = [];
    if(run) rows.push({ text:'Deep dive running <span class="nl-dots" aria-hidden="true"><i></i><i></i><i></i></span>', badge:{ text:'Running', kind:'steel' }, why:'It is saved to your reports when done.' });
    else if(dd) rows.push({ text:`Deep dive saved, ${H(new Date(dd.date).toLocaleDateString('en-GB', { day:'numeric', month:'short' }))}`, badge:{ text:'Deep dive', kind:'green' }, link:{ label:'Read it', onclick:`NBK.openReport('${js(String(dd.id))}')` } });
    else rows.push({ text:'Estimate only, no deep dive yet', badge:{ text:'Estimate', kind:'grey' }, link:{ label:'What a deep dive covers', onclick:`NLP.ask('${js(`What would a deep dive on ${p.name} cover?`)}')` } });
    { const b = ddButton(p); if(!run) rows.push({ text:dd ? 'Look again' : 'A deep dive checks tax, care, visas and prices', why:b.disabledWhy || '', link:b.onclick ? { label:b.label, onclick:b.onclick } : { label:'Change its cost, tax or note', onclick:`NLPplans.open('${js(p.id)}')` } }); }
    return { headline, graphic, groups:[{ title:'How sure is this', rows }], button:{ label:'Retire here in a trial', onclick:`NLC.place('${js(p.id)}')` },
      links:[{ label:`Compare ${short(p.name, 14)} with ${best && best.id !== p.id ? short(best.name, 14) : 'the others'}`, short:'Compare', onclick:`NLP.ask('${js(`Compare retiring in ${p.name} with ${best && best.id !== p.id ? best.name : 'my other places'}.`)}')` }] };
  }
  const short = (s, n) => { s = String(s || ''); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; };

  // ── Actions called from the side panel and the head row ─────────────────
  let pollT = null;
  const poll = () => { clearInterval(pollT); pollT = setInterval(() => { const any = retirePlaces().some(p => isRunning(p.id)); if(NLP.isOn() && state.activePanel === PANEL) NLP.rerender(); if(!any) clearInterval(pollT); }, 2000); };
  window.NLPplans = {
    // The one trip check, shared with Today, so the two pages never disagree.
    statusOf(tr){ try { return tripStatus(tr); } catch(_){ return { key:'' }; } },
    choose(id){ const st = S(); st.chosen = id; NLP.rerender(); const row = document.querySelector(`#panel-${PANEL} [data-nl-row="${CSS.escape(String(id))}"]`); if(row) row.scrollIntoView({ block:'nearest' }); },
    open(id){ const st = S(); st.chosen = id; st.open = String(st.open) === String(id) ? null : id; NLP.rerender(); const row = document.querySelector(`#panel-${PANEL} [data-nl-row="${CSS.escape(String(id))}"]`); if(row) row.scrollIntoView({ block:'nearest' }); },
    newTrip(){ const st = S(); if(state.activePanel !== PANEL || st.tab !== 'trips') NLP.view(PANEL, 'trips');
      if(st.adding === 'trip'){ st.adding = null; NLP.rerender(); return; }
      st.adding = 'trip'; st.draftTried = false; st.chosen = null; st.open = null;
      if(!st.draft) st.draft = { name:'', country:'', costs:[{ name:'Flights', month:addMonths(curKey(), 1), amount:'' }, { name:'Hotel & on-trip', month:addMonths(curKey(), 2), amount:'' }] };
      NLP.rerender(); setTimeout(() => { const i = document.getElementById('nlp-dname'); if(i) i.focus(); }, 0); },
    addPlace(){ const st = S(); if(state.activePanel !== PANEL || st.tab !== 'places') NLP.view(PANEL, 'places');
      if(st.adding === 'place'){ st.adding = null; NLP.rerender(); return; }
      st.adding = 'place'; st.pdraftTried = false; st.chosen = null; st.open = null; if(!st.pdraft) st.pdraft = { name:'', country:'', cost:'' };
      NLP.rerender(); setTimeout(() => { const i = document.getElementById('nlp-pdname'); if(i){ i.focus(); i.scrollIntoView({ block:'nearest' }); } }, 90); },
    paid(id){ const st = S(); if(String(st.open) !== String(id)) NLPplans.open(id); setTimeout(() => { const i = document.getElementById('nlp-paid-' + id); if(i){ i.focus(); i.select(); } }, 60); },
    prepare(kind){
      const st = S(), tr = tripById(st.chosen); if(!tr) return;
      const w = waysFor(tr); let r;
      if(kind === 'move' && w.cost && w.fits){
        r = NLP.propose(`Move the ${tr.name} ${w.cost.name || 'cost'} to ${monthLong(w.fits.to)}, so the Fun Fund stays above zero.`,
          [{ kind:'set_trip_cost', trip:tr.name, cost:w.cost.name, to_month:w.fits.to, why:`The first month after ${monthLong(keyOf(w.cost))} where the Fun Fund never goes below zero.` }]);
      } else if(kind === 'save' && w.saveLess){
        r = NLP.propose(`Keep the ${tr.name} dates and save less until ${monthLong(w.saveLess.until)}, so the Fun Fund stays above zero.`,
          w.saveLess.plan.map(p => ({ kind:'set_savings', where:'month', month:p.month, amount:p.amount, why:`So the ${tr.name} costs fit without moving them.` })));
      }
      if(r && r.error) NLP.toast('Couldn’t prepare it: ' + r.error, 'warn');
      else if(r) NLP.rerender();
    },
    deepDive(id){
      const p = retirePlaces().find(x => String(x.id) === String(id)); if(!p || typeof window.runLocAnalysis !== 'function') return;
      window.runLocAnalysis(p.id, deepDiveOf(p.id) ? { force:true } : undefined);
      NLP.rerender(); poll();
    },
  };

  NLP.register({
    panel:PANEL, section:'plans', label:'Trips and places',
    render,
    overview(){ return NLP.tabOf(PANEL, 'trips') === 'places' ? overviewPlaces() : overviewTrips(); },
  });

  // ── Styles (new look only; scoped to this page or the side panel) ───────
  NLP.css('nl-plans-css', `
#panel-nl-plans .nlp-tbl td .sub .nl-was { margin-right:4px; }
#panel-nl-plans .nl-pct { display:flex; align-items:center; justify-content:flex-end; gap:10px; } #panel-nl-plans .nl-pct > span { flex:0 1 160px; min-width:40px; height:8px; border-radius:4px; background:#EDEDF1; overflow:hidden; } #panel-nl-plans .nl-pct i { display:block; height:100%; background:#6F86BF; } #panel-nl-plans .nl-pct i.tight { background:#E0A63C; } #panel-nl-plans .nl-pct i.no { background:#C2453B; }
#panel-nl-plans .nlp-tbl tr.nlp-isopen td { border-bottom-color:transparent; }
#panel-nl-plans .nlp-tbl tr.nlp-openrow td { background:#FAFAFB; padding-top:4px; padding-bottom:12px; }
#panel-nl-plans .nlp-tbl tr.nlp-new td { background:var(--nl-surface); }
#panel-nl-plans .nlp-editor { max-width:720px; }
#panel-nl-plans .nlp-erow { display:grid; grid-template-columns:120px minmax(0,1fr); gap:12px; align-items:baseline; padding:8px 0; border-bottom:1px solid var(--nl-line); min-width:0; }
#panel-nl-plans .nlp-erow.top { align-items:start; }
#panel-nl-plans .nlp-erow > .lb { color:var(--nl-detail); font-size:13.5px; padding-top:2px; }
#panel-nl-plans .nlp-erow.need > .lb::after { content:' · needed'; color:#8A5A0A; }
#panel-nl-plans .nlp-editor input[type=text], #panel-nl-plans .nlp-editor input[type=month] { border:0; border-bottom:1px solid transparent; background:transparent; font:500 14px var(--nl-sans); color:var(--nl-ink); padding:2px 0; width:100%; min-width:0; outline:0; }
#panel-nl-plans .nlp-editor input:focus { border-bottom-color:var(--nl-accent); }
#panel-nl-plans .nlp-editor input::placeholder { color:var(--nl-detail); font-weight:400; }
#panel-nl-plans .nlp-costs { display:flex; flex-direction:column; min-width:0; }
#panel-nl-plans .nlp-cost { display:grid; grid-template-columns:minmax(0,1fr) 150px 150px 60px; gap:12px; align-items:baseline; padding:3px 0; min-width:0; }
#panel-nl-plans .nlp-cost .nl-link { justify-self:end; }
#panel-nl-plans .nlp-amt { display:inline-flex; align-items:baseline; gap:5px; white-space:nowrap; }
#panel-nl-plans .nlp-amt i { font-style:normal; color:var(--nl-detail); font-size:13px; }
#panel-nl-plans .nlp-amt .nl-num-in { width:110px; font:500 14px var(--nl-sans); font-variant-numeric:tabular-nums; }
#panel-nl-plans .nl-acts .nl-gp[aria-expanded="true"] { background:var(--nl-chosen); color:var(--nl-accent); }
#panel-nl-plans .nlp-ro { font-weight:500; }
#panel-nl-plans .nlp-ro em { font-style:normal; font-weight:400; color:var(--nl-detail); font-size:13px; margin-left:6px; }
#panel-nl-plans .nlp-none { margin:0; color:var(--nl-detail); }
#panel-nl-plans .nlp-pills, #panel-nl-plans .nlp-quick { display:flex; gap:8px; flex-wrap:wrap; }
#panel-nl-plans .nlp-eacts { display:flex; gap:16px; align-items:center; padding-top:10px; flex-wrap:wrap; }
#panel-nl-plans .nlp-sp { flex:1; }
@media (max-width:1240px){ #panel-nl-plans .nlp-cost { grid-template-columns:minmax(0,1fr) 140px 130px 56px; } #panel-nl-plans .nlp-amt .nl-num-in { width:90px; } }
`);
})();
