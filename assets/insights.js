import { el, num, money, pct, price, sales } from './display.js';
import { minPrice, maxPrice } from './data.js';

export function writeNotes(m) {
  const dates = m.all.map(s => s.sale_date).filter(Boolean).sort();
  el('scope').textContent = `The dataset contains ${sales(m.all.length)} in ${m.cities.length} cities around ${m.campuses.length} campuses.
    Our usual price range is ${price(minPrice)} through ${price(maxPrice)}, inclusive.
    It retains ${sales(m.scoped.length)} and excludes ${num(m.all.length - m.scoped.length)}.`;
  el('window').textContent = `Recorded closings run from ${dates[0]} through ${dates.at(-1)}.
    The first and last years cover only part of a calendar year. ${num(m.all.length - dates.length)} records lack a closing date.`;

  const athens = m.cities.find(c => c.name === 'Athens, GA');
  const high = m.all.filter(s => s.price > maxPrice).length;
  const low = m.all.filter(s => s.price < minPrice).length;
  const top = athens.raw.reduce((v,r) => Math.max(v,r.price), 0);
  const otherMean = (athens.rawMean * athens.raw.length - top) / (athens.raw.length - 1);

  el('quality').innerHTML = `
    <p>Athens, Georgia, is a good place to see how much a single record can change a city's average.
    Its highest recorded price is ${money(top)}. If I leave out just that sale, the mean drops
    from ${money(athens.rawMean)} to ${money(otherMean)}. That one price accounts for
    ${money(athens.rawMean - otherMean)} of the difference. I can't tell from the listing alone
    whether the figure is a mistake or an unusually expensive transaction.</p>
    <p>For the main comparisons I included prices from ${money(minPrice)} to ${money(maxPrice)}, including both limits.
    Across the dataset, ${num(low)} sales fall below the lower limit and ${num(high)} exceed the upper one.
    That's ${pct((high+low)/m.all.length)} of all records. I kept the original records available so I could
    compare the same cities under both rules.</p>
    <table class="evidence">
      <caption>Athens, GA · rank among ${m.cities.length} cities</caption>
      <thead><tr><th>Measure</th><th>All prices</th><th>In range</th></tr></thead>
      <tbody>
        <tr><th>Sales</th><td>${num(athens.raw.length)}</td><td>${num(athens.rows.length)}</td></tr>
        <tr><th>Mean</th><td>${money(athens.rawMean)}</td><td>${money(athens.mean)}</td></tr>
        <tr><th>Median</th><td>${price(athens.rawMedian)}</td><td>${price(athens.median)}</td></tr>
        <tr><th>Mean rank</th><td>#${athens.rawMeanRank}</td><td>#${athens.meanRank}</td></tr>
      </tbody>
    </table>
    <p>With the full rule, Athens falls from #${athens.rawMeanRank} to #${athens.meanRank} by mean price.
    The median holds at ${price(athens.median)} because the middle of the price distribution barely moves.
    For someone budgeting for a typical home, I'd start with the median. For someone estimating
    total spending, I'd check those extreme transactions individually, since a real luxury sale
    would belong in that total.</p>
    <p class="sources"><a href="#q2">Q2 · Mean vs. median</a><a href="#q3">Q3 · Price rankings</a></p>`;

  el('reflection').innerHTML = `
    <p>I prefer using a coding agent for this project. The biggest advantage for me was how quickly
    I could get an interactive page and change it. I wanted to keep the site from Part 1. Its
    budget menu offered a few preset amounts. In Q8 I can now type both ends of a price range
    and see the city medians, the number of sales behind each one, and the written answer change together.</p>
    <p>In a Jupyter notebook, I could use pandas to group sales by city or write a SQL query to
    check which rows had both dates. I'd be able to inspect the intermediate rows right next to
    the calculation. To let a visitor try another budget, I'd also have to connect that calculation
    to inputs and redraw the chart. That's where I found the agent especially helpful.</p>
    <p>Reusing the first site raised a question about which records to count. Its price rule worked
    for the budget search, but Q9 needed every dated closing. Codex separated those calculations
    and checked the browser's formulas against the SQLite data. I'd use the agent again for the
    interface and keep a separate query for checking decisions like that one.</p>
    <p class="sources"><a href="#q8">Q8 · Time by budget</a><a href="#q9">Q9 · Monthly sales</a></p>`;
}
