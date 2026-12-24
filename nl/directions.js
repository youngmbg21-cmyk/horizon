/* Horizon · new look · Directions: the assistant takes people around the app.
   Everything typed in the Ask box goes through ONE reader first, cheapest step first:
     a) place words ("settings", "runway")      → that page and tab
     b) things inside pages ("December", an account, "2031", "the Paris trip") → that thing, chosen
     c) everyday words for ~50 tasks (fuzzy)    → one clear winner goes; 2–3 close ones become buttons
     d) "how do I …"                            → the Handbook chapter (nl/handbook.js)
     e) nothing matched                         → the AI answers; it may add buttons to places on a fixed list
   None of a–d calls the AI. A direction only MOVES: it never presses, saves or deletes.
   Every direction uses the app's existing way in (nav, tabs, choosing a row). */
(function(){
  if(!window.NLP) return;
  const H = NLP.h;

  // ── Words ────────────────────────────────────────────────────────────────
  const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’'`]/g, '').replace(/&/g, ' and ');
  const STOP = new Set(('a an the my me i im to of for in on at and or is it this that with from please pls just some any your you we our up there here page tab section screen list lista ' +
    'want like would could can will let lets need get got thing things go goto open opening show showing see find take bring where wheres whats which ' +
    'en ett den det de min mitt mina jag till av for i pa och eller ar att med fran vill kan ga gaa visa oppna var hitta sidan fliken mig du snalla').split(' '));
  const stem = w => w.length > 4 && w.endsWith('ies') ? w.slice(0, -3) + 'y' : w.length > 5 && w.endsWith('ing') ? w.slice(0, -3) : w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w;
  const toks = (s, keepStop) => fold(s).split(/[^a-z0-9+]+/).filter(Boolean).filter(w => keepStop || !STOP.has(w)).map(stem);
  function lev(a, b, max){
    if(Math.abs(a.length - b.length) > max) return max + 1;
    let prev = Array.from({ length:b.length + 1 }, (_, j) => j);
    for(let i = 1; i <= a.length; i++){
      const cur = [i]; let best = i;
      for(let j = 1; j <= b.length; j++){ cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); best = Math.min(best, cur[j]); }
      if(best > max) return max + 1; prev = cur;
    }
    return prev[b.length];
  }
  // Everyday words that look like other words ("lean"/"loan"/"clean", "back"/"backup",
  // "lost"/"cost", "clear"/"cleaning"): only an exact match (or a plain plural) counts.
  const NOFUZZY = new Set(['lean','loan','loans','clean','clear','back','lost','cost','costs','rate','rates','help','last','list','late','lend','utgifter','uppgifter']);
  function sim(a, b){
    if(a === b) return 1;
    if(NOFUZZY.has(a) || NOFUZZY.has(b)) return (a + 's' === b || b + 's' === a) ? 0.9 : 0;
    const sh = Math.min(a.length, b.length), lo = Math.max(a.length, b.length);
    if(sh >= 4 && (a.startsWith(b) || b.startsWith(a)) && (sh >= 5 || lo - sh <= 2)) return 0.85;
    const L = Math.min(a.length, b.length);
    if(L >= 4 && lev(a, b, 1) <= 1) return 0.8;
    if(L >= 7 && lev(a, b, 2) <= 2) return 0.6;
    return 0;
  }
  // Same word with a typo (not a longer or shorter word).
  const typo = (a, b) => a === b || (!NOFUZZY.has(a) && !NOFUZZY.has(b) && ((Math.min(a.length, b.length) >= 5 && lev(a, b, 1) <= 1) || (Math.min(a.length, b.length) >= 8 && lev(a, b, 2) <= 2)));
  // How well a phrasing (list of tokens) covers the query tokens.
  function score(phr, q){
    if(!phr.length || !q.length) return 0;
    let m = 0; const used = new Set();
    phr.forEach(pt => { let best = 0, bi = -1; q.forEach((qt, i) => { const s = sim(pt, qt); if(s > best){ best = s; bi = i; } }); m += best; if(best >= 0.6) used.add(bi); });
    const cov = m / phr.length; if(cov < 0.6) return 0;
    return 0.75 * cov + 0.25 * (used.size / q.length);
  }

  // ── Places (pages and tabs) ──────────────────────────────────────────────
  // The menu itself is nl/doors.js: names and ways in come from there, so they can never differ.
  const KIND_TAB = { files:'Letters', notes:'Notes', decisions:'Decisions', reports:'Reports' };
  const ROWNAME = { lang:'Language', rates:'Exchange rates', inflation:'Inflation', assistant:'Assistant', sync:'Sync', backups:'Backups', look:'Reminders and the old look' };
  const arrow = t => String(t).replace(/ · /g, ' → ');
  const placeName = pl => pl.label || (pl.p === 'nl-cando' ? 'What Horizon can do' : pl.p === 'nl-notebook' ? 'Papers' + (KIND_TAB[pl.tab] ? ' → ' + KIND_TAB[pl.tab] : '')
    : arrow(NLP.placeOf(pl.p, pl.tab)) + (pl.p === 'nl-settings' && ROWNAME[pl.row] ? ' → ' + ROWNAME[pl.row] : ''));

  // Every page and tab, with the words for it (English and Swedish).
  const PLACES = [
    { id:'today', p:'nl-today', tab:'now', words:['today','today overview','home','dashboard','overview','start','front page','how are we doing','idag','hem','oversikt','startsida'] },
    { id:'needs', p:'nl-today', tab:'now', words:['needs you','to do','todo','alerts','warnings','att gora','varningar'] },
    { id:'week', p:'nl-today', tab:'now', words:['this week','weekly note','monday note','whats new','what is new','week summary','denna vecka','veckans nyheter','veckan'] },
    { id:'review', p:'nl-today', tab:'review', words:['full review','review','financial analysis','ai analysis','analysis','report card','checkup','health check','granskning','analys'] },
    { id:'brain', p:'nl-today', tab:'brain', words:['brain','the brain','brain tab','brain map','number map','map of my numbers','hjarna','hjarnan','sifferkarta'] },
    { id:'terminal', p:'nl-today', tab:'terminal', words:['terminal','the terminal','terminal tab','dark screen','key numbers','key figures','all my numbers','all numbers','kpi','kpis','terminalen','nyckeltal','alla siffror','mina siffror'] },
    { id:'money', p:'nl-money', tab:'plan', words:['money plan','money','this month','denna manad','budget','monthly budget','pengar','manadsbudget','budgeten'] },
    { id:'forecast', p:'nl-money', tab:'forecast', words:['forecast','cash flow','cashflow','12 months','next 12 months','twelve months','prognos','kassaflode'] },
    { id:'years', p:'nl-money', tab:'years', words:['years ahead','future budgets','future years','yearly budget','years','arsbudget','kommande ar'] },
    { id:'bank', p:'nl-money', tab:'bank', words:['bank files','bank file','bank','transactions','statements','bank statement','imports','bankfiler','transaktioner','kontoutdrag'] },
    { id:'waiting', p:'nl-money', tab:'waiting', words:['waiting','waiting for you two','waiting for us','proposals','partner proposals','plan together','waiting for an answer','forslag','vantar pa svar'] },
    { id:'history', p:'nl-money', tab:'history', words:['history','change history','changes','log','audit','historik','andringar'] },
        { id:'trips', p:'nl-plans', tab:'trips', words:['trips','plans','planer','travel','holidays','vacations','fun fund','resor','semester','resa'] },
    { id:'places', p:'nl-plans', tab:'places', words:['places to retire','places','retire abroad','cities','where to retire','where can we retire','where can i retire','retire cheaply','cheap places','compare cities','platser','pensionsort','var kan vi bo'] },
    { id:'goals', p:'nl-future', tab:'goals', words:['goals','my goals','goal','mal','mina mal'] },
    { id:'life', p:'nl-future', tab:'change', words:['life changes','life change','life events','life event','livshandelser','livsforandringar'] },
    { id:'future', p:'nl-future', tab:'runway', words:['future','framtid','framtiden'] },
    { id:'runway', p:'nl-future', tab:'runway', words:['runway','retirement','retirement plan','nest egg','drawdown','fire','pensionering','pensionsplan'] },
    { id:'compare', p:'nl-future', tab:'change', words:['try a change','what if','compare','two futures','compare futures','side by side','second future','jamfor','tva framtider','prova en andring','testa en andring'] },
    { id:'accounts', p:'nl-future', tab:'accounts', words:['accounts','investments','portfolio','assets','pensions','konton','investeringar','tillgangar','pensioner'] },
    { id:'networth', p:'nl-future', tab:'networth', words:['net worth','net worth history','home value','house value','mortgage balance','my home','our home','my house','home and net worth','home equity','house equity','appraised value','appraisal','home appraisal','the part i own','nettoformogenhet','bostadens varde','mitt hem','min bostad','mitt hus','vardering','bostadsvardering','marknadsvarde'] },
    { id:'wall', p:'nl-future', tab:'wall', words:['life wall','wall','bricks','livsvagg','vaggen'] },
    { id:'family', p:'nl-future', tab:'family', words:['if something happens','if something happens to one of us','if one of us dies','if i die','life insurance check','om nagot hander','om en av oss dor','efterlevande'] },
    { id:'papers', p:'nl-notebook', tab:'papers', words:['papers','my papers','notebook','papper','anteckningsbok'] },
    { id:'files', p:'nl-notebook', tab:'files', words:['files','letters','brev','documents','uploads','docs','filer','dokument'] },
    { id:'notes', p:'nl-notebook', tab:'notes', words:['notes','journal','diary','anteckningar','dagbok'] },
    { id:'reports', p:'nl-notebook', tab:'reports', words:['reports','saved reports','rapporter'] },
    { id:'decisions', p:'nl-notebook', tab:'decisions', words:['decisions','my decisions','decision diary','decision','beslut','mina beslut'] },
    { id:'yourplan', p:'nl-yourplan', tab:'', words:['set up your plan','set up my plan','all my settings','every setting','plan settings','my whole plan','stall in min plan','alla installningar','setup','set up','profile','about me','my details','onboarding','profil','mina uppgifter','settings still needed','unfinished settings','what is left to set up','installningar som saknas','needed details','missing details','what setup needs','saknade uppgifter','optional settings','optional details','valfria uppgifter','valfria installningar','finished settings','settings done','klara installningar','filled in details','what i filled in','ifyllda uppgifter'] },
    { id:'cando', p:'nl-cando', words:['what can horizon do','what can you do','what can this app do','features','vad kan horizon gora','funktioner'] },
    { id:'settings', p:'nl-settings', tab:'app', words:['settings','preferences','options','this app','app settings','installningar'] },
    { id:'settings-assistant', p:'nl-settings', tab:'app', row:'assistant', words:['assistant settings','ai settings','assistentinstallningar'] },
    { id:'sync', p:'nl-settings', tab:'app', row:'sync', words:['sync','sync and backup','synk'] },
    { id:'backups', p:'nl-settings', tab:'app', row:'backups', words:['backup','backups','sakerhetskopia','sakerhetskopior'] },
  ];

  // ── Tasks: everyday words → a place (and a Handbook chapter with the same id) ──
  // words: many ways people ask, incl. other apps' words, short forms and Swedish.
  const T = (id, label, place, words) => ({ id, label, place, words });
  const TASKS = [
    T('today', 'See how you are doing', { p:'nl-today', tab:'now' }, ['how am i doing','am i on track','my situation','big picture','summary','overview of my money','hur gar det','sammanfattning']),
    T('needs', 'See what needs you', { p:'nl-today', tab:'now' }, ['what needs attention','what should i fix','problems','warnings','things to do','what needs me','vad behover goras']),
    T('week', 'See what is new this week', { p:'nl-today', tab:'now' }, ['what changed this week','what is new this week','weekly summary','monday note','news about my plan','since last monday','vad har hant','veckans nyheter']),
    T('review', 'Read the full review', { p:'nl-today', tab:'review' }, ['full review','financial review','analyse my finances','ai financial analysis','health check','review my plan','granska min ekonomi']),
    T('expenses', 'Change a monthly expense', { p:'nl-money', tab:'plan' }, ['change an expense','edit expenses','my expenses','mina utgifter','vara utgifter','costs','spending','bills','budget lines','monthly costs','categories','groceries budget','utgifter','kostnader','andra utgift']),
    T('income', 'Change your income', { p:'nl-money', tab:'plan' }, ['change my income','edit income','salary','pay','wages','earnings','paycheck','inkomst','lon','andra inkomst']),
    T('whose-income', 'Say whose an income is, and how often it comes', { p:'nl-money', tab:'plan' }, ['whose income','whose income is it','income owner','one time income','one off income','yearly bonus','my bonus','bonus once a year','income once a year','vems inkomst','engangsinkomst','arsbonus','min bonus']),
    T('savings-target', 'Change how much you save each month', { p:'nl-money', tab:'plan', row:'sav' }, ['savings target','savings','my savings','monthly savings','save more','save less','how much i save','what i save','what we save','savings goal','sparmal','spara mer','manadssparande']),
    T('add-line', 'Add a new expense or income line', { p:'nl-money', tab:'plan' }, ['add an expense','new expense','add a cost','add a bill','add a line','new budget line','add income line','add subscription','lagg till utgift','ny kostnad']),
    T('month', 'Look at or change one month', { p:'nl-money', tab:'plan' }, ['change one month','just one month','this month only','a single month','next month','month by month','en manad','bara en manad']),
    T('propose', 'Propose a change to the person you plan with', { p:'nl-money', tab:'waiting' }, ['propose a change','ask my partner','suggest a change to my partner','plan together','answer a proposal','partner wants a change','foresla en andring','fraga min partner']),
    T('brain', 'See your numbers in the brain', { p:'nl-today', tab:'brain' }, ['brain','turn the brain','spin the brain','zoom','zoom in','zooma','zoom the brain','zoom in the brain','zoom into the brain','zoom out of the brain','make the brain bigger','make the brain smaller','normal size of the brain','zooma hjarnan','zooma i hjarnan','gor hjarnan storre','how my numbers are connected','which numbers are connected','brain of my finances','hjarnan','snurra hjarnan','hur hanger siffrorna ihop']),
    T('terminal', 'See every key number on one screen', { p:'nl-today', tab:'terminal' }, ['terminal','all kpis','all key numbers on one screen','financial health numbers','performance numbers','compare two numbers','trends of my numbers','months of costs covered','nyckeltal','alla nyckeltal','ekonomisk halsa']),
    T('forecast', 'See the next 12 months', { p:'nl-money', tab:'forecast' }, ['how my savings grow','savings chart','savings month by month','compare fun fund and savings','fun fund and savings','fun fund chart','fun fund graph','show me the fun fund','fun fund balance','nojesfonden diagram','sparandet per manad','forecast','cash flow','next 12 months','coming months','short months','korta manader','which months are short','projection by month','prognos','kassaflode']),
    T('start-from', 'Look 12 months ahead from a later month', { p:'nl-money', tab:'forecast' }, ['start from a later month','look ahead from a later month','look from another month','twelve months from a later month','project from a later month','12 months from another month','move the 12 months','later start month','borja fran en senare manad','titta fran en senare manad','starta fran en annan manad']),
    T('ends', 'Say when a cost or an income ends', { p:'nl-money', tab:'plan' }, ['end date','end dates','set an end date','add an end date','when a cost ends','when an income ends','cost that ends','expense that ends','stop a cost later','pay off a debt','paying off a debt','pay off my loan','pay off my credit card','credit card debt','loan payoff','slutdatum','satt slutdatum','nar en kostnad slutar','nar en inkomst slutar','betala av skuld','betala av lanet','avbetalning','kreditkortsskuld']),
    T('what-ends', 'See what ends, and when', { p:'nl-money', tab:'years' }, ['what ends','what ends when','what ends and when','which costs end','which income ends','when am i debt free','debt free','free of debt','tightest year','vad slutar','vad som slutar','skuldfri','nar ar jag skuldfri','tuffaste aret']),
    T('years', 'Plan future years', { p:'nl-money', tab:'years' }, ['future years','years ahead','future budgets','next year budget','change for one year','yearly plan','long term budget','short years','which years are short','korta ar','kommande ar','nasta ar']),
    T('bank', 'Add a bank file', { p:'nl-money', tab:'bank' }, ['import bank file','upload bank statement','upload csv','upload statement','bank csv','add transactions','import csv','connect my bank','bank export','import transactions','ladda upp kontoutdrag','importera bankfil']),
    T('sort-bank', 'Sort bank rows into categories', { p:'nl-money', tab:'bank' }, ['categorise transactions','categorize transactions','sort transactions','uncategorised','tag transactions','label spending','kategorisera','sortera transaktioner']),
    T('history', 'See and undo changes', { p:'nl-money', tab:'history' }, ['undo a change','what changed','change log','history of changes','revert','go back a change','angra','vad har andrats']),
    T('trips', 'See your trips', { p:'nl-plans', tab:'trips' }, ['my trips','holidays','travel plans','vacations','fun fund','resor','semestrar']),
    T('add-trip', 'Add a trip', { p:'nl-plans', tab:'trips' }, ['add a trip','new trip','plan a trip','book a holiday','add a vacation','add travel','ny resa','lagg till resa','planera resa']),
    T('edit-trip', 'Change a trip’s costs or dates', { p:'nl-plans', tab:'trips' }, ['change a trip','edit trip','trip costs','move a trip','trip dates','andra resa','resekostnad']),
    T('places', 'Compare places to retire', { p:'nl-plans', tab:'places' }, ['places to retire','retire abroad','compare cities','where should i retire','cost of living','move abroad','deep dive','platser','flytta utomlands']),
    T('add-place', 'Add a place to retire', { p:'nl-plans', tab:'places' }, ['add a place','add a city','new place','add a country','lagg till plats','ny stad']),
    T('goal', 'Set a goal in your own words', { p:'nl-future', tab:'goals' }, ['set a goal','new goal','add a goal','i have a goal','plan for a goal','satt ett mal','nytt mal']),
    T('life-change', 'Tell Horizon about a life change', { p:'nl-future', tab:'change' }, ['new job','i got a new job','changing jobs','we are moving','having a baby','we are having a child','inheritance','i inherited money','lost my job','something changed in my life','nytt jobb','vi flyttar','arv','vi ska ha barn']),
    T('compare', 'Compare two futures side by side', { p:'nl-future', tab:'change' }, ['compare two futures','two futures side by side','compare retirement ages','what do i trade','compare my plan','second future','jamfor tva framtider']),
    T('runway', 'See how long your money lasts', { p:'nl-future', tab:'runway' }, ['retirement','runway','how long will my money last','will my money last','run out of money','nest egg','drawdown','withdrawal rate','4% rule','fire','pension plan','pensionering','racker pengarna']),
    T('retire-spend', 'Change what you’ll spend in retirement', { p:'nl-future', tab:'runway', row:'spend' }, ['retirement expenses','retirement spending','spend in retirement','retirement budget','cost in retirement','utgifter som pensionar']),
    T('lifestyle', 'Switch between Lean, Baseline and Comfortable', { p:'nl-future', tab:'runway' }, ['lean','baseline','comfortable','lifestyle','scenario','livsstil','scenario']),
    T('back-to-plan', 'Go back to your plan', { p:'nl-future', tab:'runway' }, ['back to my plan','original plan','reset my plan','undo scenario','reset scenario','tillbaka till min plan','aterstall']),
    T('accounts', 'See your accounts and pensions', { p:'nl-future', tab:'accounts' }, ['my accounts','investments','portfolio','assets','pensions','isk','401k','pension pots','konton','tillgangar']),
    T('add-account', 'Add an account that grows', { p:'nl-future', tab:'accounts' }, ['add an account','new account','add investment','add savings account','add isk','add brokerage','add stocks','add a fund','nytt konto','lagg till konto']),
    T('minpension', 'Bring in pensions from minPension', { p:'nl-future', tab:'accounts' }, ['minpension','min pension file','minpension file','pension statement','pension forecast file','bring in my pensions','import my pensions','import pensions','bring in from minpension','hamta fran minpension','importera pension','pensionsprognos']),
    T('pension-paper', 'Bring in a pension paper from any country', { p:'nl-future', tab:'accounts' }, ['pension paper','pension letter','pension from another country','foreign pension','read my pension letter','photo of my pension','pensionsbrev','pension fran ett annat land','pensionspapper']),
    T('add-pension', 'Add a pension', { p:'nl-future', tab:'accounts' }, ['add a pension','new pension','state pension','work pension','itp','allman pension','tjanstepension','lagg till pension']),
    T('networth', 'See your net worth, with your home', { p:'nl-future', tab:'networth' }, ['net worth','what we own','value of my home','what is my house worth','what is my home worth','how much is my house worth','bolan','bolanet','husets varde','bostadens varde','vad ar huset vart','mitt bolan','add my home','my mortgage balance','what is left on my mortgage','how much of my home i own','how much of the house do i own','type the appraised value','appraised value of my home','when is my mortgage paid off','nettoformogenhet','vad ager vi','hur mycket ager jag av huset','vad ar mitt hem vart','nar ar bolanet betalt','kvar pa bolanet']),
    T('sell-home', 'Count the sale of your home in retirement', { p:'nl-future', tab:'networth' }, ['sell my home','sell the house','sell my house when i retire','count my home in retirement','use my home for retirement','salja huset','salja bostaden','salja mitt hem']),
    T('saved', 'Add what you have saved so far', { p:'nl-future', tab:'accounts', row:'sav' }, ['saved so far','my current savings','current savings','add my current savings','add my savings','starting savings','savings i already have','already saved','savings balance','nuvarande sparande','sparat hittills','mitt sparande nu','lagg till sparande','lagga till mitt sparande','lagger jag till mitt sparande']),
    T('growth', 'Change how fast your savings grow', { p:'nl-future', tab:'accounts', row:'sav' }, ['savings growth','growth rate','return rate','expected return','interest rate on savings','change growth','avkastning','tillvaxt']),
    T('edit-account', 'Change an account', { p:'nl-future', tab:'accounts' }, ['change an account','edit account','account balance','monthly contribution','contribution','andra konto','insattning']),
    T('wall', 'Read your life wall', { p:'nl-future', tab:'wall' }, ['life wall','bricks','my whole life','year by year life','livsvagg']),
    T('family', 'See what happens if something happens to one of you', { p:'nl-future', tab:'family' }, ['if something happens','something happens to one of us','one of us dies','left alone','widow','widower','survivor','survivor benefits','life insurance','death','trygghet','livforsakring','efterlevandeskydd','om nagot hander oss']),
    T('files', 'Add a document', { p:'nl-notebook', tab:'files' }, ['upload a file','add a document','download my files','save my files','download all files','upload document','my documents','pdf','attach','ladda upp fil','dokument']),
    T('template', 'Fill a template with your plan', { p:'nl-notebook', tab:'files' }, ['fill a template','template','fill in a form','fill excel','mall','fyll i mall']),
    T('notes', 'Write a note', { p:'nl-notebook', tab:'notes' }, ['write a note','new note','journal entry','diary','notes','skriv anteckning','dagbok']),
    T('decision', 'Write down a decision and why', { p:'nl-notebook', tab:'decisions' }, ['write a decision','write down a decision','why did i decide','record a decision','decision diary','reason for a decision','skriv ett beslut','varfor bestamde jag']),
    T('reports', 'Find a saved report', { p:'nl-notebook', tab:'reports' }, ['saved reports','my reports','saved analysis','old reviews','rapporter']),
    T('yourplan', 'Set up your plan', { p:'nl-yourplan', tab:'' }, ['set up my plan','where do i set things up','change my settings','how do i set my savings','all my settings','plan settings','stall in min plan']),
    T('cando', 'See what Horizon can do', { p:'nl-cando' }, ['what can horizon do','what can you do','what can this app do','show me the features','what is horizon for','vad kan horizon gora']),
    T('profile', 'Change your details', { p:'nl-yourplan', tab:'', row:'name' }, ['my profile','my details','change my name','citizenship','home base','household','about me','profil','medborgarskap']),
    T('birth-date', 'Change your date of birth', { p:'nl-yourplan', tab:'', row:'age' }, ['date of birth','my date of birth','my birthday','birthday','how old am i','fodelsedatum','min fodelsedag','min alder']),
    T('partner', 'Add or change your partner', { p:'nl-yourplan', tab:'', row:'partner' }, ['partner','my partner','add my partner','partner date of birth','my wife','my husband','spouse','sambo','min partner','min fru','min man']),
    T('children', 'Add or change your children', { p:'nl-yourplan', tab:'', row:'children' }, ['children','my children','add a child','my kids','our children','kids','barn','mina barn','vara barn','lagg till barn']),
    T('retire-age', 'Change your retirement age', { p:'nl-yourplan', tab:'', row:'retire' }, ['retirement age','retire at','when i retire','retire earlier','retire later','pensionsalder','ga i pension']),
    T('currency', 'Change the currency', { p:'nl-settings', tab:'app', row:'rates', set:'currency' }, ['currency','change currency','show in dollars','show in euros','show in kronor','sek','usd','eur','kes','valuta','byt valuta']),
    T('rates', 'Update exchange rates', { p:'nl-settings', tab:'app', row:'rates', set:'rates' }, ['exchange rates','conversion rates','fx rates','currency rates','update rates','vaxelkurs','valutakurs']),
    T('money-view', 'Show today’s money or future money', { p:'nl-settings', tab:'app', row:'rates', set:'displayMode' }, ['todays money','future money','nominal','real terms','inflation adjusted','dagens pengar','nominellt']),
    T('language', 'Change the language', { p:'nl-settings', tab:'app', row:'lang', set:'lang' }, ['language','swedish','english','svenska','engelska','sprak','byt sprak']),
    T('inflation', 'Change inflation', { p:'nl-settings', tab:'app', row:'inflation', set:'inflationRate' }, ['inflation','inflation rate','price rises','inflationen']),
    T('life-exp', 'Change how long the plan runs', { p:'nl-settings', tab:'app', row:'inflation', set:'lifeExp' }, ['life expectancy','plan until age','how long i live','live to','livslangd','planera till']),
    T('post-growth', 'Change growth after you retire', { p:'nl-settings', tab:'app', row:'inflation', set:'retirementPostGrowth' }, ['growth after retiring','growth in retirement','return after retirement','avkastning efter pension']),
    T('explain', 'See what a change means for your retirement', { p:'nl-settings', tab:'app', row:'assistant', set:'explain' }, ['what does my change mean','explain my change','explain my changes','what does this change mean','turn off explanations','turn on explanations','impact of a change','vad betyder min andring','forklara min andring']),
    T('claude-key', 'Add your Claude key', { p:'nl-settings', tab:'app', row:'assistant', set:'key' }, ['claude key','api key','ai key','anthropic key','add my key','ai nyckel','api nyckel']),
    T('sync', 'Sync between devices', { p:'nl-settings', tab:'app', row:'sync', set:'sync' }, ['sync','sync my devices','other devices','connect supabase','cloud','sign in','log in','synka','logga in']),
    T('backup', 'Download a backup', { p:'nl-settings', tab:'app', row:'backups', set:'backup' }, ['backup','download a copy','export my data','export','sakerhetskopia','exportera']),
    T('restore', 'Restore the backup from before the new look', { p:'nl-settings', tab:'app', row:'look' }, ['restore backup','restore my data','get my old data back','aterstall sakerhetskopia']),
    T('old-look', 'Go back to the old look', { p:'nl-settings', tab:'app', row:'look' }, ['old look','classic look','old version','old design','switch back','gamla utseendet','gamla versionen']),
    T('numbers', 'Ask what a number means', { p:'nl-today', tab:'terminal' }, ['what a number means','what the numbers mean','what does a number mean','explain a number','explain the numbers','meaning of a number','vad en siffra betyder','vad siffrorna betyder','forklara en siffra']),
    T('assistant', 'Talk to Horizon', { chat:true, label:'the conversation' }, ['assistant','chat','ask horizon','talk to the ai','ai','assistenten','chatt']),
    T('panel', 'Fold the side panel away', { info:'panel', label:'Fold the side panel away' }, ['hide panel','hide the panel','show panel','show the panel','fold the panel','fold the side panel','fold away the side panel','close the side panel','hide the side panel','collapse the panel','more room for the page','make the page wider','dolj panelen','visa panelen','fall ihop panelen','dolj sidopanelen','stang sidopanelen']),
    T('full', 'Show the brain or the terminal in full screen', { info:'full', p:'nl-today', tab:'brain', label:'Full screen' }, ['full screen','fullscreen','fullskarm','full screen mode','fullscreen brain','present the brain','whiteboard','rita','show it in full screen','open in full screen','make it full screen','brain in full screen','full screen brain','present','present this page','presentation mode','start presenting','red pointer','laser pointer','exit pointer','turn off the pointer','red pen','draw on the screen','clear the drawing','leave full screen','exit full screen','close full screen','helskarm','visa i helskarm','hjarnan i helskarm','stang helskarm','presentera','presentationslage','pekare','rod pekare','laserpekare','avsluta pekaren','penna','rita pa skarmen','rensa ritningen']),
    T('full-terminal', 'Show the terminal in full screen', { info:'full', p:'nl-today', tab:'terminal', label:'Full screen' }, ['terminal in full screen','full screen terminal','terminal full screen','fullscreen terminal','present the terminal','terminalen i fullskarm','terminalen i helskarm','terminal i helskarm']),
    T('how-assistant', 'How the assistant works', { info:'how', label:'How the assistant works' }, ['how does the assistant work','what can the assistant do','is it safe','help','hjalp']),
    T('changes', 'See what the assistant changed', { info:'history', label:'the assistant’s History' }, ['assistant history','what did the assistant change','undo assistant','applied changes','historik assistent']),
  ];
  const TASK = Object.fromEntries(TASKS.map(t => [t.id, t]));
  const BOOK = () => Object.fromEntries((window.NL_HANDBOOK || []).map(c => [c.id, c]));
  const prepared = TASKS.map(t => ({ t, phr:t.words.concat([t.label]).map(w => toks(w)).filter(x => x.length) }));
  const placePhr = PLACES.map(pl => ({ pl, phr:pl.words.map(w => toks(w).join(' ')).filter(Boolean) }));

  // ── Moving: the app's own ways in ────────────────────────────────────────
  const isPhone = () => document.documentElement.classList.contains('nl-phone');
  function land(pl, opts){
    opts = opts || {};
    if(pl.chat){ if(typeof window.nlFlip === 'function') nlFlip('chat'); setTimeout(() => document.getElementById('nl-ask-input')?.focus(), 60); return { ok:true }; }
    if(pl.info === 'how'){ nlShowHow(); return { ok:true }; }
    if(pl.info === 'history'){ nlShowHistory(); return { ok:true }; }
    if(pl.info === 'panel'){ setTimeout(() => guide('panel'), 0); return { ok:true }; }   // it points at the button; the press stays the person's
    if(pl.info === 'full'){   // the same: it opens the page and points at the button
      if(window.NLK && !NLK.hasPlan()) return { blocked:'plan' };
      const p = NLP.activePage(), k = p && p.panel === 'nl-today' ? NLP.tabOf('nl-today', NLP.defaultTab('nl-today')) : '', go = pl.tab === 'terminal' || k === 'terminal' ? 'terminal' : 'brain';
      if(window.NLFS && NLFS.on()){ if(k !== go) NLP.view('nl-today', go); return { ok:true }; }
      if(k !== go) NLP.view('nl-today', go); setTimeout(() => guide(go === 'terminal' ? 'full-terminal' : 'full'), 0); return { ok:true }; }
    if(pl.ev && window.NLC){ NLC.try('ev:' + pl.ev); return { ok:true }; }
    if(pl.p === 'nl-yourplan' && pl.row != null && window.NLY){ NLP.view(pl.p); NLY.pick_row(pl.row); }
    else if(pl.p === 'nl-settings' && pl.row != null) nlSettingsOpen(pl.set || pl.row);
    else {
      NLP.view(pl.p, pl.tab);
      if(pl.p === 'nl-notebook' && KIND_TAB[pl.tab]){ NLP.ui(pl.p).tab = pl.tab; NLP.renderPage(pl.p); }
      if(pl.p === 'nl-money' && pl.tab === 'years' && pl.row != null) NLP.ui(pl.p).yearsAll = true;
      if(pl.month && window.NLM) NLM.goMonth(pl.month);
      if(pl.from && window.NLM) NLM.startFrom(pl.from);
      if(pl.row != null){ NLP.ui(pl.p).chosen = String(pl.row); NLP.ui(pl.p).pressed = null; NLP.renderPage(pl.p); }
    }
    if(pl.note && window.NBK) NBK.openNote(pl.note);
    if(pl.file && window.NBK) NBK.openFile(pl.file);
    if(pl.report && window.NBK) NBK.openReport(pl.report);
    if(pl.row != null) setTimeout(() => { const r = document.querySelector(`#panel-${pl.p} [data-nl-row="${CSS.escape(String(pl.row))}"]`); if(r) r.scrollIntoView({ block:'center' }); }, 80);
    if(isPhone() && NLP.closeSheet && !opts.keepSheet) NLP.closeSheet();
    return { ok:true };
  }

  // ── Things inside pages ──────────────────────────────────────────────────
  const MONTHS = [['january','jan','januari'],['february','feb','februari'],['march','mar','mars'],['april','apr'],['may','maj'],['june','jun','juni'],['july','jul','juli'],['august','aug','augusti'],['september','sep','sept'],['october','oct','okt','oktober'],['november','nov'],['december','dec']];
  const monIdx = w => MONTHS.findIndex(a => a.includes(w));
  const now = () => { const d = new Date(); return { y:d.getFullYear(), m:d.getMonth() + 1 }; };
  const keyOf = (y, m) => `${y}-${String(m).padStart(2, '0')}`;
  const monLabel = k => { const [y, m] = k.split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString('en-GB', { month:'long', year:'numeric' }); };
  const HINT = { trip:'trips', resa:'trips', resor:'trips', holiday:'trips', place:'places', city:'places', plat:'places', stad:'places', account:'accounts', konto:'accounts', pension:'accounts',
    note:'notes', anteckning:'notes', file:'files', document:'files', fil:'files', dokument:'files', report:'reports', rapport:'reports', forecast:'forecast', prognos:'forecast', wall:'wall', brick:'wall',
    year:'years', budget:'plan', plan:'plan', expense:'plan', cost:'plan', line:'plan', income:'plan', month:'plan' };
  const hintOf = w => HINT[w] || (w.length > 4 && Object.keys(HINT).find(k => k.length > 4 && sim(k, w) >= 0.8) ? HINT[Object.keys(HINT).find(k => k.length > 4 && sim(k, w) >= 0.8)] : null);
  function entities(){
    const out = [];
    (state.trips || []).forEach(t => t && t.name && out.push({ kind:'trips', name:t.name, pl:{ p:'nl-plans', tab:'trips', row:t.id } }));
    (typeof retirePlaces === 'function' ? retirePlaces() : []).forEach(x => x && x.name && out.push({ kind:'places', name:x.name, pl:{ p:'nl-plans', tab:'places', row:x.id } }));
    (state.externalAssets || []).forEach(a => a && a.name && out.push({ kind:'accounts', name:a.name, pl:{ p:'nl-future', tab:'accounts', row:a.id } }));
    (state.journal || []).forEach(j => j && (j.title || '').trim() && out.push({ kind:'notes', name:j.title, pl:{ p:'nl-notebook', tab:'notes', note:j.id } }));
    (state.nlFiles || []).forEach(f => f && f.name && out.push({ kind:'files', name:f.name.replace(/\.[a-z0-9]{2,5}$/i, ''), pl:{ p:'nl-notebook', tab:'files', file:f.id } }));
    (state.vault || []).forEach(v => v && v.title && out.push({ kind:'reports', name:v.title, pl:{ p:'nl-notebook', tab:'reports', report:v.id } }));
    try {
      const m = (typeof get12Months === 'function' ? get12Months() : [])[0];
      if(m){
        (m.expenseItems || []).filter(x => !x.fromTrip && !x.carryForward).forEach(x => out.push({ kind:'plan', name:x.name, pl:{ p:'nl-money', tab:'plan', row:'e:' + String(x.name).trim().toLowerCase() } }));
        (m.incomeItems || []).filter(x => !x.carryForward).forEach(x => out.push({ kind:'plan', name:x.name, pl:{ p:'nl-money', tab:'plan', row:'i:' + String(x.name).trim().toLowerCase() } }));
      }
    } catch(_){}
    return out;
  }
  const KIND = { trips:'trip', places:'place to retire', accounts:'account or pension', notes:'note', files:'file', reports:'report', plan:'line in This month' };
  // "Savings from May 2027", "12 months ahead from 5 months from now", "prognos från maj": Next 12 months, seen from a later month.
  const COUNT = { one:1, two:2, three:3, four:4, five:5, six:6, seven:7, eight:8, nine:9, ten:10, eleven:11, twelve:12, en:1, ett:1, tva:2, tre:3, fyra:4, fem:5, sex:6, sju:7, atta:8, nio:9, tio:10, elva:11, tolv:12 };
  // Only these words may stand beside the month: with an amount, an account or something to do, it is another request.
  const FROM_OK = new Set(('i we me my our the a an it its please show see open view look looking looks ahead forward start starting begin go going from and or of in at to for with on is was if were how would like as '
    + 'savings fun fund fund funds forecast projection project projected graph graphs chart charts page view next month months year years later now today away 12 twelve money '
    + 'jag vi mig min mitt mina var vart vara det den visa se titta tittar oppna borja borjar starta fran och med eller hur ser ut i om framat fram kommande nasta manad manader manaderna ar idag dag nu tolv '
    + 'sparande sparandet sparpengar sparpengarna nojesfond nojesfonden prognos prognosen diagram diagrammet graf grafen').split(' '));
  function fromWhen(s){
    const n = now(), seen = window.NLFX && NLFX.from() > 0;
    if(/^(?:start from|borja fran)$/.test(s)) return { kind:'go', pl:{ p:'nl-money', tab:'forecast' }, task:'start-from' };
    if(seen && /^(?:(?:go|take me|tillbaka|ga) )*(?:back )?(?:to|till|start from|from|fran|borja fran) (?:today|now|this month|i ?dag|nu|den har manaden)$/.test(s)) return { kind:'go', pl:{ p:'nl-money', tab:'forecast' }, what:'12 months from today' };
    const COUNTS = Object.keys(COUNT).join('|'), begins = /\b(start\w*|begin|borja\w*|starta)\b/.test(s), head = /\b(start\w*|begin|look\w*|savings|fund|forecast|project\w*|graphs?|charts?|12|twelve|tolv|prognos\w*|spar\w+|nojesfond\w*|borja\w*|titta\w*|diagram\w*|graf\w*)\b/.test(s);
    let off = null, rest = s, m;
    const count = new RegExp(`\\b(?:(?:in|om) )?(\\d{1,2}|${COUNTS}|a) (?:more )?(months?|manader|manad|years?|ar)\\b(?: (?:from (?:now|today)|fran (?:nu|i ?dag)|framat|ahead|away|later))?`, 'g');
    // "12 months" alone is how far the page looks, not where it starts: only "start in 12 months" is.
    const all = [...s.matchAll(count)].map(x => ({ t:x[0], k:(x[1] === 'a' ? 1 : COUNT[x[1]] || +x[1]) * (/^(y|ar)/.test(x[2]) ? 12 : 1) })), pick = all.find(x => x.k !== 12) || (begins && all[0]);
    if((m = /\b(?:from|fran) (?:och med )?(20\d\d)-(\d\d)\b/.exec(s)) && +m[2] >= 1 && +m[2] <= 12 && head) off = (+m[1] - n.y) * 12 + +m[2] - n.m;
    else if((m = /\b(?:from|fran) (?:och med )?(?:next month|nasta manad)\b/.exec(s)) && head) off = 1;
    else { const r = /\b(?:from|fran) (?:och med )?(?:the )?([a-z]+)(?: (20\d\d))?\b/g; let x; while(head && (x = r.exec(s))){ const i = monIdx(x[1]); if(i < 0) continue; m = x; const y = x[2] ? +x[2] : (i + 1 >= n.m ? n.y : n.y + 1); off = (y - n.y) * 12 + i + 1 - n.m; break; }
      if(off == null && pick){ off = pick.k; m = [pick.t]; } }
    if(off == null) return null;
    rest = s.replace(m[0], ' '); all.filter(x => x.k === 12).forEach(x => { rest = rest.replace(x.t, ' '); });
    if(rest.split(' ').filter(Boolean).some(w => !FROM_OK.has(w))) return null;
    const d = new Date(n.y, n.m - 1 + off, 1), key = keyOf(d.getFullYear(), d.getMonth() + 1);
    if(off < 0 || off > 12) return { kind:'say', text:`Start from goes from this month to a year ahead. ${monLabel(key)} is outside that.${off > 12 ? ' For later years, use Years ahead.' : ''}`, buttons:[{ label:'Look from a year ahead', go:{ p:'nl-money', tab:'forecast', from:12 } }, { label:'Open Years ahead', go:{ p:'nl-money', tab:'years' } }] };
    return { kind:'go', pl:{ p:'nl-money', tab:'forecast', from:off }, what:`12 months from ${monLabel(key)}`, task:'start-from' };
  }
  // Returns a decision, or null.
  function things(qAll, qContent){
    // Months
    let mi = -1, mWord = null, year = null, age = null;
    qAll.forEach((w, i) => {
      if(/^20\d\d$/.test(w)) year = +w;
      if(mi < 0 && monIdx(w) >= 0 && !(w === 'may' && qAll[i + 1] === 'i') && !(w === 'mar' && false)){ mi = monIdx(w); mWord = w; }
      if((w === 'age' || w === 'alder') && /^\d{2}$/.test(qAll[i + 1] || '')) age = +qAll[i + 1];
    });
    const hints = new Set(qContent.map(hintOf).filter(Boolean));
    const known = w => monIdx(w) >= 0 || /^\d+$/.test(w) || hintOf(w) || ['this','next','last','month','manad','age','alder','life','liv'].includes(w);
    const left = qContent.filter(w => !known(w));
    if(mi >= 0 && !left.length){
      const n = now(); let y = year || (mi + 1 >= n.m ? n.y : n.y + 1);
      const key = keyOf(y, mi + 1), off = (y - n.y) * 12 + (mi + 1 - n.m);
      if(hints.has('forecast')){
        if(off > 11 && off < 24) return { kind:'go', pl:{ p:'nl-money', tab:'forecast', from:Math.min(12, off), row:key }, what:monLabel(key) };
        if(off < 0 || off > 11) return { kind:'say', text:`Next 12 months starts in ${monLabel(keyOf(n.y, n.m))}. ${monLabel(key)} is not in it.`, buttons:[{ label:'Open Next 12 months', go:{ p:'nl-money', tab:'forecast' } }] };
        return { kind:'go', pl:{ p:'nl-money', tab:'forecast', row:key }, what:monLabel(key) };
      }
      if(off < -1 || off > 35) return { kind:'say', text:`This month can show last month and up to 3 years ahead. ${monLabel(key)} is outside that.${off > 35 ? ' For later years, use Years ahead.' : ''}`, buttons:[{ label:'Open Years ahead', go:{ p:'nl-money', tab:'years' } }] };
      return { kind:'go', pl:{ p:'nl-money', tab:'plan', month:key }, what:monLabel(key) };
    }
    if(year && mi < 0 && !left.length){
      if(hints.has('wall')) return brick(year);
      const n = now(), last = n.y + Math.max(0, (state.retirementAge || 67) - (state.currentAge || 40));
      if(year < n.y || year > last) return { kind:'say', text:`Years ahead runs from ${n.y} to ${last}, the year you retire. ${year} is outside that.`, buttons:[{ label:'Open Years ahead', go:{ p:'nl-money', tab:'years' } }, { label:'Open your life wall', go:{ p:'nl-future', tab:'wall' } }] };
      return { kind:'go', pl:{ p:'nl-money', tab:'years', row:year }, what:String(year) };
    }
    if(age && !left.length){ const y = now().y + (age - (state.currentAge || 0)); return brick(y, age); }
    // Named things
    const ents = entities(), qs = fold(qContent.join(' '));
    const hits = ents.map(e => { const nt = toks(e.name); if(!nt.length) return null;
      const all = nt.every(t => qContent.some(q => sim(t, q) >= 0.8));
      const inside = fold(e.name).length >= 3 && qs.includes(toks(e.name).join(' '));
      const qn = qContent.filter(q => !hintOf(q) && !DOING.has(q) && !VERB.has(q));
      const part = nt.length > 1 && qn.length && qn.join('').length >= 5 && qn.every(q => nt.some(t => sim(t, q) >= 0.8));
      return all || inside ? { e, n:nt.length + 1 } : part ? { e, n:qn.length / nt.length } : null; }).filter(Boolean)
      .filter(h => !hints.size || hints.has(h.e.kind) || (h.e.kind === 'plan' && [...hints].every(k => k === 'plan')));
    if(hits.length){
      const used = new Set(); hits.forEach(h => toks(h.e.name).forEach(t => qContent.forEach(q => { if(sim(t, q) >= 0.8) used.add(q); })));
      const rest = qContent.filter(w => !used.has(w) && !hintOf(w) && !DOING.has(w) && !VERB.has(w));
      if(rest.length > 1) return null;
      const best = Math.max(...hits.map(h => h.n)), top = hits.filter(h => h.n === best);
      if(top.length === 1){
        // "Life insurance" is a task of its own: a line called "Insurance" is only a part of what was asked.
        const whole = taskMatch(qContent)[0]; if(top[0].e.kind === 'plan' && whole && whole.s >= 0.95 && toks(top[0].e.name).length < qContent.length) return { kind:'go', pl:whole.t.place, task:whole.t.id };
        // A name that is also an everyday word (an account called "Savings"): offer both.
        const tm = taskMatch(qContent)[0];
        if(tm && tm.s >= 0.72 && toks(top[0].e.name).join(' ') === qContent.join(' ')) return { kind:'choose', text:'Which one do you mean?', options:[{ label:`${top[0].e.name} (${KIND[top[0].e.kind]})`, go:top[0].e.pl }, { label:tm.t.label, go:tm.t.place, task:tm.t.id }] };
        return { kind:'go', pl:top[0].e.pl, what:top[0].e.name };
      }
      return { kind:'choose', text:'Which one do you mean?', options:top.slice(0, 3).map(h => ({ label:`${h.e.name} (${KIND[h.e.kind]})`, go:h.e.pl })) };
    }
    // A kind word plus a name that doesn't exist → say why.
    const kinds = [...hints].filter(k => ['trips','places','accounts','notes','files','reports'].includes(k));
    const name = left.filter(w => !DOING.has(w) && !VERB.has(w));
    const tm0 = taskMatch(qContent)[0];
    if(kinds.length === 1 && name.length && name.length <= 3 && !(tm0 && tm0.s >= 0.95)){
      const k = kinds[0], have = ents.filter(e => e.kind === k).map(e => e.name);
      const raw = name.join(' ');
      const pl = PLACES.find(p => p.id === k);
      return { kind:'say', missed:true, text:`There is no ${KIND[k]} called “${raw}”.${have.length ? ` You have: ${have.slice(0, 5).join(', ')}${have.length > 5 ? '…' : ''}.` : ` You have none yet.`}`,
        buttons:[{ label:'Open ' + placeName(pl), go:{ p:pl.p, tab:pl.tab } }] };
    }
    return null;
  }
  function brick(y, age){
    const bricks = typeof getLifeWallData === 'function' ? getLifeWallData(2) : [];
    const b = bricks.find(x => y >= x.startYear && y <= x.endYear);
    if(!b) return { kind:'say', text:`Your life wall runs from ${bricks[0] ? bricks[0].startYear : 'now'} to ${bricks.length ? bricks[bricks.length - 1].endYear : 'the end of your plan'}. ${age ? 'Age ' + age : y} is outside it.`, buttons:[{ label:'Open your life wall', go:{ p:'nl-future', tab:'wall' } }] };
    return { kind:'go', pl:{ p:'nl-future', tab:'wall', row:b.startYear }, what:age ? `age ${age} (${y})` : String(y) };
  }

  // ── The reader ───────────────────────────────────────────────────────────
  const DOING = new Set(['delete','remove','erase','apply','submit','send','sign','press','click','confirm','disconnect','radera','skicka','bekrafta'].map(stem));
  const VERB = new Set(['add','new','change','edit','set','update','make','create','upload','import','connect','switch','use','fill','sort','write','plan','book','compare','move','adjust','modify','lagg','andra','byt','skapa','ny','nytt'].map(stem));
  const RX = {
    how:/^(how (do|can|should|would) (i|we|you)|how to|how does one|where (do|can) i (change|set|add|edit|find|update)|hur (gor|kan|ska) (jag|man)|var (andrar|hittar|lagger) jag)\b/,
    howSv:/^(hur|var) (\w+) (jag|man)\b/,
    walk:/^(walk me through|walk through|guide me( through)?|show me how( to)?|teach me how( to)?|take me through|visa mig hur|guida mig( genom)?)\b/,
    question:/^(why|what|whats|when|which|who|should|would|will|is|are|am|was|were|does|did|do i have|do we have|do we|have i|have we|can i afford|can we|can i retire|could i|could we|show me what happens|explain|tell me|describe|varfor|vad|nar|vilken|ska|borde|racker|har jag|forklara|hur mycket|how much|how many|how long|how is|how are|hows)\b/,
    polite:/^(could|can|would|will) you (please )?|^please |^kan du |^skulle du /,
    navverb:/\b(take me|go to|goto|open|show me|show|find|where|bring me|navigate|jump to|list|ga till|oppna|visa|lista|var ar|var finns|hitta)\b/,
    changeNum:/\b(change|set|raise|lower|increase|reduce|cut|make|move|add|put|save|spara|andra|hoj|sank|lagg|minska|oka)\b/,
  };
  const strip = (s, rx) => s.replace(rx, '').trim();
  function taskMatch(qTok){
    const sc = prepared.map(({ t, phr }) => ({ t, s:Math.max(0, ...phr.map(p => score(p, qTok))) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s);
    return sc;
  }
  // Decide (no side effects). Exposed for the tests as NLD.read(text).
  // Which event a life change is about, so the page opens on that one.
  const EV = [['less', /\b(lost (my|his|her|the|a) job|one income|parental leave|laid off|forlorat jobbet|arbetslos)\b/], ['job', /\b(job|jobs|salary|raise|jobb|jobbet|lon)\b/], ['child', /\b(baby|child|children|kid|pregnant|barn|bebis)\b/], ['move', /\b(mov(e|ing)|new (home|house|flat|apartment)|flytta\w*)\b/], ['gift', /\b(inherit\w*|arv\w*)\b/]];
  function read(text){
    // "What is costs covered?": every number in the app explains itself (nl/x-meaning.js), without the assistant.
    const num = window.NLMN && NLMN.read(text, true); if(num) return { kind:'num', num };
    let d = readWords(text);
    // minPension is only for people with a Swedish pension: anyone else gets the pension paper, unless they name it.
    if(d && window.NLMP && !NLMP.sweden() && !/min ?pension/.test(fold(text))){
      if(d.task === 'minpension') d = Object.assign({}, d, { task:'pension-paper' });
      if(d.options){ const has = d.options.some(o => (o.chapter || o.task) === 'pension-paper'); d = Object.assign({}, d, { options:d.options.filter(o => !has || (o.chapter || o.task) !== 'minpension').map(o => o.chapter === 'minpension' ? { label:(BOOK()['pension-paper'] || TASK['pension-paper']).title || TASK['pension-paper'].label, chapter:'pension-paper' } : o.task === 'minpension' ? Object.assign({}, o, { label:TASK['pension-paper'].label, task:'pension-paper' }) : o) }); }
    }
    if(window.NLMN && (!d || /^(miss|choose|say)$/.test(d.kind) || (d.kind === 'go' && /^costs? cover|^months of costs|^tackta/.test(fold(text)) && NLMN.bare(text)))){ const b = NLMN.bare(text) || ((!d || d.kind === 'miss') && NLMN.read(text)); if(b) d = { kind:'num', num:b }; }
    if(d && d.kind === 'go' && d.task === 'life-change'){ const e = EV.find(x => x[1].test(fold(text))); if(e) d.pl = Object.assign({}, d.pl, { ev:e[0] }); }
    return d;
  }
  // Everyday names of a line, in English and Swedish.
  const SAME = [['mortgage', 'bolan', 'bolanet'], ['insurance', 'forsakring', 'forsakringar', 'forsakringen'], ['rent', 'hyra', 'hyran'], ['food', 'groceries', 'mat', 'maten'], ['electricity', 'el', 'elen'], ['car', 'bil', 'bilen'], ['salary', 'lon', 'lonen']];
  function readWords(text){
    let s = fold(String(text || '').trim()).replace(/[?!.,;:]+/g, ' ').replace(/\s+/g, ' ').trim();
    if(!s || s.length > 160) return null;
    s = strip(s, RX.polite);
    const hasNav = RX.navverb.test(s);
    // "When does my credit card end?" → that line, where its end stands in the side panel.
    { const w = /^when (?:does|do|will|is|are)(?: (?:my|our|the))? (.+?) (?:end|ends|ending|stop|stops|over|finished|(?:be )?paid(?: off)?|go away)$/.exec(s) || /^nar (?:slutar|upphor|ar)(?: (?:min|mitt|mina|var|vart|vara))? (.+?)(?: (?:slut|betald|betalt|betalda|avbetald|avbetalt|over))?$/.exec(s);
      // The home loan has its own page: when it is paid off stands there.
      if(w && /^(mortgage|home loan|home|house|flat|apartment|bolan|bolanet|huset|lagenheten|bostaden)$/.test(w[1]) && /\bpaid\b|betald|betalt|avbetal/.test(s)) return { kind:'go', pl:{ p:'nl-future', tab:'networth' }, task:'networth' };
      // A line named in the other language: "försäkring" finds "Insurance", when there is exactly one.
      const bare = s.replace(/^((open|show( me)?|see|go to|take me to|visa|oppna|ga till) )?((my|our|the|min|mitt|mina|var|vart) )?/, ''), said = w ? w[1] : bare, pair = (w || !/^bolan/.test(said)) && SAME.find(x => x.includes(said));   // "bolån" alone is My home
      if(pair && typeof state !== 'undefined'){ const L = [['i', state.baseIncome], ['e', state.baseExpenses]].flatMap(([k, l]) => (l || []).map(x => [k + ':' + String(x.name).trim().toLowerCase(), fold(x.name)])), has = n => L.filter(x => toks(x[1], true).includes(n)); if(!has(said).length){ const hit = [...new Set(pair.flatMap(has).map(x => x[0]))]; if(hit.length === 1) return { kind:'go', pl:{ p:'nl-money', tab:'plan', row:hit[0] } }; } }
      const about = /^(?:what|how) about (?:(?:my|our|the) )?(.+)$|^hur ar det med (?:(?:min|mitt|mina) )?(.+)$/.exec(s); if(about){ const m = taskMatch(toks(about[1] || about[2])); if(m.length && m[0].s >= 0.95 && (!m[1] || m[1].s < 0.95)) return { kind:'go', pl:m[0].t.place, task:m[0].t.id }; }
      if(w && typeof state !== 'undefined'){ const hit = [['i', state.baseIncome], ['e', state.baseExpenses]].flatMap(([k, l]) => (l || []).map(x => [k + ':' + String(x.name).trim().toLowerCase(), fold(x.name)])).filter(x => x[1] === w[1] || x[1].includes(w[1]) || w[1].includes(x[1])); if(hit.length === 1) return { kind:'go', pl:{ p:'nl-money', tab:'plan', row:hit[0][0] } }; } }
    if(/\bfrom scratch\b|\bfran (borjan|noll)\b/.test(s)) return null;   // a fresh start is something to talk about
    { const f = !RX.how.test(s) && !RX.howSv.test(s) && !RX.walk.test(s) && fromWhen(s); if(f) return f; }
    // d) How do I … → the Handbook chapter
    if(RX.how.test(s) || RX.howSv.test(s)){
      const q = toks(RX.how.test(s) && !/^(hur|var) /.test(s) ? strip(s, RX.how) : s.replace(RX.howSv, '$2')); const m = taskMatch(q);
      if(m.length && m[0].s >= 0.62 && (!m[1] || m[0].s - m[1].s >= 0.06)) return { kind:'chapter', task:m[0].t.id };
      if(m.length && m[0].s >= 0.55) return { kind:'choose', text:'Which of these do you mean?', options:m.filter(x => x.s >= m[0].s - 0.12).slice(0, 3).map(x => ({ label:BOOK()[x.t.id] ? BOOK()[x.t.id].title : x.t.label, chapter:x.t.id })) };
      return { kind:'miss' };
    }
    // Walk me through it (app steps) — only when it names a task with an action; money lessons stay with the AI.
    if(RX.walk.test(s)){
      const rest = strip(s, RX.walk);
      // "my (retirement) plan" is the person's plan, not the action "to plan": that is a money lesson for the AI.
      const ownPlan = /\b(my|our|the|your|min|mitt|mina|var|vart|vara)\s+(\S+\s+)?(plan|plans|planer)\b/.test(rest);
      const q = toks(rest).filter(w => !(ownPlan && w === 'plan'));
      if(!q.some(w => VERB.has(w) || [...VERB].some(v => v.length > 3 && sim(v, w) >= 0.85))) return null;
      const m = taskMatch(q);
      if(m.length && m[0].s >= 0.62 && (!m[1] || m[0].s - m[1].s >= 0.06)) return { kind:'guide', task:m[0].t.id };
      return null;
    }
    // "plan" / "my plan" (one plan, not "plans") is Money, This month.
    if(/^((open|show( me)?|go to|take me to|visa|oppna|ga till) )?((my|our|the|min|var|mitt) )?(plan|planen)$/.test(s)) return { kind:'go', pl:{ p:'nl-money', tab:'plan' } };
    // "What happens if…" (with or without "show me") is a question for the assistant.
    if(/^(show me |tell me )?what (happens|would happen|if)\b|^vad (hander|skulle handa|om)\b/.test(s)) return null;
    // Doing, with an amount ("save 2000 more a month", "spara 2000 kr mer"):
    // the assistant prepares it. Moving is never doing.
    if(/\b(save|spara|add|lagg till|put|pay|betala)\b/.test(s) && /\b\d[\d ]*\b/.test(s.replace(/\b(in|from|until|till|by|i|fran|ar|year|aret)\s+(19|20)\d\d\b/g, ''))) return null;   // "2000" is an amount; "from 2028" is a year
    // "I need help with my budget": asking for advice, not for the help sheet.
    if(/\b(help (me )?(with|understand|to|figure)|need help|hjalpa? (mig )?(med|att|forsta))\b/.test(s) && !/\b(assistant|horizon|app|appen)\b/.test(s)) return null;
    // A worry or a remark about money is something to talk about, not a place to go.
    if(!hasNav && /\b(too (low|high|much|little|small|big)|went (up|down)|scary|worried|worrying|afraid|killing|lost my|for (lag|hog|lite|mycket)|orolig|radd)\b/.test(s)) return null;
    if(!hasNav && /^(when can|can (i|we) (retire|afford))\b/.test(s)) return null;
    if(RX.question.test(s) && !hasNav){ const m = taskMatch(toks(s)); if(m.length && m[0].s >= 0.95 && (!m[1] || m[1].s < 0.95)) return { kind:'go', pl:m[0].t.place, task:m[0].t.id }; return null; }
    const all = toks(s, true), content = toks(s);
    // A change with a number is doing, not moving: the AI prepares it.
    if(RX.changeNum.test(s) && all.some(w => /^\d/.test(w) && !/^20\d\d$/.test(w))) return null;
    const doing = content.some(w => DOING.has(w));
    const q = content.filter(w => !DOING.has(w));
    if(!q.length) return null;
    // a) place words: the whole request is a place
    const joined = q.join(' ');
    // "my home" is the home you own; "home" alone is Today. The Fun Fund's chart is on Next 12 months.
    const bare = s.replace(/^((open|show( me)?|see|go to|take me to|visa|oppna|ga till) )/, '');
    if(/^(my|our|mitt|vart) (home|hem)$/.test(bare)) return { kind:'go', pl:{ p:'nl-future', tab:'networth' }, doing };
    if(/^(the |my |our )?fun fund (chart|graph|growth)$/.test(bare) || /^show me the fun fund$/.test(s)) return { kind:'go', pl:{ p:'nl-money', tab:'forecast' }, doing };
    const pw = placePhr.find(x => x.phr.includes(joined)) || placePhr.find(x => x.phr.some(p => p.split(' ').length === q.length && p.split(' ').every((t, i) => typo(t, q[i]))));
    if(pw) return { kind:'go', pl:pw.pl, doing };
    // b) things inside pages
    const th = things(all, q); if(th) return Object.assign(th, { doing });
    // c) everyday words for tasks
    const m = taskMatch(q);
    const looksNav = hasNav || q.length <= 4 || doing;
    if(m.length && looksNav){
      const top = m[0], close = m.filter(x => x.s >= Math.max(0.55, top.s - 0.1));
      const samePlace = close.every(x => JSON.stringify(x.t.place) === JSON.stringify(top.t.place));
      if((top.s >= 0.72 || (top.s >= 0.6 && close.length === 1)) && (close.length === 1 || samePlace)) return { kind:'go', pl:top.t.place, task:top.t.id, doing };
      if(top.s >= 0.55) return { kind:'choose', text:'Which of these do you mean?', options:close.slice(0, 3).map(x => ({ label:x.t.label, go:x.t.place, task:x.t.id })), doing };
    }
    return looksNav ? { kind:'miss' } : null;
  }

  // ── Talking back (messages in the conversation) ──────────────────────────
  const chat = () => (state.nl && Array.isArray(state.nl.chat)) ? state.nl.chat : null;
  function say(text, buttons, extra){
    const c = chat(); if(!c) return;
    const id = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    c.push(Object.assign({ role:'assistant', kind:'dir', id, at:Date.now(), content:text, buttons:buttons || [] }, extra || {}));
    return id;
  }
  // Act on a decision. Returns true when handled (the AI is not called).
  function act(d, text){
    if(!d) return false;
    // minPension is only for people with a Swedish pension: anyone else is taken to the pension paper.
    if(d.task === 'minpension' && window.NLMP && !NLMP.sweden()) d = Object.assign({}, d, { task:'pension-paper' }, d.what ? { what:'A pension paper' } : {});
    if(d.kind === 'miss'){ remember(text); return false; }
    const doingNote = d.doing ? ' I only take you there: pressing the button is yours to do.' : '';
    if(d.kind === 'go'){
      const r = land(d.pl);
      if(r.blocked){ sayBlocked(r.blocked); return true; }
      const where = d.what ? `**${d.what}** in ${placeName(d.pl)}` : `**${placeName(d.pl)}**`;
      const book = d.task && BOOK()[d.task] ? [{ label:'How do I do it?', chapter:d.task }] : [];
      say(`Here is ${where}.${syncNote(d.pl)}${doingNote}`, book);
      return true;
    }
    if(d.kind === 'choose'){ say(d.text + doingNote, d.options.concat([{ label:'None of these: ask Horizon', ask:text }])); return true; }
    if(d.kind === 'say'){ if(d.missed) remember(text); say(d.text, d.buttons || []); return true; }
    if(d.kind === 'num'){ const r = NLMN.reply(d.num); say(r.text, r.buttons); return true; }
    if(d.kind === 'chapter'){ chapterMsg(d.task); return true; }
    if(d.kind === 'guide'){ say(`Let’s do it together: **${(BOOK()[d.task] || {}).title || TASK[d.task].label}**. Press the outlined part each time. I never press anything for you.`, [{ label:'Stop', stop:true }]); guide(d.task); return true; }
    return false;
  }
  function syncNote(pl){
    if(pl.p === 'nl-settings' && pl.set === 'sync'){ const on = typeof HZCloud !== 'undefined' && HZCloud && HZCloud.isConfigured && HZCloud.isConfigured(); return on ? '' : ' Sync is not connected on this device yet: **Connect and sign in** starts it.'; }
    return '';
  }
  function chapterMsg(id){
    const ch = BOOK()[id], t = TASK[id]; if(!ch) return;
    const steps = stepsText(ch, t);
    say(`**${ch.title}**\n` + steps.map((x, i) => `${i + 1}. ${x}`).join('\n'),
      [{ label:'Take me there', go:t.place, task:id }, { label:'Walk me through it', guide:id }, { label:'Open the chapter', book:id }], { chapter:id });
  }
  function stepsText(ch, t){ return ch.steps.map(st => st === '@go' ? `Open **${placeName(t.place.info ? { p:t.place.p, tab:t.place.tab } : t.place)}**.` : Array.isArray(st) ? st[0] : st); }
  const mdLite = s => H(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
  window.NL_MSG_RENDER = window.NL_MSG_RENDER || [];
  window.NL_MSG_RENDER.push((m, i) => {
    if(!m || m.kind !== 'dir') return null;
    const b = (m.buttons || []).map((x, j) => `<button type="button" class="${j === 0 && !x.ask && !x.stop ? 'nld-b main' : 'nld-b'}" onclick="NLD.press('${m.id}',${j})">${H(x.label)}</button>`).join('');
    return `<div class="nl-msg ai nld">${mdLite(m.content)}${b ? `<div class="nld-bs">${b}</div>` : ''}</div>`;
  });
  function press(id, j){
    const c = chat() || []; const m = c.find(x => x.id === id); const b = m && m.buttons && m.buttons[j]; if(!b) return;
    if(b.go){ const r = land(b.go); if(r.blocked){ sayBlocked(r.blocked); save(); NLP.refreshPanel(); } return; }
    if(b.chapter){ chapterMsg(b.chapter); save(); NLP.refreshPanel(); return; }
    if(b.guide){ guide(b.guide); return; }
    if(b.book){ openBook(b.book); return; }
    if(b.stop){ stopGuide(); return; }
    if(b.key){ nlSettingsKey(); return; }
    if(b.saved){ NLMN.addSaved(); return; }
    if(b.q){ NLP.ask(b.q); return; }
    if(b.ask){ window.__nlSkipReader = true; NLP.ask(b.ask); return; }
  }

  // ── The Handbook view ────────────────────────────────────────────────────
  // The minPension chapter is listed only for people with a Swedish pension, or when it was asked for by name.
  const abroad = () => !!window.NLMP && !NLMP.sweden();
  function openBook(focus){
    const book = (window.NL_HANDBOOK || []).filter(c => c.id !== 'minpension' || focus === c.id || !abroad());
    const groups = {}; book.forEach(c => { const t = TASK[c.id]; const g = t && t.place.p ? (t.place.p === 'nl-cando' ? 'Settings' : arrow(NLP.placeOf(t.place.p, t.place.tab)).split(' → ')[0]) : 'The assistant and the app'; (groups[g] = groups[g] || []).push(c); });
    const html = `<h2 id="nl-info-title">Handbook</h2><p class="nld-bk-l">How to do things in Horizon, step by step. Ask “how do I …” and Horizon opens the right chapter.</p>` +
      Object.entries(groups).map(([g, cs]) => `<h3 class="nld-bk-g">${H(g)}</h3>` + cs.map(c => { const t = TASK[c.id];
        return `<details class="nld-bk-c" id="nld-ch-${H(c.id)}"${c.id === focus ? ' open' : ''}><summary>${H(c.title)}</summary><ol>${stepsText(c, t).map(x => `<li>${mdLite(x)}</li>`).join('')}</ol><div class="nld-bs"><button type="button" class="nld-b main" onclick="nlCloseInfo();NLD.go('${H(c.id)}')">Take me there</button><button type="button" class="nld-b" onclick="nlCloseInfo();NLD.guide('${H(c.id)}')">Walk me through it</button></div></details>`; }).join('')).join('') +
      `<p><button class="nl-black" type="button" onclick="nlCloseInfo()">Close</button></p>`;
    if(typeof window.nlOpenInfo === 'function') window.nlOpenInfo(html);
    // The chapter asked for stands at the top of the window, after the first button has had the cursor.
    const go = () => { const c = document.getElementById('nld-ch-' + focus), w = document.getElementById('nl-info'); if(!c || !w) return; c.querySelector('summary')?.focus({ preventScroll:true }); w.scrollTop += c.getBoundingClientRect().top - w.getBoundingClientRect().top - 12; };
    if(focus) setTimeout(go, 60); else setTimeout(() => { const w = document.getElementById('nl-info'); if(w) w.scrollTop = 0; }, 60);
  }

  // ── Walk me through it: outline the next part to press; the person presses ──
  let G = null, gTimer = null;
  const SCOPES = ['.panel.active', '#nl-side', '#nl-bar', '#nl-tabbar', '#nl-info'];
  const visible = el => !!(el && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
  function findTarget(sel){
    if(!sel) return null;
    if(/^[#\[.]/.test(sel)){ for(const sc of SCOPES){ const root = document.querySelector(sc); const el = root && root.querySelector(sel); if(visible(el)) return el; } const el = document.querySelector(sel); return visible(el) ? el : null; }
    const want = fold(sel).replace(/\s+/g, ' ').trim(); let best = null;
    for(const sc of SCOPES){ const root = document.querySelector(sc); if(!root) continue;
      root.querySelectorAll('button,a,[role=tab],summary').forEach(el => { if(!visible(el)) return; const t = fold(el.textContent).replace(/\s+/g, ' ').trim();
        if(t === want || t.startsWith(want)){ if(!best || t.length < best.t.length) best = { el, t }; } });
      if(best) break; }
    return best ? best.el : null;
  }
  function guideSteps(id){
    const ch = BOOK()[id], t = TASK[id]; if(!ch || !t) return [];
    const out = [];
    ch.steps.forEach(st => {
      if(st === '@go'){ out.push(...navSteps(t.place)); return; }
      if(Array.isArray(st)) out.push({ t:st[0], target:st[1] }); else if(!ch.short) out.push({ t:st }); // short: the rest is only for reading
    });
    return out;
  }
  // The clicks a person makes to reach a place: the door, the tab, then the link or the line.
  const SUBGO = { 'nl-today/review':['Press **Write a full review** at the top right.', '#panel-nl-today [onclick*="today.report"]'], 'nl-money/bank':['Press **Bank files** under the table.'], 'nl-money/history':['Press **Changes to the plan** under the table.'], 'nl-money/waiting':['Press **Waiting for you two** under the table.'],
    'nl-future/wall':['Press **Life wall** at the top right.'], 'nl-future/family':['Press **If something happens** at the top right.', '#panel-nl-future [onclick*="family"]'], 'nl-future/networth':['Press the **My part of the home** card at the top, or the **Your home** row under your accounts.', '#nlf-tbl .nlq-go'], 'nl-future/goals':['Press **Your goals** under the side panel.', '#nl-side [onclick*="goals"]'] };
  function navSteps(pl){
    const s = [];
    if(pl.chat || pl.info && !pl.p) return s;
    const at = (panel, tab) => state.activePanel === panel && (!tab || NLP.tabOf(panel, NLP.defaultTab(panel)) === tab), phone = isPhone();
    const doorStep = d => s.push({ t:`Press **${d.label}**${phone ? '' : d.key === 'settings' ? ' at the top right' : ' at the top'}.`, target:`[data-nl-sec="${d.key}"]`, done:() => NLP.doorOf(state.activePanel) === d.key });
    if(pl.p === 'nl-cando'){ doorStep(NLP.DOORS.find(d => d.key === 'settings')); s.push({ t:'Press **What Horizon can do** under the side panel.', target:`#nl-side [onclick="NLP.go('nl-cando')"]`, done:() => at('nl-cando') }); return s; }
    const v = NLP.viewOf(pl.p, pl.tab), t = v.tab; doorStep(v.door);
    if(v.door.tabs.length > 1) s.push({ t:`Press the **${t[0]}** tab.`, target:`.panel.active button[role=tab][onclick="NLP.view('${t[1]}','${t[2]}')"]`, done:() => state.activePanel === t[1] && NLP.viewOf(t[1], NLP.tabOf(t[1], t[2])).tab === t });
    const key = pl.p + '/' + pl.tab, sg = SUBGO[key];
    if(sg) s.push({ t:sg[0], target:sg[1] || `#panel-${pl.p} [onclick="NLP.view('${pl.p}','${pl.tab}')"]`, done:() => at(pl.p, pl.tab) });
    if(pl.p === 'nl-settings' && pl.row) s.push({ t:`Press **${ROWNAME[pl.row]}**.`, target:`#panel-nl-settings [data-nl-row="${pl.row}"]`, done:() => at(pl.p) && NLP.chosen(pl.p) === pl.row });
    if(pl.p === 'nl-yourplan' && pl.row && window.NLY){ const pt = NLY.partOf(pl.row);
      s.push({ t:`Press **${pt.name}**.`, target:`#panel-nl-yourplan [data-nl-row="${pt.id}"]`, done:() => at(pl.p) && NLP.chosen(pl.p) === pt.id });
      s.push({ t:`Press **Change** next to **${pt.setting}** in the side panel.`, target:`#nl-side [onclick="NLY.pick_row('${pl.row}')"]`, done:() => at(pl.p) && NLP.ui(pl.p).set === pl.row }); }
    if(pl.p === 'nl-notebook' && KIND_TAB[pl.tab]){ const k = { files:'Letter', notes:'Note', decisions:'Decision', reports:'Report' }[pl.tab]; s.push({ t:`Press **${KIND_TAB[pl.tab]}** to show only those.`, target:`#panel-nl-notebook [onclick="NBK.kind('${k}')"]`, done:() => at(pl.p) && NLP.ui(pl.p).kind === k }); }
    return s;
  }
  function sayBlocked(why){ void why; say('There is nothing to show in full screen yet. Add what comes in and your costs first.', [{ label:'Set up your plan', go:{ p:'nl-yourplan', tab:'' } }]); }
  function guide(id){
    stopGuide(true);
    const steps = guideSteps(id); if(!steps.length) return;
    G = { id, steps, i:0, el:null, was:planSig(), saves:/^(Add|Change|Set|Say|Bring|Propose|Count|Tell|Write|Switch)\b/.test((BOOK()[id] || {}).title || '') && !['yourplan', 'notes', 'claude-key'].includes(id) };
    if(isPhone() && NLP.closeSheet) NLP.closeSheet();
    advanceDone(); paint();
    gTimer = setInterval(paint, 400);
  }
  // The plan as it is saved, without what Horizon writes by itself: a guide that asks for a change says "Done" only when it changed.
  const OWN = /^(nl|version|activePanel|activeSection|planThen|funFundStarts|nwHistory|exchangeRates|pending.*|rates.*|sync|lastModified|updatedAt|nlMisses|welcomeComplete)$/;
  function planSig(){ try { const o = {}; Object.keys(state).filter(k => !OWN.test(k)).sort().forEach(k => { o[k] = state[k]; }); if(o.home){ o.home = Object.assign({}, o.home); delete o.home.mAt; } const n = state.nl || {}; o.nl = [Object.keys(n.x || {}).filter(k => k !== 'before').map(k => [k, n.x[k]]), (n.history || []).map(h => [h.id, h.undone]), Object.values(n.proposals || {}).map(p => p.status)]; return JSON.stringify(o); } catch(_){ return ''; } }
  function advanceDone(){ while(G && G.i < G.steps.length && G.steps[G.i].done && G.steps[G.i].done()) G.i++; }
  ['pointerdown', 'wheel'].forEach(ev => document.addEventListener(ev, e => { if(G && !(e.target.closest && e.target.closest('#nld-guide'))) G.touched = G.i; }, { capture:true, passive:true }));
  function paint(){
    if(!G) return;
    advanceDone();
    if(G.i >= G.steps.length){ finishGuide(); return; }
    // The guide stands in the side panel: a folded panel opens for it, once a step.
    // Folded by the person's own press (the "hide panel" guide), it stays folded.
    if(G.panelAt !== G.i){ G.panelAt = G.i; if(NLP.panelFolded && NLP.panelFolded()) NLP.showPanel(); }
    const st = G.steps[G.i]; let el = findTarget(st.target);
    if(isPhone()) el = phoneSheet(st, el);
    if(G.el !== el){ if(G.el) G.el.classList.remove('nld-ring'); G.el = el; G.looks = 0; if(el){ el.classList.add('nld-ring'); if(!isPhone() || G.touched !== G.i) el.scrollIntoView({ block:'nearest' }); } }
    else if(el && !el.classList.contains('nld-ring')) el.classList.add('nld-ring');
    let bar = document.getElementById('nld-guide');
    if(!bar){ bar = document.createElement('div'); bar.id = 'nld-guide'; bar.setAttribute('role', 'status'); bar.setAttribute('aria-live', 'polite'); document.body.appendChild(bar); }
    const html = `<span class="nld-gn">Step ${G.i + 1} of ${G.steps.length}</span><span class="nld-gt">${mdLite(st.t)}</span><span class="nld-ga">${!el ? '<button type="button" class="nld-b main" onclick="NLD.next()">Next</button>' : ''}<button type="button" class="nld-b" onclick="NLD.stop()">Stop</button></span>`;
    if(bar.dataset.k !== G.id + ':' + G.i + ':' + !!el){ bar.innerHTML = html; bar.dataset.k = G.id + ':' + G.i + ':' + !!el; }
    placeBar();
    // Just after a step opens the page may still be moving: look again a few times. The first touch or scroll in a step ends it: from then on the scrolling is the person's.
    if(!isPhone() && el && G.touched !== G.i && G.looks < 4 && el.closest('#nl-ov, #nl-chat')){ G.looks++; keepClear(el, bar); }
    if(isPhone() && el && G.touched !== G.i && G.looks < 4){ G.looks++; keepClear(el, bar); }
  }
  // Where the guide stands. In the side panel, above what it shows, so it never covers the page.
  // On a phone the panel is a sheet: while it is closed the guide rests on top of it, so the Ask box stays free.
  function placeBar(){
    const bar = document.getElementById('nld-guide'); if(!bar) return;
    const side = document.getElementById('nl-side'), hd = document.getElementById('nl-face-hd'), root = document.documentElement;
    const float = isPhone() && side && !side.classList.contains('open');
    if(!float && hd){ if(bar.previousElementSibling !== hd) hd.after(bar); }
    else if(bar.parentNode !== document.body) document.body.appendChild(bar);
    bar.classList.toggle('float', !!float);
    bar.style.bottom = float ? Math.round(window.innerHeight - side.getBoundingClientRect().top + 8) + 'px' : '';
    if(float) root.style.setProperty('--nl-guide-h', Math.round(bar.offsetHeight + 16) + 'px'); else root.style.removeProperty('--nl-guide-h');
    // A short message stands at the top while the outlined part is in the lower half, so it never covers it.
    const q = isPhone() && G && G.el ? G.el.getBoundingClientRect() : null;
    root.classList.toggle('nld-low', !!q && (q.top + q.bottom) / 2 > (float ? bar.getBoundingClientRect().top : window.innerHeight) / 2);
  }
  function dropBar(){ const bar = document.getElementById('nld-guide'); if(bar) bar.remove(); document.documentElement.style.removeProperty('--nl-guide-h'); document.documentElement.classList.remove('nld-low'); }
  // Phone: a part inside the closed panel can only be shown with the panel open, and a part of the page only with it closed.
  // Once a step: a part that is not there (a cancelled form, a setup not finished) must never keep moving the panel or shut the conversation.
  function phoneSheet(st, el){
    const side = document.getElementById('nl-side'); if(!side || !st.target || G.sheetAt === G.i) return el;
    const open = side.classList.contains('open');
    if(el){ G.sheetAt = G.i; if(open && !side.contains(el) && !el.closest('#nl-tabbar, #nl-bar')) NLP.closeSheet(); return el; }
    if(G.triedAt === G.i) return el;
    G.triedAt = G.i;
    const chat = window.nlFace && nlFace() === 'chat';
    if(!open) NLP.openSheet();
    el = findTarget(st.target);
    if(!el && chat){ nlFlip('overview'); el = findTarget(st.target); if(!el) nlFlip('chat'); }
    if(el) G.sheetAt = G.i; else if(!open) NLP.closeSheet();
    return el;
  }
  // Phone: scroll the page so the outlined part stands clear of the top bar and of the guide.
  function keepClear(el, bar){
    if(el.closest('#nl-ov, #nl-chat')){ el.scrollIntoView({ block:'nearest' }); const q = el.getBoundingClientRect(), t = document.elementFromPoint(q.left + q.width / 2, q.bottom - 2); if(!t || !(el.contains(t) || t.contains(el))) el.scrollIntoView({ block:'center' }); return; }   // the panel's own black button may cover its last lines
    if(el.closest('#nl-side, #nl-tabbar, #nl-bar') || !bar.classList.contains('float')) return;
    const head = document.querySelector('.panel.active .nl-wrap > .nl-head'), inHead = head && head.contains(el), top = Math.max(document.getElementById('nl-bar')?.getBoundingClientRect().bottom || 0, head && !inHead ? head.getBoundingClientRect().bottom : 0) + (inHead ? 0 : 10), end = bar.getBoundingClientRect().top - 10, r = el.getBoundingClientRect();
    if(r.top >= top && r.bottom <= end) return;
    const by = r.height > end - top ? r.top - top : (r.top + r.bottom) / 2 - (top + end) / 2;
    let p = el.parentElement; while(p && p !== document.body && !(p.scrollHeight > p.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(p).overflowY))) p = p.parentElement;
    (p && p !== document.body ? p : document.scrollingElement).scrollBy({ top:by, behavior:'instant' });
  }
  new MutationObserver(placeBar).observe(document.getElementById('nl-side'), { attributes:true, attributeFilter:['class'] });
  function next(){ if(!G) return; if(G.el) G.el.classList.remove('nld-ring'); G.el = null; G.i++; paint(); }
  function finishGuide(){
    const bar = document.getElementById('nld-guide'); if(G && G.el) G.el.classList.remove('nld-ring');
    const same = !!G && G.was === planSig(), unsaved = same && G.saves;
    clearInterval(gTimer); G = null;
    if(bar){ bar.innerHTML = '<span class="nld-gt">' + (unsaved ? 'That’s all the steps. Nothing has been saved yet.' : same ? 'That’s all the steps.' : 'Done. That’s all the steps.') + '</span><span class="nld-ga"><button type="button" class="nld-b" onclick="NLD.stop()">Close</button></span>'; bar.dataset.k = 'done'; placeBar(); setTimeout(() => { if(!G && bar.dataset.k === 'done') dropBar(); }, 4000); }
  }
  function stopGuide(quiet){ if(G && G.el) G.el.classList.remove('nld-ring'); clearInterval(gTimer); G = null; document.querySelectorAll('.nld-ring').forEach(x => x.classList.remove('nld-ring')); dropBar(); void quiet; }
  // The person's own press on the outlined part moves the guide on.
  document.addEventListener('click', e => { if(!G || !G.el) return; if(G.el === e.target || G.el.contains(e.target)){ const at = G.i; setTimeout(() => { if(G && G.i === at) next(); }, 350); } }, true);
  document.addEventListener('keydown', e => { if(e.key === 'Escape' && G){ stopGuide(); } });

  // ── Misses: words the reader could not place (kept 90 days, no name) ──────
  const DAY = 864e5;
  function remember(text){
    try {
      if(!Array.isArray(state.nlMisses)) state.nlMisses = [];
      const cut = Date.now() - 90 * DAY;
      state.nlMisses = state.nlMisses.filter(x => x && x.at > cut);
      state.nlMisses.push({ t:String(text).slice(0, 160), at:Date.now(), page:state.activePanel || '' });
      state.nlMisses = state.nlMisses.slice(-300);
    } catch(_){}
  }
  const misses = () => { const cut = Date.now() - 90 * DAY; return (Array.isArray(state.nlMisses) ? state.nlMisses : []).filter(x => x && x.at > cut); };

  // ── Hooks used by the Ask box (index.html) ───────────────────────────────
  // Returns { handled:true } when a direction answered, so the AI is not called.
  window.nlReader = function(text){
    if(window.__nlSkipReader){ window.__nlSkipReader = false; return null; }
    const ch = NLP.typedChange && NLP.typedChange(text); if(ch){ ch.go(); return { handled:true }; }   // "Savings 30000": prepared at once, never saved
    // "What if something happens to …?": the app works it out itself, with the same numbers as the page (nl/x-survivor.js).
    const own = window.NLSV && NLSV.answer(text); if(own){ state.nl.chat.push(Object.assign({ role:'assistant', at:Date.now() }, own)); return { handled:true }; }
    let d = null; try { d = read(text); } catch(err){ console.warn('[nl] reader', err); return null; }
    // A number nobody knows, and no assistant to ask: say so, never guess.
    if(!d || d.kind === 'miss'){ const u = window.NLMN && NLMN.unknown(text); if(u){ remember(text); say(u.text, u.buttons); return { handled:true }; } }
    return act(d, text) ? { handled:true } : null;
  };
  // The AI may add buttons to places on this fixed list (it can never invent one).
  let pendingLinks = [];
  window.nlTakeLinks = () => { const l = pendingLinks; pendingLinks = []; return l.length ? l : null; };
  window.nlLinksHtml = links => `<div class="nld-bs">${links.map(l => { const t = TASK[l] || null, p = PLACES.find(x => x.id === l);
    const label = t ? t.label : p ? 'Open ' + placeName(p) : null; return label ? `<button type="button" class="nld-b" onclick="NLD.go('${H(l)}')">${H(label)}</button>` : ''; }).join('')}</div>`;
  const LINK_IDS = PLACES.map(p => p.id).concat(TASKS.map(t => t.id)).filter((v, i, a) => a.indexOf(v) === i);
  NLP.addTool({
    def:{ name:'add_place_button', description:'Put a button under your answer that takes the person to a place in Horizon. Use it whenever your answer names a page, tab or task in the app. You cannot open pages yourself; the person presses the button. Only these ids exist.',
      input_schema:{ type:'object', properties:{ to:{ type:'string', enum:LINK_IDS } }, required:['to'], additionalProperties:false } },
    label:() => 'Adding a button',
    run(input){ const to = String(input.to || ''); if(!LINK_IDS.includes(to)) return { error:'Unknown place.' }; if(!pendingLinks.includes(to)) pendingLinks.push(to); return { ok:true, note:'A button will appear under your answer.' }; }
  });
  NLP.addSystem(`
- Places in Horizon (for directions): ${PLACES.map(p => `${p.id} = ${placeName(p)}`).join('; ')}. Tasks: ${TASKS.filter(t => t.id !== 'minpension' || !abroad()).map(t => `${t.id} = ${t.label}`).join('; ')}. When your answer names one of these, call add_place_button so a button appears. Never describe a page or button that is not on this list.`);

  // ── For other files and the tests ────────────────────────────────────────
  window.NLD = {
    // Is this exactly a page's own name ("trips", "net worth")? Then it opens that page.
    isPlace:text => { const q = fold(text).trim(); return PLACES.some(x => x.words.includes(q)); },
    read:t => { const d = read(t); if(d && (d.kind === 'chapter' || d.kind === 'guide')) d.title = (BOOK()[d.task] || TASK[d.task] || {}).title || TASK[d.task].label; return d; }, placeName, PLACES, TASKS, press, openBook, guide:id => guide(id), next, stop:() => stopGuide(),
    go(id){ const t = TASK[id], p = PLACES.find(x => x.id === id); const pl = t ? t.place : p; if(!pl) return; const r = land(pl); if(r.blocked){ sayBlocked(r.blocked); save(); NLP.refreshPanel(); } },
    guideState:() => G ? { id:G.id, i:G.i, n:G.steps.length, step:G.steps[G.i] && G.steps[G.i].t, target:!!G.el } : null,
    guideSteps, findTarget, misses,
    missesHtml(){ const m = misses(); if(!m.length) return '<div class="nls-val">None yet</div><p class="nl-cs">When Horizon cannot place what you typed, the words are kept here for 90 days, so the task list can learn them.</p>';
      const top = {}; m.forEach(x => { const k = fold(x.t).trim(); top[k] = (top[k] || 0) + 1; });
      const list = Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 8);
      return `<div class="nls-val">${m.length} in the last 90 days</div><ul class="nld-miss">${list.map(([t, n]) => `<li>“${H(t)}”${n > 1 ? ` ×${n}` : ''}</li>`).join('')}</ul>`; },
    missesActs(){ return misses().length ? `<span class="nls-acts">${NLP.link('Copy the list', 'NLD.copyMisses()')}${NLP.link('Clear', 'NLD.clearMisses()')}</span>` : ''; },
    copyMisses(){ const txt = misses().map(x => `${new Date(x.at).toISOString().slice(0, 10)}\t${x.page}\t${x.t}`).join('\n'); try { navigator.clipboard.writeText(txt).then(() => NLP.toast('Copied. Paste it to whoever looks after Horizon.'), () => NLP.toast('Copy didn’t work on this device.', 'warn')); } catch(_){ NLP.toast('Copy didn’t work on this device.', 'warn'); } },
    clearMisses(){ const before = state.nlMisses; state.nlMisses = []; save(); NLP.rerender(); NLP.toast('List cleared', '', { label:'Undo', fn:() => { state.nlMisses = before; save(); NLP.rerender(); } }); },
  };

  // ── Look ────────────────────────────────────────────────────────────────
  const css = `
html.nl .nl-msg.nld b { font-weight:600; }
html.nl .nld-bs { display:flex; flex-wrap:wrap; gap:6px; margin-top:8px; }
html.nl .nld-b { border:1px solid var(--nl-edge); background:var(--nl-surface); color:var(--nl-ink); border-radius:999px; padding:6px 12px; font:500 12.5px var(--nl-sans); cursor:pointer; min-height:32px; }
html.nl .nld-b.main { background:var(--nl-black); color:#fff; border-color:var(--nl-black); }
html.nl .nld-b:focus-visible { outline:2px solid var(--nl-accent); outline-offset:2px; }
html.nl .nld-ring { outline:2px solid var(--nl-accent) !important; outline-offset:3px !important; }
html.nl #nld-guide { display:flex; align-items:center; flex-wrap:wrap; gap:6px 12px; margin:12px 16px 0; background:var(--nl-surface); color:var(--nl-ink); border:1px solid var(--nl-line); border-left:3px solid var(--nl-accent); border-radius:10px; padding:10px 12px; font:13.5px/1.45 var(--nl-sans); flex:0 0 auto; }
html.nl.nl-phone #nld-guide { margin-bottom:12px; display:grid; grid-template-columns:minmax(0,1fr) auto; gap:0 12px; padding:7px 10px 8px; }
html.nl.nl-phone #nld-guide .nld-gn, html.nl.nl-phone #nld-guide .nld-gt { grid-column:1; } html.nl.nl-phone #nld-guide .nld-ga { grid-column:2; grid-row:1 / span 2; align-self:center; }
@media (max-width:400px){ html.nl.nl-phone #nld-guide .nld-ga { flex-direction:column; } }
html.nl.nl-phone.nld-low .nl-toast.on { bottom:auto; top:62px; }
/* A phone on its side: the open panel gives its room to the outlined part. */
@media (max-height:500px){
html.nl.nl-phone .nl-side:has(#nld-guide) .nl-face-hd { padding:16px 0 4px; }
html.nl.nl-phone .nl-side:has(#nld-guide) .nl-wave { display:none; }
html.nl.nl-phone .nl-side:has(#nld-guide) .nl-face > .nl-black { position:static; box-shadow:none; }
html.nl.nl-phone #nld-guide { margin:4px 12px 6px; }
html.nl.nl-phone:has(#nld-guide) .nl-toast.on { bottom:auto; top:4px; padding:8px 16px; outline:1px solid rgba(255,255,255,.35); }   /* no free row on the page: over the black bar */
}
html.nl.nl-phone #nld-guide.float { position:fixed; left:12px; right:12px; bottom:calc(200px + env(safe-area-inset-bottom,0px)); z-index:1100; margin:0; box-shadow:0 6px 20px rgba(17,17,19,.12); }
html.nl #nld-guide .nld-gn { flex:1 0 100%; }
html.nl .nld-gn { font-size:12px; color:var(--nl-detail); white-space:nowrap; }
html.nl .nld-gt { flex:1 1 220px; min-width:0; } html.nl .nld-gt b { font-weight:600; }
html.nl .nld-ga { display:flex; gap:6px; }
html.nl .nld-bk-l { color:var(--nl-quiet); margin:0 0 10px; }
html.nl .nld-bk-g { font:600 13px var(--nl-sans); color:var(--nl-detail); margin:14px 0 4px; }
html.nl .nld-bk-c { border-top:1px solid var(--nl-line); padding:8px 0; } html.nl .nld-bk-c summary { cursor:pointer; font-weight:500; }
html.nl .nld-bk-c ol { margin:8px 0 4px; padding-left:20px; } html.nl .nld-bk-c li { margin:0 0 4px; }
html.nl .nld-miss { margin:6px 0 0; padding-left:18px; font-size:13px; color:var(--nl-quiet); }
`;
  const st = document.createElement('style'); st.id = 'nl-directions-css'; st.textContent = css; document.head.appendChild(st);
})();
