import type { DeskId } from "./types.ts";

export interface Source {
  /** The outlet's name. Several feeds from one outlet share it. */
  name: string;
  /** Which part of the outlet, for telling feeds apart in messages. */
  section?: string;
  url: string;
  desk: DeskId;
  /** Indian outlet, so its IPO stories belong on the Indian IPOs desk. */
  indian?: boolean;
  /** Essays and guides that stay useful for weeks. */
  evergreen?: boolean;
  /** Covers much more than its desk, so only stories on the desk's subject count. */
  broad?: boolean;
  format?: "hacker-news" | "dev-to" | "bing-news";
}

const et = (section: string, path: string, desk: DeskId): Source =>
  ({ name: "Economic Times", section, desk, indian: true, url: `https://economictimes.indiatimes.com/${path}.cms` });

/** News searches that link straight to the publisher, so the story can be opened here. */
const search = (section: string, query: string, desk: DeskId, first = 1): Source => ({
  name: "Bing News", section, desk, indian: true, format: "bing-news",
  url: `https://www.bing.com/news/search?q=${encodeURIComponent(query)}&format=rss&mkt=en-IN&first=${first}`,
});

/** The same search with the newest story first, whatever its fit. */
const latest = (section: string, query: string, desk: DeskId): Source => {
  const s = search(section, query, desk);
  return { ...s, url: `${s.url}&qft=sortbydate%3d%221%22` };
};

/** Recent Hacker News stories that readers there voted up. No key needed. */
const hackerNews = (query: string, points: number, desk: DeskId): Source => ({
  name: "Hacker News", section: query, desk, broad: true, format: "hacker-news",
  url: `https://hn.algolia.com/api/v1/search_by_date?tags=story&query=${query}&restrictSearchableAttributes=title&numericFilters=points%3E${points}&hitsPerPage=30`,
});

/*
 * Before adding a feed, check that its stories carry dates and that the newest is recent.
 * Undated stories are left out, and several large outlets no longer update their feeds.
 */
