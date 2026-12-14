# Campus & Keys

Explore housing markets around 11 U.S. universities using 35,442 recorded sales. Compare what homes sold for, how quickly they went under contract and how far a given budget will take you from campus. [Open Campus & Keys](https://ziqinice.github.io/college-town-home-sales/)

## Explore the data

- **Market explorer.** Select a campus on the map or choose a city, year, bedroom count, price range, distance and basement status. The summary, price distribution and sale records follow the selection. Click a table heading to sort, or export the filtered records as CSV. **Share view** copies the current settings and table page. [Explore](https://ziqinice.github.io/college-town-home-sales/#explorer)
- **Ten market questions.** Q1–Q6 cover city prices, mean versus median, rank changes, annual changes, time to contract and property taxes. Q7–Q10 let you change bedroom counts, price limits, locations and years. Each answer and chart recalculates from the records for that question. [Market questions](https://ziqinice.github.io/college-town-home-sales/#q1)
- **Compare markets.** Select two cities or campus areas to compare median price, sales volume, time to contract, distance and price per square foot. [Compare](https://ziqinice.github.io/college-town-home-sales/#compare)
- **Insights.** See how unusual transaction prices affect Athens, Georgia, and read about building and checking the site with a coding agent. [Insights](https://ziqinice.github.io/college-town-home-sales/#insights)

## How to read the numbers

The default price range is $10,000 through $5,000,000 inclusive. It retains 35,371 sales. Q2 includes every price, Q3 compares both scopes, and Q9 includes every dated closing in the selected city and year. Q7, Q8 and Q10 retain the default price limits. Each city combines city and state. Campus areas follow the university assignment for each sale.

Days on market measures listing to contract and requires both dates. Q6 divides total tax by total sale price after retaining positive taxes strictly below 10% of the price. Dates, prices, sales counts and other data rules are documented on the site. [Methods](https://ziqinice.github.io/college-town-home-sales/#methodology)

## How it was built

ChatGPT Codex Desktop assisted with the analysis, implementation and testing. The final project used GPT-6.2 Astra. The site runs in the browser with HTML, CSS and JavaScript. It reads the original CSV directly. GitHub Actions publishes the repository to GitHub Pages. The commit history records the initial working version and three subsequent design rounds.

The calculations were checked independently using the supplied SQLite database, including tied rankings, exact price endpoints, empty selections, monthly counts and budgets above the price ceiling. Browser checks covered live inputs, map selection and zoom, table sorting and pagination, share links, both themes and responsive layouts. [Project log](AGENT_LOG.md)

## Sources and credits

- College-town home sales dataset, version 1.0 (2026), University of Illinois-Deloitte Foundation Center for Business Emerging Technologies. Data collected March 2026. [Data description sheet](docs/data_description_sheet.md)
- State boundaries from US Atlas 3.0.1, based on U.S. Census Bureau cartographic boundaries. Map pins use the median sale coordinates of the largest sample city in each campus area. [US Atlas](https://github.com/topojson/us-atlas)
- Locally hosted DM Sans and DM Serif Text under the SIL Open Font License. [DM Sans license](assets/dm-sans-LICENSE.txt) · [DM Serif Text license](assets/dm-serif-text-LICENSE.txt)
- The neighborhood illustration was generated for this project. The data charts use the sale records. [Illustration details](AGENT_LOG.md#illustration)
