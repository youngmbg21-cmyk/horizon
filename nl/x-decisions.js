/* ══ NEW LOOK (L+S) · Papers › Decisions ═════════════════════════════════
   A diary of the big choices and the reason for each, in the person's own
   words. Horizon adds a line by itself when the retirement age, the
   lifestyle, the monthly saving or the plan's length changes (whoever
   changed it, on whatever page), and the person can write their own. Each
   line keeps how sure the plan was that day; when that has moved a lot, or
   a year has passed, the line says "Check again". Kept in
   state.nl.x.decisions. Nothing here changes the plan.                    */
(function(){
  'use strict';
  if(!window.NLX) return;
  const P = 'nl-notebook', H = NLP.h, X = NLX;
  const U = () => NLP.ui(P);
  const M = v => NLP.money(Math.round(Number(v) || 0));
  const list = () => X.store().decisions;
  const byId = id => list().find(d => d.id === String(id)) || null;
  const DAY = 864e5;

  // ── Noticing a big choice ────────────────────────────────────────────────
  const keysNow = () => ({ age:Number(state.retirementAge) || 0, sc:state.retirementScenario || 'baseline', save:Math.round(Number(state.baseSavings) || 0), life:Number(state.lifeExp) || 90 });
  const WHAT = {
    age:(n, o) => `Retire at ${n}, not ${o}`, sc:(n, o) => `${X.SC[n] || n} lifestyle, not ${X.SC[o] || o}`,
    save:(n, o) => `Saving ${M(n)} a month, not ${M(o)}`, life:(n, o) => `The plan runs to ${n}, not ${o}`,
  };
  function notice(){
    if(typeof state === 'undefined' || !NLP.isOn() || !(state.citizenship && state.homeBase)) return;
    const x = X.store(), now = keysNow();
    if(!x.dkeys){ x.dkeys = now; return; }
    let changed = false;
    Object.keys(now).forEach(k => {
      if(String(x.dkeys[k]) === String(now[k])) return;
      changed = true;
      const recent = x.decisions.find(d => d.auto && d.key === k && !d.why && Date.now() - d.at < 10 * 60 * 1000);
      if(recent){
        if(String(recent.was) === String(now[k])) x.decisions.splice(x.decisions.indexOf(recent), 1);      // put back: no decision after all
        else { recent.now = now[k]; recent.what = WHAT[k](now[k], recent.was); recent.at = Date.now(); recent.snap = { pct:X.figNow().pct }; }
      } else x.decisions.unshift({ id:X.id('d'), at:Date.now(), auto:true, key:k, was:x.dkeys[k], now:now[k], what:WHAT[k](now[k], x.dkeys[k]), why:'', snap:{ pct:X.figNow().pct } });
    });
    if(changed){ x.dkeys = now; x.decisions = x.decisions.slice(0, 200); save(); }
  }
  let nt = null;
  if(typeof bus !== 'undefined') bus.on('state:changed', () => { clearTimeout(nt); nt = setTimeout(() => { try { notice(); } catch(err){ console.warn('[nl] decisions', err); } }, 900); });
  setTimeout(() => { try { notice(); } catch(_){} }, 1500);

  function status(d){
    if(d.mode === 'never') return { key:'never', text:'Never ask', kind:'grey' };
    if(!d.why) return { key:'why', text:'No reason yet', kind:'amber' };
    const pct = X.figNow().pct, since = d.keptAt || d.at;
    if(d.snap && d.snap.pct != null && pct != null && Math.abs(pct - d.snap.pct) >= 5) return { key:'check', text:'Check again', kind:'amber', why:'moved' };
    if(Date.now() - since > 365 * DAY) return { key:'check', text:'Check again', kind:'amber', why:'year' };
    return { key:'ok', text:'Still holds', kind:'green' };
  }
  X.decisionsToCheck = () => list().filter(d => status(d).key === 'check').map(d => ({ id:d.id, what:d.what, why:d.why, sig:(d.keptAt || d.at) + ':' + X.figNow().pct }));

  // The page around this is nl/notebook.js: one list of papers. Here: a decision's
  // line in it, the box for the reason (under its row) and the form for a new one.
  const editor = id => { const d = byId(id); return !d || String(U().decOpen) !== d.id ? '' : `<tr class="nld-ed"><td colspan="2"><div class="nlx-form"><div class="nl-field"><span class="lb">Why you decided this</span><input type="text" id="nld-why" maxlength="240" value="${H(d.why || '')}" placeholder="In your own words" onkeydown="if(event.key==='Enter')NLDC.saveWhy('${X.js(d.id)}')"><span></span></div>` +
      `<div class="acts">${NLP.blackBtn('Save the reason', `NLDC.saveWhy('${X.js(d.id)}')`)}${NLP.link('Cancel', 'NLDC.close()')}</div></div></td></tr>`; };
  const form = () => !U().decNew ? '' : `<div class="nlx-form"><div class="nl-field"><span class="lb">What you decided</span><input type="text" id="nld-what" maxlength="120" placeholder="Keep the flat, not sell it"><span></span></div>` +
      `<div class="nl-field"><span class="lb">Why</span><input type="text" id="nld-nwhy" maxlength="240" placeholder="In your own words" onkeydown="if(event.key==='Enter')NLDC.saveNew()"><span></span></div>` +
      `<div class="acts">${NLP.blackBtn('Save this decision', 'NLDC.saveNew()')}${NLP.link('Cancel', 'NLDC.add()')}</div></div>`;
  const papers = () => list().map(d => { const s = status(d); return { id:d.id, name:d.what, at:d.at, sub:d.why ? `“${d.why}”` : '', flag:s.key === 'ok' || s.key === 'never' ? null : s }; });
  function overview(id0){
    const d = byId(id0);
    if(!d) return { headline:'Keep your big choices here, with the reason for each.', groups:[], button:{ label:'Write a decision', onclick:'NLDC.add(true)' } };
    const s = status(d), pct = X.figNow().pct, L = X.figNow().lifeExp, id = X.js(d.id);
    const had = d.snap && d.snap.pct != null;
    const headline = had && pct != null ? (d.snap.pct === pct ? `${NLP.h(d.what)}. The plan is as sure today as it was then: ${pct} of 100 futures last to ${L}.` : `You decided this when ${d.snap.pct} of 100 futures lasted. Today it is ${pct}.`) : NLP.h(d.what) + '.';
    const graphic = had && pct != null ? X.bars2([{ label:X.monthYear(d.keptAt || d.at), pct:d.snap.pct, value:d.snap.pct + ' of 100', soft:true }, { label:'Today', pct, value:pct + ' of 100' }]) : '';
    const groups = [{ title:'Your reason', rows:[X.door(d.why ? NLP.quote(d.why) : 'None written yet')] }, { title:'Used by', rows:[X.door(d.key === 'save' ? 'Money, This month' : d.key ? 'Future, Retirement' : 'Only you', null, d.key ? { label:'Open it', onclick:d.key === 'save' ? "NLP.to('nl-money','plan','sav')" : "NLP.view('nl-future','runway')" } : null, d.key ? 'The number and the reason for it' : 'You wrote this one yourself')] }];
    const hold = [];
    if(s.key === 'check') hold.push(X.door(H(s.why === 'year' ? 'A year has passed since you decided' : 'The plan has moved since you decided'), s, { label:'Keep the decision', onclick:`NLDC.keep('${id}')` }, H('Horizon notes today’s figures and asks again only if they move.')));
    if(d.key === 'age' && window.NLC) hold.push(X.door(H(`See ${d.now} and ${d.was} side by side`), null, { label:'Try it next to my plan', onclick:`NLDC.compare('${id}')` }));
    hold.push(X.door(d.mode === 'never' ? 'Horizon never asks about this one' : 'Stop asking about this one', null, { label:d.mode === 'never' ? 'Ask again' : 'Never ask', onclick:`NLDC.never('${id}')` }));
    groups.push({ title:'Does it still hold?', rows:hold });
    const button = !d.why ? { label:'Write the reason', onclick:`NLDC.open('${id}')` } : s.key === 'check' ? { label:'Keep the decision', onclick:`NLDC.keep('${id}')` } : { label:'Change the reason', onclick:`NLDC.open('${id}')` };
    return { headline, graphic, groups, button, links:[{ label:'Remove this decision', short:'Remove', onclick:`NLDC.remove('${id}')` }] };
  }
  const focus = id => setTimeout(() => { const i = document.getElementById(id); if(i){ i.focus(); i.scrollIntoView({ block:'nearest' }); } }, 0);

  // An empty new-decision form does not wait on the page when the person leaves.
  if(typeof bus !== 'undefined') bus.on('panel:changed', ({ panel }) => { if(panel !== P && U().decNew){ const v = id => (document.getElementById(id) || {}).value || ''; if(!v('nld-what') && !v('nld-nwhy')) U().decNew = false; } });
  window.NLDC = {
    papers, editor, form, overview, adding:() => !!U().decNew,
    add(force){ const u = U(); u.decNew = force ? true : !u.decNew; u.decOpen = null; if(state.activePanel !== P || NBK.isOpen()) NLP.view(P, 'papers', true); else NLP.renderPage(P); focus('nld-what'); },
    saveNew(){
      const w = document.getElementById('nld-what'), y = document.getElementById('nld-nwhy');
      const what = w ? w.value.replace(/\s+/g, ' ').trim() : '', why = y ? y.value.replace(/\s+/g, ' ').trim() : '';
      if(what.length < 3){ NLP.toast('Write what you decided first.', 'warn'); if(w) w.focus(); return; }
      const d = { id:X.id('d'), at:Date.now(), what, why, snap:{ pct:X.figNow().pct } };
      list().unshift(d);
      const u = U(); u.decNew = false; u.chosen = d.id; w.removeAttribute('id'); if(y) y.removeAttribute('id');
      save(); NLP.renderPage(P); NLP.toast('Decision kept');
    },
    pick(id){ const u = U(); u.chosen = String(id); NLP.renderPage(P); const r = document.querySelector(`#panel-${P} [data-nl-row="${CSS.escape(String(id))}"]`); if(r) r.scrollIntoView({ block:'nearest' }); },
    open(id){ const u = U(); u.chosen = String(id); u.decOpen = String(u.decOpen) === String(id) ? null : String(id); u.decNew = false; if(state.activePanel !== P) NLP.view(P, 'decisions', true); else NLP.renderPage(P); focus('nld-why'); },
    close(){ U().decOpen = null; NLP.renderPage(P); },
    saveWhy(id){
      const d = byId(id), i = document.getElementById('nld-why'); if(!d || !i) return;
      d.why = i.value.replace(/\s+/g, ' ').trim(); d.keptAt = Date.now(); d.snap = { pct:X.figNow().pct };
      i.removeAttribute('id'); U().decOpen = null; save(); NLP.renderPage(P); NLP.toast(d.why ? 'Reason saved' : 'Reason cleared');
    },
    keep(id){ const d = byId(id); if(!d) return; d.keptAt = Date.now(); d.snap = { pct:X.figNow().pct }; save(); NLP.toast('Decision kept. Horizon asks again only if the plan moves.'); },
    never(id){ const d = byId(id); if(!d) return; d.mode = d.mode === 'never' ? null : 'never'; save(); },
    compare(id){ const d = byId(id); if(d && window.NLC) NLC.open({ age:Number(d.was), more:0, sc:X.figNow().scenario }); },
    remove(id){ const d = byId(id); if(!d) return; const x = X.store(), at = x.decisions.indexOf(d); x.decisions.splice(at, 1); const u = U(); u.chosen = null; u.decOpen = null; save();
      NLP.toast('Decision removed', '', { label:'Undo', fn:() => { X.store().decisions.splice(at, 0, d); save(); } }); },
  };

})();
