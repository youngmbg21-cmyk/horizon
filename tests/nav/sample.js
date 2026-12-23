/* A made-up plan for the tests. The app itself starts empty, so the tests bring
   their own trips, places, accounts and amounts. Nobody's real numbers.
   Call SAMPLE.fill() in the page (it writes to `state`). */
module.exports = function fill(){
  const id = () => genId(), l = (name, amount, type) => ({ id:id(), name, amount, type:type || 'fixed' });
  Object.assign(state, {
    citizenship:'SE', homeBase:'SE', currency:'SEK', baseCurrency:'SEK', welcomeComplete:true, currentAge:44, birthYear:1982, retirementAge:69,
    baseIncome:[l('Alex', 60000), l('Sam', 38000)],
    baseExpenses:[l('Mortgage', 21000), l('Groceries', 8000, 'variable'), l('Service charge', 5000), l('Cleaning', 1500, 'variable'), l('Insurance', 1200), l('Union fee', 600), l('Family support', 5000), l('Phone', 900), l('Allowance', 9000)],
    baseSavings:20000,
    externalAssets:[
      { id:id(), name:'Oak Fund', balance:600000, monthlyContribution:9000, growthRate:4, accountType:'standard', taxRate:30, assetType:'investment' },
      { id:id(), name:'Northwind', balance:500000, monthlyContribution:0, growthRate:7, accountType:'standard', taxRate:30, assetType:'investment' },
      { id:id(), name:'Blue Harbour', balance:300000, monthlyContribution:0, growthRate:7, accountType:'standard', taxRate:20, assetType:'investment' }],
    retirementExpenses:[l('Housing', 16000), l('Food', 8000, 'variable'), l('Healthcare', 3000), l('Travel', 7000, 'variable')],
    trips:[
      { id:id(), name:'Paris', country:'France', spent:0, status:'planning', icon:'🗼', expenses:[{ id:id(), name:'Flights', date:'2026-05', amount:12000 }, { id:id(), name:'Hotel', date:'2026-08', amount:20000 }] },
      { id:id(), name:'Chicago', country:'USA', spent:0, status:'booked', icon:'🌆', expenses:[{ id:id(), name:'Flights', date:'2026-06', amount:15000 }, { id:id(), name:'Hotel', date:'2026-07', amount:30000 }] },
      { id:id(), name:'Cape Town & Nairobi', country:'South Africa / Kenya', spent:0, status:'planning', icon:'🦁', expenses:[{ id:id(), name:'Flights', date:'2026-10', amount:30000 }, { id:id(), name:'Hotel', date:'2026-12', amount:60000 }] }],
    places:[['Nairobi','Kenya','🇰🇪',35000,10,-1.286,36.817],['Lisbon','Portugal','🇵🇹',45000,10,38.717,-9.139],['Chiang Mai','Thailand','🇹🇭',22000,5,18.789,98.984],['Málaga','Spain','🇪🇸',40000,20,36.721,-4.421]]
      .map(p => ({ id:id(), kind:'retirement', name:p[0], country:p[1], flag:p[2], costOfLiving:p[3], taxRate:p[4], climate:'Warm', healthcare:'Good', infrastructure:'Good', notes:'', lat:p[5], lng:p[6] })),
  });
};
