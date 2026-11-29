/* ══ NEW LOOK (L+S) · Plans › Life changes ═════════════════════════════════
   Tell Horizon what happened (a new job, a move, a child, an inheritance,
   stopping work early, one income less). It lists every line of the plan the
   event touches, with a box for the new number; a blank box means "stays the
   same". The side panel shows what the typed numbers would do, worked out on
   a copy. Nothing is saved until "Apply"; that save is in History, with Undo. */
(function(){
  'use strict';
  if(!window.NLX) return;
  const P = 'nl-plans', H = NLP.h, X = NLX;
  const U = () => NLP.ui(P);
  const M = v => NLP.money(Math.round(Number(v) || 0));
  const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const EVENTS = [
    { key:'job', label:'A new job', sent:'a new job' }, { key:'move', label:'Moving home', sent:'moving home' }, { key:'child', label:'A child', sent:'a child' },
    { key:'gift', label:'An inheritance', sent:'an inheritance' }, { key:'early', label:'Stopping work early', sent:'stopping work early' }, { key:'less', label:'One income less', sent:'one income less' },
  ];
  const L = () => { const u = U(); if(!u.life) u.life = { ev:null, vals:{}, acct:null, keepSave:false }; return u.life; };
  const evOf = () => EVENTS.find(e => e.key === L().ev) || null;
  const HOME = /(mortgage|rent|hyra|avgift|bolan|lan\b|loan|electric|\bel\b|insurance|forsakr|heating|varme|broadband|bredband|internet|parking|home|house|bostad)/;
  const investments = () => (state.externalAssets || []).filter(a => (a.assetType || 'investment') === 'investment');

  function rows(){
    const ev = evOf(); if(!ev) return [];
    const st = L(), out = [];
    const income = () => (state.baseIncome || []).forEach(it => out.push({ id:'inc-' + it.id, name:`Income, ${it.name}`, det:'From your plan, each month', nowV:Number(it.amount) || 0, input:'money',
      apply:(s, v) => { const l = (s.baseIncome || []).find(x => x.id === it.id); if(l) l.amount = v; }, word:`${it.name} income` }));
    const costLine = it => out.push({ id:'exp-' + it.id, name:it.name, det:`Money plan, ${it.type === 'fixed' ? 'fixed' : 'variable'} cost, each month`, nowV:Number(it.amount) || 0, input:'money',
      apply:(s, v) => { const l = (s.baseExpenses || []).find(x => x.id === it.id); if(l) l.amount = v; }, word:it.name });
    const newLine = (dflt, det) => out.push({ id:'new', name:'A new cost line', det, nowV:null, input:'new', dflt,
      apply:(s, v, nm) => { if(!Array.isArray(s.baseExpenses)) s.baseExpenses = []; s.baseExpenses.push({ id:genId(), name:nm, amount:v, type:'fixed' }); }, word:'new line' });
    if(ev.key === 'job' || ev.key === 'less'){
      income();
      const f = X.figNow();
      const newInc = (state.baseIncome || []).reduce((s, it) => { const v = val('inc-' + it.id); return s + (v == null ? (Number(it.amount) || 0) : v); }, 0);
      if(f.income > 0 && f.save > 0 && Math.round(newInc) !== Math.round(f.income)){
        const then = Math.max(0, Math.round(f.save / f.income * newInc / 100) * 100);
        out.push({ id:'save', name:'Saving each month', det:st.keepSave ? 'Kept as it is today.' : `Horizon keeps the same share of your income, ${Math.round(f.save / f.income * 100)}%.`, nowV:f.save, derived:!st.keepSave, thenV:st.keepSave ? f.save : then,
          toggle:st.keepSave ? 'Let it follow your pay' : 'Keep it as it is', apply:s => X.addSaving(s, then - f.save), word:'saving' });
      }
      if(ev.key === 'job') out.push({ id:'pension', name:'Pension from work', det:(state.externalAssets || []).some(a => a.assetType === 'pension') ? 'A new employer often means a new pension. Change it in Future › Accounts.' : 'No pension added yet. Your contract or first payslip says what the employer pays in.', info:true, link:{ label:'Open Accounts in Future', onclick:"NLX.go('nl-future','accounts')" } });
    } else if(ev.key === 'move'){
      const all = state.baseExpenses || [];
      let home = all.filter(it => HOME.test(fold(it.name)));
      if(!home.length) home = all.filter(it => it.type === 'fixed');
      home.forEach(costLine);
      newLine('', 'A cost the new home adds, each month');
    } else if(ev.key === 'child'){
      newLine('Child', 'What the child costs, each month');
      income();
    } else if(ev.key === 'gift'){
      const inv = investments();
      if(!inv.length) out.push({ id:'noacct', name:'An account to put it in', det:'Add an account that grows first, then come back.', info:true, link:{ label:'Open Accounts in Future', onclick:"NLX.go('nl-future','accounts')" } });
      else {
        const a = inv.find(x => String(x.id) === String(st.acct)) || inv[0];
        out.push({ id:'gift', name:`The amount, added to ${a.name}`, det:`Future › Accounts. The account holds ${M(a.balance)} today.`, nowV:null, input:'money', accts:inv, acct:a,
          apply:(s, v) => { const t = (s.externalAssets || []).find(x => String(x.id) === String(a.id)); if(t) t.balance = (Number(t.balance) || 0) + v; }, word:`${a.name} balance` });
      }
    } else if(ev.key === 'early'){
      out.push({ id:'age', name:'Retire at', det:'From Setup', nowV:Number(state.retirementAge) || 0, input:'age', apply:(s, v) => { s.retirementAge = v; }, word:'retirement age' });
    }
    return out;
  }
  function val(id){
    const raw = L().vals[id];
    if(raw == null || String(raw).trim() === '') return null;
    if(id === 'age'){ const n = Math.round(Number(String(raw).replace(/[^\d]/g, ''))); return n > 0 ? n : null; }
    return X.typed(raw);
  }
  function changes(){
    const st = L(), out = [];
    rows().forEach(r => {
      if(r.info) return;
      if(r.id === 'save'){ if(r.derived && Math.round(r.thenV) !== Math.round(r.nowV)) out.push({ r, label:`saving ${M(r.nowV)} → ${M(r.thenV)}`, run:s => r.apply(s) }); return; }
      const v = val(r.id); if(v == null) return;
      if(r.input === 'new'){ const nm = String(st.vals['new-name'] == null ? r.dflt : st.vals['new-name']).trim(); if(!nm || !(v > 0)) return;
        if((state.baseExpenses || []).some(x => fold(x.name) === fold(nm))) return;
        out.push({ r, label:`new line ${nm}, ${M(v)} a month`, run:s => r.apply(s, v, nm) }); return; }
      if(r.input === 'age'){ const f = X.figNow(); if(!(v > f.cur && v < f.lifeExp) || v === r.nowV) return; out.push({ r, label:`retire at ${r.nowV} → ${v}`, run:s => r.apply(s, v) }); return; }
      if(r.id === 'gift'){ if(v > 0) out.push({ r, label:`${M(v)} added to ${r.acct.name}`, run:s => r.apply(s, v) }); return; }
      if(Math.round(v) !== Math.round(r.nowV) && v >= 0) out.push({ r, label:`${r.word} ${M(r.nowV)} → ${M(v)}`, run:s => r.apply(s, v) });
    });
    return out;
  }

  function render(){
    const st = L(), ev = evOf();
    let h = X.sec('What changed?') + `<div class="nlx-pills" role="group" aria-label="What changed?">${EVENTS.map(e => `<button type="button" class="nl-gp${st.ev === e.key ? ' on' : ''}" aria-pressed="${st.ev === e.key}" onclick="NLL.ev('${e.key}')">${H(e.label)}</button>`).join('')}</div>`;
    if(!ev) return h + NLP.empty('Choose what happened. Horizon lists every line of your plan it touches, and you type only the numbers that change.');
    const rs = rows(), ch = changes(), hit = new Set(ch.map(c => c.r.id));
    const inBox = r => {
      if(r.info) return '';
      if(r.id === 'save') return r.derived ? `<b>${H(M(r.thenV))}</b>` : H(M(r.nowV));
      const v = st.vals[r.id] == null ? '' : st.vals[r.id];
      if(r.input === 'age') return `<input type="text" inputmode="numeric" class="nl-num-in" id="nll-${H(r.id)}" value="${H(v)}" placeholder="age" aria-label="${H(r.name)}, new" oninput="NLL.val('${H(r.id)}',this.value)">`;
      return `<input type="text" inputmode="decimal" class="nl-num-in" id="nll-${H(r.id)}" value="${H(v)}" placeholder="same" aria-label="${H(r.name)}, new amount" oninput="NLL.val('${H(r.id)}',this.value)"><span class="nlx-unit">${H(X.sym())}</span>`;
    };
    const stat = r => r.info ? NLP.badge('For you to do', 'grey') : r.id === 'save' ? (r.derived ? NLP.badge('Follows your pay', 'steel') : NLP.badge('Stays the same', 'grey')) : hit.has(r.id) ? NLP.badge('Will change', 'amber') : NLP.badge('Stays the same', 'grey');
    h += `<div class="nl-tbl-wrap"><table class="nl-tbl nll-tbl"><thead><tr><th></th><th>What ${H(ev.sent)} touches, and where the number is today</th><th class="st">Status</th><th class="r">Now</th><th class="r">New</th></tr></thead><tbody>${rs.map((r, i) => {
      let sub = `<span class="sub">${H(r.det)}</span>`;
      if(r.input === 'new') sub += `<span class="nl-inrow"><input type="text" class="nlx-in" style="max-width:260px" id="nll-new-name" maxlength="40" value="${H(st.vals['new-name'] == null ? r.dflt : st.vals['new-name'])}" placeholder="Name of the line" aria-label="Name of the new line" oninput="NLL.val('new-name',this.value)"></span>`;
      if(r.accts && r.accts.length > 1) sub += `<span class="nl-inrow">${r.accts.map(a => `<button type="button" class="nl-gp${a === r.acct ? ' on' : ''}" aria-pressed="${a === r.acct}" onclick="NLL.acct('${X.js(a.id)}')">${H(a.name)}</button>`).join('')}</span>`;
      if(r.toggle) sub += `<span class="nl-inrow">${NLP.link(r.toggle, 'NLL.keepSave()')}</span>`;
      if(r.link) sub += `<span class="nl-inrow">${NLP.link(r.link.label, r.link.onclick)}</span>`;
      return `<tr><td class="mk">${i + 1}</td><td><span class="nm">${H(r.name)}</span>${sub}</td><td class="st">${stat(r)}</td><td class="r">${r.nowV == null ? '' : H(r.input === 'age' ? String(r.nowV) : M(r.nowV))}</td><td class="r nll-new">${inBox(r)}</td></tr>`;
    }).join('')}</tbody></table></div><p class="nl-note" style="margin-top:10px">A blank box means the line stays the same. A year or month with its own amount keeps it.</p>`;
    return h;
  }

  function overview(){
    const ev = evOf();
    if(!ev) return { headline:'Tell Horizon what changed in your life.', graphic:X.steps([['Chosen', ''], ['Typed', ''], ['Applied', '']]), groups:[{ title:'What Horizon does', rows:[
      X.door('Lists every line the event touches', null, null, H('So nothing is forgotten.')), X.door('Shows what your numbers would do', null, null, H('Before anything is saved.')) ] }],
      button:{ label:'Apply the changes', disabledWhy:'Choose what changed first.' } };
    const rs = rows(), ch = changes(), n = rs.filter(r => !r.info).length, k = ch.length, f = X.figNow();
    const groups = [];
    if(k){
      const g = X.figIf(s => ch.forEach(c => c.run(s)));
      const eff = [];
      if(f.pct != null && g.pct != null) eff.push(X.door(H(`Futures that last to ${f.lifeExp}`), { text:`${f.pct} → ${g.pct}`, kind:g.pct > f.pct ? 'green' : g.pct < f.pct ? 'amber' : 'grey' }, null, H('Of 100, with good and bad market years.')));
      eff.push(X.door('Short months, next 12', { text:`${f.shortN} → ${g.shortN}`, kind:g.shortN > f.shortN ? 'amber' : g.shortN < f.shortN ? 'green' : 'grey' }, null, H('Months where the Fun Fund is below zero.')));
      groups.push({ title:'What it would do', rows:eff });
      groups.push({ title:'What will change', rows:ch.slice(0, 5).map(c => X.door(H(c.label[0].toUpperCase() + c.label.slice(1)))) });
    }
    const todo = rs.filter(r => r.info);
    if(todo.length) groups.push({ title:'For you to do', rows:todo.map(r => X.door(H(r.name), null, r.link, H(r.det))) });
    return { headline:`${ev.label} touches ${n} ${X.plural(n, 'line', 'lines')}. ${k ? `${k} will change.` : 'Type the numbers that change.'}`,
      graphic:X.steps([['Chosen', 'ok'], [k ? `${k} to change` : 'Typed', k ? 'now' : ''], ['Applied', '']]), groups,
      button:k ? { label:`Apply ${k} ${X.plural(k, 'change', 'changes')}`, onclick:'NLL.apply()' } : { label:'Apply the changes', disabledWhy:'Type a new number in a row first.' },
      links:[{ label:'Start over', onclick:'NLL.reset()' }] };
  }

  let t = null;
  window.NLL = {
    ev(k){ const st = L(); st.ev = st.ev === k ? null : k; st.vals = {}; st.acct = null; st.keepSave = false; NLP.renderPage(P); },
    val(id, v){ L().vals[id] = v; clearTimeout(t); t = setTimeout(() => NLP.renderPage(P), 500); },
    acct(id){ L().acct = id; NLP.renderPage(P); },
    keepSave(){ const st = L(); st.keepSave = !st.keepSave; NLP.renderPage(P); },
    reset(){ U().life = null; NLP.renderPage(P); },
    apply(){
      const ev = evOf(), ch = changes(); if(!ev || !ch.length) return;
      const ok = NLP.record(`Life change, ${ev.sent}: ${ch.map(c => c.label).join(', ')}`, s => ch.forEach(c => c.run(s)));
      if(ok){ document.querySelectorAll(`#panel-${P} .nll-tbl input[id]`).forEach(i => i.removeAttribute('id')); U().life = null; }
    },
  };

  NLP.addTab(P, { key:'life', label:'Life changes', render, overview });
})();
