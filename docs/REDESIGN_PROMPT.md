# NewsPortal redesign prompt

This is the full brief for rebuilding NewsPortal. It is written so that any capable coding agent (or person) can execute it from start to finish without further questions. `DESIGN.md` in the project root holds the exact visual values; this file holds everything else.

---

## 1. Role and goal

You are the design lead and the senior engineer on a two-role team. Rebuild NewsPortal as a personal news desk for one reader: an investor in India who also builds things. In five minutes they want to know what happened in the world that could move their money, which IPOs matter this week, what other founders are doing, and what to learn next in AI.

The page has one job: **show the news that matters to this reader, in their order of priority, and make the link between an event and a market visible.**

## 2. What exists today (reverse-engineered)

There are two codebases.

| Location | What it is |
| --- | --- |
| `news-site/` | An untouched `create-next-app` starter (Next 15, React 19, Tailwind 4). No news code. Dependencies were installed on Windows. |
| `my-news-app/` (older, elsewhere on disk) | The real first version. Vite + React, one 17 KB `App.jsx`. |

How the older app works, and what to do with each part:

| Observed behaviour | Verdict |
| --- | --- |
| Home calls NewsAPI `top-headlines?country=in`; categories call GNews | Replace. Both keys are readable in the browser, and free tiers are limited. Fetch public RSS on the server, with no keys. |
| Nav: World, Business, Technology, Sports, Entertainment, Science, Lifestyle | Replace with the reader's own priorities. |
| 19 sub-links (Europe, Asia, Food...) collapse into a few topics, so different links show the same news | Remove. Every control must do something distinct. |
| Search, Sign In, Register, newsletter and social links do nothing | Build search properly. Remove the rest. |
| First 5 stories get images, everything else is a plain list, in API order | Replace with explicit, explainable ranking. |
| Theme toggle starts at light on every load and forgets the choice | Rebuild: follows the system, remembers a choice, never flashes. |
| Footer shows office addresses and phone numbers that are not real | Remove. Say where the news comes from instead. |
| Shows a date only, never a time | Use relative time. Age matters for market news. |
| No loading shape, no retry, no saved or read state | Build all of these. |

Keep: the name NewsPortal, one-click dark/light, and links that open the original publisher.

## 3. News priorities

Desks appear in this order. The order is the product; do not reorder by volume or recency.

1. **Geopolitics** - world events *that could influence financial markets*. Wars, sanctions, tariffs, oil supply, shipping lanes, elections with economic consequences, central banks under political pressure. A world story with no plausible market link does not appear.
2. **Indian IPOs** - draft filings, SEBI approvals, price bands, subscription figures, allotment, listing. Mainboard and SME.
3. **Founders** - funding, acquisitions, shutdowns, founder stories. India first, then global.
4. **AI skills** - material that makes the reader better at using or building with AI: tutorials, tools, techniques, courses. Practical items outrank corporate announcements.
5. **Stock market** - general Indian market news. The original app's purpose included it, so it stays, last and quietest.

## 4. Sources

Public RSS/Atom feeds, fetched on the server. No API keys, no scraping of article pages.

- Geopolitics: BBC World, CNBC World, Al Jazeera, New York Times World, The Hindu International, DW, CNBC Economy, ET Foreign Trade
- Indian IPOs: Economic Times IPO, Google News (India IPO query), plus IPO stories found in the Founders and Stock market feeds
- Founders: Inc42, Entrackr, YourStory, ET Startups, TechCrunch Startups
- AI skills: KDnuggets, Machine Learning Mastery, Towards Data Science, Hugging Face, Simon Willison, OpenAI
- Stock market: Economic Times Markets, Mint Markets, BusinessLine Markets

Market prices: Yahoo Finance chart endpoint, for Brent crude, gold, USD/INR, Nifty 50, US 10-year yield and the PHLX Semiconductor index. It is unofficial, so the page must work fully without it.

Rules:

- Time out each feed after 6 seconds. One dead feed must never break the page.
- Refresh at most every 5 minutes, shared by all visitors.
- Show headline, a short summary (280 characters at most), image if the feed has one, source and time. Always link to the publisher. Never reproduce articles.
- Treat feed content as untrusted: strip all HTML, allow only `http(s)` links and images.

## 5. Ranking and enrichment

Rules, not a language model: instant, free, and explainable. Pure functions with unit tests.

**Market channels.** Tag each story with the markets it could touch: crude oil, gold, rupee, Nifty 50, US yields, chips, shipping, defence, trade. Tag by whole-word matching on headline and summary.

**Routing.** The feed gives a default desk. A story about an Indian IPO goes to Indian IPOs whichever feed it came from.

