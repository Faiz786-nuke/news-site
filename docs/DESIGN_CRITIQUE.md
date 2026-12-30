# Design critique: NewsPortal, six pages

Reviewed on 29 December 2026 from the production build, at 360 x 740, 390 x 844, 844 x 390, 768 x 1024 and 1360 x 900. Items marked "earlier" were found in the one-page version. The rest were found in the first build of the six pages.

## Overall impression

The marine chart look is calm and distinct, and the market board gives the site a purpose at a glance. The weak point was space: on a phone, controls used the first screen and the news came after it.

## Usability

| Finding | Severity | What was done |
| --- | --- | --- |
| All five desks shared one page, 11 phone screens long. The stock market began 9.7 screens down (earlier) | Critical | Each desk has its own page, one tap away |
| At 360 px, five of six pages showed no complete headline before scrolling. Neither did Geopolitics and Today at 390 px | Critical | Market tiles take one line, the time window sits beside the title, and headlines come before photos |
| Sideways, Today and Indian IPOs showed no complete headline | Critical | The first desk moved up, and IPO labels sit on the figures instead of in a row above |
| Back left the site instead of closing a story (earlier) | Critical | The open story, topic and market live in the address, so back undoes each one |
| Page links were out of a thumb's reach (earlier) | Moderate | Tab bar at the bottom upright, rail at the left sideways |
| Markets with no stories led to an empty list | Moderate | They show the price and "No stories", and are no longer controls |
| AI skills suggested the same story twice, one above the other | Moderate | The suggestion skips whatever already leads the page |

## Visual hierarchy

| Finding | Severity | What was done |
| --- | --- | --- |
| The lead headline sat under a tall photo, below the fold even on a laptop | Moderate | Headline and summary first, photo after |
| Some leads had no photo, leaving a large empty panel | Moderate | A top story with a photo leads. If the photo fails to load, the next one takes over |
| AI skills opened with industry chatter rather than something to learn | Moderate | Industry stories keep their own topic and never lead |

## Consistency

| Finding | Severity | What was done |
| --- | --- | --- |
| Topic and market filters could be mistaken for each other | Minor | Topics are ink, markets are pink, everywhere |
| Off-topic stories came in from broad outlets | Moderate | Those outlets now count only when a story is on the desk's subject |

## Accessibility

- **Contrast:** the lowest measured is 5.2 to 1 in bright mode and 6.6 to 1 in dark. The target is 4.5.
- **Touch:** controls are at least 40 px. Market chips on cards are drawn at 28 px, with 42 px of reach on phones. Links inside the front page sentence follow the text size.
- **State:** never shown by colour alone.

## Checked

All six pages at all five sizes in both modes, 60 combinations: no sideways overflow, and at least one complete headline before scrolling.

## Still open

| Finding | Severity | Why it stays |
| --- | --- | --- |
| Topics are sorted by keywords, so some stories land in the wrong one | Minor | Fixing it properly needs a language model and a paid key |
| "Results" and "Money and central banks" can hold only two or three stories | Minor | It follows the news; they fill up in results season and at rate decisions |

## Second review: sections, stocks and reading

| Finding | Severity | What was done |
| --- | --- | --- |
| Sections ran on one after another down a long scroll | Critical | Each section is its own page, with a link to the next |
| Reading a story meant leaving the site | Critical | The article loads in the reader where the publisher allows it |
| A stock could not be opened | Critical | Every NSE and BSE stock has a page with five price ranges |
| Graphs were pink and grey | Moderate | Red or green only, with an arrow and a sign beside them |
| The header and footer were mostly empty | Moderate | A wide search field in one, five columns of links in the other |
| Choosing a new price range blanked the graph | Moderate | The old graph stays, dimmed, until the new one is ready |
| Twelve stock tiles pushed the news off a laptop screen | Moderate | They sit in one row that scrolls sideways |

The IPO page holds about half the stories it did. Google News links hide the publisher's address, so those stories could not open here and were replaced with Bing News, which finds fewer.
