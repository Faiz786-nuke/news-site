# NewsPortal

This is my personal hobby project. I made it for my own reading, to keep up with geopolitics, Indian IPOs, founders, AI skills and the stock market in one place. It is not a commercial product, and it is not connected to any of the outlets it reads.

It has a front page and five pages, one for each subject.

| Page | Address | At the top |
| --- | --- | --- |
| Today | `/` | The biggest story, the markets, and a way into each desk |
| Geopolitics | `/geopolitics` | Markets that filter the stories |
| Indian IPOs | `/ipos` | Issues taking bids now |
| Founders | `/founders` | Money raised lately |
| AI skills | `/ai-skills` | Your learning progress |
| Stock market | `/stock-market` | Stock search, Indian indices, your stocks and big names |
| One stock | `/stocks/RELIANCE.NS` | Its price today, this week, and over 1, 3 and 5 years |
| My portfolio | `/portfolio` | Your Angel One holdings, what they are worth, and the news about them |
| Catch up | `/catch-up` | Up to seven new stories, one card at a time, and then it ends |
| IPO calendar | `/ipos?topic=calendar` | When each issue opens, closes, is allotted and lists |
| Your news | `/your-news` | Words, topics and outlets to hide or see more of |

Each desk page splits into sections, one per page, with a link to the next at the end. On a phone the pages sit in a tab bar at the bottom, or down the left side when you turn it.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. Only My portfolio needs a key; everything else works without one. News comes from public RSS feeds, Bing News searches, Hacker News and Dev.to. Prices and stock search come from Yahoo Finance, which has no official public API, so it can change or be delayed.

For daily use, `npm run build` once and then `npm start` is faster.

## Getting new stories

The round button in the top bar, or the N key, asks every outlet again and shows what came. Its ring fills over 15 minutes as the stories on screen get older. Pages also check by themselves every five minutes and offer what they find.

The outlets are asked at most once every 30 seconds, however often the button is pressed. An outlet that does not answer keeps its last stories on the page.

What came is listed under "Just in" at the top of the page, newest first. When little is new, the list is filled up to six with stories you have not opened, so each press brings something else to read. Expect fewer new stories at night, when most Indian outlets are quiet.

## Adding an outlet

Add its feed to `src/lib/sources.ts`. Check first that its stories carry dates and that the newest is recent, because undated stories are left out. Mark a feed `broad` when it covers more than its desk, so only stories on the subject count.

## Reading articles here

Opening a story loads the publisher's article into the site. Articles for subscribers, and publishers that refuse, show the summary and a link instead.

This is meant for your own reading. Before you put the site online for other people, get permission from the publishers to show full articles. Bing's news feeds are also for personal use only.

## Your choices and catching up

What you hide, what you favour, what you save and how far you have caught up stay in this browser. Another device or browser starts fresh, and clearing the browser's site data clears them.

A hidden outlet, topic or word disappears from every page, but search still finds it. A favoured one moves up without taking over the page.

## Connecting Angel One

1. Sign in at https://smartapi.angelone.in and add an app.
2. Set its redirect address to `http://localhost:3000/api/portfolio/callback`. My portfolio shows the exact address to use.
3. Paste the app's API key after `ANGEL_ONE_API_KEY=` in `.env.local`, then open My portfolio and choose Connect Angel One.

You sign in on Angel One's own page, once a day, because every sign-in ends at midnight.

What to know about safety:

- Angel One has no view-only access that we could find, so the access it gives could also place orders. This site contains no code that does. It only reads holdings, and reads your client code when you disconnect, to sign you out.
- The access stays in the server's memory. It is not sent to the page or saved to a file, and a restart forgets it.
- Connecting is refused over plain http, except on this computer.
- Angel One requires each request to include this computer's network address and hardware (MAC) address, so those are sent to it. If you registered a static IP there, put it after `ANGEL_ONE_PUBLIC_IP=`.
- Yahoo Finance is told the names of your stocks, for the small graphs, but not how many you own.
- Never share `.env.local` or upload it anywhere.
- `next.config.ts` keeps the access out of a development log, using a part of Next.js that may change. The comment there says how to check it after an update.

Before other people use this, add user accounts and https, and check Angel One's terms.

## Reading it on your phone

The site can run on Vercel, set to private so that only you can open it. `vercel.json` runs it from Mumbai. `.vercelignore` leaves the portfolio out of the hosted site, so that part works only on your own computer. Every push to GitHub updates the hosted site.

Do not add `ANGEL_ONE_API_KEY` to Vercel. The hosted site does not use it.

## Where IPO dates come from

There is no free official source, and the broker sites do not allow copying. So the site reads the IPO articles it already lists, takes the dates they state, and goes with the date most outlets agree on. Each issue names its source. If only the closing date is known, allotment and listing are worked out from it (one and three working days later) and marked as estimates. Only fixed national holidays are counted, so an estimate can be a day or so early.

Small issues that no listed article covers will be missing. Check dates with your broker before you apply.

## Where things are

| File | What it does |
| --- | --- |
| `docs/REDESIGN_PROMPT.md` | The brief for the redesign |
| `docs/DESK_PAGES_PROMPT.md` | The brief for the five pages and the phone layouts |
| `docs/DESIGN_CRITIQUE.md` | What the design review found and how each point was solved |
| `DESIGN.md` | Colours, type, spacing and rules for both modes |
| `src/lib/sources.ts` | The list of feeds. Add or remove one here |
| `src/lib/article.ts` | Fetches an article and keeps only its text and pictures |
| `src/lib/stocks.ts` | Price history, stock search and the big names |
| `src/lib/rank.ts` | How stories are matched to markets and ranked |
| `src/lib/topics.ts` | The topics on each page, and the words that sort stories into them |
| `src/lib/taste.ts` | Hides and favours stories |
| `src/lib/catch-up.ts` | Picks the seven stories |
| `src/lib/ipo-dates.ts` | Reads dates out of sentences, and works out estimates |
| `src/lib/ipo-calendar.ts` | Combines the dates per IPO and writes the calendar file |
| `src/lib/angel-one.ts` | Reads holdings from Angel One. The only file that talks to it |
| `src/lib/broker-session.ts` | Holds the access in memory until midnight |
| `src/lib/portfolio.ts` | Works out value, profit and today's change |
| `src/lib/stock-page.ts` | Collects what a stock's own page shows |
| `src/app/api/refresh/` | Asks every outlet again when the refresh button is pressed |
| `src/components/JustIn.tsx` | The list of what a refresh brought |
| `src/components/refresh.ts` | Gives each page its own way of refreshing |
| `src/lib/desks.ts` | Desk names and order, and the markets on the board |
| `src/app/` | The pages and the news address each one refreshes from |
| `src/components/` | What the pages are made of |

After changing colours, sizes or spacing in `DESIGN.md`, run `npm run tokens`.

## Check it

```bash
npm test
npm run typecheck
npm run build
```