**Impact (geopolitics).** 1 to 4, from event severity, number of channels touched, a mention of India, and how many outlets report it.

**Score.** Impact and relevance, decayed by age. Half-life: 14 h geopolitics, 30 h IPOs, 36 h founders, 96 h AI skills, 14 h stock market.

**Duplicates.** Group near-identical headlines in a desk. Show one, and list the other outlets in the reader.

**IPO facts.** When the text states them, extract stage (filed, open, allotment, listed), price band, issue size and times subscribed. Never guess a missing figure.

**Founder facts.** Extract the amount raised when stated.

**AI skill kind.** Tutorial, tool, or reading.

**Explain it.** The reader panel states why a story ranks where it does, in plain words. Never predict direction and never suggest buying or selling.

## 6. The signature interaction: the market board

A row of markets sits at the top. Each shows its name, latest price, day change, a small line for the session, and **how many of today's stories could move it**.

Choosing a market filters the whole page to the stories that touch it. This works backwards too: each geopolitics story lists its channels, and choosing one selects that market on the board. That two-way link between event and market is what the product is remembered for. Channels without a single price (shipping, defence, trade) appear as plain filters in the same row.

## 7. Other interactions

- **Reader panel.** Opening a story slides in a panel with image, summary, why it ranks here, markets touched, other outlets, save, copy link, previous/next, and a clear "Read at <publisher>" button.
- **Search.** `/` or `Ctrl/Cmd+K`. Searches everything loaded, as you type, with arrow-key selection.
- **Desk bar.** Sticky, with live counts. Jumps to a desk and marks the current one.
- **Time window.** 6 hours, 24 hours, or everything.
- **IPO stages.** Filter by filed, open, allotment, listed.
- **Save and read state.** Kept on the device. Read stories recede without disappearing.
- **AI skills: mark as learned.**
- **New stories.** Check every 5 minutes. Offer the new stories; never move the page under the reader.
- **Keyboard.** `J`/`K` move through stories in the reader, `Esc` closes, `T` switches theme.

## 8. Dark and bright modes

Both modes are first-class, designed as a pair.

- Concept: a marine chart by day and the same chart on a ship's bridge at night. Bright is pale water, white land and deep ink. Dark is deep blue-black with softened, never pure, white.
- First visit follows the operating system. A choice is remembered.
- No flash of the wrong mode on load: set the mode before first paint.
- The switch spreads from the button outward in one short movement. With reduced motion it changes instantly.
- Every colour has a value per mode; nothing is inverted by filter. Images dim slightly in dark mode.
- All text meets WCAG AA in both modes.
- The browser's own controls (scrollbars, address bar) match.

## 9. Visual direction

Follow `DESIGN.md` exactly. In short: nautical-chart world, tonal layers instead of shadows, magenta as the single accent (the colour charts use for warnings and routes), and pressure rings to show impact. Avoid the stock looks: cream paper with a serif, black with one neon accent, imitation newspaper, purple gradients, floating glass cards.

## 10. Technical shape

- Next.js App Router, TypeScript strict, in `news-site/`. Use what is already installed: Tailwind 4 base, Headless UI for dialogs, lucide icons. One new dependency: an XML parser.
- `src/lib/` holds pure, tested logic: feed list, parsing, classification, ranking, markets. `src/components/` holds UI. The page is server-rendered with real stories, then becomes interactive.
- `GET /api/news` returns the same data for refreshes.
- Design tokens are exported from `DESIGN.md` to CSS. Components never hard-code a colour.
- Move to patched releases of Next 15.5 and React 19.1.

## 11. States and copy

- Plain words, sentence case, no hype.
- Empty desk: say which filter caused it and offer to clear it.
- Feed failure: name the outlets that did not respond, once, in the footer. If every feed fails, say so and offer a retry.
- Missing price: "No price", with the filter still usable.

## 12. Accessibility and quality floor

- Works from 360 px to wide desktop with no sideways page scrolling.
- Full keyboard use, visible focus, focus held inside open panels and returned on close.
- Touch targets of 40 px or more for primary controls.
- State never shown by colour alone.
- Reduced motion respected.

## 13. Definition of done

- [ ] `DESIGN.md` lints with 0 errors
- [ ] Unit tests, type check and production build pass
- [ ] Desks appear in the priority order, filled with today's real stories
- [ ] Choosing a market filters stories; clearing restores them
- [ ] Reader, search, save, read state, time window and IPO stages work
- [ ] Theme persists across reloads with no flash, and both modes were checked by eye
- [ ] Checked at phone and desktop widths, with no console errors
- [ ] The older `my-news-app` is unchanged

## 14. Out of scope

Accounts, newsletters, push notifications, AI-written summaries, trading signals and hosting.
