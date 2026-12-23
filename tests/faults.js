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
