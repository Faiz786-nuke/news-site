---
version: alpha
name: NewsPortal
description: A personal news desk drawn like a marine chart, with a day and a night edition.
colors:
  primary: "#A8165F"
  light:
    surface: "#E9F0F4"
    surface-raised: "#FBFDFD"
    surface-sunken: "#DAE6EC"
    ink: "#10242F"
    ink-muted: "#48606C"
    line: "#C2D2DA"
    accent: "#A8165F"
    on-accent: "#FFFFFF"
    accent-soft: "#F6DEE9"
    desk-geo: "#A8165F"
    desk-ipo: "#12A594"
    desk-founders: "#9A5B00"
    desk-ai: "#1D66B5"
    desk-stocks: "#48606C"
    rise: "#17693F"
    fall: "#B3261E"
  dark:
    surface: "#0B161D"
    surface-raised: "#12212A"
    surface-sunken: "#0F1B23"
    ink: "#E1EBEF"
    ink-muted: "#97ACB7"
    line: "#263A45"
    accent: "#F08ABF"
    on-accent: "#33061D"
    accent-soft: "#3A1B2D"
    desk-geo: "#C2417F"
    desk-ipo: "#2CB0A3"
    desk-founders: "#C28A2C"
    desk-ai: "#5596DE"
    desk-stocks: "#97ACB7"
    rise: "#4CD48A"
    fall: "#FF7A6E"
typography:
  display:
    fontFamily: Schibsted Grotesk
    fontSize: 42px
    fontWeight: 700
    lineHeight: 1.08
    letterSpacing: -0.025em
  headline-lg:
    fontFamily: Schibsted Grotesk
    fontSize: 28px
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Schibsted Grotesk
    fontSize: 19px
    fontWeight: 600
    lineHeight: 1.28
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Schibsted Grotesk
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.35
  body-lg:
    fontFamily: Literata
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.6
  body-md:
    fontFamily: Literata
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.55
  label-md:
    fontFamily: Schibsted Grotesk
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.4
  label-sm:
    fontFamily: Schibsted Grotesk
    fontSize: 13px
    fontWeight: 500
    lineHeight: 1.4
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 40px
  section: 72px
rounded:
  sm: 6px
  md: 10px
  lg: 16px
  full: 9999px
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 280ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
  mode-change:
    duration: 520ms
    delay: 0ms
    timingFunction: cubic-bezier(0.4, 0, 0.1, 1)
