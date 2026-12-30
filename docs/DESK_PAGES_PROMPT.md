# Desk pages prompt

The second brief for NewsPortal. It builds on `REDESIGN_PROMPT.md` (what the product is) and `DESIGN.md` (how it looks). Where this file differs from the first brief, this file wins.

---

## 1. Goal

Turn the five desks from sections of one long page into five full pages, each with enough variety to be worth visiting on its own. Make the phone the first-class way to read, held upright or sideways.

## 2. Why

Measured on the current build, on a 390 x 844 phone:

- The page is 11 screens long. AI skills starts 8.5 screens down and Stock market 9.7.
- Held sideways (844 x 390), the first screen shows the headline and the tops of three market tiles. No story is visible.
- Each desk holds about 30 stories, from 2 to 8 feeds, with no way to look at one subject inside a desk.
- The phone's back button leaves the site instead of closing an open story.

## 3. Pages

| Address | Page | What only this page has |
| --- | --- | --- |
| `/` | Today | The day in a sentence, the market board, and the top few stories of each desk with a way into the rest |
| `/geopolitics` | Geopolitics | The market board as a filter |
| `/ipos` | Indian IPOs | The stage track, and issues open now with their figures side by side |
| `/founders` | Founders | Money raised lately, as a list of amounts and companies |
| `/ai-skills` | AI skills | Learning progress and tick-off |
| `/stock-market` | Stock market | Indian indices, rupee, gold and oil |

Every desk page has its own title and description, renders its stories on the server, and works when opened directly.

## 4. Anatomy of a desk page

1. **Intro.** Desk name, how many stories from how many outlets, and how fresh.
2. **The desk's own instrument** from the table above. It must be useful, not decoration.
3. **Topic tabs.** "All" plus the desk's topics, each with a count. They stay in reach while scrolling. The time window sits beside them.
4. **All view.** A lead story, a few strong seconds, then one section per topic with its best stories and a button for the whole topic.
5. **Topic view.** Every story in that topic, more on request.

Choosing a topic or a market changes the address, so back, reload and sharing all work.

### Topics

- **Geopolitics:** India and neighbours, energy and shipping, trade and technology, money and central banks, conflict and defence, politics
- **Indian IPOs:** open now, allotment, just listed, in the pipeline, the bigger picture
- **Founders:** funding, deals, results, setbacks, lessons, company news
- **AI skills:** learn by doing, tools to try, worth understanding, industry news
- **Stock market:** market today, results, stocks in focus, gold oil and currency, funds and savings, companies

A story has exactly one topic, set by keyword rules with unit tests.

## 5. Sources

About 60, up from 24, all checked before being added. Still no keys and no article scraping.

- **Feeds** from publishers with a real point of view for the desk: trade press (gCaptain, OilPrice, Defense News), regional press (The Diplomat, Asia Times), primary sources (Federal Reserve), practitioner writing (First Round Review, Lenny's Newsletter, Sebastian Raschka, Real Python).
- **Open APIs** that need no key: Hacker News search (Algolia) and Dev.to.
- **Google News** for IPO topics. It refuses bursts, so call it one request at a time.
- Keyed APIs such as NewsAPI or GNews are not used. Their free plans have low daily limits, and the feeds above already cover more.

Rules: one outlet has one name however many of its feeds are read. Evergreen writing such as founder essays ages slowly. Aim for 60 to 110 stories on every desk, with no outlet dominating.

Each page sends only its own stories to the browser. Search fetches the full set when it is first opened.

## 6. Phone, upright

- **Tab bar at the bottom**, within thumb reach: Today, World, IPOs, Founders, AI, Stocks. Icon and word, current one marked by more than colour.
- The top bar keeps only the name, search, saved and mode.
- Topic tabs scroll sideways and stick to the top.
- After the lead, stories become compact rows: headline left, small photo right. More stories per screen than cards.
- The reader fills the screen. **Back closes it.** Swiping left or right moves between stories.
- Nothing is reachable only by hover.

## 7. Phone, sideways

Height is the scarce thing, so spend width instead.

- The tab bar becomes a **rail on the left**, clear of the camera cut-out.
- The page title and its facts share one line. Topic tabs share the sticky row with nothing else.
- The lead story puts its photo beside its words. Rows go two across.
- The reader splits: photo and actions on the left, words scrolling on the right.
- At least one full headline is visible without scrolling on every page.

## 8. Critique, then fix

When it is built, run the design critique framework on real screenshots: first impression, usability, hierarchy, consistency, accessibility. Look at desktop, upright and sideways, bright and dark. Record findings with severity in `docs/DESIGN_CRITIQUE.md`, fix every critical and moderate one, and check each fix on screen.

## 9. Done means

- [ ] Six addresses work directly, each with its own title
- [ ] Every desk has at least 50 stories and at least 8 outlets on a normal day
- [ ] Topic, market and story survive reload; back undoes each in turn
- [ ] No sideways overflow at 360, 390, 844 x 390, 768 and 1360 wide
- [ ] A headline shows without scrolling in every one of those sizes on every desk page
- [ ] Every main control is at least 40 px to touch
- [ ] Tests, types, DESIGN.md lint and production build pass, with no console errors
- [ ] The critique is recorded and its critical and moderate findings are fixed