export const SOURCES: Source[] = [
  /* Geopolitics */
  { name: "BBC News", section: "World", desk: "geo", url: "https://feeds.bbci.co.uk/news/world/rss.xml" },
  { name: "BBC News", section: "Business", desk: "geo", url: "https://feeds.bbci.co.uk/news/business/rss.xml" },
  { name: "CNBC", section: "World", desk: "geo", url: "https://www.cnbc.com/id/100727362/device/rss/rss.html" },
  { name: "CNBC", section: "Economy", desk: "geo", url: "https://www.cnbc.com/id/20910258/device/rss/rss.html" },
  { name: "CNBC", section: "Energy", desk: "geo", url: "https://www.cnbc.com/id/19836768/device/rss/rss.html" },
  { name: "Al Jazeera", desk: "geo", url: "https://www.aljazeera.com/xml/rss/all.xml" },
  { name: "The New York Times", section: "World", desk: "geo", url: "https://rss.nytimes.com/services/xml/rss/nyt/World.xml" },
  { name: "The New York Times", section: "Economy", desk: "geo", url: "https://rss.nytimes.com/services/xml/rss/nyt/Economy.xml" },
  { name: "France 24", desk: "geo", url: "https://www.france24.com/en/rss" },
  { name: "DW", desk: "geo", url: "https://rss.dw.com/rdf/rss-en-world" },
  { name: "The Diplomat", desk: "geo", url: "https://thediplomat.com/feed/" },
  { name: "Foreign Policy", desk: "geo", url: "https://foreignpolicy.com/feed/" },
  { name: "Asia Times", desk: "geo", url: "https://asiatimes.com/feed/" },
  { name: "The Hindu", section: "International", desk: "geo", indian: true, url: "https://www.thehindu.com/news/international/feeder/default.rss" },
  { name: "The Indian Express", section: "World", desk: "geo", indian: true, url: "https://indianexpress.com/section/world/feed/" },
  { name: "NDTV", section: "World", desk: "geo", indian: true, url: "https://feeds.feedburner.com/ndtvnews-world-news" },
  { name: "The Times of India", section: "World", desk: "geo", indian: true, url: "https://timesofindia.indiatimes.com/rssfeeds/296589292.cms" },
  et("Foreign trade", "news/economy/foreign-trade/rssfeeds/1200949414", "geo"),
  { name: "OilPrice", desk: "geo", url: "https://oilprice.com/rss/main" },
  { name: "gCaptain", desk: "geo", url: "https://gcaptain.com/feed/" },
  { name: "Defense News", desk: "geo", url: "https://www.defensenews.com/arc/outboundfeeds/rss/" },
  { name: "Federal Reserve", desk: "geo", url: "https://www.federalreserve.gov/feeds/press_all.xml" },
  { name: "The Independent", desk: "geo", url: "https://www.independent.co.uk/news/world/rss" },
  { name: "The Washington Post", desk: "geo", url: "https://feeds.washingtonpost.com/rss/world" },
  { name: "The Wall Street Journal", section: "World", desk: "geo", url: "https://feeds.content.dowjones.io/public/rss/RSSWorldNews" },
  { name: "Financial Times", desk: "geo", url: "https://www.ft.com/world?format=rss" },
  { name: "Bloomberg", section: "Markets", desk: "geo", url: "https://feeds.bloomberg.com/markets/news.rss" },
  { name: "Bloomberg", section: "Economics", desk: "geo", url: "https://feeds.bloomberg.com/economics/news.rss" },
  { name: "Bloomberg", section: "Politics", desk: "geo", url: "https://feeds.bloomberg.com/politics/news.rss" },
  { name: "CBS News", desk: "geo", url: "https://www.cbsnews.com/latest/rss/world" },
  { name: "ABC News", desk: "geo", url: "https://abcnews.go.com/abcnews/internationalheadlines" },
  { name: "NPR", desk: "geo", url: "https://feeds.npr.org/1004/rss.xml" },
  { name: "Fox News", desk: "geo", url: "https://moxie.foxnews.com/google-publisher/world.xml" },
  { name: "Axios", desk: "geo", url: "https://api.axios.com/feed/" },
  { name: "The Hill", desk: "geo", url: "https://thehill.com/policy/international/feed/" },
  { name: "RFE/RL", desk: "geo", url: "https://www.rferl.org/api/" },
  { name: "Kyiv Independent", desk: "geo", url: "https://kyivindependent.com/news-archive/rss/" },
  { name: "Arab News", desk: "geo", url: "https://www.arabnews.com/rss.xml" },
  { name: "Middle East Eye", desk: "geo", url: "https://www.middleeasteye.net/rss" },
  { name: "The Jerusalem Post", desk: "geo", url: "https://www.jpost.com/rss/rssfeedsfrontpage.aspx" },
  { name: "Anadolu", desk: "geo", url: "https://www.aa.com.tr/en/rss/default?cat=world" },
  { name: "South China Morning Post", section: "World", desk: "geo", url: "https://www.scmp.com/rss/5/feed" },
  { name: "South China Morning Post", section: "China", desk: "geo", url: "https://www.scmp.com/rss/4/feed" },
  { name: "South China Morning Post", section: "Business", desk: "geo", url: "https://www.scmp.com/rss/92/feed" },
  { name: "The Straits Times", desk: "geo", url: "https://www.straitstimes.com/news/world/rss.xml" },
  { name: "CNA", desk: "geo", url: "https://www.channelnewsasia.com/api/v1/rss-outbound-feed?_format=xml&category=6311" },
  { name: "Yonhap", desk: "geo", url: "https://en.yna.co.kr/RSS/news.xml" },
  { name: "Hindustan Times", section: "World", desk: "geo", indian: true, url: "https://www.hindustantimes.com/feeds/rss/world-news/rssfeed.xml" },
  { name: "News18", section: "World", desk: "geo", indian: true, url: "https://www.news18.com/commonfeeds/v1/eng/rss/world.xml" },
  { name: "Firstpost", desk: "geo", indian: true, url: "https://www.firstpost.com/commonfeeds/v1/mfp/rss/world.xml" },
  { name: "India Today", section: "World", desk: "geo", indian: true, url: "https://www.indiatoday.in/rss/1206577" },
  { name: "The Hindu", section: "Economy", desk: "geo", indian: true, url: "https://www.thehindu.com/business/Economy/feeder/default.rss" },
  et("Economy", "news/economy/rssfeeds/1373380680", "geo"),
  et("Defence", "news/defence/rssfeeds/46687796", "geo"),
  et("International", "news/international/rssfeeds/858478126", "geo"),
  { name: "Reserve Bank of India", desk: "geo", indian: true, url: "https://www.rbi.org.in/pressreleases_rss.xml" },
  { name: "investingLive", desk: "geo", url: "https://investinglive.com/feed/" },
  { name: "FXStreet", desk: "geo", url: "https://www.fxstreet.com/rss/news" },
  { name: "Investing.com", section: "Economy", desk: "geo", url: "https://www.investing.com/rss/news_14.rss" },
  { name: "Investing.com", section: "Commodities", desk: "geo", url: "https://www.investing.com/rss/news_11.rss" },
  { name: "Rigzone", desk: "geo", url: "https://www.rigzone.com/news/rss/rigzone_latest.aspx" },
  { name: "Hellenic Shipping News", desk: "geo", url: "https://www.hellenicshippingnews.com/feed/" },
  { name: "The Maritime Executive", desk: "geo", url: "https://maritime-executive.com/articles.rss" },
  { name: "Splash247", desk: "geo", url: "https://splash247.com/feed/" },
  { name: "Breaking Defense", desk: "geo", url: "https://breakingdefense.com/feed/" },

  search("Economy", "RBI rupee policy", "geo"),
  search("Trade", "India trade deal tariffs", "geo"),

  /* Indian IPOs. The Founders and Stock market feeds add to these. */
  et("IPOs", "markets/ipos/fpos/rssfeeds/14655708", "ipo"),
  search("Bidding", "IPO subscription status", "ipo"),
  search("Bids", "IPO subscribed times day", "ipo"),
  search("Grey market", "IPO GMP today", "ipo"),
  search("Draft filings", "DRHP SEBI IPO", "ipo"),
  search("Filings", "files draft papers IPO", "ipo"),
  search("Allotment", "IPO allotment status", "ipo"),
  search("Listings", "IPO listing debut shares", "ipo"),
  search("Listing gains", "shares list premium issue price", "ipo"),
  search("SME", "SME IPO", "ipo"),
  search("SME exchanges", "NSE Emerge BSE SME IPO", "ipo"),
  search("Price bands", "IPO price band", "ipo"),
  search("Anchors", "IPO anchor investors", "ipo"),
  search("Upcoming", "upcoming IPO India", "ipo"),
  search("Startups", "startup IPO India", "ipo"),
  search("Jio", "Jio IPO", "ipo"),
  search("Approvals", "SEBI approval IPO", "ipo"),
  search("Bidding, page 2", "IPO subscription status", "ipo", 11),
  search("Draft filings, page 2", "DRHP SEBI IPO", "ipo", 11),
  search("SME, page 2", "SME IPO", "ipo", 11),
  search("Allotment, page 2", "IPO allotment status", "ipo", 11),
  search("Upcoming, page 2", "upcoming IPO India", "ipo", 11),
  latest("Newest", "IPO India", "ipo"),
  latest("Newest SME", "SME IPO", "ipo"),
  { name: "IPO Central", desk: "ipo", indian: true, url: "https://ipocentral.in/feed/" },
  { name: "Business Standard", section: "IPOs", desk: "ipo", indian: true, url: "https://www.business-standard.com/rss/markets/ipo-10618.rss" },

  /* Founders */
  { name: "Inc42", desk: "founders", indian: true, url: "https://inc42.com/feed/" },
  { name: "Entrackr", desk: "founders", indian: true, url: "https://entrackr.com/rss" },
  { name: "YourStory", desk: "founders", indian: true, url: "https://yourstory.com/feed" },
  { name: "Indian Startup News", desk: "founders", indian: true, url: "https://indianstartupnews.com/rss" },
  { name: "StartupTalky", desk: "founders", indian: true, url: "https://startuptalky.com/rss/" },
  et("Startups", "tech/startups/rssfeeds/78570540", "founders"),
  { name: "TechCrunch", section: "Startups", desk: "founders", url: "https://techcrunch.com/category/startups/feed/" },
  { name: "TechCrunch", section: "Venture", desk: "founders", url: "https://techcrunch.com/category/venture/feed/" },
  { name: "Crunchbase News", desk: "founders", url: "https://news.crunchbase.com/feed/" },
  { name: "Sifted", desk: "founders", url: "https://sifted.eu/feed" },
  { name: "Entrepreneur", desk: "founders", url: "https://www.entrepreneur.com/latest.rss" },
  { name: "First Round Review", desk: "founders", evergreen: true, url: "https://review.firstround.com/articles/rss/" },
  { name: "Lenny's Newsletter", desk: "founders", evergreen: true, url: "https://www.lennysnewsletter.com/feed" },
  { name: "Y Combinator", desk: "founders", evergreen: true, url: "https://www.ycombinator.com/blog/rss/" },
  { name: "Steve Blank", desk: "founders", evergreen: true, url: "https://steveblank.com/feed/" },
  hackerNews("startup", 20, "founders"),
  { name: "IndianWeb2", desk: "founders", indian: true, broad: true, url: "https://www.indianweb2.com/feeds/posts/default?alt=rss" },
  et("Technology", "tech/rssfeeds/13357270", "founders"),
  et("Funding", "tech/funding/rssfeeds/78570550", "founders"),
  et("Small business", "small-biz/rssfeeds/5575607", "founders"),
  latest("Newest funding", "startup funding India", "founders"),
  { name: "TechCrunch", section: "Latest", desk: "founders", broad: true, url: "https://techcrunch.com/feed/" },
  { name: "Inc.", desk: "founders", broad: true, url: "https://www.inc.com/rss/" },
  { name: "Fast Company", desk: "founders", broad: true, url: "https://www.fastcompany.com/latest/rss" },
  { name: "EU-Startups", desk: "founders", url: "https://www.eu-startups.com/feed/" },
  { name: "Tech.eu", desk: "founders", url: "https://tech.eu/feed/" },
  { name: "GeekWire", desk: "founders", url: "https://www.geekwire.com/startups/feed/" },
  { name: "AlleyWatch", desk: "founders", url: "https://www.alleywatch.com/feed/" },

  /* AI skills */
  { name: "KDnuggets", desk: "ai", url: "https://www.kdnuggets.com/feed" },
  { name: "Machine Learning Mastery", desk: "ai", url: "https://machinelearningmastery.com/feed/" },
  { name: "Towards Data Science", desk: "ai", url: "https://towardsdatascience.com/feed/" },
  { name: "Analytics Vidhya", desk: "ai", broad: true, url: "https://www.analyticsvidhya.com/feed/" },
  { name: "Real Python", desk: "ai", broad: true, url: "https://realpython.com/atom.xml" },
  { name: "Hugging Face", desk: "ai", url: "https://huggingface.co/blog/feed.xml" },
  { name: "Simon Willison", desk: "ai", broad: true, url: "https://simonwillison.net/atom/everything/" },
  { name: "Sebastian Raschka", desk: "ai", evergreen: true, url: "https://magazine.sebastianraschka.com/feed" },
  { name: "The Pragmatic Engineer", desk: "ai", broad: true, evergreen: true, url: "https://blog.pragmaticengineer.com/rss/" },
  { name: "GitHub", desk: "ai", broad: true, url: "https://github.blog/ai-and-ml/feed/" },
  { name: "AWS", desk: "ai", url: "https://aws.amazon.com/blogs/machine-learning/feed/" },
  { name: "NVIDIA", desk: "ai", broad: true, url: "https://developer.nvidia.com/blog/feed" },
  { name: "Google", desk: "ai", broad: true, url: "https://blog.google/technology/ai/rss/" },
  { name: "OpenAI", desk: "ai", url: "https://openai.com/news/rss.xml" },
  { name: "The Verge", desk: "ai", url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml" },
  { name: "Dev.to", desk: "ai", broad: true, format: "dev-to", url: "https://dev.to/api/articles?tag=ai&top=7&per_page=30" },
  hackerNews("LLM", 40, "ai"),
  { name: "The Decoder", desk: "ai", url: "https://the-decoder.com/feed/" },
  { name: "TechCrunch", section: "AI", desk: "ai", url: "https://techcrunch.com/category/artificial-intelligence/feed/" },
  { name: "SiliconANGLE", desk: "ai", broad: true, url: "https://siliconangle.com/category/ai/feed/" },
  { name: "Wired", desk: "ai", broad: true, url: "https://www.wired.com/feed/tag/ai/latest/rss" },
  { name: "Ars Technica", desk: "ai", broad: true, url: "https://arstechnica.com/ai/feed/" },
  { name: "MIT Technology Review", desk: "ai", broad: true, url: "https://www.technologyreview.com/topic/artificial-intelligence/feed" },
  { name: "ZDNET", desk: "ai", broad: true, url: "https://www.zdnet.com/topic/artificial-intelligence/rss.xml" },
  { name: "MarkTechPost", desk: "ai", url: "https://www.marktechpost.com/feed/" },
  { name: "The New Stack", desk: "ai", broad: true, url: "https://thenewstack.io/feed/" },
  { name: "InfoQ", desk: "ai", broad: true, url: "https://feed.infoq.com/ai-ml-data-eng/" },
  { name: "Latent Space", desk: "ai", url: "https://www.latent.space/feed" },
  { name: "freeCodeCamp", desk: "ai", broad: true, url: "https://www.freecodecamp.org/news/rss/" },
  { name: "Databricks", desk: "ai", broad: true, url: "https://www.databricks.com/feed" },
  { name: "Google DeepMind", desk: "ai", url: "https://deepmind.google/blog/rss.xml" },

  /* Stock market */
  et("Markets", "markets/rssfeeds/1977021501", "stocks"),
  et("Stocks", "markets/stocks/rssfeeds/2146842", "stocks"),
  et("Earnings", "markets/stocks/earnings/rssfeeds/2146846", "stocks"),
  et("Commodities", "markets/commodities/rssfeeds/1808152121", "stocks"),
  et("Forex", "markets/forex/rssfeeds/1150221130", "stocks"),
  search("Markets", "Sensex Nifty today", "stocks"),
  search("Results", "quarterly results net profit India", "stocks"),
  search("Stocks", "NSE stocks in focus", "stocks"),
  et("Mutual funds", "mf/rssfeeds/359241701", "stocks"),
  { name: "Mint", section: "Markets", desk: "stocks", indian: true, url: "https://www.livemint.com/rss/markets" },
  { name: "Mint", section: "Money", desk: "stocks", indian: true, url: "https://www.livemint.com/rss/money" },
  { name: "Mint", section: "Companies", desk: "stocks", indian: true, url: "https://www.livemint.com/rss/companies" },
  { name: "BusinessLine", section: "Markets", desk: "stocks", indian: true, url: "https://www.thehindubusinessline.com/markets/feeder/default.rss" },
  { name: "BusinessLine", section: "Stocks", desk: "stocks", indian: true, url: "https://www.thehindubusinessline.com/markets/stock-markets/feeder/default.rss" },
  { name: "The Hindu", section: "Markets", desk: "stocks", indian: true, url: "https://www.thehindu.com/business/markets/feeder/default.rss" },
  { name: "CNBC-TV18", desk: "stocks", indian: true, url: "https://www.cnbctv18.com/commonfeeds/v1/cne/rss/market.xml" },
  { name: "NDTV Profit", desk: "stocks", broad: true, indian: true, url: "https://feeds.feedburner.com/ndtvprofit-latest" },
  { name: "The Indian Express", section: "Business", desk: "stocks", broad: true, indian: true, url: "https://indianexpress.com/section/business/feed/" },
  { name: "CNBC-TV18", section: "Business", desk: "stocks", indian: true, broad: true, url: "https://www.cnbctv18.com/commonfeeds/v1/cne/rss/business.xml" },
  { name: "CNBC-TV18", section: "Economy", desk: "stocks", indian: true, url: "https://www.cnbctv18.com/commonfeeds/v1/cne/rss/economy.xml" },
  { name: "Business Standard", section: "Markets", desk: "stocks", indian: true, url: "https://www.business-standard.com/rss/markets-106.rss" },
  { name: "Business Standard", section: "Companies", desk: "stocks", indian: true, url: "https://www.business-standard.com/rss/companies-101.rss" },
  { name: "BusinessLine", section: "Companies", desk: "stocks", indian: true, url: "https://www.thehindubusinessline.com/companies/feeder/default.rss" },
  { name: "BusinessLine", section: "Economy", desk: "stocks", indian: true, url: "https://www.thehindubusinessline.com/economy/feeder/default.rss" },
  { name: "Mint", section: "News", desk: "stocks", indian: true, broad: true, url: "https://www.livemint.com/rss/news" },
  { name: "Mint", section: "Industry", desk: "stocks", indian: true, url: "https://www.livemint.com/rss/industry" },
  { name: "The Hindu", section: "Business", desk: "stocks", indian: true, broad: true, url: "https://www.thehindu.com/business/feeder/default.rss" },
  { name: "The Times of India", section: "Business", desk: "stocks", indian: true, broad: true, url: "https://timesofindia.indiatimes.com/rssfeeds/1898055.cms" },
  { name: "Business Today", desk: "stocks", indian: true, broad: true, url: "https://www.businesstoday.in/rssfeeds/?id=225346" },
  { name: "Hindustan Times", section: "Business", desk: "stocks", indian: true, broad: true, url: "https://www.hindustantimes.com/feeds/rss/business/rssfeed.xml" },
  { name: "News18", section: "Business", desk: "stocks", indian: true, broad: true, url: "https://www.news18.com/commonfeeds/v1/eng/rss/business.xml" },
  { name: "India TV", desk: "stocks", indian: true, broad: true, url: "https://www.indiatvnews.com/rssnews/topstory-business.xml" },
  et("Industry", "industry/rssfeeds/13352306", "stocks"),
  { name: "The Wall Street Journal", section: "Markets", desk: "stocks", url: "https://feeds.content.dowjones.io/public/rss/RSSMarketsMain" },
];