components:
  page-light:
    backgroundColor: "{colors.light.surface}"
    textColor: "{colors.light.ink}"
    typography: "{typography.label-md}"
  page-dark:
    backgroundColor: "{colors.dark.surface}"
    textColor: "{colors.dark.ink}"
    typography: "{typography.label-md}"
  meta-light:
    backgroundColor: "{colors.light.surface}"
    textColor: "{colors.light.ink-muted}"
    typography: "{typography.label-sm}"
  meta-dark:
    backgroundColor: "{colors.dark.surface}"
    textColor: "{colors.dark.ink-muted}"
    typography: "{typography.label-sm}"
  story-card-light:
    backgroundColor: "{colors.light.surface-raised}"
    textColor: "{colors.light.ink}"
    typography: "{typography.headline-md}"
    rounded: "{rounded.lg}"
    padding: "{spacing.md}"
  story-card-dark:
    backgroundColor: "{colors.dark.surface-raised}"
    textColor: "{colors.dark.ink}"
    typography: "{typography.headline-md}"
    rounded: "{rounded.lg}"
    padding: "{spacing.md}"
  button-primary-light:
    backgroundColor: "{colors.light.accent}"
    textColor: "{colors.light.on-accent}"
    typography: "{typography.label-md}"
    rounded: "{rounded.sm}"
    height: 44px
  button-primary-dark:
    backgroundColor: "{colors.dark.accent}"
    textColor: "{colors.dark.on-accent}"
    typography: "{typography.label-md}"
    rounded: "{rounded.sm}"
    height: 44px
  market-tile-light:
    backgroundColor: "{colors.light.surface-raised}"
    textColor: "{colors.light.ink}"
    rounded: "{rounded.md}"
    padding: 12px
  market-tile-dark:
    backgroundColor: "{colors.dark.surface-raised}"
    textColor: "{colors.dark.ink}"
    rounded: "{rounded.md}"
    padding: 12px
  market-tile-selected-light:
    backgroundColor: "{colors.light.accent-soft}"
    textColor: "{colors.light.ink}"
  market-tile-selected-dark:
    backgroundColor: "{colors.dark.accent-soft}"
    textColor: "{colors.dark.ink}"
  channel-chip-light:
    backgroundColor: "{colors.light.accent-soft}"
    textColor: "{colors.light.accent}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
  channel-chip-dark:
    backgroundColor: "{colors.dark.accent-soft}"
    textColor: "{colors.dark.accent}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
  segment-light:
    backgroundColor: "{colors.light.surface-sunken}"
    textColor: "{colors.light.ink-muted}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.sm}"
  segment-dark:
    backgroundColor: "{colors.dark.surface-sunken}"
    textColor: "{colors.dark.ink-muted}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.sm}"
  topic-tab-light:
    backgroundColor: "{colors.light.surface-sunken}"
    textColor: "{colors.light.ink}"
    typography: "{typography.label-md}"
    rounded: "{rounded.sm}"
    height: 40px
  topic-tab-selected-light:
    backgroundColor: "{colors.light.ink}"
    textColor: "{colors.light.surface}"
  phone-tab-light:
    backgroundColor: "{colors.light.surface-raised}"
    textColor: "{colors.light.ink-muted}"
    height: 60px
  phone-tab-selected-light:
    backgroundColor: "{colors.light.accent-soft}"
    textColor: "{colors.light.accent}"
  topic-tab-dark:
    backgroundColor: "{colors.dark.surface-sunken}"
    textColor: "{colors.dark.ink}"
    typography: "{typography.label-md}"
    rounded: "{rounded.sm}"
    height: 40px
  topic-tab-selected-dark:
    backgroundColor: "{colors.dark.ink}"
    textColor: "{colors.dark.surface}"
  phone-tab-dark:
    backgroundColor: "{colors.dark.surface-raised}"
    textColor: "{colors.dark.ink-muted}"
    height: 60px
  phone-tab-selected-dark:
    backgroundColor: "{colors.dark.accent-soft}"
    textColor: "{colors.dark.accent}"
  change-up-light:
    backgroundColor: "{colors.light.surface-raised}"
    textColor: "{colors.light.rise}"
  change-up-dark:
    backgroundColor: "{colors.dark.surface-raised}"
    textColor: "{colors.dark.rise}"
  change-down-light:
    backgroundColor: "{colors.light.surface-raised}"
    textColor: "{colors.light.fall}"
  change-down-dark:
    backgroundColor: "{colors.dark.surface-raised}"
    textColor: "{colors.dark.fall}"
  divider-light:
    backgroundColor: "{colors.light.line}"
    height: 1px
  desk-marker-geo-light:
    backgroundColor: "{colors.light.desk-geo}"
    size: 10px
  desk-marker-ipo-light:
    backgroundColor: "{colors.light.desk-ipo}"
    size: 10px
  desk-marker-founders-light:
    backgroundColor: "{colors.light.desk-founders}"
    size: 10px
  desk-marker-ai-light:
    backgroundColor: "{colors.light.desk-ai}"
    size: 10px
  desk-marker-stocks-light:
    backgroundColor: "{colors.light.desk-stocks}"
    size: 10px
  divider-dark:
    backgroundColor: "{colors.dark.line}"
    height: 1px
  desk-marker-geo-dark:
    backgroundColor: "{colors.dark.desk-geo}"
    size: 10px
  desk-marker-ipo-dark:
    backgroundColor: "{colors.dark.desk-ipo}"
    size: 10px
  desk-marker-founders-dark:
    backgroundColor: "{colors.dark.desk-founders}"
    size: 10px
  desk-marker-ai-dark:
    backgroundColor: "{colors.dark.desk-ai}"
    size: 10px
  desk-marker-stocks-dark:
    backgroundColor: "{colors.dark.desk-stocks}"
    size: 10px
---

## Overview

NewsPortal is a personal news desk for one reader: an investor in India who also builds things and wants to keep up with AI. They open it for five minutes, morning and night, on a laptop or a phone.

It is drawn like a **marine chart**. A chart shows where the pressure is and what it touches, which is the job here: an event happens, and markets move. Charts also solve bright and dark properly. A ship's bridge has a day chart and a night chart, the same information redrawn so the eyes stay adjusted. NewsPortal has the same two editions.

It should feel calm, exact and quick. It is not a trading terminal and not a newspaper replica.

The one memorable element is the **market board** with its **pressure rings**. Everything else stays quiet so those can carry the page.

