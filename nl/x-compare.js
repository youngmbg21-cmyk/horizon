/* ══ NEW LOOK (L+S) · Future › Compare ═════════════════════════════════════
   Two futures side by side: your plan today, and the same plan with another
   retirement age, another saving amount or another lifestyle. One chart with
   both lines, and one table of what you trade. The second future is worked
   out on a temporary copy of the plan (NLX.figIf) and is never saved until
   the person presses the black button; that save is in History, with Undo.  */
(function(){
  'use strict';
  if(!window.NLX) return;
  const P = 'nl-future', H = NLP.h, X = NLX;
  const U = () => NLP.ui(P);
  const M = v => NLP.money(Math.round(Number(v) || 0)), MS = v => NLP.moneyShort(Number(v) || 0);

  function cmp(){
    const u = U(), f = X.figNow();
    if(!u.cmp) u.cmp = { age:(f.retAge - 3 > f.cur + 1 ? f.retAge - 3 : Math.min(f.lifeExp - 1, f.retAge + 1)), more:0, sc:f.scenario };
    const c = u.cmp;
    c.age = Math.max(f.cur + 1, Math.min(f.lifeExp - 1, Math.round(Number(c.age) || f.retAge)));
    if(!X.SC[c.sc]) c.sc = f.scenario;
    c.more = Math.round(Number(c.more) || 0);
    if(f.save + c.more < 0) c.more = -f.save;
    return c;
  }
  const mut = c => s => { s.retirementAge = c.age; if(c.more) X.addSaving(s, c.more); s.retirementScenario = c.sc; };
  function parts(c, f){
    const out = [];
    if(c.age !== f.retAge) out.push(`retire at ${c.age}`);
    if(c.more) out.push(`save ${M(Math.abs(c.more))} ${c.more > 0 ? 'more' : 'less'} a month`);
    if(c.sc !== f.scenario) out.push(`${X.SC[c.sc]} lifestyle`);
    return out;
  }
  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
  const interp = (pts, x) => { if(!pts.length || x < pts[0][0] || x > pts[pts.length - 1][0]) return null; for(let i = 1; i < pts.length; i++){ if(x <= pts[i][0]){ const a = pts[i - 1], b = pts[i], t = (x - a[0]) / ((b[0] - a[0]) || 1); return a[1] + (b[1] - a[1]) * t; } } return pts[pts.length - 1][1]; };

  function chart(a, b, label){
    return (w, h) => {
      const x0 = a.cur, x1 = Math.max(a.endAge || a.lifeExp, b.endAge || b.lifeExp);
      const T = NLP.ticks(0, Math.max(1, ...a.pts.map(p => p[1]), ...b.pts.map(p => p[1])), 4, v => v === 0 ? '0' : MS(v));
      const ages = []; for(let g = Math.ceil(x0); g <= Math.floor(x1); g++) ages.push(g);
      // Age ticks: the two retirement ages, unless they sit too close to print both (then the second future's).
      let mids = [a.retAge, b.retAge].filter((v, i, arr) => arr.indexOf(v) === i && v > x0 + 2 && v < x1 - 2);
      if(mids.length === 2 && Math.abs(mids[0] - mids[1]) / ((x1 - x0) || 1) * (w - 74) < 26) mids = [b.retAge];
      const xt = [[x0, String(Math.round(x0))]].concat(mids.map(v => [v, String(v)])).concat([[x1, String(Math.round(x1))]]);
      return NLP.chart({ w, h, x:[x0, x1], y:[T.min, T.max], pad:{ l:58, r:16, t:16, b:24 }, yt:T.ticks, xt, label:'Your plan today and ' + label + ', everything you own by age',
        hover:{ n:ages.length, x:i => ages[i], title:i => 'Age ' + ages[i],
          rows:i => [{ name:'Your plan today', value:interp(a.pts, ages[i]) == null ? '' : M(interp(a.pts, ages[i])), color:'var(--nl-ink)' }, { name:cap(label), value:interp(b.pts, ages[i]) == null ? '' : M(interp(b.pts, ages[i])), color:'var(--nl-accent)', dash:true }],
          y:i => [{ v:interp(a.pts, ages[i]), color:'var(--nl-ink)' }, { v:interp(b.pts, ages[i]), color:'var(--nl-accent)' }].filter(q => q.v != null) },
        draw:({ sx, sy, line }) => {
          let g = `<path d="${line(a.pts)}" fill="none" stroke="var(--nl-ink)" stroke-width="2.2" stroke-linejoin="round"/>`;
          g += `<path d="${line(b.pts)}" fill="none" stroke="var(--nl-accent)" stroke-width="2.2" stroke-dasharray="7 5" stroke-linejoin="round"/>`;
          const dot = (f, col, up) => {
            const end = f.pts[f.pts.length - 1]; if(!end) return '';
            const ry = interp(f.pts, f.retAge);
            let o = `<circle cx="${sx(end[0]).toFixed(1)}" cy="${sy(end[1]).toFixed(1)}" r="3.6" fill="${col}"/>`;
            o += `<text class="lab" style="fill:${col}" x="${(sx(end[0]) - 6).toFixed(1)}" y="${(sy(end[1]) + (up ? -9 : 16)).toFixed(1)}" text-anchor="end">${H(MS(end[1]))} at ${Math.round(end[0])}</text>`;
            if(ry != null){ o += `<circle cx="${sx(f.retAge).toFixed(1)}" cy="${sy(ry).toFixed(1)}" r="3.6" fill="${col}"/>`;
              o += `<text class="lab" style="fill:${col}" x="${(sx(f.retAge) + (up ? -8 : 8)).toFixed(1)}" y="${(sy(ry) + (up ? -8 : 16)).toFixed(1)}" text-anchor="${up ? 'end' : 'start'}">${H(MS(ry))} at ${f.retAge}</text>`; }
            return o;
          };
          // A dotted line where a pension starts: black in your plan today, green in the second future, blue in both.
          const marks = new Map();
          [[a, 'a'], [b, 'b']].forEach(([f, k]) => (f.pensions || []).filter(q => q.monthly > 0 && q.start > x0 && q.start < x1).forEach(q => {
            const m = marks.get(q.start) || { age:q.start, in:new Set(), names:new Set() }; m.in.add(k); m.names.add(q.name); marks.set(q.start, m); }));
          // Each label takes the lowest row whose last label ended before it starts (estimated width), up to 4 rows.
          const rowEnd = [-1e9, -1e9, -1e9, -1e9];
          [...marks.values()].sort((p, q) => p.age - q.age).forEach(m => {
            const col = m.in.size === 2 ? '#48639A' : m.in.has('a') ? 'var(--nl-ink)' : 'var(--nl-accent)';
            const x = sx(m.age), y0 = sy(T.max), y1 = sy(T.min);
            const txt = `${m.names.size === 1 ? [...m.names][0] : 'Pensions'} from ${m.age}`, wEst = txt.length * 6.4 + 10;
            let row = rowEnd.findIndex(e => e < x); if(row < 0) row = rowEnd.indexOf(Math.min(...rowEnd)); rowEnd[row] = x + 5 + wEst;
            g += `<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${y0.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="${col}" stroke-width="1.2" stroke-dasharray="2 3" opacity=".75"/>`;
            g += `<text class="lab" style="fill:${col}" x="${(x + 5).toFixed(1)}" y="${(y1 - 8 - row * 15).toFixed(1)}">${H(m.names.size === 1 ? [...m.names][0] : 'Pensions')} from ${m.age}</text>`;
          });
          const aEnd = a.pts.length ? a.pts[a.pts.length - 1][1] : 0, bEnd = b.pts.length ? b.pts[b.pts.length - 1][1] : 0;
          return g + dot(a, 'var(--nl-ink)', aEnd >= bEnd) + dot(b, 'var(--nl-accent)', aEnd < bEnd);
        } });
    };
  }

  function render(){
    const f = X.figNow(), c = cmp(), pr = parts(c, f), same = !pr.length;
    const g = same ? f : X.figIf(mut(c));
    const label = same ? 'the same plan' : pr.join(' + ');
    const seg = `<span class="nl-seg" role="group" aria-label="Lifestyle in the second future">${Object.keys(X.SC).map(k => `<button type="button" aria-pressed="${c.sc === k}" onclick="NLC.set('sc','${k}')">${X.SC[k]}</button>`).join('')}</span>`;
    let h = `<div class="nlx-ctl"><label>The second future: retire at <input type="text" inputmode="numeric" class="nl-num-in" id="nlc-age" data-nl-keep="no" value="${c.age}" aria-label="Retire at, in the second future" onchange="NLC.set('age',this.value)"></label>` +
      `<label>save <input type="text" inputmode="decimal" class="nl-num-in" id="nlc-more" data-nl-keep="no" value="${X.shown(c.more)}" aria-label="Save more each month, in the second future" onchange="NLC.set('more',this.value)"> ${H(X.sym())} more a month</label>` +
      `<label>lifestyle ${seg}</label></div>`;
    const L = f.lifeExp;
    const title = same ? `Both futures are the same: ${X.of100(f.pct)} futures last to ${L}. Change something above.`
      : (g.pct != null && f.pct != null ? `${cap(label)}: ${g.pct} of 100 futures last to ${g.lifeExp}. Your plan today: ${f.pct} of 100.` : `${cap(label)}, next to your plan today.`);
    h += NLP.card(title, 'Everything you own by age. Solid: your plan today. Dashed: the second future. Estimate.',
      NLP.chartBox(chart(f, g, label), 230, 'Two futures') + NLP.legend([{ label:'Your plan today', color:'var(--nl-ink)', dash:false }, { label:cap(label), color:'var(--nl-accent)', dash:true }].concat(hasPen(f, g) ? [{ label:'A pension starts', color:'#48639A', dot:true }] : [])));
    const dpct = (g.pct != null && f.pct != null) ? g.pct - f.pct : null;
    let rn = 0;
    const tr = (n, name, det, a, b, d) => `<tr><td class="mk">${++rn}</td><td><span class="nm">${H(name)}</span><span class="sub">${H(det)}</span></td><td class="r">${H(a)}</td><td class="r">${H(b)}</td><td class="r">${d}</td></tr>`;
    const yrs = v => `${v} ${X.plural(v, 'year', 'years')}`;
    const dy = g.retAge - f.retAge;
    const rows = [
      tr(1, 'Years of work left', `From your age, ${f.cur}`, String(Math.max(0, f.retAge - f.cur)), String(Math.max(0, g.retAge - g.cur)), dy ? NLP.badge(`${yrs(Math.abs(dy))} ${dy < 0 ? 'fewer' : 'more'}`, dy < 0 ? 'green' : 'amber') : 'The same'),
      tr(2, `Futures that last to ${L}`, 'Of 1,000 runs with good and bad market years', X.of100(f.pct), X.of100(g.pct), dpct == null ? '' : dpct ? NLP.badge(`${Math.abs(dpct)} ${dpct > 0 ? 'more' : 'fewer'}`, dpct > 0 ? 'green' : 'amber') : 'The same'),
      tr(3, 'Money when you stop work', `At ${f.retAge} and at ${g.retAge}, the likely future`, M(f.atRet), M(g.atRet), H(diffMoney(g.atRet - f.atRet))),
      tr(4, `Money at ${Math.round(g.endAge || L)}`, g.runout ? `In the second future the money runs out at about ${Math.round(g.runout)}` : 'The likely future', M(f.atEnd), M(g.atEnd), H(diffMoney(g.atEnd - f.atEnd))),
      ...penRows(f, g, tr),
      tr(5, 'Saving each month', 'From your plan', M(f.save), M(g.save), g.save !== f.save ? H(diffMoney(g.save - f.save)) : 'The same'),
      tr(6, 'Lifestyle in retirement', 'Lean, Baseline or Comfortable', X.SC[f.scenario] || f.scenario, X.SC[g.scenario] || g.scenario, g.scenario !== f.scenario ? NLP.badge('Changed', 'steel') : 'The same'),
    ];
    h += `<div class="nl-tbl-wrap"><table class="nl-tbl nlc-tbl"><thead><tr><th></th><th>What you trade</th><th class="r">Your plan today</th><th class="r">The second future</th><th class="r">Difference</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
    return h;
  }
  const hasPen = (f, g) => [f, g].some(x => (x.pensions || []).some(p => p.monthly > 0));
  // Two rows about pensions: what they pay when you stop work, and how long your savings pay alone.
  function penRows(f, g, tr){
    const ps = (f.pensions || []).filter(p => p.monthly > 0);
    if(!ps.length) return [tr('P', 'Pension income', 'No pension added yet, so your savings pay for everything. Add one in Future › Accounts.', 'None', 'None', '')];
    const list = ps.map(p => `${p.name} ${p.follows ? 'when you retire' : 'from ' + p.start}`).join(', ');
    const atA = X.pensionAt(f, f.retAge), atB = X.pensionAt(g, g.retAge);
    const gap = x => { const s0 = X.lastPension(x); return isFinite(s0) ? Math.max(0, s0 - x.retAge) : 0; };
    const gA = gap(f), gB = gap(g), yrs = v => `${v} ${X.plural(v, 'year', 'years')}`;
    return [
      tr('P', 'Pension income when you stop work', `Each month, before tax. ${list}. Once all pay: ${M(X.pensionFull(f))}.`, M(atA), M(atB), H(diffMoney(atB - atA))),
      tr('', 'Years before all your pensions pay', 'From when you stop work until your last pension starts. Until then your savings pay more each year.', yrs(gA), yrs(gB), gB === gA ? 'The same' : NLP.badge(`${yrs(Math.abs(gB - gA))} ${gB > gA ? 'more' : 'fewer'}`, gB > gA ? 'amber' : 'green')),
    ];
  }
  const diffMoney = d => Math.abs(d) < 1 ? 'The same' : (d > 0 ? '+' : '−') + M(Math.abs(d));

  function overview(){
    const f = X.figNow(), c = cmp(), pr = parts(c, f), same = !pr.length;
    if(same) return { headline:'Change the age, the saving or the lifestyle to see a second future.', graphic:X.bars2([{ label:'Your plan', pct:f.pct || 0, value:X.of100(f.pct) }]), groups:[],
      button:{ label:'Use the second future', disabledWhy:'Both futures are the same. Change something above first.' } };
    const g = X.figIf(mut(c)), label = pr.join(' + ');
    const d = (g.pct != null && f.pct != null) ? g.pct - f.pct : 0;
    const headline = (g.pct == null || f.pct == null) ? `${cap(label)}: add your retirement spending and savings to compare the two futures.` : `${cap(label)} ${d < 0 ? `costs you ${-d} ${X.plural(-d, 'future', 'futures')} in 100` : d > 0 ? `wins you ${d} ${X.plural(d, 'future', 'futures')} in 100` : 'leaves the same number of futures'}.`;
    const groups = [];
    if(d < 0){
      const tries = [];
      [2000, 4000].forEach(extra => tries.push({ text:`Save ${M(extra)} more a month on top`, c2:Object.assign({}, c, { more:c.more + extra }), set:`NLC.set('moreRaw',${c.more + extra})` }));
      if(c.sc !== 'lean') tries.push({ text:'Lean lifestyle in retirement', c2:Object.assign({}, c, { sc:'lean' }), set:"NLC.set('sc','lean')" });
      const rows = tries.map(t => { const r = X.figIf(mut(t.c2)); return r.pct != null && r.pct > g.pct ? X.door(H(t.text), { text:String(r.pct), kind:r.pct >= f.pct ? 'green' : 'grey' }, { label:'Add to the comparison', onclick:t.set }) : null; }).filter(Boolean);
      if(rows.length) groups.push({ title:'What would win them back', rows });
    }
    const dy = g.retAge - f.retAge, more = g.atEnd - f.atEnd;
    const last = X.lastPension(g), alone = isFinite(last) ? last - g.retAge : null;
    if(alone != null && alone > 0) groups.push({ title:'Your pensions', rows:[X.door(H(`${alone} ${X.plural(alone, 'year', 'years')} before all your pensions pay`), { text:'Until ' + last, kind:'amber' }, { label:'See your pensions', onclick:"NLX.go('nl-future','accounts')" }, H(`Your last pension starts at ${last}. Until then your savings pay more each year, so the dashed line falls faster.`))] });
    else if(!hasPen(f, g)) groups.push({ title:'Your pensions', rows:[X.door('No pension added', { text:'Missing', kind:'amber' }, { label:'Add a pension in Future', onclick:"NLX.go('nl-future','accounts')" }, H('Without one, your savings pay for everything in retirement.'))] });
    groups.push({ title:'What you trade', rows:[
      X.door(H(dy ? `${Math.abs(dy)} ${X.plural(Math.abs(dy), 'year', 'years')} ${dy < 0 ? 'less' : 'more'} work` : 'The same years of work'), dy ? { text:dy < 0 ? 'Earlier' : 'Later', kind:dy < 0 ? 'green' : 'grey' } : null),
      X.door(H(Math.abs(more) < 1 ? `The same money at ${Math.round(g.endAge || f.lifeExp)}` : `${more > 0 ? 'More' : 'Less'} money left at ${Math.round(g.endAge || f.lifeExp)}`), Math.abs(more) < 1 ? null : { text:more > 0 ? 'More' : 'Less', kind:more > 0 ? 'green' : 'amber' }, null, H('The table has the amounts.')) ] });
    return { headline, graphic:X.bars2([{ label:'Your plan', pct:f.pct || 0, value:X.of100(f.pct), soft:true }, { label:'Second future', pct:g.pct || 0, value:X.of100(g.pct) }]), groups,
      button:{ label:'Use the second future', onclick:'NLC.use()' }, links:[{ label:'Start over', onclick:'NLC.reset()' }] };
  }

  window.NLC = {
    set(k, v){
      const c = cmp(), f = X.figNow();
      if(k === 'age'){ const n = Math.round(Number(String(v).replace(/[^\d]/g, ''))); if(!(n > f.cur && n < f.lifeExp)){ NLP.toast(`Choose an age between ${f.cur + 1} and ${f.lifeExp - 1}.`, 'warn'); NLP.renderPage(P); return; } c.age = n; }
      else if(k === 'more'){ const n = X.typed(String(v).replace('−', '-')); c.more = n == null ? 0 : n; }
      else if(k === 'moreRaw') c.more = Math.round(Number(v) || 0);
      else if(k === 'sc' && X.SC[v]) c.sc = v;
      NLP.renderPage(P);
    },
    reset(){ U().cmp = null; NLP.renderPage(P); },
    open(c){ U().cmp = Object.assign(cmp(), c || {}); X.go(P, 'compare'); },
    use(){
      const f = X.figNow(), c = cmp(), pr = parts(c, f); if(!pr.length) return;
      const m = mut(Object.assign({}, c));
      if(NLP.record('Now using: ' + pr.join(' + '), s => m(s))) U().cmp = null;
    },
  };

  NLP.addTab(P, { key:'compare', label:'Compare', after:'runway', render, overview });
})();
