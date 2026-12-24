/* ══ NEW LOOK (L+S) · What Horizon can do ════════════════════════════════════
   One list, grouped by the question you have, of what Horizon can do. Each
   row shows what to type in the Ask box and where it lives. Press a row: the
   side panel says what it does, takes you there (the same way in as the Ask
   box: NLD.go) or walks you through it (the Handbook chapter: NLD.guide).
   Every row points at a task in nl/directions.js with a Handbook chapter, so
   the navigation test checks that it still exists.                          */
(function(){
  'use strict';
  if(!window.NLX) return;
  const P = 'nl-cando', H = NLP.h, X = NLX;
  const U = () => NLP.ui(P);
  const GROUPS = [
    ['Know where you stand', [
      { id:'today', q:'Am I on track?', type:'Am I on track?', where:'Today', does:'Your money over your whole life on one chart, and whether it lasts.' },
      { id:'week', q:'What is new this week?', type:'What is new this week?', where:'Today', does:'What changed since last Monday, in a few lines, with where Horizon saw it.' },
      { id:'terminal', q:'Show all my key numbers', type:'Open the terminal', where:'Today, Terminal', does:'Every key number on one dark screen, with trends, a search box and a change you can try.' },
      { id:'brain', q:'How are my numbers connected?', type:'Show the brain', where:'Today, Brain', does:'Your key numbers as bright dots. Press one to see its details and what it is connected to.' },
      { id:'numbers', q:'What does this number mean?', type:'What is costs covered?', where:'The Ask box, on any page', does:'Ask about any number by its name: what it means, what it is made of, and what it is now. It needs no Claude key.' },
    ]],
    ['Try things before you decide', [
      { id:'trips', q:'Can we afford this trip?', type:'Can we afford Cape Town?', where:'Money, Trips', does:'Each trip against your Fun Fund, month by month, with ways to make it fit.' },
      { id:'ends', q:'My credit card will be paid off one day', type:'Set an end date', where:'Money, This month', does:'Give a cost or an income a last month. A debt works out its own, from what is left and the interest.' },
      { id:'what-ends', q:'What ends, and when?', type:'What ends and when?', where:'Money, Years ahead', does:'Every line that ends, on one timeline, and which year gets tight.' },
      { id:'compare', q:'What if I retire earlier?', type:'What if I retire at 66?', where:'Future, Try a change', does:'Your odds today and with the change, side by side. Nothing is saved until you say so.' },
      { id:'goal', q:'Plan a goal', type:'Retire in Lisbon at 62', where:'Future, Try a change', does:'Say a goal in your own words; Horizon prepares every change it needs.' },
      { id:'life-change', q:'Something changed in my life', type:'I got a new job', where:'Future, Try a change', does:'Every line of your plan that a new job, a move or a child touches.' },
    ]],
    ['Let Horizon read and prepare', [
      { id:'bank', q:'Read my bank file', type:'Upload my bank statement', where:'Money, This month', does:'Reads a bank file and shows each line next to what you planned.' },
      { id:'files', q:'Read my letters', type:'What does my pension letter say?', where:'Papers', does:'Needs your Claude key. Reads letters and statements, and finds the figures that belong in your plan.' },
      { id:'assistant', q:'Prepare changes for me', type:'Groceries are about 8 500 now', where:'The Ask box', does:'Tell Horizon in your own words; it prepares the change and you press Apply.' },
      { id:'explain', q:'Explain what a change means', type:'What does my change mean?', where:'The side panel, after you save', does:'After each change: the next 12 months, your savings, your pension and your retirement.' },
    ]],
    ['Keep track, together', [
      { id:'propose', q:'Plan together', type:'Propose a change to my partner', where:'Money, This month', does:'One of you proposes a change; it is saved only when the other says yes.' },
      { id:'decision', q:'Remember why I decided', type:'Why did I choose 69?', where:'Papers', does:'Your big choices and your reasons, with a nudge when the plan has moved.' },
      { id:'yourplan', q:'Set up my plan', type:'Set up my plan', where:'Settings, Your plan', does:'Your plan in six parts, with what is missing. Change each thing in the side panel.' },
    ]],
  ];
  const tasks = () => (window.NLD && NLD.TASKS) ? new Set(NLD.TASKS.map(t => t.id)) : null;
  const all = () => { const ok = tasks(); return GROUPS.flatMap(g => g[1]).filter(i => !ok || ok.has(i.id)); };
  const byId = id => all().find(i => i.id === String(id)) || null;

  function render(host){
    const ok = tasks();
    let body = '', n = 0;
    GROUPS.forEach(g => {
      const items = g[1].filter(i => !ok || ok.has(i.id)); if(!items.length) return;
      body += `<tr class="nlc2-grp"><td colspan="3">${H(g[0])}</td></tr>`;
      items.forEach(i => { n++; body += `<tr data-nl-row="${i.id}"><td class="mk">${n}</td><td><span class="nm">${H(i.q)}</span><span class="sub">Type ${NLP.quote(i.type)}</span></td><td class="r nlc2-where">${H(i.where)}</td></tr>`; });
    });
    host.innerHTML = `<div class="nl-wrap nlc2">${NLP.head({ title:'What Horizon can do', tabs:[], actions:NLP.pill('‹ Settings', "NLP.openDoor('settings')") })}<div class="nl-tbl-wrap"><table class="nl-tbl nlc2-tbl"><thead><tr><th></th><th>What you want, and what to type in the Ask box</th><th class="r">Where it lives</th></tr></thead><tbody>${body}</tbody></table></div></div>`;
    NLP.rows(host.querySelector('.nlc2-tbl tbody'), P, id => NLC2.go(id));
  }
  function overview(){
    const u = U(), i = u.chosen != null ? byId(u.chosen) : null;
    if(!i) return { headline:`Horizon can do ${all().length} things for you. Press one to see how.`,
      groups:[{ title:'Start here', rows:all().filter(x => ['yourplan', 'today', 'compare'].includes(x.id)).map(x => X.door(H(x.q), null, { label:'Show me', onclick:`NLC2.pick('${x.id}')` }, H(x.where))) },
        { title:'Or just ask', rows:[X.door('Type any of these in the Ask box below', null, null, H('Horizon takes you to the right place, or answers.'))] }],
      button:{ label:'Set up your plan', onclick:"NLP.go('nl-yourplan')" } };
    return { headline:i.does,
      groups:[{ title:'Two ways in', rows:[X.door('Type it in the Ask box', null, null, NLP.quote(i.type)), X.door(H('Or go to ' + i.where), null, { label:'Walk me through it', onclick:`NLC2.walk('${i.id}')` })] }],
      button:{ label:'Take me there', onclick:`NLC2.go('${i.id}')` } };
  }
  window.NLC2 = {
    pick(id){ U().chosen = String(id); NLP.renderPage(P); },
    go(id){ if(window.NLD && NLD.go) NLD.go(id); },
    walk(id){ if(window.NLD && NLD.guide) NLD.guide(id); },
    ids:() => GROUPS.flatMap(g => g[1]).map(i => i.id),
  };

  NLP.register({ panel:P, label:'What Horizon can do', render, overview });
  NLP.css('nlc2-css', `
#panel-nl-cando tr.nlc2-grp td { padding:14px 8px 5px; font:500 11.5px/1.4 var(--nl-sans); letter-spacing:.07em; text-transform:uppercase; color:var(--nl-quiet); border-bottom:1px solid var(--nl-line); cursor:default; }
#panel-nl-cando .nlc2-where { color:var(--nl-quiet); }
`);
})();
