/* ══ NEW LOOK (L+S) · Future › Try a change › Goals ════════════════════════════════════════
   Say a goal in your own words; Horizon reads it and prepares every change
   the plan needs, as one set. Two kinds are read without the AI:
     · "retire at 60"            → retirement age, and the saving it takes to
                                    stay as sure as today (searched with the
                                    app's own 1,000 futures, on a copy)
     · "600 000 kr by 2030"      → the saving a sum by a year takes
   Anything else is kept in your words and can be handed to the assistant.
   Nothing is saved to the plan until "Apply"; that save is in History, with
   Undo. Goals themselves live in state.nl.x.goals.                         */
(function(){
  'use strict';
  if(!window.NLX) return;
  const P = 'nl-future', H = NLP.h, X = NLX;
  const U = () => NLP.ui(P);
  const M = v => NLP.money(Math.round(Number(v) || 0));
  const goals = () => X.store().goals;
  const byId = id => goals().find(g => g.id === String(id)) || null;
  const places = () => { try { return typeof retirePlaces === 'function' ? retirePlaces() : []; } catch(_){ return []; } };
  const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  // ── Reading a goal ───────────────────────────────────────────────────────
  function read(words){
    const t = fold(words), g = { type:'unknown' };
    const pl = places().find(p => { const n = fold(String(p.name || '').split(',')[0]).trim(); return n.length > 2 && t.includes(n); });
    if(pl) g.place = String(pl.name).split(',')[0].trim();
    const retire = /(retire|retirement|stop work|quit work|stop working|pension|sluta jobba|sluta arbeta)/.test(t);
    const yearM = /\b(20[2-9]\d)\b/.exec(t), inY = /\b(?:in|om)\s+(\d{1,2})\s*(?:years?|ar)\b/.exec(t);
    const pc = /\b(\d{1,2})\s*(?:%|percent|procent)?\s*(?:less|mindre)\b/.exec(t); if(pc && /\b(spend|spending|gora av med|lev[ae])\b/.test(t)){ const f = X.figNow(); g.type = 'less'; g.pct = +pc[1]; g.spend = Math.round(f.spendM * (1 - g.pct / 100)); return g; }
    if(retire){
      const ageM = /\b(?:at|by|vid|age|aged|before)\s+(\d{2})\b/.exec(t) || /\b([4-8]\d)\b(?!\s*(?:\d|k\b|kr|sek|000|%))/.exec(t.replace(/\b20[2-9]\d\b/g, ' '));
      const age = ageM ? +ageM[1] : null;
      if(age && age >= 40 && age <= 85){ g.type = 'retire'; g.age = age; return g; }
      if(g.place){ g.type = 'place'; return g; }
      return g;
    }
    // A sum by a year.
    const rest = t.replace(/\b20[2-9]\d\b/g, ' ').replace(/\b(?:in|om)\s+\d{1,2}\s*(?:years?|ar)\b/g, ' ');
    let best = null;
    rest.replace(/(\d[\d\s.,]*)\s*(million|miljon(?:er)?|mkr|mn|m|thousand|tusen|tkr|k)?\b/g, (all, num, unit) => {
      // "1,5 miljoner" is 1.5 million; "600 000" and "1.250.000" are whole numbers.
      let n = typeof parseNum === 'function' ? parseNum(String(num).trim().replace(/[.,]$/, '')) : Number(String(num).replace(/[\s,]/g, '')); if(!isFinite(n) || n <= 0) return all;
      if(/^(million|miljon|miljoner|mkr|mn|m)$/.test(unit || '')) n *= 1e6; else if(/^(thousand|tusen|tkr|k)$/.test(unit || '')) n *= 1e3;
      if(n >= 1000 && (!best || n > best)) best = n;
      return all;
    });
    const year = yearM ? +yearM[1] : (inY ? CY + (+inY[1]) : null);
    // "kr" / "SEK" / "mkr" written by the person means kronor, whatever currency is shown.
    const kr = v => X.sym() === 'kr' ? v / X.rate() : fromSEK(v);
    const inKr = /\d\s*(kr|sek|kronor|mkr|tkr)\b|\b(kr|sek)\s*\d/.test(t);
    // "£80 000" or "80 000 USD": the currency the person wrote, whatever is shown. "$" is the shown currency when that is a dollar.
    const raw = String(words), sg = /[£€]|US\$|\$|KSh|₹|¥|₦|R\$/i.exec(raw), code = hzAllCurrencies().map(c => c.code).find(c => new RegExp(`\\b${c}\\b`).test(raw)), word = /\bpounds?\b/i.test(raw) ? 'GBP' : /\beuros?\b/i.test(raw) ? 'EUR' : /\bdollars?\b/i.test(raw) ? '$' : '';
    const s1 = code || (sg ? { '£':'GBP', '€':'EUR', 'US$':'USD', 'KSH':'KES', '₹':'INR', '₦':'NGN', '¥':'JPY', 'R$':'BRL', '$':'$' }[sg[0].toUpperCase()] : word), wrote = s1 === '$' ? (/\$/.test(sym(state.currency)) ? state.currency : /\$/.test(sym(baseCur())) ? baseCur() : 'USD') : s1 === 'SEK' ? '' : s1;
    const plan = v => inKr ? kr(v) : wrote && hzHasRate(wrote) ? v / rate(wrote) : v / X.rate();
    if(best && year && year >= CY){ g.type = 'sum'; g.amount = Math.round(plan(best)); g.year = year; return g; }
    // "Save 3 000 kr more a month": the saving to reach is fixed on the day it is said.
    const moreM = /\b(?:save|spara)\b.*?(\d[\d\s.,]*).*\b(?:more|mer)\b/.exec(t); if(moreM){ const n = Number(moreM[1].replace(/[^\d]/g, '')); if(n > 0){ g.type = 'save'; g.amount = Math.round(X.figNow().save + plan(n)); g.said = words; return g; } }
    if(g.place) g.type = 'place';
    return g;
  }
  const title = g => g.type === 'retire' ? `Retire at ${g.age}${g.place ? ' in ' + g.place : ''}` : g.type === 'sum' ? `${M(g.amount)} by ${g.year}` : g.type === 'place' ? `Retire in ${g.place}` : (g.words.length > 60 ? g.words.slice(0, 59) + '…' : g.words);

  // ── What a goal needs ────────────────────────────────────────────────────
  const planCache = new Map();
  function planFor(g){
    const f = X.figNow();
    const sig = JSON.stringify([g.type, g.age, g.amount, g.year, g.spend, f.spendM, f.pct, f.retAge, f.save, f.scenario, f.cur, f.income, f.costs, f.lifeExp, CY, CM]);
    if(planCache.has(sig)) return planCache.get(sig);
    if(planCache.size > 40) planCache.clear();
    const out = work(g, f);
    planCache.set(sig, out);
    return out;
  }
  const spendTo = (s, to, from) => { s.retirementExpenses = (s.retirementExpenses || []).map(x => Object.assign({}, x, { amount:Math.round((Number(x.amount) || 0) * to / from) })); };
  function work(g, f){
    if(g.type === 'retire'){
      if(!(g.age > f.cur)) return { kind:'retire', bad:`You are ${f.cur} already. Choose an age after that.`, changes:[] };
      if(!(g.age < f.lifeExp)) return { kind:'retire', bad:`Your plan runs to ${f.lifeExp}. Choose an age before that.`, changes:[] };
      if(g.age === f.retAge) return { kind:'retire', done:true, pct:f.pct, changes:[] };
      const at = (extra, sc) => X.figIf(s => { s.retirementAge = g.age; if(extra) X.addSaving(s, extra); if(sc) s.retirementScenario = sc; });
      const target = f.pct == null ? null : Math.min(f.pct, 85);
      let extra = 0, sc = null, r = at(0), reach = true;
      if(target != null && r.pct != null && r.pct < target){
        const cap = Math.floor(Math.max(0, f.income - f.costs - f.save) / 500) * 500;
        // The least extra saving (in steps of 500) that reaches the target, with a lifestyle; null when even the most does not.
        const least = scn => {
          if(at(0, scn).pct >= target) return 0;
          if(!(cap > 0) || at(cap, scn).pct < target) return null;
          let lo = 0, hi = cap / 500;
          while(hi - lo > 1){ const mid = Math.floor((lo + hi) / 2); if(at(mid * 500, scn).pct >= target) hi = mid; else lo = mid; }
          return hi * 500;
        };
        let need = least(null);
        if(need == null && f.scenario !== 'lean'){ need = least('lean'); if(need != null) sc = 'lean'; }
        if(need != null){ extra = need; r = at(extra, sc); }
        else { extra = cap; if(f.scenario !== 'lean') sc = 'lean'; r = at(cap, sc); reach = false; }
      }
      const changes = [{ k:'age', name:'Retire at', why:`Your goal says ${g.age}. Your plan says ${f.retAge}.`, now:String(f.retAge), then:String(g.age) }];
      if(extra > 0) changes.push({ k:'save', name:'Saving each month', why:g.age < f.retAge ? `${f.retAge - g.age} fewer working ${X.plural(f.retAge - g.age, 'year needs', 'years need')} more saved now, to keep ${target} of 100 futures.` : 'To keep the plan as sure as today.', now:M(f.save), then:M(f.save + extra) });
      if(sc) changes.push({ k:'sc', name:'Lifestyle in retirement', why:'Saving alone does not reach it, so the plan also spends less in retirement.', now:X.SC[f.scenario] || f.scenario, then:X.SC[sc] });
      return { kind:'retire', changes, pct:r.pct, target, reach, extra, sc, age:g.age, costFun:extra };
    }
    if(g.type === 'sum'){
      const months = Math.max(1, (g.year - CY) * 12 + (12 - CM));
      const need = Math.ceil(g.amount / months / 100) * 100;
      const have = f.save * months;
      if(need <= f.save) return { kind:'sum', done:true, months, need, have, changes:[], pct:f.pct };
      const room = Math.max(0, f.income - f.costs);
      const then = Math.min(need, Math.floor(room / 100) * 100);
      const r = X.figIf(s => X.addSaving(s, then - f.save));
      return { kind:'sum', months, need, have, reach:then >= need, pct:r.pct, extra:then - f.save, costFun:then - f.save,
        changes:then > f.save ? [{ k:'save', name:'Saving each month', why:`${M(g.amount)} by December ${g.year} is ${months} months away: ${M(need)} a month.`, now:M(f.save), then:M(then) }] : [] };
    }
    if(g.type === 'save'){
      if(f.save >= g.amount) return { kind:'save', done:true, pct:f.pct, changes:[] };
      const extra = g.amount - f.save, p = X.figIf(s => X.addSaving(s, extra));
      return { kind:'save', pct:p.pct, extra, costFun:extra, changes:[{ k:'save', name:'Saving each month', why:'You said so in your goal.', now:M(f.save), then:M(g.amount) }] };
    }
    if(g.type === 'less'){
      if(!(f.spendM > 0) || f.spendM <= g.spend + 1) return { kind:'less', done:true, pct:f.pct, changes:[] };
      const p = X.figIf(s => spendTo(s, g.spend, f.spendM));
      return { kind:'less', pct:p.pct, spend:g.spend, was:f.spendM, changes:[{ k:'spend', name:'Spending when retired, a month', why:`${g.pct}% less than when you said it.`, now:M(f.spendM), then:M(g.spend) }] };
    }
    return { kind:g.type, changes:[] };
  }
  function status(g, p){
    if(g.type === 'unknown') return { text:'Not read yet', kind:'grey' };
    if(g.type === 'place') return { text:'Noted', kind:'steel' };
    if(p.bad) return { text:'Can’t be planned', kind:'ruby' };
    if(p.done) return g.type === 'sum' ? { text:'On track', kind:'green' } : { text:'In your plan', kind:'green' };
    if(p.reach === false) return { text:'Out of reach', kind:'ruby' };
    return { text:`${p.changes.length} ${X.plural(p.changes.length, 'change', 'changes')} prepared`, kind:'amber' };
  }
  const chosen = () => { const u = U(), list = goals(); return (u.chosen != null && byId(u.chosen)) || list[0] || null; };

  function render(){
    const u = U(), list = goals();
    let h = '';
    if(u.goalNew) h += `<div class="nlx-form"><div class="nl-field"><span class="lb">Your goal, in your own words</span><input type="text" id="nlg-words" maxlength="200" placeholder="Retire at 60 · ${H(X.egSum())} by 2030" onkeydown="if(event.key==='Enter')NLG.save()"><span></span></div>` +
      `<div class="acts">${NLP.blackBtn('Save this goal', 'NLG.save()')}${NLP.link('Cancel', 'NLG.add()')}</div></div>`;
    if(!list.length){
      if(!u.goalNew) h += NLP.empty(`No goals yet. Say one in your own words, such as “Retire at 60” or “${X.egSum()} by 2030”, and Horizon prepares the changes.`, NLP.pill('+ New goal', 'NLG.add()'));
      return h;
    }
    h += `<div class="nl-tbl-wrap"><table class="nl-tbl nlg-tbl"><thead><tr><th></th><th>Goal, in your words</th><th class="st">Status</th><th class="r">By</th></tr></thead><tbody>${list.map((g, i) => {
      const p = planFor(g), s = status(g, p);
      const by = g.type === 'retire' ? String(CY + Math.max(0, g.age - (Number(state.currentAge) || 0))) : g.type === 'sum' ? String(g.year) : '';
      return `<tr data-nl-row="${H(g.id)}"><td class="mk">${i + 1}</td><td><span class="nm">${H(title(g))}</span><span class="sub">${NLP.quote(g.words)} · said ${H(X.day(g.at))}</span></td><td class="st">${NLP.badge(s.text, s.kind)}</td><td class="r">${H(by)}</td></tr>`;
    }).join('')}</tbody></table></div>`;
    const g = chosen();
    if(g){
      const p = planFor(g);
      if(p.changes.length){
        h += X.sec(`What Horizon prepared for “${title(g)}”`) + `<div class="nl-tbl-wrap"><table class="nl-tbl"><thead><tr><th></th><th>Line and why</th><th class="r">Now</th><th class="r">Would be</th></tr></thead><tbody>${p.changes.map((c, i) =>
          `<tr><td class="mk">${i + 1}</td><td><span class="nm">${H(c.name)}</span><span class="sub">${H(c.why)}</span></td><td class="r">${H(c.now)}</td><td class="r"><b>${H(c.then)}</b></td></tr>`).join('')}</tbody></table></div>`;
      } else if(p.bad) h += `<p class="nl-note" style="margin-top:14px">${H(p.bad)}</p>`;
      else if(g.type === 'sum' && p.done) h += `<p class="nl-note" style="margin-top:14px">${H(`Your plan saves ${M(X.figNow().save)} a month: ${M(p.have)} by December ${g.year}. This goal takes ${M(g.amount)} of it, so nothing needs to change.`)}</p>`;
      else if(g.type === 'retire' && p.done) h += `<p class="nl-note" style="margin-top:14px">${H(`Your plan already retires at ${g.age}. Nothing needs to change.`)}</p>`;
    }
    return h;
  }

  function overview(){
    const list = goals(), g = chosen();
    if(!g) return { headline:'Say a goal, and Horizon prepares the plan for it.', graphic:X.steps([['Said', ''], ['Prepared', ''], ['Applied', '']]), groups:[{ title:'Goals Horizon can read', rows:[
      X.door('“Retire at 60”', null, null, H('The retirement age, and the saving it takes to stay as sure as today.')), X.door(H(`“${X.egSum()} by 2030”`), null, null, H('The saving a sum by a year takes.')) ] }],
      button:{ label:'Write a new goal', onclick:'NLG.add(true)' } };
    const p = planFor(g), s = status(g, p), f = X.figNow(), L = f.lifeExp, groups = [], links = [{ label:'Remove this goal', short:'Remove goal', onclick:`NLG.remove('${X.js(g.id)}')` }];
    let headline, button;
    const inPlan = !!p.done;
    const graphic = X.steps([['Said', 'ok'], [inPlan ? 'In your plan' : 'Prepared', inPlan ? 'ok' : (p.changes.length ? 'now' : '')], ['Applied', inPlan ? 'ok' : '']]);
    if(g.type === 'unknown'){
      headline = 'Horizon kept this goal in your words, but couldn’t turn it into numbers.';
      groups.push({ title:'What helps', rows:[X.door('Say an age or a sum and a year', null, null, H(`For example “Retire at 60”, or “${X.egSum()} by 2030”.`)), X.door('Or talk it through', null, { label:'Ask Horizon about this goal', onclick:`NLG.ask('${X.js(g.id)}')` })] });
      button = { label:'Ask Horizon about this goal', onclick:`NLG.ask('${X.js(g.id)}')` };
    } else if(g.type === 'place'){
      headline = `${g.place} is in your places to retire. Say an age too, and Horizon prepares the plan.`;
      groups.push({ title:'This place', rows:[X.door(H(g.place), { text:'In Places', kind:'steel' }, { label:'Compare places to retire', onclick:"NLP.view('nl-plans','places')" })] });
      button = { label:'Compare places to retire', onclick:"NLP.view('nl-plans','places')" };
    } else if(p.bad){
      headline = p.bad; button = { label:'Write a new goal', onclick:'NLG.add(true)' };
    } else if(inPlan){
      headline = g.type === 'sum' ? `You are on track: your plan saves enough for ${M(g.amount)} by ${g.year}.` : g.type !== 'retire' ? 'Your plan already does this.' : `Your plan already retires at ${g.age}.${f.pct == null ? '' : ` ${X.of100(f.pct)} futures last to ${L}.`}`;
      if(g.type === 'sum') groups.push({ title:'What Horizon could not do', rows:[X.door('The sum stays in your savings', null, null, H('Horizon counts the saving, but does not yet take the sum out of your retirement money.'))] });
      button = { label:'See it in Retirement', onclick:"NLP.view('nl-future','runway')" };
    } else {
      const n = p.changes.length;
      headline = p.reach === false
        ? (g.type === 'sum' ? `Your plan has no room for ${M(p.need)} a month. With the most it can save, the goal is still short.` : p.pct == null ? 'Add your retirement spending and savings to see how sure this goal is.' : `Even with these ${n} changes, ${X.of100(p.pct)} futures last to ${L}. Today it is ${X.of100(f.pct)}.`)
        : p.pct == null ? 'Add your retirement spending and savings to see how sure this goal is.' : `With ${n === 1 ? 'this change' : `these ${n} changes`}, ${X.of100(p.pct)} futures last to ${L}.`;
      if(p.costFun > 0){
        // What saving more does to the next 12 months: months that would run short.
        const shortN = () => get12Months().filter(m => (Number(m.funFund) || 0) < 0).length;
        const now = shortN(), after = p.extra ? NLP.whatIf(s => X.addSaving(s, p.extra), shortN) : now;
        const rows = [X.door(H(`${M(p.costFun)} less Fun Fund each month`), null, { label:'See your trips', onclick:"NLP.view('nl-plans','trips')" }, H('What you save is not there for trips and fun.'))];
        if(after > now) rows.push(X.door(H(`${after} of the next 12 months would run short (now ${now})`), { text:'Short months', kind:'ruby' }, { label:'See the months', onclick:"NLP.view('nl-money','forecast')" }, H('The Fun Fund would go below zero in those months. Save a little less, or move a trip.')));
        groups.push({ title:'What it costs you', rows });
      }
      const cant = [];
      if(g.type === 'retire' && !(state.externalAssets || []).some(a => a.assetType === 'pension')) cant.push(X.door('No pension added', { text:'Missing', kind:'amber' }, { label:'Add a pension in Accounts', onclick:"NLP.view('nl-future','accounts')" }, H('A pension would change this answer a lot.')));
      if(g.type === 'sum') cant.push(X.door('The sum stays in your savings', null, null, H('Horizon counts the saving, but does not yet take the sum out of your retirement money.')));
      if(g.place && g.type === 'retire') cant.push(X.door(H(`Living costs in ${g.place}`), null, { label:'Compare places to retire', onclick:"NLP.view('nl-plans','places')" }, H('The plan uses your own retirement costs, not the place’s.')));
      if(cant.length) groups.push({ title:'What Horizon could not do', rows:cant });
      if(g.type === 'retire'){ links.unshift({ label:'Try it next to my plan', short:'Try it', onclick:`NLG.compare('${X.js(g.id)}')` }); }
      button = n ? { label:`Apply ${n} ${X.plural(n, 'change', 'changes')}`, onclick:`NLG.apply('${X.js(g.id)}')` } : { label:'Write a new goal', onclick:'NLG.add(true)' };
    }
    if(list.length > 1 && NLP.ui(P).chosen == null) groups.unshift({ title:'Your goals', rows:list.slice(0, 4).map(x => { const sx = status(x, planFor(x)); return X.door(H(title(x)), sx, { label:'Show this one', onclick:`NLG.pick('${X.js(x.id)}')` }); }) });
    return { own:true, headline, graphic, groups, button, links };
  }

  window.NLG = {
    add(force){ const u = U(); u.goalNew = force ? true : u.tab !== 'goals' || !u.goalNew; if(state.activePanel !== P || u.tab !== 'goals') NLP.view(P, 'goals'); else NLP.renderPage(P); setTimeout(() => { const i = document.getElementById('nlg-words'); if(i) i.focus(); }, 0); },
    save(){
      const i = document.getElementById('nlg-words'), words = i ? i.value.replace(/\s+/g, ' ').trim() : '';
      if(words.length < 3){ NLP.toast('Write the goal first.', 'warn'); if(i) i.focus(); return; }
      const g = Object.assign({ id:X.id('g'), words, at:Date.now() }, read(words));
      goals().unshift(g);
      const u = U(); u.goalNew = false; u.chosen = g.id; i.removeAttribute('id');
      save(); NLP.toast(g.type === 'unknown' ? 'Goal kept in your words' : 'Goal saved. Nothing in your plan has changed.');
    },
    // A goal kept from Try a change, in the same words a person would write.
    keep(words){ const f = fold(words); if(goals().some(g => fold(g.words) === f)){ NLP.toast('That is already one of your goals.', '', { label:'See your goals', fn:() => NLP.view(P, 'goals') }); return false; } goals().unshift(Object.assign({ id:X.id('g'), words, at:Date.now() }, read(words))); save(); return true; },
    pick(id){ U().chosen = String(id); NLP.renderPage(P); },
    remove(id){ const g = byId(id); if(!g) return; const x = X.store(), at = x.goals.indexOf(g); x.goals.splice(at, 1); U().chosen = null; save();
      NLP.toast('Goal removed', '', { label:'Undo', fn:() => { X.store().goals.splice(at, 0, g); save(); } }); },
    ask(id){ const g = byId(id); if(g) NLP.ask('Help me plan this goal: ' + g.words); },
    compare(id){ const g = byId(id); if(!g || !window.NLC) return; const p = planFor(g); NLC.open({ age:g.age, more:p.extra || 0, sc:p.sc || X.figNow().scenario }); },
    apply(id){
      const g = byId(id); if(!g) return; const p = planFor(g); if(!p.changes.length) return;
      const ok = NLP.record(`Goal “${title(g)}”: ${p.changes.map(c => `${c.name.toLowerCase()} ${c.now} → ${c.then}`).join(', ')}`, s => {
        if(p.kind === 'retire'){ s.retirementAge = p.age; if(p.extra) X.addSaving(s, p.extra); if(p.sc) s.retirementScenario = p.sc; }
        else if((p.kind === 'sum' || p.kind === 'save') && p.extra) X.addSaving(s, p.extra);
        else if(p.kind === 'less') spendTo(s, p.spend, p.was);
      });
      if(ok){ g.appliedAt = Date.now(); save(); }
    },
  };
  X.readGoal = read;

  NLP.addTab(P, { key:'goals', label:'Goals', render, overview, actions:() => NLP.pill('+ New goal', 'NLG.add()'),
    wire(body){ NLP.rows(body.querySelector('.nlg-tbl tbody'), P, id => NLG.pick(id)); } });
})();
