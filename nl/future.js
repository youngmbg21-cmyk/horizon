/* ══ NEW LOOK (L+S) · Future: Retirement and Accounts ══════════════════════
   Retirement (Line · Life wall), Accounts, and Net worth behind a link under
   Accounts. Every number comes from the app's own engine:
   FE.retirement.numbers(), getProjection(), getLifeWallData(2), the 1,000
   futures (FE.retirement.monteCarlo) and FE.display (today's / future money).
   "Try a change" is nl/x-compare.js. Also here: the "if one of us dies"
   answer in the assistant, and preparing a pension.
   Nothing here shows when the new look is off. Design rules: docs/LS-DESIGN.md. */
(function(){
  'use strict';
  if(!window.NLP) return;
  const P = 'nl-future', H = NLP.h;
  const U = () => NLP.ui(P);
  const SC = { lean:'Lean', baseline:'Baseline', comfortable:'Comfortable' };
  const clone = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  const M = v => NLP.money(v), MS = v => NLP.moneyShort(v);
  const pct = v => (Math.round(v * 10) / 10).toLocaleString('en-GB') + '%';
  const yrsTo = age => Math.max(0, age - (state.currentAge || 0));
  const isReal = () => !(FE.display && FE.display.isNominal && FE.display.isNominal());
  const lens = () => isReal() ? 'today’s money' : 'future money, with inflation';
  // A real (today's-money) figure at a given age, shown in the chosen lens.
  const atAge = (v, age) => FE.display.scaleReal(v, yrsTo(age));
  // A nominal projection figure y years ahead, shown in the chosen lens.
  const fromNom = (v, y) => FE.display.discount(v, y);
  const scName = () => SC[state.retirementScenario || 'baseline'] || 'Baseline';
  const investments = () => (state.externalAssets || []).filter(a => (a.assetType || 'investment') === 'investment');
  const pensions = () => (state.externalAssets || []).filter(a => a.assetType === 'pension');
  const toDisp = v => Math.round((Number(v) || 0) * rate());
  const fromDisp = v => parseMoney(v) / (rate() || 1);
  const ellip = (s, n) => { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

  // ── "Your plan": the saved settings what-ifs and scenario presses move away from ──
  // Kept in state.nlPlan. Set the first time this page opens; "Make this my
  // plan" moves it; "Back to my plan" restores it (with Undo).
  const PLAN_FIELDS = ['retirementAge','retirementScenario','lifeExp','growthRate','retirementPostGrowth','externalAssets'];
  function planSnap(){
    const g = {}; (state.externalAssets || []).forEach(a => { if((a.assetType || 'investment') === 'investment') g[a.id] = a.growthRate ?? null; });
    return { retirementAge:state.retirementAge, retirementScenario:state.retirementScenario || 'baseline', lifeExp:state.lifeExp || 90,
      growthRate:state.growthRate ?? null, retirementPostGrowth:state.retirementPostGrowth ?? null, assetGrowth:g };
  }
  function ensurePlan(){ if(!state.nlPlan || typeof state.nlPlan !== 'object'){ state.nlPlan = planSnap(); save(); } return state.nlPlan; }
  // Only what is tried here on Runway (a lifestyle press, or "Use this" on a
  // what-if) moves away from the plan. A change saved on purpose anywhere else
  // (Setup, Settings, Accounts, the assistant) simply becomes the plan, so
  // "Back to my plan" can never undo it.
  const TRY_KEYS = { retirementAge:'retirementAge', retirementScenario:'retirementScenario', lifeExp:'lifeExp', growthRate:'growth', retirementPostGrowth:'growth', externalAssets:'growth' };
  function markTried(fields){ const p = ensurePlan(); const t = new Set(p.tried || []); fields.forEach(f => { if(TRY_KEYS[f]) t.add(TRY_KEYS[f]); }); p.tried = [...t]; }
  function followPlan(){
    const p = state.nlPlan; if(!p) return;
    const c = planSnap(), t = new Set(p.tried || []);
    ['retirementAge','retirementScenario','lifeExp'].forEach(k => { if(!t.has(k)) p[k] = c[k]; });
    if(!t.has('growth')){ p.growthRate = c.growthRate; p.retirementPostGrowth = c.retirementPostGrowth; p.assetGrowth = c.assetGrowth; }
  }
  // What differs from the plan, in words.
  function planDiffs(){
    const p = state.nlPlan; if(!p) return [];
    followPlan();
    const c = planSnap(), out = [];
    if(c.retirementScenario !== p.retirementScenario) out.push(`${SC[c.retirementScenario] || c.retirementScenario} (your plan: ${SC[p.retirementScenario] || p.retirementScenario})`);
    if(c.retirementAge !== p.retirementAge) out.push(`retire at ${c.retirementAge} (your plan: ${p.retirementAge})`);
    if(c.lifeExp !== p.lifeExp) out.push(`live to ${c.lifeExp} (your plan: ${p.lifeExp})`);
    const growthMoved = c.growthRate !== p.growthRate || c.retirementPostGrowth !== p.retirementPostGrowth ||
      Object.keys(p.assetGrowth || {}).some(id => id in c.assetGrowth && c.assetGrowth[id] !== p.assetGrowth[id]);
    if(growthMoved) out.push('different growth rates');
    return out;
  }
  window.NLF = window.NLF || {};
  NLF.planBack = () => {
    const p = state.nlPlan; if(!p || !planDiffs().length) return;
    U().wif = [];
    change('Back to your plan', PLAN_FIELDS, s => {
      s.retirementAge = p.retirementAge; s.retirementScenario = p.retirementScenario; s.lifeExp = p.lifeExp;
      if(p.growthRate == null) delete s.growthRate; else s.growthRate = p.growthRate;
      if(p.retirementPostGrowth == null) delete s.retirementPostGrowth; else s.retirementPostGrowth = p.retirementPostGrowth;
      (s.externalAssets || []).forEach(a => { if(a.id in (p.assetGrowth || {})){ if(p.assetGrowth[a.id] == null) delete a.growthRate; else a.growthRate = p.assetGrowth[a.id]; } });
    }, true);
    state.nlPlan.tried = []; save();
  };
  NLF.planKeep = () => {
    const before = state.nlPlan;
    state.nlPlan = Object.assign(planSnap(), { tried:[] }); save();
    NLP.toast('This is now your plan · saved', '', { label:'Undo', fn:() => { state.nlPlan = before; save(); NLP.toast('Change undone'); } });
  };

  // ── Saving a change the person makes here ───────────────────────────────
  // Retirement fields are not in the shared Undo snapshot (core only keeps
  // the budget), so this page keeps its own one-step Undo in the toast.
  function change(label, fields, mutate, isPlanReset){
    if(!isPlanReset && fields.some(f => PLAN_FIELDS.includes(f))) ensurePlan();
    const before = {}; fields.forEach(f => { before[f] = clone(state[f]); });
    try { mutate(state); }
    catch(err){ fields.forEach(f => { if(before[f] === undefined) delete state[f]; else state[f] = before[f]; }); NLP.toast('Nothing was saved: ' + err.message, 'warn'); return false; }
    if(typeof invalidateSelectors === 'function') invalidateSelectors();
    save();
    // This month's net worth follows the change at once.
    if(fields.includes('externalAssets') || fields.includes('savingsNow')) try { nwSnapshot(); } catch(_){}
    NLP.toast(label + ' · saved', '', { label:'Undo', fn:() => {
      fields.forEach(f => { if(before[f] === undefined) delete state[f]; else state[f] = before[f]; });
      // Forget what was typed so the redraw shows the restored values.
      document.querySelectorAll('#panel-' + P + ' input[id]').forEach(i => i.removeAttribute('id'));
      if(typeof invalidateSelectors === 'function') invalidateSelectors();
      save(); NLP.toast('Change undone');
    } });
    return true;
  }

  // ── What would make it surer: three small changes, tried on a copy ───────
  function wifDefs(){
    const ra = state.retirementAge, le = state.lifeExp || 90, list = [];
    if(ra + 1 < le) list.push({ key:'late', label:'Retire one year later', mut:s => { s.retirementAge = ra + 1; } });
    list.push({ key:'spend5', label:'Spend 5% less when retired', mut:NLF.spendLess });
    list.push({ key:'save', label:`Save ${M(3000)} more a month`, mut:s => NLX.addSaving(s, 3000) });
    return list;
  }
  NLF.spendLess = s => { s.retirementExpenses = (s.retirementExpenses || []).map(x => Object.assign({}, x, { amount:Math.round((Number(x.amount) || 0) * 0.95) })); };
  // ── How sure are we: the 1,000 futures (engine: getMonteCarlo) ──────
  // Cached by the plan's numbers, because what-ifs reset the engine's memo.
  const mcCache = new Map();
  const mcKey = () => JSON.stringify([state.baseSavings, state.savingsNow, state.lineEnds, hzHasEnds() && [state.baseExpenses, state.baseIncome], state.yearlyBases, state.monthlyOverrides, state.retirementAge, state.currentAge, state.retirementExpenses, state.retirementScenario, state.externalAssets, state.growthRate, state.inflationRate, state.retirementPostGrowth, state.lifeExp, state.pensionTaxRate, state.savingsAccountType, state.savingsTaxRate]);
  function mcNow(){ if(!FE.retirement.monteCarlo) return null; const k = mcKey(); if(!mcCache.has(k)){ if(mcCache.size > 30) mcCache.clear(); mcCache.set(k, FE.retirement.monteCarlo()); } return mcCache.get(k); }
  function mcSurer(){
    const base = mcNow(); if(!base) return [];
    return wifDefs().map(d => { const r = NLP.whatIf(st => d.mut(st), () => mcNow()); return { d, pct:r ? r.pct : null }; }).filter(x => x.pct != null).sort((a, b) => b.pct - a.pct);
  }
  // NLP.whatIf restores its own list of fields; lifeExp and
  // retirementPostGrowth are kept and put back here as well.
  function whatIf(mutate){
    const extra = ['lifeExp','retirementPostGrowth'], keep = {};
    extra.forEach(f => { keep[f] = clone(state[f]); });
    try {
      return NLP.whatIf(mutate, () => {
        const n = FE.retirement.numbers();
        return { n, sim:n._simResult, retAge:state.retirementAge, lifeExp:state.lifeExp || 90 };
      });
    } finally {
      extra.forEach(f => { if(keep[f] === undefined) delete state[f]; else state[f] = keep[f]; });   // already put back by NLP.whatIf
    }
  }
  window.NLF = window.NLF || {};
  NLF.scen = sc => {
    if(!SC[sc] || (state.retirementScenario || 'baseline') === sc) return;
    markTried(['retirementScenario']);
    state.retirementScenario = sc;               // same path as the classic Retirement Plan page
    save();
  };

  // ── Pensions: the classic page's data shape ─────────────────────────────
  function addPension(p, label){
    const ra = state.retirementAge;
    const item = { id:genId(), name:String(p.name || 'Pension').trim() || 'Pension', monthlyPayout:Math.max(0, Math.round(Number(p.monthlyPayout) || 0)),
      startAge:Math.round(Number(p.startAge) || ra), endAge:p.endAge ? Math.round(Number(p.endAge)) : null, assetType:'pension' };
    if(change(label || (item.name + ' added'), ['externalAssets'], s => { if(!Array.isArray(s.externalAssets)) s.externalAssets = []; s.externalAssets.push(item); })){
      U().penSug = null; U().penForm = false; U().open = null;
      return item;
    }
    return null;
  }
  NLF.penAddForm = () => {
    const v = id => (document.getElementById(id) || {}).value;
    const payout = fromDisp(v('nlf-pn-pay'));
    const age = Math.round(parseNum(v('nlf-pn-age')));
    if(!(payout > 0)){ NLP.toast('Type how much the pension pays a month first.', 'warn'); document.getElementById('nlf-pn-pay')?.focus(); return; }
    if(!(age >= 40 && age <= 100)){ NLP.toast('Type the age it starts paying, between 40 and 100.', 'warn'); document.getElementById('nlf-pn-age')?.focus(); return; }
    const name = String(v('nlf-pn-name') || '').trim() || 'Pension';
    ['nlf-pn-name','nlf-pn-pay','nlf-pn-age'].forEach(id => document.getElementById(id)?.removeAttribute('id'));
    addPension({ name, monthlyPayout:payout, startAge:age }, name + ' added');
  };
  NLF.penShowForm = () => { const st = U(); st.penForm = !st.penForm; st.chosen = 'pen-none'; st.open = st.penForm ? 'pen-none' : null; NLP.renderPage(P); };
  NLF.penOpen = () => {
    const st = U(); st.penForm = true; st.chosen = 'pen-none'; st.open = 'pen-none'; NLP.renderPage(P);
    setTimeout(() => { const el = document.getElementById('nlf-pn-name'); if(el){ el.scrollIntoView({ block:'center' }); el.focus(); } }, 120);
  };
  NLF.penSugAdd = () => { const s = U().penSug; if(s) addPension(s, s.name + ' added to your plan'); };
  NLF.penSugDrop = () => { U().penSug = null; NLP.renderPage(P); NLP.toast('Suggested pension dropped'); };
  NLF.askPension = () => NLP.ask('I want to add my pension');

  // ── What if one of us dies (asked of the assistant, never a page) ─────
  // Two steps, both drawn in the conversation only:
  //   1. survivor_picture reads the plan (next 12 months, not just today),
  //      ALWAYS searches every file in Papers for cover, and returns what it
  //      found, the answers saved before and the questions that must be asked.
  //      show_survivor_questions then shows those questions as a small form.
  //   2. With the answers, survivor_picture works out the money over time
  //      (each payment for as many years as it pays, payouts that clear the
  //      mortgage or a debt) and show_survivor_card draws the answer. The card
  //      is refused until every payout found in the files is counted or
  //      listed as not counted, with the reason.
  // Nothing is ever saved to the plan.
  let lastSurv = null;
  const SV = () => { if(!state.nlSurvivor || typeof state.nlSurvivor !== 'object') state.nlSurvivor = {}; const s = state.nlSurvivor; s.answers = s.answers || {}; return s; };
  const COVER_QUERIES = ['life insurance livförsäkring', 'efterlevandeskydd familjeskydd survivor', 'tgl grupplivförsäkring group life', 'förmånstagare beneficiary', 'återbetalningsskydd refund', 'inkomstförsäkring income insurance', 'family protection familjeskydd per month', 'barnpension child', 'försäkring insurance cover one time payment', 'pension pensionsbesked', 'bolån låneskydd mortgage insurance', 'testamente will äktenskapsförord'];
  async function notebookCover(){
    const tools = window.NL_EXTRA_TOOLS || [], sf = tools.find(t => t.def.name === 'search_files'), lf = tools.find(t => t.def.name === 'list_files');
    let list = null; try { list = lf ? await lf.run({}) : null; } catch(_){}
    const names = list && Array.isArray(list.files) ? list.files.map(f => f.file) : [];
    if(!sf || !names.length) return { files_checked:0, file_names:[], passages:[] };
    const seen = new Map();
    for(const q of COVER_QUERIES){
      let r = null; try { r = await sf.run({ query:q }); } catch(_){}
      ((r && r.results) || []).forEach((x, i) => { if(!seen.has(x.ref)) seen.set(x.ref, Object.assign({ hits:0, rank:99 }, x)); const e = seen.get(x.ref); e.hits++; e.rank = Math.min(e.rank, i); });
    }
    const passages = [...seen.values()].sort((a, b) => strongAmt(b.text) - strongAmt(a.text) || b.hits - a.hits || a.rank - b.rank).slice(0, 24)
      .map(x => ({ ref:x.ref, file:x.file, where:x.where, text:String(x.text || '').slice(0, 320), states_an_amount:!!strongAmt(x.text) }));
    return { files_checked:names.length, file_names:names, passages };
  }
  // A passage that states a payout: an amount next to cover words.
  const strongAmt = t => { t = String(t || ''); return /\d[\d\s.,]{3,}\s?(kr|sek|:-)|\bsek\s?\d|price base amount|prisbasbelopp/i.test(t) && /insur|försäkr|cover|skydd|protection|pension|tgl|payment|utbetal|lump|engångs/i.test(t) ? 1 : 0; };
  const refsIn = t => (String(t || '').match(/\[(\d+)\]|\bref\s*(\d+)/gi) || []).map(x => +x.replace(/\D/g, ''));
  const wordIn = (name, who) => { const w = String(who || '').trim().toLowerCase(); return !!w && new RegExp('(^|[^\\p{L}])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^\\p{L}]|$)', 'iu').test(String(name || '')); };
  const isMortgage = n => /mortgage|bolån|huslån|bostadslån|\blån\b/i.test(String(n || ''));
  // Each budget line's average over the next 12 months of the plan (not just today).
  function planLines(){
    const inc = new Map(), exp = new Map(), now = new Map(), months = new Map(), max = new Map(); let sav = 0;
    for(let i = 0; i < 12; i++){
      const d = new Date(CY, CM + i, 1), e = getEffective(d.getFullYear(), d.getMonth());
      (e.incomeItems || []).forEach(x => { inc.set(x.name, (inc.get(x.name) || 0) + (Number(x.amount) || 0)); if(i === 0) now.set('i:' + x.name, Number(x.amount) || 0); });
      (e.expenseItems || []).forEach(x => { const v = Number(x.amount) || 0; exp.set(x.name, (exp.get(x.name) || 0) + v); if(v){ months.set(x.name, (months.get(x.name) || 0) + 1); max.set(x.name, Math.max(max.get(x.name) || 0, v)); } });
      sav += Number(e.savings) || 0;
    }
    const avg = m => [...m.entries()].map(([name, t]) => ({ name, amount:t / 12 })).filter(x => x.amount > 0 || true);
    return { inc:avg(inc).map(x => Object.assign(x, { thisMonth:now.get('i:' + x.name) ?? 0 })), exp:avg(exp).map(x => Object.assign(x, { months:months.get(x.name) || 0, max:max.get(x.name) || 0 })), sav:sav / 12 };
  }
  const r0 = v => Math.round(Number(v) || 0);
  const ownerOf = a => a.owner === 'spouse' ? 'spouse' : a.owner === 'joint' ? 'joint' : 'me';

  NLP.addTool({
    def:{ name:'survivor_picture',
      description:'Work out what happens to the household if one partner dies. Read-only; nothing is saved. Call it FIRST with only person_name, owner and survivor_name: it reads the plan (12-month averages), searches every file in Papers for cover and returns the passages, saved_answers and must_ask. Then ask with show_survivor_questions. Once answered, call it again with every payout from the files (payments, lump_sums), costs that end and not_counted, then call show_survivor_card. Amounts are SEK.',
      input_schema:{ type:'object', properties:{
        person_name:{ type:'string', description:'The partner who dies, as named in the budget lines.' },
        owner:{ type:'string', enum:['me','spouse'], description:'Owner their accounts and pensions are filed under.' },
        survivor_name:{ type:'string', description:'The partner who is left, as named in the budget lines.' },
        survivor_income_monthly:{ type:'number', description:'Survivor\'s own income, SEK a month after tax, only if the person answered it. Otherwise the plan\'s 12-month average is used.' },
        payments:{ type:'array', description:'Every monthly payment to the survivor found in the files or given by the person.', items:{ type:'object', properties:{
          name:{ type:'string' }, monthly:{ type:'number', description:'SEK a month.' }, years:{ type:'number', description:'How many years it pays; leave out for life.' },
          before_tax:{ type:'boolean', description:'true if the amount is before tax; leave out if unknown (then it is treated as before tax).' },
          source:{ type:'string', description:'The file and [ref], or "your answer".' } }, required:['name','monthly','source'], additionalProperties:false } },
        lump_sums:{ type:'array', description:'Every one-off payout found in the files or given by the person.', items:{ type:'object', properties:{
          name:{ type:'string' }, amount:{ type:'number', description:'SEK.' },
          pays:{ type:'string', enum:['survivor','mortgage','debt'], description:'Who gets it: the survivor, the mortgage lender (the mortgage cost stops), or a debt (that cost stops).' },
          debt_line:{ type:'string', description:'For pays=debt: the budget line it clears, e.g. "Chase".' },
          source:{ type:'string', description:'The file and [ref], or "your answer".' } }, required:['name','amount','pays','source'], additionalProperties:false } },
        costs_that_end:{ type:'array', items:{ type:'string' }, description:'Budget lines that would end for another reason the person gave (e.g. a debt they said is paid off).' },
        not_counted:{ type:'array', description:'Cover found in the files that is NOT counted, with why (e.g. no amount stated).', items:{ type:'object', properties:{ what:{ type:'string' }, why:{ type:'string' }, source:{ type:'string' } }, required:['what','why','source'], additionalProperties:false } },
        retirement_spending_share:{ type:'number', description:'Share of the couple\'s retirement spending one person needs. Default 0.65.' },
        pause_saving:{ type:'boolean', description:'Default true.' },
        survivor_age:{ type:'integer' }
      }, required:['person_name','owner','survivor_name'], additionalProperties:false } },
    label:() => 'Reading your plan and files',
    async run(input){
      const who = String(input.person_name || '').trim(), surv = String(input.survivor_name || '').trim();
      if(!who || !surv) return { error:'person_name and survivor_name are needed' };
      const own = input.owner === 'spouse' ? 'spouse' : 'me';
      const share = Number.isFinite(+input.retirement_spending_share) && +input.retirement_spending_share > 0 && +input.retirement_spending_share <= 1.2 ? +input.retirement_spending_share : 0.65;
      const pause = input.pause_saving !== false;
      const payments = (input.payments || []).filter(p => Number(p.monthly) > 0);
      const lumps = (input.lump_sums || []).filter(l => Number(l.amount) > 0);
      for(const x of payments.concat(lumps)) if(!String(x.source || '').trim()) return { error:`Say where "${x.name}" comes from (a file and [ref], or "your answer"). Never estimate cover.` };
      const files = await notebookCover();
      const pl = planLines();
      // A line with both names ("Anna & Erik rental") is shared: it carries on, counted once.
      const both = i => wordIn(i.name, who) && wordIn(i.name, surv);
      let incStops = pl.inc.filter(i => wordIn(i.name, who) && !both(i)), incOther = pl.inc.filter(i => (both(i) || (!wordIn(i.name, who) && !wordIn(i.name, surv))) && i.amount > 0);
      const survLines = pl.inc.filter(i => wordIn(i.name, surv) && !both(i));
      // No income line carries the name of the person who dies (e.g. one line called
      // "Income"): the unnamed lines cannot be counted on top of the survivor's own
      // income, or the household income is counted twice. They are treated as
      // stopping, and the assistant is told to ask.
      const incUnclear = !incStops.length && incOther.some(i => !both(i));
      if(incUnclear){ incStops = incOther.filter(i => !both(i)); incOther = incOther.filter(both); }
      const stopNames = incStops.map(i => i.name);
      const survPlan = survLines.reduce((t, x) => t + x.amount, 0), survNow = survLines.reduce((t, x) => t + x.thisMonth, 0);
      const survIncome = Number.isFinite(+input.survivor_income_monthly) && +input.survivor_income_monthly >= 0 ? +input.survivor_income_monthly : survPlan;
      // Costs: the person's own lines end; a mortgage or debt paid off by a payout ends; lines the person said end.
      const ptax = typeof getPensionTaxRate === 'function' ? getPensionTaxRate() : 0.25;
      const paysMortgage = lumps.some(l => l.pays === 'mortgage');
      const debtLines = lumps.filter(l => l.pays === 'debt' && l.debt_line).map(l => l.debt_line.toLowerCase());
      const endNames = (input.costs_that_end || []).map(x => String(x).toLowerCase());
      const ends = [], stays = [];
      pl.exp.forEach(x => {
        const why = wordIn(x.name, who) ? 'their own cost' : (paysMortgage && isMortgage(x.name)) ? 'paid off by the mortgage insurance' : debtLines.some(d => x.name.toLowerCase().includes(d)) ? 'paid off by insurance' : endNames.some(d => x.name.toLowerCase().includes(d)) ? 'your answer' : '';
        (why ? ends : stays).push(Object.assign({ why }, x));
      });
      const expAfter = stays.reduce((t, x) => t + x.amount, 0), expNow = pl.exp.reduce((t, x) => t + x.amount, 0);
      const incNow = pl.inc.reduce((t, x) => t + x.amount, 0);
      const leftNow = incNow - expNow - pl.sav;
      const net = p => (Number(p.monthly) || 0) * (p.before_tax === false ? 1 : 1 - ptax);
      // Year by year until the last payment ends (at least 1 year, at most 30).
      const lastYear = Math.min(30, Math.max(1, ...payments.map(p => Number(p.years) > 0 ? Math.ceil(+p.years) : 1)));
      const yearLeft = y => survIncome + incOther.reduce((t, x) => t + x.amount, 0) + payments.filter(p => !(Number(p.years) > 0) || y <= +p.years).reduce((t, p) => t + net(p), 0) - expAfter - (pause ? 0 : pl.sav);
      const phases = []; for(let y = 1; y <= lastYear + 1; y++){ const v = yearLeft(y), last = phases[phases.length - 1]; if(last && Math.round(last.left) === Math.round(v)) last.to = y; else phases.push({ from:y, to:y, left:v }); }
      if(phases.length) phases[phases.length - 1].open = true;
      const accounts = (getInvestmentAssets() || []).map(a => ({ name:a.name, owner:ownerOf(a), balance:r0(a.balance) })).concat(savedSoFar() ? [{ name:'Savings from Money', owner:'joint', balance:r0(savedSoFar()) }] : []);
      const toSurvivor = lumps.filter(l => l.pays === 'survivor').reduce((t, l) => t + (+l.amount), 0);
      let cash = accounts.reduce((t, a) => t + a.balance, 0) + toSurvivor, months = 0, short = false;
      for(let m = 0; m < 12 * 60; m++){ const v = yearLeft(Math.floor(m / 12) + 1); if(v < 0){ short = true; cash += v; if(cash < 0) break; months++; } }
      const monthsCover = short ? (cash < 0 ? months : null) : null;
      const pens = getPensionAssets() || [];
      const pensStop = pens.filter(p => ownerOf(p) === own);
      // Accounts and pensions whose owner was never chosen count as the first person's.
      const ownerUnset = (state.externalAssets || []).filter(a => !['me','spouse','joint'].includes(a.owner)).map(a => a.name);
      const before = getRetirementNumbers();
      // Money taken from savings to fill the monthly gap before the survivor retires.
      // The survivor's age: what the assistant passed, else the partner's date of birth (when you die) or your own age (when your partner dies).
      const partnerAge = typeof hzAgeFromDate === 'function' && state.partner ? hzAgeFromDate(state.partner.birthDate) : null;
      const knownSurvAge = own === 'me' ? partnerAge : (Number(state.currentAge) || null);
      const survAge = Number.isFinite(+input.survivor_age) && +input.survivor_age >= 18 ? Math.round(+input.survivor_age) : (knownSurvAge || 0);   // unknown: the assistant asks, and nothing is assumed
      const monthsToRet = Math.max(0, Math.round(((Number(state.retirementAge) || 65) - survAge) * 12));
      let drawn = 0; for(let m = 0; m < monthsToRet; m++){ const v = yearLeft(Math.floor(m / 12) + 1); if(v < 0) drawn -= v; }
      const after = NLP.whatIf(st => {
        st.externalAssets = (st.externalAssets || []).filter(a => !(a.assetType === 'pension' && ownerOf(a) === own));
        // The dead person's accounts stop being paid into, and the gap comes out of what is saved.
        const invNow = st.externalAssets.filter(a => a.assetType !== 'pension'), invTotal = invNow.reduce((t, a) => t + (Number(a.balance) || 0), 0) + savedSoFar() + toSurvivor;
        const keep = invTotal > 0 ? Math.max(0, 1 - drawn / invTotal) : 0;
        invNow.forEach(a => { if(ownerOf(a) === own) a.monthlyContribution = 0; a.balance = (Number(a.balance) || 0) * keep; });
        if(st.savingsNow) st.savingsNow = savedSoFar() * keep;
        if(toSurvivor > 0) st.externalAssets.push({ id:'whatif-lumps', name:'Insurance payouts', assetType:'investment', accountType:'standard', taxRate:0, balance:toSurvivor * keep, monthlyContribution:0, growthRate:st.growthRate });
        payments.filter(p => !(Number(p.years) > 0)).forEach((p, i) => st.externalAssets.push({ id:'whatif-pay-' + i, name:p.name, assetType:'pension', monthlyPayout:Number(p.monthly) || 0, startAge:st.currentAge }));
        st.baseIncome = (st.baseIncome || []).filter(i => !stopNames.includes(i.name));
        st.baseExpenses = (st.baseExpenses || []).filter(x => !ends.some(e => e.name === x.name));
        if(pause){ st.baseSavings = 0; Object.values(st.yearlyBases || {}).forEach(b => { if(b && b.savings != null) b.savings = 0; }); Object.values(st.monthlyOverrides || {}).forEach(o => { if(o && o.savings != null) o.savings = 0; }); }
        st.retirementExpenses = (st.retirementExpenses || []).map(x => Object.assign({}, x, { amount:(Number(x.amount) || 0) * share }));
        if(survAge >= 18 && survAge < (st.retirementAge || 65)) st.currentAge = survAge;
      }, () => { const n = getRetirementNumbers(); return { runout:n.runoutAge || null, verdict:n.verdict }; });
      // What must be asked before the answer (unless already answered).
      const sv = SV(), must = [];
      if(survLines.length && Math.round(survNow) !== Math.round(survPlan) && !sv.answers['survivor_income'])
        must.push({ id:'survivor_income', why:`${surv}'s income is ${r0(survNow)} SEK this month but ${r0(survPlan)} SEK a month on average over the next 12 months`, suggest:{ kind:'amount', prefill_sek:r0(survPlan) } });
      if(!survLines.length && !sv.answers['survivor_income'])
        must.push({ id:'survivor_income', why:`No income line named "${surv}"`, suggest:{ kind:'amount' } });
      const cited = new Set(payments.concat(lumps).map(x => refsIn(x.source)).flat().concat((input.not_counted || []).map(x => refsIn(x.source + ' ' + x.what)).flat()));
      const amountPassages = files.passages.filter(p => p.states_an_amount);
      const uncounted = amountPassages.filter(p => !cited.has(+p.ref));
      lastSurv = { who, surv, own, share, pause, sav:pl.sav, leftNow, phases, monthsCover, files, uncounted:uncounted.map(p => p.ref), mustOpen:must.map(m => m.id), asked:false,
        incStops:incStops.filter(i => i.amount > 0), survIncome, survSource:Number.isFinite(+input.survivor_income_monthly) ? 'Your answer' : (survLines.length ? 'Average of the next 12 months in your plan' : ''), incOther,
        payments:payments.map(p => ({ name:p.name, monthly:+p.monthly, years:Number(p.years) > 0 ? +p.years : null, before_tax:p.before_tax, source:String(p.source).slice(0, 140) })),
        lumps:lumps.map(l => ({ name:l.name, amount:+l.amount, pays:l.pays, debt_line:l.debt_line || '', source:String(l.source).slice(0, 140) })),
        ends:ends.map(x => ({ name:x.name, amount:x.amount, why:x.why })), contSum:expAfter, contNames:stays.slice().sort((a, b) => b.amount - a.amount).slice(0, 2).map(x => x.name),
        notCounted:(input.not_counted || []).map(x => ({ what:String(x.what).slice(0, 100), why:String(x.why).slice(0, 160), source:String(x.source).slice(0, 120) })),
        pensStop:pensStop.length, lastsTo:after.runout || null, lifeExp:state.lifeExp || 90 };
      return {
        currency_note:'All amounts SEK; convert to the display currency before quoting.',
        plan_basis:'12-month averages of the plan, not only this month',
        income_stops:incStops.map(i => ({ line:i.name, monthly:r0(i.amount) })),
        survivor_age_used:survAge || null, survivor_age_source:Number.isFinite(+input.survivor_age) && +input.survivor_age >= 18 ? 'your answer' : knownSurvAge ? (own === 'me' ? 'partner date of birth in Setup' : 'age in Setup') : 'not known: ask',
        children:state.hasChildren === false ? 'none' : (Array.isArray(state.children) && state.children.length ? state.children.map(c => ({ name:c.name || 'a child', age:c.birthYear ? new Date().getFullYear() - c.birthYear : null })) : 'not said in Setup: ask'),
        owners_not_set:ownerUnset.length ? `Nobody has said whose these are, so they are counted as the first person's: ${ownerUnset.join(', ')}. Ask the person whose each one is (they can also choose it on Future, Accounts) before you rely on what stops.` : undefined,
        income_note:incUnclear ? `No income line is named "${who}". The unnamed income lines are treated as stopping, so only ${surv}'s own income (your answer) is counted. Ask the person whose income each line is if that is wrong.` : undefined,
        survivor_income:{ used:r0(survIncome), plan_average:r0(survPlan), this_month:r0(survNow), source:lastSurv.survSource },
        costs_end:ends.map(x => ({ line:x.name, monthly:r0(x.amount), why:x.why })), costs_continue_total:r0(expAfter),
        // Every cost line in the next 12 months, including one-month lines (e.g. a card bill in one month only), so nothing is called "not in the budget" by mistake.
        all_cost_lines:pl.exp.map(x => ({ line:x.name, average_a_month:r0(x.amount), months_with_it:x.months, biggest_month:r0(x.max) })),
        left_each_month_now:r0(leftNow), phases:phases.map(p => ({ years:p.open ? `${p.from}+` : (p.from === p.to ? String(p.from) : `${p.from}-${p.to}`), left_each_month:r0(p.left) })),
        months_savings_cover_gap:monthsCover, savings_available:r0(accounts.reduce((t, a) => t + a.balance, 0) + toSurvivor),
        pension_tax_rate_used_for_before_tax_payments:Math.round(ptax * 100) + '%',
        retirement:{ couple_now:before.runoutAge || 'past ' + (state.lifeExp || 90), survivor_alone:after.runout || 'past ' + (state.lifeExp || 90) },
        from_your_files:files,
        saved_answers:sv.answers,
        must_ask:must,
        payouts_not_yet_counted:uncounted.map(p => ({ ref:p.ref, file:p.file, text:p.text })),
        next:must.length || !Object.keys(sv.answers).length
          ? 'STEP 1: call show_survivor_questions now. Put must_ask first, then only questions that change the numbers and that neither the files nor saved_answers already answer (who receives each payout, whether a cost such as a debt would end, whether payments are before or after tax). Use choices where you can. Then reply with ONE short sentence and stop.'
          : (uncounted.length ? 'Count every payout in payouts_not_yet_counted: run survivor_picture again with each one in payments or lump_sums (source with its [ref]) or in not_counted with why. Then call show_survivor_card.' : 'Call show_survivor_card, then reply with at most two short sentences.'),
      };
    }
  });

  NLP.addTool({
    def:{ name:'show_survivor_questions',
      description:'Step 1 of "if one of us dies": show the questions as a small form in the conversation, BEFORE the answer. Each question has choices or a box for an amount or words. Answers are saved and come back in survivor_picture.saved_answers. Ask at most 6. Never ask for ID, account or policy numbers.',
      input_schema:{ type:'object', properties:{
        intro:{ type:'string', description:'One sentence, e.g. "Before I work it out, 4 quick questions."' },
        found:{ type:'array', items:{ type:'string' }, description:'Short names of the cover found in the files, e.g. "Nordea life cover".' },
        questions:{ type:'array', maxItems:6, items:{ type:'object', properties:{
          id:{ type:'string', description:'Short stable id, e.g. "survivor_income", "nordea_payee", "chase".' },
          text:{ type:'string' }, kind:{ type:'string', enum:['choice','amount','text'] },
          options:{ type:'array', items:{ type:'string' }, description:'For choice: 2 to 4 options; add "Not sure" when useful.' },
          prefill_sek:{ type:'number', description:'For amount: a suggested value in SEK (e.g. the plan average).' },
          hint:{ type:'string', description:'Where the suggestion comes from.' },
          quote:{ type:'string', description:'The file passage the question is about, with its [ref].' }
        }, required:['id','text','kind'], additionalProperties:false } }
      }, required:['questions'], additionalProperties:false } },
    label:() => 'Preparing a few questions',
    run(input){
      const clean = t => (typeof window.hzMaskIds === 'function' ? window.hzMaskIds(String(t || '')) : String(t || '')).slice(0, 240);
      const qs = (input.questions || []).slice(0, 6).map(q => ({ id:String(q.id || '').replace(/[^\w-]/g, '').slice(0, 40) || 'q', text:clean(q.text), kind:['choice','amount','text'].includes(q.kind) ? q.kind : 'text',
        options:(q.options || []).slice(0, 5).map(o => clean(o).slice(0, 60)), prefill:Number.isFinite(+q.prefill_sek) ? +q.prefill_sek : null, hint:clean(q.hint).slice(0, 100), quote:clean(q.quote).slice(0, 200) }));
      if(lastSurv) lastSurv.asked = true;
      window.__nlCard = { type:'survivorQ', intro:clean(input.intro) || `Before I work it out, ${qs.length} quick ${qs.length === 1 ? 'question' : 'questions'}.`, files:lastSurv ? lastSurv.files.files_checked : 0, found:(input.found || []).slice(0, 8).map(f => clean(f).slice(0, 60)), questions:qs };
      return { ok:true, note:'The questions are shown as a form above your reply. Reply with ONE short sentence and stop; the person answers in the form and Horizon sends you the answers.' };
    }
  });

  NLP.addTool({
    def:{ name:'show_survivor_card',
      description:'Step 2: draw the answer card from the last survivor_picture. Call it only after the questions are answered and every payout in the files is counted or listed as not counted. You give only names and words: who to contact with the exact question for each.',
      input_schema:{ type:'object', properties:{
        contacts:{ type:'array', maxItems:6, items:{ type:'object', properties:{ institution:{ type:'string' }, question:{ type:'string' } }, required:['institution','question'], additionalProperties:false } }
      }, required:['contacts'], additionalProperties:false } },
    label:() => 'Drawing the picture',
    run(input){
      if(!lastSurv) return { error:'Call survivor_picture first.' };
      const open = lastSurv.mustOpen.filter(id => !SV().answers[id]);
      if(open.length) return { error:`Ask first: call show_survivor_questions with ${open.join(', ')}, then wait for the answers.` };
      if(lastSurv.uncounted.length) return { error:`Not every payout in the files is counted. For each of these refs, add it to payments or lump_sums (with the [ref] in source) or to not_counted with why, by calling survivor_picture again: ${lastSurv.uncounted.join(', ')}.` };
      const clean = t => (typeof window.hzMaskIds === 'function' ? window.hzMaskIds(String(t || '')) : String(t || '')).slice(0, 220);
      window.__nlCard = Object.assign({ type:'survivor2' }, lastSurv, { contacts:(input.contacts || []).slice(0, 6).map(c => ({ institution:clean(c.institution).slice(0, 80), question:clean(c.question) })) });
      return { ok:true, note:'The card is shown above your reply. Write at most two short, gentle sentences. Do not repeat numbers.' };
    }
  });
  window.nlTakeCard = () => { const c = window.__nlCard || null; window.__nlCard = null; return c; };

  // The questions form: choices are buttons, amounts and words are boxes.
  window.nlSvPick = btn => { const q = btn.closest('.nl-svq-q'); q.querySelectorAll('.nl-svq-chip').forEach(b => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false')); };
  window.nlSvSave = btn => {
    const box = btn.closest('.nl-svq'), sv = SV(), lines = [];
    box.querySelectorAll('.nl-svq-q').forEach((q, i) => {
      const id = q.dataset.id, text = q.dataset.text;
      const pick = q.querySelector('.nl-svq-chip[aria-pressed="true"]'), inp = q.querySelector('input');
      const v = pick ? pick.textContent.trim() : inp ? inp.value.trim() : '';
      if(!v) return;
      const shown = inp && q.dataset.kind === 'amount' ? `${v} a month` : v;
      sv.answers[id] = { q:text, a:shown, at:new Date().toISOString() };
      lines.push(`${i + 1}. ${text} ${shown}`);
    });
    if(!lines.length){ NLP.toast('Answer at least one question first.', 'warn'); return; }
    save();
    NLP.ask('My answers:\n' + lines.join('\n') + '\nPlease work it out.');
  };
  function questionsHtml(c){
    const sv = SV().answers;
    const qh = (q, i) => {
      const saved = sv[q.id] ? sv[q.id].a : '';
      let ctl = '';
      if(q.kind === 'choice' && q.options.length) ctl = `<div class="nl-svq-chips">${q.options.map(o => `<button type="button" class="nl-svq-chip" aria-pressed="${saved === o}" onclick="nlSvPick(this)">${H(o)}</button>`).join('')}</div>`;
      else if(q.kind === 'amount') ctl = `<div class="nl-svq-in"><input type="text" inputmode="decimal" value="${H(saved ? saved.replace(/ a month$/, '') : (q.prefill != null ? NLP.money(q.prefill) : ''))}" aria-label="${H(q.text)}">${q.hint ? `<span>${H(q.hint)}</span>` : ''}</div>`;
      else ctl = `<div class="nl-svq-in"><input type="text" value="${H(saved)}" aria-label="${H(q.text)}"></div>`;
      return `<div class="nl-svq-q" data-id="${H(q.id)}" data-kind="${H(q.kind)}" data-text="${H(q.text)}"><span class="t">${i + 1}. ${H(q.text)}</span>${q.quote ? `<span class="w">${H(q.quote)}</span>` : ''}${ctl}</div>`;
    };
    return `<div class="nl-svq"><p class="nl-sv-hl">${H(c.intro)}${c.files ? ` I read your ${c.files} file${c.files > 1 ? 's' : ''} first.` : ''}</p>
      ${c.found && c.found.length ? `<div class="nl-svq-found">Found in your files: ${H(c.found.join(', '))}.</div>` : ''}
      ${c.questions.map(qh).join('')}
      <button type="button" class="nl-black nl-svq-go" onclick="nlSvSave(this)">Save answers and work it out</button>
      <p class="nl-sv-small">Answers are saved. Next time I only ask what is new.</p></div>`;
  }
  function answerHtml(c){
    const Mo = v => NLP.money(Math.abs(v)), sg = v => (v < 0 ? '−' : '+'), b = (t, k) => `<span class="nl-svb ${k}">${H(t)}</span>`;
    const yrs = m => m < 24 ? `${m} months` : (() => { const y = Math.round(m / 6) / 2; return `${Math.floor(y)}${y % 1 ? '½' : ''} years`; })();
    const ph = c.phases || [], label = p => p.open ? (p.from === 1 ? 'Each month' : `After ${p.from - 1} years`) : p.from === p.to ? `Year ${p.from}` : `Years ${p.from}–${p.to}`;
    const first = ph[0] || { left:0 };
    let head;
    if(ph.length > 1) head = `${H(c.surv)} would be ${first.left < 0 ? `about ${Mo(first.left)} short` : `about ${Mo(first.left)} ahead`} each month in the first ${first.to === 1 ? 'year' : first.to + ' years'}, then ${ph[1].left < 0 ? `about ${Mo(ph[1].left)} short` : `about ${Mo(ph[1].left)} ahead`}.`;
    else head = first.left < 0 ? `${H(c.surv)} would be about ${Mo(first.left)} short each month${c.pause ? ', with saving paused' : ''}.` : `${H(c.surv)} would still have about ${Mo(first.left)} left each month${c.pause ? ' with saving paused' : ''}.`;
    head += c.monthsCover != null ? ` Your savings${c.lumps.some(l => l.pays === 'survivor') ? ' and the payouts' : ''} cover that for about ${yrs(c.monthsCover)}.` : ph.some(p => p.left < 0) ? ' Your savings cover the gap for good.' : '';
    const row = (name, sub, badge, amt) => `<tr><td>${name}${sub ? `<span class="sub">${sub}</span>` : ''}</td><td>${badge}</td><td class="r">${amt}</td></tr>`;
    const lasts = c.lastsTo && c.lastsTo < c.lifeExp ? `runs out at about ${c.lastsTo}` : `still lasts past ${c.lifeExp}`;
    const otherEnds = c.ends.filter(e => e.why !== 'their own cost'), ownEnds = c.ends.filter(e => e.why === 'their own cost');
    return `<div class="nl-sv">
      <p class="nl-sv-hl">${head}</p>
      <div class="nl-sv-ph">${ph.slice(0, 3).map(p => `<div><span>${H(label(p))}</span><b class="${p.left < 0 ? 'neg' : 'pos'}">${sg(p.left)}${Mo(p.left)}</b></div>`).join('')}</div>
      <table><tbody>
        ${c.incStops.map(i => row(`${H(i.name)}’s income`, `Your line “${H(i.name)}”`, b('Stops', 'r'), '−' + Mo(i.amount))).join('')}
        ${row(`${H(c.surv)}’s income`, H(c.survSource || ''), b('Continues', 'g'), Mo(c.survIncome))}
        ${c.incOther.map(i => row(H(i.name), 'Your plan', b('Continues', 'g'), Mo(i.amount))).join('')}
        ${c.payments.map(p => row(H(p.name) + (p.years ? `, ${p.years} years` : ', for life'), `${H(p.source)} · ${p.before_tax === false ? 'after tax' : p.before_tax === true ? 'before tax' : 'tax not stated, counted as before tax'}`, b('Pays', 'g'), Mo(p.monthly))).join('')}
        ${ownEnds.length ? row(H(ownEnds.map(x => x.name).join(', ')), `${H(c.who)}’s own costs`, b('End', 'q'), '−' + Mo(ownEnds.reduce((t, x) => t + x.amount, 0))) : ''}
        ${otherEnds.map(e => row(H(e.name), H(e.why[0].toUpperCase() + e.why.slice(1)), b('Ends', 'q'), '−' + Mo(e.amount))).join('')}
        ${row(H(c.contNames.length ? c.contNames.join(', ') + ' and other costs' : 'Other costs'), '', b('Continue', 'g'), Mo(c.contSum))}
        ${row('Monthly saving', '', c.pause ? b('Paused', 'q') : b('Continues', 'g'), c.pause ? Mo(0) : Mo(c.sav))}
      </tbody></table>
      ${c.lumps.length ? `<p><b>Paid once:</b> ${c.lumps.map(l => `${H(l.name)}, about ${Mo(l.amount)}, ${l.pays === 'mortgage' ? 'pays off the mortgage' : l.pays === 'debt' ? `pays off ${H(l.debt_line || 'a debt')}` : `to ${H(c.surv)}, added to savings`} (${H(l.source)})`).join('; ')}.</p>` : ''}
      ${c.notCounted.length ? `<p><b>Not counted, and why:</b> ${c.notCounted.map(n => `${H(n.what)}: ${H(n.why)} (${H(n.source)})`).join('; ')}.</p>` : ''}
      <p><b>Retirement for ${H(c.surv)} alone:</b> with ${c.pensStop ? `${H(c.who)}’s pension${c.pensStop > 1 ? 's' : ''} stopped` : 'the pensions you have'} and spending at ${Math.round(c.share * 100)}% of what you planned together, the money ${lasts}.</p>
      ${c.contacts.length ? `<p class="nl-sv-sec">Who to contact, and what to ask</p>${c.contacts.map(x => `<div class="nl-sv-call">${H(x.institution)} ${b('Ask', 'a')}<br><span class="q">“${H(x.question.replace(/^["“]|["”]$/g, ''))}”</span></div>`).join('')}` : ''}
      <p class="nl-sv-small">I read ${c.files && c.files.files_checked ? `all ${c.files.files_checked} file${c.files.files_checked > 1 ? 's' : ''}` : 'your Papers (there are no files yet)'}. A planning picture from your numbers, not legal advice. No ID, account or policy numbers are shown.</p>
    </div>`;
  }
  window.nlCardHtml = function(c){
    if(!c) return '';
    if(c.type === 'survivorQ') return questionsHtml(c);
    if(c.type === 'survivor2') return answerHtml(c);
    return '';
  };

  // The assistant may PREPARE a pension; the person adds it with one press.
  NLP.addTool({
    def:{ name:'prepare_pension',
      description:'Prepare a pension for the person to add to their retirement plan. Nothing is saved: it shows on Future, Accounts marked Suggested, with an Add button. Use it when they tell you about a pension, or when a pension statement in their files states one. Amounts are SEK a month before tax.',
      input_schema:{ type:'object', properties:{
        name:{ type:'string', description:'Short name, e.g. "Allmän pension" or the provider.' },
        monthly_payout:{ type:'number', description:'SEK a month before tax.' },
        start_age:{ type:'integer', description:'Age it starts paying.' },
        end_age:{ type:'integer', description:'Only if it stops paying at an age; leave out for a lifelong pension.' },
        quote:{ type:'string', description:'The source’s own words the numbers came from, if any.' },
        source:{ type:'string', description:'Where the quote is from, e.g. the file name and page.' }
      }, required:['name','monthly_payout','start_age'], additionalProperties:false } },
    label:() => 'Preparing the pension',
    run(input){
      const pay = Math.round(Number(input.monthly_payout)), age = Math.round(Number(input.start_age));
      if(!(pay > 0)) return { error:'monthly_payout must be more than 0 (SEK a month before tax)' };
      if(!(age >= 40 && age <= 100)) return { error:'start_age must be between 40 and 100' };
      const end = input.end_age ? Math.round(Number(input.end_age)) : null;
      if(end != null && !(end > age)) return { error:'end_age must be after start_age' };
      U().penSug = { name:String(input.name || 'Pension').slice(0, 60), monthlyPayout:pay, startAge:age, endAge:end,
        quote:String(input.quote || '').slice(0, 240), source:String(input.source || '').slice(0, 120) };
      setTimeout(() => { if(NLP.isOn() && state.activePanel === P) NLP.renderPage(P); else NLP.refreshPanel(); }, 0);
      return { ok:true, note:'Shown on Future, Accounts marked Suggested, with an "Add this pension to my plan" button. Nothing is saved until they press it. Do not say it is saved or added.' };
    }
  });
  NLP.addSystem(`
- Pensions: you CAN prepare a pension with prepare_pension (name, SEK a month before tax, start age). It is shown on the Future page marked Suggested and the person presses Add. If you do not know the amount or the start age, ask, or look in their files and quote the words.`);

  // ── Shared reads ────────────────────────────────────────────────────────
  function runwayRows(n){
    const rx = state.retirementExpenses || [];
    const mult = n.mult || 1, taxPct = Math.round((n.taxRate || 0) * 100);
    const drawPct = n.nestEgg > 0 ? n.grossNeeded * 12 / n.nestEgg * 100 : null;
    const pens = pensions();
    return { rx, mult, taxPct, drawPct, pens };
  }
  function brickWhy(b){
    const ra = state.retirementAge;
    const trips = b.events.filter(e => e.type === 'trip'), pens = b.events.filter(e => e.type === 'pension');
    const isRet = (b.years || []).some(y => y.age === ra);
    let key = 'ok';
    if(b.anyShortfall) key = 'short';
    else if(b.anyDepleted) key = b.verdict === 'amber' ? 'penfund' : 'depleted';
    else if(isRet) key = 'ret';
    else if(pens.length) key = 'pension';
    else if(b.verdict === 'amber') key = 'spend';
    return { key, trips, pens, isRet };
  }
  const yrLabel = b => b.startYear === b.endYear ? String(b.startYear) : `${b.startYear}–${String(b.endYear).slice(2)}`;
  const ageLabel = b => b.startAge === b.endAge ? `Age ${b.startAge}` : `Age ${b.startAge}–${b.endAge}`;
  const WALL = 2;   // each part of the life wall is 2 years
  const wallData = () => getLifeWallData(WALL) || [];

  // ── Drawing ─────────────────────────────────────────────────────────────
  function render(host){
    ensurePlan();
    let tab = NLP.tabOf(P, 'runway'); if(!['runway','wall','accounts','networth'].includes(tab)) tab = 'runway';
    const actions = tab === 'accounts' ? NLP.addMenu('+ Add', [
        { icon:'bar-chart', label:'An account that grows', sub:'What it holds, what you add, growth a year', go:'NLF.accAdd()' },
        { icon:'shield', label:'A pension that pays', sub:'A set amount each month from an age', go:'NLF.penOpen()' },
        { icon:'inbox-tray', label:'A minPension file', sub:'The PDF is read on this device', go:'NLMP.start()' }])
      : tab === 'networth' ? ''
      : `<div class="nl-seg" role="group" aria-label="How to show it"><button type="button" aria-pressed="${tab === 'runway'}" onclick="NLP.view('nl-future','runway')">Line</button><button type="button" aria-pressed="${tab === 'wall'}" onclick="NLP.view('nl-future','wall')">Life wall</button></div>`;
    host.innerHTML = `<div class="nl-wrap nlf">${NLP.head({ title:'Future', panel:P, actions, tabs:[{ key:tab, on:true }] })}${tab === 'accounts' ? accountsHtml() : tab === 'networth' ? networthHtml() : tab === 'wall' ? wallHtml() : retireHtml()}</div>`;
    const tb = host.querySelector('#nlf-tbl'), wall = host.querySelector('#nlf-wall');
    if(tb) NLP.rows(tb, P, id => {
      const st = U(); id = String(id);
      if(id === 'spend' || id === 'sav' || tab === 'networth'){ st.open = st.open === id ? null : id; NLP.renderPage(P); if(st.open === 'sav') setTimeout(() => document.getElementById('nlf-sv-g')?.focus(), 60); return; }
      if(id === 'pension'){ NLP.view(P, 'accounts'); return; }
      if(id === 'gross' || id === 'draw' || id === 'pen-sug' || /^mp-/.test(id)) return;
      st.open = st.open === id ? null : id; NLP.renderPage(P);
    });
    if(wall) NLP.rows(wall, P, id => openBrick(id));
  }

  // ── Retirement: the line ────────────────────────────────────────────────
  NLP.kpiRow('nl-future/runway', () => retireKpis()); NLP.kpiRow('nl-future/wall', () => retireKpis());
  function retireKpis(){
    const cur = Number(state.currentAge) || 0, ra = Number(state.retirementAge) || 0, left = Math.max(0, ra - cur);
    return [NLP.kpis.odds("NLP.view('nl-future','change')"), NLP.kpis.lasts("NLP.view('nl-future','runway')"),
      NLP.kpi({ id:'work', icon:'footprints', tone:'steel', label:'Work left', value:left ? `${left} ${left === 1 ? 'year' : 'years'}` : 'None', note:left ? `from age ${cur}` : 'you have retired', graphic:NLP.track([ra ? cur / ra * 100 : 0, NLP.C.s]), go:"NLY.pick_row('retire')" }),
      NLP.kpis.wall("NLP.view('nl-future','wall')")];
  }
  function retireHtml(){
    const L = NLP.life.now(), st = U(), n = FE.retirement.numbers(), ra = state.retirementAge;
    const { rx, mult, taxPct, drawPct, pens } = runwayRows(n), empty = !rx.length || !n.totalExp;
    const alt = L.alt ? `<p class="nlf-wifres"><i class="dash"></i>Dashed: ${H(NLP.life.chip(L.alt.w))}. A trial, not saved. ${NLP.link('Take it off', 'NLP.today.wi()')}</p>` : '';
    let h = `<h2 class="nl-h2">${H(NLP.life.title(L.life))}</h2><span class="nl-sub2">Everything you own, in ${lens()}. An estimate.</span>${NLP.chartBox(NLP.life.chart(L, L.alt), 270, 'Everything you own, by age')}${alt}`;
    // What you live on then: the one table where the retirement spending is changed.
    const sv = v => atAge(v, ra), sug = st.penSug, sugN = sug ? whatIf(stt => { stt.externalAssets = (stt.externalAssets || []).concat([{ id:'nlf-sug', name:sug.name, monthlyPayout:sug.monthlyPayout, startAge:sug.startAge, endAge:sug.endAge, assetType:'pension' }]); }).n : null;
    const open = st.open === 'spend', sc = state.retirementScenario || 'baseline';
    const row = (id, icon, tone, name, sub, val, more, cls) => `<tr data-nl-row="${id}" class="${cls || ''}"><td>${NLP.cell(NLP.mk(icon, tone), name, sub, more)}</td><td class="r">${val}</td></tr>`;
    const rows = [
      row('spend', 'receipt', 'amber', 'What you’ll spend, after tax', rx.length ? `${rx.length} ${rx.length === 1 ? 'line' : 'lines'} on ${scName()}, press again to ${open ? 'close' : 'open'}` : 'No lines yet, press again to add one', M(sv(n.totalExp))),
      open ? `<tr class="nlf-openrow"><td colspan="2">${rxEditor(rx, mult)}</td></tr>` : '',
      row('gross', 'balance-scale', 'steel', 'Before tax', `About ${taxPct}% tax on what you take out`, M(sv(n.totalGross))),
      sug ? row('pension', 'shield', 'amber', 'From pensions', sug.quote ? `“${sug.quote}”` : `${sug.name}, from age ${sug.startAge}`, M(sv(sugN.pensionAvgMonthly)), `<span class="nl-inrow">${NLP.badge('Suggested', 'amber')} ${NLP.link('Add this pension', 'NLF.penSugAdd()')} ${NLP.link('Drop it', 'NLF.penSugDrop()')}</span>`, 'sug')
        : row('pension', 'shield', pens.length ? 'green' : 'amber', 'From pensions', pens.length ? `${pens.length} ${pens.length === 1 ? 'pension' : 'pensions'}, averaged over your retirement` : 'None added yet', M(sv(n.pensionAvgMonthly || 0))),
      row('draw', 'dollar-banknote', 'green', 'Taken from your savings', drawPct == null ? 'No savings counted yet' : `${pct(drawPct)} of your savings a year, ${drawPct <= 4 ? 'under' : 'over'} the 4% rule of thumb`, (sug ? `<span class="nl-was">${M(sv(n.grossNeeded))}</span> ` : '') + M(sv(sug ? sugN.grossNeeded : n.grossNeeded)), '', 'tot'),
    ];
    h += `<section class="nl-block"><div class="nlf-hrow"><h2 class="nl-h2">${empty ? 'Add what you’ll spend when retired' : 'What you’ll live on, each month'}</h2><div class="nl-seg" role="group" aria-label="Lifestyle in retirement">${Object.keys(SC).map(k => `<button type="button" aria-pressed="${k === sc}" onclick="NLF.scen('${k}')">${SC[k]}</button>`).join('')}</div></div><div class="nl-tbl-wrap"><table class="nl-tbl" id="nlf-tbl"><thead><tr><th>From age ${ra}</th><th class="r">Each month</th></tr></thead><tbody>${rows.join('')}</tbody></table></div></section>`;
    return h;
  }
  function rxEditor(rx, mult){
    const r = rx.map((e, i) => `<div class="nlf-rx"><input type="text" id="nlf-rx-n-${i}" value="${H(e.name)}" aria-label="Line name" onchange="NLF.rxSet(${i},'name',this.value)"><input type="text" inputmode="decimal" class="nl-num-in" id="nlf-rx-a-${i}" value="${toDisp(e.amount)}" aria-label="${H(e.name)}, ${H(sym())} a month" onchange="NLF.rxSet(${i},'amount',this.value)"><span class="nlf-u">${H(sym())} a month</span>${NLP.link('Remove', `NLF.rxDel(${i})`)}</div>`).join('');
    return `<div class="nlf-ed"><p class="nlf-edh">Baseline amounts, after tax, in today’s money.${mult !== 1 ? ` ${scName()} uses them ×${mult}.` : ''}</p>${r}<div class="nl-inrow">${NLP.link('+ Add a line', 'NLF.rxAdd()')}${NLP.link('Done', 'NLF.rxClose()')}</div></div>`;
  }
  NLF.rxOpen = () => { const st = U(); if(state.activePanel !== P || st.tab !== 'runway') NLP.view(P, 'runway'); st.chosen = 'spend'; st.open = 'spend'; NLP.renderPage(P); };
  NLF.rxClose = () => { U().open = null; NLP.renderPage(P); };
  NLF.rxSet = (i, f, v) => {
    const e = (state.retirementExpenses || [])[i]; if(!e) return;
    if(f === 'name'){ const nv = String(v || '').trim(); if(!nv || nv === e.name) return; const old = e.name; change(`${old} renamed to ${nv}`, ['retirementExpenses'], s => { s.retirementExpenses[i].name = nv; }); return; }
    if(noNum(v)) return;
    const amt = Math.max(0, Math.round(fromDisp(v)));
    if(amt === Math.round(e.amount) || parseMoney(v) === toDisp(e.amount)) return;
    change(`${e.name}: ${M(e.amount)} → ${M(amt)} a month`, ['retirementExpenses'], s => { s.retirementExpenses[i].amount = amt; });
  };
  NLF.rxDel = i => { const e = (state.retirementExpenses || [])[i]; if(!e) return; document.querySelectorAll('#panel-' + P + ' .nlf-rx input[id]').forEach(x => x.removeAttribute('id')); change(`${e.name} removed`, ['retirementExpenses'], s => { s.retirementExpenses.splice(i, 1); }); };
  NLF.rxAdd = () => {
    change('New spending line added', ['retirementExpenses'], s => { if(!Array.isArray(s.retirementExpenses)) s.retirementExpenses = []; s.retirementExpenses.push({ id:genId(), name:'New line', amount:0, type:'variable', icon:'💸' }); });
    const st = U(); st.chosen = 'spend'; st.open = 'spend';
    setTimeout(() => { const i = (state.retirementExpenses || []).length - 1; const el = document.getElementById('nlf-rx-n-' + i); if(el){ el.focus(); el.select(); } }, 120);
  };

  // ── Accounts ────────────────────────────────────────────────────────────

  // ── Net worth over time ────────────────────────────────────────────────
  // state.home = { value, mortgage } in SEK (what the home is worth, what is
  // still owed). state.nwHistory = [{ m:'YYYY-MM', total, savings, invest,
  // home, mortgage, parts:{ id: balance } }]: the current month's entry
  // follows the latest values; once the month is over it stays as it was.
  // Months added by hand carry manual:true and only a total.
  const homeOf = () => { const h = state.home && typeof state.home === 'object' ? state.home : {}; return { value:Math.max(0, Number(h.value) || 0), mortgage:Math.max(0, Number(h.mortgage) || 0) }; };
  const ymOf = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  const monthWords = m => { const [y, mo] = String(m).split('-').map(Number); return new Date(y, mo - 1, 1).toLocaleDateString('en-GB', { month:'short', year:'numeric' }); };
  function nwNow(){
    const parts = {}, inv = investments();
    // Money plan savings are money still to come, so they count as 0 today;
    // only what the person says is saved so far counts (kept as "saved", since
    // nwRepair below takes "savings" out of old months). Counting the rest of
    // this year's target here made net worth fall every month and jump each January.
    const savings = 0, saved = Math.round(savedSoFar());
    if(saved) parts.sav = saved;
    inv.forEach(a => { parts[a.id] = Math.max(0, Number(a.balance) || 0); });
    const invest = inv.reduce((t, a) => t + parts[a.id], 0), h = homeOf();
    if(h.value) parts.home = h.value; if(h.mortgage) parts.mortgage = -h.mortgage;
    return { total:Math.round(saved + invest + h.value - h.mortgage), savings, ...(saved ? { saved } : {}), invest:Math.round(invest), home:Math.round(h.value), mortgage:Math.round(h.mortgage), parts };
  }
  // Earlier versions counted the rest of the year's savings target as money
  // already owned. Take that part back out of the months already kept.
  function nwRepair(){
    if(!Array.isArray(state.nwHistory)) return;
    state.nwHistory.forEach(e => { if(!e || e.manual || !(Number(e.savings) > 0)) return;
      e.total = Math.round((Number(e.total) || 0) - Number(e.savings)); e.savings = 0; if(e.parts) delete e.parts.sav; });
  }
  function nwHist(){ nwRepair(); return (Array.isArray(state.nwHistory) ? state.nwHistory : []).filter(e => e && /^\d{4}-\d{2}$/.test(e.m) && Number.isFinite(+e.total)).sort((a, b) => a.m.localeCompare(b.m)); }
  NLP.kpiRow('nl-future/networth', () => {
    const h = nwHist(), n = nwNow(), C = NLP.C, home = homeOf().value, owed = homeOf().mortgage, total = Number(n.total) || 0, first = h.find(e => e.m !== ymOf(new Date())), gross = Math.max(1, total + owed);
    const sv = Math.round(Math.max(0, gross - home) / gross * 100), ch = first && Number(first.total) > 0 ? Math.round((total / first.total - 1) * 100) : null;
    return [
      NLP.kpi({ icon:'bar-chart', tone:'green', label:'Works for retirement', value:sv + '%', note:'of what you own, in accounts', graphic:NLP.track([sv, C.g]) }),
      NLP.kpi({ icon:'office-building', tone:home ? 'steel' : 'amber', label:'Your home', value:home ? (100 - sv) + '%' : 'Not counted', note:home ? 'of what you own' : 'add what it is worth', noteTone:home ? 'grey' : 'amber', graphic:NLP.track([home ? 100 - sv : 0, C.s]), go:"NLF.accOpen('home')" }),
      owed ? NLP.kpi({ icon:'balance-scale', tone:'violet', label:'Still owed', value:Math.round(owed / gross * 100) + '%', note:'of what you own', graphic:NLP.track([Math.min(100, owed / gross * 100), C.v]), go:"NLF.accOpen('mortgage')" })
        : NLP.kpi({ icon:'calendar', tone:'violet', label:'Change so far', value:ch == null ? 'New' : (ch < 0 ? '−' : '+') + Math.abs(ch) + '%', note:ch == null ? 'the first month is kept now' : `since ${monthWords(first.m)}`, graphic:NLP.track([ch == null ? 0 : Math.min(100, Math.abs(ch)), ch < 0 ? C.r : C.v]) }),
    ];
  });
  // Write this month's entry (only if something changed, so a save is not needed every time).
  function nwSnapshot(){
    if(typeof FE === 'undefined' || !FE.projection) return;
    const m = ymOf(new Date()), now = nwNow();
    if(!Array.isArray(state.nwHistory)) state.nwHistory = [];
    const i = state.nwHistory.findIndex(e => e && e.m === m && !e.manual);
    const entry = Object.assign({ m }, now);
    if(i >= 0){ if(JSON.stringify(state.nwHistory[i]) === JSON.stringify(entry)) return; state.nwHistory[i] = entry; }
    else { state.nwHistory = state.nwHistory.filter(e => !(e && e.m === m)); state.nwHistory.push(entry); }
    state.nwHistory.sort((a, b) => a.m.localeCompare(b.m));
    save();
  }
  setTimeout(() => { try { nwSnapshot(); } catch(_){} }, 3000);
  function nwChart(w, h, hist){
    const pts = hist.map((e, i) => [i, +e.total]);
    const lo = Math.min(0, ...pts.map(p => p[1])), hi = Math.max(1, ...pts.map(p => p[1]));
    const tk = NLP.ticks(lo >= 0 ? Math.max(0, lo - (hi - lo) * 0.15) : lo, hi * 1.06, 3, v => v ? MS(v) : '0');
    const n = pts.length, step = n > 18 ? 6 : n > 8 ? 3 : 1;
    // Month names only; the first label also says the year. The right margin holds the latest value.
    const xt = hist.map((e, i) => (i % step === 0 && n - 1 - i >= Math.max(1, step / 2)) || i === n - 1 ? [i, i === 0 ? monthWords(e.m) : monthWords(e.m).replace(/ \d{4}$/, '')] : null).filter(Boolean);
    return NLP.chart({ w, h, x:[0, Math.max(1, n - 1)], y:[tk.min, tk.max], yt:tk.ticks, xt, pad:{ l:58, r:64, t:12, b:24 }, label:'Net worth, month by month',
      hover:{ n, x:i => i, title:i => monthWords(hist[i].m) + (hist[i].manual ? ' (added by hand)' : ''), rows:i => [{ name:'Net worth', value:M(hist[i].total), color:'var(--nl-accent)' }], y:i => [{ v:hist[i].total, color:'var(--nl-accent)' }] },
      draw:k => (n > 1 ? `<path d="${k.area(pts, tk.min)}" fill="var(--nl-accent)" fill-opacity=".10"/><path d="${k.line(pts)}" fill="none" stroke="var(--nl-accent)" stroke-width="2.2"/>` : '')
        + pts.map((p, i) => `<circle cx="${k.sx(p[0]).toFixed(1)}" cy="${k.sy(p[1]).toFixed(1)}" r="3.2" fill="#fff" stroke="var(--nl-accent)" stroke-width="2"${hist[i].manual ? ' stroke-dasharray="2 2"' : ''}/>`).join('')
        + `<text class="lab" x="${(k.sx(pts[n - 1][0]) + 8).toFixed(1)}" y="${(k.sy(pts[n - 1][1]) + 4).toFixed(1)}">${H(MS(pts[n - 1][1]))}</text>` });
  }
  function nwCard(){
    const hist = nwHist(), st = U();
    const first = hist[0], last = hist[hist.length - 1];
    let title = 'Where you’ve been: the line starts this month.';
    if(hist.length > 1){ const d = last.total - first.total; title = `Where you’ve been: ${d >= 0 ? 'up' : 'down'} ${MS(Math.abs(d))} since ${monthWords(first.m)}.`; }
    const h = homeOf();
    const what = h.value || h.mortgage ? 'Savings, investments and your home, minus the mortgage' : 'Savings and investments (add your home and mortgage below)';
    const form = st.nwAdd ? `<div class="nlf-ed nlf-acc nlf-nwadd">
        <label>Month<input type="month" id="nlf-nw-m" max="${ymOf(new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1))}"></label>
        <label>Net worth then<input type="text" inputmode="decimal" class="nl-num-in" id="nlf-nw-v"><span class="nlf-u">${H(sym())}</span></label>
        <div class="nl-inrow">${NLP.pill('Add this month', 'NLF.nwAdd()')}${NLP.link('Cancel', 'NLF.nwForm()')}</div></div>` : '';
    return NLP.card(null, null, `<h2 class="nl-ct">${H(title)}</h2><p class="nl-cs">${H(what)}, kept each month. ${hist.length ? `${hist.length} month${hist.length > 1 ? 's' : ''} so far.` : ''}</p>${hist.length ? NLP.chartBox((w, hh) => nwChart(w, hh, hist), 240, 'Net worth, month by month') : NLP.empty('The first month is kept a few seconds after Horizon opens.')}<div class="nl-inrow nlf-nw-links">${st.nwAdd ? '' : NLP.link('Add an earlier month', 'NLF.nwForm()')}</div>${form}`);
  }

  // Every pot, biggest at retirement first. Colours follow the order, as in the number card.
  const AC = ['#1F4D3B','#3A8A62','#6F86BF','#D9982F','#9DB0D3','#B7892F','#A9D3C4','#7C8FB8'];
  function pots(){
    const proj = getProjection(), y = proj.length - 1, last = proj[y] || null, at = v => last ? fromNom(v, y) : 0;
    const add = (FE.months && FE.months.current && FE.months.current() && FE.months.current().savings) || state.baseSavings || 0;
    const list = [{ id:'sav', name:'Savings from Money', sub:`Saving each month, ${pct(state.growthRate || 0)} growth${savedSince() ? `, typed in ${monthLong(savedSince())}` : ''}`, now:savedSoFar(), add, then:last ? at(last.appSavings) : 0 }]
      .concat(investments().map(a => ({ id:a.id, a, name:a.name, sub:`${a.accountType === 'isk' ? 'ISK' : /\bitp|occupational|tjänstepension|work pension/i.test(a.name || '') ? 'Work pension pot' : 'Investment'}, ${pct(a.growthRate ?? state.growthRate ?? 0)} growth${a.owner === 'spouse' ? ', your partner’s' : a.owner === 'joint' ? ', both of yours' : ''}`, now:Number(a.balance) || 0, add:Number(a.monthlyContribution) || 0, then:last ? at((last.perAccount || {})[a.id] || 0) : Number(a.balance) || 0 })));
    list.sort((a, b) => b.then - a.then).forEach((x, i) => { x.col = AC[i % AC.length]; });
    const sum = list.reduce((t, x) => t + Math.max(0, x.then), 0); list.forEach(x => { x.share = sum > 0 ? Math.round(x.then / sum * 100) : 0; });
    return list;
  }
  NLP.potList = () => pots();
  NLP.kpiRow('nl-future/accounts', () => {
    const list = pots(), big = list[0], fed = list.filter(x => x.add > 0).length, pens = pensions(), ra = state.retirementAge, C = NLP.C;
    const pay = pens.reduce((t, p) => t + (Number(p.monthlyPayout) || 0), 0);
    return [
      NLP.kpi({ id:'big', icon:'star', tone:'green', label:`Biggest at ${ra}`, value:big.then > 0 ? big.share + '%' : 'None yet', note:big.then > 0 ? big.name : 'add an account', noteTone:big.then > 0 ? 'green' : 'amber', graphic:NLP.track(...list.map(x => [x.share, x.col])), go:`NLF.pickAcc('${NLX.js(big.id)}')` }),
      NLP.kpi({ id:'add', icon:'bar-chart', tone:'steel', label:'Being added to', value:`${fed} of ${list.length}`, note:'accounts get money each month', graphic:NLP.cells(list.slice().sort((a, b) => (b.add > 0) - (a.add > 0)).map(x => x.add > 0 ? C.s : C.n)), go:`NLF.pickAcc('${NLX.js((list.find(x => x.add > 0) || big).id)}')` }),
      NLP.kpi({ id:'pens', icon:'shield', tone:pens.length ? 'green' : 'amber', label:'Pensions counted', value:pens.length ? String(pens.length) : 'None', note:pens.length ? `${MS(pay)} a month before tax` : 'your odds are likely too low', noteTone:pens.length ? 'green' : 'amber', graphic:NLP.track([pens.length ? 100 : 0, pens.length ? C.g : C.a]), go:pens.length ? `NLF.pickAcc('${NLX.js(pens[0].id)}')` : 'NLF.penOpen()' }),
    ];
  });
  function accountsHtml(){
    const st = U(), pens = pensions(), ra = state.retirementAge, list = pots();
    if(!st.penForm && !(window.NLMP && NLMP.active())) NLP.firstRow(P, list.map(x => x.id).concat(pens.map(p => p.id)));
    const sw = c => `<span class="nlf-sw" style="background:${c}"></span>`, ed = html => `<tr class="nlf-openrow"><td colspan="4">${html}</td></tr>`;
    const edSav = () => `<div class="nlf-ed nlf-acc">
        <label>Saved so far<input type="text" inputmode="decimal" class="nl-num-in" id="nlf-sv-n" value="${toDisp(savedSoFar())}" onchange="NLF.savNow(this.value)"><span class="nlf-u">${H(sym())}</span></label>
        <label>Growth<input type="text" inputmode="decimal" class="nl-num-in nlf-short" id="nlf-sv-g" value="${state.growthRate ?? 0}" onchange="NLF.savGrowth(this.value)"><span class="nlf-u">% a year</span></label>
        <p class="nlf-sv-note">Saved so far is money you already have that is not in another account below. What you add each month comes from Money, This month. The amount stays as you typed it, so update it now and then.</p>
        <div class="nl-inrow">${NLP.link('Done', 'NLF.accClose()')}</div></div>`;
    const edAcc = a => `<div class="nlf-ed nlf-acc">
        <label class="nlf-wide">Name<input type="text" id="nlf-ac-n-${H(a.id)}" value="${H(a.name)}" onchange="NLF.accSet('${H(a.id)}','name',this.value)"></label>
        <label>Balance now<input type="text" inputmode="decimal" class="nl-num-in" id="nlf-ac-b-${H(a.id)}" value="${toDisp(a.balance)}" onchange="NLF.accSet('${H(a.id)}','balance',this.value)"><span class="nlf-u">${H(sym())}</span></label>
        <label>Added a month<input type="text" inputmode="decimal" class="nl-num-in" id="nlf-ac-c-${H(a.id)}" value="${toDisp(a.monthlyContribution)}" onchange="NLF.accSet('${H(a.id)}','monthlyContribution',this.value)"><span class="nlf-u">${H(sym())}</span></label>
        <label>Growth<input type="text" inputmode="decimal" class="nl-num-in nlf-short" id="nlf-ac-g-${H(a.id)}" value="${a.growthRate ?? state.growthRate}" onchange="NLF.accSet('${H(a.id)}','growthRate',this.value)"><span class="nlf-u">% a year</span></label>
        ${whoRow(a, true)}
        <div class="nl-inrow">${NLP.link('Remove this account', `NLF.accDel('${H(a.id)}')`)}${NLP.link('Done', 'NLF.accClose()')}</div></div>`;
    const edPen = p => `<div class="nlf-ed nlf-acc">
        <label class="nlf-wide">Name<input type="text" id="nlf-pe-n-${H(p.id)}" value="${H(p.name)}" onchange="NLF.accSet('${H(p.id)}','name',this.value)"></label>
        <label>Pays a month<input type="text" inputmode="decimal" class="nl-num-in" id="nlf-pe-p-${H(p.id)}" value="${toDisp(p.monthlyPayout)}" onchange="NLF.accSet('${H(p.id)}','monthlyPayout',this.value)"><span class="nlf-u">${H(sym())} before tax</span></label>
        <label>From age<input type="text" inputmode="numeric" class="nl-num-in nlf-short" id="nlf-pe-a-${H(p.id)}" value="${p.startAge ?? ra}" onchange="NLF.accSet('${H(p.id)}','startAge',this.value)"></label>
        <label>Income tax<input type="text" inputmode="decimal" class="nl-num-in nlf-short" id="nlf-pe-t-${H(p.id)}" value="${state.pensionTaxRate ?? 25}" onchange="NLF.penTax(this.value)"><span class="nlf-u">% on all pensions</span></label>
        ${whoRow(p, false)}
        <div class="nl-inrow">${NLP.link('Remove this pension', `NLF.accDel('${H(p.id)}')`)}${NLP.link('Done', 'NLF.accClose()')}</div></div>`;
    const edNew = () => `<div class="nlf-ed nlf-acc">
        <label class="nlf-wide">Name<input type="text" id="nlf-pn-name" placeholder="e.g. Allmän pension" value=""></label>
        <label>Pays a month<input type="text" inputmode="decimal" class="nl-num-in" id="nlf-pn-pay" value=""><span class="nlf-u">${H(sym())} before tax</span></label>
        <label>From age<input type="text" inputmode="numeric" class="nl-num-in nlf-short" id="nlf-pn-age" value="${ra}"></label>
        <div class="nl-inrow">${NLP.pill('Add this pension', 'NLF.penAddForm()')}${NLP.link('Cancel', 'NLF.penShowForm()')}</div></div>`;
    let rows = list.map(x => `<tr data-nl-row="${H(x.id)}"><td>${NLP.cell(sw(x.col), x.name, x.sub)}</td><td class="r nl-hide">${H(M(x.now))}</td><td class="r nl-hide">${H(M(x.add))}</td><td class="r">${H(M(x.then))}</td></tr>` + (String(st.open) === String(x.id) ? ed(x.a ? edAcc(x.a) : edSav()) : '')).join('');
    rows += pens.map(p => `<tr data-nl-row="${H(p.id)}"><td>${NLP.cell(sw('var(--nlf-amber)'), p.name, `Pension, from age ${p.startAge ?? ra}${p.endAge ? ` to ${p.endAge}` : ', for life'}${p.owner === 'spouse' ? ', your partner’s' : ''}`)}</td><td class="r nl-hide"></td><td class="r nl-hide"></td><td class="r">${H(M(p.monthlyPayout))}<span class="sub">a month</span></td></tr>` + (String(st.open) === String(p.id) ? ed(edPen(p)) : '')).join('');
    if(st.penSug){ const g = st.penSug; rows += `<tr data-nl-row="pen-sug" class="sug"><td>${NLP.cell(sw('var(--nlf-amber)'), g.name, g.quote ? `“${g.quote}”` : `Pays from age ${g.startAge}`, `<span class="nl-inrow">${NLP.badge('Suggested', 'amber')} ${NLP.link('Add this pension', 'NLF.penSugAdd()')} ${NLP.link('Drop it', 'NLF.penSugDrop()')}</span>`)}</td><td class="r nl-hide"></td><td class="r nl-hide"></td><td class="r">${H(M(g.monthlyPayout))}<span class="sub">a month</span></td></tr>`; }
    if(st.penForm) rows += `<tr data-nl-row="pen-none"><td>${NLP.cell(sw('var(--nlf-amber)'), 'New pension', 'What it pays you each month, before tax')}</td><td class="r nl-hide"></td><td class="r nl-hide"></td><td></td></tr>` + ed(edNew());
    // Pensions read from a minPension file, highlighted until saved (nl/x-minpension.js).
    if(window.NLMP && NLMP.active()) rows = NLMP.rows() + rows;
    return `<div class="nl-tbl-wrap"><table class="nl-tbl nlf-acct" id="nlf-tbl"><thead><tr><th>Account, biggest at ${ra} first</th><th class="r nl-hide">Now</th><th class="r nl-hide">Added a month</th><th class="r">At ${ra}</th></tr></thead><tbody>${rows}</tbody></table></div><p class="nl-flinks">${NLP.link('Net worth, with your home and mortgage', "NLP.view('nl-future','networth')")}</p>`;
  }
  // ── Net worth (behind a link under Accounts): where you have been, and the home ──
  function networthHtml(){
    const st = U(), proj = getProjection(), list = pots(), ra = state.retirementAge, hm = homeOf();
    const series = list.map(x => ({ id:x.id, name:x.name, col:x.col, vals:proj.map((p, y) => fromNom(x.id === 'sav' ? p.appSavings : (p.perAccount || {})[x.id] || 0, y)) }));
    const grow = proj.length > 1 ? NLP.card(null, null, `<h2 class="nl-ct">Where you’re going, to ${ra}</h2><p class="nl-cs">Each account, stacked, in ${lens()}. An estimate.</p>${NLP.chartBox((w, h) => accChart(w, h, proj, series), 240, 'Accounts growing to retirement')}`) : '';
    const rows = [['home', 'Home', 'What it is worth today', hm.value, 'value'], ['mortgage', 'Mortgage', 'Still owed', hm.mortgage, 'mortgage']].map(([id, name, label, v, field]) =>
      `<tr data-nl-row="${id}"><td>${NLP.cell(NLP.mk(id === 'home' ? 'office-building' : 'balance-scale', id === 'home' ? 'steel' : 'amber'), name, id === 'home' ? 'Counts in net worth only, not in the money for retirement' : 'Taken off your net worth')}</td><td class="r">${v ? (id === 'mortgage' ? '−' : '') + H(M(v)) : 'Not set'}</td></tr>` + (st.open === id ? `<tr class="nlf-openrow"><td colspan="2"><div class="nlf-ed nlf-acc">
        <label>${label}<input type="text" inputmode="decimal" class="nl-num-in" id="nlf-hm-${id}" value="${v ? toDisp(v) : ''}" onchange="NLF.homeSet('${field}',this.value)"><span class="nlf-u">${H(sym())}</span></label>
        <p class="nlf-sv-note">${id === 'home' ? 'Counts in net worth only, not in the money for retirement.' : 'What is left to pay on the loan, from your bank.'}</p>
        <div class="nl-inrow">${NLP.link('Done', 'NLF.accClose()')}</div></div></td></tr>` : '')).join('');
    return `<div class="nl-two nlf-two">${nwCard()}${grow}</div><div class="nl-tbl-wrap"><table class="nl-tbl" id="nlf-tbl"><thead><tr><th>Your home</th><th class="r">Now</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }
  function accChart(w, h, proj, series){
    const n = proj.length, ages = proj.map(p => p.age);
    const totals = ages.map((_, i) => series.reduce((s, x) => s + Math.max(0, x.vals[i]), 0));
    const tk = NLP.ticks(0, Math.max(1, ...totals) * 1.05, 4, v => v ? MS(v) : '0');
    const wide = w > 560, padR = wide ? 160 : 14;
    const a0 = ages[0], a1 = ages[n - 1], span = a1 - a0;
    const step = span > 30 ? 10 : span > 12 ? 5 : span > 6 ? 2 : 1;
    const xt = [[a0, String(a0)]]; for(let a = Math.ceil((a0 + 1) / step) * step; a < a1; a += step) if(a - a0 >= step * 0.6 && a1 - a >= step * 0.6) xt.push([a, String(a)]); xt.push([a1, String(a1)]);
    return NLP.chart({ w, h, x:[a0, a1], y:[tk.min, tk.max], yt:tk.ticks, xt, pad:{ l:58, r:padR, t:12, b:24 }, label:'Accounts growing to retirement',
      hover:{ n, x:i => ages[i], title:i => `Age ${ages[i]} · ${M(totals[i])} in all`,
        rows:i => series.map(x => ({ name:x.name, value:M(Math.max(0, x.vals[i])), color:x.col })).reverse() },
      draw:({ sx, sy }) => {
        let lower = ages.map(() => 0), g = '', labs = [];
        series.forEach(s => {
          const upper = ages.map((_, i) => lower[i] + Math.max(0, s.vals[i]));
          const d = ages.map((a, i) => (i ? 'L' : 'M') + sx(a).toFixed(1) + ' ' + sy(upper[i]).toFixed(1)).join('') + ages.slice().reverse().map((a, j) => 'L' + sx(a).toFixed(1) + ' ' + sy(lower[n - 1 - j]).toFixed(1)).join('') + 'Z';
          g += `<path d="${d}" fill="${s.col}" opacity=".85"/>`;
          const end = upper[n - 1] - lower[n - 1];
          if(end > 0) labs.push({ y:sy((upper[n - 1] + lower[n - 1]) / 2) + 4, t:`${ellip(s.name, 14)} ${MS(end)}` });
          lower = upper;
        });
        if(wide && labs.length){
          // Keep the end labels apart (at least 15px), inside the chart.
          labs.sort((a, b) => b.y - a.y);
          const bottom = sy(0) - 2, top = 14;
          for(let i = 0; i < labs.length; i++){ if(i === 0) labs[i].y = Math.min(labs[i].y, bottom); else labs[i].y = Math.min(labs[i].y, labs[i - 1].y - 15); }
          if(labs[labs.length - 1].y < top){ const shift = top - labs[labs.length - 1].y; labs.forEach(l => { l.y += shift; }); }
          g += labs.map(l => `<text class="lab" x="${(sx(a1) + 8).toFixed(1)}" y="${l.y.toFixed(1)}">${H(l.t)}</text>`).join('');
        }
        return g;
      } });
  }
  NLF.pickAcc = id => NLP.choose(P, id);
  NLF.accAdd = () => {
    if(state.activePanel !== P || U().tab !== 'accounts') NLP.view(P, 'accounts');
    const id = genId();
    if(change('New account added', ['externalAssets'], s => { if(!Array.isArray(s.externalAssets)) s.externalAssets = []; s.externalAssets.push({ id, name:'New account', balance:0, monthlyContribution:0, growthRate:7, accountType:'standard', taxRate:30, assetType:'investment' }); })){
      const st = U(); st.chosen = id; st.open = id;
      setTimeout(() => { const el = document.getElementById('nlf-ac-n-' + id); if(el){ el.focus(); el.select(); } }, 120);
    }
  };
  // An emptied box, or letters, is not 0: say so and put the old value back.
  const noNum = v => { if(/\d/.test(String(v == null ? '' : v))) return false; NLP.toast('Type a number. Nothing was changed.', 'warn'); NLP.renderPage(P); return true; };
  // Saved, undone or changed in Your plan: this month's kept net worth follows, and the box forgets what was typed.
  NLF.savFollow = () => {
    const e = (Array.isArray(state.nwHistory) ? state.nwHistory : []).find(x => x && x.m === ymOf(new Date()));
    if(e && !e.manual && Math.round(Number(e.saved) || 0) !== Math.round(savedSoFar())) try { nwSnapshot(); } catch(_){}
    const i = document.getElementById('nlf-sv-n'); if(i) i.removeAttribute('id');
  };
  NLF.savNow = v => {
    if(noNum(v)) return;
    if(/^\s*[-−]/.test(v)){ NLP.toast('Type 0 or more. Nothing was changed.', 'warn'); const i = document.getElementById('nlf-sv-n'); if(i) i.value = toDisp(savedSoFar()); return; }
    const was = savedSoFar(), nv = Math.max(0, Math.round(fromDisp(v)));
    if(nv === Math.round(was) || parseMoney(v) === toDisp(was)) return;
    NLP.record(`Saved so far ${M(was)} → ${M(nv)}`, s => { s.savingsNow = nv; NLF.savSeen(s, nv); });
  };
  NLF.savSeen = (s, v) => { s.savingsSeen = { v, m:ymOf(new Date()) }; };
  // Typed in an earlier month: it does not grow by itself, so say so. '' while it is this month's.
  const monthLong = k => `${NLFX.monthLong(k)} ${k.slice(0, 4)}`;
  NLF.savOld = () => { const m = savedSince(); return m && m < ymOf(new Date()) ? monthLong(m) : ''; };
  // From Next 12 months: straight to the box.
  NLF.savOpen = () => { NLP.view(P, 'accounts'); const st = U(); st.chosen = 'sav'; st.open = 'sav'; NLP.renderPage(P); setTimeout(() => { const e = document.getElementById('nlf-sv-n'); if(e){ e.scrollIntoView({ block:'center' }); e.focus(); e.select(); } }, 120); };
  NLP.homeOf = () => homeOf();
  NLF.savGrowth = v => {
    if(noNum(v)) return;
    const nv = Math.round(parseNum(v) * 10) / 10;
    if(!(nv >= 0 && nv <= 30)){ NLP.toast('Growth must be between 0% and 30% a year.', 'warn'); return; }
    if(nv === Number(state.growthRate)) return;
    change(`Savings growth ${pct(state.growthRate || 0)} → ${pct(nv)}`, ['growthRate'], s => { s.growthRate = nv; });
  };
  NLF.penTax = v => {
    if(noNum(v)) return;
    const nv = Math.round(parseNum(v) * 10) / 10;
    if(!(nv >= 0 && nv <= 90)){ NLP.toast('Pension tax must be between 0% and 90%.', 'warn'); return; }
    if(nv === Number(state.pensionTaxRate ?? 25)) return;
    change(`Income tax on pensions ${pct(state.pensionTaxRate ?? 25)} → ${pct(nv)}`, ['pensionTaxRate'], s => { s.pensionTaxRate = nv; });
  };
  // Whose is it? Used when one of you dies: that person's pensions stop and
  // nothing more is paid into their accounts. Joint accounts carry on.
  const youName = () => String(state.userName || '').trim() || 'You';
  function whoRow(a, joint){
    const cur = a.owner === 'spouse' ? 'spouse' : a.owner === 'joint' && joint ? 'joint' : a.owner === 'me' ? 'me' : '';
    const opts = [['me', youName()], ['spouse', 'Your partner']].concat(joint ? [['joint', 'Both']] : []);
    return `<div class="nlf-who"><span>Whose</span><span class="nlf-who-b">${opts.map(([k, l]) => `<button type="button" class="nl-gp${cur === k ? ' on' : ''}" aria-pressed="${cur === k}" onclick="NLF.accSet('${H(a.id)}','owner','${k}')">${H(l)}</button>`).join('')}</span>${cur ? '' : '<em>Not set yet</em>'}</div>`;
  }
  NLF.accClose = () => { U().open = null; NLP.renderPage(P); };
  NLF.accSet = (id, f, v) => {
    const a = (state.externalAssets || []).find(x => x.id === id); if(!a) return;
    const idx = state.externalAssets.indexOf(a);
    let nv, label;
    if(f === 'owner'){ nv = ['me','spouse','joint'].includes(v) ? v : 'me'; if(a.owner === nv) return; change(`${a.name} belongs to ${nv === 'me' ? youName() : nv === 'spouse' ? 'your partner' : 'both of you'}`, ['externalAssets'], s => { s.externalAssets[idx].owner = nv; }); return; }
    if(f !== 'name' && noNum(v)) return;
    if(f === 'name'){ nv = String(v || '').trim(); if(!nv || nv === a.name) return; label = `${a.name} renamed to ${nv}`; }
    else if(f === 'growthRate'){ nv = Math.round(parseNum(v) * 10) / 10; if(!(nv >= -10 && nv <= 30)){ NLP.toast('Growth must be between −10% and 30% a year.', 'warn'); return; } if(nv === (a.growthRate ?? state.growthRate)) return; label = `${a.name}: growth ${pct(a.growthRate ?? state.growthRate)} → ${pct(nv)}`; }
    else if(f === 'startAge'){ nv = Math.round(parseNum(v)); if(!(nv >= 40 && nv <= 100)){ NLP.toast('The start age must be between 40 and 100.', 'warn'); return; } if(nv === a.startAge) return; label = `${a.name}: pays from age ${nv}`; }
    else { nv = Math.max(0, Math.round(fromDisp(v))); if(nv === Math.round(a[f] || 0) || parseMoney(v) === toDisp(a[f] || 0)) return;
      const what = { balance:'balance', monthlyContribution:'added a month', monthlyPayout:'pays a month' }[f] || f;
      label = `${a.name}: ${what} ${M(a[f] || 0)} → ${M(nv)}`; }
    change(label, ['externalAssets'], s => { s.externalAssets[idx][f] = nv; });
  };
  NLF.accDel = id => {
    const a = (state.externalAssets || []).find(x => x.id === id); if(!a) return;
    document.querySelectorAll('#panel-' + P + ' .nlf-ed input[id]').forEach(x => x.removeAttribute('id'));
    if(change(`${a.name} removed`, ['externalAssets'], s => { s.externalAssets = s.externalAssets.filter(x => x.id !== id); })){ const st = U(); st.chosen = null; st.open = null; }
  };

  // ── Life wall ───────────────────────────────────────────────────────────
  function wallHtml(){
    const bricks = wallData(), ok = bricks.filter(b => b.verdict === 'green').length;
    const cells = bricks.map(b => { const isRet = brickWhy(b).isRet, v = FE.display.pick(b.realEndNetWorth, b.endNetWorth);
      return `<div class="nlf-brick ${b.verdict}" data-nl-row="${b.startYear}" aria-label="${H(ageLabel(b))}, ${H(yrLabel(b))}, ${H(MS(v))}, ${H({ green:'holds', amber:'to watch', red:'runs short' }[b.verdict] || '')}"><b>${b.startAge === b.endAge ? b.startAge : `${b.startAge}–${b.endAge}`}</b><span class="v">${H(MS(v).replace(/ ?kr$/, ''))}</span>${isRet ? '<em>You retire</em>' : b.isCurrent ? '<em>Now</em>' : ''}</div>`; }).join('');
    return `<h2 class="nl-h2">${bricks.length ? `${ok} of ${bricks.length} parts of your life hold` : 'Nothing to show yet'}</h2><span class="nl-sub2">Each part is ${WALL} years, with your money at its end, in ${lens()}</span><div class="nlf-wall" id="nlf-wall">${cells}</div>`;
  }
  NLF.chooseBrick = id => { const u = NLP.ui(P); if(state.activePanel !== P || u.tab !== 'wall') NLP.view(P, 'wall'); NLP.choose(P, String(id)); };
  function openBrick(id){
    const b = wallData().find(x => String(x.startYear) === String(id)); if(!b) return;
    if(b.inRetirement || brickWhy(b).isRet) NLP.view(P, 'runway');
    else if(b.verdict === 'amber' && brickWhy(b).key === 'spend' && brickWhy(b).trips.length) NLP.view('nl-plans', 'trips');
    else NLP.view('nl-money', 'years');
  }
  NLF.openBrick = openBrick;

  // ── Overview (side panel): words, counts and small graphics, no money ──
  const say = t => `<p class="nl-say">${H(t)}</p>`;
  function overview(){
    const tab = NLP.tabOf(P, 'runway');
    if(tab === 'accounts') return (window.NLMP && NLMP.active() ? NLMP.overview() : null) || ovAccounts();
    if(tab === 'networth') return ovNetworth();
    return (tab === 'wall' ? ovBrick() : null) || ovRetire();
  }
  NLF.dots = n => `<div class="nlf-dots" role="img" aria-label="${n} of 100 futures last">${Array.from({ length:100 }, (_, i) => `<i class="${i >= n ? 's' : ''}"></i>`).join('')}</div>`;
  const movedGroup = () => { const d = planDiffs(); if(!d.length) return null; const t = d.join(', ');
    return { title:'You’ve moved away from your plan', rows:[{ text:`Now: ${H(t.charAt(0).toUpperCase() + t.slice(1))}`, link:{ label:'Back to my plan', onclick:'NLF.planBack()' } }, { text:'Or keep it as it is now', link:{ label:'Make this my plan', onclick:'NLF.planKeep()' } }] }; };
  function ovRetire(){
    const n = FE.retirement.numbers(), st = U(), le = state.lifeExp || 90, { rx, taxPct, drawPct, pens } = runwayRows(n), sug = st.penSug;
    if(sug) return { headline:'A pension is ready to add to your plan.', graphic:say(`${sug.name}: ${M(sug.monthlyPayout)} a month before tax, from age ${sug.startAge}.`) + (sug.quote ? `<p class="nl-say" style="margin-top:8px">${NLP.quote(sug.quote)}${sug.source ? ' · ' + H(sug.source) : ''}</p>` : ''), groups:[], button:{ label:'Add this pension to my plan', onclick:'NLF.penSugAdd()' }, links:[{ label:'Drop it', onclick:'NLF.penSugDrop()' }] };
    if(!rx.length || !n.totalExp) return { headline:'Add what you’ll spend when retired to see if your money lasts.', graphic:say('Rent or home, food, fun: what a month costs then, in today’s money.'), groups:[], button:{ label:'Add your first line', onclick:'NLF.rxOpen()' } };
    const c = NLP.tabOf(P, 'runway') === 'runway' ? NLP.chosen(P) : null, mult = n.mult || 1;
    if(c === 'spend') return { headline:`You plan to spend ${M(atAge(n.totalExp, state.retirementAge))} a month, after tax.`, graphic:NLP.receipt(rx.map(e => [e.name, e.amount * mult]).concat([['Together', n.totalExp]]), true), groups:[], button:st.open === 'spend' ? { label:'Done', onclick:'NLF.rxClose()' } : { label:'Change these lines', onclick:'NLF.rxOpen()' } };
    if(c === 'gross') return { headline:`About ${taxPct}% goes in tax.`, graphic:say('A blend of each account’s tax, weighted by its size. You take out more than you spend, and the difference is tax.'), groups:[], button:{ label:'Ask how tax is worked out', onclick:"NLP.ask('How is the tax on my retirement money worked out?')" } };
    if(c === 'pension') return pens.length ? { headline:`${pens.length} ${pens.length === 1 ? 'pension pays' : 'pensions pay'} part of it.`, graphic:NLP.receipt(pens.map(p => [`${p.name}, from ${p.startAge ?? state.retirementAge}`, p.monthlyPayout])), groups:[], button:{ label:'Open Accounts', onclick:"NLP.view('nl-future','accounts')" } }
      : { headline:'No pension is counted yet.', graphic:say('Your savings pay for everything. State and work pensions usually lift your odds.'), groups:[], button:{ label:'Bring in from minPension', onclick:'NLMP.start()' }, links:[{ label:'Type it instead', onclick:'NLF.penOpen()' }] };
    if(c === 'draw') return { headline:drawPct == null ? 'No savings are counted yet.' : `You would take ${pct(drawPct)} of your savings a year.`, graphic:say('Taking about 4% a year or less is a common rule of thumb for money that lasts.'), groups:[], button:drawPct == null ? { label:'Open Accounts', onclick:"NLP.view('nl-future','accounts')" } : { label:'Try a change', onclick:"NLP.view('nl-future','change')" } };
    const mc = mcNow(); if(!mc) return { headline:n.runoutAge ? `Your money runs out at ${n.runoutAge}.` : `Your money lasts past ${le}.`, groups:[], button:{ label:'Try a change', onclick:"NLP.view('nl-future','change')" } };
    const sure = mcSurer(), moved = movedGroup(), gap = window.NLE ? NLE.shortFrom() : null;
    return { headline:`In ${mc.pct} of 100 futures, your money lasts to ${le}.`,
      graphic:`${NLF.dots(mc.pct)}<p class="nl-say" style="margin-top:8px">One dot is one possible future, with good and bad market years. Amber runs out${mc.badRunout ? `, at about ${mc.badRunout} in a bad run` : ''}.</p>`,
      groups:[gap ? { title:'Look at this first', rows:[{ text:`${gap.year} runs short by ${H(M(gap.amount))} a month`, badge:{ text:'Look', kind:'amber' }, why:'These odds still count on your full saving that year, so they may look better than they are.', link:{ label:'Open Years ahead', onclick:"NLP.view('nl-money','years')" } }] } : null, moved, sure.length ? { title:'What would make it surer', rows:sure.map(x => ({ text:H(x.d.label), badge:{ text:String(x.pct), kind:x.pct > mc.pct ? 'green' : 'grey' }, link:{ label:'Try it', onclick:`NLC.try('${x.d.key}')` } })) } : null].filter(Boolean),
      button:{ label:'Try a change', onclick:"NLP.view('nl-future','change')" } };
  }
  function ovAccounts(){
    const st = U(), pens = pensions(), ra = state.retirementAge, list = pots(), c = NLP.chosen(P);
    const start = { label:'Bring in from minPension', onclick:'NLMP.start()' };
    if(st.penSug) return Object.assign(ovRetire());
    if(st.penForm) return { headline:'A pension that pays you each month.', graphic:say('Type what your statement says: the amount before tax, and the age it starts.'), groups:[], button:start, links:[{ label:'Tell the assistant instead', onclick:'NLF.askPension()' }] };
    const p = pens.find(x => String(x.id) === String(c)), x = list.find(y => String(y.id) === String(c)) || list[0];
    const miss = !pens.length ? [{ title:'Missing', rows:[{ text:'No pension added', badge:{ text:'Missing', kind:'amber' }, why:'It would take pressure off these accounts', link:{ label:'Type one in', onclick:'NLF.penOpen()' } }] }] : [];
    if(p) return { headline:`${H(p.name)} pays ${M(p.monthlyPayout)} a month from ${p.startAge ?? ra}.`, graphic:say(`Before tax${p.endAge ? `, until ${p.endAge}` : ', for life'}. It takes pressure off your savings.`), groups:[], button:{ label:'Change it', onclick:`NLF.accOpen('${NLX.js(p.id)}')` }, links:[start] };
    if(!(x.then > 0) && !(x.now > 0)) return { headline:'Add an account to see how your money grows.', graphic:say('An account holds money now and grows. A pension pays you each month from an age.'), groups:miss, button:{ label:'Add an account', onclick:'NLF.accAdd()' } };
    const change = { label:x.a ? 'Change this account' : 'Change what is saved or its growth', onclick:`NLF.accOpen('${NLX.js(x.id)}')` };
    return { headline:`${H(x.name)} is ${x.share}% of your money at ${ra}.`, graphic:NLP.receipt([['Now', x.now], ['Added each month', x.add], [`At ${ra}, estimate`, x.then]], true), groups:miss,
      button:pens.length ? change : start, links:pens.length ? [start] : [change] };
  }
  function ovNetworth(){
    const hist = nwHist(), first = hist[0], last = hist[hist.length - 1], now = nwNow(), h = homeOf(), d = hist.length > 1 ? last.total - first.total : 0;
    return { headline:hist.length > 1 ? `Your net worth ${d >= 0 ? 'grew' : 'fell'} by about ${MS(Math.abs(d))} since ${monthWords(first.m)}.` : `You own about ${MS(now.total)} today.`,
      graphic:NLP.receipt([['Savings and investments', now.savings + (now.saved || 0) + now.invest], ['Home', now.home], ['Mortgage', -now.mortgage], ['Net worth', now.total]], true),
      groups:h.value ? [] : [{ title:'Missing', rows:[{ text:'Your home is not counted', badge:{ text:'Missing', kind:'amber' }, why:'Add what it is worth and what is still owed.' }] }],
      button:h.value ? { label:'Add an earlier month', onclick:'NLF.nwForm()' } : { label:'Add your home', onclick:"NLF.accOpen('home')" } };
  }
  NLF.homeSet = (field, v) => {
    const nv = Math.max(0, Math.round(fromDisp(v)));
    const was = homeOf()[field];
    if(nv === was) return;
    change(`${field === 'value' ? 'Home value' : 'Mortgage still owed'} ${was ? M(was) + ' → ' : ''}${M(nv)}`, ['home'], s => { s.home = Object.assign({}, homeOf(), { [field]:nv }); });
    setTimeout(() => { try { nwSnapshot(); } catch(_){} }, 0);
  };
  NLF.nwForm = () => { const st = U(); st.nwAdd = !st.nwAdd; NLP.renderPage(P); if(st.nwAdd) setTimeout(() => document.getElementById('nlf-nw-m')?.focus(), 60); };
  NLF.nwAdd = () => {
    const m = (document.getElementById('nlf-nw-m') || {}).value || '', v = (document.getElementById('nlf-nw-v') || {}).value || '';
    if(!/^\d{4}-\d{2}$/.test(m) || m >= ymOf(new Date())){ NLP.toast('Choose a month before this one.', 'warn'); return; }
    if(!/\d/.test(v)){ NLP.toast('Type what you had then.', 'warn'); return; }
    const total = Math.round(fromDisp(v));
    U().nwAdd = false;
    change(`Net worth for ${monthWords(m)}: ${M(total)}`, ['nwHistory'], s => { s.nwHistory = (Array.isArray(s.nwHistory) ? s.nwHistory : []).filter(e => !(e && e.m === m)).concat([{ m, total, manual:true }]).sort((a, b) => a.m.localeCompare(b.m)); });
  };
  NLF.accOpen = id => { const st = U(), tab = id === 'home' || id === 'mortgage' ? 'networth' : 'accounts'; if(state.activePanel !== P || st.tab !== tab) NLP.view(P, tab); st.chosen = id; st.open = id; NLP.renderPage(P); };
  function ovBrick(){   // one chosen part of the life wall; with none chosen the page's own panel shows
    const bricks = wallData(), chosen = NLP.chosen(P), b = chosen && bricks.find(x => String(x.startYear) === String(chosen)); if(!b) return null;
    const w = brickWhy(b), y = b.startAge === b.endAge ? `Age ${b.startAge}` : `Age ${b.startAge} to ${b.endAge}`;
    const head = {
      ok:`${y} holds. You are on track.`,
      spend:`${y} is worth watching: trips cost a lot here.`,
      ret:`${y} is worth watching: you stop working here.`,
      pension:`${y} is worth watching: a pension starts.`,
      penfund:`${y} is worth watching: savings run out, but pensions cover your spending.`,
      depleted:`${y} does not hold: your savings run out.`,
      short:`${y} does not hold: your income falls short.`,
    }[w.key];
    const v = FE.display.pick(b.realEndNetWorth, b.endNetWorth);
    const graphic = NLP.receipt([['Your money at the end', v]]);
    const rows = [];
    if(w.key === 'spend' || w.trips.length) rows.push({ text:`Trips: ${H(ellip(w.trips.map(t => t.title).join(', '), 80))}`, badge:{ text:w.key === 'spend' ? 'Wobble' : 'Planned', kind:w.key === 'spend' ? 'amber' : 'grey' }, link:{ label:'Open Trips', onclick:"NLP.view('nl-plans','trips')" } });
    if(w.isRet) rows.push({ text:'The years you stop working and start taking from savings', badge:{ text:'Change-over', kind:'amber' }, link:{ label:'Open Retirement', onclick:"NLP.view('nl-future','runway')" } });
    const kidEv = b.events.filter(e => e.type === 'child');
    if(kidEv.length) rows.push({ text:H(kidEv.map(e => e.title).join(', ')), badge:{ text:'Family', kind:'steel' }, link:{ label:'Open children', onclick:"nlSetupFocus('kids')" } });
    if(w.pens.length) rows.push({ text:`Pension starts: ${H(w.pens.map(p => p.name).join(', '))}`, badge:{ text:'Info', kind:'steel' }, link:{ label:'Open Accounts', onclick:"NLP.view('nl-future','accounts')" } });
    if(w.key === 'depleted' || w.key === 'short') rows.push({ text:'Your savings can’t cover your spending here', badge:{ text:'Shortfall', kind:'ruby' }, link:{ label:'Open Retirement', onclick:"NLP.view('nl-future','runway')" } });
    if(w.key === 'penfund') rows.push({ text:'Savings run out, pensions cover the spending', badge:{ text:'Pension-funded', kind:'amber' }, link:{ label:'Open Retirement', onclick:"NLP.view('nl-future','runway')" } });
    if(w.key === 'ok') rows.push(b.inRetirement ? { text:'Withdrawals stay within what your savings can carry', badge:{ text:'Holds', kind:'green' }, link:{ label:'Open Retirement', onclick:"NLP.view('nl-future','runway')" } } : { text:`Saving ${b.savingsRate}% of income, growing about ${pct(state.growthRate || 0)} a year`, badge:{ text:'Steady', kind:'green' }, link:{ label:'Open This month', onclick:"NLP.view('nl-money','plan')" } });
    if(b.isCurrent) rows.push({ text:'You are here now', badge:{ text:'Now', kind:'steel' } });
    const groups = [{ title:b.verdict === 'green' ? 'Why it holds' : 'Why', rows }];
    const other = bricks.filter(x => x !== b && x.verdict !== 'green').slice(0, 2);
    if(other.length) groups.push({ title:'Also to watch', rows:other.map(x => { const ww = brickWhy(x); return { text:`${H(ageLabel(x))}, ${H(whyShort(ww, x))}`, badge:badgeFor(ww, x), link:{ label:'Choose it', onclick:`NLF.chooseBrick(${x.startYear})` } }; }) });
    const button = b.verdict !== 'green'
      ? { label:'Try a change', onclick:"NLP.view('nl-future','change')" }
      : (b.inRetirement || w.isRet ? { label:'Open Retirement', onclick:"NLP.view('nl-future','runway')" } : { label:'Open This month', onclick:"NLP.view('nl-money','plan')" });
    return { headline:head, graphic, groups, button, links:[{ label:'How parts are scored', short:'Scoring', onclick:"NLP.ask('How are the parts of my life wall scored: holds, to watch and does not hold?')" }] };
  }
  function whyShort(w, b){
    return { spend:'high trip spending', ret:'the year you retire', pension:'a pension starts', penfund:'pensions carry it', depleted:'savings run out', short:'income falls short', ok:'on track' }[w.key];
  }
  function badgeFor(w, b){
    return { spend:{ text:'Watch', kind:'amber' }, ret:{ text:'Change-over', kind:'amber' }, pension:{ text:'Pension', kind:'amber' }, penfund:{ text:'Pension-funded', kind:'amber' }, depleted:{ text:'Shortfall', kind:'ruby' }, short:{ text:'Shortfall', kind:'ruby' }, ok:{ text:'Holds', kind:'green' } }[w.key];
  }

  // ── Styles (new look only, scoped to this page or html.nl) ─────────────
  NLP.css('nl-future-css', `
html.nl { --nlf-amber:#8A5A0A; --nlf-steel:#48639A; --nlf-ruby:#8F2A22; --nlf-c1:#087363; --nlf-c2:#5FA898; --nlf-c3:#48639A; --nlf-c4:#9DB0D3; --nlf-c5:#B7892F; --nlf-c6:#7C8FB8; --nlf-c7:#A9D3C4;
  --nlf-green-bg:#DFF2E7; --nlf-green-tx:#1F4D3B; --nlf-amber-bg:#FBEEDB; --nlf-ruby-bg:#FBE5E3; }
#panel-nl-future .nlf .nl-cc { padding-bottom:12px; }
#panel-nl-future .nlf-sv-note { grid-column:1/-1; margin:6px 0 0; font-size:13px; color:var(--nl-quiet); }
#panel-nl-future .nlf-wifres { margin:8px 0 0; font-size:13px; color:var(--nl-quiet); }
#panel-nl-future .nlf-wifres i.dash { display:inline-block; width:14px; height:0; border-top:2px dashed var(--nlf-steel); vertical-align:3px; margin-right:6px; }
#panel-nl-future .nlf-wifres .nl-link { margin-left:8px; }
#panel-nl-future table.nl-tbl td .nl-b { white-space:nowrap; }
#panel-nl-future table.nl-tbl .r .sub { text-align:right; }
#panel-nl-future .nlf-sw { flex:none; width:11px; height:11px; border-radius:3px; margin-top:5px; }
#panel-nl-future .nlf-hrow { display:flex; align-items:center; justify-content:space-between; gap:10px 16px; flex-wrap:wrap; margin-bottom:6px; }
#panel-nl-future .nlf-openrow > td { padding-top:0; cursor:default; } #panel-nl-future .nlf-openrow:hover > td { background:transparent; }
#panel-nl-future .nlf-ed { margin-top:8px; padding-top:4px; border-top:1px solid var(--nl-line); cursor:default; }
#panel-nl-future .nlf-edh { margin:0 0 2px; font-size:12.5px; color:var(--nl-detail); }
#panel-nl-future .nlf-rx { display:grid; grid-template-columns:minmax(0,1fr) 110px auto auto; gap:10px; align-items:baseline; padding:6px 0; border-bottom:1px solid var(--nl-line); }
#panel-nl-future .nlf-rx input[type=text]:not(.nl-num-in), #panel-nl-future .nlf-acc input[type=text]:not(.nl-num-in) { border:0; border-bottom:1px solid var(--nl-edge); background:transparent; font:500 14px var(--nl-sans); color:var(--nl-ink); padding:2px 0; width:100%; min-width:0; outline:0; }
#panel-nl-future .nlf-ed input:focus { border-bottom-color:var(--nl-accent) !important; }
#panel-nl-future .nlf-u { font-size:12.5px; color:var(--nl-detail); white-space:nowrap; }
#panel-nl-future .nlf-acc label { display:grid; grid-template-columns:120px minmax(0,150px) auto; justify-content:start; gap:10px; align-items:baseline; padding:6px 0; border-bottom:1px solid var(--nl-line); font-size:13px; color:var(--nl-detail); font-weight:400; }
#panel-nl-future .nlf-acc .nl-num-in { width:100%; }
#panel-nl-future .nlf-who { display:grid; grid-template-columns:120px auto auto; justify-content:start; gap:10px; align-items:center; padding:6px 0; border-bottom:1px solid var(--nl-line); font-size:13px; color:var(--nl-detail); }
#panel-nl-future .nlf-who-b { display:flex; gap:6px; flex-wrap:wrap; }
#panel-nl-future .nlf-who em { font-style:normal; font-size:12px; color:#8A5A0A; }
#panel-nl-future .nlf-acc label.nlf-wide { grid-template-columns:120px minmax(0,1fr); justify-content:stretch; }
#panel-nl-future .nlf-acc .nl-num-in.nlf-short { max-width:70px; }
#panel-nl-future .nlf-two { margin-bottom:12px; } #panel-nl-future .nlf-two .nl-cc { margin:0; min-width:0; }
#panel-nl-future .nlf-nwadd { margin-top:8px; }
html.nl .nlf-dots { display:grid; grid-template-columns:repeat(20,minmax(0,1fr)); gap:3px; margin:4px 0; }
html.nl .nlf-dots i { aspect-ratio:1; border-radius:50%; background:var(--nl-accent); }
html.nl .nlf-dots i.s { background:#D99A2B; }
#panel-nl-future .nlf-ed .nl-inrow { margin-top:8px; align-items:center; }
#panel-nl-future .nlf-wall { display:grid; grid-template-columns:repeat(8,minmax(0,1fr)); gap:8px; margin-top:14px; } @container (max-width:760px){ #panel-nl-future .nlf-wall { grid-template-columns:repeat(4,minmax(0,1fr)); gap:6px; } }
#panel-nl-future .nlf-brick { border-radius:8px; padding:12px 10px; min-height:44px; background:var(--nlf-green-bg); color:var(--nlf-green-tx); cursor:pointer; min-width:0; font-size:13px; line-height:1.45; outline:0; }
#panel-nl-future .nlf-brick.amber { background:var(--nlf-amber-bg); color:var(--nlf-amber); }
#panel-nl-future .nlf-brick.red { background:var(--nlf-ruby-bg); color:var(--nlf-ruby); }
#panel-nl-future .nlf-brick b { display:block; font-size:12.5px; font-weight:500; }
#panel-nl-future .nlf-brick em { display:block; font-style:normal; font-size:12px; }
#panel-nl-future .nlf-brick span { display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
#panel-nl-future .nlf-brick .v { font-weight:600; font-variant-numeric:tabular-nums; }
#panel-nl-future .nlf-brick:hover { box-shadow:inset 0 0 0 1px currentColor; }
#panel-nl-future .nlf-brick.on { box-shadow:inset 0 0 0 2px var(--nl-ink); }
#panel-nl-future .nlf-brick:focus-visible { box-shadow:inset 0 0 0 2px var(--nl-accent); }
`);

  NLP.register({ panel:P, section:'future', label:'Future', render, overview });
})();
