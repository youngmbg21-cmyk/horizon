/* ══ NEW LOOK (L+S) · Money plan › Waiting ═════════════════════════════════
   Plan together: one person proposes a change to a line, with a few words;
   the other says yes or no. A proposal changes nothing until the OTHER
   person agrees; that save is in History (with both names), with Undo.
   The two names and the proposals live in state.nl.x (people, asks), so they
   travel with sync. Which person is using THIS device is kept on the device
   only (localStorage), so each device can belong to one of the two.        */
(function(){
  'use strict';
  if(!window.NLX) return;
  const P = 'nl-money', H = NLP.h, X = NLX;
  const U = () => NLP.ui(P);
  const M = v => NLP.money(Math.round(Number(v) || 0));
  const WHO_KEY = (typeof STORAGE_KEY !== 'undefined' ? STORAGE_KEY : 'horizon-finance-os-v1') + ':who';
  const fold = s => String(s || '').trim().toLowerCase();
  const people = () => X.store().people;
  const ready = () => people().length === 2;
  const asks = () => X.store().asks;
  const byId = id => asks().find(a => a.id === String(id)) || null;
  const me = () => { let w = null; try { w = localStorage.getItem(WHO_KEY); } catch(_){} return people().includes(w) ? w : people()[0]; };
  const other = who => people().find(p => p !== who) || '';
  const av = who => `<span class="nlx-who${people().indexOf(who) === 1 ? ' b' : ''}" title="${H(who)}">${H(String(who || '?').trim()[0] || '?').toUpperCase()}</span>`;
  const waiting = () => asks().filter(a => a.status === 'waiting');

  const lines = () => (state.baseExpenses || []).map(i => ({ v:'e:' + i.name, list:'expenses', name:i.name, amount:Number(i.amount) || 0 }))
    .concat((state.baseIncome || []).map(i => ({ v:'i:' + i.name, list:'income', name:i.name + ' (income)', line:i.name, amount:Number(i.amount) || 0 })))
    .concat([{ v:'sav', list:'savings', name:'Savings target', amount:Number(state.baseSavings) || 0 }]);
  function current(a){
    if(a.list === 'savings') return Number(state.baseSavings) || 0;
    const l = ((a.list === 'income' ? state.baseIncome : state.baseExpenses) || []).find(x => fold(x.name) === fold(a.line));
    return l ? Number(l.amount) || 0 : null;
  }
  const mutOf = a => s => {
    if(a.list === 'savings'){ X.addSaving(s, a.amount - (Number(s.baseSavings) || 0)); return; }
    const l = ((a.list === 'income' ? s.baseIncome : s.baseExpenses) || []).find(x => fold(x.name) === fold(a.line));
    if(!l) throw new Error(`${a.line} is no longer in the plan`);
    l.amount = a.amount;
  };
  X.asksForMe = () => ready() ? waiting().filter(a => a.by !== me()).map(a => ({ id:a.id, by:a.by, line:a.line, words:a.words, was:current(a) == null ? a.was : current(a), amount:a.amount, at:a.at })) : [];

  function setup(){
    const inc = (state.baseIncome || []).map(i => String(i.name || '').trim()).filter(Boolean);
    const a = inc.length === 2 ? inc[0] : '', b = inc.length === 2 ? inc[1] : '';
    return X.sec('Who plans together?') + `<div class="nlx-form"><div class="nl-field"><span class="lb">You</span><input type="text" id="nlt-a" maxlength="30" value="${H(a)}" placeholder="Your name"><span></span></div>` +
      `<div class="nl-field"><span class="lb">The other person</span><input type="text" id="nlt-b" maxlength="30" value="${H(b)}" placeholder="Their name" onkeydown="if(event.key==='Enter')NLT.savePeople()"><span></span></div>` +
      `<div class="acts">${NLP.blackBtn('Save the two names', 'NLT.savePeople()')}</div></div><p class="nl-note">Each of you can then propose a change to a line. Nothing changes until the other one says yes.</p>`;
  }
  function form(){
    const ls = lines(), to = other(me());
    return `<div class="nlx-form"><div class="nl-field"><span class="lb">Line</span><select id="nlt-line" class="nlx-in" aria-label="Line to change">${ls.map(l => `<option value="${H(l.v)}"${U().askLine === l.v ? ' selected' : ''}>${H(l.name)} · ${H(M(l.amount))}</option>`).join('')}</select><span></span></div>` +
      `<div class="nl-field"><span class="lb">New amount each month</span><span><input type="text" inputmode="decimal" class="nl-num-in" id="nlt-amt" aria-label="New amount each month"><span class="nlx-unit">${H(X.sym())}</span></span><span></span></div>` +
      `<div class="nl-field"><span class="lb">Your words to ${H(to)}</span><input type="text" id="nlt-words" maxlength="200" placeholder="Why you ask" onkeydown="if(event.key==='Enter')NLT.send()"><span></span></div>` +
      `<div class="acts">${NLP.blackBtn(`Send to ${to}`, 'NLT.send()')}${NLP.link('Cancel', 'NLT.add()')}</div></div>`;
  }
  function answerRow(a){
    return `<tr class="nlt-ed"><td></td><td colspan="4"><div class="nlx-form"><div class="nl-field"><span class="lb">Your reply to ${H(a.by)}</span><input type="text" id="nlt-reply" maxlength="200" placeholder="Optional"><span></span></div>` +
      `<div class="acts">${NLP.blackBtn(`Say yes to ${M(a.amount)}`, `NLT.answer('${X.js(a.id)}',true)`)}${NLP.link('Say no', `NLT.answer('${X.js(a.id)}',false)`)}${NLP.link('Cancel', 'NLT.close()')}</div></div></td></tr>`;
  }
  function render(){
    if(!ready()) return setup();
    const u = U(), m = me(), w = waiting(), done = asks().filter(a => a.status !== 'waiting').slice(0, 8);
    let h = `<div class="nlx-ctl"><label>Using this device <span class="nl-seg" role="group" aria-label="Who is using this device">${people().map(p => `<button type="button" aria-pressed="${p === m}" onclick="NLT.who('${X.js(p)}')">${H(p)}</button>`).join('')}</span></label></div>`;
    if(u.askNew) h += form();
    const words = a => `${H(a.by)} · ${H(X.day(a.at))}${a.words ? ' · ' + NLP.quote(a.words) : ''}`;
    if(w.length) h += `<div class="nl-tbl-wrap"><table class="nl-tbl nlt-tbl"><thead><tr><th></th><th>Proposed change, and their words</th><th class="st">Status</th><th class="r">Now</th><th class="r">Would be</th></tr></thead><tbody>${w.map(a => {
      const cur = current(a);
      return `<tr data-nl-row="${H(a.id)}"><td class="mk">${av(a.by)}</td><td><span class="nm">${H(a.line)}</span><span class="sub">${words(a)}</span></td><td class="st">${cur == null ? NLP.badge('Line is gone', 'ruby') : NLP.badge('Waiting for ' + other(a.by), 'amber')}</td><td class="r">${cur == null ? '' : H(M(cur))}</td><td class="r"><b>${H(M(a.amount))}</b></td></tr>` + (String(u.askOpen) === a.id && a.by !== m && cur != null ? answerRow(a) : '');
    }).join('')}</tbody></table></div>`;
    else if(!u.askNew) h += NLP.empty(`Nothing waits for an answer. Either of you can propose a change to a line; it is saved only when the other says yes.`, NLP.pill('+ Propose a change', 'NLT.add()'));
    if(done.length){
      const stt = a => a.status === 'agreed' ? NLP.badge('Agreed', 'green') : a.status === 'declined' ? NLP.badge('Said no', 'grey') : NLP.badge('Taken back', 'grey');
      h += X.sec('Answered lately') + `<div class="nl-tbl-wrap"><table class="nl-tbl nlt-done"><thead><tr><th></th><th>Proposed change, and their words</th><th class="st">Status</th><th class="r">Was</th><th class="r">Asked for</th></tr></thead><tbody>${done.map(a =>
        `<tr data-nl-row="${H(a.id)}"><td class="mk">${av(a.by)}</td><td><span class="nm">${H(a.line)}</span><span class="sub">${words(a)}${a.reply ? ` · ${H(a.answeredBy)}: ${NLP.quote(a.reply)}` : ''}</span></td><td class="st">${stt(a)}</td><td class="r">${H(M(a.was))}</td><td class="r">${H(M(a.amount))}</td></tr>`).join('')}</tbody></table></div>`;
    }
    return h;
  }
  function overview(){
    if(!ready()) return { headline:'Plan together: one of you proposes, the other says yes or no.', graphic:X.steps([['Asked', ''], ['Answered', ''], ['Applied', '']]), groups:[{ title:'How it works', rows:[
      X.door('A proposal changes nothing', null, null, H('It waits here, with the words that came with it.')), X.door('Only the other person can say yes', null, null, H('Then it is saved, with both names, and can be undone.')) ] }],
      button:{ label:'Propose a change', disabledWhy:'Save the two names first.' } };
    const u = U(), m = me(), a = u.chosen != null ? byId(u.chosen) : null;
    if(!a){
      const w = waiting(), mine = w.filter(x => x.by !== m), theirs = w.filter(x => x.by === m);
      return { headline:mine.length ? `${mine.length} ${X.plural(mine.length, 'change waits', 'changes wait')} for ${m}.` : theirs.length ? `${theirs.length} of your proposals ${X.plural(theirs.length, 'waits', 'wait')} for ${other(m)}.` : 'Nothing waits for an answer.',
        graphic:NLP.counts([{ value:mine.length, label:'wait for you', kind:mine.length ? 'on' : '' }, { value:theirs.length, label:'wait for ' + other(m) }, { value:asks().filter(x => x.status === 'agreed').length, label:'agreed', kind:'ok' }]),
        groups:mine.length ? [{ title:'Waiting for you', rows:mine.slice(0, 4).map(x => X.door(H(x.line), { text:`${M(x.amount)}`, kind:'amber' }, { label:'Show this one', onclick:`NLT.pick('${X.js(x.id)}')` }, x.words ? NLP.quote(x.words) : '')) }] : [],
        button:mine.length ? { label:'Show the first one', onclick:`NLT.pick('${X.js(mine[0].id)}')` } : { label:'Propose a change', onclick:'NLT.add(true)' } };
    }
    const id = X.js(a.id), cur = current(a), was = a.status === 'waiting' && cur != null ? cur : a.was, d = a.amount - was, isWaiting = a.status === 'waiting';
    const headline = `${a.by} ${isWaiting ? 'asks for' : 'asked for'} ${M(Math.abs(d))} ${d >= 0 ? 'more' : 'less'} a month for ${a.line}.`;
    const groups = [];
    if(isWaiting && cur != null){
      const f = X.figNow(); let g = null; try { g = X.figIf(mutOf(a)); } catch(_){ g = null; }
      if(g){
        const eff = [X.door('Short months, next 12', { text:`${f.shortN} → ${g.shortN}`, kind:g.shortN > f.shortN ? 'amber' : g.shortN < f.shortN ? 'green' : 'grey' }, null, H('Months where the Fun Fund is below zero.'))];
        if(f.pct != null && g.pct != null) eff.push(X.door(H(`Futures that last to ${f.lifeExp}`), { text:`${f.pct} → ${g.pct}`, kind:g.pct > f.pct ? 'green' : g.pct < f.pct ? 'amber' : 'grey' }, null, H('Of 100, with good and bad market years.')));
        groups.push({ title:'What it does to the plan', rows:eff });
      }
    }
    groups.push({ title:`${a.by}’s words`, rows:[X.door(a.words ? NLP.quote(a.words) : 'No words with it', null, null, H(`Asked ${X.day(a.at)}.`))] });
    if(!isWaiting) groups.push({ title:'The answer', rows:[X.door(H(a.status === 'agreed' ? `${a.answeredBy} said yes` : a.status === 'declined' ? `${a.answeredBy} said no` : `${a.by} took it back`), null, null, a.reply ? NLP.quote(a.reply) : H(X.day(a.answeredAt || a.at)))] });
    let button, links = [];
    if(isWaiting && cur == null){ button = { label:'Say yes', disabledWhy:`${a.line} is no longer in the plan.` }; links = [{ label:'Take it back', onclick:`NLT.withdraw('${id}')` }]; }
    else if(isWaiting && a.by !== m){ button = { label:`Say yes to ${M(a.amount)}`, onclick:`NLT.answer('${id}',true)` }; links = [{ label:'Say no', onclick:`NLT.answer('${id}',false)` }, { label:'Reply', onclick:`NLT.open('${id}')` }]; }
    else if(isWaiting){ button = { label:`Say yes to ${M(a.amount)}`, disabledWhy:`Only ${other(m)} can answer this. Choose ${other(m)} under “Using this device” when it is their turn.` }; links = [{ label:'Take it back', onclick:`NLT.withdraw('${id}')` }]; }
    else button = { label:'Propose a change', onclick:'NLT.add(true)' };
    return { headline, graphic:X.steps([['Asked ' + X.day(a.at), 'ok'], [isWaiting ? (a.by === m ? `${other(m)}’s answer` : 'Your answer') : (a.status === 'agreed' ? 'Agreed' : a.status === 'declined' ? 'Said no' : 'Taken back'), isWaiting ? 'now' : 'ok'], ['Applied', a.status === 'agreed' ? 'ok' : '']]), groups, button, links };
  }

  window.NLT = {
    savePeople(){
      const a = (document.getElementById('nlt-a') || {}).value, b = (document.getElementById('nlt-b') || {}).value;
      const A = String(a || '').replace(/\s+/g, ' ').trim(), B = String(b || '').replace(/\s+/g, ' ').trim();
      if(!A || !B || fold(A) === fold(B)){ NLP.toast('Write two different names.', 'warn'); return; }
      X.store().people = [A, B]; try { localStorage.setItem(WHO_KEY, A); } catch(_){}
      save(); NLP.toast(`Saved. This device is ${A}’s for now.`);
    },
    who(p){ if(!people().includes(p)) return; try { localStorage.setItem(WHO_KEY, p); } catch(_){} const u = U(); u.askOpen = null; NLP.renderPage(P); },
    add(force){ const u = U(); if(NLP.tabOf(P) !== 'waiting') u.tab = 'waiting'; u.askNew = ready() ? (force ? true : !u.askNew) : false; u.askOpen = null; NLP.renderPage(P);
      setTimeout(() => { const i = document.getElementById(ready() ? 'nlt-amt' : 'nlt-a'); if(i) i.focus(); }, 0); },
    send(){
      const sel = document.getElementById('nlt-line'), amt = document.getElementById('nlt-amt'), wd = document.getElementById('nlt-words'); if(!sel || !amt) return;
      const l = lines().find(x => x.v === sel.value), v = X.typed(amt.value);
      if(!l){ NLP.toast('Choose a line.', 'warn'); return; }
      if(v == null || v < 0){ NLP.toast('Type the new amount.', 'warn'); amt.focus(); return; }
      if(Math.round(v) === Math.round(l.amount)){ NLP.toast('That is the amount it already has.', 'warn'); amt.focus(); return; }
      const m = me(), a = { id:X.id('a'), by:m, at:Date.now(), words:wd ? wd.value.replace(/\s+/g, ' ').trim() : '', list:l.list, line:l.line || l.name, was:l.amount, amount:v, status:'waiting' };
      asks().unshift(a); X.store().asks = asks().slice(0, 100);
      const u = U(); u.askNew = false; u.askLine = null; u.chosen = a.id; [sel, amt, wd].forEach(i => i && i.removeAttribute('id'));
      save(); NLP.toast(`Sent. It waits for ${other(m)}; nothing has changed.`);
    },
    // From a line on the Plan tab: open the form with that line chosen.
    addFor(v){ const u = U(); u.askLine = v; u.tab = 'waiting'; u.chosen = null; u.askNew = ready(); NLP.renderPage(P); setTimeout(() => { const i = document.getElementById(ready() ? 'nlt-amt' : 'nlt-a'); if(i) i.focus(); }, 0); },
    entry(){ return ready() ? `Propose a change to ${other(me())}` : 'Plan with someone else'; },
    pick(id){ const u = U(); u.chosen = String(id); NLP.renderPage(P); },
    open(id){ const u = U(); u.chosen = String(id); u.askOpen = String(u.askOpen) === String(id) ? null : String(id); NLP.renderPage(P); setTimeout(() => { const i = document.getElementById('nlt-reply'); if(i) i.focus(); }, 0); },
    close(){ U().askOpen = null; NLP.renderPage(P); },
    answer(id, yes){
      const a = byId(id), m = me(); if(!a || a.status !== 'waiting' || a.by === m) return;
      const r = document.getElementById('nlt-reply'), reply = r ? r.value.replace(/\s+/g, ' ').trim() : '';
      if(yes){
        const cur = current(a); if(cur == null){ NLP.toast(`${a.line} is no longer in the plan.`, 'warn'); return; }
        a.was = cur;
        if(!NLP.record(`${a.line}: ${M(cur)} → ${M(a.amount)} a month · proposed by ${a.by}, agreed by ${m}`, mutOf(a))) return;
      }
      a.status = yes ? 'agreed' : 'declined'; a.answeredBy = m; a.answeredAt = Date.now(); a.reply = reply;
      if(r) r.removeAttribute('id'); U().askOpen = null; save();
      if(!yes) NLP.toast(`You said no. ${a.by} will see it here.`);
    },
    withdraw(id){ const a = byId(id); if(!a || a.status !== 'waiting') return; a.status = 'withdrawn'; a.answeredAt = Date.now(); save(); NLP.toast('Taken back'); },
  };

  // Room for one more tab in this page's head row.
  NLP.css('nlx-together-css', `@media (max-width:1500px){ html.nl:not(.nl-phone) #panel-nl-money .nl-head { gap:14px; } html.nl:not(.nl-phone) #panel-nl-money .nl-tabs-row { gap:12px; } html.nl:not(.nl-phone) #panel-nl-money .nl-tab { font-size:13.5px; } html.nl:not(.nl-phone) #panel-nl-money .nl-tab i { margin-left:4px; } html.nl:not(.nl-phone) #panel-nl-money .nl-acts { gap:6px; } }`);

  NLP.addTab(P, { key:'waiting', label:'Waiting', after:'plan', keep:true, count:() => waiting().length, render, overview, actions:() => NLP.pill('+ Propose a change', 'NLT.add()'),
    wire(body){ body.querySelectorAll('.nlt-tbl tbody, .nlt-done tbody').forEach(tb => NLP.rows(tb, P, id => NLT.open(id))); } });
})();
