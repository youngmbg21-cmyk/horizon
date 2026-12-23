/* ══ NEW LOOK (L+S) · Future › Try a change › Something happened ═══════════
   What happened (a new job, a move, a child, an inheritance, one income
   less): every line of the plan it touches, with a box for the new number; a
   blank box means "stays the same". nl/x-compare.js draws the page around it.
   What the typed numbers would do is worked out on a copy. Nothing is saved
   until the black button; that save is in History, with Undo.              */
(function(){
  'use strict';
  if(!window.NLX) return;
  const P = 'nl-future', H = NLP.h, X = NLX;
  const U = () => NLP.ui(P);
  const M = v => NLP.money(Math.round(Number(v) || 0));
  const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const EVENTS = [
    { key:'job', label:'A new job', icon:'necktie' }, { key:'move', label:'Moving home', icon:'package' }, { key:'child', label:'A child', icon:'star' },
    { key:'gift', label:'An inheritance', icon:'inbox-tray' }, { key:'less', label:'One income less', icon:'outbox-tray' },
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
    const costLine = it => out.push({ id:'exp-' + it.id, name:it.name, det:`${it.type === 'fixed' ? 'Fixed' : 'Variable'} cost, each month`, nowV:Number(it.amount) || 0, input:'money',
      apply:(s, v) => { const l = (s.baseExpenses || []).find(x => x.id === it.id); if(l) l.amount = v; }, word:it.name });
    const newLine = (dflt, det) => out.push({ id:'new', name:'A new cost line', det, nowV:null, input:'new', dflt,
      apply:(s, v, nm) => { if(!Array.isArray(s.baseExpenses)) s.baseExpenses = []; s.baseExpenses.push({ id:genId(), name:nm, amount:v, type:'fixed' }); }, word:'new line' });
    if(ev.key === 'job' || ev.key === 'less'){
      income();
      const f = X.figNow();
      const newInc = (state.baseIncome || []).reduce((s, it) => { const v = val('inc-' + it.id); return s + (v == null ? (Number(it.amount) || 0) : v); }, 0);
      if(f.income > 0 && f.save > 0){
        const then = Math.max(0, Math.round(f.save / f.income * newInc / 100) * 100);
        out.push({ id:'save', name:'Saving each month', det:st.keepSave ? 'Kept as it is.' : `Horizon keeps the same share of your income, ${Math.round(f.save / f.income * 100)}%.`, nowV:f.save, derived:!st.keepSave, thenV:st.keepSave ? f.save : then,
          toggle:Math.round(newInc) === Math.round(f.income) ? null : st.keepSave ? 'Let it follow your pay' : 'Keep it as it is', apply:s => X.addSaving(s, then - f.save), word:'saving' });
      }
      if(ev.key === 'job') out.push({ id:'pension', name:'Pension from work', det:(state.externalAssets || []).some(a => a.assetType === 'pension') ? 'A new employer often means a new pension. Change it in Accounts.' : 'No pension added yet. Your contract or first payslip says what the employer pays in.', info:true, link:{ label:'Open Accounts', onclick:"NLP.view('nl-future','accounts')" } });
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
      if(!inv.length) out.push({ id:'noacct', name:'An account to put it in', det:'Add an account that grows first, then come back.', info:true, link:{ label:'Open Accounts', onclick:"NLP.view('nl-future','accounts')" } });
      else {
        const a = inv.find(x => String(x.id) === String(st.acct)) || inv[0];
        out.push({ id:'gift', name:`The amount, added to ${a.name}`, det:`The account holds ${M(a.balance)} today.`, nowV:null, input:'money', accts:inv, acct:a,
          apply:(s, v) => { const t = (s.externalAssets || []).find(x => String(x.id) === String(a.id)); if(t) t.balance = (Number(t.balance) || 0) + v; }, word:`${a.name} balance` });
      }
    }
    return out;
  }
  function val(id){
    const raw = L().vals[id];
    if(raw == null || String(raw).trim() === '') return null;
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
      if(r.id === 'gift'){ if(v > 0) out.push({ r, label:`${M(v)} added to ${r.acct.name}`, run:s => r.apply(s, v) }); return; }
      if(Math.round(v) !== Math.round(r.nowV) && v >= 0) out.push({ r, label:`${r.word} ${M(r.nowV)} → ${M(v)}`, run:s => r.apply(s, v) });
    });
    return out;
  }

  function table(){
    const st = L(), ev = evOf(); if(!ev) return '';
    const rs = rows(), hit = new Set(changes().map(c => c.r.id));
    const box = r => {
      if(r.info) return r.link ? NLP.link(r.link.label, r.link.onclick) : '';
      if(r.id === 'save') return `<b>${H(M(r.derived ? r.thenV : r.nowV))}</b>`;
      const v = st.vals[r.id] == null ? '' : st.vals[r.id];
      return `<span class="nll-box"><input type="text" inputmode="decimal" class="nl-num-in" id="nll-${H(r.id)}" value="${H(v)}" placeholder="Type it here" aria-label="${H(r.name)}, new amount" oninput="NLL.val('${H(r.id)}',this.value)"><span class="nlx-unit">${H(X.sym())}</span></span>`;
    };
    return `<div class="nl-tbl-wrap"><table class="nl-tbl nll-tbl"><thead><tr><th>${H(ev.label)} touches these lines</th><th class="r">New amount</th></tr></thead><tbody>${rs.map(r => {
      let more = '';
      if(r.input === 'new') more += `<span class="nl-inrow"><input type="text" class="nlx-in" style="max-width:260px" id="nll-new-name" maxlength="40" value="${H(st.vals['new-name'] == null ? r.dflt : st.vals['new-name'])}" placeholder="Name of the line" aria-label="Name of the new line" oninput="NLL.val('new-name',this.value)"></span>`;
      if(r.accts && r.accts.length > 1) more += `<span class="nl-inrow">${r.accts.map(a => `<button type="button" class="nl-gp${a === r.acct ? ' on' : ''}" aria-pressed="${a === r.acct}" onclick="NLL.acct('${X.js(a.id)}')">${H(a.name)}</button>`).join('')}</span>`;
      if(r.toggle) more += `<span class="nl-inrow">${NLP.link(r.toggle, 'NLL.keepSave()')}</span>`;
      const det = r.nowV == null || r.id === 'gift' ? r.det : `${M(r.nowV)} today. ${r.det}`;
      return `<tr class="${hit.has(r.id) ? 'on' : ''}"><td>${NLP.cell('', r.name, det, more)}</td><td class="r nll-new">${box(r)}</td></tr>`;
    }).join('')}</tbody></table></div><p class="nl-note" style="margin-top:10px">A blank box means the line stays the same. A year or month with its own amount keeps it.</p>`;
  }

  const figOf = ch => ch.length ? X.figIf(s => ch.forEach(c => c.run(s))) : null;
  function panel(){
    const ev = evOf(), rs = rows(), ch = changes(), n = rs.length, k = ch.length, f = X.figNow();
    if(!k) return { headline:`${ev.label}: ${n} ${X.plural(n, 'line', 'lines')} to check.`, graphic:'<p class="nl-say">Horizon lists what the event touches so nothing is forgotten. You type only what changes.</p>', groups:[], button:{ label:'Show what it does', onclick:'NLL.first()' } };
    const g = figOf(ch), eff = [];
    if(f.pct != null && g.pct != null) eff.push(X.door(H(`Futures that last to ${f.lifeExp}`), { text:`${f.pct} → ${g.pct}`, kind:g.pct > f.pct ? 'green' : g.pct < f.pct ? 'amber' : 'grey' }));
    eff.push(X.door('Short months, next 12', { text:`${f.shortN} → ${g.shortN}`, kind:g.shortN > f.shortN ? 'amber' : g.shortN < f.shortN ? 'green' : 'grey' }));
    const d = f.pct == null || g.pct == null ? null : g.pct - f.pct;
    return { headline:d == null ? `${ev.label}: ${k} ${X.plural(k, 'line changes', 'lines change')}.` : d ? `${ev.label}: your odds ${d < 0 ? 'drop' : 'rise'} from ${f.pct} to ${g.pct} in 100.` : `${ev.label}: your odds stay at ${f.pct} in 100.`,
      graphic:g.pct == null ? '' : NLF.dots(g.pct), groups:[{ title:'What it does', rows:eff }, { title:'What will change', rows:ch.slice(0, 5).map(c => X.door(H(c.label[0].toUpperCase() + c.label.slice(1)))) }],
      button:{ label:'Use this in my plan', onclick:'NLL.apply()' } };
  }

  let t = null;
  window.NLL = {
    events:() => EVENTS, has:k => EVENTS.some(e => e.key === k), label:k => (EVENTS.find(e => e.key === k) || {}).label || '',
    start(k){ const st = L(); if(st.ev === k) return; st.ev = k; st.vals = {}; st.acct = null; st.keepSave = false; },
    table, panel, lines:() => rows().length, touched:() => { const hit = new Set(changes().map(c => c.r.id)); return rows().map(r => hit.has(r.id)); }, fig:() => figOf(changes()),
    first(){ const i = [...document.querySelectorAll(`#panel-${P} .nll-tbl .nl-num-in`)].find(x => !x.value); if(i) i.focus(); NLP.toast('Type a new amount first. The effect shows here at once.'); },
    val(id, v){ L().vals[id] = v; clearTimeout(t); t = setTimeout(() => NLP.renderPage(P), 500); },
    acct(id){ L().acct = id; NLP.renderPage(P); },
    keepSave(){ const st = L(); st.keepSave = !st.keepSave; NLP.renderPage(P); },
    apply(){
      const ev = evOf(), ch = changes(); if(!ev || !ch.length) return;
      const ok = NLP.record(`${ev.label}: ${ch.map(c => c.label).join(', ')}`, s => ch.forEach(c => c.run(s)));
      if(ok){ document.querySelectorAll(`#panel-${P} .nll-tbl input[id]`).forEach(i => i.removeAttribute('id')); L().vals = {}; NLP.renderPage(P); }
    },
  };
  NLP.css('nll-css', `
#panel-nl-future .nll-tbl .nll-new { white-space:nowrap; } #panel-nl-future .nll-box .nl-num-in { width:112px; }
`);
})();
