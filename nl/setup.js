/* ══ NEW LOOK (L+S) · Setup by chat, and Settings ═══════════════════════════
   Two pages:
   · nl-setup    — "Set up Horizon": open fields filled by typing or by the
                   assistant (fill_setup puts DRAFTS here; nothing is saved
                   until the person presses "Save and start").
   · nl-settings — "Settings": currency, money mode, language, growth
                   numbers, Claude key, sync status and backups.
   In the new look the classic welcome wizard (#welcome-modal) and the
   mandatory citizenship pop-up (#onboarding-modal) are replaced by the
   Setup page. With the new look off, everything behaves exactly as before.
   Design rules: docs/LS-DESIGN.md.                                        */
(function(){
  'use strict';
  if(!window.NLP || typeof state === 'undefined') return;
  const H = NLP.h;
  const SETUP = 'nl-setup', SETTINGS = 'nl-settings';
  const prof = () => (state.profile && typeof state.profile === 'object') ? state.profile : (state.profile = { salary:0, maritalStatus:'', householdIncome:0, goals:'' });
  const words = () => (state.nlSetupWords && typeof state.nlSetupWords === 'object') ? state.nlSetupWords : {};
  const curRate = () => (typeof rate === 'function' ? rate() : 1) || 1;
  const sumIncome = () => (state.baseIncome || []).reduce((s, l) => s + (Number(l && l.amount) || 0), 0);
  const onboardOK = () => !!(state.citizenship && state.homeBase);
  const country = code => (code && typeof countryInfo === 'function') ? countryInfo(code) : null;
  const countryName = code => { const c = country(code); return c ? c.name : (code || ''); };
  const MARITAL = [['single','Single'],['partnered','Partner'],['married','Married'],['divorced','Divorced'],['widowed','Widowed']];
  const maritalLabel = v => (MARITAL.find(m => m[0] === v) || [,''])[1];

  // ══ SETUP: drafts ═══════════════════════════════════════════════════════
  // ui.draft[field] = { value, words? }  — never saved until "Save and start".
  const sui = () => { const u = NLP.ui(SETUP); if(!u.draft) u.draft = {}; return u; };
  const D = () => sui().draft;
  const SAVED = {
    name:      () => state.userName || '',
    citizenship: () => state.citizenship || '',
    homeBase:  () => state.homeBase || '',
    marital:   () => prof().maritalStatus || '',
    people:    () => state.raHouseholdSize == null ? null : Number(state.raHouseholdSize),
    age:       () => state.birthDate || '',      // date of birth, YYYY-MM-DD
    partnerName:  () => (state.partner && state.partner.name) || '',
    partnerBirth: () => (state.partner && state.partner.birthDate) || '',
    retire:    () => Number(state.retirementAge) || null,
    income:    () => null,               // the plan's income lines are shown, not edited here
    goals:     () => prof().goals || '',
  };
  const val = f => (D()[f] ? D()[f].value : SAVED[f]());
  function setDraft(f, v, w){
    const same = (v === '' || v == null) ? (SAVED[f]() === '' || SAVED[f]() == null) : String(v) === String(SAVED[f]() == null ? '' : SAVED[f]());
    if(same && !w) delete D()[f];
    else D()[f] = { value:v, words:w || null };
  }
  const draftCount = () => Object.keys(D()).length;
  // Ages: from the date of birth when there is one, else the age Horizon already has.
  const ageFrom = v => (typeof hzAgeFromDate === 'function' ? hzAgeFromDate(v) : null);
  const curAge = () => val('age') ? ageFrom(val('age')) : (Number(state.currentAge) || null);
  const today = () => { const n = new Date(); return n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0'); };
  // Children: drafted as one list, saved with "Save and start".
  const savedKids = () => ({ has:state.hasChildren === true ? true : state.hasChildren === false ? false : null, list:(Array.isArray(state.children) ? state.children : []).map(c => ({ id:c.id, name:c.name || '', year:c.birthYear || '' })) });
  const kids = () => D().kids ? D().kids.value : savedKids();
  function setKids(k){
    const sig = x => JSON.stringify([x.has, x.has ? x.list.map(c => [String(c.name || '').trim(), Number(c.year) || 0]) : []]);
    if(sig(k) === sig(savedKids())) delete D().kids; else D().kids = { value:k, words:null };
  }
  const couple = () => ['partnered','married'].includes(val('marital')) || val('people') === 2 || !!val('partnerName') || !!val('partnerBirth');
  window.nlSetupKidsHas = function(v){ const k = kids(); setKids({ has:k.has === v ? null : v, list:v && !k.list.length ? [{ id:'new' + Date.now().toString(36), name:'', year:'' }] : k.list }); NLP.renderPage(SETUP); };
  window.nlSetupKidAdd = function(){ const k = kids(), l = k.list.slice(); l.push({ id:'new' + Date.now().toString(36), name:'', year:'' }); setKids({ has:true, list:l }); NLP.renderPage(SETUP); setTimeout(() => document.getElementById('nls-kid-name-' + (l.length - 1))?.focus(), 30); };
  window.nlSetupKidRemove = function(i){ const k = kids(), l = k.list.slice(); l.splice(i, 1); setKids({ has:l.length ? true : k.has, list:l }); NLP.renderPage(SETUP); };
  // Income lines: edited right here as a draft list, saved with "Save and start".
  const savedIncome = () => (state.baseIncome || []).map(l => ({ id:l.id, name:l.name || '', amount:Number(l.amount) || 0, type:l.type || 'fixed' }));
  const incomeLines = () => D().incomeLines ? D().incomeLines.value : savedIncome();
  const incomeTotal = () => incomeLines().reduce((s, l) => s + (Number(l.amount) || 0), 0);
  function setIncomeLines(lines){
    const same = JSON.stringify(lines.map(l => [l.name, Math.round(l.amount)])) === JSON.stringify(savedIncome().map(l => [l.name, Math.round(l.amount)]));
    if(same) delete D().incomeLines; else D().incomeLines = { value:lines, words:null };
  }
  window.nlSetupIncAdd = function(){ const l = incomeLines().slice(); l.push({ id:'new' + Date.now().toString(36), name:'', amount:0, type:'fixed' }); setIncomeLines(l); NLP.renderPage(SETUP); setTimeout(() => document.getElementById('nls-inc-name-' + (l.length - 1))?.focus(), 30); };
  window.nlSetupIncRemove = function(i){ const l = incomeLines().slice(); l.splice(i, 1); setIncomeLines(l); NLP.renderPage(SETUP); };

  // The rows of the Setup page. req = needed before the plan makes sense.
  const ROWS = [
    { key:'name',      label:'Your name',   req:false, filled:() => !!String(val('name')).trim() },
    { key:'citizenship', label:'Citizenship', req:true, block:true, filled:() => !!val('citizenship') },
    { key:'homeBase',  label:'Home base',   req:true, block:true, filled:() => !!val('homeBase') },
    { key:'household', label:'Household',   req:false, filled:() => !!val('marital') || val('people') != null },
    { key:'age',       label:'Your date of birth', req:true, filled:() => !!val('age') || !!Number(state.currentAge) },
    { key:'partner',   label:'Your partner', req:false, hidden:() => !couple(), filled:() => !!val('partnerBirth') },
    { key:'children',  label:'Children',     req:false, filled:() => kids().has !== null },
    { key:'retire',    label:'Retire at',   req:true,  filled:() => !!val('retire') },
    { key:'income',    label:'Income',      req:true,  filled:() => incomeTotal() > 0 || !!D().income },
    { key:'goals',     label:'Goals',       req:false, filled:() => !!String(val('goals')).trim() },
  ];
  const rows = () => ROWS.filter(r => !r.hidden || !r.hidden());
  const stateOf = r => r.filled() ? 'filled' : (r.req ? 'needed' : 'optional');
  const drafted = r => r.key === 'household' ? (D().marital || D().people) : r.key === 'income' ? (D().income || D().incomeLines) : r.key === 'partner' ? (D().partnerName || D().partnerBirth) : r.key === 'children' ? D().kids : D()[r.key];
  function ageProblem(){
    const a = curAge(), r = Number(val('retire'));
    if(val('age') && a == null) return 'Check your date of birth.';
    if(!a || a < 18 || a > 99) return 'Your date of birth should make you between 18 and 99.';
    const pb = val('partnerBirth'), pa = pb ? ageFrom(pb) : null;
    if(pb && (pa == null || pa < 16 || pa > 110)) return 'Check your partner’s date of birth.';
    const bad = kids().has ? kids().list.find(c => c.year !== '' && c.year != null && !(Number(c.year) >= 1900 && Number(c.year) <= new Date().getFullYear() + 1)) : null;
    if(bad) return 'A child’s birth year should be a year like 2015.';
    if(!r || r <= a || r > 100) return 'Retire at should be above your age, and 100 at most.';
    return '';
  }
  function saveBlock(){
    const miss = [];
    if(!val('citizenship')) miss.push('citizenship');
    if(!val('homeBase')) miss.push('home base');
    if(miss.length) return 'Choose your ' + miss.join(' and ') + ' first.';
    const ap = ageProblem(); if(ap) return ap;
    if(onboardOK() && state.welcomeComplete && !draftCount()) return 'Nothing changed yet.';
    return '';
  }
  const firstRun = () => !onboardOK() || !state.welcomeComplete;

  // Money at retirement, from the app's own projection, with the drafts tried out.
  function projection(){
    const d = D();
    try {
      return NLP.whatIf(st => {
        if(d.age) st.currentAge = ageFrom(d.age.value) || st.currentAge;
        if(d.retire) st.retirementAge = Number(d.retire.value) || st.retirementAge;
        if(d.incomeLines) st.baseIncome = d.incomeLines.value.map(l => ({ id:l.id, name:l.name || 'Income', amount:Number(l.amount) || 0, type:l.type || 'fixed' }));
        else if(d.income && sumIncome() <= 0) st.baseIncome = [{ id:'nl-draft', name:'Income', amount:Number(d.income.value) || 0, type:'fixed' }];
      }, () => {
        // Start at what the accounts hold today (as Today does), then each
        // year-end: year 0 ends in December, the retirement year ends this month.
        const cur = Number(state.currentAge) || 0, ytr = Math.max(0, (Number(state.retirementAge) || 0) - cur);
        const now = (typeof getInvestmentAssets === 'function' ? getInvestmentAssets() : []).reduce((s, a) => s + (Number(a.balance) || 0), 0);
        const out = [{ age:cur, v:now }];
        getProjection().forEach((r, y) => {
          const age = y === ytr ? cur + ytr : cur + y + (12 - CM) / 12;
          if(age > out[out.length - 1].age) out.push({ age, v:(state.displayMode === 'nominal' ? r.total : r.realTotal) || 0 });
        });
        return out;
      });
    } catch(err){ return []; }
  }
  function chartTitle(pts){
    if(!pts || pts.length < 2) return 'Your money at retirement shows once your ages are set.';
    const last = pts[pts.length - 1];
    return `Your money at ${last.age}: about ${NLP.moneyShort(last.v)}`;
  }
  function drawProjection(w, h){
    const pts = projection();
    if(pts.length < 2) return `<div class="nl-empty"><p>Set a retirement age above your age to see this.</p></div>`;
    const mx = Math.max(1, ...pts.map(p => p.v)), mn = Math.min(0, ...pts.map(p => p.v));
    const yt = NLP.ticks(mn, mx, 3, v => NLP.moneyShort(v));
    const a0 = pts[0].age, a1 = pts[pts.length - 1].age, span = a1 - a0;
    const step = span > 30 ? 10 : span > 12 ? 5 : span > 5 ? 2 : 1;
    const xt = [[a0, String(a0)]]; for(let a = Math.ceil((a0 + 1) / step) * step; a < a1; a += step) if(a - a0 >= step / 2 && a1 - a >= step / 2) xt.push([a, String(a)]); xt.push([a1, String(a1)]);
    return NLP.chart({ w, h, x:[a0, a1], y:[yt.min, yt.max], yt:yt.ticks, xt, pad:{ l:58, r:20, t:22 }, label:chartTitle(pts),
      hover:{ n:pts.length, x:i => pts[i].age, title:i => `Age ${Math.round(pts[i].age)}`, rows:i => [{ name:'Your money', value:NLP.money(pts[i].v), color:'#087363' }], y:i => [{ v:pts[i].v, color:'#087363' }] },
      draw:k => {
      const xy = pts.map(p => [p.age, p.v]), f = xy[0], l = xy[xy.length - 1];
      return `<path d="${k.area(xy, Math.max(yt.min, 0))}" fill="#087363" fill-opacity=".10"/><path d="${k.line(xy)}" fill="none" stroke="#087363" stroke-width="2.2"/>`
        + `<circle cx="${k.sx(f[0])}" cy="${k.sy(f[1])}" r="3.5" fill="#1D1D1F"/><circle cx="${k.sx(l[0])}" cy="${k.sy(l[1])}" r="4" fill="#087363"/>`
        + `<text class="lab" x="${k.sx(f[0]) + 8}" y="${k.sy(f[1]) - 8}">Now, ${H(NLP.moneyShort(f[1]))}</text>`
        + `<text class="lab" x="${k.sx(l[0]) - 6}" y="${Math.max(14, k.sy(l[1]) - 9)}" text-anchor="end">${H(NLP.moneyShort(l[1]))} at ${l[0]}</text>`;
    } });
  }

  // ── Setup: the open fields ──
  function sub(r){
    const d = r.key === 'household' ? (D().marital || D().people) : D()[r.key];
    const w = d && d.words ? d.words : (!d && words()[r.key]) || '';
    let out = w ? NLP.quote(w) : '';
    if(!r.filled() && r.req && !w) out = `<span class="nls-hint">${H(r.block ? 'Needed before you can start.' : 'Needed for your plan.')}</span>`;
    return out ? `<div class="nls-sub">${out}</div>` : '';
  }
  function badge(r){
    if(drafted(r)) return NLP.badge('Not saved', 'steel');
    const s = stateOf(r);
    if(s === 'needed') return NLP.badge('Needed', 'amber');
    if(s === 'optional') return NLP.badge('Optional', 'grey');
    return '';
  }
  function countryOptions(sel){
    const list = typeof countryList === 'function' ? countryList() : [];
    return `<option value="">Choose a country</option>` + list.map(c => `<option value="${H(c.code)}"${c.code === sel ? ' selected' : ''}>${H(c.flag ? c.flag + ' ' : '')}${H(c.name)}</option>`).join('');
  }
  function fieldHtml(r){
    const k = r.key; let v = '';
    if(k === 'name') v = `<input type="text" id="nls-name" data-f="name" data-nl-keep="no" autocomplete="given-name" placeholder="What should Horizon call you?" value="${H(val('name'))}">`;
    else if(k === 'citizenship') v = `<select id="nls-citizenship" data-f="citizenship" data-nl-keep="no" class="${val('citizenship') ? '' : 'empty'}">${countryOptions(val('citizenship'))}</select>`;
    else if(k === 'homeBase') v = `<select id="nls-homeBase" data-f="homeBase" data-nl-keep="no" class="${val('homeBase') ? '' : 'empty'}">${countryOptions(val('homeBase'))}</select>`;
    else if(k === 'household'){
      const m = val('marital'), p = val('people');
      v = `<div class="nls-pills"><span class="nl-seg" role="group" aria-label="Relationship">${MARITAL.map(x => `<button type="button" data-pick="marital" data-v="${x[0]}" aria-pressed="${m === x[0]}">${x[1]}</button>`).join('')}</span>`
        + `<span class="nl-seg" role="group" aria-label="People at home">${[[1,'Just me'],[2,'Two of us']].map(x => `<button type="button" data-pick="people" data-v="${x[0]}" aria-pressed="${p === x[0]}">${x[1]}</button>`).join('')}</span></div>`;
    }
    else if(k === 'age'){
      const a = curAge();
      v = `<span class="nls-num"><input type="date" class="nls-date" id="nls-age" data-f="age" data-nl-keep="no" min="1900-01-01" max="${today()}" value="${H(val('age') || '')}" aria-label="Your date of birth"> <span>${a ? `${a} years old` : ''}</span></span>`
        + (!val('age') && Number(state.currentAge) ? `<div class="nls-det">Horizon has your age as ${H(state.currentAge)}. Add your date of birth so it is exact and moves on by itself on your birthday.</div>` : '');
    }
    else if(k === 'partner'){
      const pa = val('partnerBirth') ? ageFrom(val('partnerBirth')) : null;
      v = `<div class="nls-pair"><input type="text" id="nls-partner" data-f="partnerName" data-nl-keep="no" placeholder="Their name" value="${H(val('partnerName'))}" aria-label="Your partner’s name">`
        + `<span class="nls-num"><input type="date" class="nls-date" id="nls-partner-birth" data-f="partnerBirth" data-nl-keep="no" min="1900-01-01" max="${today()}" value="${H(val('partnerBirth') || '')}" aria-label="Your partner’s date of birth"> <span>${pa != null ? `${pa} years old` : 'date of birth'}</span></span></div>`
        + `<div class="nls-det">Used when you ask what happens if one of you dies, and for your partner’s own retirement.</div>`;
    }
    else if(k === 'children'){
      const kk = kids(), y0 = new Date().getFullYear();
      v = `<div class="nls-pills"><span class="nl-seg" role="group" aria-label="Children"><button type="button" onclick="nlSetupKidsHas(false)" aria-pressed="${kk.has === false}">No children</button><button type="button" onclick="nlSetupKidsHas(true)" aria-pressed="${kk.has === true}">Yes, we have children</button></span></div>`;
      if(kk.has) v += kk.list.map((c, i) => `<div class="nls-inc"><input type="text" class="nls-inc-name" id="nls-kid-name-${i}" data-kid="name" data-i="${i}" data-nl-keep="no" value="${H(c.name)}" placeholder="Name" aria-label="Child ${i + 1} name"><span class="nls-num"><input type="text" inputmode="numeric" maxlength="4" class="nls-year" id="nls-kid-year-${i}" data-kid="year" data-i="${i}" data-nl-keep="no" min="1900" max="${y0 + 1}" step="1" placeholder="${y0 - 10}" value="${H(c.year || '')}" aria-label="Child ${i + 1} birth year"> <span>${Number(c.year) >= 1900 ? `born ${H(c.year)}, about ${Math.max(0, y0 - Number(c.year))}` : 'birth year'}</span></span>${NLP.link('Remove', `nlSetupKidRemove(${i})`)}</div>`).join('')
        + `<div class="nls-det">${NLP.link('+ Add a child', 'nlSetupKidAdd()')} · Horizon shows the year each one turns 18 on your life wall, and the assistant takes them into account.</div>`;
    }
    else if(k === 'retire') v = `<span class="nls-num"><input type="number" class="nl-num-in" id="nls-retire" data-f="retire" data-nl-keep="no" min="19" max="100" step="1" value="${H(val('retire') || '')}"> <span>years old</span></span>`;
    else if(k === 'income'){
      const lines = incomeLines(), cur = H(typeof sym === 'function' ? sym() : '');
      const d = D().income;
      v = lines.map((l, i) => `<div class="nls-inc"><input type="text" class="nls-inc-name" id="nls-inc-name-${i}" data-inc="name" data-i="${i}" data-nl-keep="no" value="${H(l.name)}" placeholder="Who or what, e.g. Salary" aria-label="Income ${i + 1} name"><span class="nls-num"><input type="number" class="nl-num-in" id="nls-inc-amt-${i}" data-inc="amt" data-i="${i}" data-nl-keep="no" min="0" step="100" placeholder="0" value="${l.amount ? H(Math.round(l.amount * curRate())) : ''}" aria-label="Income ${i + 1} a month"> <span>${cur} a month</span></span>${NLP.link('Remove', `nlSetupIncRemove(${i})`)}</div>`).join('')
        + `<div class="nls-det">${lines.length ? `In all <span class="nls-inc-total">${H(NLP.money(incomeTotal()))}</span> a month · ` : ''}${NLP.link(lines.length ? '+ Add income' : '+ Add your income', 'nlSetupIncAdd()')}</div>`
        + (d && !D().incomeLines ? `<div class="nls-det">You said ${H(NLP.money(d.value))} a month in all.</div>` : '');
    }
    else if(k === 'goals') v = `<textarea id="nls-goals" data-f="goals" data-nl-keep="no" rows="2" placeholder="A house, a long trip, retiring early…">${H(val('goals'))}</textarea>`;
    return `<div class="nl-field nls-row" id="nls-row-${k}" data-state="${stateOf(r)}"><label class="lb"${['name','citizenship','homeBase','age','retire','goals','income','partner'].includes(k) ? ` for="nls-${k}"` : ''}>${H(r.label)}</label><div class="v">${v}${sub(r)}${k === 'income' ? `<div class="nls-det">Your everyday income. Changes for one month or a future year go in ${NLP.link('Money plan', "NLP.go('nl-money')")}.</div>` : ''}</div><div class="a">${badge(r)}</div></div>`;
  }

  function renderSetup(host){
    const st = sui(), tab = NLP.tabOf(SETUP, 'all');
    const all = rows();
    const by = { filled:[], needed:[], optional:[] }; all.forEach(r => by[stateOf(r)].push(r));
    const shown = tab === 'all' ? all : by[tab] || all;
    const pts = projection();
    host.innerHTML = `<div class="nl-wrap nls">${NLP.head({ title:'Set up Horizon', panel:SETUP, tabs:[
        { key:'all', label:'All', count:all.length, on:tab === 'all' },
        { key:'filled', label:'Filled', count:by.filled.length, on:tab === 'filled' },
        { key:'needed', label:'Needed', count:by.needed.length, on:tab === 'needed' },
        { key:'optional', label:'Optional', count:by.optional.length, on:tab === 'optional' } ] })}
      <div class="nls-fields">${shown.length ? shown.map(fieldHtml).join('') : NLP.empty(tab === 'needed' ? 'Nothing is needed. You can start.' : 'Nothing here.')}</div>
      ${ageProblem() ? `<p class="nls-hint nls-age-why">${H(ageProblem())}</p>` : ''}
      <section class="nl-cc nls-chart"><h2 class="nl-ct" id="nls-chart-title">${H(chartTitle(pts))}</h2><p class="nl-cs">From your answers, in ${state.displayMode === 'nominal' ? 'future' : 'today’s'} money. It redraws as you fill them in.</p>${NLP.chartBox(drawProjection, 170, 'Money until retirement')}</section>
    </div>`;
    wireSetup(host);
    st.drawn = true;
  }
  let liveT = null;
  function live(host){
    clearTimeout(liveT);
    liveT = setTimeout(() => {
      NLP.mountCharts(host);
      const t = document.getElementById('nls-chart-title'); if(t) t.textContent = chartTitle(projection());
      NLP.refreshPanel();
    }, 120);
  }
  function wireSetup(host){
    host.querySelectorAll('[data-inc]').forEach(el => {
      const i = Number(el.dataset.i), which = el.dataset.inc;
      const update = () => {
        const l = incomeLines().map(x => Object.assign({}, x));
        if(!l[i]) return;
        if(which === 'name') l[i].name = el.value; else l[i].amount = el.value === '' ? 0 : Math.max(0, Number(el.value) / curRate());
        setIncomeLines(l);
      };
      // No full redraw while typing: it would drop the box the person is moving into.
      const refresh = () => { update(); const t = host.querySelector('.nls-inc-total'); if(t) t.textContent = NLP.money(incomeTotal()); live(host); NLP.refreshPanel(); };
      el.addEventListener('input', refresh);
      el.addEventListener('change', refresh);
    });
    host.querySelectorAll('[data-kid]').forEach(el => {
      const i = Number(el.dataset.i), which = el.dataset.kid;
      const update = () => { const k = kids(), l = k.list.map(x => Object.assign({}, x)); if(!l[i]) return; if(which === 'name') l[i].name = el.value; else { const y = String(el.value).replace(/\D/g, '').slice(0, 4); l[i].year = y === '' ? '' : Number(y); } setKids({ has:true, list:l }); NLP.refreshPanel(); };
      // No full redraw: it would drop the box the person is moving into. Only the small age note changes.
      const note = () => { if(which !== 'year') return; const t = el.parentElement && el.parentElement.querySelector('span'); const y = Number(String(el.value).replace(/\D/g, '')); if(t) t.textContent = y >= 1900 ? `born ${y}, about ${Math.max(0, new Date().getFullYear() - y)}` : 'birth year'; };
      el.addEventListener('input', () => { update(); note(); });
      el.addEventListener('change', () => { update(); note(); });
    });
    host.querySelectorAll('[data-f]').forEach(el => {
      const f = el.dataset.f;
      const read = () => {
        let v = el.value;
        if(f === 'retire') v = v === '' ? '' : Math.round(Number(v));
        if(f === 'income') v = v === '' ? '' : Math.max(0, Number(v) / curRate());
        return v;
      };
      if(el.tagName === 'SELECT'){
        el.addEventListener('change', () => { setDraft(f, el.value); NLP.renderPage(SETUP); });
        return;
      }
      el.addEventListener('input', () => { setDraft(f, read()); live(host); });
      // Redraw once the cursor has moved on (Tab), so it lands in the next box instead of being dropped.
      el.addEventListener('change', () => { setDraft(f, read()); setTimeout(() => NLP.renderPage(SETUP), 0); });
    });
    host.querySelectorAll('[data-pick]').forEach(b => b.addEventListener('click', () => {
      const f = b.dataset.pick, v = f === 'people' ? Number(b.dataset.v) : b.dataset.v;
      setDraft(f, val(f) === v ? (f === 'people' ? null : '') : v);
      if(f === 'people' && D().people && D().people.value == null && SAVED.people() == null) delete D().people;
      NLP.renderPage(SETUP);
    }));
  }

  // ── Save and start ──
  function saveSetup(){
    const why = saveBlock(); if(why){ NLP.toast(why, 'warn'); return; }
    const d = D(), keepKeys = ['userName','citizenship','homeBase','profile','raHouseholdSize','currentAge','birthDate','birthYear','partner','hasChildren','children','retirementAge','baseIncome','welcomeComplete','nlSetupWords'];
    const before = {}; keepKeys.forEach(k => { before[k] = state[k] === undefined ? undefined : JSON.parse(JSON.stringify(state[k])); });
    const w = Object.assign({}, words());
    const wk = f => (f === 'marital' || f === 'people') ? 'household' : f;
    const put = (f, fn) => { if(!d[f]) return; fn(d[f].value); };
    Object.keys(d).forEach(f => { if(d[f].words) w[wk(f)] = d[f].words; });
    Object.keys(d).forEach(f => { if(!d[f].words && !Object.keys(d).some(g => wk(g) === wk(f) && d[g].words)) delete w[wk(f)]; });
    put('name', v => { state.userName = String(v || '').trim(); });
    put('citizenship', v => { state.citizenship = v; });
    put('homeBase', v => { state.homeBase = v; });
    put('marital', v => { prof().maritalStatus = v || ''; });
    put('people', v => { state.raHouseholdSize = v == null ? null : Number(v); });
    put('age', v => { const a = ageFrom(v); if(a == null) return; state.birthDate = v; state.birthYear = +String(v).slice(0, 4); state.currentAge = Math.max(18, Math.min(99, a)); });
    const partner = () => (state.partner && typeof state.partner === 'object') ? state.partner : (state.partner = {});
    put('partnerName', v => { partner().name = String(v || '').trim(); });
    put('partnerBirth', v => { if(!v) delete partner().birthDate; else if(ageFrom(v) != null) partner().birthDate = v; });
    put('kids', v => {
      state.hasChildren = v.has;
      state.children = v.has ? v.list.filter(c => String(c.name || '').trim() || Number(c.year) >= 1900).map(c => ({ id:/^new/.test(String(c.id)) || !c.id ? (typeof genId === 'function' ? genId() : 'c' + Date.now() + Math.random()) : c.id, name:String(c.name || '').trim(), birthYear:Number(c.year) >= 1900 ? Number(c.year) : null })) : [];
      if(v.has && !state.children.length) state.hasChildren = null;
    });
    put('retire', v => { state.retirementAge = Number(v); });
    put('goals', v => { prof().goals = String(v || ''); });
    put('incomeLines', v => {
      state.baseIncome = v.filter(l => String(l.name || '').trim() || Number(l.amount)).map(l => ({ id:/^new/.test(String(l.id)) || !l.id ? (typeof genId === 'function' ? genId() : 'i' + Date.now()) : l.id, name:String(l.name || '').trim() || 'Income', amount:Math.round(Number(l.amount) || 0), type:l.type || 'fixed' }));
    });
    if(!d.incomeLines) put('income', v => {
      const amt = Math.round(Number(v) || 0); if(!amt) return;
      if(sumIncome() <= 0) state.baseIncome = [{ id:typeof genId === 'function' ? genId() : 'i' + Date.now(), name:'Income', amount:amt, type:'fixed' }];
      else prof().householdIncome = amt;
    });
    state.nlSetupWords = w;
    state.welcomeComplete = true;
    if(typeof clampRetirementInputs === 'function') clampRetirementInputs();
    if(typeof invalidateSelectors === 'function') invalidateSelectors();
    const first = !before.citizenship || !before.homeBase || !before.welcomeComplete;
    sui().draft = {}; NLP.ui(SETUP).tab = 'all';
    save();
    if(typeof hideOnboardingBlock === 'function') hideOnboardingBlock();
    if(typeof renderAll === 'function') try { renderAll(); } catch(_){}
    NLP.toast(first ? 'Setup saved. Welcome to Horizon.' : 'Setup saved', '', { label:'Undo', fn:() => {
      keepKeys.forEach(k => { if(before[k] === undefined) delete state[k]; else state[k] = before[k]; });
      if(typeof invalidateSelectors === 'function') invalidateSelectors();
      save(); NLP.toast('Setup undone');
      if(!onboardOK() && NLP.isOn()) nav(SETUP);
    } });
    NLP.go('nl-today');
  }
  function skipSetup(){
    sui().draft = {};
    if(!state.welcomeComplete){ state.welcomeComplete = true; save(); }
    NLP.go('nl-today');
  }
  function focusField(k){
    const ui = sui(); if(NLP.tabOf(SETUP, 'all') !== 'all'){ ui.tab = 'all'; NLP.renderPage(SETUP); }
    const row = document.getElementById('nls-row-' + k); if(!row) return;
    row.scrollIntoView({ block:'center', behavior:'smooth' });
    const i = row.querySelector('input,select,textarea,button'); if(i) setTimeout(() => i.focus({ preventScroll:true }), 250);
  }

  function setupOverview(){
    const needed = rows().filter(r => stateOf(r) === 'needed'), nd = draftCount();
    const step = (ok, need) => ok ? 'ok' : (need ? 'on' : '');
    const about = ROWS.filter(r => ['citizenship','homeBase','age','retire'].includes(r.key)).every(r => r.filled());
    const money = ROWS.find(r => r.key === 'income').filled(), goals = ROWS.find(r => r.key === 'goals').filled();
    const graphic = `<div class="nl-counts nls-steps"><div class="${step(about, true)}">About you</div><div class="${step(money, true)}">Money in</div><div class="${step(goals, false)}">Goals</div></div>`;
    let headline;
    if(val('citizenship') && val('homeBase')) headline = firstRun() || nd ? 'Almost done. Check the lines on the left, then start.' : 'Your setup is saved. Change any line on the left.';
    else headline = 'Tell Horizon about yourself.';
    const groups = [];
    if(needed.length) groups.push({ title:'Still needed', rows:needed.map(r => ({ text:H(r.label), badge:{ text:'Needed', kind:'amber' }, why:H(r.block ? 'Horizon can’t start without it.' : 'Your plan’s numbers depend on it.'), link:{ label:'Fill in ' + r.label.toLowerCase(), onclick:`nlSetupFocus('${r.key}')` } })) });
    if(nd){
      const ks = rows().filter(r => drafted(r)), n = ks.length;
      groups.push({ title:'Not saved yet', rows:[{ text:`${n} line${n > 1 ? 's' : ''} filled in, not saved`, badge:{ text:'Not saved', kind:'steel' }, why:H(ks.map(r => r.label).join(', ')) + '. Saved when you press ' + H(firstRun() ? 'Save and start' : 'Save changes') + '.' }] });
    }
    groups.push({ title:'Talk instead', rows:[{ text:'Tell Horizon in your own words. It asks one question at a time and fills the lines for you.', link:{ label:'Start talking', onclick:"NLP.ask('Help me set up Horizon. Ask me one question at a time.')" } }] });
    const block = saveBlock();
    const label = firstRun() ? 'Save and start' : 'Save changes';
    const links = [];
    if(onboardOK() && (firstRun() || nd)) links.push({ label:firstRun() ? 'Skip for now' : 'Leave without saving', short:firstRun() ? 'Skip' : 'Leave', onclick:'nlSetupSkip()' });
    links.push({ label:'Settings', short:'Settings', onclick:"NLP.go('nl-settings')" });
    const button = (!firstRun() && !nd) ? null : block ? { label, disabledWhy:block } : { label, onclick:'nlSetupSave()' };
    return { headline, graphic, groups, button, links };
  }
  window.nlSetupSave = saveSetup;
  window.nlSetupSkip = skipSetup;
  window.nlSetupFocus = focusField;

  NLP.register({ panel:SETUP, section:'setup', label:'Set up', render:renderSetup, overview:setupOverview });

  // ── The assistant fills drafts ──
  function findCountry(s){
    const list = typeof countryList === 'function' ? countryList() : [];
    const q = String(s || '').trim(); if(!q) return null;
    const up = q.toUpperCase();
    const alias = { UK:'GB', 'UNITED KINGDOM':'GB', BRITAIN:'GB', ENGLAND:'GB', USA:'US', AMERICA:'US', 'UNITED STATES':'US', SVERIGE:'SE', SWEDISH:'SE', KENYAN:'KE', BRITISH:'GB', AMERICAN:'US' };
    if(alias[up]) return list.find(c => c.code === alias[up]) || null;
    let c = list.find(x => x.code === up) || list.find(x => x.name.toUpperCase() === up);
    if(c) return c;
    const hits = list.filter(x => up.includes(x.name.toUpperCase())).sort((a, b) => b.name.length - a.name.length);
    if(hits.length) return hits[0];
    return list.find(x => x.name.toUpperCase().startsWith(up.slice(0, Math.max(4, up.length - 2)))) || null;
  }
  NLP.addTool({
    def:{ name:'fill_setup',
      description:'On the Set up Horizon page: put one DRAFT value into a setup line. Nothing is saved; the person checks the lines and presses "Save and start". Call once per line you learned. Pass the person\'s own short words in `words` so the page can quote them.',
      input_schema:{ type:'object', properties:{
        field:{ type:'string', enum:['name','citizenship','home_base','relationship','people_at_home','date_of_birth','partner_name','partner_date_of_birth','children','retire_at','income','goals'] },
        value:{ type:'string', description:'name: what to call them. citizenship / home_base: a country name or ISO code. relationship: single, partnered, married, divorced or widowed. people_at_home: 1 or 2. date_of_birth / partner_date_of_birth: a full date, YYYY-MM-DD (ask for the date if they give only an age). partner_name: their partner first name. children: "none", or each child as name and birth year separated by commas, e.g. "Ada 2015, Leo 2019". retire_at: whole years. income: total money coming in each month after tax for the household, as a plain number in the currency the person uses in Horizon. goals: a short plain sentence.' },
        words:{ type:'string', description:'The person\'s own words this came from, short, e.g. "I\'m Swedish".' }
      }, required:['field','value'], additionalProperties:false } },
    label:i => 'Filling in ' + String(i && i.field || 'a line').replace(/_/g, ' '),
    run(input){
      if(state.activePanel !== SETUP) return { error:'The Set up Horizon page is not open. Tell the person they can open it from Settings › About you.' };
      const f = String(input.field || ''), raw = String(input.value == null ? '' : input.value).trim(), w = input.words ? String(input.words).slice(0, 160) : null;
      let field, v, shown;
      if(f === 'name'){ field = 'name'; v = raw.slice(0, 60); shown = v; }
      else if(f === 'citizenship' || f === 'home_base'){
        const c = findCountry(raw); if(!c) return { error:'No country matches "' + raw + '". Ask which country they mean.' };
        field = f === 'citizenship' ? 'citizenship' : 'homeBase'; v = c.code; shown = c.name;
      }
      else if(f === 'relationship'){
        const m = raw.toLowerCase(); const hit = MARITAL.find(x => m.startsWith(x[0].slice(0, 5)) || m.includes(x[0])) || (/(partner|together|cohabit|sambo|girlfriend|boyfriend)/.test(m) ? ['partnered'] : null);
        if(!hit) return { error:'Use one of: single, partnered, married, divorced, widowed.' };
        field = 'marital'; v = hit[0]; shown = maritalLabel(v);
      }
      else if(f === 'people_at_home'){ const n = Math.round(Number(raw)); if(!(n >= 1)) return { error:'Give 1 or 2.' }; field = 'people'; v = Math.min(2, n); shown = v === 1 ? 'Just me' : 'Two of us'; }
      else if(f === 'date_of_birth' || f === 'partner_date_of_birth' || f === 'age'){
        const d = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : '';
        if(!d || ageFrom(d) == null) return { error:'Give the full date of birth as YYYY-MM-DD. If they gave only an age, ask for their date of birth.' };
        field = f === 'partner_date_of_birth' ? 'partnerBirth' : 'age'; v = d; shown = `${d} (${ageFrom(d)} years old)`;
      }
      else if(f === 'partner_name'){ field = 'partnerName'; v = raw.slice(0, 60); shown = v; }
      else if(f === 'children'){
        if(/^(none|no|0|nej|inga)\b/i.test(raw)){ setKids({ has:false, list:[] }); NLP.renderPage(SETUP); return { ok:true, field:f, shown:'No children', saved:false, note:'Draft only. Nothing is saved until the person presses Save and start.' }; }
        const list = raw.split(/[,;]| and | och /).map(x => x.trim()).filter(Boolean).map((x, i) => { const y = (/(19|20)\d{2}/.exec(x) || [])[0]; return { id:'new' + Date.now().toString(36) + i, name:x.replace(/\(?(19|20)\d{2}\)?/, '').replace(/\bborn\b|\bfödd\b/gi, '').trim(), year:y ? Number(y) : '' }; });
        if(!list.length) return { error:'Give each child as name and birth year, e.g. "Ada 2015, Leo 2019", or "none".' };
        setKids({ has:true, list }); NLP.renderPage(SETUP);
        return { ok:true, field:f, shown:list.map(c => c.name + (c.year ? ' (' + c.year + ')' : '')).join(', '), saved:false, note:'Draft only. Nothing is saved until the person presses Save and start.' + (list.some(c => !c.year) ? ' Ask for the birth year of any child without one.' : '') };
      }
      else if(f === 'retire_at'){
        const n = Math.round(Number(String(raw).replace(/[^\d.]/g, ''))); if(!(n >= 18 && n <= 100)) return { error:'Give whole years between 18 and 100.' };
        field = 'retire'; v = n; shown = n;
      }
      else if(f === 'income'){
        const n = /\d/.test(String(raw)) ? parseMoney(raw) : NaN; if(!(n > 0)) return { error:'Give the monthly amount as a plain number.' };
        field = 'income'; v = n / curRate(); shown = NLP.money(v) + ' a month';
      }
      else if(f === 'goals'){ field = 'goals'; v = raw.slice(0, 600); shown = v; }
      else return { error:'Unknown field.' };
      setDraft(field, v, w);
      if(!D()[field]) D()[field] = { value:v, words:w };
      NLP.renderPage(SETUP);
      const still = rows().filter(r => stateOf(r) === 'needed').map(r => r.label);
      return { ok:true, field:f, shown:String(shown), saved:false, still_needed:still, note:'Draft only. Nothing is saved until the person presses Save and start.' };
    }
  });
  // Dynamic instructions: read each time a message is sent.
  NLP.addSystem({ toString(){
    let s = `

## Settings the assistant can suggest
You can suggest a change to these settings with suggest_setting: currency, money shown as today's or future money, language, growth before retiring, inflation, growth after retiring, life expectancy. It never changes anything: the person sees it marked Suggested on the Settings page and presses "Use it". Say so.`;
    if(typeof state === 'undefined' || state.activePanel !== SETUP) return s;
    const filled = rows().filter(r => r.filled()).map(r => r.label), needed = rows().filter(r => stateOf(r) === 'needed').map(r => r.label), opt = rows().filter(r => stateOf(r) === 'optional').map(r => r.label);
    return s + `

## The person is on the "Set up Horizon" page
Help them set up Horizon by chatting. Ask friendly, short questions ONE AT A TIME (where they live, their citizenship, who is at home, their date of birth (and their partner's name and date of birth if they have one), whether they have children and their birth years, when they'd like to retire, roughly what comes in each month, and anything they are saving towards).
Each time you learn something, call fill_setup for that line, with their own short words in "words". Citizenship and home base are required. Then ask the next question.
fill_setup only puts DRAFTS on the page. Nothing is saved until the person presses "Save and start". Never say anything is saved.
Lines filled now: ${filled.join(', ') || 'none'}. Still needed: ${needed.join(', ') || 'none'}. Optional and empty: ${opt.join(', ') || 'none'}.
Amounts the person says are in ${state.currency || 'SEK'}.`;
  } });

  // ══ SETTINGS ════════════════════════════════════════════════════════════
  const tui = () => { const u = NLP.ui(SETTINGS); if(!u.sug) u.sug = {}; return u; };
  const SET = {
    currency: { label:'Currency', get:() => state.currency || 'SEK', show:v => v },
    displayMode: { label:'Show money as', get:() => state.displayMode || 'real', show:v => v === 'nominal' ? 'Future money' : 'Today’s money' },
    lang: { label:'Language', get:() => state.lang || 'en', show:v => v === 'sv' ? 'Svenska' : 'English' },
    growthRate: { label:'Growth', num:true, unit:'% a year', min:0, max:30, step:0.1, get:() => Number(state.growthRate), show:v => v + '% a year', det:'How fast your savings grow before you retire. Used for every projection.' },
    inflationRate: { label:'Inflation', num:true, unit:'% a year', min:0, max:30, step:0.1, get:() => Number(state.inflationRate), show:v => v + '% a year', det:'How fast prices rise. Today’s money takes this out.' },
    retirementPostGrowth: { label:'Growth after retiring', num:true, unit:'% a year', min:0, max:30, step:0.1, get:() => Number(state.retirementPostGrowth ?? 4), show:v => v + '% a year', det:'Usually lower: money is kept safer once you live on it.' },
    lifeExp: { label:'Plan until age', num:true, unit:'years old', min:50, max:120, step:1, get:() => Number(state.lifeExp || 90), show:v => 'Age ' + v, det:'Your life expectancy. The plan makes your money last this long.' },
  };
  function applySetting(key, v){
    const before = SET[key].get();
    if(String(before) === String(v)) return;
    const restore = () => applySetting(key, before);
    if(key === 'currency'){ if(typeof applyCurrency === 'function') applyCurrency(v); else { state.currency = v; save(); } setTimeout(() => NLP.rerender(), 30); }
    else if(key === 'displayMode'){ if(typeof applyDisplayMode === 'function') applyDisplayMode(v); else { state.displayMode = v; save(); } }
    else if(key === 'lang'){ if(typeof setLang === 'function') setLang(v); else { state.lang = v; save(); } }
    else {
      state[key] = Number(v);
      if(typeof clampRetirementInputs === 'function') clampRetirementInputs();
      if(typeof invalidateSelectors === 'function') invalidateSelectors();
      save();
    }
    delete tui().sug[key];
    NLP.toast(SET[key].label + ' set to ' + SET[key].show(SET[key].get()), '', { label:'Undo', fn:restore });
  }
  window.nlSettingSet = applySetting;
  window.nlSettingUse = function(key){ const s = tui().sug[key]; if(s) applySetting(key, s.value); NLP.rerender(); };
  window.nlSettingDrop = function(key){ delete tui().sug[key]; NLP.rerender(); };
  window.nlSettingsUseAll = function(){ Object.keys(tui().sug).forEach(k => applySetting(k, tui().sug[k].value)); NLP.rerender(); };

  function sugLine(key){
    const s = tui().sug[key]; if(!s) return '';
    return `<div class="nls-sug">${NLP.badge('Suggested', 'amber')} <span class="nl-was">${H(SET[key].show(SET[key].get()))}</span><b>${H(SET[key].show(s.value))}</b>${s.why ? ` <span class="nls-det">${H(s.why)}</span>` : ''}<span class="nls-sug-acts">${NLP.link('Use it', `nlSettingUse('${key}')`)}${NLP.link('Drop', `nlSettingDrop('${key}')`)}</span></div>`;
  }
  const seg = (key, opts) => `<span class="nl-seg" role="group" aria-label="${H(SET[key].label)}">${opts.map(o => `<button type="button" aria-pressed="${SET[key].get() === o[0]}" onclick="nlSettingSet('${key}','${o[0]}')">${H(o[1])}</button>`).join('')}</span>`;
  const row = (id, label, valueHtml, act, cls) => `<div class="nl-field nls-row${cls ? ' ' + cls : ''}" id="nlst-row-${id}"><span class="lb">${H(label)}</span><div class="v">${valueHtml}</div><div class="a">${act || ''}</div></div>`;
  const det = t => `<div class="nls-det">${t}</div>`;
  function aboutSummary(){
    const p = prof(), bits = [];
    if(state.userName) bits.push(H(state.userName));
    if(state.citizenship) bits.push(H(countryName(state.citizenship)) + ' citizen');
    if(state.homeBase) bits.push('lives in ' + H(countryName(state.homeBase)));
    if(p.maritalStatus) bits.push(H(maritalLabel(p.maritalStatus)));
    if(state.currentAge) bits.push('age ' + H(state.currentAge));
    if(state.partner && (state.partner.name || state.partner.birthDate)) bits.push('partner ' + H(state.partner.name || '') + (window.hzAgeFromDate && hzAgeFromDate(state.partner.birthDate) != null ? ' (' + hzAgeFromDate(state.partner.birthDate) + ')' : ''));
    if(state.hasChildren === false) bits.push('no children'); else if(Array.isArray(state.children) && state.children.length) bits.push(state.children.length === 1 ? '1 child' : state.children.length + ' children');
    return bits.join(' · ');
  }
  const keyOk = () => !!(state.aiKeys && state.aiKeys.claude);
  function syncInfo(){
    const s = state.sync || {};
    const on = typeof syncConfigured === 'function' ? syncConfigured() : !!(s.enabled && s.url);
    const ago = iso => { const t = Date.parse(iso || ''); if(!t) return ''; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' minute' + (m > 1 ? 's' : '') + ' ago' : m < 1440 ? Math.round(m / 60) + ' hour' + (m >= 90 ? 's' : '') + ' ago' : new Date(t).toLocaleDateString('en-GB', { day:'numeric', month:'short' }); };
    if(!on) return { on:false, text:'Off', detail:'Your data stays on this device only.' };
    const parts = [s.autoSync === false ? 'On, by hand' : 'On'];
    return { on:true, err:s.lastError, text:parts.join('') + (s.email ? ' · ' + s.email : ''), detail:s.lastError ? 'Last try failed: ' + s.lastError : (s.lastSyncAt ? 'Last synced ' + ago(s.lastSyncAt) : 'Not synced yet') };
  }
  // ── Automatic backups (kept by index.html in IndexedDB) ──────────────
  // The list is read asynchronously; it is cached for a few seconds and the
  // page redraws once it arrives.
  let autoCache = null, autoAt = 0, autoLoading = false;
  function autoList(){
    if(!autoLoading && typeof window.nlAutoList === 'function' && (!autoCache || Date.now() - autoAt > 5000)){
      autoLoading = true;
      window.nlAutoList().then(l => { autoCache = l || []; }).catch(() => { autoCache = autoCache || []; }).finally(() => {
        autoAt = Date.now(); autoLoading = false;
        if(state.activePanel === SETTINGS && NLP.tabOf(SETTINGS, 'general') === 'sync') NLP.rerender();
      });
    }
    return autoCache;
  }
  const autoInfo = () => (typeof window.nlAutoInfo === 'function' ? window.nlAutoInfo() : { off:false, lastFile:null });
  const dayDate = iso => { const d = new Date(iso || ''); return isNaN(d) ? '' : d; };
  const copyWhen = iso => { const d = dayDate(iso); if(!d) return ''; const today = new Date(), y = new Date(Date.now() - 864e5);
    const t = d.toLocaleTimeString('en-GB', { hour:'2-digit', minute:'2-digit' });
    if(d.toDateString() === today.toDateString()) return 'Today, ' + t;
    if(d.toDateString() === y.toDateString()) return 'Yesterday, ' + t;
    return d.toLocaleDateString('en-GB', { day:'numeric', month:'short', ...(d.getFullYear() !== today.getFullYear() ? { year:'numeric' } : {}) }) + ', ' + t; };
  const mb = n => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
  const fileDue = () => { const lf = Date.parse(autoInfo().lastFile || ''); return !lf || Date.now() - lf > 30 * 864e5; };
  const KIND = { daily:['Daily', 'green'], monthly:['Monthly', 'steel'], first:['Before the new look', 'grey'], before:['Before going back', 'amber'] };
  function copiesTable(list){
    if(list == null) return `<p class="nls-copies-h">Copies on this device</p><p class="nls-det">Looking for copies…</p>`;
    if(!list.length) return `<p class="nls-copies-h">Copies on this device</p>` + NLP.empty('No copies yet. The first one is kept a few seconds after Horizon opens.');
    const rows = list.map((c, i) => { const k = KIND[c.kind] || KIND.daily;
      const sub = c.kind === 'first' ? 'Kept for good' : c.reason ? H(c.reason) : '';
      return `<tr data-nl-row="copy-${H(c.id)}"><td class="mk">${i + 1}</td><td><span class="nm">${H(copyWhen(c.at))}</span>${sub ? `<span class="sub">${sub}</span>` : ''}</td><td>${NLP.badge(k[0], k[1])}</td><td class="r">${H(mb(c.size))}</td><td class="r"><span class="nls-copy-acts">${NLP.link('Go back to this', `nlAutoAskRestore('${H(c.id)}')`)}${NLP.link('Download', `nlAutoDownload('${H(c.id)}')`)}</span></td></tr>`; }).join('');
    return `<p class="nls-copies-h">Copies on this device</p><div class="nl-tbl-wrap"><table class="nl-tbl nls-copies"><thead><tr><th></th><th>Copy</th><th>Kind</th><th class="r">Size</th><th class="r"></th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }
  function syncOverview(){
    const list = autoList() || [], ai = autoInfo();
    const autos = list.filter(c => c.kind !== 'first');
    const today = autos.find(c => dayDate(c.at) && dayDate(c.at).toDateString() === new Date().toDateString());
    const headline = ai.off ? 'Automatic backups are off on this device.'
      : today ? `Horizon backed up your data today at ${dayDate(today.at).toLocaleTimeString('en-GB', { hour:'2-digit', minute:'2-digit' })}.`
      : 'Horizon keeps today’s copy a few seconds after it opens.';
    const days = [...Array(14)].map((_, i) => { const d = new Date(Date.now() - (13 - i) * 864e5).toDateString(); return autos.some(c => dayDate(c.at) && dayDate(c.at).toDateString() === d); });
    const n = days.filter(Boolean).length;
    const graphic = `<div class="nls-days" aria-label="Last 14 days, ${n} with a copy">${days.map(x => `<i class="${x ? 'on' : ''}"></i>`).join('')}</div><div class="nlp-small nls-days-t">${n} of the last 14 days have a copy. Days you didn’t open Horizon have none.</div>`;
    const groups = [];
    if(fileDue()) groups.push({ title:'Needs you', rows:[{ text:ai.lastFile ? 'No file saved in the last month' : 'No copy saved as a file yet', badge:{ text:'Due', kind:'amber' }, why:'If this browser is cleared, the copies here go too.', link:{ label:'Download a copy', onclick:"exportSlice('all')" } }] });
    groups.push({ title:'Going back', rows:[{ text:'Choose a copy in the table, then press it again', badge:{ text:'How', kind:'grey' }, why:'Horizon keeps a copy of today first.' }] });
    if(ai.off) groups.push({ title:'Automatic backups', rows:[{ text:'Off on this device', badge:{ text:'Off', kind:'grey' }, link:{ label:'Turn on', onclick:'nlAutoSetOff(false)' } }] });
    return { headline, graphic, groups, button:{ label:'Download a copy now', onclick:"exportSlice('all')" }, links:[] };
  }
  NLP.css('nl-backups-css', `
.nls-days { display:grid; grid-template-columns:repeat(14,minmax(0,1fr)); gap:4px; margin:4px 0 2px; }
.nls-days i { height:14px; border-radius:3px; background:var(--nl-pill, #EDEDF0); }
.nls-days i.on { background:var(--nl-accent); }
.nls-days-t { margin-top:4px; }
#panel-nl-settings .nls-copies-h { font:600 17px/1.3 var(--nl-serif); margin:22px 0 6px; }
#panel-nl-settings .nls-copies .nm { display:block; font-weight:500; }
#panel-nl-settings .nls-copies .sub { display:block; color:var(--nl-detail); font-size:13px; }
#panel-nl-settings .nls-copy-acts { display:inline-flex; gap:12px; justify-content:flex-end; }
/* The links show on the chosen row only (space kept so nothing jumps). */
#panel-nl-settings .nls-copies tbody tr:not(.on) .nls-copy-acts { visibility:hidden; }
`);

  // ── Exchange rates: the app fetches them; nothing changes until the person approves ──
  const FXC = () => (typeof FX_CURRENCIES !== 'undefined' ? FX_CURRENCIES : ['USD','EUR','KES']);
  const fxShow = (c, v) => { const s = typeof sym === 'function' ? sym(c) : c; const n = Number(v); return `${H(s)}${n >= 10 ? n.toFixed(2) : n.toFixed(n >= 1 ? 3 : 4)}`; };
  const fxDate = iso => { const d = new Date(iso || ''); return isNaN(d) ? '' : d.toLocaleDateString('en-GB', { day:'numeric', month:'short', year:'numeric' }); };
  function ratesRow(){
    const cur = state.exchangeRates || {}, pend = state.pendingRates, list = FXC();
    let v = `<div class="nls-val">1 kr = ${list.map(c => fxShow(c, cur[c])).join(' · ')}</div>`;
    v += det(state.ratesUpdatedAt ? `Updated ${H(fxDate(state.ratesUpdatedAt))}${state.ratesSource && state.ratesSource !== 'manual' ? ' from ' + H(state.ratesSource) : ''}.` : 'Set by hand; never updated from the market.');
    if(pend){
      const chg = c => { const a = Number(cur[c]), b = Number(pend[c]); if(!a || !b) return ''; const p = (b - a) / a * 100; return ` <span class="nls-det" style="display:inline">(${p >= 0 ? '+' : '−'}${Math.abs(p).toFixed(1)}%)</span>`; };
      v += `<div class="nls-val nls-fx-new">Today: 1 kr = ${list.filter(c => pend[c]).map(c => fxShow(c, pend[c]) + chg(c)).join(' · ')}</div>`;
      v += det(`Fetched ${H(fxDate(state.pendingRatesAt))}. Nothing changes until you use them.`);
    }
    const act = pend ? `<span class="nls-acts">${NLP.link('Use these rates', 'nlRatesUse()')}${NLP.link('Not now', 'nlRatesSkip()')}</span>` : NLP.link('Check today’s rates', 'nlRatesFetch()');
    return row('rates', 'Exchange rates', v, pend ? NLP.badge('New rates', 'amber') + act : act);
  }
  window.nlRatesFetch = async function(){
    if(typeof fetchLatestRates !== 'function') return;
    NLP.toast('Checking today’s exchange rates…');
    const r = await fetchLatestRates({ silent:true });
    if(!r || !r.ok) NLP.toast('Today’s rates couldn’t be fetched' + (r && r.error ? ': ' + r.error : '') + '. Your current rates stay.', 'warn');
    else NLP.toast('Today’s rates are ready. Nothing changes until you use them.');
    if(state.activePanel === SETTINGS) NLP.renderPage(SETTINGS); else NLP.refreshPanel();
  };
  window.nlRatesUse = function(){
    if(!state.pendingRates || typeof applyPendingRates !== 'function') return;
    const before = JSON.parse(JSON.stringify({ r:state.exchangeRates, at:state.ratesUpdatedAt, src:state.ratesSource, p:state.pendingRates, pat:state.pendingRatesAt, psrc:state.pendingRatesSource }));
    applyPendingRates();
    NLP.toast('Today’s exchange rates are in use', '', { label:'Undo', fn:() => {
      state.exchangeRates = before.r; state.ratesUpdatedAt = before.at; state.ratesSource = before.src;
      state.pendingRates = before.p; state.pendingRatesAt = before.pat; state.pendingRatesSource = before.psrc;
      if(typeof invalidateSelectors === 'function') invalidateSelectors(); save(); if(typeof renderAll === 'function') renderAll(); } });
    if(state.activePanel === SETTINGS) NLP.renderPage(SETTINGS);
  };
  window.nlRatesSkip = function(){ if(typeof dismissPendingRates === 'function') dismissPendingRates(); if(state.activePanel === SETTINGS) NLP.renderPage(SETTINGS); };

  // ── Cloud Sync, right here (sign-in uses the app's own Supabase code) ──
  function syncRows(si){
    const s = state.sync || {};
    if(!si.on){
      let h = row('sync', 'Sync', `<div class="nls-val">Off</div>` + det('Your data stays on this device. Sync shares it across your devices through your own Supabase project.'), NLP.badge('Off', 'grey'));
      h += row('syncurl', 'Project address', `<input type="text" id="nlst-sync-url" data-nl-keep="no" autocomplete="off" spellcheck="false" placeholder="https://your-project.supabase.co" value="${H(s.url || '')}">`);
      h += row('synckey', 'Project key', `<input type="password" id="nlst-sync-key" data-nl-keep="no" autocomplete="off" spellcheck="false" placeholder="The anon public key" value="${H(s.anonKey || '')}">` + det('From Supabase: Project settings, then API.'), NLP.link('Connect and sign in', 'nlSyncConnect()'));
      return h;
    }
    const auto = s.autoSync !== false;
    let h = row('sync', 'Sync', `<div class="nls-val">${H(si.text)}</div>` + det(H(si.detail)), si.err ? NLP.badge('Problem', 'ruby') : NLP.badge('On', 'green'));
    h += row('syncnow', 'Sync now', `<div class="nls-val">${auto ? 'Automatic' : 'By hand'}</div>` + det(auto ? 'Changes are sent and fetched on their own.' : 'Nothing is sent until you press Sync now.'),
      `<span class="nls-acts">${NLP.link('Sync now', 'nlSyncNow()')}${NLP.link(auto ? 'Turn automatic off' : 'Turn automatic on', `syncToggleAuto(${!auto});NLP.renderPage('${SETTINGS}')`)}</span>`);
    h += row('syncacct', 'Account', `<div class="nls-val">${H(s.email || 'Signed out')}</div>` + det('Use the same account on every device.'),
      `<span class="nls-acts">${NLP.link('Sign out', 'syncSignOut()')}${NLP.link('Disconnect this device', 'syncDisconnect()')}</span>`);
    return h;
  }
  window.nlSyncConnect = function(){
    const u = document.getElementById('nlst-sync-url'), k = document.getElementById('nlst-sync-key');
    if(!state.sync) return;
    state.sync.url = (u && u.value || '').trim(); state.sync.anonKey = (k && k.value || '').trim();
    if(!state.sync.url || !state.sync.anonKey){ NLP.toast('Add the project address and key first.', 'warn'); return; }
    if(!/^https:\/\//i.test(state.sync.url)){ NLP.toast('The project address should start with https://', 'warn'); return; }
    if(typeof syncConnect === 'function') syncConnect().then(() => { if(state.activePanel === SETTINGS) NLP.renderPage(SETTINGS); });
  };
  window.nlSyncNow = async function(){
    if(typeof syncNow !== 'function') return;
    NLP.toast('Syncing…');
    const r = await syncNow();
    NLP.toast(r && r.ok ? 'Synced' : 'Sync didn’t finish' + (r && r.error ? ': ' + r.error : ''), r && r.ok ? '' : 'warn');
    if(state.activePanel === SETTINGS) NLP.renderPage(SETTINGS);
  };

  function renderSettings(host){
    const tab = NLP.tabOf(SETTINGS, 'general'), sg = tui().sug;
    const sugN = k => Object.keys(sg).filter(x => k.includes(x)).length;
    const GEN = ['currency','displayMode','lang','inflationRate','retirementPostGrowth','lifeExp'];
    let body = '';
    if(tab === 'general'){
      const curOpts = Object.keys(typeof CURRENCY_SYMBOLS !== 'undefined' ? CURRENCY_SYMBOLS : { SEK:1 }).map(c => [c, c]);
      body += row('currency', 'Currency', seg('currency', curOpts) + sugLine('currency'));
      body += ratesRow();
      body += row('displayMode', 'Show money as', seg('displayMode', [['real','Today’s money'],['nominal','Future money']]) + det(state.displayMode === 'nominal' ? 'Future money shows the amounts as they will be on the day.' : `Today’s money takes out ${H(Number(state.inflationRate) || 0)}% inflation a year.`) + sugLine('displayMode'));
      body += row('lang', 'Language', seg('lang', [['en','English'],['sv','Svenska']]) + det('Some words stay in English for now.') + sugLine('lang'));
      // Reminders on Today › Needs you: which are on, and turning any back on.
      const offR = Object.keys((state.nlReminders && state.nlReminders.off) || {}).filter(k => state.nlReminders.off[k]);
      const RN = (NLP.today && NLP.today.remNames) || {};
      body += row('reminders', 'Reminders', `<div class="nls-val">${offR.length ? `${7 - offR.length} of 7 on` : 'All 7 on'}</div>` + det(offR.length ? 'Off: ' + offR.map(k => H(RN[k] || k)).join(', ') : 'Shown on Today › Needs you only when something is due.'),
        offR.map(k => NLP.link('Turn on ' + (RN[k] || k).toLowerCase(), `NLP.today.remOn('${k}')`)).join(' '));
      if(window.NLXE){ const on = NLXE.on();
        body += row('explain', 'Explain my changes', `<span class="nl-seg" role="group" aria-label="Explain my changes"><button type="button" aria-pressed="${on}" onclick="NLXE.set(true)">On</button><button type="button" aria-pressed="${!on}" onclick="NLXE.set(false)">Off</button></span>` + det('After you save a change, the side panel says what it means for the next 12 months, your savings, your pension and your retirement spending.')); }
      const ab = aboutSummary();
      body += row('about', 'About you', `<div class="nls-val">${ab || '<span class="nls-hint">Not set up yet</span>'}</div>` + det(Object.keys(words()).length ? 'From your setup chat' : 'From your setup'), `${!onboardOK() ? NLP.badge('Needed', 'amber') + ' ' : ''}${NLP.link(onboardOK() ? 'Change in Setup' : 'Finish setup', "NLP.go('nl-setup')")}`);
      // Savings growth lives on Future → Accounts (the Savings row).
      ['inflationRate','retirementPostGrowth','lifeExp'].forEach(k => {
        const s = SET[k];
        body += row(k, s.label, `<span class="nls-num"><input type="number" class="nl-num-in" id="nlst-${k}" data-k="${k}" data-nl-keep="no" min="${s.min}" max="${s.max}" step="${s.step}" value="${H(s.get())}"> <span>${H(s.unit)}</span></span>` + det(H(s.det)) + sugLine(k));
      });
    } else if(tab === 'assistant'){
      body += row('key', 'Claude key', `<input type="password" id="nlst-key" data-nl-keep="no" autocomplete="off" spellcheck="false" placeholder="sk-ant-…" value="${H((state.aiKeys && state.aiKeys.claude) || '')}">` + det('Your own key. It stays on this device and is never put in backups or synced.'), keyOk() ? NLP.badge('Key added', 'green') : NLP.badge('Needed', 'amber'), keyOk() ? '' : 'need');
      if(window.NLD) body += row('misses', 'Words Horizon didn’t understand', NLD.missesHtml(), NLD.missesActs());
      body += row('can', 'What it can do', `<div class="nls-val">Prepares changes; you decide</div>` + det('It suggests, you press Apply. ' + NLP.link('How the assistant works', 'nlShowHow()')));
    } else {
      const si = syncInfo();
      body += syncRows(si);
      const ai = autoInfo();
      body += row('autobackup', 'Automatic backups', `<div class="nls-val">${ai.off ? 'Off on this device' : 'On, every day'}</div>` + det(ai.off ? 'Turn it on to keep a copy of your plan each day you open Horizon.' : 'A copy of your plan, notes and settings each day you open Horizon. Keeps 14 days and 12 months. Never your Claude key, and not the files in Notebook: keep those yourself (Notebook › Files › Download all files).'),
        ai.off ? `${NLP.badge('Off', 'grey')} ${NLP.link('Turn on', 'nlAutoSetOff(false)')}` : `${NLP.badge('On', 'green')} ${NLP.link('Turn off', 'nlAutoSetOff(true)')}`);
      const lf = dayDate(ai.lastFile);
      body += row('backup', 'Save to a file', `<div class="nls-val">Last file: ${lf ? H(lf.toLocaleDateString('en-GB', { day:'numeric', month:'short', year:'numeric' })) : 'never'}</div>` + det('Copies here go if this browser is cleared. Save one as a file each month.'),
        `${fileDue() ? NLP.badge('Due', 'amber') + ' ' : ''}${NLP.link('Download a copy', "exportSlice('all')")}`);
      body += copiesTable(autoList());
    }
    host.innerHTML = `<div class="nl-wrap nlst">${NLP.head({ title:'Settings', panel:SETTINGS, actions:NLP.has('nl-yourplan') ? NLP.pill('Set up your plan', "NLP.go('nl-yourplan')", 'id="nlst-yourplan"') : '', tabs:[
        { key:'general', label:'General', count:sugN(GEN) || null, on:tab === 'general' },
        { key:'assistant', label:'Assistant', on:tab === 'assistant' },
        { key:'sync', label:'Sync and backup', on:tab === 'sync' } ] })}
      <div class="nls-fields">${body}</div></div>`;
    if(tab === 'sync') NLP.rows(host.querySelector('.nls-copies'), SETTINGS, id => { if(id.startsWith('copy-')) window.nlAutoAskRestore(id.slice(5)); });
    host.querySelectorAll('input[data-k]').forEach(i => i.addEventListener('change', () => {
      const v = Number(i.value), s = SET[i.dataset.k];
      if(i.value === '' || !isFinite(v) || v < s.min || v > s.max){ NLP.toast(`${s.label} should be between ${s.min} and ${s.max}.`, 'warn'); i.value = s.get(); return; }
      applySetting(i.dataset.k, s.step >= 1 ? Math.round(v) : +v.toFixed(2));
    }));
    const key = host.querySelector('#nlst-key');
    if(key) key.addEventListener('change', () => {
      const before = (state.aiKeys && state.aiKeys.claude) || '', v = key.value.trim();
      if(v === before) return;
      if(!state.aiKeys) state.aiKeys = {};
      state.aiKeys.claude = v; save();
      NLP.toast(v ? 'Claude key saved on this device' : 'Claude key removed', '', { label:'Undo', fn:() => { state.aiKeys.claude = before; save(); } });
    });
  }
  function settingsOverview(){
    if(NLP.tabOf(SETTINGS, 'general') === 'sync') return syncOverview();
    const miss = [];
    if(!onboardOK()) miss.push({ text:'About you is not finished', why:'Citizenship and home base are needed.', link:{ label:'Finish setup', onclick:"NLP.go('nl-setup')" }, btn:{ label:'Finish setup', onclick:"NLP.go('nl-setup')" } });
    if(!keyOk()) miss.push({ text:'The assistant needs your Claude key', why:'Without it you can still type everything yourself.', link:{ label:'Add your key', onclick:"nlSettingsKey()" }, btn:{ label:'Add your Claude key', onclick:'nlSettingsKey()' } });
    const sg = tui().sug, sk = Object.keys(sg);
    const si = syncInfo();
    const graphic = `<div class="nl-counts nls-steps"><div class="${onboardOK() ? 'ok' : 'on'}">About you</div><div class="${keyOk() ? 'ok' : 'on'}">Assistant</div><div class="${si.on && !si.err ? 'ok' : (si.err ? 'on' : '')}">Sync${si.on ? '' : ' off'}</div></div>`;
    const headline = sk.length ? `${sk.length} setting${sk.length > 1 ? 's' : ''} suggested. Use ${sk.length > 1 ? 'them' : 'it'} or drop ${sk.length > 1 ? 'them' : 'it'}.`
      : miss.length ? (miss.length === 1 ? miss[0].text + '.' : `${miss.length} things are missing.`) : 'Everything is set. You can also change any of this by asking.';
    const groups = [];
    if(sk.length) groups.push({ title:'Suggested', rows:sk.map(k => ({ text:H(SET[k].label) + ': ' + H(SET[k].show(sg[k].value)), badge:{ text:'Suggested', kind:'amber' }, why:sg[k].why ? H(sg[k].why) : '', link:{ label:'Show it', onclick:`nlSettingsShow('${k}')` } })) });
    if(miss.length) groups.push({ title:'Missing', rows:miss.map(m => ({ text:H(m.text), badge:{ text:'Needed', kind:'amber' }, why:H(m.why), link:m.link })) });
    groups.push({ title:'Ask instead', rows:['Use 6% growth instead','Show everything in euros','Plan until age 95'].map(q => ({ text:`<span class="nl-q">“${H(q)}”</span>`, badge:{ text:'Example', kind:'steel' }, link:{ label:'Try it', onclick:`NLP.ask('${q.replace(/'/g, '')}')` } })) });
    let button = null;
    if(sk.length) button = { label:`Use ${sk.length} suggested setting${sk.length > 1 ? 's' : ''}`, onclick:'nlSettingsUseAll()' };
    else if(miss.length) button = miss[0].btn;
    if(state.pendingRates){
      groups.unshift({ title:'Waiting for you', rows:[{ text:'New exchange rates are ready', badge:{ text:'Review', kind:'amber' }, why:'Your other currencies still use the older rates.', link:{ label:'Show them', onclick:"nlSettingsShow('rates')" } }] });
      if(!sk.length) button = { label:'Use today’s exchange rates', onclick:'nlRatesUse()' };
    }
    return { headline:state.pendingRates && !sk.length && !miss.length ? 'New exchange rates are ready for you to approve.' : headline, graphic, groups, button, links:[] };
  }
  window.nlSettingsKey = function(){ NLP.ui(SETTINGS).tab = 'assistant'; if(state.activePanel !== SETTINGS) NLP.go(SETTINGS); else NLP.renderPage(SETTINGS); setTimeout(() => document.getElementById('nlst-key')?.focus(), 60); };
  window.nlSettingsShow = function(k){ NLP.ui(SETTINGS).tab = 'general'; if(state.activePanel !== SETTINGS) NLP.go(SETTINGS); else NLP.renderPage(SETTINGS); setTimeout(() => document.getElementById('nlst-row-' + k)?.scrollIntoView({ block:'center', behavior:'smooth' }), 60); };

  NLP.register({ panel:SETTINGS, section:'settings', label:'Settings', render:renderSettings, overview:settingsOverview });

  NLP.addTool({
    def:{ name:'suggest_setting',
      description:'Suggest a change to one of the person\'s settings. Nothing changes: it appears marked Suggested on the Settings page and the person presses "Use it".',
      input_schema:{ type:'object', properties:{
        setting:{ type:'string', enum:['currency','money_shown_as','language','inflation','growth_after_retiring','life_expectancy'] },
        value:{ type:'string', description:'currency: SEK, USD, EUR or KES. money_shown_as: today or future. language: en or sv. inflation / growth_after_retiring: percent a year, e.g. 6. life_expectancy: age in years.' },
        why:{ type:'string', description:'Short plain reason, quoting the person\'s words.' }
      }, required:['setting','value'], additionalProperties:false } },
    label:() => 'Preparing a setting',
    run(input){
      const map = { currency:'currency', money_shown_as:'displayMode', language:'lang', inflation:'inflationRate', growth_after_retiring:'retirementPostGrowth', life_expectancy:'lifeExp' };
      const key = map[input.setting]; if(!key) return { error:'Unknown setting.' };
      let v = String(input.value || '').trim();
      if(key === 'currency'){ v = v.toUpperCase(); if(/EURO/.test(v)) v = 'EUR'; if(/DOLLAR/.test(v)) v = 'USD'; if(/KRONA|KRONOR/.test(v)) v = 'SEK'; if(/SHILLING/.test(v)) v = 'KES'; if(typeof CURRENCY_SYMBOLS !== 'undefined' && !CURRENCY_SYMBOLS[v]) return { error:'Currency must be SEK, USD, EUR or KES.' }; }
      else if(key === 'displayMode'){ v = /fut|nom/i.test(v) ? 'nominal' : /today|real/i.test(v) ? 'real' : ''; if(!v) return { error:'Use today or future.' }; }
      else if(key === 'lang'){ v = /^(sv|swe|sven)/i.test(v) ? 'sv' : /^(en|eng)/i.test(v) ? 'en' : ''; if(!v) return { error:'Use en or sv.' }; }
      else { const s = SET[key], n = /\d/.test(String(v)) ? parseNum(v) : NaN; if(!(n >= s.min && n <= s.max)) return { error:`${s.label} must be between ${s.min} and ${s.max}.` }; v = n; }
      if(String(SET[key].get()) === String(v)) return { ok:true, note:'It is already set to that. Nothing to suggest.' };
      tui().sug[key] = { value:v, why:input.why ? String(input.why).slice(0, 200) : '' };
      if(state.activePanel === SETTINGS) NLP.renderPage(SETTINGS); else NLP.refreshPanel();
      return { ok:true, shown:SET[key].label + ': ' + SET[key].show(v), saved:false, note:state.activePanel === SETTINGS ? 'Shown as Suggested on the Settings page. The person presses Use it.' : 'Waiting on the Settings page (the gear at the top right). Tell the person to open it and press Use it.' };
    }
  });

  // ══ Replacing the classic welcome pop-ups (new look only) ════════════════
  const needsSetup = () => !state.welcomeComplete || !onboardOK();
  const closeClassicPopups = () => ['welcome-modal','onboarding-modal'].forEach(id => document.getElementById(id)?.classList.remove('open'));
  const orig = { nav:window.nav, show:window.showOnboardingBlock, welcome:window.showWelcomeModal, ok:window.onboardingComplete };
  let bypass = 0;
  if(typeof orig.ok === 'function') window.onboardingComplete = function(){ return bypass ? true : orig.ok.apply(this, arguments); };
  if(typeof orig.nav === 'function') window.nav = function(panel, opts){
    if(!NLP.isOn() || onboardOK() || panel === 'settings' || (typeof VALID_PANELS !== 'undefined' && !VALID_PANELS.includes(panel))) return orig.nav.apply(this, arguments);
    // New look, setup not done: Setup and Settings stay open; everything else waits.
    let target = panel;
    if(panel !== SETUP && panel !== SETTINGS){
      target = SETUP;
      if(state.activePanel === SETUP) NLP.toast('Choose your citizenship and home base first.', 'warn');
    }
    bypass++;
    try { return orig.nav.call(this, target, opts); } finally { bypass--; }
  };
  const toSetup = () => { closeClassicPopups(); if(state.activePanel !== SETUP && state.activePanel !== SETTINGS) setTimeout(() => { if(NLP.isOn()) nav(SETUP); }, 0); };
  if(typeof orig.show === 'function') window.showOnboardingBlock = function(){ if(NLP.isOn()){ toSetup(); return; } return orig.show.apply(this, arguments); };
  if(typeof orig.welcome === 'function') window.showWelcomeModal = function(){ if(NLP.isOn()){ toSetup(); return; } return orig.welcome.apply(this, arguments); };
  // The new look switching on or off while setup is not done.
  let wasOn = NLP.isOn();
  new MutationObserver(() => {
    const on = NLP.isOn(); if(on === wasOn) return; wasOn = on;
    if(!needsSetup()) return;
    if(on){ closeClassicPopups(); if(state.activePanel !== SETUP && state.activePanel !== SETTINGS) setTimeout(() => nav(SETUP), 0); }
    else setTimeout(() => { if(!state.welcomeComplete) orig.welcome && orig.welcome(); else if(!onboardOK()) orig.show && orig.show(); }, 30);
  }).observe(document.documentElement, { attributes:true, attributeFilter:['class'] });
  // First load: the classic boot already opened its pop-ups before this file ran.
  if(NLP.isOn() && needsSetup()){
    closeClassicPopups();
    const want = (location.hash || '').replace(/^#/, '').split('/')[0];
    nav(want === SETTINGS ? SETTINGS : SETUP);
  }

  // ══ Styles (scoped to the two pages) ═════════════════════════════════════
  NLP.css('nl-setup-css', `
#panel-nl-setup .nls-fields, #panel-nl-settings .nls-fields { max-width:none; }
/* Wide screens: Setup's form and its chart sit side by side instead of leaving empty space. */
@media (min-width:1700px){
  #panel-nl-setup .nl-wrap { display:grid; grid-template-columns:minmax(0,1.15fr) minmax(0,1fr); gap:0 32px; align-items:start; }
  #panel-nl-setup .nl-wrap > * { grid-column:1; }
  #panel-nl-setup .nl-wrap > .nl-head { grid-column:1 / -1; }
  #panel-nl-setup .nl-wrap > .nls-chart { grid-column:2; grid-row:2 / span 8; margin-top:0; }
}
#panel-nl-setup .nl-field, #panel-nl-settings .nl-field { align-items:start; grid-template-columns:150px minmax(0,1fr) auto; }
#panel-nl-setup .nl-field > .lb, #panel-nl-settings .nl-field > .lb { padding-top:3px; }
#panel-nl-setup .nl-field > .v, #panel-nl-settings .nl-field > .v { min-width:0; }
#panel-nl-setup .nl-field > .a, #panel-nl-settings .nl-field > .a { padding-top:2px; display:flex; gap:10px; align-items:center; justify-content:flex-end; flex-wrap:wrap; }
#panel-nl-setup .nl-field select { font:500 14px var(--nl-sans); color:var(--nl-ink); cursor:pointer; max-width:340px; }
#panel-nl-setup .nl-field select.empty { color:#8A5A0A; }
#panel-nl-setup .nl-field textarea { resize:vertical; min-height:44px; line-height:1.5; font-family:var(--nl-sans); }
#panel-nl-setup .nl-field input::placeholder, #panel-nl-setup .nl-field textarea::placeholder, #panel-nl-settings .nl-field input::placeholder { color:var(--nl-detail); font-weight:400; }
#panel-nl-setup .nls-sub { margin-top:3px; font-size:13.5px; }
#panel-nl-setup .nls-sub .nl-q { font-size:14px; }
.nl-page .nls-hint { color:#8A5A0A; font-size:13px; }
#panel-nl-setup .nls-age-why { margin:8px 0 0; }
.nl-page .nls-det { font-size:13px; color:var(--nl-detail); margin-top:3px; overflow-wrap:anywhere; }
.nl-page .nls-val { font-weight:500; overflow-wrap:anywhere; }
.nl-page .nls-num { display:inline-flex; align-items:baseline; gap:6px; color:var(--nl-detail); font-size:13.5px; white-space:nowrap; }
#panel-nl-setup .nls-num .nl-num-in, #panel-nl-settings .nls-num .nl-num-in { width:56px; text-align:left; border-bottom:1px solid var(--nl-edge); }
#panel-nl-setup .nls-num .nl-num-in:focus, #panel-nl-settings .nls-num .nl-num-in:focus { border-bottom-color:var(--nl-accent); }
#panel-nl-setup .nls-pills { display:flex; flex-wrap:wrap; gap:8px; }
#panel-nl-setup .nls-inc { display:flex; align-items:baseline; gap:14px; flex-wrap:wrap; padding:2px 0 6px; }
#panel-nl-setup .nls-inc-name { width:220px !important; max-width:100%; border-bottom:1px solid var(--nl-edge) !important; }
#panel-nl-setup .nls-inc-name:focus { border-bottom-color:var(--nl-accent) !important; }
#panel-nl-setup .nls-inc .nl-num-in { width:110px; text-align:right; }
#panel-nl-setup .nls-chart { margin-top:18px; max-width:none; }
#panel-nl-setup .nls-date { width:150px !important; border:0; border-bottom:1px solid var(--nl-edge) !important; background:transparent; font:500 14px var(--nl-sans); color:var(--nl-ink); padding:4px 0; }
#panel-nl-setup .nls-date:focus { outline:none; border-bottom-color:var(--nl-accent) !important; }
#panel-nl-setup .nls-pair { display:flex; align-items:baseline; gap:14px; flex-wrap:wrap; }
#panel-nl-setup .nls-pair input[type=text] { width:220px !important; max-width:100%; border-bottom:1px solid var(--nl-edge) !important; }
#panel-nl-setup .nls-year { width:64px !important; border:0; border-bottom:1px solid var(--nl-edge) !important; background:transparent; font:500 14px var(--nl-sans); color:var(--nl-ink); padding:4px 0; }
#panel-nl-setup .nls-year:focus { outline:none; border-bottom-color:var(--nl-accent) !important; }
#panel-nl-settings .nl-field input[type=password] { max-width:360px; border-bottom:1px solid var(--nl-edge); font-family:ui-monospace,Menlo,Consolas,monospace; font-size:13px; }
#panel-nl-settings .nl-field input[type=password]:focus { border-bottom-color:var(--nl-accent); }
#panel-nl-settings .nl-field.need > .lb { color:#8A5A0A; }
#panel-nl-settings .nls-acts { display:flex; gap:12px; }
#panel-nl-settings .nls-sug { display:flex; flex-wrap:wrap; align-items:baseline; gap:4px 8px; margin-top:7px; padding:6px 10px; background:#F3FAF7; border-radius:10px; font-size:13.5px; }
#panel-nl-settings .nls-sug .nls-det { flex-basis:100%; margin:0; }
#panel-nl-settings .nls-sug-acts { display:inline-flex; gap:12px; margin-left:auto; }
.nl-side .nls-steps div { font-size:12.5px; }
`);
})();
