/* Horizon — the OLD look's phone app (HZMobile).
   Moved out of index.html so it only loads on a phone that chose the old look.
   The new look has its own phone screens (nl/phone.js) and never needs this. */
/* ══════════════════════════════════════════════════════════════════════
   HORIZON MOBILE — self-contained phone renderer (≤720px)
   Ported from the mobile design handoff and rewired to the app's real
   `state` object. Renders all 11 screens + sheets + charts + maps into the
   #hzApp shell. Seeds from real state; persists edits back via save().
   The desktop app is untouched (it is display:none on phones).
══════════════════════════════════════════════════════════════════════ */
(function(){
'use strict';

// ─── MOBILE SWEDISH ──────────────────────────────────────────────────────────
// The mobile shell (HZMobile) builds its markup from English literals. Rather
// than threading t() through ~1,300 lines of template strings, every paint /
// sheet / toast runs the rendered text through hzSv(): exact phrases first,
// then a few patterns for strings that embed numbers. English is untouched
// (hzSv returns its input when state.lang !== 'sv').
const HZ_SV_EXACT = {
  'OVERVIEW':'ÖVERSIKT','PERSONAL FINANCES':'PERSONLIG EKONOMI','PLANNING':'PLANERING','LIBRARY':'BIBLIOTEK','SYSTEM':'SYSTEM',
  'Overview':'Översikt','Personal Finances':'Personlig ekonomi','Planning':'Planering','Library':'Bibliotek','System':'System',
  'Home':'Hem','Spend':'Utgifter','Retire':'Pension','More':'Mer','Life Wall':'Livsväggen',
  'Dashboard':'Översikt','Spend Insights':'Utgiftsinsikter','Forecast & Review':'Prognos & genomgång','Retirement Plan':'Pensionsplan',
  'Retire Anywhere':'Pensionera var som helst','Retire anywhere':'Pensionera var som helst','Journal':'Dagbok','Vault':'Arkiv','Settings':'Inställningar',
  'Where you stand today':'Där du står i dag','Live position ·':'Aktuell position ·',
  'Years to Retire':'År till pension','Retire Status':'Pensionsstatus','Well Funded':'Väl finansierad','✅ Well Funded':'✅ Väl finansierad',
  '⇄ Cash Flow This Month':'⇄ Kassaflöde denna månad','📊 Net Cash Flow · 12-Month':'📊 Nettokassaflöde · 12 mån',
  'HORIZON AI · FULL ANALYSIS':'HORIZON AI · FULLSTÄNDIG ANALYS','✦ Run full analysis':'✦ Kör full analys',
  'Jump to':'Gå till','Budget':'Budget','Retirement':'Pension',
  'Where your money goes':'Vart dina pengar tar vägen','Bank transactions, grouped and analysed.':'Banktransaktioner, grupperade och analyserade.',
  'No bank data on this account yet.':'Inga bankdata på det här kontot än.','Upload your bank\'s CSV/Excel export in':'Ladda upp bankens CSV/Excel-export i',
  'Spend Insights on desktop':'Utgiftsinsikter på datorn','— it syncs here automatically. Or load sample data to explore.':'— det synkas hit automatiskt. Eller ladda exempeldata för att utforska.',
  '🏦 Get started':'🏦 Kom igång','Most banks offer':'De flesta banker erbjuder','“Export as CSV”':'”Exportera som CSV”',
  '🏦 Connect bank':'🏦 Anslut bank','📊 Load demo data':'📊 Ladda demodata',
  'Plan the month ahead':'Planera månaden','Edit the baseline or override any single month.':'Redigera grunden eller ändra en enskild månad.',
  'BASELINE':'GRUND','Net':'Netto','Flow':'Flöde','💰 Income':'💰 Inkomster','+ Add':'+ Lägg till','📤 Expenses':'📤 Utgifter',
  '🏦 Savings Allocation':'🏦 Sparfördelning','Monthly savings (SEK)':'Månadssparande (SEK)','Fun Fund (auto)':'Fun Fund (auto)',
  '📈 12-Month Forecast':'📈 12-månadersprognos','Are you on track?':'Är du på rätt spår?','Today':'Dagens','Nominal':'Nominellt','Real':'Real',
  '🧮 Income Requirements':'🧮 Inkomstbehov','Total needed · pre-tax':'Totalt behov · före skatt','Avg withdrawal':'Snittuttag',
  '/mo across retirement':'/mån under pensionen','Avg rate':'Snittakt','within 4% safe':'inom säkra 4 %','Net income':'Nettoinkomst',
  'portfolio + pension, after tax':'portfölj + pension, efter skatt','Fund depletion':'Fonden tar slut','Never':'Aldrig','surplus at 90+':'överskott vid 90+',
  'exp':'utg','portfolio ·':'portfölj ·','📈 Nest Egg Growth':'📈 Pensionskapitalets tillväxt','🔀 Lifestyle Scenarios':'🔀 Livsstilsscenarier',
  'Projected leftover · today’s money':'Beräknat kvar · dagens pengar','Lean':'Snålt','Baseline':'Grund','Comfortable':'Bekvämt','● ACTIVE':'● AKTIV',
  'Tap a scenario — the portfolio balance above, the verdict, and desktop all recalculate together.':'Tryck på ett scenario — portföljsaldot ovan, bedömningen och datorn räknas om tillsammans.',
  '💸 Monthly Retirement Expenses':'💸 Månadsutgifter som pensionär','Fix':'Fast','Var':'Rörl','🏛 Pension Income':'🏛 Pensionsinkomst',
  'No pensions yet — add Allmän, ITP or an annuity as monthly payouts.':'Inga pensioner än — lägg till allmän pension, ITP eller en livränta som månadsutbetalning.',
  'Total pension':'Total pension','◆ Investment Assets':'◆ Investeringar','Savings Projection':'Sparprognos','💾 DERIVED':'💾 HÄRLEDD','at retirement':'vid pension',
  'What can you afford?':'Vad har du råd med?','Project your discretionary fund forward and plan your next trip.':'Räkna fram din fria budget och planera nästa resa.',
  'Fun fund is 0':'Fun Fund är 0','this month — expenses plus savings currently absorb all income. Trim a line in Budget to start building it.':'denna månad — utgifter plus sparande tar just nu hela inkomsten. Minska en rad i Budget för att börja bygga upp den.',
  'Monthly Fund':'Månadsfond','This month, after savings':'Denna månad, efter sparande','Annual':'Årligt','Next 12 mo · after trips':'Nästa 12 mån · efter resor',
  '6-Month Stack':'6-månadersbuffert','After planned trips':'Efter planerade resor','Saved Trips':'Sparade resor','Planned':'Planerat',
  '✦ What Can You Afford?':'✦ Vad har du råd med?','Budget Explorer':'Budgetresenär','Hostels, local transport, street food':'Vandrarhem, lokaltrafik, gatumat',
  'YOUR RANGE':'DIN NIVÅ','Mid-Range Comfort':'Mellanklass','3★ hotels, flights, dining out':'3★ hotell, flyg, restaurang',
  'Luxury Experience':'Lyxupplevelse','5★ resorts, business class':'5★ resorter, business class','Months':'Månader',
  '🎯 When Can I Afford It?':'🎯 När har jag råd?','Plan a Trip':'Planera en resa','Target trip budget (SEK)':'Målbudget för resa (SEK)',
  'Enter a target budget above.':'Ange en målbudget ovan.','📅 Fun Fund Timeline':'📅 Fun Fund-tidslinje','💼 Your Trips':'💼 Dina resor','+ Add Trip':'+ Lägg till resa',
  'BOOKED':'BOKAD','OVER CAPACITY':'ÖVER KAPACITET','PLANNING ':'PLANERING','📊 Fun Fund · 12-Month Balance Outlook':'📊 Fun Fund · saldo 12 mån framåt',
  'Each bar is your carry-forward fun-fund balance 12 months on from that month.':'Varje stapel är ditt överförda Fun Fund-saldo 12 månader efter den månaden.',
  'Green':'Grönt','= surplus;':'= överskott;','red':'rött','= a planned trip tips you into deficit.':'= en planerad resa ger underskott.',
  '🗺 Destination Map':'🗺 Resmålskarta','Target retirement income':'Målinkomst som pensionär','Household':'Hushåll','👤 Single':'👤 Ensam','👥 Couple':'👥 Par',
  'Deep Dives size cost of living, tax & discretionary income to you.':'Djupanalyser anpassar levnadskostnad, skatt och fri inkomst efter dig.',
  'Feasible':'Genomförbar','Comfortably affordable':'Gott om marginal','Conditional':'Villkorlig','Tight but possible':'Snävt men möjligt',
  'Income':'Inkomst','Years to Go':'År kvar','Until retirement':'Till pension','🗺 Retirement World Map':'🗺 Pensionskarta','📍 Destinations':'📍 Resmål',
  'Affordable?':'Råd?','Discretionary':'Fri inkomst','Effective tax':'Effektiv skatt','Income rank':'Inkomstrang',
  'Affordability is a quick estimate — run the analysis for city-specific figures for you.':'Överkomligheten är en snabb uppskattning — kör analysen för stadsspecifika siffror.',
  '🔬 AI Deep Dive':'🔬 AI-djupanalys','CONDITIONAL · EST':'VILLKORLIG · UPPSK','FEASIBLE · EST':'GENOMFÖRBAR · UPPSK','INFEASIBLE · EST':'EJ GENOMFÖRBAR · UPPSK',
  'CONDITIONAL':'VILLKORLIG','FEASIBLE':'GENOMFÖRBAR','INFEASIBLE':'EJ GENOMFÖRBAR',
  'Every year from now to 90, one brick at a time.':'Varje år från nu till 90, en tegelsten i taget.','CURRENT LIFE CHAPTER':'NUVARANDE LIVSKAPITEL',
  'Wealth Building':'Förmögenhetsuppbyggnad','✓ Funds are projected to last through age 90.':'✓ Pengarna beräknas räcka till 90 års ålder.',
  'Building':'Uppbyggnad','Glide path':'Nedtrappning','🧱 The Wall':'🧱 Väggen','Tap any brick to see that year\'s projection.':'Tryck på en tegelsten för att se årets prognos.',
  'Decisions and notes, timestamped alongside your numbers.':'Beslut och anteckningar, tidsstämplade bredvid dina siffror.','📓 Entries':'📓 Inlägg','+ New':'+ Ny',
  'No entries yet. Tap “+ New” to record a decision.':'Inga inlägg än. Tryck på ”+ Ny” för att anteckna ett beslut.',
  'Documents, statements and AI reports — encrypted at rest.':'Dokument, kontoutdrag och AI-rapporter — krypterade.',
  'in your encrypted vault. Upload files or save analyses from anywhere in the app with':'i ditt krypterade arkiv. Ladda upp filer eller spara analyser var som helst i appen med',
  '🗄 Save to Vault':'🗄 Spara i arkivet','🗄 Items':'🗄 Objekt','⬆ Upload':'⬆ Ladda upp','Your vault is empty.':'Ditt arkiv är tomt.',
  'Profile, assumptions and appearance. Powers every AI analysis.':'Profil, antaganden och utseende. Används i varje AI-analys.',
  '☁️ Cloud Sync':'☁️ Molnsynk','Supabase Project URL':'Supabase-projektets URL','Supabase anon key':'Supabase anon-nyckel','(public)':'(publik)','Connect':'Anslut',
  'New to this? Open':'Ny på detta? Öppna','Settings → Cloud Sync':'Inställningar → Molnsynk','on desktop for the one-time Supabase setup guide.':'på datorn för Supabase-guiden (görs en gång).',
  '🪪 Profile & Context':'🪪 Profil & sammanhang','Citizenship':'Medborgarskap','Home Base':'Hemort','Current Age':'Nuvarande ålder','Retirement Age':'Pensionsålder',
  'Life Expectancy':'Förväntad livslängd','📊 Assumptions':'📊 Antaganden','Portfolio Growth %':'Portföljtillväxt %','Inflation %':'Inflation %',
  'Post-Retire Growth %':'Tillväxt efter pension %','Savings Tax %':'Skatt på sparande %','✦ AI Key':'✦ AI-nyckel','🎨 Appearance':'🎨 Utseende',
  'Currency':'Valuta','Language':'Språk','Theme':'Tema','☾ Switch to Dark':'☾ Byt till mörkt','☀ Switch to Light':'☀ Byt till ljust',
  '💱 Exchange Rates':'💱 Växelkurser','● Live FX pending':'● Nya kurser väntar','USD per SEK':'USD per SEK','EUR per SEK':'EUR per SEK','KES per SEK':'KES per SEK',
  '🏦 Connections':'🏦 Anslutningar','🏦 Connect Bank (PSD2)':'🏦 Anslut bank (PSD2)','📥 Import CSV':'📥 Importera CSV','📊 Load Demo Data':'📊 Ladda demodata',
  '💾 Data':'💾 Data','⬇ Export JSON':'⬇ Exportera JSON','⬆ Import':'⬆ Importera','⚠ Reset':'⚠ Återställ',
  '↻ Sync now':'↻ Synka nu','Auto-sync':'Autosynk','● Pending upload…':'● Väntar på uppladdning…','Connected':'Ansluten','No date':'Inget datum',
  'Save':'Spara','Cancel':'Avbryt','Delete':'Ta bort','Close':'Stäng','Edit':'Redigera',
};
const HZ_SV_MON = {Jan:'jan',Feb:'feb',Mar:'mar',Apr:'apr',May:'maj',Jun:'jun',Jul:'jul',Aug:'aug',Sep:'sep',Oct:'okt',Nov:'nov',Dec:'dec'};
const HZ_SV_PATTERNS = [
  [/^(Net Income|Expenses|Savings|Fun Fund) · 12mo$/, (m,a)=>({'Net Income':'Nettoinkomst','Expenses':'Utgifter','Savings':'Sparande','Fun Fund':'Fun Fund'}[a])+' · 12 mån'],
  [/^Nest Egg · Today's$/, ()=>'Pensionskapital · dagens'], [/^Nest Egg · Nominal$/, ()=>'Pensionskapital · nominellt'],
  [/^Retire Income · Today's$/, ()=>'Pensionsinkomst · dagens'], [/^Retire Income · Nominal$/, ()=>'Pensionsinkomst · nominellt'],
  [/^(.+) streams$/, (m,a)=>a+' källor'], [/^(.+)% of income$/, (m,a)=>a+' % av inkomsten'], [/^(.+)% rate$/, (m,a)=>a+' % sparkvot'],
  [/^balance · (.+) capacity$/, (m,a)=>'saldo · '+a+' kapacitet'],
  [/^Age (\d+) · nominal (.+)$/, (m,a,b)=>'Ålder '+a+' · nominellt '+b], [/^Age (\d+) → (\d+)$/, (m,a,b)=>'Ålder '+a+' → '+b],
  [/^Age (\d+) · (\d+) · (\d+) years to retirement · (\d+) to plan for$/, (m,a,b,c,d)=>`Ålder ${a} · ${b} · ${c} år till pension · ${d} att planera för`],
  [/^Draw (.+) \+ pension (.+)$/, (m,a,b)=>'Uttag '+a+' + pension '+b], [/^(\d+)% funded · (.+)$/, (m,a,b)=>a+' % finansierat · '+b],
  [/^■ Expenses (.+)$/, (m,a)=>'■ Utgifter '+a], [/^■ Savings (.+)$/, (m,a)=>'■ Sparande '+a], [/^■ Fun (.+)$/, (m,a)=>'■ Fun '+a],
  [/^In (.+)$/, (m,a)=>'In '+a], [/^Out (.+)$/, (m,a)=>'Ut '+a],
  [/^Projected to age (\d+), sustained to (\d+)\.$/, (m,a,b)=>`Prognos till ${a} års ålder, räcker till ${b}.`],
  [/^Portfolio at age (\d+) · (.+)$/, (m,a,b)=>`Portfölj vid ${a} års ålder · ${hzSv(b)}`],
  [/^Total · (.+)$/, (m,a)=>'Totalt · '+hzSv(a)], [/^\/mo · Your plan$/, ()=>'/mån · Din plan'],
  [/^From Budget savings · (.+) avg$/, (m,a)=>'Från budgetens sparande · '+a+' i snitt'],
  [/^(\d+) months = (.+) available after trips$/, (m,a,b)=>`${a} månader = ${b} tillgängligt efter resor`],
  [/^Absorbs ~(\d+) months? of fun fund$/, (m,a)=>`Tar ~${a} mån av Fun Fund`], [/^Pushes fund to (.+)$/, (m,a)=>'Driver fonden till '+a],
  [/^÷\((.+)\) tax$/, (m,a)=>'÷('+a+') skatt'], [/^(.+) pre-tax$/, (m,a)=>a+' före skatt'], [/^of (.+)$/, (m,a)=>'av '+a],
  [/^At age (\d+)$/, (m,a)=>`Vid ${a} års ålder`], [/^Bal (.+)$/, (m,a)=>'Saldo '+a],
  [/^\+(\d+)mo$/, (m,a)=>'+'+a+' mån'], [/^(\d+) items?$/, (m,a)=>a+' objekt'], [/^●(\d+) retire$/, (m,a)=>'●'+a+' pension'],
  [/^Every destination scored against your (.+) target retirement income \(pre-tax\) — net of each country's local tax\.$/,
    (m,a)=>`Varje resmål bedöms mot din målinkomst på ${a} som pensionär (före skatt) — efter varje lands lokala skatt.`],
];
function hzSv(s){
  if(typeof state === 'undefined' || state.lang !== 'sv' || typeof s !== 'string') return s;
  const trimmed = s.trim(); if(!trimmed) return s;
  let out = HZ_SV_EXACT[trimmed];
  if(out == null){
    for(const [re, fn] of HZ_SV_PATTERNS){ const m = trimmed.match(re); if(m){ out = fn(...m); break; } }
  }
  if(out == null) out = trimmed;
  // Month abbreviations ("Oct '26", "May 2027") and the per-month suffix.
  out = out.replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b(?=( '\d\d| \d{4}|$| ·| –))/g, mo => HZ_SV_MON[mo])
           .replace(/\/mo\b/g, '/mån');
  return out === trimmed ? s : s.replace(trimmed, out);
}
// Translate every text node + placeholder under `root` in place.
function hzSvDom(root){
  if(!root || typeof state === 'undefined' || state.lang !== 'sv') return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let n; while((n = w.nextNode())){ const v = n.nodeValue; if(/[A-Za-z]{2}/.test(v)){ const o = hzSv(v); if(o !== v) n.nodeValue = o; } }
  root.querySelectorAll('[placeholder]').forEach(el => { const o = hzSv(el.placeholder); if(o !== el.placeholder) el.placeholder = o; });
}

class HZMobile {
  constructor(){
    this.MN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    this.charts={}; this.vacMap=null; this.retMap=null;
    this.data={};
    this.PULSE=[
      {dest:'Nairobi + Safari',flag:'🇰🇪',why:'East Africa peak season',cost:'SEK 25–45K',lat:-1.29,lng:36.82,vibe:'Safari',col:'#00e8a0'},
      {dest:'Cape Town',flag:'🇿🇦',why:'World-class and affordable',cost:'SEK 20–40K',lat:-33.93,lng:18.42,vibe:'City',col:'#4d9fff'},
      {dest:'Lisbon',flag:'🇵🇹',why:'Best value in W. Europe',cost:'SEK 15–28K',lat:38.72,lng:-9.14,vibe:'City',col:'#00d4ff'},
      {dest:'Bali',flag:'🇮🇩',why:'Luxury on a budget',cost:'SEK 18–35K',lat:-8.34,lng:115.09,vibe:'Beach',col:'#f5a623'},
      {dest:'Istanbul',flag:'🇹🇷',why:'Culture, food, value',cost:'SEK 12–22K',lat:41.01,lng:28.98,vibe:'Food',col:'#8b5cf6'},
      {dest:'Maldives',flag:'🇲🇻',why:'Ultimate couples luxury',cost:'SEK 60–120K',lat:3.2,lng:73.22,vibe:'Luxury',col:'#ec4899'}
    ];
    this.RET=[
      {flag:'🇵🇹',name:'Lisbon',country:'Portugal',costK:18,lat:38.72,lng:-9.14,tl:['Warm','Safe','EU','NHR Tax']},
      {flag:'🇪🇸',name:'Valencia',country:'Spain',costK:16,lat:39.47,lng:-0.38,tl:['Warm','Safe','EU']},
      {flag:'🇲🇽',name:'Mexico City',country:'Mexico',costK:14,lat:19.43,lng:-99.13,tl:['Warm','Retire Visa']},
      {flag:'🇹🇭',name:'Chiang Mai',country:'Thailand',costK:10,lat:18.79,lng:98.99,tl:['Warm','LTR Visa']},
      {flag:'🇰🇪',name:'Nairobi',country:'Kenya',costK:12,lat:-1.29,lng:36.82,tl:['Warm','Expat Hub']},
      {flag:'🇬🇷',name:'Athens',country:'Greece',costK:15,lat:37.98,lng:23.73,tl:['Warm','Safe','EU']}
    ];
    this.DREAMS=[{id:'coastal',icon:'🏖',name:'Coastal'},{id:'city',icon:'🏙',name:'City Life'},{id:'nature',icon:'🌿',name:'Nature'},{id:'warm',icon:'☀️',name:'Warm'},{id:'culture',icon:'🎭',name:'Culture'},{id:'family',icon:'👨‍👩‍👧',name:'Family'},{id:'luxury',icon:'🥂',name:'Luxury'},{id:'adventure',icon:'🧗',name:'Adventure'},{id:'peaceful',icon:'🕊',name:'Peaceful'}];
    this.EXP={low:{Housing:5000,Food:2500,Health:1500,Transport:800,Leisure:1200,Misc:1000},mid:{Housing:9000,Food:4000,Health:2500,Transport:1500,Leisure:2500,Misc:1500},high:{Housing:16000,Food:6000,Health:4000,Transport:2500,Leisure:5000,Misc:2500},luxury:{Housing:25000,Food:9000,Health:6000,Transport:4000,Leisure:10000,Misc:5000}};
    this.MORE=[['dashboard','◉','Dashboard','Overview'],['lifewall','🧱','Life Wall','Overview'],['spend','🏦','Spend Insights','Personal Finances'],['forecast','▦','Forecast & Review','Personal Finances'],['retirement','🌅','Retirement Plan','Personal Finances'],['funfund','✦','Fun Fund','Planning'],['retireanywhere','🌍','Retire Anywhere','Planning'],['journal','📓','Journal','Library'],['vault','🗄','Vault','Library'],['settings','⚙','Settings','System']];
  }

  // ── mount / lifecycle ──
  mount(){
    this.root=document.getElementById('hzRoot');
    this.body=document.getElementById('hzBody');
    this.nav=document.getElementById('hzNav');
    this.overlay=document.getElementById('hzOverlay');
    this.body.addEventListener('click',e=>this.onClick(e));
    this.body.addEventListener('change',e=>this.onChange(e));
    this.body.addEventListener('input',e=>this.onInput(e));
    // Flush a repaint that schedulePaint() deferred because the user was still
    // inside a field — fires once focus leaves all inputs.
    this.body.addEventListener('focusout',()=>this.flushPendingPaint());
    this.overlay.addEventListener('click',e=>this.onClick(e));
    this.overlay.addEventListener('change',e=>this.onChange(e));
    this.overlay.addEventListener('input',e=>this.onInput(e));
    this.nav.addEventListener('click',e=>{const b=e.target.closest('[data-nav]');if(!b)return;if(b.dataset.nav==='__more')this.openMore();else this.go(b.dataset.nav);});
    const gear=document.getElementById('hzGear'); if(gear) gear.addEventListener('click',()=>this.go('settings'));
    const srch=document.getElementById('hzSearch'); if(srch) srch.addEventListener('click',()=>this.openSearch());
    const th=document.getElementById('hzTheme'); if(th) th.addEventListener('click',()=>this.toggleTheme());
    const fab=document.getElementById('hzFab'); if(fab) fab.addEventListener('click',()=>this.openChat());
    // Stay in sync with desktop-side state changes (welcome completion, cloud
    // pull, invariant fixes). Guarded so our own persist()→save() doesn't loop.
    if(typeof bus!=='undefined'&&bus.on){bus.on('state:changed',()=>{if(this._persisting)return;if(!window.matchMedia('(max-width:720px), (max-height:500px) and (pointer:coarse)').matches)return;if(this.overlay&&this.overlay.style.display==='block')return;clearTimeout(this._syncT);this._syncT=setTimeout(()=>{if(this.overlay&&this.overlay.style.display==='block')return;if(document.activeElement&&this.body.contains(document.activeElement))return;try{this.hydrate();this.syncThemeBtn();this.paint(true);}catch(_){}},220);});}
    this.hydrate();
    this.data.tab=this.tabFromPanel((typeof state!=='undefined'&&state.activePanel)||'dashboard');
    this.syncThemeBtn();
    this.paint();
  }
  tabFromPanel(p){return ({transactions:'spend',review:'forecast',monthly:'forecast',yearly:'forecast',propiq:'dashboard'})[p]||p;}
  panelFromTab(t){return ({spend:'transactions',forecast:'review'})[t]||t;}
  // Robust numeric coercion. Real synced data can carry numbers as strings
  // ("1 400 000", "27,000") or omit fields entirely (an asset added but never
  // given a balance) — raw `+x` arithmetic on those yields NaN, which then
  // poisons every derived figure (net worth, nest egg, retire income). Every
  // calc and hydrate path goes through here so one dirty field can never
  // blank the whole ticker.
  n(v,fb){if(v==null||v==='')return fb||0;const x=(typeof v==='string')?parseFloat(v.replace(/[\s ,']/g,'').replace(/[^\d.eE+-]/g,'')):+v;return Number.isFinite(x)?x:(fb||0);}

  // ── hydrate from real state ──
  hydrate(){
    const s=(typeof state!=='undefined')?state:{};
    const d=this.data;
    d.currency=s.currency||'SEK';
    d.lang=((s.lang||'en').toLowerCase()==='sv')?'SV':'EN';
    d.theme=(s.darkMode===false)?'light':'dark';
    d.retLens=(s.displayMode==='nominal')?'nominal':'today';
    d.citizenship=s.citizenship||'';
    d.homeBase=s.homeBase||'';
    d.currentAge=this.n(s.currentAge,44);
    d.retirementAge=this.n(s.retirementAge,69);
    d.lifeExp=this.n(s.lifeExp,90);
    d.growthRate=this.n(s.growthRate,7);
    d.inflationRate=this.n(s.inflationRate,2);
    d.postRetGrowth=this.n(s.retirementPostGrowth,4);
    d.withdrawTaxRate=this.n(s.savingsTaxRate,30);
    d.baseSavings=this.n(s.baseSavings,0);
    const fx=s.exchangeRates||{};
    const _dr=(typeof DEFAULT_RATES!=='undefined')?DEFAULT_RATES:{USD:0.11,EUR:0.09,KES:14.27};
    d.exchangeRates={SEK:1,USD:this.n(fx.USD,_dr.USD)||_dr.USD,EUR:this.n(fx.EUR,_dr.EUR)||_dr.EUR,KES:this.n(fx.KES,_dr.KES)||_dr.KES};
    // Clean copies of assets: balance/contribution coerced; growthRate coerced
    // only when present so absent rates keep falling back to the global rate.
    d.externalAssets=(s.externalAssets||[]).map(a=>Object.assign({},a,{
      balance:this.n(a.balance,0),
      monthlyContribution:this.n(a.monthlyContribution,0),
      growthRate:(a.growthRate!=null&&a.growthRate!=='')?this.n(a.growthRate,d.growthRate):undefined
    }));
    d.income=(s.baseIncome||[]).map(i=>({id:i.id,name:i.name,amount:this.n(i.amount,0),paid:false}));
    d.expenses=(s.baseExpenses||[]).map(e=>({id:e.id,name:e.name,amount:this.n(e.amount,0),cat:e.cat||this.guessCat(e.name),paid:false}));
    if(!s.paidFlags||typeof s.paidFlags!=='object') s.paidFlags={};
    if(!s.monthlyOverrides||typeof s.monthlyOverrides!=='object') s.monthlyOverrides={};
    if(!d.selectedMonth) d.selectedMonth=this.dkey();
    if(!s.property) s.property={value:0,mortgage:0,rate:3.4,monthly:0};
    // Sanitize the shared property/net-worth objects in place (they are live
    // references also written by persist()) so calcs never see dirty numerics.
    s.property.value=this.n(s.property.value,0); s.property.mortgage=this.n(s.property.mortgage,0);
    s.property.rate=this.n(s.property.rate,0); s.property.monthly=this.n(s.property.monthly,0);
    d.property=s.property;
    if(!s.mobileNetWorth) s.mobileNetWorth={property:d.property.value,mortgage:d.property.mortgage,otherDebt:0};
    s.mobileNetWorth.otherDebt=this.n(s.mobileNetWorth.otherDebt,0);
    d.netWorth=s.mobileNetWorth;
    d.vacMonths=Math.min(12,this.n(s.mobileVacMonths,6)||6);
    d.targetBudget=(s.mobileTargetBudget!=null)?s.mobileTargetBudget:'';
    // Trips use the SAME model as desktop: state.trips[] with month-keyed
    // expenses. That is the single store — a trip planned on the phone lands in
    // state.trips so the engine sees it (its expenses dent that month's fun
    // fund) and it syncs to desktop by construction. One-time migration folds
    // any legacy mobile-only trips (old {_m,budget,when} shape) into state.trips.
    this.migrateLegacyTrips(s);
    d.savedTrips=this.seedTrips(s.trips);
    // Desktop's retirement "monthly need" is the sum of state.retirementExpenses
    // — use the same source so the sustainability verdict matches desktop.
    d.retNeed=(s.retirementExpenses||[]).reduce((t,e)=>t+this.n(e&&e.amount,0),0);
    // Retire Anywhere destinations come from the user's real `places`
    // collection (shared with desktop); the built-in RET list is only a
    // starter for accounts with no places yet.
    d.places=(s.places||[]).filter(p=>p&&p.kind==='retirement'&&p.name).map(p=>({
      flag:p.flag||'📍',name:p.name,country:p.country||'',
      costK:Math.max(1,Math.round(this.n(p.costOfLiving,0)/1000)),
      lat:this.n(p.lat,0),lng:this.n(p.lng,0),
      tl:[p.climate,p.taxRate!=null?('Tax '+this.n(p.taxRate,0)+'%'):null,p.healthcare?(p.healthcare+' health'):null].filter(Boolean)
    }));
    d.retCostLevel=s.mobileRetCostLevel||'mid';
    if(!s.mobileDreams) s.mobileDreams=['warm','coastal'];
    d.dreams=s.mobileDreams;
    d.apex=s.mobileApex||null;
    d.journal=(s.journal||[]).map(e=>this.mapJournalIn(e));
    d.vault=(s.vault||[]).map((x,i)=>this.mapVaultIn(x,i));
  }
  guessCat(name){const n=(name||'').toLowerCase();if(/mortgage|avgift|rent|hoa|home|cleaning/.test(n))return'Housing';if(/groc|ica|coop|food/.test(n))return'Groceries';if(/insur|kassa/.test(n))return'Insurance';if(/bill|util|electric|vatten/.test(n))return'Bills';if(/allow|personal/.test(n))return'Personal';if(/debt|chase|loan/.test(n))return'Debt';if(/madre|support|family/.test(n))return'Family';return'Other';}
  // Project state.trips[] into the display shape the Fun Fund tab renders.
  // Every field the desktop trip card shows is derived here — budget (Σ
  // expenses), month range, status, and the engine-computed "fit" story —
  // so mobile and desktop tell the same story from the same numbers.
  seedTrips(trips){
    const ff=this.ffSummary();
    return (trips||[]).map(t=>{
      const exp=(t.expenses||[]);
      const budget=exp.reduce((s,e)=>s+this.n(e.amount,0),0);
      const first=exp.slice().filter(e=>e.date).sort((a,b)=>(a.date||'').localeCompare(b.date||''))[0];
      return {
        id:t.id,name:t.name||'Trip',country:t.country||'',icon:t.icon||'✈️',
        status:(t.status==='booked')?'booked':'planning',spent:this.n(t.spent,0),
        budget,range:this.tripMonthRange(exp),firstMonth:first?String(first.date).slice(0,7):'',
        expenses:exp,fit:this.tripFit(t,ff)
      };
    });
  }
  // One-time migration: older builds stored phone-planned trips in a separate
  // state.mobileTrips[] array (shape {_m,dest,when,budget,nights}) that the
  // engine never read. Fold each into state.trips as a real month-keyed trip
  // so it starts denting the fund + syncing, then drop the obsolete store.
  migrateLegacyTrips(s){
    const had=('mobileTrips' in s);
    const legacy=(s.mobileTrips||[]).filter(t=>t&&t._m);
    if(legacy.length){
      if(!Array.isArray(s.trips))s.trips=[];
      legacy.forEach(t=>{
        if((s.trips||[]).some(x=>x.id===t.id))return;
        const amt=this.n(t.budget,0);
        s.trips.push({id:t.id||this.newId(),name:t.dest||'Trip',country:'',spent:0,status:'planning',icon:'✈️',
          expenses:amt>0?[{id:this.newId(),name:'Trip cost',date:this.parseWhen(t.when),amount:amt}]:[]});
      });
    }
    if(s.mobileTrips)delete s.mobileTrips;
    // Persist the fold + drop, and invalidate the engine memo, so the new
    // trips are counted immediately (and the migration doesn't re-run). Only
    // when something actually changed — hydrate() runs on every repaint.
    if(had&&typeof save==='function')save();
  }
  // Best-effort parse of free-text "When" (e.g. "Dec 2026", "2026-12") into a
  // 'YYYY-MM' month key. Falls back to next month so a cost always lands in
  // the 12-month window and is visible.
  parseWhen(str){
    const d=this.addMonths(this.today(),1);let y=d.getFullYear(),m=d.getMonth()+1;
    if(str){
      const iso=/(\d{4})-(\d{1,2})/.exec(String(str));
      if(iso){y=+iso[1];m=+iso[2];}
      else{const dt=new Date(String(str)+' 1');if(!isNaN(dt)){y=dt.getFullYear();m=dt.getMonth()+1;}}
    }
    return `${y}-${String(m).padStart(2,'0')}`;
  }
  ffSummary(){try{const f=this.fe();if(f&&f.funFund&&f.funFund.summary)return f.funFund.summary();}catch(_){}return null;}
  // Human month range across a trip's expenses — "Mar '26" or "Mar '26 – Aug '26".
  tripMonthRange(exp){
    const ks=(exp||[]).map(e=>String(e.date||'').slice(0,7)).filter(Boolean).sort();
    if(!ks.length)return '';
    const f=this.monthShort(ks[0]),l=this.monthShort(ks[ks.length-1]);
    return f===l?f:`${f} – ${l}`;
  }
  monthShort(key){const m=/^(\d{4})-(\d{1,2})$/.exec(String(key||'').trim());if(!m)return key||'';const mo=+m[2];if(mo<1||mo>12)return key;return `${this.MN[mo-1]} '${String(m[1]).slice(2)}`;}
  // Port of desktop _computeTripFit: consult the engine's running-balance to
  // tell whether this trip pushes the fund below zero in any of its months,
  // and phrase how many months of fun fund it absorbs.
  tripFit(tr,ff){
    const budget=(tr.expenses||[]).reduce((s,e)=>s+this.n(e.amount,0),0);
    if(budget<=0)return {overCapacity:false,tone:'dim',msg:'No cost entered yet'};
    if(!ff)return {overCapacity:false,tone:'dim',msg:'Add a cost to see the impact'};
    const keys=new Set((tr.expenses||[]).map(e=>String(e.date||'').slice(0,7)).filter(k=>k&&ff.windowKeys.has(k)));
    let minBal=Infinity;
    (ff.windowMonths||[]).forEach((m,i)=>{if(keys.has(m.key)&&this.n(ff.runningBalance[i],0)<minBal)minBal=this.n(ff.runningBalance[i],0);});
    if(isFinite(minBal)&&minBal<0)return {overCapacity:true,tone:'neg',msg:`Pushes fund to ${this.fmt(minBal)}`};
    const avg=ff.avgMonthly||0;
    if(avg>0&&budget<=avg)return {overCapacity:false,tone:'pos',msg:'Absorbed by one month of fun fund'};
    if(avg>0){const n=Math.max(1,Math.round(budget/avg));return {overCapacity:false,tone:n<=2?'pos':n<=4?'warn':'neg',msg:`Absorbs ~${n} months of fun fund`};}
    return {overCapacity:false,tone:'warn',msg:'Absorbs several months of fun fund'};
  }
  // Live impact copy for the Plan-a-Trip sheet: the chosen month's fun fund
  // now vs after this trip's cost is deducted. When editing, add back this
  // trip's existing amount in that month so the preview reflects the NEW
  // budget cleanly rather than double-counting.
  tripImpactText(month,budget,excludeId){
    if(!budget||budget<=0)return 'Enter a cost to preview the impact on your fun fund.';
    if(!month)return 'Pick a month to see the impact.';
    const list=this.m12();const m=list.find(x=>x.key===month);
    let base=m?this.n(m.pureFunFund,0):this.fun();
    if(excludeId&&typeof state!=='undefined'){
      const tr=(state.trips||[]).find(t=>t.id===excludeId);
      if(tr)(tr.expenses||[]).forEach(e=>{if(String(e.date||'').slice(0,7)===month)base+=this.n(e.amount,0);});
    }
    const after=base-budget;const lbl=this.monthShort(month);
    const tone=after<0?'var(--red)':after<base*0.4?'var(--amber)':'var(--green)';
    return `<div>${lbl} fun fund now: <strong>${this.fmt(base)}</strong></div><div>After this trip: <strong style="color:${tone}">${this.fmt(after)}</strong></div>`+
      (after<0
        ? `<div style="color:var(--red);margin-top:5px">⚠ ${this.fmt(-after)} more than ${lbl} can cover — spread the cost across months or trim the budget.</div>`
        : `<div style="color:var(--text3);margin-top:5px">Fits within ${lbl}'s discretionary fund.</div>`);
  }
  tripImpact(){const box=document.getElementById('tpImpact');if(!box)return;const mEl=document.getElementById('tpMonth'),bEl=document.getElementById('tpBudget'),iEl=document.getElementById('tpId');box.innerHTML=this.tripImpactText(mEl?mEl.value:'',bEl?(+bEl.value||0):0,iEl?iEl.value:'');}
  monthLabel(iso){if(!iso)return'';const p=String(iso).split('-');if(p.length<2)return iso;const m=+p[1]-1;return (this.MN[m]||'')+' '+p[0];}
  mapJournalIn(e){const iso=e.date&&/^\d{4}-\d{2}/.test(e.date)?e.date:null;const disp=iso?this.fmtDate(iso):(e.date||'');const tag=['sage','honey','rose','info','plum'].includes(e.tag)?e.tag:this.tagFromKind(e.tag);const title=e.title||this.firstLine(e.content)||'Note';const body=e.body||e.content||'';return {id:e.id,date:disp,_iso:iso,tag,title,body};}
  tagFromKind(k){return ({event:'info',decision:'sage',reflection:'plum',milestone:'honey'})[k]||'info';}
  firstLine(s){if(!s)return'';const l=String(s).split('\n')[0].trim();return l.length>48?l.slice(0,46)+'…':l;}
  fmtDate(iso){const dt=new Date(iso+(iso.length<=10?'T00:00:00':''));if(isNaN(dt))return iso;return dt.toLocaleDateString('en-US',{month:'short',day:'2-digit',year:'numeric'});}
  toISO(disp){const dt=new Date(disp);if(isNaN(dt))return disp;return dt.getFullYear()+'-'+String(dt.getMonth()+1).padStart(2,'0')+'-'+String(dt.getDate()).padStart(2,'0');}
  mapVaultIn(x,i){const type=x.type||x.kind||'Document';const tone=x.tone||({['AI Report']:'plum',Statement:'sage',Document:'info'})[type]||'info';const icon=x.icon||({['AI Report']:'📄',Statement:'🏛',Document:'🧾'})[type]||'📄';const date=x.date||(x.savedAt?this.fmtDate(String(x.savedAt).slice(0,10)):'');return {id:x.id||('v'+i),icon,title:x.title||x.name||'Saved item',type,date,size:x.size||'—',tone};}

  // ── persist back to real state ──
  persist(){
    if(typeof state==='undefined')return;
    const s=state,d=this.data;
    s.currency=d.currency; s.lang=(d.lang==='SV')?'sv':'en';
    s.darkMode=(d.theme!=='light'); s.displayMode=(d.retLens==='nominal')?'nominal':'real';
    if(d.citizenship) s.citizenship=d.citizenship; if(d.homeBase) s.homeBase=d.homeBase;
    s.currentAge=d.currentAge; s.retirementAge=d.retirementAge; s.lifeExp=d.lifeExp;
    s.growthRate=d.growthRate; s.inflationRate=d.inflationRate;
    s.retirementPostGrowth=d.postRetGrowth; s.savingsTaxRate=d.withdrawTaxRate;
    s.baseSavings=d.baseSavings; s.exchangeRates=d.exchangeRates;
    s.externalAssets=d.externalAssets;
    s.property=d.property; s.mobileNetWorth=d.netWorth;
    s.mobileVacMonths=d.vacMonths; s.mobileTargetBudget=d.targetBudget;
    s.mobileRetCostLevel=d.retCostLevel;
    s.mobileDreams=d.dreams; s.mobileApex=d.apex;
    s.activePanel=this.panelFromTab(d.tab);
    if(typeof save==='function'){ this._persisting=true; try{ save(); }catch(_){} finally{ this._persisting=false; } }
  }

  // ── engine bridge ─────────────────────────────────────────────────────
  // The desktop FinancialEngine (FE) is the app's single source of truth:
  // "Panels MUST consume numbers through this engine". The mobile shell is
  // just another renderer, so every headline figure reads FE first; the
  // tiny local model below survives only as a fallback if FE ever fails.
  fe(){return (typeof FE!=='undefined')?FE:null;}
  nums(){try{const f=this.fe();if(f)return f.retirement.numbers();}catch(_){} return null;}
  cm(){try{const f=this.fe();if(f)return f.months.current();}catch(_){} return null;}
  m12(){try{const f=this.fe();if(f)return f.months.next12()||[];}catch(_){} return [];}
  // Month view for the Budget tab — the same effective month the desktop
  // shows (base ∪ yearly bases ∪ month override, with carry-forward and trip
  // rows injected), keyed by 'YYYY-MM'.
  monView(k){
    try{const f=this.fe();if(f){const m=k?f.months.find(k):f.months.current();
      if(m)return {key:m.key,ti:this.n(m.pureIncome,0),te:this.n(m.pureExpenses,0),savings:this.n(m.savings,0),fun:Math.max(0,this.n(m.pureFunFund,0)),net:this.n(m.pureIncome,0)-this.n(m.pureExpenses,0),incomeItems:m.incomeItems||[],expenseItems:m.expenseItems||[],ov:!!(typeof state!=='undefined'&&state.monthlyOverrides&&state.monthlyOverrides[m.key])};}}catch(_){}
    const md=this.gmd(k||this.dkey());
    return {key:k||this.dkey(),ti:md.ti,te:md.te,savings:md.savings,fun:md.fun,net:md.disp,incomeItems:md.income,expenseItems:md.expenses,ov:false};
  }
  // Ensure a desktop-format month override exists and return the requested
  // item array ('income'|'expense'), cloned from the effective month on
  // first touch — the exact write path desktop's Monthly Review uses, so
  // edits made on the phone appear on desktop and vice versa.
  ovField(k,type){
    if(typeof state==='undefined')return [];
    if(!state.monthlyOverrides)state.monthlyOverrides={};
    if(!state.monthlyOverrides[k])state.monthlyOverrides[k]={};
    const ov=state.monthlyOverrides[k];const fld=(type==='income')?'income':'expenses';
    if(!ov[fld]){
      let src=null;
      try{if(typeof getEffective==='function')src=getEffective(+k.slice(0,4),(+k.slice(5,7))-1);}catch(_){}
      ov[fld]=JSON.parse(JSON.stringify(src?(fld==='income'?src.incomeItems:src.expenseItems):[]));
    }
    return ov[fld];
  }
  newId(){return (typeof genId==='function')?genId():'x'+Math.random().toString(36).slice(2,10);}
  // Display-currency conversion rate (SEK → active currency), shared by every
  // money input on the phone: inputs render value×crate() and commit typed
  // ÷crate(), so stored amounts stay native SEK exactly like desktop.
  crate(){return (typeof rate==='function')?(rate()||1):1;}
  mSave(){if(typeof save==='function'){this._persisting=true;try{save();}catch(_){}finally{this._persisting=false;}}}
  isPaid(k,id){const pf=(typeof state!=='undefined'&&state.paidFlags)||{};return !!(pf[k]&&pf[k][id]);}
  // ── calcs — FE-first, local model as fallback ─────────────────────────
  gmd(k){const inc=this.data.income,exp=this.data.expenses;const sav=this.n(this.data.baseSavings,0);const ti=inc.reduce((s,i)=>s+this.n(i.amount,0),0);const te=exp.reduce((s,i)=>s+this.n(i.amount,0),0);return{income:inc,expenses:exp,savings:sav,ti,te,disp:ti-te,fun:Math.max(0,ti-te-sav)};}
  ti(){const c=this.cm();if(c)return this.n(c.pureIncome,0);return this.data.income.reduce((s,i)=>s+this.n(i.amount,0),0);}
  te(){const c=this.cm();if(c)return this.n(c.pureExpenses,0);return this.data.expenses.reduce((s,i)=>s+this.n(i.amount,0),0);}
  disp(){return this.ti()-this.te();}
  fun(){const c=this.cm();if(c)return Math.max(0,this.n(c.pureFunFund,0));return Math.max(0,this.disp()-this.n(this.data.baseSavings,0));}
  // The phone app no longer keeps its own copy of the money maths: every
  // figure comes from the shared engine (getProjection / getRetirementNumbers),
  // so the phone and the computer always show the same numbers.
  invAssets(){return (this.data.externalAssets||[]).filter(a=>(a.assetType||'investment')==='investment');}
  penAssets(){return (this.data.externalAssets||[]).filter(a=>a.assetType==='pension');}
  nestEgg(ytr){ytr=ytr!==undefined?ytr:this.data.retirementAge-this.data.currentAge;try{const p=getProjection();if(p.length){const r=p[Math.max(0,Math.min(ytr,p.length-1))];return this.n(r.total,0);}}catch(_){}return 0;}
  neNominal(){try{const f=this.fe();if(f)return this.n(f.projection.totalNominal(),0);}catch(_){} return this.nestEgg();}
  neReal(){const nu=this.nums();if(nu)return this.n(nu.nestEgg,0);return this.realVal(this.nestEgg(),this.data.retirementAge-this.data.currentAge);}
  realVal(n,y){try{if(typeof _inflFactor==='function')return n/(_inflFactor(y)||1);}catch(_){}return n/Math.pow(1+(this.data.inflationRate||0)/100,y);}
  lensNe(){return this.data.retLens==='today'?this.neReal():this.neNominal();}
  // Pension = Σ monthlyPayout across pension-type assets — the SAME model
  // desktop uses (pensions live in externalAssets with assetType 'pension').
  pension(){try{if(typeof getAllPensionIncome==='function')return this.n(getAllPensionIncome(),0);}catch(_){} return this.penAssets().reduce((s,p)=>s+this.n(p.monthlyPayout,0),0);}
  // Monthly retirement income — desktop's headline (sustainable draw after
  // tax + pension after tax, from the drawdown simulation), NOT a 4% rule.
  retIncome(){const nu=this.nums();if(nu)return this.n(nu.totalRetirementIncome,0);return this.draw(this.nestEgg())+this.pension();}
  // Gross (before withdrawal + pension tax) vs net (after tax) monthly income.
  grossRet(){const nu=this.nums();if(nu)return this.n(nu.grossRetirementIncome,0);return this.retIncome();}
  portfolioDraw(){const nu=this.nums();if(nu)return this.n(nu.sustainableAfterTax,0);return this.draw(this.nestEgg());}
  penAvgMonthly(){const nu=this.nums();return nu?this.n(nu.pensionAvgMonthly,0):this.pension();}
  // 12-month aggregates + fun-fund capacity/balance — the SAME engine
  // getters that power the desktop Dashboard's KPI row.
  inc12(){try{return this.n(this.fe().months.totalIncome12(),0);}catch(_){return this.ti()*12;}}
  exp12(){try{return this.n(this.fe().months.totalExpenses12(),0);}catch(_){return this.te()*12;}}
  sav12(){try{return this.n(this.fe().months.totalSavings12(),0);}catch(_){return this.n(this.data.baseSavings,0)*12;}}
  ffCapacity(){try{return this.n(this.fe().months.funFundTwelveMoTotal(),0);}catch(_){return this.fun()*12;}}
  ffBalance(){try{return this.n(this.fe().funFund.summary().balance,0);}catch(_){return this.ffCapacity();}}
  // Projected value of the in-app monthly savings stream (lens-aware) —
  // the desktop "Savings Projection" row; part of the nest egg but not an
  // externalAsset, so the mobile asset list was under-counting without it.
  savProjValue(){try{const f=this.fe();return this.n(this.data.retLens==='today'?f.projection.savingsReal():f.projection.savingsNominal(),0);}catch(_){try{const p=getProjection();return this.n(p.length?p[p.length-1].appSavings:0,0);}catch(__){return 0;}}}
  savMonthlyAvg(){try{const proj=this.fe().projection.yearly();if(proj&&proj.length)return Math.round(proj.reduce((s,p)=>s+this.n(p.appYearlyContrib,0),0)/(12*proj.length));}catch(_){} return this.n(this.data.baseSavings,0);}
  draw(){const nu=this.nums();return nu?this.n(nu.sustainableAfterTax,0):0;}
  // Net worth — desktop's Dashboard definition: Σ external asset balances.
  // (Property equity remains a Property IQ-tab concept, not part of the
  // headline so both form factors report the same figure.)
  nwTotal(){return (this.data.externalAssets||[]).reduce((s,a)=>s+this.n(a.balance,0),0);}
  // Formatters are the last line of defence: a non-finite value renders as 0,
  // never as "NaN" in the ticker/KPIs.
  // Sign goes before the currency symbol ("−$1,234"), matching desktop fmt/fmtC.
  fmt(v,cur){v=this.n(v,0);cur=cur||this.data.currency;const r=Object.assign({SEK:1},this.data.exchangeRates);const c=v*(this.n(r[cur],1)||1);const sym={SEK:'kr',USD:'$',EUR:'€',KES:'KSh'}[cur]||'kr';if(cur==='SEK')return `${Math.round(c).toLocaleString('sv-SE')} ${sym}`;const a=Math.round(Math.abs(c)),m=(c<0&&a>0)?'−':'';if(cur==='KES')return `${m}${sym} ${a.toLocaleString()}`;return `${m}${sym}${a.toLocaleString()}`;}
  fmtC(v){v=this.n(v,0);const r=Object.assign({SEK:1},this.data.exchangeRates);const cur=this.data.currency;const sym={SEK:'SEK',USD:'$',EUR:'€',KES:'KSh'}[cur]||'SEK';const c=v*(this.n(r[cur],1)||1);const a=Math.abs(c);const n=a>=999.5e3?`${(a/1e6).toFixed(1)}M`:a>=999.5?`${Math.round(a/1e3)}K`:Math.round(a).toLocaleString();const m=(c<0&&n!=='0')?'−':'';return cur==='SEK'?`${m}${n} SEK`:`${m}${sym}${n}`;}
  esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
  addMonths(b,n){return new Date(b.getFullYear(),b.getMonth()+n,1);}
  whenLib(check,cb){if(check()){cb();return;}let n=0;const t=setInterval(()=>{if(check()||n++>200){clearInterval(t);if(check())cb();}},100);}
  // The app's notion of "now" (CY/CM, refreshed on month rollover) so the
  // phone views flip month/year in step with the desktop engine.
  today(){return (typeof CY==='number'&&typeof CM==='number')?new Date(CY,CM,1):new Date();}
  dkey(){const n=this.today();return `${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,'0')}`;}
  expTotal(l){return Object.values(this.EXP[l]).reduce((s,v)=>s+v,0);}

  // ── ui helpers ──
  card(inner,mb){return `<div style="background:var(--bg2);border:1px solid var(--border);border-radius:14px;padding:14px 15px;margin-bottom:${mb===undefined?10:mb}px">${inner}</div>`;}
  ct(t,actions){return `<div style="font-size:10.5px;letter-spacing:.05em;font-weight:600;text-transform:uppercase;color:var(--text2);margin-bottom:12px;display:flex;align-items:center;gap:8px">${t}${actions?`<div style="margin-left:auto;display:flex;gap:6px;align-items:center;text-transform:none;letter-spacing:0">${actions}</div>`:''}</div>`;}
  // Collapsible card. The title row is a tap target (data-act="cardtog") that
  // toggles this.retOpen[key]; cards default to open. When collapsed the body
  // is omitted so only the title is visible. `actions` (e.g. a "+ Add" button)
  // sit to the right and keep their own data-act, so tapping them never toggles
  // the card. Collapse state lives on the instance, surviving paints.
  retCollapse(key,title,actions,body){
    if(!this.retOpen)this.retOpen={};
    const open=this.retOpen[key]!==false;
    const head=`<div style="font-size:10.5px;letter-spacing:.05em;font-weight:600;text-transform:uppercase;color:var(--text2);display:flex;align-items:center;gap:8px${open?';margin-bottom:12px':''}"><div data-act="cardtog" data-id="${key}" role="button" aria-expanded="${open}" style="display:flex;align-items:center;gap:8px;flex:1;min-width:0;cursor:pointer">${title}<span style="margin-left:auto;font-size:11px;color:var(--text3)">${open?'▾':'▸'}</span></div>${actions?`<div style="display:flex;gap:6px;align-items:center;text-transform:none;letter-spacing:0;flex-shrink:0">${actions}</div>`:''}</div>`;
    return this.card(head+(open?body:''));
  }
  ph(tag,title,sub){return `<div style="margin-bottom:16px"><div style="font-size:10px;font-weight:500;letter-spacing:.11em;text-transform:uppercase;color:var(--clay-tx);margin-bottom:5px">${tag}</div><div style="font-family:var(--fs);font-size:25px;font-weight:600;letter-spacing:-.01em;line-height:1.15;margin-bottom:4px">${title}</div>${sub?`<div style="color:var(--text2);font-size:12.5px;line-height:1.45">${sub}</div>`:''}</div>`;}
  kpi(icon,lbl,val,color,sub,mod){const b=mod==='alert'?'border-left:3px solid var(--red)':mod==='pos'?'border-left:3px solid var(--green)':mod==='warn'?'border-left:3px solid var(--amber)':'';return `<div style="background:var(--bg2);border:1px solid var(--border);border-radius:10px;padding:13px 14px;min-height:84px;${b}"><div style="font-size:16px;margin-bottom:4px;line-height:1">${icon}</div><div style="font-size:9px;letter-spacing:.07em;color:var(--text3);text-transform:uppercase;font-weight:600;margin-bottom:4px">${lbl}</div><div style="font-family:var(--fm);font-size:18px;font-weight:700;line-height:1.1;color:${color||'var(--text)'}">${val}</div>${sub?`<div style="font-size:10px;color:var(--text2);margin-top:3px;line-height:1.3">${sub}</div>`:''}</div>`;}
  grid2(a){return `<div style="display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-bottom:10px">${a.join('')}</div>`;}
  banner(tone,html){const dot={sage:'var(--sage-tx)',honey:'var(--honey-tx)',rose:'var(--rose-tx)',info:'var(--info-tx)'}[tone];return `<div style="display:flex;gap:10px;align-items:flex-start;padding:11px 13px;border-radius:12px;border:1px solid var(--${tone}-bd);background:var(--${tone}-bg);font-size:12px;line-height:1.45;margin-bottom:10px;color:var(--text2)"><span style="width:7px;height:7px;border-radius:99px;margin-top:5px;flex-shrink:0;background:${dot}"></span><div style="min-width:0">${html}</div></div>`;}
  chip(tone,txt){return `<span style="display:inline-flex;align-items:center;height:20px;padding:0 9px;border-radius:99px;font-size:10px;font-weight:600;white-space:nowrap;border:1px solid var(--${tone}-bd);background:var(--${tone}-bg);color:var(--${tone}-tx)">${txt}</span>`;}
  btn(label,act,extra,kind){const st=kind==='g'?'background:var(--green);color:var(--bg0);border:none':kind==='add'?'background:transparent;border:1px dashed var(--border2);color:var(--text2);width:100%':'background:var(--bg4);color:var(--text);border:1px solid var(--border2)';return `<button data-act="${act}"${extra||''} style="${st};border-radius:8px;font-size:11px;font-weight:600;padding:6px 11px;cursor:pointer;white-space:nowrap">${label}</button>`;}
  bar(pct,color,h){return `<div style="height:${h||6}px;background:var(--bg3);border-radius:4px;overflow:hidden;margin:5px 0"><div style="height:100%;width:${Math.max(0,Math.min(100,pct))}%;background:${color};border-radius:4px;animation:hzbar .6s ease"></div></div>`;}
  row(l,v,c,bold){return `<div style="display:flex;justify-content:space-between;align-items:center;padding:7px 0;border-bottom:1px solid var(--border);font-size:13px${bold?';font-weight:700':''}"><span style="color:${bold?'var(--text)':'var(--text2)'}">${l}</span><span style="font-family:var(--fm);font-weight:600;color:${c}">${v}</span></div>`;}
  srow(l,ctrl,last){return `<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 0;${last?'':'border-bottom:1px solid var(--border)'}"><span style="font-size:12.5px;color:var(--text)">${l}</span><div>${ctrl}</div></div>`;}
  inpS(w){return `width:${w}px;background:var(--bg3);border:1px solid var(--border);border-radius:6px;padding:6px 9px;color:var(--text);font-family:var(--fm);font-size:12px;text-align:right`;}
  seg(model,opts){const cur=this.data[model];return `<div style="display:inline-flex;gap:2px;background:var(--bg0);border:1px solid var(--border);border-radius:7px;padding:2px">${opts.map(o=>`<button data-act="seg" data-model="${model}" data-v="${o[0]}" style="border:none;border-radius:5px;padding:5px 9px;font-family:var(--fm);font-size:10px;font-weight:600;cursor:pointer;background:${cur===o[0]?'var(--green)':'transparent'};color:${cur===o[0]?'var(--bg0)':'var(--text2)'}">${o[1]}</button>`).join('')}</div>`;}

  // ── paint ──
  go(tab){this.data.tab=tab;this.closeOverlay();if(typeof state!=='undefined'){state.activePanel=this.panelFromTab(tab);
    // Persist the active tab so a refresh restores the page the user was on
    // (mount() reads state.activePanel). Guarded so save()'s state:changed
    // emit doesn't bounce back into our own hydrate/repaint listener.
    if(typeof save==='function'){this._persisting=true;try{save();}catch(_){}finally{this._persisting=false;}}}
    this.paint();this.body.scrollTop=0;}
  toast(m){const t=document.getElementById('hzToast');if(!t)return;t.textContent=hzSv(m);t.classList.add('show');clearTimeout(this._tt);this._tt=setTimeout(()=>t.classList.remove('show'),2400);}
  syncThemeBtn(){const b=document.getElementById('hzTheme');if(b)b.textContent=this.data.theme==='dark'?'☀':'☾';}
  toggleTheme(){if(typeof toggleTheme==='function'){toggleTheme();}this.data.theme=(typeof state!=='undefined'&&state.darkMode===false)?'light':'dark';this.syncThemeBtn();this.paint();}
  setFab(){const fab=document.getElementById('hzFab');if(fab)fab.classList.toggle('hz-hidden',this.data.tab==='settings');}

  paint(silent){
    // Property IQ tab was removed on mobile — normalise any stale/desktop
    // pointer to it (state.activePanel can be 'propiq' from desktop) to Dashboard.
    if(this.data.tab==='property'||this.data.tab==='propiq')this.data.tab='dashboard';
    const t=this.data.tab;
    // Re-paints of the tab already on screen (a tap on a month, a toggle,
    // a saved edit) keep the scroll position and skip the fade-in — only a
    // real tab switch animates and starts at the top. Previously every tap
    // replayed the entrance animation and jumped back to the top.
    if(this._paintedTab===t)silent=true;
    this._paintedTab=t;
    const prevScroll=silent?this.body.scrollTop:0;
    this.nav.querySelectorAll('[data-nav]').forEach(b=>{const map={dashboard:'dashboard',lifewall:'lifewall',spend:'spend',retirement:'retirement'};const on=(b.dataset.nav===map[t])||(b.dataset.nav==='__more'&&!map[t]);b.classList.toggle('active',on);});
    let h='';
    if(t==='dashboard')h=this.vDash();
    else if(t==='spend')h=this.vSpend();
    else if(t==='forecast')h=this.vForecast();
    else if(t==='retirement')h=this.vRetire();
    else if(t==='funfund')h=this.vFun();
    else if(t==='retireanywhere')h=this.vAnywhere();
    else if(t==='lifewall')h=this.vLifeWall();
    else if(t==='journal')h=this.vJournal();
    else if(t==='vault')h=this.vVault();
    else if(t==='settings')h=this.vSettings();
    else h=this.vDash();
    this.body.innerHTML=`<div class="hz-body-inner${silent?' no-anim':''}">${h}</div>`;
    hzSvDom(this.body);
    this.nav.querySelectorAll('.hz-nav-lbl').forEach(l=>{if(!l.dataset.en)l.dataset.en=l.textContent;l.textContent=hzSv(l.dataset.en);});
    if(silent)this.body.scrollTop=prevScroll;
    this.setFab();
    if(t==='dashboard')this.chartDash();
    if(t==='spend')this.chartSpend();
    if(t==='forecast')this.chartForecast();
    if(t==='retirement')this.chartNest();
    if(t==='funfund'){this.chartFFBal();this.initVacMap();}
    if(t==='retireanywhere')this.initRetMap();
  }


  // ══════ DASHBOARD ══════
  vDash(){
    const nu=this.nums();const ytr=this.data.retirementAge-this.data.currentAge;
    const ti=this.ti(),te=this.te(),disp=ti-te,fun=this.fun();
    const cmn=this.cm();const sav=cmn?this.n(cmn.savings,0):this.n(this.data.baseSavings,0);
    const ne=this.lensNe();const dr=this.retIncome();const nw=this.nwTotal();
    const homeBase=this.data.homeBase||'—';
    let h=this.ph('OVERVIEW','Where you stand today',`Live position · <span style="color:var(--amber)">${this.MN[this.today().getMonth()]} ${this.today().getFullYear()}</span> · ${this.esc(homeBase)}`);
    // KPI grid — the SAME eight tiles as desktop (12-month cash-flow
    // aggregates + retirement headline), from the same engine getters.
    const inc12=this.inc12(),exp12=this.exp12(),sav12=this.sav12();
    const ffCap=this.ffCapacity(),ffBal=this.ffBalance();
    const streams=(this.data.income||[]).length;
    const isNom=this.data.retLens==='nominal';
    const nestPrimary=isNom?this.neNominal():this.neReal();const nestOther=isNom?this.neReal():this.neNominal();
    const retInc=this.retIncome();const subPort=this.portfolioDraw();const subPen=this.penAvgMonthly();
    const nu2=this.nums();const covPct=nu2?Math.round(this.n(nu2.coveragePct,0)):Math.min(100,Math.round((retInc/(nu2?this.n(nu2.totalExp,1):1))*100));
    const vClass=nu2?nu2.verdictClass:'ontarget';const vCol=vClass==='overfunded'?'var(--green)':vClass==='underfunded'?'var(--red)':'var(--amber)';
    h+=this.grid2([
      this.kpi('💰','Net Income · 12mo',this.fmt(inc12),'var(--green)',`${this.fmt(inc12/12)}/mo · ${streams} streams`),
      this.kpi('📤','Expenses · 12mo',this.fmt(exp12),'var(--red)',`${this.fmt(exp12/12)}/mo · ${inc12>0?Math.round(exp12/inc12*100):0}% of income`),
      this.kpi('🏦','Savings · 12mo',this.fmt(sav12),'var(--amber)',`${this.fmt(sav12/12)}/mo · ${inc12>0?Math.round(sav12/inc12*100):0}% rate`),
      this.kpi('✦','Fun Fund · 12mo',this.fmt(ffBal),ffBal>=0?'var(--cyan)':'var(--red)',`balance · ${this.fmt(ffCap)} capacity`),
      this.kpi('◈',isNom?'Nest Egg · Nominal':"Nest Egg · Today's",this.fmtC(nestPrimary),'var(--violet)',`Age ${this.data.retirementAge} · ${isNom?'real':'nominal'} ${this.fmtC(nestOther)}`),
      this.kpi('💵',isNom?'Retire Income · Nom':"Retire Income · Today's",this.fmtC(retInc),'var(--green)',`Draw ${this.fmtC(subPort)} + pension ${this.fmtC(subPen)}`),
      this.kpi('⏱','Years to Retire',ytr+'Y','var(--amber)',`Age ${this.data.currentAge} → ${this.data.retirementAge}`),
      this.kpi('✅','Retire Status',`<span style="color:${vCol}">${nu2?nu2.verdict:'On Target'}</span>`,vCol,`${covPct}% funded · ${this.fmtC(subPort)}/mo`)
    ]);
    const pe=ti?te/ti*100:0,ps=ti?sav/ti*100:0,pf=ti?fun/ti*100:0;
    h+=this.card(this.ct('⇄ Cash Flow This Month')+`<div style="height:8px;background:var(--bg3);border-radius:4px;display:flex;overflow:hidden"><div style="width:${pe}%;background:var(--red);opacity:.75"></div><div style="width:${ps}%;background:var(--amber);opacity:.85"></div><div style="width:${pf}%;background:var(--green)"></div></div><div style="display:flex;gap:14px;margin-top:7px;font-size:10px;color:var(--text3);font-family:var(--fm)"><span style="color:var(--red)">■ Expenses ${pe.toFixed(0)}%</span><span style="color:var(--amber)">■ Savings ${ps.toFixed(0)}%</span><span style="color:var(--green)">■ Fun ${pf.toFixed(0)}%</span></div>`);
    h+=this.card(this.ct('📊 Net Cash Flow · 12-Month')+`<div style="height:158px"><canvas id="hzDashChart"></canvas></div>`);
    // Full AI analysis — runs the SAME desktop report generator; result is
    // cached in state.dashboardReport and syncs across devices.
    h+=this.aiReportCard();
    h+=`<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;padding-top:12px;border-top:1px dashed var(--border)"><span style="font-family:var(--fm);font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--text3);width:100%">Jump to</span>${[['spend','🏦','Spend'],['forecast','▦','Budget'],['retirement','🌅','Retirement']].map(r=>`<button data-act="nav" data-t="${r[0]}" style="display:inline-flex;align-items:center;gap:7px;background:var(--bg2);border:1px solid var(--border);border-radius:9px;padding:8px 11px;color:var(--text2);font-size:12px;cursor:pointer"><span>${r[1]}</span>${r[2]}<span style="color:var(--text3);margin-left:2px">↗</span></button>`).join('')}</div>`;
    return h;
  }
  // Dashboard AI analysis card — mirrors desktop's "Run full analysis".
  aiReportCard(){
    const r=(typeof state!=='undefined')?state.dashboardReport:null;
    const running=(typeof _dashReportRunning!=='undefined')&&_dashReportRunning;
    const err=(typeof state!=='undefined')?state.dashboardReportError:null;
    let inner=`<div style="display:flex;align-items:center;gap:7px;font-size:9px;font-weight:700;letter-spacing:.1em;color:var(--cyan);margin-bottom:10px"><span style="width:6px;height:6px;border-radius:50%;background:var(--green);${running?'animation:hzpulse 1.5s infinite':''}"></span>HORIZON AI · FULL ANALYSIS${r&&r.generatedAt?`<span style="margin-left:auto;font-weight:500;letter-spacing:0;color:var(--text3);text-transform:none">${this.esc(this.fmtWhenShort(r.generatedAt))}</span>`:''}</div>`;
    if(running){inner+=`<div style="display:flex;align-items:center;gap:9px;color:var(--text2);font-size:12.5px;padding:6px 0"><span class="hz-spin" style="width:15px;height:15px;border:2px solid var(--border2);border-top-color:var(--green);border-radius:50%;display:inline-block;animation:hzspin .8s linear infinite"></span>Analysing your finances…</div>`;}
    else if(r&&r.sections){
      inner+=this.reportSections(r.sections);
      inner+=`<div style="display:flex;gap:8px;margin-top:12px">${this.btn('↻ Re-run analysis','dashrun','','o')}${this.btn('🗄 Save to Vault','dashvault','','o')}</div>`;
    } else {
      inner+=`<div style="font-size:12.5px;line-height:1.6;color:var(--text2);margin-bottom:12px">Generate a full executive brief of your finances — position, what's working, concerns, and concrete actions for this month.</div>`;
      if(err)inner+=`<div style="font-size:11.5px;color:var(--red);margin-bottom:10px;line-height:1.5">⚠ ${this.esc(err)}</div>`;
      inner+=this.btn('✦ Run full analysis','dashrun','','g');
    }
    return `<div style="background:linear-gradient(135deg,var(--bg2),var(--info-bg));border:1px solid var(--border2);border-radius:14px;padding:14px;margin-bottom:10px;position:relative;overflow:hidden"><div style="position:absolute;top:0;left:0;right:0;height:2px;background:linear-gradient(90deg,var(--green),var(--cyan))"></div>${inner}</div>`;
  }
  reportSections(sections){
    const SEC=[['position','📍','Current position'],['good','✅','What is going well'],['concern','⚠️','Areas of concern'],['recs','🧭','Recommendations']];
    return SEC.map(s=>{const body=(sections&&sections[s[0]])||'';if(!body)return '';let md='';try{md=(typeof _renderAISectionBody==='function')?_renderAISectionBody(body):this.esc(body);}catch(_){md=this.esc(body);}return `<div style="background:var(--bg2);border:1px solid var(--border);border-radius:10px;padding:12px;margin-bottom:8px"><div style="font-size:11px;font-weight:700;color:var(--text);margin-bottom:8px">${s[1]} ${s[2]}</div><div class="md hz-md" style="font-size:12.5px;line-height:1.6;color:var(--text2)">${md}</div></div>`;}).join('');
  }
  fmtWhenShort(ts){try{const d=new Date(ts);return d.toLocaleDateString(undefined,{month:'short',day:'numeric'})+' '+d.toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'});}catch(_){return '';}}
  hasAIKey(){return !!(typeof state!=='undefined'&&state.aiKeys&&state.aiKeys.claude);}
  async runReport(fn,toastMsg){
    if(!this.hasAIKey()){this.toast('Add your Claude API key in Settings');this.go('settings');setTimeout(()=>{const el=document.getElementById('hz-ai-key');if(el)el.focus();},400);return;}
    if(typeof window[fn]!=='function'){this.toast('Analysis unavailable here');return;}
    try{const p=window[fn]();this.paint();await p;this.hydrate();this.paint();if(toastMsg)this.toast(toastMsg);}
    catch(e){this.hydrate();this.paint();this.toast('Analysis failed');}
  }

  // ══════ SPEND INSIGHTS ══════
  // Computed from the SAME engine as desktop (_siMetrics over
  // state.transactions), so both form factors always tell one story:
  // credit-card payments/refunds are classified identically, categories
  // come from the upload, and there is no invented demo data — an empty
  // state explains where the data comes from instead.
  spendMetrics(){ try{ if(typeof _siMetrics==='function') return _siMetrics(); }catch(_){} return null; }
  vSpend(){
    const M=this.spendMetrics();
    const has=!!(M&&M.count>0);
    if(!has){
      let h=this.ph('PERSONAL FINANCES','Where your money goes','Bank transactions, grouped and analysed.');
      h+=this.banner('info',`<b>No bank data on this account yet.</b> Upload your bank's CSV/Excel export in <b>Spend Insights on desktop</b> — it syncs here automatically. Or load sample data to explore.`);
      h+=this.card(this.ct('🏦 Get started')+`<div style="font-size:12.5px;color:var(--text2);line-height:1.6;margin-bottom:12px">Most banks offer <b>“Export as CSV”</b> under Statements or Transactions. Horizon reads it privately in your browser and syncs the result to every signed-in device.</div><div style="display:flex;gap:8px;flex-wrap:wrap">${this.btn('🏦 Connect bank','bank','','o')}${this.btn('📊 Load demo data','demo','','g')}</div>`);
      return h;
    }
    const credit=M.accountType==='credit';
    const range=(typeof _siRangeLabel==='function')?_siRangeLabel(M):'';
    const lastYm=M.months[M.months.length-1]||'';
    const mm=M.byMonth[lastYm]||{spend:0,income:0,payments:0};
    const lastLbl=lastYm?this.MN[(+lastYm.slice(5))-1]+' '+lastYm.slice(0,4):'—';
    // Average daily spend over the actual span of the data.
    const dates=M.txs.map(t=>String(t.date||'')).filter(d=>/^\d{4}-\d{2}-\d{2}/.test(d)).sort();
    const span=dates.length>1?Math.max(1,Math.round((new Date(dates[dates.length-1])-new Date(dates[0]))/864e5)+1):30;
    const top=M.cats[0]||['—',0];
    let h=this.ph('PERSONAL FINANCES','Where your money goes',`${M.count} transactions · <span style="color:var(--amber)">${this.esc(range)}</span>${credit?' · credit card':''}`);
    h+=this.grid2([
      this.kpi('💳','Total Spend',this.fmt(M.spend),'var(--red)',credit?'Purchases − refunds':'All debits'),
      this.kpi('📅',lastLbl,this.fmt(mm.spend),'var(--amber)','Latest month'),
      this.kpi('🏆','Top Category',this.esc(top[0]),'var(--violet)',this.fmt(top[1])),
      this.kpi('🧾','Avg / day',this.fmt(Math.round(M.spend/span)),'var(--cyan)',`Over ${span} days`)
    ]);
    h+=this.card(this.ct(credit?'⇄ Card Flow':'⇄ Money Flow')+`<div style="display:flex;gap:12px;flex-wrap:wrap;font-family:var(--fm);font-size:11.5px"><span>${credit?'Purchases':'Out'} <strong style="color:var(--red)">${this.fmt(M.spend)}</strong></span><span>${credit?'Payments':'In'} <strong style="color:var(--green)">${this.fmt(credit?M.payments:M.income)}</strong></span>${credit?`<span>Refunds <strong style="color:var(--cyan)">${this.fmt(M.refunds)}</strong></span>`:`<span>Net <strong style="color:${M.net>=0?'var(--green)':'var(--red)'}">${this.fmt(M.net)}</strong></span>`}</div>`);
    const maxc=M.cats.length?M.cats[0][1]:1;
    h+=this.card(this.ct('▦ Spending by Category')+M.cats.map(([c,v])=>`<div style="margin-bottom:11px"><div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:2px"><span style="color:var(--text)">${this.esc(c)}</span><span style="font-family:var(--fm);color:var(--text2)">${this.fmt(v)} <span style="color:var(--text3);font-size:10px">${M.spend?Math.round(v/M.spend*100):0}%</span></span></div>${this.bar(v/maxc*100,'var(--violet)',6)}</div>`).join(''));
    const recent=M.txs.slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))).slice(0,14);
    h+=this.card(this.ct('🧾 Recent Transactions')+recent.map(t=>{const amt=this.n(t.amount,0);const neg=amt<0;const cat=t.category||'Other';return `<div style="display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid var(--border)"><div style="width:34px;height:34px;border-radius:9px;background:var(--bg3);display:flex;align-items:center;justify-content:center;font-size:15px;flex-shrink:0">${this.catIcon(cat)}</div><div style="flex:1;min-width:0"><div style="font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${this.esc(t.name||cat)}</div><div style="font-size:10.5px;color:var(--text3);font-family:var(--fm)">${this.txDate(t.date)} · ${this.esc(cat)}</div></div><div style="font-family:var(--fm);font-size:13px;font-weight:600;color:${neg?'var(--text)':'var(--green)'}">${neg?'−':'+'}${this.fmt(Math.abs(amt))}</div></div>`;}).join('')+`<div style="font-size:10.5px;color:var(--text3);text-align:center;margin-top:10px">Showing ${recent.length} of ${M.count} · upload more in Spend Insights on desktop</div>`);
    h+=this.card(this.ct('🍩 Category Split')+`<div style="height:180px"><canvas id="hzSpendChart"></canvas></div>`);
    h+=this.spendReportCard();
    return h;
  }
  // Spend AI summary — runs the SAME desktop siGenerateSummary; the parsed
  // verdict/concerns/insights/actions cache in state.spendInsights and sync.
  spendReportCard(){
    const si=(typeof state!=='undefined')?state.spendInsights:null;
    const running=(typeof _siRunning!=='undefined')&&_siRunning;
    const err=(typeof _siError!=='undefined')?_siError:null;
    let inner=`<div style="display:flex;align-items:center;gap:7px;font-size:9px;font-weight:700;letter-spacing:.1em;color:var(--cyan);margin-bottom:10px"><span style="width:6px;height:6px;border-radius:50%;background:var(--green);${running?'animation:hzpulse 1.5s infinite':''}"></span>HORIZON AI · SPEND ANALYSIS${si&&si.generatedAt?`<span style="margin-left:auto;font-weight:500;letter-spacing:0;color:var(--text3);text-transform:none">${this.esc(this.fmtWhenShort(si.generatedAt))}</span>`:''}</div>`;
    if(running){inner+=`<div style="display:flex;align-items:center;gap:9px;color:var(--text2);font-size:12.5px;padding:6px 0"><span class="hz-spin" style="width:15px;height:15px;border:2px solid var(--border2);border-top-color:var(--green);border-radius:50%;display:inline-block;animation:hzspin .8s linear infinite"></span>Reading your transactions…</div>`;}
    else if(si&&si.data&&!si.data.parseError){inner+=this.spendInsightBody(si);inner+=`<div style="display:flex;gap:8px;margin-top:12px">${this.btn('↻ Re-analyse','spendrun','','o')}${this.btn('🗄 Save to Vault','spendvault','','o')}</div>`;}
    else {inner+=`<div style="font-size:12.5px;line-height:1.6;color:var(--text2);margin-bottom:12px">Let Horizon AI read your transactions — a verdict, the top concerns, patterns worth knowing, and what to do this month.</div>`;if(err)inner+=`<div style="font-size:11.5px;color:var(--red);margin-bottom:10px;line-height:1.5">⚠ ${this.esc(err)}</div>`;inner+=this.btn('✦ Generate summary','spendrun','','g');}
    return `<div style="background:linear-gradient(135deg,var(--bg2),var(--info-bg));border:1px solid var(--border2);border-radius:14px;padding:14px;margin-bottom:10px;position:relative;overflow:hidden"><div style="position:absolute;top:0;left:0;right:0;height:2px;background:linear-gradient(90deg,var(--green),var(--cyan))"></div>${inner}</div>`;
  }
  spendInsightBody(si){
    const d=si.data;const tone={healthy:'sage',watch:'honey',concern:'rose'};let h='';
    if(d.verdict)h+=`<div style="margin-bottom:10px">${this.chip(tone[d.verdict.tone]||'info',({healthy:'On track',watch:'Watch',concern:'Needs attention'})[d.verdict.tone]||'Summary')}<div style="font-size:13px;color:var(--text);line-height:1.5;margin-top:8px">${this.esc(d.verdict.headline)}</div></div>`;
    if(d.concerns&&d.concerns.length){h+=`<div style="font-size:10.5px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:.05em;margin:12px 0 6px">Top concerns</div>`+d.concerns.slice(0,4).map(c=>`<div style="display:flex;gap:8px;padding:7px 0;border-bottom:1px solid var(--border)"><span style="width:6px;height:6px;border-radius:50%;margin-top:5px;flex-shrink:0;background:${c.severity==='high'?'var(--red)':c.severity==='med'?'var(--amber)':'var(--text3)'}"></span><div style="min-width:0"><div style="font-size:12.5px;font-weight:600;color:var(--text)">${this.esc(c.title)}</div><div style="font-size:11.5px;color:var(--text2);line-height:1.5">${this.esc(c.detail)}</div></div></div>`).join('');}
    if(d.actions&&d.actions.length){h+=`<div style="font-size:10.5px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:.05em;margin:12px 0 6px">Do this month</div>`+d.actions.slice(0,5).map((a,i)=>`<div style="display:flex;gap:9px;padding:6px 0"><span style="width:18px;height:18px;border-radius:50%;background:var(--green);color:var(--bg0);font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center;flex-shrink:0">${i+1}</span><div style="font-size:12.5px;color:var(--text);line-height:1.5">${this.esc(a.text)}</div></div>`).join('');}
    return h;
  }
  txDate(d){const s=String(d||'');const m=s.match(/^(\d{4})-(\d{2})-(\d{2})/);return m?`${this.MN[(+m[2])-1]} ${m[3]}`:s;}
  catIcon(c){const k=(c||'').toLowerCase();if(/groc/.test(k))return'🛒';if(/rent|mortgage|hous/.test(k))return'🏠';if(/transport|travel|fuel/.test(k))return'🚇';if(/din|drink|restaur|coffee/.test(k))return'🍽';if(/shop|cloth/.test(k))return'🛍';if(/subscri|stream/.test(k))return'📺';if(/util|electric|water/.test(k))return'💡';if(/health|pharma|medic/.test(k))return'💊';if(/insur/.test(k))return'🛡';if(/entertain|fun/.test(k))return'🎭';if(/clean/.test(k))return'🧹';return'💳';}

  // ══════ FORECAST & REVIEW ══════
  vForecast(){
    // Months, items, overrides and paid flags all come from the SAME
    // structures desktop's Forecast & Review uses (FE.months over
    // state.monthlyOverrides + state.paidFlags), so an override created on
    // either device is what the other one shows.
    const list=this.m12();
    const keys=list.length?list.map(m=>m.key):Array.from({length:12},(_,i)=>{const d=this.addMonths(this.today(),i);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;});
    if(!keys.includes(this.data.selectedMonth))this.data.selectedMonth=keys[0];
    const sm=this.data.selectedMonth;
    const ovMap=(typeof state!=='undefined'&&state.monthlyOverrides)||{};
    let pills='';
    keys.forEach((k,i)=>{const cur=i===0,sel=k===sm,ov=!!ovMap[k];const mo=+k.slice(5,7);pills+=`<div data-act="month" data-k="${k}" style="flex-shrink:0;background:${sel?'var(--green)':'var(--bg2)'};color:${sel?'var(--bg0)':cur?'var(--amber)':'var(--text2)'};border:1px solid ${sel?'var(--green)':ov?'var(--violet)':cur?'var(--amber)':'var(--border)'};${ov&&!sel?'border-style:dashed;':''}border-radius:5px;padding:6px 11px;font-size:11px;font-weight:${sel?'700':'500'};cursor:pointer;white-space:nowrap;font-family:var(--fm)">${this.MN[mo-1]} '${k.slice(2,4)}</div>`;});
    const mv=this.monView(sm);const[yr,mo]=sm.split('-');
    let h=this.ph('PERSONAL FINANCES','Plan the month ahead','Edit the baseline or override any single month.');
    h+=`<div class="hz-x" style="display:flex;gap:5px;overflow-x:auto;margin:0 -15px 12px;padding:0 15px 4px">${pills}</div>`;
    h+=`<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px"><span style="font-family:var(--fm);font-size:12px;color:var(--amber)">${this.MN[+mo-1]} ${yr}</span>${mv.ov?`${this.chip('plum','OVERRIDE')} ${this.btn('✕ Clear','clearov','','o')}`:this.chip('info','BASELINE')}<span style="margin-left:auto;font-size:11px;color:var(--text3);white-space:nowrap">Net <strong style="color:${mv.net>=0?'var(--green)':'var(--red)'}">${this.fmt(mv.net)}</strong></span></div>`;
    const pe=mv.ti?mv.te/mv.ti*100:0,ps=mv.ti?mv.savings/mv.ti*100:0,pf=mv.ti?mv.fun/mv.ti*100:0;
    h+=this.card(this.ct('Flow')+`<div style="height:8px;background:var(--bg3);border-radius:4px;display:flex;overflow:hidden"><div style="width:${pe}%;background:var(--red);opacity:.75"></div><div style="width:${ps}%;background:var(--amber);opacity:.85"></div><div style="width:${pf}%;background:var(--green)"></div></div><div style="display:flex;justify-content:space-between;margin-top:8px;font-size:11px"><span style="color:var(--text2)">In ${this.fmt(mv.ti)}</span><span style="color:var(--text2)">Out ${this.fmt(mv.te)}</span></div>`);
    h+=this.card(this.ct('💰 Income',this.btn('+ Add','addline',' data-t="income"','o'))+(mv.incomeItems.map(it=>this.mline('income',it,sm)).join('')||`<div style="color:var(--text3);font-size:12px">No income lines.</div>`));
    h+=this.card(this.ct('📤 Expenses',this.btn('+ Add','addline',' data-t="expense"','o'))+(mv.expenseItems.map(it=>this.mline('expense',it,sm)).join('')||`<div style="color:var(--text3);font-size:12px">No expense lines.</div>`));
    h+=this.card(this.ct('🏦 Savings Allocation')+`<label style="display:block;font-size:11px;color:var(--text2);margin-bottom:5px">Monthly savings (${this.data.currency})</label><input type="number" data-model="savings" value="${Math.round(this.n(mv.savings,0)*this.crate())}" style="width:100%;background:var(--bg3);border:1px solid var(--border);border-radius:6px;padding:9px 11px;color:var(--text);font-family:var(--fm);font-size:14px;margin-bottom:10px">${this.row('Fun Fund (auto)',this.fmt(mv.fun)+' /mo','var(--amber)',true)}`);
    h+=this.card(this.ct('📈 12-Month Forecast')+`<div style="height:170px"><canvas id="hzForecastChart"></canvas></div>`);
    return h;
  }
  // Month line row. Synthetic rows (carry-forward rollovers, Fun Fund trip
  // expenses) are rendered locked — they are derived by the engine, exactly
  // as on desktop. Paid ticks live in state.paidFlags[monthKey][itemId].
  mline(type,it,key){
    if(it.carryForward)return `<div style="display:flex;align-items:center;gap:8px;padding:8px 10px;margin-bottom:8px;background:var(--plum-bg);border:1px dashed var(--violet);border-radius:6px;font-family:var(--fm);font-size:11px;color:var(--text2)"><span style="color:var(--violet);font-weight:700">↻</span><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis">${this.esc(it.name||'Carry-forward')}</span><span style="color:var(--violet);font-weight:700">${this.fmt(this.n(it.amount,0))}</span></div>`;
    if(it.fromTrip)return `<div style="display:flex;align-items:center;gap:8px;padding:8px 10px;margin-bottom:8px;background:var(--honey-bg);border:1px dashed var(--honey-bd);border-radius:6px;font-family:var(--fm);font-size:11px;color:var(--text2)"><span>✈</span><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis">${this.esc(it.name||'Trip')}</span><span style="color:var(--honey-tx);font-weight:700">${this.fmt(this.n(it.amount,0))}</span></div>`;
    const paid=this.isPaid(key,it.id);
    // Editable amounts are stored in base (SEK) but must render + accept input
    // in the user's display currency — same conversion the Retire tab uses.
    const _crate=this.crate();const _csym=(typeof sym==='function')?sym():'kr';
    return `<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;${paid?'opacity:.45':''}"><input type="checkbox" class="hz-chk" ${paid?'checked':''} data-act="togpaid" data-t="${type}" data-id="${it.id}"><input value="${this.esc(it.name)}" data-model="mname:${type}:${it.id}" style="flex:1;min-width:0;background:var(--bg3);border:1px solid var(--border);border-radius:6px;padding:8px 9px;color:var(--text);font-size:12.5px${paid?';text-decoration:line-through':''}"><div style="display:flex;align-items:center;background:var(--bg3);border:1px solid var(--border);border-radius:6px;padding:0 9px"><span style="color:var(--text3);font-size:9px;font-family:var(--fm)">${_csym}</span><input type="number" value="${Math.round(this.n(it.amount,0)*_crate)}" data-model="mamt:${type}:${it.id}" style="width:70px;background:transparent;border:none;color:var(--text);font-family:var(--fm);font-size:12.5px;padding:8px 0;text-align:right"></div><button data-act="rmline" data-t="${type}" data-id="${it.id}" style="background:none;border:none;color:var(--red);font-size:17px;cursor:pointer;opacity:.5;padding:2px 3px">×</button></div>`;
  }

  // ══════ RETIREMENT PLAN ══════
  // Every figure reads FE.retirement.numbers() — the same drawdown
  // simulation, verdict, pension model and per-asset taxes desktop shows.
  vRetire(){
    const ytr=this.data.retirementAge-this.data.currentAge;
    const nu=this.nums();
    const need=nu?this.n(nu.totalExp,0):(this.data.retNeed>0?this.data.retNeed:this.expTotal('mid'));
    const dr=this.retIncome();const gap=nu?this.n(nu.gap,0):(dr-need);
    // Lens-aware display scaler — mirrors the desktop retirement page's sR():
    // returns real (today's money) under the Today lens and inflated nominal
    // future kr under Nominal. retLens is kept in sync with the global
    // displayMode, so every figure here now matches desktop figure-for-figure
    // in BOTH lenses (previously only the nest egg was lens-aware, so the card
    // disagreed with desktop under Nominal). All figures below start in real.
    const sc=(v)=>{const f=this.fe();return (f&&f.display&&f.display.scaleReal)?Math.round(f.display.scaleReal(this.n(v,0))):this.n(v,0);};
    const neRealVal=nu?this.n(nu.nestEgg,0):this.neReal();
    // Effective withdrawal tax rate from the plan (matches desktop's
    // Math.round(nums.taxRate*100)), not the stored flat withdrawTaxRate.
    const taxPctDisp=Math.round(nu?nu.taxRate*100:this.n(this.data.withdrawTaxRate,0));
    const vMap={overfunded:'var(--green)',ontarget:'var(--amber)',underfunded:'var(--red)'};
    const vColor=nu?(vMap[nu.verdictClass]||'var(--amber)'):(gap>=0?'var(--green)':'var(--red)');
    const vText=nu?nu.verdict:(gap>=0?'On Target':'Underfunded');
    const vIcon=nu?nu.verdictIcon:(gap>=0?'🎯':'❌');
    const runout=nu?nu.runoutAge:null;
    const covPct=nu?Math.round(this.n(nu.coveragePct,0)):Math.min(100,Math.round(need?dr/need*100:100));
    let h=this.ph('PERSONAL FINANCES','Are you on track?',`Projected to age ${this.data.retirementAge}, sustained to ${this.data.lifeExp}.`);
    // Verdict flag beside the lens toggle — the plan's live status in its
    // native colour (green = Well/Fully Funded, amber = Borderline/At Risk,
    // red = Underfunded), driven by the same nums.verdictClass the desktop uses.
    const vBg={overfunded:'rgba(0,232,160,.14)',ontarget:'rgba(245,166,35,.14)',underfunded:'rgba(255,77,109,.14)'}[nu?nu.verdictClass:'ontarget']||'rgba(245,166,35,.14)';
    const verdictFlag=nu?`<span title="Retirement plan status" style="display:inline-flex;align-items:center;gap:5px;padding:6px 11px;border-radius:8px;font-family:var(--fm);font-size:10.5px;font-weight:700;letter-spacing:.03em;text-transform:uppercase;border:1px solid ${vColor};background:${vBg};color:${vColor}">${vIcon} ${this.esc(vText)}</span>`:'';
    h+=`<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px"><div style="display:inline-flex;gap:2px;background:var(--bg0);border:1px solid var(--border);border-radius:7px;padding:3px">${[['today','Today'],['nominal','Nominal']].map(m=>`<button data-act="lens" data-l="${m[0]}" style="border:none;border-radius:5px;padding:5px 11px;font-family:var(--fm);font-size:10px;font-weight:600;cursor:pointer;background:${this.data.retLens===m[0]?'var(--green)':'transparent'};color:${this.data.retLens===m[0]?'var(--bg0)':'var(--text2)'}">${m[1]}</button>`).join('')}</div>${verdictFlag}</div>`;
    // Verdict card removed: its Nest egg / Net income / Monthly need / Headroom
    // tiles were the mobile counterpart of the desktop sustainability strip we
    // dropped. Net income is preserved as a tile in the Income Requirements
    // card below.
    const penMo=nu?this.n(nu.pensionAvgMonthly,0):this.pension();
    // ── Income Requirements — mirrors the desktop Retirement Plan "Income
    // Requirements" card: pre-tax income needed, avg portfolio withdrawal +
    // rate, fund depletion, and the ÷(1−tax) formula. Avg withdrawal/rate are
    // averaged from the SAME cached drawdown sim (nu._simResult.portWithdrawal)
    // desktop uses, so the figures match to the krona. Monetary tiles are
    // lens-aware via sc(); the rate is a ratio, so it's lens-independent.
    // Replaces the old Pension/Portfolio-draw/Years/Runway grid — those either
    // duplicated the verdict card or the header, or moved into these tiles.
    const _sim=nu?nu._simResult:null;
    const _pw=(_sim&&Array.isArray(_sim.portWithdrawal))?_sim.portWithdrawal:null;
    const _pwYears=_pw?Math.max(1,_pw.length):1;
    const avgPortAnnReal=_pw?_pw.reduce((a,b)=>a+this.n(b,0),0)/_pwYears:(nu?this.n(nu.grossNeeded,0)*12:0);
    const avgPortMoReal=avgPortAnnReal/12;
    const avgRate=(nu&&this.n(nu.nestEgg,0)>0)?(avgPortAnnReal/this.n(nu.nestEgg,0))*100:0;
    const grossNeed=nu?this.n(nu.totalGross,0):(need/0.7);
    const taxFactor=((100-taxPctDisp)/100).toFixed(2);
    const deplLbl=(nu&&nu.runoutAge)?('Age '+Math.round(nu.runoutAge)):'Never';
    const deplCol=(nu&&nu.runoutAge)?'var(--amber)':'var(--green)';
    const irqTile=(lbl,val,col,sub)=>`<div style="background:var(--bg3);border:1px solid var(--border);border-radius:9px;padding:10px;text-align:center"><div style="font-size:8.5px;color:var(--text3);text-transform:uppercase;letter-spacing:.05em;margin-bottom:3px">${lbl}</div><div style="font-family:var(--fm);font-size:15px;font-weight:700;color:${col||'var(--text)'}">${val}</div>${sub?`<div style="font-size:8.5px;color:var(--text3);margin-top:2px">${sub}</div>`:''}</div>`;
    const irqTiles=[
      irqTile('Total needed · pre-tax',this.fmtC(sc(grossNeed)),'var(--text)',`÷(1−${taxPctDisp}%) tax`),
      (penMo>0?irqTile('Pension covers',this.fmtC(sc(penMo)),'var(--blue)',`${Math.round(this.n(nu?nu.pensionShareOfNeed:0,0))}% of need`):''),
      irqTile('Avg withdrawal',this.fmtC(sc(avgPortMoReal)),'var(--amber)','/mo across retirement'),
      irqTile('Avg rate',avgRate.toFixed(1)+'%',avgRate>4?'var(--red)':'var(--green)',avgRate>4?'above 4% safe':'within 4% safe'),
      irqTile('Net income',this.fmtC(sc(dr)),'var(--green)','portfolio + pension, after tax'),
      irqTile('Fund depletion',deplLbl,deplCol,(runout&&runout<this.data.lifeExp)?'portfolio runs out':('surplus at '+this.data.lifeExp+'+')),
    ].filter(Boolean).join('');
    h+=this.card(this.ct('🧮 Income Requirements')+`<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${irqTiles}</div><div style="margin-top:10px;padding:9px 11px;background:var(--bg3);border-radius:8px;font-family:var(--fm);font-size:10.5px;color:var(--text2);line-height:1.7">${this.fmtC(sc(need))} <span style="color:var(--text3)">exp</span> ÷ ${taxFactor} = <strong style="color:var(--text)">${this.fmtC(sc(grossNeed))} pre-tax</strong> → <strong style="color:var(--amber)">${this.fmtC(sc(avgPortMoReal))}/mo</strong> portfolio · <strong style="color:${avgRate>4?'var(--red)':'var(--green)'}">${avgRate.toFixed(1)}%</strong> of ${this.fmtC(sc(neRealVal))}</div>`);
    h+=this.card(this.ct('📈 Nest Egg Growth',`<label style="display:flex;align-items:center;gap:5px;font-size:10px;color:var(--text3)">${this.data.retLens==='today'?'Real':'Nominal'}</label>`)+`<div style="height:190px"><canvas id="hzNestChart"></canvas></div>`);
    // Lifestyle scenarios — the desktop's lean/baseline/comfortable model
    // (state.retirementScenario). Tapping a box switches the active scenario on
    // BOTH devices and recomputes the verdict, nest egg, AND the portfolio-at-
    // life-expectancy figure shown at the top of this card. Laid out as a
    // 3-column grid so all three fit on screen without horizontal scrolling.
    const SC=[['lean','🌿','Lean','−25%'],['baseline','🎯','Baseline','Your plan'],['comfortable','🥂','Comfortable','+30%']];
    const active=(typeof state!=='undefined'&&state.retirementScenario)||'baseline';
    const scName={lean:'Lean',baseline:'Baseline',comfortable:'Comfortable'}[active]||'Baseline';
    const baseNeed=nu?need/(this.n(nu.mult,1)||1):need;
    // Portfolio balance remaining at life expectancy for the ACTIVE scenario,
    // read from the shared drawdown simulation (balData is in today's money;
    // 0 once the portfolio depletes). Lens-aware: inflate to nominal/future kr
    // when the Nominal lens is active, matching the Nest Egg card above.
    const lifeAge=this.data.lifeExp||90;
    const ytrLife=Math.max(0,lifeAge-this.data.currentAge);
    const balData=(nu&&nu._simResult&&Array.isArray(nu._simResult.balData))?nu._simResult.balData:null;
    const balReal=(balData&&balData.length)?this.n(balData[balData.length-1],0):0;
    const balLens=this.data.retLens==='nominal'?balReal*Math.pow(1+this.n(this.data.inflationRate,0)/100,ytrLife):balReal;
    const scRunout=nu?nu.runoutAge:null;
    const scDepletes=scRunout&&scRunout<lifeAge;
    const balColor=scDepletes?'var(--red)':(balReal>0?'var(--green)':'var(--text2)');
    const balSub=scDepletes?`Runs dry at age ${scRunout} — nothing left at ${lifeAge}`
      :(balReal>0?`Projected leftover · ${this.data.retLens==='nominal'?'nominal':'today’s money'}`
        :`Fully drawn down by age ${lifeAge}`);
    const balBox=`<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;background:var(--bg3);border:1px solid var(--border);border-radius:9px;padding:11px 12px;margin-bottom:10px"><div style="min-width:0"><div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:.05em">Portfolio at age ${lifeAge} · ${this.esc(scName)}</div><div style="font-size:10px;color:var(--text3);margin-top:2px">${balSub}</div></div><div style="font-family:var(--fm);font-size:16px;font-weight:700;color:${balColor};flex-shrink:0">${this.fmtC(balLens)}</div></div>`;
    const grid=`<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:7px">${SC.map(s=>{const mult={lean:.75,baseline:1,comfortable:1.3}[s[0]];const scNeed=baseNeed*mult;const on=active===s[0];return `<div data-act="retscen" data-id="${s[0]}" role="button" style="background:${on?'var(--sage-bg)':'var(--bg3)'};border:1.5px solid ${on?'var(--green)':'var(--border)'};border-radius:11px;padding:10px 6px;cursor:pointer;text-align:center">${on?`<div style="font-size:8px;font-weight:700;letter-spacing:.06em;color:var(--green)">● ACTIVE</div>`:`<div style="height:11px"></div>`}<div style="font-size:19px;line-height:1;margin-top:3px">${s[1]}</div><div style="font-family:var(--fs);font-size:12px;font-weight:600;margin-top:4px">${s[2]}</div><div style="font-family:var(--fm);font-size:12.5px;font-weight:700;color:var(--amber);margin-top:3px">${this.fmtC(scNeed)}</div><div style="font-size:8.5px;color:var(--text3);margin-top:2px">/mo · ${s[3]}</div></div>`;}).join('')}</div>`;
    h+=this.card(this.ct('🔀 Lifestyle Scenarios')+balBox+grid+`<div style="font-size:10px;color:var(--text3);margin-top:9px">Tap a scenario — the portfolio balance above, the verdict, and desktop all recalculate together.</div>`);
    // ── Monthly Retirement Expenses — the desktop retirement expense model
    // (state.retirementExpenses). Editable in Baseline; Lean/Comfortable show
    // the ×mult scaled amounts read-only, exactly like desktop. Collapsible.
    const rexp=(typeof state!=='undefined'&&Array.isArray(state.retirementExpenses))?state.retirementExpenses:[];
    // Ensure every row has a stable id so edits/deletes target by id (not array
    // index, which shifts as rows are added/removed) — matching the pension &
    // investment inputs.
    rexp.forEach(e=>{if(e&&!e.id)e.id=this.newId();});
    const rexpBase=active==='baseline';
    const rexpMult=this.n(nu?nu.mult:1,1)||1;
    // Amounts are stored in native SEK but shown/edited in the display currency,
    // exactly like the desktop expense card (value = amount×rate, commit =
    // typed÷rate). Without this the mobile showed raw SEK while desktop showed
    // converted figures ("numbers don't match"), and edits stored the wrong
    // magnitude so the plan status barely moved.
    const _crate=this.crate();
    const _csym=(typeof sym==='function')?sym():'kr';
    const rexpRows=rexp.length?rexp.map((e)=>{
      const nm=this.esc(e.name),ic=e.icon||'💸';
      if(!rexpBase){
        return `<div style="display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid var(--border)"><span style="font-size:14px;width:20px;text-align:center;flex-shrink:0">${ic}</span><span style="flex:1;min-width:0;font-size:12.5px;font-weight:600;color:var(--text2)">${nm}</span><span style="font-family:var(--fm);font-size:12.5px;font-weight:700;color:var(--amber);flex-shrink:0">${this.fmtC(this.n(e.amount,0)*rexpMult)}</span></div>`;
      }
      return `<div style="display:flex;align-items:center;gap:7px;padding:8px 0;border-bottom:1px solid var(--border)"><span style="font-size:14px;width:18px;text-align:center;flex-shrink:0">${ic}</span><input value="${nm}" data-model="rexpname:${e.id}" style="flex:1;min-width:0;background:transparent;border:none;border-bottom:1px solid var(--border);color:var(--text);font-size:12.5px;font-weight:600;padding:2px 0"><span data-act="rexptype" data-id="${e.id}" role="button" title="Tap to switch fixed/variable" style="font-size:8px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--text3);background:var(--bg4);border:1px solid var(--border2);border-radius:5px;padding:3px 5px;cursor:pointer;flex-shrink:0">${e.type==='fixed'?'Fix':'Var'}</span><div style="display:flex;align-items:center;background:var(--bg3);border:1px solid var(--border);border-radius:6px;padding:0 7px;flex-shrink:0"><span style="color:var(--text3);font-size:9px;font-family:var(--fm);margin-right:2px">${_csym}</span><input type="number" value="${Math.round(this.n(e.amount,0)*_crate)}" data-model="rexpamt:${e.id}" style="width:56px;background:transparent;border:none;color:var(--text);font-family:var(--fm);font-size:12px;padding:7px 0;text-align:right"><span style="color:var(--text3);font-size:9px;font-family:var(--fm)">/mo</span></div><button data-act="rexprm" data-id="${e.id}" style="background:none;border:none;color:var(--red);font-size:17px;line-height:1;cursor:pointer;opacity:.55;padding:6px 2px;margin:-4px -2px -4px 0;flex-shrink:0" aria-label="Remove">×</button></div>`;
    }).join(''):`<div style="color:var(--text3);font-size:12px">No retirement expenses yet — tap “+ Add” to plan your monthly costs.</div>`;
    const rexpTotal=rexp.reduce((t,e)=>t+this.n(e.amount,0),0)*(rexpBase?1:rexpMult);
    const rexpBody=(rexpBase?'':`<div style="font-size:9px;color:var(--amber);font-family:var(--fm);font-weight:600;margin-bottom:8px">×${rexpMult} · switch to Baseline to edit line items</div>`)+rexpRows+this.row('Total · '+scName,this.fmtC(rexpTotal)+' /mo','var(--green)',true);
    h+=this.retCollapse('rexp','💸 Monthly Retirement Expenses',rexpBase?this.btn('+ Add','rexpadd','','o'):'',rexpBody);
    // Pension incomes — the REAL model: externalAssets with assetType
    // 'pension' (monthlyPayout + startAge), shared with desktop.
    const pens=this.penAssets();
    h+=this.retCollapse('pension','🏛 Pension Income',this.btn('+ Add','penadd','','o'),(pens.length?pens.map(p=>`<div style="display:flex;align-items:center;gap:8px;padding:9px 0;border-bottom:1px solid var(--border)"><div style="flex:1;min-width:0"><input value="${this.esc(p.name)}" data-model="aname:${p.id}" style="width:100%;background:transparent;border:none;border-bottom:1px solid var(--border);color:var(--text);font-size:12.5px;font-weight:600;padding:2px 0"></div><div style="display:flex;align-items:center;background:var(--bg3);border:1px solid var(--border);border-radius:6px;padding:0 8px"><span style="color:var(--text3);font-size:9px;font-family:var(--fm);margin-right:2px">${_csym}</span><input type="number" value="${Math.round(this.n(p.monthlyPayout,0)*_crate)}" data-model="ppay:${p.id}" style="width:60px;background:transparent;border:none;color:var(--text);font-family:var(--fm);font-size:12px;padding:7px 0;text-align:right"><span style="color:var(--text3);font-size:9px;font-family:var(--fm)">/mo</span></div><div style="display:flex;align-items:center;background:var(--bg3);border:1px solid var(--border);border-radius:6px;padding:0 8px"><span style="color:var(--text3);font-size:9px;font-family:var(--fm)">age</span><input type="number" value="${this.n(p.startAge,this.data.retirementAge)}" data-model="pstart:${p.id}" style="width:36px;background:transparent;border:none;color:var(--text);font-family:var(--fm);font-size:12px;padding:7px 0;text-align:right"></div><button data-act="assetrm" data-id="${p.id}" style="background:none;border:none;color:var(--red);font-size:18px;line-height:1;cursor:pointer;opacity:.55;padding:8px;margin:-6px -4px -6px 0;flex-shrink:0" aria-label="Remove">×</button></div>`).join(''):`<div style="color:var(--text3);font-size:12px">No pensions yet — add Allmän, ITP or an annuity as monthly payouts.</div>`)+this.row('Total pension',this.fmtC(this.pension())+' /mo','var(--green)',true));
    // Investment assets — projections per account come from FE so the
    // "at retirement" figures equal desktop's to the krona.
    const colors=['#00e8a0','#4d9fff','#f5a623','#8b5cf6'];
    const f=this.fe();
    // Read-only in-app savings projection — the desktop "Savings Projection"
    // row. It is part of the nest egg but isn't an externalAsset, so listing
    // it makes the asset cards add up to the headline figure.
    const savRow=`<div style="display:flex;align-items:flex-start;gap:9px;padding:11px 0;border-bottom:1px solid var(--border)"><div style="width:9px;height:9px;border-radius:50%;background:var(--green);margin-top:5px;flex-shrink:0"></div><div style="flex:1;min-width:0"><div style="display:flex;align-items:center;gap:6px;margin-bottom:6px"><span style="font-size:12.5px;font-weight:600;color:var(--text)">Savings Projection</span><span title="Auto-generated from your Budget monthly-savings target — edit it there to change this." style="font-size:8px;font-weight:700;letter-spacing:.05em;color:var(--text3);background:var(--bg4);border:1px solid var(--border2);border-radius:4px;padding:1px 5px">💾 DERIVED</span><span title="Read-only — set your savings in Budget" style="opacity:.55;font-size:11px">🔒</span></div><div style="display:flex;flex-wrap:wrap;gap:8px;font-size:10px;color:var(--text3);font-family:var(--fm)"><span>From Budget savings · +${this.fmt(this.savMonthlyAvg())}/mo avg</span><span>${this.n(this.data.growthRate,0)}%</span></div></div><div style="text-align:right;flex-shrink:0"><div style="font-family:var(--fm);font-weight:700;font-size:12px;color:var(--green)">${this.fmtC(this.savProjValue())}</div><div style="font-size:9px;color:var(--text3)">at retirement</div></div></div>`;
    h+=this.retCollapse('assets','◆ Investment Assets',this.btn('+ Add','assetadd','','o'),savRow+this.invAssets().map((a,i)=>{let rp=0;try{rp=this.data.retLens==='today'?f.projection.perAccountReal(a.id):f.projection.perAccountNominal(a.id);}catch(_){ }if(!rp)rp=this.n(a.balance,0);return `<div style="display:flex;align-items:flex-start;gap:9px;padding:11px 0;border-bottom:1px solid var(--border)"><div style="width:9px;height:9px;border-radius:50%;background:${colors[i%4]};margin-top:5px;flex-shrink:0"></div><div style="flex:1;min-width:0"><input value="${this.esc(a.name)}" data-model="aname:${a.id}" style="width:100%;background:transparent;border:none;border-bottom:1px solid var(--border);color:var(--text);font-size:12.5px;font-weight:600;padding:2px 0;margin-bottom:6px"><div style="display:flex;flex-wrap:wrap;gap:8px;font-size:10px;color:var(--text3)"><span>Bal ${_csym} <input type="number" value="${Math.round(this.n(a.balance,0)*_crate)}" data-model="abal:${a.id}" style="width:72px;background:transparent;border:none;border-bottom:1px solid var(--border);color:var(--text2);font-family:var(--fm);font-size:10px"></span><span>+${_csym} <input type="number" value="${Math.round(this.n(a.monthlyContribution,0)*_crate)}" data-model="acon:${a.id}" style="width:52px;background:transparent;border:none;border-bottom:1px solid var(--border);color:var(--text2);font-family:var(--fm);font-size:10px">/mo</span><span><input type="number" value="${this.n(a.growthRate,this.data.growthRate)}" data-model="agro:${a.id}" style="width:32px;background:transparent;border:none;border-bottom:1px solid var(--border);color:var(--text2);font-family:var(--fm);font-size:10px">%</span></div></div><div style="text-align:right;flex-shrink:0"><div style="font-family:var(--fm);font-weight:700;font-size:12px;color:${colors[i%4]}">${this.fmtC(rp)}</div><div style="font-size:9px;color:var(--text3)">at retirement</div></div><button data-act="assetrm" data-id="${a.id}" style="background:none;border:none;color:var(--red);font-size:18px;line-height:1;cursor:pointer;opacity:.55;padding:8px;margin:-6px -4px -6px 0;flex-shrink:0" aria-label="Remove">×</button></div>`;}).join(''));
    return h;
  }

  // ══════ FUN FUND ══════
  ffMonths(){const list=this.m12();if(list.length)return list.map(m=>({key:m.key,ff:Math.max(0,this.n(m.pureFunFund,0))}));const now=this.today(),ff=this.fun();return Array.from({length:12},(_,i)=>{const d=this.addMonths(now,i);return {key:`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`,ff};});}
  // Same 12-month window as ffMonths() but UNCLAMPED — each month's net fun
  // fund after trips (pureFunFund can go negative when a trip exceeds that
  // month's capacity), so aggregates reflect the full cost of planned trips.
  ffNetMonths(){const list=this.m12();if(list.length)return list.map(m=>({key:m.key,ff:this.n(m.pureFunFund,0)}));const now=this.today(),ff=this.fun();return Array.from({length:12},(_,i)=>{const d=this.addMonths(now,i);return {key:`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`,ff};});}
  ffAnnual(){try{const f=this.fe();if(f&&f.funFund&&f.funFund.summary)return this.n(f.funFund.summary().capacity12mo,0);}catch(_){} return this.ffMonths().reduce((s,m)=>s+m.ff,0);}
  // Discretionary funds available over N months, net of planned trips. Used by
  // the "What Can You Afford?" tiers + slider so committed trips shrink the
  // budget. Beyond 12 months we extrapolate with the average net monthly fund.
  vacBudget(months){const nm=this.ffNetMonths();const inWin=nm.slice(0,Math.min(12,months)).reduce((s,m)=>s+m.ff,0);const avg=nm.length?nm.reduce((s,m)=>s+m.ff,0)/nm.length:0;return inWin+(months>12?(months-12)*avg:0);}
  vFun(){
    const ff=this.fun();const months12=this.ffMonths();const netMonths=this.ffNetMonths();
    // Aggregates are NET of planned trips: each month's pureFunFund already has
    // that month's trip expenses subtracted, so adding an expensive trip lowers
    // Annual / 6-Month Stack / the affordability budget by its full cost — the
    // "future savings impact" the cards are meant to show.
    const annual=netMonths.reduce((s,m)=>s+m.ff,0);const six=netMonths.slice(0,6).reduce((s,m)=>s+m.ff,0);
    const annualC=annual<0?'var(--red)':'var(--green)';const sixC=six<0?'var(--red)':'var(--cyan)';
    let h=this.ph('PLANNING','What can you afford?','Project your discretionary fund forward and plan your next trip.');
    if(ff<=0)h+=this.banner('honey',`<b>Fun fund is 0</b> this month — expenses plus savings currently absorb all income. Trim a line in Budget to start building it.`);
    h+=this.grid2([this.kpi('✦','Monthly Fund',this.fmt(ff),'var(--amber)','This month, after savings'),this.kpi('📅','Annual',this.fmt(annual),annualC,'Next 12 mo · after trips'),this.kpi('🗓','6-Month Stack',this.fmt(six),sixC,'After planned trips'),this.kpi('💼','Saved Trips',(this.data.savedTrips||[]).length,'var(--blue)','Planned')]);
    const months=Math.min(12,this.data.vacMonths||6),budget=this.vacBudget(months);const budgetC=budget<0?'var(--red)':'var(--text2)';
    h+=this.card(this.ct('✦ What Can You Afford?')+`<div id="hzTiers">${this.tiers(budget)}</div><div style="display:flex;align-items:center;gap:10px;margin-top:10px"><span style="font-size:11px;color:var(--text3);font-family:var(--fm)">Months</span><input type="range" min="1" max="12" value="${months}" data-slider="vacMonths" style="flex:1"><span id="hzMV" style="font-family:var(--fm);font-size:12px;color:var(--green);min-width:26px">${months}</span></div><div id="hzBL" style="font-size:11px;color:${budgetC};margin-top:6px;font-family:var(--fm)">${months} months = ${this.fmt(budget)} available after trips</div>`);
    h+=this.card(this.ct('🎯 When Can I Afford It?',this.btn('Plan a Trip','trip','','g'))+`<label style="display:block;font-size:11px;color:var(--text2);margin-bottom:5px">Target trip budget (SEK)</label><input type="number" data-model="target" value="${this.data.targetBudget}" placeholder="60000" style="width:100%;background:var(--bg3);border:1px solid var(--border);border-radius:6px;padding:9px 11px;color:var(--text);font-family:var(--fm);font-size:14px;margin-bottom:10px"><div id="hzAfford">${this.afford()}</div>`);
    let cum=0,tl='';months12.forEach((m,i)=>{cum+=m.ff;const hl=i===5||i===11;tl+=`<div style="flex-shrink:0;min-width:80px;text-align:center;background:${hl?'var(--sage-bg)':'var(--bg3)'};border:1px solid ${hl?'var(--sage-bd)':'var(--border)'};border-radius:9px;padding:9px 8px"><div style="font-size:9px;color:var(--text3)">${this.MN[(+m.key.slice(5,7))-1]}</div><div style="font-family:var(--fm);font-size:12px;font-weight:600;color:${hl?'var(--green)':'var(--text)'}">${this.fmtC(cum)}</div><div style="font-size:8px;color:var(--text3)">+${i+1}mo</div></div>`;});
    h+=this.card(this.ct('📅 Fun Fund Timeline')+`<div class="hz-x" style="display:flex;gap:7px;overflow-x:auto;margin:0 -3px;padding-left:3px;padding-bottom:3px">${tl}</div>`);
    const trips=this.data.savedTrips||[];
    h+=this.card(this.ct('💼 Your Trips',this.btn('+ Add Trip','trip','','o'))+(trips.length?trips.map(t=>{
      const badge=t.fit.overCapacity?this.chip('rose','OVER CAPACITY'):(t.status==='booked'?this.chip('info','BOOKED'):this.chip('honey','PLANNING'));
      const sub=[this.esc(t.country),this.esc(t.range||'No date')].filter(Boolean).join(' · ');
      const tonec={pos:'var(--green)',warn:'var(--amber)',neg:'var(--red)',dim:'var(--text3)'}[t.fit.tone]||'var(--text3)';
      return `<div data-act="edittrip" data-id="${t.id}" style="padding:11px 0;border-bottom:1px solid var(--border);cursor:pointer"><div style="display:flex;align-items:center;gap:10px"><div style="font-size:20px">${this.esc(t.icon||"")}</div><div style="flex:1;min-width:0"><div style="font-size:13px;font-weight:600">${this.esc(t.name)}</div><div style="font-size:10.5px;color:var(--text2)">${sub||'No date'}</div></div><div style="text-align:right"><div style="font-family:var(--fm);font-weight:600;color:var(--amber)">${this.fmtC(t.budget)}</div><div style="margin-top:3px">${badge}</div></div><button data-act="rmtrip" data-id="${t.id}" style="background:none;border:none;color:var(--red);font-size:18px;line-height:1;cursor:pointer;opacity:.55;padding:8px;margin:-6px -4px -6px 0;flex-shrink:0" aria-label="Remove trip">×</button></div><div style="font-size:10.5px;color:${tonec};font-family:var(--fm);margin-top:6px;padding-left:30px">${t.fit.msg}</div></div>`;
    }).join(''):`<div style="color:var(--text3);font-size:12px">No trips planned yet — tap “+ Add Trip” to see how a trip changes your fun fund.</div>`));
    h+=this.card(this.ct('📊 Fun Fund · 12-Month Balance Outlook')+`<div style="height:190px"><canvas id="hzFFBalChart"></canvas></div><div style="font-size:10.5px;color:var(--text3);margin-top:9px;line-height:1.45">Each bar is your carry-forward fun-fund balance 12 months on from that month. <span style="color:var(--green)">Green</span> = surplus; <span style="color:var(--red)">red</span> = a planned trip tips you into deficit.</div>`);
    h+=this.card(this.ct('🗺 Destination Map')+`<div id="hzVacMap" style="height:200px;border-radius:11px;overflow:hidden;border:1px solid var(--border)"></div>`);
    return h;
  }
  tiers(budget){const t=[['🎒','Budget Explorer','Hostels, local transport, street food',20000],['🏨','Mid-Range Comfort','3★ hotels, flights, dining out',60000],['🥂','Luxury Experience','5★ resorts, business class',Infinity]];const sel=budget>=60000?2:budget>=20000?1:0;return `<div style="display:flex;flex-direction:column;gap:8px">${t.map((x,i)=>`<div style="background:var(--bg3);border:1px solid ${i===sel?'var(--green)':'var(--border)'};border-radius:11px;padding:11px;display:flex;align-items:center;gap:11px"><span style="font-size:22px">${x[0]}</span><div style="flex:1"><div style="font-weight:700;font-size:13px">${x[1]}</div><div style="font-size:10.5px;color:var(--text3)">${x[2]}</div></div>${i===sel?this.chip('sage','YOUR RANGE'):''}</div>`).join('')}</div>`;}
  afford(){const ff=this.fun();const t=+this.data.targetBudget||0;if(!t||ff<=0)return `<div style="color:var(--text3);font-size:12px">Enter a target budget above.</div>`;const m=Math.ceil(t/ff);const r=this.addMonths(this.today(),m);return `<div style="font-family:var(--fm);font-size:12px;line-height:1.9"><div>Target: <strong style="color:var(--amber)">${this.fmt(t)}</strong></div><div>Monthly fund: <strong style="color:var(--green)">${this.fmt(ff)}</strong></div><div>Save for: <strong style="color:var(--cyan)">${m} months</strong></div><div>Ready by: <strong style="color:var(--green)">${this.MN[r.getMonth()]} ${r.getFullYear()}</strong></div></div>${this.bar(Math.min(100,ff/t*100),'var(--green)',6)}<div style="font-size:10px;color:var(--text3);font-family:var(--fm)">${Math.min(100,Math.round(ff/t*100))}% funded today</div>`;}

  // ══════ RETIRE ANYWHERE ══════
  // ══════ RETIRE ANYWHERE (desktop-parity) ══════
  // Drive the tab off the SAME engine the desktop uses: retirePlaces() is the
  // shared state.places store and scoreLocation() computes each destination's
  // verdict from net income after its LOCAL tax vs cost of living. Sorted
  // exception-first (infeasible → conditional → feasible) like desktop.
  raScored(){try{if(typeof retirePlaces==='function'&&typeof scoreLocation==='function'){const rank={infeasible:0,conditional:1,feasible:2};return retirePlaces().map(scoreLocation).sort((a,b)=>{const ra=rank[a.verdict]??2,rb=rank[b.verdict]??2;if(ra!==rb)return ra-rb;return ra<2?(this.n(a.surplus,0)-this.n(b.surplus,0)):(this.n(b.surplus,0)-this.n(a.surplus,0));});}}catch(_){}return [];}
  raNums(){try{if(typeof getRetirementNumbers==='function')return getRetirementNumbers();}catch(_){}return null;}
  raRow(l,v,c){return `<div style="display:flex;justify-content:space-between;gap:10px"><span style="color:var(--text3)">${l}</span><span style="color:${c};font-weight:600">${v}</span></div>`;}
  // Household toggle (mobile) — mirrors desktop raHouseholdControl(). Sizes
  // cost of living to a single person or a couple until a Deep Dive returns a
  // real household figure.
  raHouseholdCtl(){
    const hh=(typeof raHouseholdSize==='function')?raHouseholdSize():1;
    const b=(n,lbl)=>`<button data-act="rahh" data-n="${n}" style="flex:1;font-family:var(--fm);font-size:12px;font-weight:600;padding:8px;border:1px solid ${hh===n?'var(--sage-bd)':'var(--border2)'};background:${hh===n?'var(--sage-bg)':'var(--bg3)'};color:${hh===n?'var(--sage-tx)':'var(--text2)'};border-radius:9px;cursor:pointer">${lbl}</button>`;
    return `<div style="margin-bottom:11px"><div style="font-size:10px;color:var(--text3);font-family:var(--fm);text-transform:uppercase;letter-spacing:.08em;margin-bottom:6px">Household</div><div style="display:flex;gap:8px">${b(1,'👤 Single')}${b(2,'👥 Couple')}</div><div style="font-size:10px;color:var(--text3);margin-top:6px;line-height:1.4">Deep Dives size cost of living, tax &amp; discretionary income to ${hh===2?'you and your partner':'you'}.</div></div>`;
  }
  setHousehold(n){
    if(typeof state!=='undefined'){ state.raHouseholdSize=(n===2?2:1); if(typeof save==='function')save(); if(typeof invalidateSelectors==='function')invalidateSelectors(); }
    this.paint(true);
  }
  raCard(loc){
    const cached=this.locDeepDive(loc.id);
    const running=!!(this._ddRunning&&this._ddRunning.has(loc.id));
    const analysed=!!loc.analysed;
    const staleReport=!analysed&&!!cached;   // report exists but predates the KPI stats
    const spinner=`<span style="width:13px;height:13px;border:2px solid currentColor;border-top-color:transparent;border-radius:50%;display:inline-block;animation:hzspin .8s linear infinite"></span>`;
    const ai=`<div style="margin-top:10px;display:flex;gap:8px">${
      running
        ? `<div style="flex:1;display:flex;align-items:center;justify-content:center;gap:8px;background:var(--honey-bg);border:1px solid var(--honey-bd);color:var(--honey-tx);border-radius:7px;font-size:11px;font-weight:600;padding:7px">${spinner}Analyzing… 20–40s</div>`
        : cached
          ? `<button data-act="ddview" data-id="${loc.id}" style="flex:1;background:var(--sage-bg);border:1px solid var(--sage-bd);color:var(--sage-tx);border-radius:7px;font-size:11px;font-weight:600;padding:7px;cursor:pointer">📄 View AI report</button><button data-act="ddrun" data-id="${loc.id}" title="Re-run" style="background:var(--bg4);border:1px solid var(--border2);color:var(--text2);border-radius:7px;font-size:11px;padding:7px 10px;cursor:pointer">↻</button>`
          : `<button data-act="ddrun" data-id="${loc.id}" style="flex:1;background:var(--bg4);border:1px solid var(--border2);color:var(--text);border-radius:7px;font-size:11px;font-weight:600;padding:7px;cursor:pointer">🔬 AI Deep Dive</button>`}</div>`;
    // Header chip: verdict once a Deep Dive has produced KPI figures; a
    // "refresh KPIs" marker for an older report that predates them; otherwise
    // "not analysed". No numbers are shown until they're real.
    const headChip = running
      ? this.chip('honey','ANALYZING…')
      : analysed
        ? this.chip(({feasible:'sage',conditional:'honey',infeasible:'rose'}[loc.verdict]||'info'),String(loc.label||loc.verdict||'').toUpperCase())
        : this.chip(({feasible:'sage',conditional:'honey',infeasible:'rose'}[loc.verdict]||'info'),String(loc.label||loc.verdict||'').toUpperCase()+' · EST');
    // KPI grid — the four headline KPIs are ALWAYS shown as labelled slots;
    // values fill once a Deep Dive has produced them, otherwise read "—".
    const vc={feasible:'var(--green)',conditional:'var(--amber)',infeasible:'var(--red)'}[loc.verdict]||'var(--text3)';
    const affordShort=loc.verdict==='feasible'?'Feasible':loc.verdict==='conditional'?'Conditional':'Infeasible';
    const discPct=(analysed&&this.n(loc.netIncome,0)>0)?Math.round(this.n(loc.surplus,0)/this.n(loc.netIncome,1)*100):null;
    const tile=(lbl,val,color)=>`<div style="background:var(--bg3);border:1px solid var(--border);border-radius:9px;padding:8px 10px"><div style="font-size:8.5px;font-family:var(--fm);letter-spacing:.04em;text-transform:uppercase;color:var(--text3)">${lbl}</div><div style="font-size:14px;font-weight:700;font-family:var(--fm);margin-top:2px;color:${val==='—'?'var(--text3)':color}">${val}</div></div>`;
    const kpiGrid=`<div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:10px">
      ${tile('Affordable?',affordShort,vc)}
      ${tile('Discretionary',discPct!=null?discPct+'%':'—',(discPct!=null&&discPct<0)?'var(--red)':'var(--green)')}
      ${tile('Effective tax',analysed?Math.round(this.n(loc.effTaxPct,0))+'%':'—','var(--text)')}
      ${tile('Income rank',(analysed&&loc.incomePercentile!=null)?'Top '+loc.incomePercentile+'%':'—','var(--text2)')}
    </div>`;
    let detail;
    if(analysed){
      detail=`<div style="margin-top:9px;display:flex;flex-direction:column;gap:5px;font-family:var(--fm);font-size:11.5px">
        ${this.raRow('Discretionary left · /mo',this.fmt(this.n(loc.surplus,0))+'/mo',this.n(loc.surplus,0)>=0?'var(--green)':'var(--red)')}
        ${this.raRow('Cost of living'+(loc.householdSize===2?' · couple':''),this.fmt(this.n(loc.effCostOfLiving,0))+'/mo','var(--text)')}
        ${loc.qol!=null?this.raRow('Quality of life',this.n(loc.qol,0).toFixed(1)+' / 10','var(--violet)'):''}
      </div>${loc.taxNote?`<div style="font-size:9px;color:var(--text3);font-style:italic;margin-top:5px;line-height:1.4">⚑ ${this.esc(loc.taxNote)}</div>`:''}`;
    } else if(staleReport){
      detail=`<div style="margin-top:8px;font-size:11px;color:var(--text3);line-height:1.5">This report predates these KPIs — <strong style="color:var(--text2)">re-run</strong> to fill them in.</div>`;
    } else {
      detail=`<div style="margin-top:8px;font-size:11px;color:var(--text3);line-height:1.5">Affordability is a quick estimate — run the analysis for city-specific figures for ${(typeof raHouseholdSize==='function'&&raHouseholdSize()===2)?'you and your partner':'you'}.</div>`;
    }
    const body=kpiGrid+detail;
    return `<div data-act="editdest" data-id="${loc.id}" style="padding:12px 0;border-bottom:1px solid var(--border);cursor:pointer">
      <div style="display:flex;align-items:flex-start;gap:10px">
        <div style="font-size:22px">${this.esc(loc.flag||'📍')}</div>
        <div style="flex:1;min-width:0"><div style="font-size:14px;font-weight:600">${this.esc(loc.name)}</div><div style="font-size:10.5px;color:var(--text3)">${this.esc(loc.country||'')}${loc.climate?' · '+this.esc(loc.climate):''}</div></div>
        ${headChip}
      </div>${body}${ai}
    </div>`;
  }
  // Cached Deep Dive report for a destination (shared vault, type 'deepdive' —
  // the SAME entries desktop writes, so a report run on either side shows on both).
  locDeepDive(id){const v=(typeof state!=='undefined'&&state.vault)||[];return v.find(x=>x&&x.type==='deepdive'&&x.locationId===id)||null;}
  openLocReport(id){
    const rep=this.locDeepDive(id);if(!rep)return;
    let md='';const _src=(typeof ddReportMarkdown==='function')?ddReportMarkdown(rep.markdown||''):(rep.markdown||'');try{md=(typeof mdParse==='function')?mdParse(_src):this.esc(_src);}catch(_){md=this.esc(_src);}
    this.sheet(`${rep.flag||'📍'} ${this.esc(rep.location||'')} · Deep Dive`,`<div class="md hz-md" style="font-size:12.5px;line-height:1.65;color:var(--text2)">${md}</div><div style="margin-top:14px">`+this.btn('↻ Re-run analysis','ddrun',' data-id="'+id+'"','o')+`</div>`,`Generated ${this.fmtWhenShort(rep.date)} · saved to Vault`);
  }
  // Per-destination Deep Dive — reuses the desktop AI stack (callClaude +
  // buildPersonalContext + getRetirementNumbers) and the SAME prompt skeleton,
  // saves the result to the vault as a 'deepdive' entry (syncs with desktop and
  // flips the card to "View AI report"), and back-fills medianMonthlyIncome so
  // the "Income rank" line appears. Rendered in a bottom sheet via mdParse.
  async runLocDeepDive(id){
    if(!this.hasAIKey()){this.toast('Add your Claude API key in Settings');this.go('settings');setTimeout(()=>{const el=document.getElementById('hz-ai-key');if(el)el.focus();},400);return;}
    if(typeof state==='undefined'||!state.citizenship||!state.homeBase){this.toast('Set Citizenship & Home Base in Settings first');this.go('settings');return;}
    const loc=(typeof retirePlaces==='function'?retirePlaces():[]).find(l=>l.id===id);if(!loc){return;}
    const key=state.aiKeys.claude;
    // Mark this destination as analysing so its card button shows a live spinner
    // — the signal persists even if the user closes the sheet and keeps browsing.
    if(!this._ddRunning)this._ddRunning=new Set();
    this._ddRunning.add(id);
    if(this.data.tab==='retireanywhere')this.paint(true);
    this.sheet(`${this.esc(loc.flag||'📍')} ${this.esc(loc.name)} · Deep Dive`,`<div style="display:flex;align-items:center;gap:10px;color:var(--text2);font-size:13px;padding:10px 0"><span style="width:16px;height:16px;border:2px solid var(--border2);border-top-color:var(--green);border-radius:50%;display:inline-block;animation:hzspin .8s linear infinite;flex-shrink:0"></span><span>Generating your Deep Dive report… this takes 20–40 seconds. You can close this and keep using the app — the card shows progress.</span></div>`,'Tailored to your citizenship, home base and retirement income.');
    try{
      const nums=(typeof getRetirementNumbers==='function')?getRetirementNumbers():null;
      const income=nums?this.n(raIncome(nums),0):this.retIncome();
      const cz=(typeof countryInfo==='function')?countryInfo(state.citizenship):{name:state.citizenship};
      const hb=(typeof countryInfo==='function')?countryInfo(state.homeBase):{name:state.homeBase};
      // Shared, household-aware Deep Dive contract — identical prompt and
      // structured-stats parsing as desktop, so a report run on either side
      // makes the numbers couple-aware everywhere.
      let estTaxPct=null;try{if(typeof scoreLocation==='function')estTaxPct=scoreLocation(loc).effTaxPct;}catch(_){}
      const prompt=buildDeepDivePrompt(loc,{income,cz,hb,household:(typeof raHouseholdSize==='function'?raHouseholdSize():1),estTaxPct});
      const reply=await callClaude(prompt,3000,key);
      // Reliable KPI extraction — falls back to a focused follow-up call if the
      // inline stats line didn't come through (see ensureDeepDiveStats).
      const parsed=(typeof ensureDeepDiveStats==='function')?await ensureDeepDiveStats(reply,key):((typeof parseDeepDiveStats==='function')?parseDeepDiveStats(reply):{markdown:reply,stats:null});
      if(typeof applyDeepDiveResult==='function')applyDeepDiveResult(id,parsed);
      const clean=parsed.markdown;
      const entry={id:'dd-'+Date.now(),type:'deepdive',locationId:id,location:loc.name,country:loc.country,flag:loc.flag||'🌍',date:new Date().toISOString(),lang:state.lang,citizenship:state.citizenship,homeBase:state.homeBase,afterTax:true,markdown:clean};
      if(!Array.isArray(state.vault))state.vault=[];state.vault.unshift(entry);if(state.vault.length>50)state.vault=state.vault.slice(0,50);
      if(typeof saveVault==='function')saveVault();if(typeof save==='function')save();
      if(this._ddRunning)this._ddRunning.delete(id);
      this.hydrate();if(this.data.tab==='retireanywhere')this.paint(true);this.openLocReport(id);this.toast('Deep Dive saved to Vault ✓');
    }catch(e){if(this._ddRunning)this._ddRunning.delete(id);if(this.data.tab==='retireanywhere')this.paint(true);this.sheet('Deep Dive',`<div style="color:var(--red);font-size:13px;padding:8px 0">Analysis failed: ${this.esc((e&&e.message)||'error')}</div><div style="margin-top:12px">`+this.btn('Try again','ddrun',' data-id="'+id+'"','o')+`</div>`);}
  }
  vAnywhere(){
    const nums=this.raNums();
    const income=nums?this.n(raIncome(nums),0):this.retIncome();
    const scored=this.raScored();
    // Counts include not-yet-analysed destinations at their quick local estimate.
    const feas=scored.filter(l=>l.verdict==='feasible').length;
    const cond=scored.filter(l=>l.verdict==='conditional').length;
    const ytr=this.data.retirementAge-this.data.currentAge;
    let h=this.ph('PLANNING','Retire anywhere',`Every destination scored against your ${this.fmtC(income)}/mo target retirement income (pre-tax) — net of each country's local tax.`);
    if(nums)h+=this.banner('info',`Target retirement income <b>${this.fmt(income)}/mo</b> (pre-tax) — the same "income needed" figure as your Retirement Plan. Each destination applies its own local tax before comparing to cost of living.`);
    h+=this.raHouseholdCtl();
    h+=this.grid2([this.kpi('✅','Feasible',feas,'var(--green)','Comfortably affordable','pos'),this.kpi('🎯','Conditional',cond,'var(--amber)','Tight but possible','warn'),this.kpi('💰','Income',this.fmtC(income),'var(--blue)','At age '+this.data.retirementAge),this.kpi('📅','Years to Go',ytr+'Y','var(--text)','Until retirement')]);
    h+=this.card(this.ct('🗺 Retirement World Map')+`<div id="hzRetMap" style="height:210px;border-radius:11px;overflow:hidden;border:1px solid var(--border)"></div>`);
    h+=this.card(this.ct('📍 Destinations',this.btn('+ Add','adddest','','o'))+(scored.length?scored.map(l=>this.raCard(l)).join(''):`<div style="color:var(--text3);font-size:12px">No destinations yet — tap “+ Add” to score a city against your retirement income. Your picks sync with desktop.</div>`));
    return h;
  }
  // Add a destination from the shared CITY_DB (same curated data desktop seeds
  // from). Writes straight into state.places so it scores instantly and syncs.
  openAddDest(){
    const db=(typeof CITY_DB!=='undefined')?CITY_DB:[];
    const have=new Set((typeof retirePlaces==='function'?retirePlaces():[]).map(p=>(p.name||'').toLowerCase()+'|'+(p.country||'').toLowerCase()));
    const tiles=db.map((c,i)=>{const added=have.has((c.name||'').toLowerCase()+'|'+(c.country||'').toLowerCase());return `<div ${added?'':`data-act="pickdest" data-i="${i}"`} style="display:flex;align-items:center;gap:11px;padding:10px 0;border-bottom:1px solid var(--border);cursor:${added?'default':'pointer'};opacity:${added?'.45':'1'}"><div style="font-size:20px">${c.flag||'🌍'}</div><div style="flex:1;min-width:0"><div style="font-size:13px;font-weight:600">${this.esc(c.name)}</div><div style="font-size:10px;color:var(--text3)">${this.esc(c.country)} · ${this.esc(c.climate||'')}</div></div>${added?this.chip('sage','ADDED'):`<span style="color:var(--green);font-size:20px;font-weight:700;width:20px;text-align:center">+</span>`}</div>`;}).join('');
    this.sheet('Add Destination',`<div style="max-height:62vh;overflow-y:auto;margin:0 -2px;padding:0 2px">${tiles||'<div style="color:var(--text3);font-size:12px">City list unavailable.</div>'}</div>`,'Pick a city to score it against your retirement income. It syncs with desktop.');
  }
  // Edit a destination's cost of living / local tax / climate / notes. Mutates
  // state.places directly (same fields desktop edits) so both sides re-score.
  openEditDest(id){
    const loc=(typeof retirePlaces==='function'?retirePlaces():[]).find(l=>l.id===id);if(!loc)return;
    const inp='width:100%;background:var(--bg3);border:1px solid var(--border);border-radius:8px;padding:9px 11px;color:var(--text);font-size:13px;font-family:var(--fm)';
    const lbl='display:block;font-size:11px;color:var(--text2);margin-bottom:4px';
    // Cost of living & tax are AI-derived from the Deep Dive, never hand-typed
    // static numbers — so the edit sheet only carries Climate, Notes and Remove.
    const body=`<input type="hidden" id="edId" value="${id}"><div style="display:flex;flex-direction:column;gap:11px">`
      +`<div><label style="${lbl}">Climate</label><input id="edClimate" value="${this.esc(loc.climate||'')}" style="${inp}"></div>`
      +`<div><label style="${lbl}">Notes</label><input id="edNotes" value="${this.esc(loc.notes||'')}" placeholder="Visa, healthcare, anything to remember" style="${inp}"></div>`
      +`</div><div style="margin-top:14px">`+this.btn('Save','savedest','','g')
      +`<button data-act="rmdest" data-id="${id}" style="width:100%;margin-top:8px;background:var(--rose-bg);color:var(--rose-tx);border:1px solid var(--rose-bd);border-radius:8px;padding:10px;font-size:12px;font-weight:600;cursor:pointer">Remove destination</button></div>`;
    this.sheet(`${this.esc(loc.flag||'📍')} ${this.esc(loc.name)}`,body,'Cost of living & tax come from the Deep Dive — re-run it to change them.');
  }
  saveDest(){
    const id=(document.getElementById('edId')||{}).value;if(!id||typeof state==='undefined')return;
    const loc=(state.places||[]).find(l=>l.id===id);if(!loc)return;
    loc.climate=((document.getElementById('edClimate')||{}).value||'').trim()||loc.climate;
    loc.notes=(document.getElementById('edNotes')||{}).value||'';
    if(typeof invalidateSelectors==='function')invalidateSelectors();
    if(typeof save==='function')save();
    this.closeOverlay();this.paint();this.toast('Destination updated ✓');
  }

  // ══════ LIFE WALL ══════
  vLifeWall(){
    const a0=this.data.currentAge,ret=this.data.retirementAge,le=this.data.lifeExp;
    const ch=a0<ret-5?['Wealth Building','var(--green)']:a0<ret?['Glide Path','var(--amber)']:['Retirement','var(--violet)'];
    // Depletion year: the shared retirement simulation's runoutAge — the age the
    // portfolio is exhausted, after which pension alone must cover the budget.
    // From that year the wall "crumbles". null → funds never run dry.
    const nu=this.nums();
    const runout=(nu&&nu.runoutAge!=null&&nu.runoutAge<=le)?Math.round(this.n(nu.runoutAge,0)):null;
    let h=this.ph('OVERVIEW','Life Wall',`Every year from now to ${le}, one brick at a time.`);
    const chapterNote=runout
      ? `<div style="font-size:12px;color:var(--red);font-weight:600;margin-top:7px;line-height:1.4">⚠ Funds run dry at age ${runout} — pension alone won't cover your budget after that.</div>`
      : (nu?`<div style="font-size:12px;color:var(--green);font-weight:600;margin-top:7px">✓ Funds are projected to last through age ${le}.</div>`:'');
    h+=`<div style="position:relative;background:linear-gradient(140deg,var(--bg2),var(--bg1));border:1px solid var(--border2);border-radius:16px;padding:16px;margin-bottom:12px;overflow:hidden"><div style="position:absolute;top:0;left:0;right:0;height:2px;background:linear-gradient(90deg,var(--green),var(--amber),var(--violet)${runout?',var(--red)':''})"></div><div style="font-size:9px;letter-spacing:.1em;color:var(--text3);font-weight:700;text-transform:uppercase;margin-bottom:5px">CURRENT LIFE CHAPTER</div><div style="font-family:var(--fs);font-size:23px;font-weight:600;color:${ch[1]}">${ch[0]}</div><div style="font-size:12px;color:var(--text2);margin-top:3px">Age ${a0} · ${this.today().getFullYear()} · ${ret-a0} years to retirement · ${le-a0} to plan for</div>${chapterNote}</div>`;
    const legend=[['Building','var(--green)'],['Glide path','var(--amber)'],['Retirement','var(--violet)']];
    if(runout)legend.push(['Funds run dry','var(--red)']);
    h+=`<div style="display:flex;gap:13px;flex-wrap:wrap;margin-bottom:12px;font-size:10px;color:var(--text2)">${legend.map(l=>`<span style="display:inline-flex;align-items:center;gap:5px"><span style="width:11px;height:11px;border-radius:3px;background:${l[1]}"></span>${l[0]}</span>`).join('')}</div>`;
    let bricks='';
    for(let age=a0;age<=le;age++){
      const dry=runout&&age>=runout;
      const ph=age<ret-5?['var(--green)','var(--sage-bg)','var(--sage-bd)']:age<ret?['var(--amber)','var(--honey-bg)','var(--honey-bd)']:['var(--violet)','var(--plum-bg)','var(--plum-bd)'];
      const ms=age===ret||age===65||age===le;
      const bg=dry?'var(--rose-bg)':ph[1];
      const bd=dry?(age===runout?'var(--red)':'var(--rose-bd)'):(ms?ph[0]:ph[2]);
      const col=dry?'var(--red)':(ms?ph[0]:'var(--text2)');
      let ring='';
      if(age===a0)ring='box-shadow:0 0 0 2px var(--green);';
      else if(age===runout)ring='box-shadow:0 0 0 2px var(--red);';
      bricks+=`<div data-act="brick" data-age="${age}"${dry?' class="hz-lw-dry"':''} style="position:relative;aspect-ratio:1;border-radius:6px;background:${bg};border:1px solid ${bd};display:flex;align-items:center;justify-content:center;font-family:var(--fm);font-size:10px;font-weight:${(ms||dry)?'700':'500'};color:${col};cursor:pointer;${ring}"><span style="position:relative;z-index:1">${age}</span></div>`;
    }
    const headChips=this.chip('honey','●'+ret+' retire')+(runout?this.chip('rose','⚠ '+runout+' dry'):'');
    const foot=runout
      ? `Tap any brick to see that year's projection. <b style="color:var(--red)">${runout}</b> is the year your portfolio is exhausted and the wall starts to crumble.`
      : `Tap any brick to see that year's projection.`;
    h+=this.card(this.ct('🧱 The Wall',headChips)+`<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:5px">${bricks}</div><div style="font-size:10px;color:var(--text3);margin-top:11px;text-align:center;line-height:1.5">${foot}</div>`);
    return h;
  }
  brickSheet(age){
    const y=age-this.data.currentAge;const retired=age>=this.data.retirementAge;
    const yr=this.today().getFullYear()+y;
    const phase=age<this.data.retirementAge-5?'Wealth Building':age<this.data.retirementAge?'Glide Path':'Retirement';
    // Values from the engine: accumulation years use the projection series;
    // retired years use the drawdown simulation balances (today's money).
    let ne=null,real=null;
    try{const f=this.fe();const proj=f?f.projection.yearly():[];const hit=proj.find(p=>p.age===age)||null;if(hit){ne=this.n(hit.total,0);real=this.n(hit.realTotal,0);}}catch(_){}
    const nu=this.nums();
    const runout=(nu&&nu.runoutAge!=null)?Math.round(this.n(nu.runoutAge,0)):null;
    const dry=!!(runout&&age>=runout);
    let shortMo=0,penMo=0;
    if(retired&&nu&&nu._simResult&&Array.isArray(nu._simResult.labels)){
      const idx=nu._simResult.labels.indexOf(age);
      if(idx>=0){real=this.n(nu._simResult.balData[idx],0);ne=null;shortMo=this.n((nu._simResult.shortfall||[])[idx],0)/12;penMo=this.n((nu._simResult.pensionData||[])[idx],0)/12;}
    }
    if(ne==null&&real==null){const est=this.nestEgg(Math.min(y,this.data.retirementAge-this.data.currentAge));ne=est;real=this.realVal(est,y);}
    const dr=this.retIncome();
    let rows='';
    if(ne!=null)rows+=this.row('Projected nest egg',this.fmtC(ne),'var(--violet)');
    rows+=this.row(retired?"Portfolio (today's money)":"In today's money",this.fmtC(real!=null?real:ne),dry?'var(--red)':'var(--text)');
    if(dry){rows+=this.row('Pension income',this.fmtC(penMo)+' /mo','var(--green)');if(shortMo>0)rows+=this.row('Monthly shortfall','−'+this.fmtC(shortMo)+' /mo','var(--red)');}
    else rows+=retired?this.row('Monthly income',this.fmtC(dr)+' /mo','var(--green)'):this.row('Years from now','+'+y+'Y','var(--amber)');
    rows+=this.row(retired?'Status':'Milestone',dry?'⚠ Funds depleted · pension only':(retired?'Drawing down':(age===this.data.retirementAge?'🎉 Retirement begins':'Accumulating')),dry?'var(--red)':(retired?'var(--violet)':'var(--green)'),true);
    const sub=dry?`Your portfolio is exhausted by this year — only pension income remains, leaving a gap against your budget.`:(retired?'You are drawing on the portfolio in this chapter.':'You are still building the nest egg in this chapter.');
    this.sheet(`Age ${age} · ${yr}`,this.chip(dry?'rose':(retired?'plum':'sage'),dry?'Wall crumbling':phase)+`<div style="margin-top:12px">${rows}</div>`,sub);
  }

  // ══════ JOURNAL ══════
  vJournal(){
    let h=this.ph('LIBRARY','Journal','Decisions and notes, timestamped alongside your numbers.');
    const j=this.data.journal||[];
    h+=this.card(this.ct('📓 Entries',this.btn('+ New','newjournal','','o'))+(j.length?j.map(e=>`<div data-act="openjournal" data-id="${e.id}" style="padding:12px 0;border-bottom:1px solid var(--border);cursor:pointer"><div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">${this.chip(e.tag,e.date)}</div><div style="font-family:var(--fs);font-size:15px;font-weight:600;margin-bottom:4px">${this.esc(e.title)}</div><div style="font-size:12px;color:var(--text2);line-height:1.5;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${this.esc(e.body)}</div></div>`).join(''):`<div style="color:var(--text3);font-size:12px">No entries yet. Tap “+ New” to record a decision.</div>`));
    return h;
  }
  openJournal(id){const e=this.data.journal.find(x=>x.id===id);if(!e)return;this.sheet(e.title,this.chip(e.tag,e.date)+`<div style="margin-top:12px;font-size:13.5px;line-height:1.7;color:var(--text);white-space:pre-wrap">${this.esc(e.body)}</div>`);}
  openNewJournal(){this.sheet('New Journal Entry',`<div style="display:flex;flex-direction:column;gap:10px"><input id="njTitle" placeholder="Title" style="width:100%;background:var(--bg3);border:1px solid var(--border);border-radius:8px;padding:9px 11px;color:var(--text);font-size:14px"><textarea id="njBody" placeholder="What did you decide, and why?" style="width:100%;min-height:110px;background:var(--bg3);border:1px solid var(--border);border-radius:8px;padding:9px 11px;color:var(--text);font-size:13px;line-height:1.5;resize:vertical"></textarea></div><div style="margin-top:14px">${this.btn('Save Entry','savejournal','','g')}</div>`,'Capture the thinking behind a money decision.');}
  saveJournal(){const tEl=document.getElementById('njTitle');const bEl=document.getElementById('njBody');const t=(tEl&&tEl.value||'').trim();if(!t)return this.toast('Enter a title');const b=(bEl&&bEl.value||'').trim();const iso=this.dkeyFull();const disp=this.fmtDate(iso);const id='j'+Date.now();this.data.journal.unshift({id,date:disp,_iso:iso,tag:'info',title:t,body:b});if(typeof state!=='undefined'){if(!Array.isArray(state.journal))state.journal=[];state.journal.unshift({id,date:iso,tag:'reflection',title:t,body:b,content:b});if(typeof save==='function')save();}this.closeOverlay();if(this.data.tab!=='journal')this.go('journal');else this.paint();this.toast('Entry saved ✓');}
  dkeyFull(){const n=new Date();return n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0');}

  // ══════ VAULT ══════
  vVault(){
    const v=this.data.vault||[];const total=v.length;
    let h=this.ph('LIBRARY','Vault','Documents, statements and AI reports — encrypted at rest.');
    h+=this.banner('info',`<b>${total} items</b> in your encrypted vault. Upload files or save analyses from anywhere in the app with <b>🗄 Save to Vault</b>.`);
    h+=this.card(this.ct('🗄 Items',this.btn('⬆ Upload','upload','','o'))+(v.length?v.map(x=>`<div data-act="openvault" data-id="${x.id}" style="display:flex;align-items:center;gap:11px;padding:10px 0;border-bottom:1px solid var(--border);cursor:pointer"><div style="width:38px;height:38px;border-radius:9px;background:var(--${x.tone}-bg);border:1px solid var(--${x.tone}-bd);display:flex;align-items:center;justify-content:center;font-size:17px;flex-shrink:0">${x.icon}</div><div style="flex:1;min-width:0"><div style="font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${this.esc(x.title)}</div><div style="font-size:10.5px;color:var(--text3);font-family:var(--fm)">${x.type} · ${x.date}</div></div><div style="text-align:right;flex-shrink:0"><div style="font-family:var(--fm);font-size:11px;color:var(--text2)">${x.size}</div><span style="color:var(--text3);font-size:14px">›</span></div></div>`).join(''):`<div style="color:var(--text3);font-size:12px">Your vault is empty.</div>`));
    return h;
  }

  // ══════ SETTINGS ══════
  vSettings(){
    let h=this.ph('SYSTEM','Settings','Profile, assumptions and appearance. Powers every AI analysis.');
    h+=this.syncCard();
    h+=this.card(this.ct('🪪 Profile & Context')+this.srow('Citizenship',`<input value="${this.esc(this.data.citizenship)}" data-model="s:citizenship" style="${this.inpS(150)}">`)+this.srow('Home Base',`<input value="${this.esc(this.data.homeBase)}" data-model="s:homeBase" style="${this.inpS(150)}">`)+this.srow('Current Age',`<input type="number" value="${this.data.currentAge}" data-model="n:currentAge" style="${this.inpS(70)}">`)+this.srow('Retirement Age',`<input type="number" value="${this.data.retirementAge}" data-model="n:retirementAge" style="${this.inpS(70)}">`)+this.srow('Life Expectancy',`<input type="number" value="${this.data.lifeExp}" data-model="n:lifeExp" style="${this.inpS(70)}">`,true));
    h+=this.card(this.ct('📊 Assumptions')+this.srow('Portfolio Growth %',`<input type="number" step=".5" value="${this.data.growthRate}" data-model="n:growthRate" style="${this.inpS(70)}">`)+this.srow('Inflation %',`<input type="number" step=".5" value="${this.data.inflationRate}" data-model="n:inflationRate" style="${this.inpS(70)}">`)+this.srow('Post-Retire Growth %',`<input type="number" step=".5" value="${this.data.postRetGrowth}" data-model="n:postRetGrowth" style="${this.inpS(70)}">`)+this.srow('Savings Tax %',`<input type="number" value="${this.data.withdrawTaxRate}" data-model="n:withdrawTaxRate" style="${this.inpS(70)}">`,true));
    const aiKey=(typeof state!=='undefined'&&state.aiKeys&&state.aiKeys.claude)||'';
    h+=this.card(this.ct('✦ New look')+`<div style="font-size:11.5px;color:var(--text2);line-height:1.55;margin-bottom:10px">Horizon has a new, calmer look with an assistant that prepares changes for you to approve.</div><button type="button" onclick="if(typeof nlSetLook==='function')nlSetLook(true)" style="background:var(--green);color:#000;border:none;border-radius:8px;padding:10px 14px;font-weight:700;font-size:13px">Try the new Horizon</button>`);
    h+=this.card(this.ct('✦ AI Key')+`<div style="font-size:11.5px;color:var(--text2);line-height:1.55;margin-bottom:10px">Paste your Claude API key to power the AI advisor and the full-analysis reports on this device. Stored locally, never synced.</div><input id="hz-ai-key" type="password" autocapitalize="none" autocorrect="off" spellcheck="false" value="${this.esc(aiKey)}" placeholder="sk-ant-…" oninput="(function(v){if(typeof state!=='undefined'){if(!state.aiKeys)state.aiKeys={};state.aiKeys.claude=v.trim();if(typeof save==='function')save();}})(this.value)" style="width:100%;background:var(--bg3);border:1px solid var(--border);border-radius:8px;padding:10px 11px;color:var(--text);font-family:var(--fm);font-size:13px">${aiKey?`<div style="font-size:10.5px;color:var(--green);margin-top:8px">✓ Key set — AI analysis enabled</div>`:''}`);
    h+=this.card(this.ct('🎨 Appearance')+this.srow('Currency',this.seg('currency',[['SEK','kr'],['USD','$'],['EUR','€'],['KES','KSh']]))+this.srow('Language',this.seg('lang',[['EN','EN'],['SV','SV']]))+this.srow('Theme',`<button data-act="theme" style="background:var(--bg4);border:1px solid var(--border2);color:var(--text);border-radius:7px;padding:6px 12px;font-size:11px;cursor:pointer">${this.data.theme==='dark'?'☀ Switch to Light':'☾ Switch to Dark'}</button>`,true));
    h+=this.card(this.ct('💱 Exchange Rates',this.chip('sage','● Live FX pending'))+['USD','EUR','KES'].map((k,i)=>this.srow(k+' per SEK',`<input type="number" step=".001" value="${this.data.exchangeRates[k]}" data-model="fx:${k}" style="${this.inpS(90)}">`,i===2)).join(''));
    h+=this.card(this.ct('🏦 Connections')+`<div style="display:flex;gap:8px;flex-wrap:wrap">${this.btn('🏦 Connect Bank (PSD2)','bank','','o')}${this.btn('📥 Import CSV','csv','','o')}${this.btn('📊 Load Demo Data','demo','','o')}</div>`);
    h+=this.card(this.ct('💾 Data')+`<div style="display:flex;gap:8px;flex-wrap:wrap">${this.btn('⬇ Export JSON','export','','o')}${this.btn('⬆ Import','import','','o')}<button data-act="reset" style="background:var(--rose-bg);color:var(--rose-tx);border:1px solid var(--rose-bd);border-radius:8px;font-size:11px;font-weight:600;padding:6px 11px;cursor:pointer">⚠ Reset</button></div>`);
    h+=`<div style="text-align:center;color:var(--text3);font-size:10px;font-family:var(--fm);margin-top:6px">HORIZON FINANCE OS · mobile</div>`;
    return h;
  }
  // Cloud Sync card — reuses the app's real sync engine (Supabase Auth + RLS).
  // Credential entry (email + password) happens through the shared sign-in gate
  // overlay so the mobile card only needs project config + account actions; that
  // also keeps its element ids unique (hz-sync-*), never colliding with the
  // hidden desktop Settings card or the gate.
  syncCard(){
    const s=(typeof state!=='undefined'&&state.sync)||{};
    const configured=(typeof syncConfigured==='function')?syncConfigured():!!(s.enabled&&s.url&&s.anonKey);
    const user=(typeof _syncUser!=='undefined')?_syncUser:null;
    const inp='width:100%;background:var(--bg3);border:1px solid var(--border);border-radius:8px;padding:10px 11px;color:var(--text);font-size:13px;margin-bottom:10px;font-family:var(--fm)';
    const RAW='autocapitalize="none" autocorrect="off" autocomplete="off" spellcheck="false"';
    const gBtn='background:var(--green);color:var(--bg0);border:none;border-radius:8px;font-size:12px;font-weight:700;padding:10px 14px;cursor:pointer;width:100%';
    if(!configured){
      return this.card(this.ct('☁️ Cloud Sync')+
        `<div style="font-size:11.5px;color:var(--text2);line-height:1.55;margin-bottom:12px">Use the same data on your phone and desktop. Paste your Supabase project details, then sign in with your email on each device.</div>`+
        `<label style="display:block;font-size:11px;color:var(--text2);margin-bottom:4px">Supabase Project URL</label><input ${RAW} id="hz-sync-url" value="${this.esc(s.url||'')}" placeholder="https://YOUR-PROJECT.supabase.co" oninput="syncField('url',this.value)" style="${inp}">`+
        `<label style="display:block;font-size:11px;color:var(--text2);margin-bottom:4px">Supabase anon key <span style="color:var(--text3);font-size:10px">(public)</span></label><input ${RAW} id="hz-sync-key" value="${this.esc(s.anonKey||'')}" placeholder="eyJhbGci…" oninput="syncField('anonKey',this.value)" style="${inp}">`+
        `<button onclick="syncConnect()" style="${gBtn}">Connect</button>`+
        `<div style="font-size:10.5px;color:var(--text3);line-height:1.5;margin-top:10px">New to this? Open <b>Settings → Cloud Sync</b> on desktop for the one-time Supabase setup guide.</div>`);
    }
    let host=''; try{host=new URL(s.url).host;}catch(_){host=s.url||'';}
    if(!user){
      return this.card(this.ct('☁️ Cloud Sync&nbsp;'+this.chip('info','SIGN IN'))+
        `<div style="font-size:12px;color:var(--text2);margin-bottom:12px">Project <b style="font-family:var(--fm)">${this.esc(host)}</b></div>`+
        (s.lastError?`<div style="font-size:11px;color:var(--red);margin-bottom:10px;line-height:1.5">⚠ ${this.esc(s.lastError)}</div>`:'')+
        `<button onclick="_syncShowGate()" style="${gBtn};margin-bottom:8px">Sign in / Create account</button>`+
        `<button onclick="syncDisconnect()" style="background:transparent;color:var(--text3);border:1px solid var(--border);border-radius:8px;font-size:11px;font-weight:600;padding:9px 12px;cursor:pointer;width:100%">Use this device offline (disconnect)</button>`);
    }
    const last=s.lastSyncAt?new Date(s.lastSyncAt).toLocaleString(state.lang==='sv'?'sv-SE':undefined):'';
    const status=s.lastError?`<span style="color:var(--red)">⚠ ${this.esc(s.lastError)}</span>`:s.pendingPush?`<span style="color:var(--amber)">● Pending upload…</span>`:(last?`<span style="color:var(--green)">✓ Synced · ${this.esc(last)}</span>`:`<span style="color:var(--text3)">Connected</span>`);
    const email=(user&&user.email)||s.email||'';
    return this.card(this.ct('☁️ Cloud Sync&nbsp;'+this.chip('sage','SIGNED IN'))+
      `<div style="font-size:12px;color:var(--text2);line-height:1.55;margin-bottom:12px">Signed in as <b style="color:var(--text)">${this.esc(email)}</b> · <b style="font-family:var(--fm)">${this.esc(host)}</b><br>${status}</div>`+
      `<div style="display:flex;gap:10px;align-items:center;margin-bottom:11px"><button onclick="syncNowClick(this)" style="background:var(--green);color:var(--bg0);border:none;border-radius:8px;font-size:11px;font-weight:700;padding:9px 13px;cursor:pointer">↻ Sync now</button><label style="margin-left:auto;display:inline-flex;align-items:center;gap:7px;font-size:11.5px;color:var(--text2)"><input type="checkbox" class="hz-chk" ${s.autoSync?'checked':''} onchange="syncToggleAuto(this.checked)">Auto-sync</label></div>`+
      `<div style="display:flex;gap:8px"><button onclick="syncSignOut()" style="background:var(--bg4);color:var(--text);border:1px solid var(--border2);border-radius:8px;font-size:11px;font-weight:600;padding:8px 13px;cursor:pointer">Sign out</button><button onclick="syncDisconnect()" style="background:var(--rose-bg);color:var(--rose-tx);border:1px solid var(--rose-bd);border-radius:8px;font-size:11px;font-weight:600;padding:8px 13px;cursor:pointer;margin-left:auto">Disconnect</button></div>`);
  }

  // ══════ CHARTS ══════
  // animation:false — every mobile chart is destroy()+new Chart() on each
  // paint() (a scenario tap, lens toggle, or field edit repaints the whole
  // tab), so Chart.js's default entrance animation would replay on every
  // interaction and read as a stutter/flicker. Disabling it makes repaints
  // redraw instantly. resize animation is likewise off to avoid reflow jank.
  chOpts(extra){return Object.assign({responsive:true,maintainAspectRatio:false,animation:false,animations:{colors:false,x:false,y:false},transitions:{resize:{animation:{duration:0}}},plugins:{legend:{display:false}}},extra);}
  cc(){const g=getComputedStyle(this.root);return {t3:g.getPropertyValue('--text3').trim()||'#3d506e',t2:g.getPropertyValue('--text2').trim()||'#7a8fb0',grid:this.data.theme==='dark'?'#1a2640':'#D6CFBF'};}
  chartDash(){this.whenLib(()=>window.Chart,()=>{const list=this.m12();const labs=[],net=[];if(list.length){list.forEach(m=>{labs.push(this.MN[(+m.key.slice(5,7))-1]);net.push(Math.round(this.n(m.pureIncome,0)-this.n(m.pureExpenses,0)));});}else{const now=this.today();for(let i=0;i<12;i++){const d=this.addMonths(now,i);labs.push(this.MN[d.getMonth()]);net.push(Math.round(this.disp()));}}const c=this.cc();const ctx=document.getElementById('hzDashChart');if(!ctx)return;if(this.charts.dash)this.charts.dash.destroy();this.charts.dash=new Chart(ctx,{type:'bar',data:{labels:labs,datasets:[{data:net,backgroundColor:net.map(v=>v>=0?'#00e8a055':'#ff4d6d55'),borderColor:net.map(v=>v>=0?'#00e8a0':'#ff4d6d'),borderWidth:1,borderRadius:4}]},options:this.chOpts({plugins:{legend:{display:false},tooltip:{callbacks:{label:ctx=>this.fmtC(ctx.parsed.y)}}},scales:{x:{ticks:{color:c.t3,font:{size:9}},grid:{display:false}},y:{ticks:{color:c.t3,font:{size:9},callback:v=>this.fmtC(v)},grid:{color:c.grid}}}})});});}
  chartSpend(){this.whenLib(()=>window.Chart,()=>{const M=this.spendMetrics();if(!M||!M.cats.length)return;const top=M.cats.slice(0,8);const labs=top.map(x=>x[0]),vals=top.map(x=>x[1]);const cols=['#00e8a0','#4d9fff','#f5a623','#8b5cf6','#00d4ff','#ec4899','#ff4d6d','#7a8fb0'];const c=this.cc();const ctx=document.getElementById('hzSpendChart');if(!ctx)return;if(this.charts.spend)this.charts.spend.destroy();this.charts.spend=new Chart(ctx,{type:'doughnut',data:{labels:labs,datasets:[{data:vals,backgroundColor:cols,borderColor:getComputedStyle(this.root).getPropertyValue('--bg2').trim(),borderWidth:2}]},options:this.chOpts({cutout:'62%',plugins:{legend:{display:true,position:'right',labels:{color:c.t2,font:{size:9},boxWidth:8,padding:6}},tooltip:{callbacks:{label:ctx=>` ${ctx.label}: ${this.fmtC(ctx.parsed)}`}}}})});});}
  chartForecast(){this.whenLib(()=>window.Chart,()=>{const list=this.m12();const labs=[],inc=[],exp=[];if(list.length){list.forEach(m=>{labs.push(this.MN[(+m.key.slice(5,7))-1]);inc.push(Math.round(this.n(m.pureIncome,0)));exp.push(Math.round(this.n(m.pureExpenses,0)));});}else{const now=this.today();for(let i=0;i<12;i++){const d=this.addMonths(now,i);labs.push(this.MN[d.getMonth()]);inc.push(Math.round(this.ti()));exp.push(Math.round(this.te()));}}const c=this.cc();const ctx=document.getElementById('hzForecastChart');if(!ctx)return;if(this.charts.fc)this.charts.fc.destroy();this.charts.fc=new Chart(ctx,{type:'line',data:{labels:labs,datasets:[{label:'Income',data:inc,borderColor:'#00e8a0',backgroundColor:'#00e8a015',fill:true,tension:.3,pointRadius:0},{label:'Expenses',data:exp,borderColor:'#ff4d6d',backgroundColor:'#ff4d6d10',fill:true,tension:.3,pointRadius:0}]},options:this.chOpts({plugins:{legend:{display:true,labels:{color:c.t2,font:{size:9},boxWidth:8}},tooltip:{callbacks:{label:ctx=>` ${ctx.dataset.label}: ${this.fmtC(ctx.parsed.y)}`}}},scales:{x:{ticks:{color:c.t3,font:{size:9}},grid:{display:false}},y:{ticks:{color:c.t3,font:{size:9},callback:v=>this.fmtC(v)},grid:{color:c.grid}}}})});});}
  // Nest-egg growth. Values are plotted in NATIVE kr and both axis and tooltip
  // format through fmtC, so the chart converts to — and shows the sign of — the
  // currency chosen across the app (previously it plotted raw kr/1e6 with a
  // bare "M", ignoring the selected currency).
  chartNest(){this.whenLib(()=>window.Chart,()=>{let labs=[],data=[];try{const f=this.fe();const proj=f?f.projection.yearly():null;if(proj&&proj.length){proj.forEach(p=>{labs.push(p.age!=null?p.age:p.year);data.push(Math.round(this.n(this.data.retLens==='today'?p.realTotal:p.total,0)));});}}catch(_){}
    if(!labs.length){const ytr=this.data.retirementAge-this.data.currentAge;const step=Math.max(1,Math.floor(ytr/18));for(let y=0;y<=ytr;y+=step){let t=this.nestEgg(y);if(this.data.retLens==='today')t=this.realVal(t,y);data.push(Math.round(t));labs.push(this.data.currentAge+y);}}
    const c=this.cc();const ctx=document.getElementById('hzNestChart');if(!ctx)return;if(this.charts.nest)this.charts.nest.destroy();this.charts.nest=new Chart(ctx,{type:'line',data:{labels:labs,datasets:[{data,borderColor:'#8b5cf6',backgroundColor:'#8b5cf618',fill:true,tension:.4,pointRadius:0}]},options:this.chOpts({plugins:{legend:{display:false},tooltip:{callbacks:{label:ctx=>this.fmtC(ctx.parsed.y)}}},scales:{x:{ticks:{color:c.t3,font:{size:9}},grid:{display:false}},y:{ticks:{color:c.t3,font:{size:9},maxTicksLimit:6,callback:v=>this.fmtC(v)},grid:{color:c.grid}}}})});});}
  // Fun fund · 12-month balance outlook — mirror of the desktop chart. Each
  // bar is the carry-forward ending balance 12 months ahead of that month
  // (engine balanceBars). Green = surplus, red = a planned trip pushes the
  // fund into deficit. Native-kr values plotted; axis labels convert to the
  // display currency, exactly like the app's other charts.
  chartFFBal(){this.whenLib(()=>window.Chart,()=>{const s=this.ffSummary();if(!s)return;const bars=(s.balanceBars||[]).map(v=>Math.round(this.n(v,0)));const wm=s.windowMonths||[];const labs=wm.length?wm.map(m=>this.MN[(+String(m.key).slice(5,7))-1]||''):bars.map((_,i)=>this.MN[(this.today().getMonth()+i)%12]);const c=this.cc();const ctx=document.getElementById('hzFFBalChart');if(!ctx)return;if(this.charts.ffbal)this.charts.ffbal.destroy();this.charts.ffbal=new Chart(ctx,{type:'bar',data:{labels:labs,datasets:[{data:bars,backgroundColor:bars.map(v=>v>=0?'#00e8a055':'#ff4d6d55'),borderColor:bars.map(v=>v>=0?'#00e8a0':'#ff4d6d'),borderWidth:1.5,borderRadius:3}]},options:this.chOpts({plugins:{legend:{display:false},tooltip:{callbacks:{label:ctx=>this.fmtC(ctx.parsed.y)}}},scales:{x:{ticks:{color:c.t3,font:{size:9},maxTicksLimit:12},grid:{display:false}},y:{ticks:{color:c.t3,font:{size:9},callback:v=>this.fmtC(v)},grid:{color:c.grid}}}})});});}
  initVacMap(){this.whenLib(()=>window.L&&document.getElementById('hzVacMap'),()=>{if(this.vacMap){this.vacMap.remove();this.vacMap=null;}const el=document.getElementById('hzVacMap');if(!el)return;this.vacMap=L.map(el,{zoomControl:false}).setView([20,20],1);L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'}).addTo(this.vacMap);this.PULSE.forEach(d=>{const m=L.circleMarker([d.lat,d.lng],{radius:8,fillColor:d.col,color:d.col,fillOpacity:.8,weight:2});m.bindPopup(`<strong>${d.flag} ${d.dest}</strong><br>${d.cost}`);m.addTo(this.vacMap);});setTimeout(()=>this.vacMap&&this.vacMap.invalidateSize(),140);});}
  initRetMap(){this.whenLib(()=>window.L&&document.getElementById('hzRetMap'),()=>{if(this.retMap){this.retMap.remove();this.retMap=null;}const el=document.getElementById('hzRetMap');if(!el)return;this.retMap=L.map(el,{zoomControl:false}).setView([25,10],1);L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'}).addTo(this.retMap);this.raScored().forEach(l=>{if(!l.lat&&!l.lng)return;const col={feasible:'#00e8a0',conditional:'#f5a623',infeasible:'#ff4d6d'}[l.verdict]||'#7a8fb0';const m=L.circleMarker([l.lat,l.lng],{radius:9,fillColor:col,color:col,fillOpacity:.8,weight:2});m.bindPopup(`<strong>${this.esc(l.flag||'')} ${this.esc(l.name)}</strong><br>${this.fmtC(this.n(l.costOfLiving,0))}/mo · surplus ${this.fmtC(this.n(l.surplus,0))}`);m.addTo(this.retMap);});setTimeout(()=>this.retMap&&this.retMap.invalidateSize(),140);});}

  // ══════ EVENTS ══════
  onClick(e){const el=e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;const d=el.dataset;
    if(a==='nav')return this.go(d.t);
    if(a==='month'){this.data.selectedMonth=d.k;return this.paint();}
    if(a==='clearov'){const k=this.data.selectedMonth||this.dkey();if(typeof state!=='undefined'&&state.monthlyOverrides)delete state.monthlyOverrides[k];this.mSave();return this.paint();}
    if(a==='addline'){const k=this.data.selectedMonth||this.dkey();this.ovField(k,d.t).push({id:this.newId(),name:'',amount:0,type:d.t==='income'?'fixed':'variable'});this.mSave();return this.paint();}
    if(a==='rmline'){const k=this.data.selectedMonth||this.dkey();const fld=(d.t==='income')?'income':'expenses';this.ovField(k,d.t);state.monthlyOverrides[k][fld]=state.monthlyOverrides[k][fld].filter(i=>i.id!==d.id);this.mSave();return this.paint();}
    if(a==='togpaid'){const k=this.data.selectedMonth||this.dkey();if(typeof state!=='undefined'){if(!state.paidFlags)state.paidFlags={};if(!state.paidFlags[k])state.paidFlags[k]={};if(state.paidFlags[k][d.id])delete state.paidFlags[k][d.id];else state.paidFlags[k][d.id]=true;this.mSave();}return this.paint();}
    if(a==='retscen'){if(typeof state!=='undefined'){state.retirementScenario=d.id;this.mSave();}return this.paint();}
    if(a==='penadd'){this.data.externalAssets.push({id:this.newId(),name:'New pension',balance:0,growthRate:0,monthlyContribution:0,accountType:'standard',taxRate:0,assetType:'pension',monthlyPayout:0,startAge:this.data.retirementAge});this.retOpen=this.retOpen||{};this.retOpen.pension=true;this.persist();return this.paint();}
    if(a==='assetadd'){this.data.externalAssets.push({id:this.newId(),name:'New asset',balance:0,growthRate:this.data.growthRate,monthlyContribution:0,accountType:'standard',taxRate:30,assetType:'investment'});this.retOpen=this.retOpen||{};this.retOpen.assets=true;this.persist();return this.paint();}
    if(a==='assetrm'){this.data.externalAssets=this.data.externalAssets.filter(x=>x.id!==d.id);this.persist();return this.paint();}
    // Collapsible retirement cards (Expenses / Pension / Investments): toggle
    // open↔collapsed. Default is open, so first tap collapses.
    if(a==='cardtog'){this.retOpen=this.retOpen||{};this.retOpen[d.id]=(this.retOpen[d.id]===false)?true:false;return this.paint();}
    // Monthly Retirement Expenses editing — writes straight into the shared
    // desktop model state.retirementExpenses (persist() does not touch it).
    if(a==='rexpadd'){if(typeof state!=='undefined'){if(!Array.isArray(state.retirementExpenses))state.retirementExpenses=[];state.retirementExpenses.push({id:this.newId(),name:'New expense',amount:0,type:'variable',icon:'💸'});this.mSave();}this.retOpen=this.retOpen||{};this.retOpen.rexp=true;return this.paint();}
    if(a==='rexprm'){if(typeof state!=='undefined'&&Array.isArray(state.retirementExpenses)){state.retirementExpenses=state.retirementExpenses.filter(x=>x.id!==d.id);this.mSave();}return this.paint();}
    if(a==='rexptype'){if(typeof state!=='undefined'&&Array.isArray(state.retirementExpenses)){const it=state.retirementExpenses.find(x=>x.id===d.id);if(it)it.type=(it.type==='fixed')?'variable':'fixed';this.mSave();}return this.paint();}
    if(a==='lens'){this.data.retLens=d.l;this.persist();return this.paint();}
    if(a==='pickdest'){const db=(typeof CITY_DB!=='undefined')?CITY_DB:[];const c=db[+d.i];if(c&&typeof state!=='undefined'){if(!Array.isArray(state.places))state.places=[];const key=(c.name||'').toLowerCase()+'|'+(c.country||'').toLowerCase();if(!state.places.some(p=>(p.kind||'retirement')==='retirement'&&((p.name||'').toLowerCase()+'|'+(p.country||'').toLowerCase())===key)){state.places.push({id:this.newId(),kind:'retirement',name:c.name,country:c.country||'',flag:c.flag||'🌍',costOfLiving:this.n(c.costOfLiving,40000),taxRate:this.n(c.taxRate,15),climate:c.climate||'Temperate',healthcare:c.healthcare||'Good',infrastructure:c.infrastructure||'Good',medianMonthlyIncome:c.medianMonthlyIncome||null,notes:'',lat:this.n(c.lat,0),lng:this.n(c.lng,0)});if(typeof save==='function')save();}}this.closeOverlay();this.paint();return this.toast('Destination added ✓');}
    if(a==='editdest')return this.openEditDest(d.id);
    if(a==='rahh')return this.setHousehold(+d.n);
    if(a==='ddrun')return this.runLocDeepDive(d.id);
    if(a==='ddview')return this.openLocReport(d.id);
    if(a==='savedest')return this.saveDest();
    if(a==='rmdest'){if(typeof state!=='undefined'&&Array.isArray(state.places)){state.places=state.places.filter(l=>l.id!==d.id);if(typeof save==='function')save();}this.closeOverlay();this.paint();return this.toast('Destination removed');}
    if(a==='theme')return this.toggleTheme();
    if(a==='seg'){this.data[d.model]=d.v;this.persist();return this.paint();}
    if(a==='rmtrip'){if(typeof state!=='undefined'&&Array.isArray(state.trips)){state.trips=state.trips.filter(t=>t.id!==d.id);if(typeof save==='function')save();}this.data.savedTrips=this.seedTrips((typeof state!=='undefined'&&state.trips)||[]);this.closeOverlay();this.persist();return this.paint();}
    if(a==='edittrip')return this.openTrip(d.id);
    if(a==='dashrun')return this.runReport('runDashboardAIReport');
    if(a==='dashvault'){if(typeof saveDashboardReportToVault==='function'){try{saveDashboardReportToVault();}catch(_){}this.toast('Saved to Vault ✓');}return;}
    if(a==='spendrun')return this.runReport('siGenerateSummary');
    if(a==='spendvault'){if(typeof siSaveToVault==='function'){try{siSaveToVault();}catch(_){}this.toast('Saved to Vault ✓');}return;}
    if(a==='trip')return this.openTrip();
    if(a==='adddest')return this.openAddDest();
    if(a==='bank')return this.openBank();
    if(a==='ai'||a==='aichat')return this.openChat();
    if(a==='csv')return this.toast('Upload your bank CSV in Spend Insights on desktop');
    if(a==='demo'){if(typeof state!=='undefined'&&typeof DEMO_TRANSACTIONS!=='undefined'){state.bankConnected=true;state.bankMode='demo';state.transactions=[...DEMO_TRANSACTIONS];state.spendInsights=null;this.persist();this.closeOverlay();if(this.data.tab!=='spend')this.go('spend');else this.paint();return this.toast('Demo transactions loaded ✓');}return this.toast('Demo data unavailable');}
    if(a==='export')return this.doExport();
    if(a==='import')return this.toast('Use Settings → Data on desktop to import a backup');
    if(a==='reset')return this.toast('Reset lives in desktop Settings for safety');
    if(a==='brick')return this.brickSheet(+d.age);
    if(a==='openjournal')return this.openJournal(d.id);
    if(a==='newjournal')return this.openNewJournal();
    if(a==='savejournal')return this.saveJournal();
    if(a==='openvault')return this.toast('Open this document on desktop to view it');
    if(a==='upload')return this.toast('Save analyses to your vault from any AI report');
    if(a==='closeov')return this.closeOverlay();
    if(a==='savetrip')return this.saveTrip();
    if(a==='morenav')return this.go(d.t);
  }
  onChange(e){const el=e.target.closest('[data-model]');if(!el)return;this.commit(el.dataset.model,el.value);this.persist();if(el.tagName==='SELECT'){try{el.blur();}catch(_){}}this.schedulePaint();}
  // Repaint after an edit, but NEVER while the user is inside another field.
  // The old handler repainted (non-silently) one tick after every blur: tapping
  // from box A into box B rebuilt the DOM under B — focus lost, keyboard
  // closed, in-progress typing wiped, scroll jumped to top. That was the
  // "typed values revert" bug across the expense, pension and asset cards.
  // Now: if focus moved into another input/select/textarea we mark the repaint
  // pending and flush it on focusout (see mount); otherwise repaint silently
  // (paint(true) preserves scroll). Values themselves are safe regardless —
  // onInput live-commits every keystroke to state.
  schedulePaint(){clearTimeout(this._chgT);this._chgT=setTimeout(()=>{const ae=document.activeElement;if(ae&&this.body.contains(ae)&&ae.matches&&ae.matches('input,select,textarea')){this._paintPending=true;return;}this._paintPending=false;this.paint(true);},0);}
  flushPendingPaint(){if(!this._paintPending)return;setTimeout(()=>{const ae=document.activeElement;if(ae&&this.body.contains(ae)&&ae.matches&&ae.matches('input,select,textarea'))return;if(!this._paintPending)return;this._paintPending=false;try{this.paint(true);}catch(_){}},0);}
  onInput(e){const s=e.target.closest('[data-slider]');if(s){this.data[s.dataset.slider]=+s.value;const b=this.vacBudget(+s.value);const mv=document.getElementById('hzMV');const bl=document.getElementById('hzBL');const ti=document.getElementById('hzTiers');if(mv)mv.textContent=s.value;if(bl){bl.textContent=`${s.value} months = ${this.fmt(b)} available after trips`;bl.style.color=b<0?'var(--red)':'var(--text2)';}if(ti)ti.innerHTML=this.tiers(b);clearTimeout(this._st);this._st=setTimeout(()=>this.persist(),400);return;}
    // Live-commit every keystroke on data-model fields (desktop's commit-render
    // pattern): state always holds exactly what's typed, so no repaint or
    // navigation can ever lose an entry. Persist is debounced; no repaint here.
    const el=e.target.closest('[data-model]');if(el){this.commit(el.dataset.model,el.value);clearTimeout(this._ipT);this._ipT=setTimeout(()=>this.persist(),400);}}
  commit(model,val){const p=model.split(':');const num=parseFloat(val);
    // Month edits (savings / mamt / mname) write straight into the
    // desktop-format state.monthlyOverrides — the exact structure the
    // desktop Monthly Review edits — so overrides round-trip both ways.
    if(p[0]==='savings'){const k=this.data.selectedMonth||this.dkey();if(typeof state!=='undefined'){if(!state.monthlyOverrides)state.monthlyOverrides={};if(!state.monthlyOverrides[k])state.monthlyOverrides[k]={};state.monthlyOverrides[k].savings=this.n(num,0)/this.crate();}}
    else if(p[0]==='mamt'){const k=this.data.selectedMonth||this.dkey();const it=this.ovField(k,p[1]).find(i=>i.id===p[2]);if(it)it.amount=this.n(num,0)/this.crate();}
    else if(p[0]==='mname'){const k=this.data.selectedMonth||this.dkey();const it=this.ovField(k,p[1]).find(i=>i.id===p[2]);if(it)it.name=val;}
    else if(p[0]==='abal'){const a=this.data.externalAssets.find(x=>x.id===p[1]);if(a)a.balance=this.n(num,0)/this.crate();}
    else if(p[0]==='acon'){const a=this.data.externalAssets.find(x=>x.id===p[1]);if(a)a.monthlyContribution=this.n(num,0)/this.crate();}
    else if(p[0]==='agro'){const a=this.data.externalAssets.find(x=>x.id===p[1]);if(a)a.growthRate=this.n(num,0);}
    else if(p[0]==='aname'){const a=this.data.externalAssets.find(x=>x.id===p[1]);if(a)a.name=val;}
    else if(p[0]==='ppay'){const a=this.data.externalAssets.find(x=>x.id===p[1]);if(a)a.monthlyPayout=this.n(num,0)/this.crate();}
    else if(p[0]==='pstart'){const a=this.data.externalAssets.find(x=>x.id===p[1]);if(a)a.startAge=this.n(num,this.data.retirementAge);}
    else if(p[0]==='rexpname'){if(typeof state!=='undefined'&&Array.isArray(state.retirementExpenses)){const it=state.retirementExpenses.find(x=>x.id===p[1]);if(it)it.name=val;}}
    else if(p[0]==='rexpamt'){if(typeof state!=='undefined'&&Array.isArray(state.retirementExpenses)){const it=state.retirementExpenses.find(x=>x.id===p[1]);if(it)it.amount=this.n(num,0)/this.crate();}}
    else if(p[0]==='target'){this.data.targetBudget=val;}
    else if(p[0]==='n'){this.data[p[1]]=this.n(num,0);}
    else if(p[0]==='s'){this.data[p[1]]=val;}
    else if(p[0]==='fx'){this.data.exchangeRates[p[1]]=this.n(num,0);}
    else if(p[0]==='prop'){this.data.property[p[1]]=this.n(num,0);if(p[1]==='value')this.data.netWorth.property=this.n(num,0);if(p[1]==='mortgage')this.data.netWorth.mortgage=this.n(num,0);}
  }
  doExport(){try{const {aiKeys,...rest}=state;/* API keys never go into a backup file */const blob=new Blob([JSON.stringify(rest,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='horizon-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);this.toast('Exported horizon-backup.json');}catch(_){this.toast('Export failed');}}

  // ══════ OVERLAYS / SHEETS ══════
  // While a sheet is open the page behind it is locked so it can't scroll
  // under the user's finger; closing restores it.
  closeOverlay(){this.overlay.style.display='none';this.overlay.innerHTML='';if(this.body)this.body.style.overflowY='';}
  sheet(title,body,sub){this.overlay.style.display='block';if(this.body)this.body.style.overflowY='hidden';this.overlay.innerHTML=`<div data-act="closeov" style="position:absolute;inset:0;background:rgba(0,0,0,.6);backdrop-filter:blur(2px);-webkit-backdrop-filter:blur(2px)"></div><div class="hz-sb" style="position:absolute;left:0;right:0;bottom:0;max-height:82%;overflow-y:auto;background:var(--bg1);border-top:1px solid var(--border2);border-radius:22px 22px 0 0;padding:8px 18px calc(env(safe-area-inset-bottom, 0px) + 26px);animation:hzsheet .3s cubic-bezier(.2,.8,.2,1)"><div style="width:38px;height:4px;border-radius:3px;background:var(--border2);margin:6px auto 14px"></div><div style="display:flex;align-items:center;gap:10px;margin-bottom:${sub?'4px':'14px'}"><div style="font-family:var(--fs);font-size:19px;font-weight:600;flex:1">${title}</div><button data-act="closeov" style="width:30px;height:30px;border-radius:8px;border:1px solid var(--border);background:var(--bg3);color:var(--text2);font-size:13px;cursor:pointer">✕</button></div>${sub?`<div style="font-size:12px;color:var(--text2);margin-bottom:14px;line-height:1.5">${sub}</div>`:''}${body}</div>`;hzSvDom(this.overlay);}
  openMore(){this.sheet('More','<div style="display:flex;flex-direction:column;gap:6px">'+this.MORE.map(m=>`<button data-act="morenav" data-t="${m[0]}" style="display:flex;align-items:center;gap:13px;background:var(--bg2);border:1px solid var(--border);border-radius:12px;padding:13px 14px;color:var(--text);cursor:pointer;text-align:left"><span style="font-size:20px;width:26px;text-align:center">${m[1]}</span><div style="flex:1"><div style="font-size:14px;font-weight:600">${m[2]}</div><div style="font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:.06em">${m[3]}</div></div><span style="color:var(--text3)">›</span></button>`).join('')+'</div>');}
  openSearch(){const items=this.MORE;this.sheet('Search','<input autofocus placeholder="Jump to a tab or action…" style="width:100%;background:var(--bg3);border:1px solid var(--border);border-radius:9px;padding:11px 13px;color:var(--text);font-size:14px;margin-bottom:12px"><div style="font-family:var(--fm);font-size:9px;letter-spacing:.1em;color:var(--text3);text-transform:uppercase;margin-bottom:8px">Navigate</div><div style="display:flex;flex-direction:column;gap:5px">'+items.map(m=>`<button data-act="morenav" data-t="${m[0]}" style="display:flex;align-items:center;gap:12px;background:var(--bg2);border:1px solid var(--border);border-radius:10px;padding:11px 13px;color:var(--text);cursor:pointer;text-align:left"><span style="font-size:16px;width:22px;text-align:center">${m[1]}</span><span style="flex:1;font-size:13px">${m[2]}</span><span style="font-family:var(--fm);font-size:9px;color:var(--text3)">↵</span></button>`).join('')+'</div>');}
  openBank(){this.sheet('Connect Bank','<div style="display:flex;flex-direction:column;gap:10px">'+[['Open Banking (PSD2)','Requires bank credentials','🏦','info'],['Manual / Demo Mode','Pre-loaded sample data','📊','sage']].map(o=>`<div style="background:var(--${o[3]}-bg);border:1px solid var(--${o[3]}-bd);border-radius:12px;padding:13px;display:flex;align-items:center;gap:12px"><span style="font-size:22px">${o[2]}</span><div style="flex:1"><div style="font-size:13px;font-weight:600;color:var(--text)">${o[0]}</div><div style="font-size:11px;color:var(--text2)">${o[1]}</div></div></div>`).join('')+'</div><label style="display:block;font-size:11px;color:var(--text2);margin:14px 0 5px">Select your bank</label><select style="width:100%;background:var(--bg3);border:1px solid var(--border);border-radius:8px;padding:10px 12px;color:var(--text);font-size:13px"><option>SEB</option><option>Swedbank</option><option>Handelsbanken</option><option>Nordea</option><option>Danske Bank</option><option>Other (PSD2)</option></select><div style="display:flex;gap:8px;margin-top:14px">'+this.btn('📊 Load Demo','demo','','g')+this.btn('🏦 Connect Live','bank','','o')+'</div>','Connect via Open Banking (PSD2) to pull real transactions, or use demo mode. Supported: SEB, Swedbank, Handelsbanken, Nordea, Danske Bank and all EU PSD2 banks.');}
  openTrip(id){
    const tr=id?(this.data.savedTrips||[]).find(t=>t.id===id):null;
    const def=this.addMonths(this.today(),1);const defMonth=`${def.getFullYear()}-${String(def.getMonth()+1).padStart(2,'0')}`;
    const month=tr&&tr.firstMonth?tr.firstMonth:defMonth;
    const dest=tr?tr.name:'';const country=tr?tr.country:'';const budget=(tr&&tr.budget)?tr.budget:'';const status=tr?tr.status:'planning';
    const inp='width:100%;background:var(--bg3);border:1px solid var(--border);border-radius:8px;padding:9px 11px;color:var(--text);font-size:13px';
    const lbl='display:block;font-size:11px;color:var(--text2);margin-bottom:4px';
    const body=`<input type="hidden" id="tpId" value="${id||''}"><div style="display:flex;flex-direction:column;gap:10px">`
      +`<div><label style="${lbl}">Destination</label><input id="tpDest" value="${this.esc(dest)}" placeholder="e.g. Cape Town" style="${inp}"></div>`
      +`<div style="display:flex;gap:8px"><div style="flex:1"><label style="${lbl}">Country</label><input id="tpCountry" value="${this.esc(country)}" placeholder="South Africa" style="${inp}"></div><div style="width:130px"><label style="${lbl}">Month</label><input id="tpMonth" type="month" value="${month}" oninput="window.HZ&&window.HZ.tripImpact()" style="${inp};font-family:var(--fm)"></div></div>`
      +`<div><label style="${lbl}">Total budget (SEK)</label><input id="tpBudget" type="number" value="${budget}" placeholder="60000" oninput="window.HZ&&window.HZ.tripImpact()" style="${inp};font-family:var(--fm)"></div>`
      +`<div><label style="${lbl}">Status</label><select id="tpStatus" style="${inp}">${['planning','booked'].map(o=>`<option value="${o}" ${status===o?'selected':''}>${o[0].toUpperCase()+o.slice(1)}</option>`).join('')}</select></div>`
      +`<div id="tpImpact" style="font-size:11.5px;font-family:var(--fm);color:var(--text2);line-height:1.6;background:var(--bg2);border:1px solid var(--border);border-radius:10px;padding:11px 12px">${this.tripImpactText(month,+budget||0,id)}</div>`
      +`</div><div style="margin-top:14px">`+this.btn('Save Trip','savetrip','','g')
      +(id?`<button data-act="rmtrip" data-id="${id}" style="width:100%;margin-top:8px;background:var(--rose-bg);color:var(--rose-tx);border:1px solid var(--rose-bd);border-radius:8px;padding:10px;font-size:12px;font-weight:600;cursor:pointer">Delete Trip</button>`:'')+`</div>`;
    this.sheet(id?'Edit Trip':'Plan a Trip',body,'Enter a trip and its cost — you’ll see exactly how it changes that month’s fun fund, and it syncs with desktop.');
  }
  // Writes straight into state.trips (desktop's model) so the engine deducts
  // the cost from the chosen month's fun fund and the trip syncs both ways.
  saveTrip(){
    const dEl=document.getElementById('tpDest');const dest=(dEl&&dEl.value||'').trim();
    if(!dest)return this.toast('Enter a destination');
    if(typeof state==='undefined')return;
    const id=(document.getElementById('tpId')||{}).value||'';
    const country=((document.getElementById('tpCountry')||{}).value||'').trim();
    const month=(document.getElementById('tpMonth')||{}).value||this.parseWhen('');
    const budget=+((document.getElementById('tpBudget')||{}).value)||0;
    const status=((document.getElementById('tpStatus')||{}).value)||'planning';
    if(!Array.isArray(state.trips))state.trips=[];
    const tr=id?state.trips.find(t=>t.id===id):null;
    if(tr){
      tr.name=dest;tr.country=country;tr.status=status;
      if(!Array.isArray(tr.expenses)||!tr.expenses.length)tr.expenses=[{id:this.newId(),name:'Trip cost',date:month,amount:budget}];
      else{tr.expenses[0].date=month;tr.expenses[0].amount=budget;if(!tr.expenses[0].name)tr.expenses[0].name='Trip cost';}
    } else {
      state.trips.push({id:this.newId(),name:dest,country,spent:0,status,icon:'✈️',expenses:[{id:this.newId(),name:'Trip cost',date:month,amount:budget}]});
    }
    if(typeof save==='function')save();
    this.data.savedTrips=this.seedTrips(state.trips);
    this.persist();this.closeOverlay();
    if(this.data.tab!=='funfund')this.go('funfund');else this.paint();
    this.toast(id?'Trip updated ✓':'Trip saved ✓');
  }
  openChat(){this.closeOverlay();if(typeof toggleAIPanel==='function'){try{toggleAIPanel();return;}catch(_){}}this.sheet('Horizon AI Advisor','<div style="background:var(--bg2);border:1px solid var(--border);border-radius:12px;padding:13px;font-size:12.5px;line-height:1.6;color:var(--text);margin-bottom:12px">Ask me anything about your finances, retirement timeline, where to retire, or travel budget. I have full context of your data.</div>','Aware of your financial context');}
}

window.HZMobile = HZMobile;
})();
