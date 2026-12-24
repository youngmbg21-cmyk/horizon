/* The assistant knows every number (owner's rule). Run:  node tests/numbers.js
   1. Every page is opened with a made-up plan, rows are pressed, and every label that stands beside a
      number is collected: number cards, table heads, lines in a table and in the side panel.
      Each must have a meaning in nl/x-meaning.js (or be one of the person's own lines).
   2. Every number in Brain and Terminal shows "What this means", from the same list.
   3. "What is …" is answered at once for every number, in English and Swedish, without a Claude key.
   4. A count lists the things it counts by name.
   5. The value in the answer is the one the page shows: in another month, at an age, and while a change is tried.
   LIST=1 node tests/numbers.js   prints every label found. */
'use strict';
const { chromium } = require('playwright'), path = require('path'), fill = require('./nav/sample.js');
const bad = [], say = t => { bad.push(t); console.log('  FAIL ' + t); };
// More of a plan than the navigation test needs: two people, pensions (one without an amount), a home, ends, trips now.
function more(){
  const id = () => genId(), m = n => { const d = new Date(CY, CM + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
  state.userName = 'Sam'; state.birthDate = `${CY - 44}-06-06`; state.birthYear = CY - 44; state.partner = { name:'Alex', birthDate:`${CY - 42}-03-10` };
  state.externalAssets.push({ id:id(), name:'State pension A', monthlyPayout:16000, startAge:67, assetType:'pension', owner:'me' }, { id:id(), name:'Work pension B', monthlyPayout:9000, startAge:66, assetType:'pension', owner:'spouse' }, { id:id(), name:'Old job pension', monthlyPayout:0, startAge:67, assetType:'pension', owner:'me' });
  state.home = { value:4000000, mortgage:2500000, line:'Mortgage', rate:3 }; state.lineEnds = { 'e:family support':{ end:`${CY + 5}-06` }, 'i:sam':{ end:`${CY + 9}-01` } };
  const T = state.trips; T[0].expenses.forEach((e, i) => { e.date = m(1 + i); e.amount = 60000; }); T[1].expenses.forEach(e => { e.date = m(-3); }); T[1].status = 'completed'; T[1].spent = 44000; T[2].expenses.forEach((e, i) => { e.date = m(4 + i); });
  if(window.HZ_MORE) window.HZ_MORE();
}
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport:{ width:1536, height:864 } })).newPage();
  p.on('pageerror', e => say('script error: ' + e.message));
  await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(400);
  await p.evaluate(`(${fill})();(${more})();localStorage.setItem('horizon-finance-os-v1', JSON.stringify(state))`); await p.reload(); await p.waitForTimeout(900);

  console.log('1. Every label beside a number has a meaning');
  const found = await p.evaluate(async () => {
    const out = {}, wait = ms => new Promise(r => setTimeout(r, ms)), clean = s => String(s || '').replace(/\s+/g, ' ').trim(), vis = e => e && e.getClientRects().length;
    const put = (at, where, t, v) => { t = clean(t); if(!t || !/\p{L}/u.test(t)) return; const k = t; (out[k] = out[k] || { at, where, v:clean(v).slice(0, 40) }); };
    const read = at => {
      const root = document.querySelector('.panel.active'), side = document.getElementById('nl-side');
      root.querySelectorAll('.nl-kpi').forEach(k => put(at, 'card', (k.querySelector('.nl-kpi-l') || k.children[0] || k).textContent, k.textContent));
      root.querySelectorAll('th').forEach(h => vis(h) && h.cellIndex > 0 && [...h.closest('table').querySelectorAll('tbody tr')].some(r => r.children[h.cellIndex] && r.children[h.cellIndex].textContent.length < 60 && /\d/.test(r.children[h.cellIndex].textContent)) && put(at, 'head', (h.querySelector('button') || h).textContent.replace(/ [↑↓]$/, ''), ''));
      root.querySelectorAll('tbody tr').forEach(r => { const c = [...r.children]; if(c.length < 2 || !vis(r)) return; const n = c[0].querySelector('b,strong,.nm,.t') || c[0], v = c.slice(1).map(x => x.textContent).join(' '); if(/\d/.test(v)) put(at, 'row', n.childNodes[0] ? n.childNodes[0].textContent : n.textContent, v); });
      side.querySelectorAll('.nl-rc').forEach(r => { if(vis(r) && r.children.length > 1 && /\d/.test(r.children[1].textContent)) put(at, 'side', r.children[0].textContent, r.children[1].textContent); });
    };
    const list = NLP.DOORS.flatMap(d => d.tabs.flatMap(t => [t[2]].concat(t[3] || []).map(x => [t[1], x])));
    for(const [pg, tab] of list){ const at = pg + '/' + tab; NLP.view(pg, tab || undefined); await wait(150); read(at);
      const n = document.querySelectorAll('.panel.active [data-nl-row], .panel.active tr[data-k]').length;
      for(let i = 0; i < Math.min(n, 45); i++){ const r = document.querySelectorAll('.panel.active [data-nl-row], .panel.active tr[data-k]')[i]; if(!r || !vis(r)) continue; r.click(); await wait(25); read(at); } }
    return out;
  });
  // The person's own words (a line, a trip and its costs, an account, a place) are not Horizon's numbers.
  const lost = await p.evaluate(found => {
    const mine = new Set(), f = s => String(s).toLowerCase().trim(), walk = o => { if(o && typeof o === 'object') Object.entries(o).forEach(([k, v]) => { if(typeof v === 'string' && /^(name|title|label|text|group|category)$/.test(k)) mine.add(f(v)); else walk(v); }); }; walk(state);
    NLM.monthNow().groups.forEach(g => mine.add(f(g.name))); const own = t => mine.has(t) || [...mine].some(m => m.length > 3 && (t.startsWith(m) || t.endsWith(', ' + m) || t.endsWith(': ' + m)));
    return Object.entries(found).filter(([k]) => !own(f(k)) && !NLMN.find(k)).map(([k, x]) => `${x.at} · ${x.where} · “${k}” (${x.v})`);
  }, found);
  lost.forEach(x => say('no meaning in nl/x-meaning.js for ' + x)); console.log(`   ${Object.keys(found).length} labels read`);

  console.log('2. Brain and Terminal say what each number means');
  const two = await p.evaluate(async () => {
    const out = [], wait = ms => new Promise(r => setTimeout(r, ms)), txt = () => document.getElementById('nl-side').textContent;
    for(const tab of ['brain', 'terminal']){ NLP.view('nl-today', tab); await wait(700);
      const ids = tab === 'brain' ? NLK.list().map(k => [k.id, NLMN.byCard(k.id)]) : NLKT.state().codes.map(c => [c[0], NLMN.byCode(c[0])]);
      for(const [id, e] of ids){ NLK.pick(id); await wait(30); if(!e || !txt().includes('What this means') || !txt().includes(e.say)) out.push(`${tab}: ${id} does not say what it means`); }
      NLK.pick(null); }
    return out; });
  two.forEach(say);

  console.log('3. “What is …” is answered at once, in English and Swedish, without a key');
  const three = await p.evaluate(() => {
    const out = [], ask = q => { const n = state.nl.chat.length, r = nlReader(q); return r && state.nl.chat.length > n ? state.nl.chat[state.nl.chat.length - 1].content : ''; }; NLP.view('nl-money', 'plan');
    NLMN.LIST.forEach(e => { [[`What is ${e.en[0].toLowerCase()}?`, e.say, 0], [`Vad är ${e.sv[0].toLowerCase()}?`, e.saySv, 1]].forEach(([q, want, sv]) => { const a = ask(q); if(!a.includes(want)) out.push(`“${q}” is not answered with its meaning: ${a.slice(0, 90)}`); if(/undefined|NaN|\[object/.test(a)) out.push(`“${q}”: broken words in the answer`); if(sv && /\b(months?|years?|of|from|tax)\b/.test(a.split('\n')[0])) out.push(`“${q}”: English in the Swedish answer: ${a.split('\n')[0]}`); }); });
    [...NLK.list().map(k => k.id), ...NLKT.state().codes.map(c => c[0])].forEach(id => { const e = NLMN.byCard(id) || NLMN.byCode(id); if(e && NLMN.now(e).val == null) out.push(`${id}: no value in the answer`); });
    const u = ask('What is the zorgle ratio?'); if(!/won’t guess/.test(u)) out.push('an unknown number is not refused: ' + u);
    return out; });
  three.forEach(say);

  console.log('4. A count lists what it counts, by name; a change being tried is said');
  const four = await p.evaluate(async () => {
    const out = [], wait = ms => new Promise(r => setTimeout(r, ms)), names = id => NLMN.items(id), n = id => { const k = NLK.list().find(x => x.id === id); return k && /(\d+)/.test(k.val) ? +/(\d+)/.exec(k.val)[1] : 0; };
    const P = names('pens'); if(P.filter(x => !x.out).length !== n('pens') || P.filter(x => x.out).length !== 1 || !P.find(x => x.out).sub) out.push('pensions: ' + JSON.stringify(P));
    if(names('fit').filter(x => x.tone === 'green').length !== n('fit') || !names('fit').length) out.push('places: ' + JSON.stringify(names('fit')));
    if(names('short').length !== n('short') || !names('short').length) out.push('short months: ' + names('short').length + ' listed, card says ' + n('short'));
    if(names('add').filter(x => !x.out).length !== n('add')) out.push('accounts added to'); if(names('done').length !== n('done') || !names('done').length) out.push('trips done');
    NLP.view('nl-today', 'terminal'); await wait(700);
    for(const c of ['PEN', 'PLC']){ NLK.pick(c); await wait(60); const t = document.querySelector('.nlt-t .cw').textContent; NLMN.items(NLMN.byCode(c).id).forEach(x => { if(!t.includes(x.name)) out.push(`${c}: ${x.name} is not in the list on screen`); }); }
    const plan = NLKT.number('LFT').val, i = document.querySelector('.nlt-t .v1'); i.value = '30000'; i.dispatchEvent(new Event('change', { bubbles:true })); await wait(500);
    const bar = document.querySelector('.nlt-t .tb'), tile = document.querySelector('.nlt-t .tape [data-k="LFT"] small').textContent;
    if(bar.hidden || !/not your real numbers/.test(bar.textContent)) out.push('no bar while a change is tried'); if(!tile.includes(plan)) out.push('the tile does not show the plan: ' + tile);
    NLK.pick('LFT'); await wait(60); if(!document.getElementById('nl-side').textContent.includes('Your plan: ' + plan)) out.push('the side panel does not show the plan’s value');
    nlReader('What is left this month?'); if(!state.nl.chat[state.nl.chat.length - 1].content.includes(plan)) out.push('the answer does not give the plan’s value');
    document.querySelector('.nlt-t .tb .rs').click(); await wait(100); if(NLKT.trying() || !bar.hidden) out.push('“Back to my plan” does not put the plan back');
    return out; });
  four.forEach(say);
  console.log('5. The answer gives the value the page shows');
  const five = await p.evaluate(async () => {
    const out = [], wait = ms => new Promise(r => setTimeout(r, ms)), d = s => String(s).replace(/[^\d−-]/g, ''), ask = q => { const r = nlReader(q); return r ? state.nl.chat[state.nl.chat.length - 1].content : ''; }, want = (q, v, why) => { const a = ask(q); if(!v || !a.split('\n').slice(0, 3).join(' ').includes(v)) out.push(`“${q}” (${why}) should say ${v}: ${a.slice(0, 140)}`); };
    const bal = NLFX.model(), M = v => NLP.money(Math.round(v)); NLP.view('nl-money', 'plan');
    for(let i = 1; i < 6; i++){ NLM.month(1); const t = NLM.monthAt(i).t, mon = NLP.monthLabel(bal.keys[i]); want('What is fun fund?', M(bal.bal[i]), mon); want('What is trips?', M(t.trips), mon); want('What is left at the end?', mon, 'the month on the page'); } for(let i = 0; i < 5; i++) NLM.month(-1);
    want(`What is fun fund at the end of ${new Date(bal.keys[3] + '-01').toLocaleString('en-GB', { month:'long' })}?`, M(bal.bal[3]), 'month in the question');
    want('What is money at 90?', NLP.moneyShort(NLX.figNow().pts.find(x => x[0] >= 90)[1]), 'age in the question'); const e = state.retirementAge - 3, odds = NLX.whatIf(s => { s.retirementAge = e; }, () => FE.retirement.monteCarlo().pct); want(`What is retire at ${e}?`, `${odds} in 100`, 'age in the question');
    want('What is left over from the month before?', M(0), 'this month'); NLM.month(1); want('What is left over from the month before?', M(bal.bal[0]), 'the next month'); NLM.month(-1);
    // One word that is a page's own name opens the page, with Enter and with the round button.
    for(const [w, p, tb] of [['trips', 'nl-plans', 'trips'], ['pensions', 'nl-future', 'accounts'], ['retirement', 'nl-future', 'runway'], ['places', 'nl-plans', 'places'], ['net worth', 'nl-future', 'networth']]) for(const how of ['Enter', 'button']){ nlFlip('overview'); NLP.view('nl-today', 'now'); const i = document.getElementById('nl-ask-input'); i.focus(); i.value = w; i.dispatchEvent(new Event('input', { bubbles:true })); await wait(140); if(how === 'button') document.getElementById('nl-send').click(); else i.dispatchEvent(new KeyboardEvent('keydown', { key:'Enter', bubbles:true, cancelable:true })); await wait(140); if(state.activePanel !== p || NLP.tabOf(p) !== tb) out.push(`“${w}” with ${how} opens ${state.activePanel}/${NLP.tabOf(state.activePanel)}, not ${p}/${tb}`); }
    { nlFlip('overview'); const i = document.getElementById('nl-ask-input'); i.focus(); i.value = 'costs covered'; i.dispatchEvent(new Event('input', { bubbles:true })); await wait(140); document.getElementById('nl-send').click(); await wait(140); if(!/^\*\*Costs covered/.test(state.nl.chat[state.nl.chat.length - 1].content)) out.push('“costs covered” typed on its own is not explained'); if(NLD.read('costs covered').kind !== 'num') out.push('“costs covered” in the open conversation is not explained'); if(!/only what you put aside/.test(ask('How much have we saved?'))) out.push('savings does not say that “Saved so far” is empty'); nlFlip('overview'); }
    // Start from: the page, its cards and the answers move together to a later month, and the plan is not touched.
    { const before = JSON.stringify([state.trips, state.baseSavings, state.monthlyOverrides]), chain = hzLongChain(), sum = n => savedSoFar() + chain.slice(0, n + 1).reduce((t, m) => t + m.savings, 0), today = NLP.cardsOf('nl-money/forecast').map(c => c.value).join();
      for(const f of [1, 5, 11, 12]){ NLP.view('nl-money', 'forecast'); NLM.startFrom(f); const w = chain.slice(f, f + 12), rows = [...document.querySelectorAll('#nlm-fc tbody tr')], c = Object.fromEntries(NLP.cardsOf('nl-money/forecast').map(x => [x.id, x.value])), n = w.filter(m => m.funFund < -.5).length;
        if(rows.length !== 12 || rows.some((r, i) => r.dataset.nlRow !== w[i].key || !r.textContent.includes(M(w[i].funFund)) || !r.textContent.includes(M(sum(f + i))))) out.push(`Start from ${f}: the table is not the 12 months from there`);
        if(c.short !== `${n} of 12` || c.funend !== M(w[11].funFund) || c.savend !== M(sum(f + 11))) out.push(`Start from ${f}: the cards say ${JSON.stringify(c)}`);
        want('What is short months?', `${n} of 12`, `from month ${f}`); want('What is lowest month?', 'You are looking at 12 months from', `from month ${f}`); want('What is savings at the end?', M(sum(f + 11)), `from month ${f}`); want('What is fun fund at the end?', M(w[11].funFund), `from month ${f}`);
        if(NLMN.items('short').length !== n) out.push(`Start from ${f}: the short months are not listed`); if(!document.getElementById('nl-side').textContent.includes('Looking changes nothing in your plan')) out.push(`Start from ${f}: the panel does not say so`); }
      // Back from a month's own lines returns to the month that was looked from.
      NLP.view('nl-money', 'forecast'); await wait(60); NLM.startFrom(5); await wait(60); NLM.goMonth(chain[8].key); await wait(60); nlBack(); await wait(250); if(NLFX.from() !== 5) out.push('Back forgets the month in Start from: ' + NLFX.from());
      NLP.view('nl-money', 'plan'); NLP.view('nl-money', 'forecast'); if(NLFX.from() || NLP.cardsOf('nl-money/forecast').map(c => c.value).join() !== today) out.push('Next 12 months does not open from today again'); if(JSON.stringify([state.trips, state.baseSavings, state.monthlyOverrides]) !== before) out.push('Start from changed the plan');
      for(let i = 20; i < 35; i++){ const x = NLM.monthAt(i).t, y = NLM.monthAt(i + 1).t; if(Math.abs(y.carry - x.end) > 1) out.push(`This month, ${i + 1} months ahead, forgets what was left over`); } }
    if(/kr 0\b|: 0 kr/.test(ask('What is from your saving?'))) out.push('From your saving is said to be 0');
    // Every number says it is a change being tried, and gives the plan beside it.
    NLP.view('nl-today', 'terminal'); await wait(500); const plan = {}; const vals = NLMN.LIST.filter(x => NLMN.now(x).val != null); vals.forEach(x => { plan[x.id] = NLMN.now(x).val; });
    const i = document.querySelector('.nlt-t .v1'); i.value = '30000'; i.dispatchEvent(new Event('change', { bubbles:true })); await wait(500);
    vals.forEach(x => { const n = NLMN.now(x); if(n.plan !== plan[x.id]) out.push(`${x.id}: while a change is tried the plan is said to be ${n.plan}, it is ${plan[x.id]}`); }); if(NLMN.now(NLMN.byId('low')).val === plan.low) out.push('the lowest month does not follow the change');
    document.querySelector('.nlt-t .tb .rs').click(); await wait(100); return out; });
  five.forEach(say);
  if(process.env.LIST) Object.entries(found).forEach(([k, x]) => console.log(`${x.at} | ${x.where} | ${k} | ${x.v}`));
  await b.close(); console.log(bad.length ? `\nFAILED: ${bad.length}` : '\nPASSED'); process.exit(bad.length ? 1 : 0);
})();
