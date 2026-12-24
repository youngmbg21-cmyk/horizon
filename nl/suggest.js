/* ══ NEW LOOK (L+S) · Suggestions over the Ask box ═════════════════════════
   While the person types, a short list says what Horizon understood: a change
   ("Groceries 8500"), an answer ("Why is December short?"), a try ("retire at
   66"), a place to go, a line of the plan. The last row always asks the
   assistant. Enter presses the first row; the arrows move; Escape closes.
   Everything here is worked out on the device and nothing is ever saved: a
   change is only PREPARED and waits for Apply. Places come from the same reader
   as the Ask box (nl/directions.js). In an open conversation the list stays
   away: there, typing is talking.                                           */
(function(){
  'use strict';
  if(!window.NLP || !window.NLD || !window.NLFX) return;
  const H = NLP.h, M = v => NLP.money(Math.round(v)), num = v => Number(v) || 0;
  const ICON = { Change:'memo', Answer:'magnifying-glass-tilted-left', Try:'sparkles', Go:'compass', Line:'receipt', Ask:'robot' };
  const fold = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[?!.,;:’']+/g, ' ').replace(/\s+/g, ' ').trim();
  const box = () => document.getElementById('nl-ask-input');
  const bals = () => get12Months().map(m => num(m.funFund));

  const lines = () => hzStill('expenses').map(x => ({ list:'expenses', id:'e:', x })).concat(hzStill('income').map(x => ({ list:'income', id:'i:', x }))).filter(l => l.x && l.x.name);
  const openLine = l => NLP.to('nl-money', 'plan', l.id + String(l.x.name).trim().toLowerCase().replace(/\s+/g, ' '));
  function short(){ const m = NLFX.model(), f = m.shorts[0]; if(!f) return null; const mon = NLFX.monthLong(f.key), c = m.cause;
    return { key:f.key, mon, text:`Why ${mon} is short: ${c ? `the ${c.name} trip, ${M(c.total)}` : `${M(-f.bal)} more goes out than there is`}` }; }
  const tryAge = age => { const now = num(state.retirementAge); if(!(age > num(state.currentAge) && age < num(state.lifeExp || 90))) return null;
    if(age === now) return { text:`Retire at ${age}: that is your plan today`, kind:'Try', go:() => NLP.view('nl-future', 'runway') };
    const a = NLX.figNow().pct, b = NLX.figIf(s => { s.retirementAge = age; }).pct;
    return { text:a == null || b == null ? `Retire at ${age}: see what it does` : `Retire at ${age}: ${b} in 100, not ${a}`, kind:'Try', go:() => NLC.open({ age, more:0, sc:NLX.figNow().scenario }) }; };
  // "Can we afford Cape Town?": does the trip fit the next 12 months?
  function afford(q){
    if(!/\b(afford|rad med|fit)\b/.test(q)) return null;
    const t = (state.trips || []).find(x => fold(x.name).split(/[^a-z0-9]+/).some(w => w.length > 3 && q.includes(w))); if(!t) return null;
    const m = NLFX.model(), no = m.cause && m.cause.id === t.id && m.shorts.length;
    return { text:no ? `${t.name}: not yet. ${NLFX.names(m.shorts.slice(0, 3).map(x => NLFX.monthLong(x.key)))} would end short` : `${t.name}: yes, no month ends short because of it`, kind:'Answer', go:() => NLP.to('nl-plans', 'trips', t.id) };
  }
  const FILL = /\b(about|around|roughly|ungefar|cirka|now|nu|only)\b/g;
  function change(q, raw){
    // The amount is read from what was typed, so 8 500.50 and 8,500 keep their marks.
    const raw0 = String(raw || '').toLowerCase().trim().replace(/[?!]+$/, ''), am = /(?:^|\s)((?:kr|sek|\$|€|£|usd|eur|gbp|kes|nok|dkk|chf|cad|aud|inr|ngn|zar)\s*)?(\d[\d\s.,]*)(k\b)?\s*(kr|sek|\$|€|£|usd|eur|gbp|kes|nok|dkk|chf|cad|aud|inr|ngn|zar)?(?=\s|$)/.exec(raw0); if(!am) return null;
    const cw = (am[1] || am[4] || '').trim(), cur = { kr:'SEK', sek:'SEK', '$':'USD', usd:'USD', '€':'EUR', eur:'EUR', kes:'KES', '£':'GBP' }[cw] || cw.toUpperCase(); if(cur && cur !== state.currency && !(cw === 'kr' && NLX.sym() === 'kr')) return null;
    q = fold(raw0.slice(0, am.index) + ' 1 ' + raw0.slice(am.index + am[0].length)).replace(FILL, ' ').replace(/\s+/g, ' ').trim();
    const m = /^(?:change |set |make |andra |satt )?(?:our |my |the )?(.+?) (?:to |are |is |till |ar )?(\d[\d ]*)(?: ?(?:kr|sek|eur|usd|kes|gbp))?(?: (?:a|per|i) (?:month|manaden|manad))?$/.exec(q); if(!m || m[1].length < 3) return null;
    const year = !cw && !am[3] && /^\d{4}$/.test(am[2].trim()) && +am[2] >= CY - 1 && +am[2] <= CY + 60 && !/(month|manaden|manad)$/.test(q);   // "Savings 2030" asks about a year
    const v0 = NLX.typed(am[2].trim().replace(/[.,]$/, '') + (am[3] ? 'k' : ''));
    // "Savings 30000": what is put aside each month, unless a line has that name.
    if(/^(save|spara|savings?|(monthly |the )?savings?( target)?|spar|sparande|sparmal|sparandet)$/.test(m[1]) && !lines().some(x => fold(x.x.name) === m[1])){
      const was = num(state.baseSavings); if(v0 == null || year) return null;
      if(Math.round(v0) === Math.round(was)) return { text:`You save ${M(was)} a month already`, kind:'Line', go:() => NLP.to('nl-money', 'plan', 'sav') };
      return { text:`Saving each month: ${M(was)} to ${M(v0)}`, kind:'Change', go:() => { const r = NLP.propose(`Saving each month: ${M(was)} to ${M(v0)}.`, [{ kind:'set_savings', where:'plan', amount:v0, why:'You typed it in the Ask box.' }]); if(r && r.error) NLP.toast('Nothing was prepared: ' + r.error, 'warn'); } };
    }
    const l = lines().find(x => fold(x.x.name) === m[1]) || lines().find(x => fold(x.x.name).startsWith(m[1])); if(!l) return null;
    const v = NLX.typed(am[2].trim().replace(/[.,]$/, '') + (am[3] ? 'k' : '')), was = num(l.x.amount); if(v == null) return null;
    if(Math.round(v) === Math.round(was)) return { text:`${l.x.name} is ${M(was)} already`, kind:'Line', go:() => openLine(l) };
    let eff = ''; try { const a = bals(), b = NLP.whatIf(s => { const y = (l.list === 'income' ? s.baseIncome : s.baseExpenses).find(z => z.id ? z.id === l.x.id : z.name === l.x.name); if(y) y.amount = v; }, bals), d = Math.round(b[0] - a[0]); eff = d ? ` ${NLFX.monthLong(NLFX.model().keys[0])} ends ${M(Math.abs(d))} ${d < 0 ? 'lower' : 'higher'}.` : ''; } catch(_){}
    return { text:`${l.x.name}: ${M(was)} to ${M(v)}.${eff}`, kind:'Change', year, go:() => { const r = NLP.propose(`${l.x.name}: ${M(was)} to ${M(v)} a month.`, [{ kind:'set_amount', where:'plan', list:l.list, name:l.x.name, amount:v, why:'You typed it in the Ask box.' }]); if(r && r.error) NLP.toast('Nothing was prepared: ' + r.error, 'warn'); } };
  }
  function places(q){
    const out = [], seen = new Set();
    NLD.PLACES.forEach(p => { const label = NLD.placeName(p); if(p.info || p.chat || seen.has(label)) return;
      if(p.words.some(w => w.startsWith(q) || (q.length > 3 && w.includes(' ' + q))) || fold(label).split(/[^a-z0-9]+/).some(w => w.startsWith(q))){ seen.add(label); out.push({ text:'Open ' + label, kind:'Go', go:() => NLD.go(p.id), label }); } });
    return out;
  }
  // The list for what is typed. Also used by the tests.
  function list(text){
    const q = fold(text).replace(FILL, ' ').replace(/\s+/g, ' ').trim(), out = [], ask = { text:`Ask the assistant: “${text.trim()}”`, kind:'Ask', ask:true };
    if(!q){
      const s = short(), food = lines().find(l => l.list === 'expenses' && /grocer|food|mat|livs/i.test(l.x.name)) || lines().find(l => l.list === 'expenses'), age = num(state.retirementAge) - 3, ex = [];
      if(s) ex.push({ text:`Why is ${s.mon} short?`, kind:'Answer', go:() => NLM.goMonth(s.key) });
      if(food){ const v = Math.round(NLX.shown(food.x.amount) * 1.2 / 500) * 500 || 500; ex.push({ text:`${food.x.name} ${v}`, kind:'Change', fill:`${food.x.name} ${v}` }); }
      if(age > num(state.currentAge)) ex.push({ text:`What if we retire at ${age}?`, kind:'Try', go:() => { const t = tryAge(age); if(t) t.go(); } });
      return ex;
    }
    let c = change(q, text); if(c && c.year) c = null; if(c) out.push(c);   // "Food 2030" asks about a year
    const s = short(), mon = s && fold(s.mon), why = /^(why|varfor)\b/.test(q);
    // A number asked for by its name ("what is short months?", "short years") answers that first; why a month is short comes after it.
    const named = window.NLMN && !why && !(mon && q.includes(mon)) && q.includes(' ') && (NLMN.bare(text) || NLMN.read(text)), num1 = !!(named && named.list.some(e => e.id));
    // "Open short years" goes there; another month's name, "short term" or "shortfall" is not a question about the first short month.
    const nav = /^(open|show( me)?|go to|take me( to)?|visa|oppna|ga till) /.test(q), other = q.split(' ').some(w => NLFX.model().keys.some(k => fold(NLFX.monthLong(k)) === w && w !== mon));
    const whyShort = s && !other && (/\bshort\b(?! term)|\bkort\b/.test(q) || (why && (q.split(' ').length === 1 || q.includes(mon))) || q === mon) ? { text:s.text, kind:'Answer', go:() => NLM.goMonth(s.key) } : null;
    if(whyShort && !num1 && !nav) out.push(whyShort);
    const af = afford(q); if(af) out.push(af);
    // A number's name: its value at once; pressing it says what it means (nl/x-meaning.js).
    // A page's own name ("trips") opens the page first; the number comes after it.
    const later = [], page = NLD.isPlace(text);
    if(window.NLMN && !c){ const b = !page && NLMN.bare(text), r = b || NLMN.read(text), l = r ? r.list.filter(e => e.id) : q.split(' ').length < 5 ? NLMN.like(q) : []; l.slice(0, 2).forEach(e => { const sv = r ? r.sv : NLMN.inSwedish(e, q), n = sv ? e.sv[0] : e.en[0], v = NLMN.value(e, sv); (r ? out : later).push({ text:v != null ? `${n}: ${v}` : `${sv ? 'Vad är' : 'What is'} ${n.toLowerCase()}?`, kind:'Number', go:() => NLP.ask(r && !b ? text.trim() : `${sv ? 'Vad är' : 'What is'} ${n.toLowerCase()}?`) }); }); }
    const g = window.NLX && NLX.readGoal && NLX.readGoal(text); if(g && g.type === 'retire' && g.place) out.push({ text:`Goal: retire at ${g.age} in ${g.place}. Horizon prepares the changes`, kind:'Try', go:() => { if(NLG.keep(text.trim())) NLP.toast('Kept as a goal. Nothing in your plan has changed.'); NLP.ui('nl-future').chosen = null; NLP.view('nl-future', 'goals'); } });
    if(/^why (did|do) (i|we) (choose|pick|decide|retire|save)/.test(q)) out.push({ text:'Your decisions, with your reasons', kind:'Answer', go:() => NLD.go('decisions') });
    const a = !(g && g.place) && /(?:retire\w*|pension\w*|earlier|sluta).*?\b(\d{2})\b/.exec(q), t = a && window.NLC && tryAge(+a[1]); if(t) out.push(t);
    let d = null; try { d = NLD.read(text); } catch(_){}
    if(d && d.kind === 'go' && !c && !t && !af && !(g && g.place) && !(d.pl && d.pl.row && /^[ei]:/.test(d.pl.row))) out.push({ text:'Open ' + (d.what ? d.what + ', in ' : '') + NLD.placeName(d.pl), kind:'Go', say:true, label:NLD.placeName(d.pl) + (d.what || '') });
    if(d && (d.kind === 'chapter' || d.kind === 'guide')) out.push({ text:'How to: ' + d.title, kind:'Go', say:true });
    if(whyShort && (nav || num1) && !/\byears?\b/.test(q) && !(named && named.list.some(e => e.id === 'yshort'))) out.push(whyShort);
    out.push(...later);
    // Whole sentences go to the assistant; a word or two also shows places and lines.
    if(q.length > 1 && q.split(' ').length < 4 && !c){
      // A line with exactly this name comes before the pages that only have the word in them.
      const mine = lines().filter(l => fold(l.x.name).includes(q)), own = l => fold(l.x.name) === q && !page, row = l => out.push({ text:`${l.x.name}, ${M(num(l.x.amount))} a month`, kind:'Line', go:() => openLine(l) });
      mine.filter(own).forEach(row);
      places(q).filter(p => !out.some(o => o.label === p.label)).forEach(p => out.push(p));
      mine.filter(l => !own(l)).forEach(row);
    }
    return out.slice(0, 5).concat(ask);
  }

  let el = null, items = [], timer = null;
  function close(){ clearTimeout(timer); if(el) el.hidden = true; const i = box(); if(i) i.setAttribute('aria-expanded', 'false'); }
  const isOpen = () => !!(el && !el.hidden);
  function draw(sure){
    const i = box(); if(!i || !NLP.isOn() || nlFace() === 'chat' || (!sure && document.activeElement !== i)){ close(); return; }
    try { items = list(i.value); } catch(err){ console.warn('[nl] suggestions', err); items = []; }
    if(!items.length){ close(); return; }
    if(!el){ el = document.createElement('div'); el.id = 'nl-sug'; el.className = 'nl-sug'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Suggestions');
      el.addEventListener('mousedown', e => e.preventDefault());
      el.addEventListener('click', e => { const b = e.target.closest('button'); if(b) press(items[+b.dataset.i]); }); }
    const form = document.getElementById('nl-ask'); if(el.parentNode !== form) form.prepend(el);
    el.innerHTML = (i.value.trim() ? '' : '<p>Try one of these</p>') + items.map((x, n) => `<button type="button" data-i="${n}">${NLP.mk(ICON[x.kind], 'grey', 's')}<span>${H(x.text)}</span><small>${x.kind}</small></button>`).join('');
    el.hidden = false; i.setAttribute('aria-expanded', 'true');
  }
  function press(x){
    const i = box(); if(!x || !i) return;
    if(x.fill){ i.value = x.fill; i.dispatchEvent(new Event('input')); i.focus(); draw(); return; }
    const text = i.value; close();
    if(x.ask || x.say){ document.getElementById('nl-ask').requestSubmit(); return; }   // the Ask box's own way: the reader first, then the assistant
    void text; i.value = ''; i.dispatchEvent(new Event('input')); close(); i.blur(); if(NLP.closeSheet && x.kind !== 'Change') NLP.closeSheet();
    x.go();
  }
  // Enter and the round button do the same: the first line of the list for exactly what is typed now.
  function take(){ clearTimeout(timer); draw(true); const x = isOpen() && items[0]; if(x && !x.ask && !x.say){ press(x); return true; } close(); return false; }
  document.addEventListener('click', e => { const i = box(); if(e.target.closest && e.target.closest('#nl-send') && i && i.value.trim() && NLP.isOn() && nlFace() !== 'chat' && take()){ e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  document.addEventListener('focusin', e => { if(e.target === box()) draw(); });
  document.addEventListener('focusout', e => { if(e.target === box() || (el && el.contains(e.target))) setTimeout(() => { if(el && !el.contains(document.activeElement) && document.activeElement !== box()) close(); }, 0); });
  document.addEventListener('input', e => { if(e.target !== box()) return; clearTimeout(timer); timer = setTimeout(() => draw(), 90); });
  document.addEventListener('submit', e => { if(e.target.id === 'nl-ask') close(); }, true);
  document.addEventListener('keydown', e => {
    const i = box(), at = el && el.contains(e.target);
    if(e.target !== i && !at) return;
    if(e.key === 'Enter' && e.target === i && !e.shiftKey && !e.isComposing && i.value.trim() && nlFace() !== 'chat'){
      if(take()){ e.preventDefault(); e.stopImmediatePropagation(); }
      return;
    }
    if(!isOpen()) return;
    if(e.key === 'Escape'){ close(); e.nlDone = true; e.stopPropagation(); i.focus(); close(); return; }
    if(e.key === 'ArrowDown' || e.key === 'ArrowUp'){
      const bs = [...el.querySelectorAll('button')], n = bs.indexOf(e.target), to = e.key === 'ArrowDown' ? n + 1 : (n < 0 ? bs.length : n) - 1;
      e.preventDefault(); if(to < 0 || to >= bs.length) i.focus(); else bs[to].focus();
    }
  }, true);
  if(typeof bus !== 'undefined') bus.on('panel:changed', close);
  NLP.suggest = list;
  // The same change, typed while the conversation is open.
  NLP.typedChange = text => { const q = fold(text).replace(FILL, ' ').replace(/\s+/g, ' ').trim(), c = change(q, text); return c && c.kind === 'Change' && !c.year ? c : null; };

  NLP.css('nl-suggest-css', `
html.nl .nl-ask { position:relative; }
html.nl .nl-sug { position:absolute; left:0; right:0; bottom:calc(100% + 6px); z-index:20; background:var(--nl-surface); border:1px solid var(--nl-edge); border-radius:12px; box-shadow:0 -10px 34px -12px rgba(0,0,0,.33); padding:6px; }
html.nl .nl-sug[hidden] { display:none; }
html.nl .nl-sug p { margin:0; padding:4px 8px; font:400 12px/1.4 var(--nl-sans); color:var(--nl-detail); }
html.nl .nl-sug button { display:flex; align-items:center; gap:9px; width:100%; text-align:left; border:0; background:none; border-radius:8px; padding:7px 8px; font:400 13px/1.4 var(--nl-sans); color:var(--nl-ink); cursor:pointer; }
html.nl .nl-sug button:hover, html.nl .nl-sug button:focus { background:var(--nl-chosen); outline:0; }
html.nl .nl-sug button > span:nth-of-type(2), html.nl .nl-sug button > span:last-of-type { flex:1; min-width:0; overflow-wrap:anywhere; }
html.nl .nl-sug small { flex:none; font-size:12px; color:var(--nl-detail); white-space:nowrap; }
html.nl.nl-phone .nl-sug button { padding:11px 8px; font-size:14px; }
`);
})();
