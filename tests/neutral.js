// Horizon is for anyone, in any country. This test fails if that stops being true:
//   1. a new person must start with an empty app: no names, no amounts, no trips, no places
//   2. no office, law or bank of one country may be written into the app (nl/x-minpension.js, a way in for Sweden, is the one exception)
//   3. names that have been taken out must not come back (kept here as fingerprints, not as words)
//   4. for people in other countries every page opens, in their own currency, with no Swedish money words
// Run: node tests/neutral.js
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), FILES = ['index.html'].concat(fs.readdirSync(path.join(ROOT, 'nl')).filter(f => f.endsWith('.js')).map(f => 'nl/' + f));
const bad = [], say = t => { bad.push(t); console.log('  FAIL ' + t); };
const TAKEN_OUT = new Set(['9ea6081a3972a53d']);
const ONE_COUNTRY = /\b(Pensionsmyndigheten|Försäkringskassan|Skatteverket|Collectum|Alecta|Folksam|prisbasbelopp|omställningspension|äktenskapsförord|barnpension|BankID|Social Security Administration|HMRC|Deutsche Rentenversicherung)\b/;
const MAY = { 'nl/x-minpension.js':1, 'nl/handbook.js':/minpension/i };

console.log('1. Words in the files');
for(const f of FILES){
  fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n').forEach((l, i) => {
    const m = ONE_COUNTRY.exec(l); if(m && MAY[f] !== 1 && !(MAY[f] && MAY[f].test(l))) say(`${f}:${i + 1} names “${m[1]}”, which belongs to one country`);
    (l.toLowerCase().match(/[\p{L}]{4,}/gu) || []).forEach(w => { if(TAKEN_OUT.has(crypto.createHash('sha256').update(w).digest('hex').slice(0, 16))) say(`${f}:${i + 1} has a real person’s name`); });
  });
}
(async () => {
  const b = await chromium.launch(), url = 'file://' + path.join(ROOT, 'index.html');
  console.log('2. A new person starts empty');
  { const p = await b.newPage(); await p.goto(url); await p.waitForTimeout(600);
    const got = await p.evaluate(() => { const out = {}, s = state; ['baseIncome','baseExpenses','externalAssets','trips','retirementExpenses','children','places','transactions','journal'].forEach(k => { if(Array.isArray(s[k]) && s[k].length) out[k] = s[k].length; }); ['userName','baseSavings','homeBase','citizenship','birthDate'].forEach(k => { if(s[k]) out[k] = s[k]; }); if(s.partner && s.partner.name) out.partner = s.partner.name; if(s.home && s.home.value) out.home = s.home.value; return out; });
    if(Object.keys(got).length) say('the empty app already holds: ' + JSON.stringify(got)); await p.close(); }
  console.log('3. Every page, for people in other countries');
  const one = async cc => { const c = await b.newContext({ viewport:{ width:1366, height:900 } }), p = await c.newPage(); p.on('pageerror', e => say(`${cc}: ${e.message}`)); await p.goto(url); await p.waitForTimeout(400);
    await p.evaluate(cc => { const cur = COUNTRY_CURRENCY[cc]; state.homeBase = state.citizenship = cc; state.welcomeComplete = true; state.baseCurrency = state.currency = cur; state.currentAge = 41; state.birthYear = CY - 41; state.retirementAge = 66;
      state.partner = { name:'Robin', birthDate:'1987-02-02' }; state.userName = 'Kim'; const l = (name, amount) => ({ id:genId(), name, amount, type:'fixed' });
      state.baseIncome = [l('Kim pay', 4200), l('Robin pay', 3100)]; state.baseExpenses = [l('Mortgage', 1500), l('Food', 700)]; state.baseSavings = 400; state.retirementExpenses = [l('Living', 2500)];
      state.externalAssets = [{ id:genId(), name:'Fund', balance:60000, monthlyContribution:200, growthRate:4, accountType:'standard', taxRate:20, assetType:'investment' }]; localStorage.setItem('horizon-finance-os-v1', JSON.stringify(state)); }, cc);
    await p.reload(); await p.waitForTimeout(1000);
    const res = await p.evaluate(async () => { const out = [], seen = []; const list = NLP.DOORS.flatMap(d => d.tabs.flatMap(t => [t[2]].concat(t[3] || []).map(x => [t[1], x])));
      for(const [pg, tab] of list){ NLP.view(pg, tab || undefined); await new Promise(r => setTimeout(r, 120)); const el = document.getElementById('panel-' + pg), txt = (el ? el.innerText : '') + '\n' + (document.getElementById('nl-side') || {}).innerText; seen.push(pg);
        // One line that is only the name of a currency is a choice in the list of all currencies, not an amount.
        const m = /.{0,30}(\d\s?kr\b|\bkronor\b|\bSEK\b|NaN|undefined|minPension).{0,20}/.exec(txt.split('\n').filter(x => !/^\s*(SEK|Swedish Krona \(SEK\))\s*$/.test(x)).join('\n')); if(m) out.push(`${pg}/${tab}: “${m[0]}”`); if(!el || el.innerText.length < 30) out.push(`${pg}/${tab} is empty`); }
      return { out, n:seen.length }; });
    res.out.forEach(x => say(`${cc} ${x}`)); console.log(`   ${cc}: ${res.n} views opened`); await c.close(); };
  await Promise.all(['GB','KE','US'].map(one));
  await b.close(); console.log(bad.length ? `\nFAILED: ${bad.length}` : '\nPASSED'); process.exit(bad.length ? 1 : 0);
})();