## Colors

Both modes are designed as a pair. Each role has a value for each; never invert or filter.

- **Accent, chart magenta (#A8165F by day, #F08ABF by night):** the colour marine charts print for routes and warnings, because it survives any lighting. It marks what is selected, what can be acted on, and pressure rings. Nothing else.
- **Surface:** pale water by day, blue-black by night. Never pure white or pure black.
- **Surface raised:** land. Cards, tiles and panels.
- **Surface sunken:** wells for segmented controls and image placeholders.
- **Ink and ink-muted:** deep sea ink; muted is for source, time and helper text.
- **Desk hues:** magenta, teal, amber and blue, after navigation buoys. They were checked for colour-blind separation in both modes. They appear as the wash inside a desk's icon, as a small marker beside its name, and as a tint behind contour lines where a photo is missing. Never as text. The stock market desk has no hue because it ranks last.
- **Rise and fall:** green and red, for price change and price graphs only. A price graph is never any other colour. An arrow and a sign always say the same thing in words.

## Typography

- **Schibsted Grotesk** carries headlines, labels and controls. It was drawn for a news publisher and holds up at small sizes.
- **Literata** carries summaries and whole articles. The reader can change its size. It was drawn for long reading on screens, and it separates "what happened" from "what you can do".
- Headlines are bold with tight tracking. Never set headlines in capitals.
- Prices use the default proportional figures. The tabular set in Schibsted Grotesk spaces the decimal point too widely.
- On phones the display size drops to 30px and headline-lg to 24px.

## Layout

- Content is at most 1512px wide, with 24px margins (16px on phones).
- Spacing follows the scale in the tokens. Desks are separated by the `section` step and nothing else: no full-width rules.
- Each desk has the layout its content needs. Geopolitics leads with one large story. IPOs are rows, because figures are compared down a column. Founders are cards. AI skills are a checklist. Stock market is plain headlines.
- Today is a cover: one sentence, one story over a large photo, the markets, and a photo door to each desk.
- **A page holds one section and then ends.** A desk opens on its top stories, and each topic is a page of its own. Sections are never stacked down one long scroll.
- A page holds at most 12 stories. It closes with numbered pages where there are more, and a door to the next section.
- Turning a page goes to the top, moves focus to the new section's name and changes the address.
- A desk page reads in the same order everywhere: name and facts, topic tabs, the desk's own instrument, then the section.
- Each stock has a page of its own: price, graph, ranges, then the news that names it.
- In a lead story the headline comes before the photo, so words are never below the fold. On the cover the words sit on a solid panel over the photo, so any photo stays readable.
- The page bar has no idle space: pages on the left, a wide search field on the right.
- On wide screens the page bar and topic tabs stick to the top. Nothing else does.

### Phones

- At least one whole headline is visible before scrolling, on every page, at 360 x 740 and at 844 x 390.
- **Upright:** pages move to a tab bar at the bottom, in reach of a thumb. Only the topic tabs stick to the top.
- **Sideways:** height is scarce, so the tab bar becomes a rail on the left, cards sit two across, and the reader splits into photo and words.
- Market tiles shrink to one line and scroll sideways. Doors on Today do the same.
- Anything tapped has at least 40px of reach in both directions.
- Keep clear of the notch and home bar with safe-area insets.

## Elevation & Depth

Depth is tonal: sunken, surface, raised. Cards have no shadow. The reader panel and search sit above a dimmed page and are the only elements with a shadow.

## Shapes

- 6px on controls, 10px on tiles, 16px on cards and panels.
- Fully round is for channel chips only, so a chip always reads as "a market you can choose".
- Contour lines, slightly irregular closed curves, are the only illustration. They stand in for a missing photo.

## Motion & Micro-interaction

- Turning to a new section slides it in from the right, like the next sheet.
- Photos on doors and cards grow by 3% under the pointer.
- Changing mode spreads from the switch outward in one movement. It is the only theatrical moment.
- Filtering cross-fades the list. Hover and press respond within 120ms.
- The reader panel slides in from the right and leaves faster than it arrived.
- Refresh: the arrows turn while outlets are asked, then the ring closes around a tick. A failure shakes once.
- Nothing loops, except a loading placeholder and the refresh button while it works.
- With `prefers-reduced-motion`, every change is instant.

## Voice & Content Strategy

- **Tone:** plain, calm, specific. No exclamation marks and no "breaking".
- **Capitals:** sentence case everywhere.
- **Terms:** "desk" for a news section, "market" for something on the board, "story" for an item. "Article" is only for the full text shown in the reader. Do not say feed or category.
- **Buttons:** say the result, such as "Read at BBC News", "Save story", "Clear market".
- **Empty states:** name the filter that caused it and offer to clear it.
- **Impact wording:** say a story "could move" or "touches" a market. Never say which way, and never suggest buying or selling.
- **Numbers:** relative time up to a day ("3 h ago"), then the date. Rupee amounts as published.

## Components

- **Desk marker:** a 10px buoy-like dot beside a desk name, in the desk hue.
- **Desk icon:** an ink line over a wash of the desk's hue. The current page reverses to surface on ink.
- **Search field:** a wide well in the page bar. On phones and tablets it is an icon.
- **Market tile:** name, price, change, session line, story count. The session line is red or green with a tint below and a dot at the latest price. The whole tile is one button or link. Selected tiles use accent-soft with an accent border and say "Showing".
- **Pressure rings:** one to four concentric contours for impact, always with a text equivalent.
- **Story card:** headline, source, time, market chips. The headline is the button. Read stories drop to muted ink.
- **Channel chip:** a market name. Choosing it shows Geopolitics filtered to that market. With no stories to show, it is plain text.
- **Stage track:** filed, open, allotment, listed. A real sequence, so it is drawn as one.
- **Topic tab:** a topic and its story count. The chosen one is ink on surface, reversed. Pink stays for markets, so the two filters never look alike.
- **Phone tab:** an icon with a word, always both.
- **Instrument:** what a desk is watched for. Markets for Geopolitics, open issues for IPOs, money raised for Founders, progress for AI skills, indices for Stock market.
- **Price graph:** one line, red or green against the dashed starting price. Reads by pointer, touch and arrow keys, and as a table. The old graph stays, dimmed, while a new range loads.
- **Door:** a photo, a name, one headline and an arrow. It opens a desk from Today, or the next section at the end of a page.
- **Reader:** the publisher's article in a column of about 70 characters, with a progress line, text size and read aloud. It always credits the publisher and links to the original. Where a publisher keeps an article back, it says so and shows the summary.
- **Footer:** the night edition in both modes, full width over contour lines: pages, prices, big names, keys and where the news comes from.
- **Catch-up card:** one story at a time from a deck of up to seven, with the next one showing underneath. Every swipe has a button and a key that do the same, and every choice can be undone. The deck ends on "You're up to date". No streaks, scores or counts of what was missed.
- **Story menu:** three dots at the end of a story's source line, to hide or favour its topic or outlet. A choice made there shows a notice with Undo for eight seconds.
- **Your choices:** every choice is listed on one page and can be removed there. A desk always says how many stories are hidden.
- **IPO calendar:** working days in columns of a week, or a list of days on phones with the empty ones left out. Closing dates use accent-soft, because they are the last chance to apply. Every date carries its word, and a date we worked out says "estimate".
- **Step track:** opens, closes, allotment, lists. Done steps are ticked, and the next one is a ring in the accent.
- **Portfolio:** one total, then a row per holding, largest first. Each row opens the stock's page. A holding with no buying price says its profit is not known, and the total says it was left out. Words describe what happened to a price, never what to do about it.
- **Connect card:** says what the site can and cannot do with an account before the button that connects it. One card, one button.
- **Refresh button:** in the top bar of every page, and the only filled button there. The ring fills over 15 minutes as the stories get older. A small label says what is happening and what came, such as "3 new stories" or "You have the latest". New stories say "New" in the accent until the next refresh.
- **Just in:** a sunken panel at the top of the page after a refresh, newest first. New stories come first and say "New". Up to six places are filled with stories not yet opened, and the heading says how many are which. It never calls an old story new, and it closes with one button.
- **Segmented control:** two to five exclusive options in a sunken well, with the current one raised.
- **Primary button:** one per panel, for reading at the source.

## Do's and Don'ts

- Do keep text at WCAG AA (4.5:1) or better in both modes.
- Do take every colour from a token.
- Do check both modes before calling any change finished.
- Do put filters and the open story in the address, so back, reload and sharing work.
- Don't use magenta for decoration.
- Don't signal state by colour alone.
- Don't add shadows to cards or gradients to surfaces.
- Don't move content under the reader when new stories arrive, unless they pressed refresh.
- Don't use cream paper, serif headlines or column rules to look like a newspaper.
