// Whose an income is, and how often it comes (state.lineInfo; the sums are in index.html, "Whose a line is").
// Asked once, only for a line with no name on it, and remembered. Used by the income line's editor in
// Money › This month and by Future › If something happens (nl/x-survivor.js).
(function(){
  'use strict';
  const NLP = window.NLP; if(!NLP) return;
  const O = window.NLO = {}, H = NLP.h, num = v => Number(v) || 0;
  const NOW = () => CY * 12 + CM, keyOf = i => `${Math.floor(i / 12)}-${String(i % 12 + 1).padStart(2, '0')}`, idxOf = k => { const m = /^(\d{4})-(\d{2})$/.exec(String(k || '')); return m ? +m[1] * 12 + +m[2] - 1 : null; };
  const sv = () => state.lang === 'sv', T = (e, s) => sv() ? s : e;
  O.MON = () => sv() ? ['januari','februari','mars','april','maj','juni','juli','augusti','september','oktober','november','december'] : ['January','February','March','April','May','June','July','August','September','October','November','December'];

  const MONe = ['January','February','March','April','May','June','July','August','September','October','November','December'];   // the pages' own words are in English

  // ── The two people ───────────────────────────────────────────────────────
  O.hasTwo = () => { const p = state.partner || {}; return !!(String(p.name || '').trim() || p.birthDate || ['married','partnered'].includes((state.profile || {}).maritalStatus)); };
  const full = k => String(k === 'spouse' ? (state.partner || {}).name || '' : state.userName || '').trim().replace(/\s+/g, ' '), first = k => full(k).split(' ')[0], twins = () => !!first('me') && first('me').toLowerCase() === first('spouse').toLowerCase();
  // Two people with one first name go by their whole names. With the very same name, it is "you" and "your partner".
  O.typed = k => twins() && full('me').toLowerCase() === full('spouse').toLowerCase() ? '' : full(k);
  // The word that tells this person from the other: the first name, or the last name when the first is shared.
  O.mark = k => !O.typed(k) ? '' : twins() ? (full(k).includes(' ') ? full(k).split(' ').pop() : '') : first(k);
  O.name = k => (O.typed(k) && twins() ? O.typed(k) : O.typed(k).split(' ')[0]) || (k === 'spouse' ? T('your partner', 'din partner') : T('you', 'du'));
  // "Alex’s pay", "Alex pay", Swedish "Alex lön" and "Sams lön": the name as a word of its own.
  O.inName = (line, k) => { const w = O.mark(k).toLowerCase(); return w.length > 1 && new RegExp('(^|[^\\p{L}])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(s|[’\']s)?([^\\p{L}]|$)', 'iu').test(String(line || '')); };
  O.info = (list, name) => (state.lineInfo || {})[hzEndId(list, name)] || null;
  // 'me', 'spouse', 'both', '?' (they said they are not sure) or null (never asked, no name on it).
  O.of = (list, name) => { const i = O.info(list, name); if(i && i.who) return i.who !== 'both' && list === 'income' && O.dups().has(hzEndId(list, name)) ? '?' : i.who; const a = O.inName(name, 'me'), b = O.inName(name, 'spouse'); return a && b ? 'both' : a ? 'me' : b ? 'spouse' : list === 'income' && O.dups().has(hzEndId(list, name)) ? '?' : null; };
  O.share = (list, name) => { const i = O.info(list, name); return i && i.share != null ? num(i.share) : 1; };
  O.how = name => { const i = O.info('income', name); return i && (i.how === 'once' || i.how === 'year') && idxOf(i.at) != null ? i.how : 'month'; };

  // Every income in the plan's next 12 months: { name, amount (each time), months (how many of them), first (month) }.
  // Two lines with the very same name in one month cannot be told apart (O.dups), so nobody is guessed for them.
  O.incomes = () => read().list;
  O.dups = () => read().dups;
  const read = () => memoSelect('nloIncomes', () => {
    const m = new Map(), dups = new Set();
    for(let k = 0; k < 12; k++){ const i = NOW() + k; (getEffective(Math.floor(i / 12), i % 12).incomeItems || []).forEach(x => { if(!(num(x.amount) > 0) || x.carryForward) return; const id = hzEndId('income', x.name), o = m.get(id) || { id, name:x.name, amount:0, months:0, first:i, at:-1, sum:0 }; if(o.at === i){ dups.add(id); o.sum += num(x.amount); } else { o.at = i; o.months++; o.sum = num(x.amount); } o.amount = Math.max(o.amount, o.sum); m.set(id, o); }); }
    return { list:[...m.values()], dups };
  });
  // The lines to ask about: no name on them and never answered.
  O.toAsk = () => O.hasTwo() ? O.incomes().filter(x => O.of('income', x.name) == null) : [];
  O.unsure = () => O.hasTwo() ? O.incomes().filter(x => O.of('income', x.name) === '?' && !O.dups().has(x.id)) : [];

  // ── Saving ───────────────────────────────────────────────────────────────
  // d = { who, how, at (month index), share }
  O.put = (s, list, name, d, amount) => {
    const all = s.lineInfo && typeof s.lineInfo === 'object' ? s.lineInfo : (s.lineInfo = {}), id = hzEndId(list, name), was = all[id] || {}, e = {};
    if(d.who) e.who = d.who; if(d.who === 'both') e.share = d.share == null ? 1 : num(d.share);
    if(list === 'income' && d.how && d.how !== 'month'){ e.how = d.how; e.at = keyOf(d.at); e.name = name; e.amt = amount > 0 ? amount : num(was.amt); if(d.how === 'year' && Array.isArray(was.skip)) e.skip = was.skip; }
    if(Object.keys(e).length) all[id] = e; else { delete all[id]; if(!Object.keys(all).length) delete s.lineInfo; }
  };
  const when = (how, at) => { const m = O.MON()[at % 12]; return how === 'once' ? T(`one time, in ${m} ${Math.floor(at / 12)}`, `en gång, i ${m} ${Math.floor(at / 12)}`) : T(`once a year, in ${m}`, `en gång om året, i ${m}`); };
  O.whoWords = w => w === 'both' ? T('both of you', 'er båda') : w === '?' ? T('not known whose', 'okänt vems') : O.typed(w) ? O.name(w) : w === 'me' ? T('yours', 'din') : T('your partner’s', 'din partners');
  O.words = d => [d.who ? O.whoWords(d.who) : '', d.how && d.how !== 'month' ? when(d.how, d.at) : d.said ? T('every month', 'varje månad') : ''].filter(Boolean).join(', ');
  O.saved = name => { const i = O.info('income', name); return { who:O.of('income', name), how:O.how(name), at:i ? idxOf(i.at) : null, share:i && i.share != null ? num(i.share) : 1 }; };
  // The next time a month comes round: "March" said in December is next March.
  O.nextAt = m => { const n = NOW(); return n + ((m - n % 12) + 12) % 12; };

  // ── The income line's editor (Money › This month) ────────────────────────
  // ed.oWho, ed.oHow, ed.oM (0-11), ed.oY, ed.oShare
  function start(r, ed){
    if(ed.oHow != null){ const was = r !== 'add' && r ? O.saved(r.name) : {}, i = ed.oY * 12 + ed.oM; if(ed.oHow === 'once' && i < NOW() && !(was.how === 'once' && was.at === i)) ed.oY = Math.floor(O.nextAt(ed.oM) / 12); return; }   // a month that has passed means the next one
    const s = r === 'add' || !r ? { who:null, how:'month', at:null, share:1 } : O.saved(r.name), off = num(NLP.ui('nl-money').ym), at = s.at != null ? s.at : Math.max(NOW(), NOW() + off);
    ed.oWho = s.who; ed.oHow = s.how; ed.oM = at % 12; ed.oY = Math.floor(at / 12); ed.oShare = s.share;
    if(ed.oHow === 'once') start(r, ed);
  }
  O.draft = (r, ed) => { start(r, ed); return { who:ed.oWho, how:ed.oHow, at:ed.oHow === 'year' ? (() => { const s = r !== 'add' && r ? O.saved(r.name) : {}; return s.how === 'year' && s.at % 12 === ed.oM ? s.at : O.nextAt(ed.oM); })() : ed.oY * 12 + ed.oM, share:ed.oShare }; };
  O.changed = (r, d) => { if(r === 'add' || !r) return !!d.who || d.how !== 'month'; const s = O.saved(r.name); return s.who !== d.who || s.how !== d.how || (d.how !== 'month' && s.at !== d.at) || (d.who === 'both' && s.share !== d.share); };
  O.field = function(r, ed){
    start(r, ed);
    const pills = (k, v, l) => `<div class="nlm-pills">${l.map(o => `<button type="button" class="nl-gp${v === o[0] ? ' on' : ''}" aria-pressed="${v === o[0]}" onclick="NLM.set('${k}',${typeof o[0] === 'number' ? o[0] : `'${o[0]}'`})">${H(o[1])}</button>`).join('')}</div>`;
    const cap = s => s.charAt(0).toUpperCase() + s.slice(1), months = MONe, years = [CY, CY + 1, CY + 2, CY + 3].concat(ed.oY < CY || ed.oY > CY + 3 ? [ed.oY] : []).sort();
    let h = '';
    if(O.hasTwo()) h += `<div class="nl-field"><span class="lb">Whose income</span>${pills('oWho', ed.oWho, [['me', cap(O.name('me'))], ['spouse', cap(O.name('spouse'))], ['both', 'Both'], ['?', 'Not sure']])}<span></span></div>`;
    if(O.hasTwo() && ed.oWho === 'both') h += `<div class="nl-field"><span class="lb">If one of you is gone, it goes on with</span>${pills('oShare', ed.oShare, [[1, 'All of it'], [0.5, 'Half'], [0, 'Nothing']])}<span></span></div>`;
    h += `<div class="nl-field"><span class="lb">How often</span>${pills('oHow', ed.oHow, [['month', 'Every month'], ['year', 'Every year'], ['once', 'One time']])}<span></span></div>`;
    if(ed.oHow !== 'month') h += `<div class="nl-field"><span class="lb">It comes in</span><span class="nle-when"><select aria-label="Month it comes" onchange="NLM.set('oM',+this.value)">${months.map((m, i) => `<option value="${i}"${i === ed.oM ? ' selected' : ''}>${m}</option>`).join('')}</select>${ed.oHow === 'once' ? `<select aria-label="Year it comes" onchange="NLM.set('oY',+this.value)">${years.map(y => `<option${y === ed.oY ? ' selected' : ''}>${y}</option>`).join('')}</select>` : ''}</span><span></span></div><p class="nl-note">${ed.oHow === 'once' ? 'Counted once, in that month, and never again.' : 'Counted once a year, in that month. It is not spread over the year.'}</p>`;
    return h;
  };
  // The small words on an income line in This month: only what the person has said.
  O.note = name => { const i = O.info('income', name); if(!i) return ''; const s = O.saved(name), w = []; if(i.who) w.push(s.who === '?' ? 'not known whose' : s.who === 'both' ? 'for both of you' : O.typed(s.who) ? `${O.name(s.who)}’s` : s.who === 'me' ? 'yours' : 'your partner’s'); if(s.how !== 'month') w.push(s.how === 'once' ? 'comes one time' : `once a year, in ${MONe[s.at % 12]}`); return w.join(', '); };
})();
