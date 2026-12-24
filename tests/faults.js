// Faults that were fixed once and must stay fixed. Presses through the app with a made-up plan.
//   node tests/faults.js
const { chromium } = require('playwright'), path = require('path');
const URL0 = 'file://' + path.resolve(__dirname, '..', 'index.html');
let bad = 0;
const same = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if(!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : `\n       got  ${JSON.stringify(got)}\n       want ${JSON.stringify(want)}`}`); };
const PLAN = `state.citizenship='GB';state.homeBase='GB';state.welcomeComplete=true;state.baseCurrency='GBP';state.currency='GBP';state.currentAge=40;state.birthYear=CY-40;state.retirementAge=67;state.planThen={};
  state.baseIncome=[{id:'i',name:'Pay',amount:5000,type:'fixed'}];state.baseExpenses=[{id:'f',name:'Food',amount:600,type:'variable'},{id:'r',name:'Bus',amount:100,type:'fixed'}];state.baseSavings=300;
  state.externalAssets=[{id:'x1',name:'Oak Fund',balance:10000,monthlyContribution:0,growthRate:4,accountType:'standard',taxRate:0,assetType:'investment'}];`;
async function open(b, plan, o){
  o = o || {}; const c = await b.newContext({ viewport:{ width:o.w || 1366, height:o.h || 768 }, hasTouch:!!o.phone, isMobile:!!o.phone }), p = await c.newPage();
  p.on('pageerror', e => { bad++; console.log('FAIL page error: ' + e.message); });
  await p.goto(URL0); await p.waitForTimeout(500);
  if(plan != null){ await p.evaluate(x => { eval(x); localStorage.setItem('horizon-finance-os-v1', JSON.stringify(state)); }, plan); await p.reload(); await p.waitForTimeout(1200); }
  p.w = (ms) => p.waitForTimeout(ms || 350); return p;
}
const waiting = p => p.evaluate(() => [...document.querySelectorAll('.nlm-wait b')].map(x => x.textContent));
const line = (p, name) => p.evaluate(n => { const k = Object.keys(NLM._rows).find(x => NLM._rows[x].name === n); NLM.open(k); }, name);

const T = {
  async mortgage(b){
    let p = await open(b, PLAN + `state.home={value:300000,mortgage:60000,rate:3};`);
    const cost = y => p.evaluate(y => getEffective(y, 5).expenses, y), y = new Date().getFullYear();
    await p.evaluate(() => NLP.record('add', s => { s.baseExpenses.push({ id:'m', name:'Mortgage', amount:1000, type:'fixed' }); }));
    same('mortgage: the cost ends when the loan is paid', [await cost(y + 2), await cost(y + 8)], [1700, 700]);
    await p.evaluate(() => nlUndo());
    same('mortgage: undo gives the loan back to the home', await p.evaluate(() => [state.home.mortgage, state.lineEnds]), [60000, null]);
    await p.context().close();
    // Interest left empty: nothing is worked out, and the page says so.
    p = await open(b, PLAN); await p.evaluate(() => NLP.view('nl-future', 'networth')); await p.w();
    await p.fill('#nlq-value', '300000'); await p.fill('#nlq-owe', '60000'); await p.w(); await p.evaluate(() => NLQ.save()); await p.w();
    await p.evaluate(() => NLP.record('add', s => { s.baseExpenses.push({ id:'m', name:'Mortgage', amount:1000, type:'fixed' }); })); await p.w();
    same('mortgage: no interest typed, no end made up', [await p.evaluate(y => getEffective(y, 5).expenses, y + 8), /Not known\s*type the interest/.test(await p.innerText('.panel.active'))], [1700, true]);
    await p.fill('#nlq-rate', '3'); await p.w(); await p.evaluate(() => NLQ.save()); await p.w();
    same('mortgage: interest typed later, the cost ends', await p.evaluate(y => getEffective(y, 5).expenses, y + 8), 700);
    // No interest at all, typed as 0: the cost is taken away and comes back, and still ends.
    await p.fill('#nlq-rate', '0'); await p.w(); await p.evaluate(() => NLQ.save()); await p.w();
    same('mortgage: a typed 0% is remembered', await p.evaluate(y => { NLP.record('off', s => { s.baseExpenses = s.baseExpenses.filter(x => x.name !== 'Mortgage'); }); NLP.record('on', s => { s.baseExpenses.push({ id:'m2', name:'Mortgage', amount:1000, type:'fixed' }); }); return getEffective(y, 5).expenses; }, y + 8), 700);
    // Taken off on purpose: a new value of the home does not put it back.
    await p.evaluate(() => { NLP.record('no end', s => hzSetEnd(s, 'expenses', 'Mortgage', null)); NLP.view('nl-future', 'networth'); }); await p.w();
    await p.fill('#nlq-value', '310000'); await p.w(); await p.evaluate(() => NLQ.save()); await p.w();
    same('mortgage: taken off on purpose, it stays off', await p.evaluate(y => [state.home.value, getEffective(y, 5).expenses, state.lineEnds || null], y + 8), [310000, 1700, null]);
    await p.context().close();
  },
  async country(b){
    const p = await open(b); same('no country: a first visit starts at Your plan', await p.evaluate(() => state.activePanel), 'nl-yourplan');
    same('no country: every page opens', await p.evaluate(async () => { const o = []; for(const d of NLP.DOORS) for(const t of d.tabs){ NLP.view(t[1], t[2]); await new Promise(r => setTimeout(r, 40)); if(state.activePanel !== t[1]) o.push(t[1]); } return o; }), []);
    await p.evaluate(() => NLP.view('nl-future', 'accounts')); await p.w(); await p.reload(); await p.w(1200);
    // If this fails: 0 stored keys means the browser lost its storage in the reload; otherwise the app forgot the page.
    console.log(`     (after the reload: ${await p.evaluate(() => Object.keys(localStorage).length)} stored keys, address ${await p.evaluate(() => location.hash)})`);
    same('no country: a reload stays on the page', await p.evaluate(() => [state.activePanel, NLP.ui('nl-future').tab]), ['nl-future', 'accounts']);
    await p.context().close();
  },
  async waiting(b){
    const p = await open(b, PLAN); await p.evaluate(() => { NLP.view('nl-money', 'plan'); NLM.addLine(); }); await p.w();
    await p.fill('#nlm-name', 'Gym'); await p.fill('#nlm-amt', '45'); await p.w(); await p.evaluate(() => NLP.view('nl-today', 'now')); await p.w(); await p.reload(); await p.w(1200);
    await p.evaluate(() => NLP.view('nl-money', 'plan')); await p.w(); same('unsaved line: still there after leaving and a reload', await waiting(p), ['Gym, £45']);
    await p.evaluate(() => NLM.addLine()); await p.w(); same('unsaved line: + Add a line opens it as typed', await p.inputValue('#nlm-name'), 'Gym'); await p.evaluate(() => NLM.close()); await p.w();
    for(const v of ['650', '700']){ await line(p, 'Food'); await p.w(); await p.evaluate(() => NLM.set('where', 'month')); await p.w(100); await p.fill('#nlm-amt', v); await p.w(); await p.evaluate(() => NLM.month(1)); await p.w(); }
    same('unsaved line: one for each month', (await waiting(p)).map(x => x.slice(0, 10)), ['Food, £650', 'Food, £700']);
    await p.evaluate(() => NLM.month(-1)); await p.w(); await line(p, 'Food'); await p.w(); same('unsaved line: the line opens as typed', await p.inputValue('#nlm-amt'), '700');
    await p.click('#nl-side .nl-black'); await p.w(600); same('unsaved line: saved, only the other one waits', [(await waiting(p)).length, await p.evaluate(() => Object.values(state.monthlyOverrides).length)], [1, 1]);
    await p.click('.nlm-wait .nl-link, .nlm-wait button:last-child, .nlm-wait a'); await p.w(); same('unsaved line: thrown away', [(await waiting(p)).length, await p.evaluate(() => localStorage.getItem('horizon-finance-os-v1:waiting'))], [0, null]);
    // Typed in one currency, saved in another: worth what was typed.
    await p.evaluate(() => { state.exchangeRates = Object.assign({}, state.exchangeRates, { GBP:1, USD:1.27 }); NLM.addLine(); }); await p.w(); await p.fill('#nlm-name', 'Club'); await p.fill('#nlm-amt', '45'); await p.w();
    await p.evaluate(() => { NLP.view('nl-today', 'now'); applyCurrency('USD'); }); await p.w(); await p.evaluate(() => { NLP.view('nl-money', 'plan'); NLM.addLine(); }); await p.w(); await p.click('#nl-side .nl-black'); await p.w(600);
    same('unsaved line: another currency does not change its worth', await p.evaluate(() => (state.baseExpenses.find(x => x.name === 'Club') || {}).amount), 45);
    // Two months that have both passed: neither pushes the other out.
    await p.evaluate(() => { const at = CY * 12 + CM, w = NLP.ui('nl-money').wip, one = (i, a) => { w[`e:food|${i}`] = { id:'e:food', at:i, edit:{ where:'month' }, vals:{ 'nlm-amt':String(a) }, cur:'USD', base:a, name:'Food' }; }; one(at - 4, 801); one(at - 3, 802); NLP.renderPage('nl-money'); }); await p.w();
    await p.click('.nlm-wait .nl-gp'); await p.w(); await p.evaluate(() => NLP.view('nl-today', 'now')); await p.w(); await p.evaluate(() => NLP.view('nl-money', 'plan')); await p.w(); await p.click('.nlm-wait .nl-gp'); await p.w(); await p.evaluate(() => NLP.view('nl-today', 'now')); await p.w();
    same('unsaved line: two passed months both wait', await p.evaluate(() => Object.keys(NLP.ui('nl-money').wip).length), 2);
    await p.context().close();
  },
  async five(b){
    // Trips in four months, some of them making months (and so years) short.
    const p = await open(b, PLAN + `state.baseSavings=4200;{const at=n=>{const d=new Date(CY,CM+n,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-10'};state.trips=[1,2,4,6].map(n=>({id:'t'+n,name:'Trip '+n,status:'planned',expenses:[{id:'c'+n,name:'Hotel',amount:900,date:at(n)}]}))}`);
    const panel = () => p.evaluate(() => ({ t:document.getElementById('nl-side').innerText, g:[...document.querySelectorAll('#nl-side .nlk-g i')].map(i => ({ 'rgb(194, 69, 59)':'R', 'rgb(59, 140, 99)':'G' })[getComputedStyle(i).backgroundColor] || '-').join('') }));
    const pick = async (tab, id) => { await p.evaluate(([t, i]) => { NLP.view('nl-today', t); NLK.pick(i); }, [tab, id]); await p.w(500); return panel(); };
    const pens = (await pick('terminal', 'PEN')).t + (await pick('brain', 'pens')).t;
    same('no minPension outside Sweden; a pension paper instead', [/minpension/i.test(pens), (pens.match(/Bring in a pension paper/g) || []).length], [false, 2]);
    const ask = q => p.evaluate(q => { const d = NLD.read(q); return d.kind + ':' + (d.title || d.task); }, q);
    same('“How do I import my pensions” outside Sweden and in Sweden', [await ask('how do i import my pensions'), await p.evaluate(() => { state.homeBase = 'SE'; const r = NLD.read('how do i import my pensions').title; state.homeBase = 'GB'; return r; })], ['chapter:Bring in a pension paper from any country', 'Bring in pensions from minPension']);
    const mon = i => p.evaluate(i => NLFX.monthLong(get12Months()[i].key), i), ms = [await mon(1), await mon(2), await mon(4), await mon(6)], trp = await pick('terminal', 'TRP');
    same('Trips names every month with a trip', [trp.t.includes(`Trips are paid in ${ms[0]}, ${ms[1]}, ${ms[2]} and ${ms[3]}.`), ms.every(m => trp.t.includes(m + ':'))], [true, true]);
    const years = await p.evaluate(() => NLM.yearsNow().rows.map(r => r.net >= 0 ? 'G' : 'R').join('')), months = await p.evaluate(() => get12Months().map(m => m.funFund >= -.5 ? 'G' : 'R').join(''));
    // Grey: no trip. Green: a trip and the month ends above zero. Red: a trip and it ends short.
    const strip = () => p.evaluate(() => get12Months().map(m => !m.expenseItems.some(x => x.fromTrip && x.amount > 0) ? '-' : m.funFund < -.5 ? 'R' : 'G').join('')), t1 = await strip();
    same('the Trips strip: red only for a trip month that ends short, grey without a trip', trp.g, t1);
    await p.evaluate(() => { state.funFundStarts = { ...(state.funFundStarts || {}) }; window.__sv = state.baseSavings; state.baseSavings = 3400; invalidateSelectors(); }); const t2 = await strip(), trp2 = await pick('terminal', 'TRP');
    same('the Trips strip follows the plan', [trp2.g === t2, t1 !== t2 && /G/.test(t1 + t2) && /R/.test(t1 + t2), /Trip months that end short/.test(trp2.t) === /R/.test(t2)], [true, true, true]);
    same('the Trips graph has the strip’s colours', await p.evaluate(() => [...document.querySelectorAll('.nlx-terminal svg[role=img] g rect[rx="2"]')].map(r => ({ '#6C7B82':'-', '#FF8A7E':'R', '#4DB985':'G' })[r.getAttribute('fill')] || '?').join('')), t2);
    // The Trend line in the Trips row: the same colours, in the same order.
    const trend = () => p.evaluate(() => { const r = [...document.querySelectorAll('.nlx-terminal .nlt-t tr')].find(x => /TRP/.test(x.textContent)); return [...r.querySelectorAll('svg.sp path')].map(x => ({ '#8A979C':'-', '#FF8A7E':'R', '#FFB547':'A', '#5FD49A':'G' })[x.getAttribute('stroke')] || '?').join(''); });
    same('the Trend line in the Trips row has the strip’s colours', await trend(), t2.replace(/(.)\1+/g, '$1'));
    await p.evaluate(() => { state.baseSavings = window.__sv; invalidateSelectors(); });
    // Every monthly number: the strip, the graph and the Trend line agree month by month, and the first month has the colour of State.
    const looks = async code => { const g = (await pick('terminal', code)).g; return [g, ...await p.evaluate(code => { const N = { '#6C7B82':'-', '#8A979C':'-', '#FF8A7E':'R', '#FFB547':'A', '#4DB985':'G', '#5FD49A':'G' }, r = document.querySelector(`.nlx-terminal tr[data-k="${code}"]`); return [[...document.querySelectorAll('.nlx-terminal svg[role=img] g rect[rx="2"]')].map(x => N[x.getAttribute('fill')] || '?').join(''), [...r.querySelectorAll('svg.sp path.ln1')].map(x => N[x.getAttribute('stroke')] || '?').join(''), r.querySelector('.dot').classList.contains('ruby') ? 'R' : r.querySelector('.dot').classList.contains('amber') ? 'A' : 'G']; }, code)]; };
    const odd = []; for(const c of ['FUN', 'LFT', 'OUT', 'INC', 'CST', 'CRT', 'SRT', 'SAV', 'COV', 'TRP']){ const [g, bars, ln, st] = await looks(c); if(g.length !== 12 || g !== bars || ln !== g.replace(/(.)\1+/g, '$1') || (!['FUN', 'TRP'].includes(c) && g[0] !== st)) odd.push([c, g, bars, ln, st].join(' ')); }
    same('every monthly number has one colour for each month, in the strip, the graph and the Trend line', odd, []);
    const funWant = await p.evaluate(() => get12Months().map(m => m.funFund < -.5 ? 'R' : 'G').join('')), funGot = await looks('FUN');
    same('the Fun Fund’s Trend line is red only where it is below zero', [funGot[0] === funWant, /G/.test(funWant) && /R/.test(funWant)], [true, true]);
    same('the small bar for Short months has one box for each month', await p.evaluate(() => [...document.querySelectorAll('.nlx-terminal tr[data-k="SHT"] svg.sp rect')].map(x => x.getAttribute('fill') === '#FF8A7E' ? 'R' : 'G').join('')), funWant);
    same('a red number has red in its small bar, an amber one has amber', await p.evaluate(() => { const o = []; ['WAL', 'LST'].forEach(c => { const r = document.querySelector(`.nlx-terminal tr[data-k="${c}"]`), t = r.querySelector('.dot').classList, a = r.querySelector('svg.sp rect'); if(a && a.getAttribute('fill') !== (t.contains('ruby') ? '#FF8A7E' : '#FFB547')) o.push(c); }); return o; }), []);
    await p.evaluate(() => { window.__ex = state.baseExpenses; state.baseExpenses = [...state.baseExpenses, { name:'Insurance', amount:40 }]; invalidateSelectors(); NLP.view('nl-today', 'now'); }); await p.w(400);
    await p.locator('#nl-ask textarea, #nl-ask input').first().fill('insurance'); await p.w(500); await p.keyboard.press('Enter'); await p.w(600);
    same('“insurance” and Enter opens the line with that name', await p.evaluate(() => [state.activePanel, NLP.ui('nl-money').chosen]), ['nl-money', 'e:insurance']);
    await p.evaluate(() => { state.baseExpenses = window.__ex; invalidateSelectors(); });
    same('the Lowest month card’s line is red only below zero', await p.evaluate(() => { NLP.view('nl-money', 'forecast'); return new Promise(r => setTimeout(() => { const c = [...document.querySelectorAll('.panel.active .nl-kpi')].find(x => /Lowest month/.test(x.textContent)); r([...c.querySelectorAll('svg path')].filter(x => x.getAttribute('vector-effect')).map(x => x.getAttribute('stroke')).filter((x, i, a) => a.indexOf(x) === i).length); }, 500)); }), 2);
    same('the test plan has good and short years and months', [/G/.test(years) && /R/.test(years), /G/.test(months) && /R/.test(months)], [true, true]);
    same('good years and months are green, short ones red, each in its place', [(await pick('terminal', 'YRS')).g, (await pick('brain', 'years')).g, (await pick('terminal', 'SHT')).g], [years, years, months]);
    same('Brain shows the same places', [(await pick('brain', 'yshort')).g, (await pick('brain', 'short')).g], [years, months]);
    // The plan run out of money some years after work stops: those years green, the rest red.
    const out = await p.evaluate(() => { state.externalAssets[0].balance = 300000; state.retirementExpenses = [{ id:'re', name:'Living', amount:20000, type:'fixed' }]; invalidateSelectors(); const f = NLX.figNow(); return [f.runout, f.lifeExp, f.retAge]; });
    const lasts = 'G'.repeat(Math.max(0, out[0] - out[2])) + 'R'.repeat(Math.max(0, out[1] - out[0]));
    same('the test plan runs out of money', /R/.test(lasts) && /G/.test(lasts), true);
    same('Brain and Terminal agree on the years your money lasts', [(await pick('brain', 'lasts')).g, (await pick('terminal', 'LST')).g], [lasts, lasts]);
    for(const [q, first] of [['open short years', 'Go'], ['show short months', 'Go'], ['what is the shortfall', 'Ask'], ['short term savings', 'Go']]) same(`“${q}” does not open the first short month`, await p.evaluate(q => { const x = NLP.suggest(q)[0]; return [x.kind, /^Why/.test(x.text)]; }, q), [first, false]);
    const big = async id => { await pick('terminal', id); return p.evaluate(() => { const s = [...document.querySelectorAll('.nlx-terminal svg[role=img]')].find(x => x.querySelectorAll('rect[rx="4"]').length); return [...s.querySelectorAll('rect[rx="4"]')].map(r => r.getAttribute('fill') === '#2F7F5B' ? 'G' : 'R').join(''); }); };
    same('the big picture in Terminal shows the same as the side panel', [await big('YRS'), await big('SHT')], [years, months]);
    await p.evaluate(() => NLP.view('nl-money', 'forecast')); await p.w();
    const on = () => p.evaluate(() => { const a = document.activeElement, g = a.closest && a.closest('.nl-bars'); return g ? [[...document.querySelectorAll('.nl-bars')].indexOf(g), [...g.children].indexOf(a)] : a.tagName; });
    await p.focus('.nl-bars.sav .b:nth-child(4)'); await p.keyboard.press('Enter'); await p.w(); const one = await on(); await p.keyboard.press('Enter'); await p.w(); const two = await on(); await p.keyboard.press('Tab');
    same('a graph bar keeps the keyboard after Enter', [one, two, await on()], [[1, 3], [1, 3], [1, 4]]);
    for(const [tab, g] of [['nl-money/years', '.nle-yr'], ['nl-future/networth', '.nlq-yrs']]){ await p.evaluate(t => { if(t[0] === 'nl-future') NLP.record('home', s => { s.home = { value:300000, mortgage:60000, rate:3 }; }); else NLP.record('end', s => { s.lineEnds = { 'e:bus':{ end:`${CY + 5}-06` } }; }); NLP.view(...t); }, tab.split('/')); await p.w(); await p.focus(g + ' button:nth-of-type(2)'); await p.keyboard.press('Enter'); await p.w();
      same(`the graph on ${tab} keeps the keyboard after Enter`, await p.evaluate(g => { const a = document.activeElement; return a.closest && a.closest(g) ? [...a.parentNode.querySelectorAll('button')].indexOf(a) : a.tagName; }, g), 1); }
    const book = () => p.evaluate(() => { NLD.openBook(); const r = !!document.getElementById('nld-ch-minpension'); nlCloseInfo(); return r; });
    same('the Handbook lists minPension only in Sweden', [await book(), await p.evaluate(() => { state.homeBase = 'SE'; NLD.openBook(); const r = !!document.getElementById('nld-ch-minpension'); nlCloseInfo(); state.homeBase = 'GB'; return r; })], [false, true]);
    for(const q of ['what is short months?', 'short months', 'what is short years?']){ await p.evaluate(() => { nlFlip('overview'); NLP.view('nl-money', 'forecast'); }); await p.w(); await p.fill('#nl-ask-input', q); await p.keyboard.press('Enter'); await p.w(500);
      same(`“${q}” and Enter answers what the number is`, await p.evaluate(() => [NLP.ui('nl-money').tab, /^\*\*Short (months|years): /.test(state.nl.chat.slice(-1)[0].content)]), ['forecast', true]); }
    same('“why short” still goes to the short month first', await p.evaluate(() => /^Why .+ is short/.test(NLP.suggest('why short')[0].text)), true);
    await p.context().close();
    const q = await open(b, PLAN, { w:390, h:844, phone:true });
    for(const k of ['SHT', 'YRS', 'LST']){ await q.evaluate(k => { NLP.view('nl-today', 'terminal'); NLK.pick(k); }, k); await q.w(600);
      same(`phone: the words under ${k} are not cut`, await q.evaluate(() => { const s = [...document.querySelectorAll('.nlx-terminal svg[role=img]')].find(x => x.querySelector('text tspan')); if(!s) return 'no words'; const r = s.getBoundingClientRect(); return [...s.querySelectorAll('tspan')].every(t => { const b = t.getBoundingClientRect(); return b.right <= Math.min(r.right, innerWidth) + 1 && b.bottom <= r.bottom + 1; }); }), true); }
    await q.context().close();
  },
  async small(b){
    const p = await open(b, PLAN);
    same('undo of a balance: this month’s net worth goes back', await p.evaluate(() => { NLP.view('nl-future', 'accounts'); const n = () => state.nwHistory.slice(-1)[0].total; NLF.accSet('x1', 'balance', '10001'); const a = n(); NLF.accSet('x1', 'balance', '50000'); const c = n(); document.querySelector('#nl-toast button').click(); return [c - a, n() - a]; }), [39999, 0]);
    same('a minus amount is refused, however it is typed', await p.evaluate(() => ['-5', 'kr -5', '–5', '(5)', '5-'].map(v => { NLF.accSet('x1', 'balance', v); return state.externalAssets[0].balance; })), [10001, 10001, 10001, 10001, 10001]);
    same('“Savings 900” prepares a change and saves nothing; a year is no amount', await p.evaluate(async y => { const t = NLP.typedChange; const l0 = NLP.suggest('Food ' + y)[0]; if(l0 && l0.kind === 'Change') return 'a year became an amount'; const r = ['Savings 900', 'save 900 a month', 'Spara 900', 'Savings ' + y, 'Food ' + y].map(x => !!t(x)); nlAsk('Savings 900'); await new Promise(r => setTimeout(r, 300)); return r.concat(state.baseSavings, Object.values(state.nl.proposals).length); }, new Date().getFullYear() + 3), [true, true, true, false, false, 300, 1]);
    const gap = await p.evaluate(() => { const k = i => { const d = new Date(CY, CM - i, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; }; state.planThen = {}; state.funFundStarts = { [k(4)]:1000 }; invalidateSelectors(); return Math.round(get12Months()[0].carryIn); });
    same('months not opened: every month’s leftover is carried', gap, 1000 + 4 * 4000);
    const end = async id => { await p.evaluate(i => { nlFlip('overview'); NLP.view('nl-today', 'now'); NLD.guide(i); }, id); for(let i = 0; i < 12 && await p.evaluate(() => !!NLD.guideState()); i++) await p.evaluate(() => NLD.next()); return p.evaluate(() => document.querySelector('#nld-guide .nld-gt').textContent); };
    same('guides: “Done” only when something was saved', [await end('add-account'), await end('forecast')], ['That’s all the steps. Nothing has been saved yet.', 'That’s all the steps.']);
    await p.evaluate(() => { NLD.stop(); NLD.openBook('restore'); }); await p.w(300);
    same('Handbook: fits the window and opens at the chapter', await p.evaluate(() => { const w = document.getElementById('nl-info').getBoundingClientRect(), c = document.getElementById('nld-ch-restore').getBoundingClientRect(); return [w.top >= 0 && w.bottom <= innerHeight, c.top >= w.top && c.top < w.bottom - 40]; }), [true, true]);
    await p.context().close();
    const q = await open(b, PLAN + 'state.children=[];', { w:390, h:844, phone:true }); await q.evaluate(() => { NLP.view('nl-yourplan', ''); NLY.pick_row('children'); NLP.openSheet(); }); await q.w();
    await q.locator('#nl-side button:has-text("Yes, we have children")').tap(); await q.w(500);
    same('phone: “Yes, we have children” keeps the panel open', await q.evaluate(() => document.getElementById('nl-side').classList.contains('open') && !!document.getElementById('nls-kid-name-0')), true);
    await q.context().close();
  },
};
(async () => {
  const b = await chromium.launch(), only = process.argv[2];
  await Promise.all(Object.keys(T).filter(k => !only || k === only).map(k => T[k](b).catch(e => { bad++; console.log(`FAIL ${k}: ${e.message.slice(0, 300)}`); })));
  await b.close(); console.log(bad ? `\n${bad} FAILED` : '\nPASSED'); process.exit(bad ? 1 : 0);
})();
