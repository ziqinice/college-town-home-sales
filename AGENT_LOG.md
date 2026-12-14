# Agent log

## 2026-11-18: Assignment requirements, implementation, and validation

- **Tool:** ChatGPT Codex in the Codex desktop app.
- **Key prompt excerpt (verbatim):** “我想让你先完成这项作业”.
- **Scope:** The student requested completion of the website assignment and signed into GitHub when requested. Codex summarized the assignment requirements before implementing the site.
- **Agent produced:** A public repository generated from the instructor's starter template; the Campus & Keys HTML/CSS/JavaScript dashboard; linked campus, city, distance, and price filters; city price and distribution charts; median sale price, price per square foot, and days-on-market metrics; a sortable, paginated sales table with CSV export; methodology, citation, and README documentation.
- **Data decisions:** Codex read `AGENTS.md` and `docs/data_description_sheet.md` before analysis. The original five data files were retained unchanged. All views apply the inclusive $10,000–$5,000,000 price rule. Missing dates are not treated as zero, positive living area is required for price per square foot, and repeated addresses are retained.
- **Checks performed by Codex:** JavaScript parsing and five statistical scenarios were checked against independent calculations from the supplied SQLite file. Codex used the browser to check filters, a zero-result selection, sorting, pagination, and a 390-pixel mobile viewport. These are agent-performed checks, not claims of independent student review.
- **An error and its correction:** Codex initially entered a typo (“college-ton”) in the GitHub repository description. The browser state exposed it, and Codex corrected it to “college-town” before creating the repository. During code review, Codex also replaced a long missing-metric label with a dash to keep empty selections readable in the metric cards.
- **Student review:** The student has not yet reported a separate review of the completed site's calculations or presentation. This log summarizes the session; it is not a verbatim transcript of every tool call.
## Final project · December 2026

The student asked to continue the existing Campus & Keys project after reviewing the assignment requirements. They identified the model as GPT-6.2 Astra in the desktop app, with extra-high reasoning effort. For P2 they said they prefer AI because it speeds up interactive features and page revisions. Codex used that preference and concrete examples from the project to draft the reflection.

### Development and checking

1. The working version introduced the ten analyses, question-specific inputs, cross-filtered explorer, map, two-market comparison and both Insights essays.
2. Design round 1 introduced local open fonts, a campus neighborhood illustration, redesigned filters and a clearer hierarchy for market metrics.
3. Design round 2 separated the full-market and interactive questions in navigation and improved chart labels, ties, numeric precision, tax details and small-screen chart layouts.
4. Design round 3 added map zoom, pan, state labels and selection feedback. It improved the mobile transaction table, side-by-side comparison and precise distance entry.

Codex compared the JavaScript calculations on the CSV with independent checks using SQL and Python statistics on the SQLite copy. The 2,975 comparisons included city medians, means and ranks, campus tax sums, 2024–25 changes, all 72 city/year combinations, 21 bedroom selections, ten price ranges and 77 campus/budget/bedroom combinations. Both price endpoints, zero-result searches, missing dates and above-scope budgets were included.

Browser checks exercised map selection, panning and zoom, synced distance sliders and typed bounds, unknown basement values, arbitrary Q7–Q10 inputs, table sorting, pagination, share links and both themes. A fresh browser tab restored a combination with 54 matching Champaign sales and the second page in descending price order. Testing caught a Q10 median marker crossing a count label and a narrow desktop chart overflow. Both were corrected and rechecked. Codex performed the verification.

### Illustration

The built-in ImageGen tool generated the hero illustration. The website serves a JPEG copy in `assets/streetscape.jpg`. The final prompt was:

> Create a very wide 3:1 landscape illustration for the top of an elegant editorial housing report. Realistic architectural ink drawing on pure warm white, with fine engraved dark spruce linework and restrained, airy watercolor washes of eucalyptus green, sage, terracotta and golden ochre. Across the center, an American university-town streetscape: detailed gabled Craftsman and Queen Anne houses with front porches, mature deciduous trees, a brick collegiate clock tower rising behind the rooftops. Eye-level three-quarter street view with gentle perspective, impeccably observed architecture. Concentrate the tower and best homes in the middle and right. Keep the whole scene low and wide, with the tops and porches in view. Let the fine lines and washes dissolve into entirely blank white paper at left, above and below, like a sophisticated architectural travel sketch. No border, sky wash, logos, words, numerals, watermarks, or UI.
