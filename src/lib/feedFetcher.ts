import { XMLParser } from "fast-xml-parser";
import type {
  GeoCode,
  RawTrendItem,
  RelatedNewsItem,
  SourceHealth,
  TrendCategory,
} from "@/types/trends";

const CACHE_TTL_MS = 60_000;

interface CachedFeedResult {
  expiresAt: number;
  fetchedAt: string;
  sourceHealth: SourceHealth[];
  items: RawTrendItem[];
}

const feedCache = new Map<GeoCode, CachedFeedResult>();

const rssParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  trimValues: true,
  isArray: (name) => name === "item" || name === "ht:news_item",
});

function asString(val: unknown): string {
  if (typeof val === "string") return val.trim();
  if (typeof val === "number") return String(val);
  if (val && typeof val === "object" && "#text" in val) {
    return String((val as Record<string, unknown>)["#text"] ?? "").trim();
  }
  return "";
}

function parseTrafficNumber(label: string): number {
  const cleaned = label.replace(/,/g, "").replace(/\+/g, "").trim();
  const match = cleaned.match(/(\d+(?:\.\d+)?)\s*([KMB만]?)/i);
  if (!match) return 500;
  const num = Number.parseFloat(match[1]);
  const unit = match[2].toUpperCase();
  if (unit === "K") return Math.round(num * 1_000);
  if (unit === "M") return Math.round(num * 1_000_000);
  if (unit === "B") return Math.round(num * 1_000_000_000);
  if (unit === "만") return Math.round(num * 10_000);
  return Math.round(num);
}

function safeIsoDate(raw: string | number | undefined): string {
  if (typeof raw === "number") {
    return new Date(raw * 1000).toISOString();
  }
  if (!raw) return new Date().toISOString();
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return new Date().toISOString();
  return parsed.toISOString();
}

function cleanNewsTitle(raw: string): { headline: string; outlet: string } {
  const idx = raw.lastIndexOf(" - ");
  if (idx > 6 && idx < raw.length - 3) {
    return {
      headline: raw.slice(0, idx).trim(),
      outlet: raw.slice(idx + 3).trim(),
    };
  }
  return { headline: raw.trim(), outlet: "" };
}

async function fetchGoogleTrends(geo: GeoCode): Promise<RawTrendItem[]> {
  const url = `https://trends.google.com/trending/rss?geo=${geo}`;
  const res = await fetch(url, {
    signal: AbortSignal.timeout(7500),
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; RealtimeTrendAnalyzer/1.0)",
      Accept: "application/rss+xml, application/xml, text/xml",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Google Trends RSS HTTP ${res.status}`);
  }

  const xml = await res.text();
  const parsed = rssParser.parse(xml) as {
    rss?: { channel?: { item?: Record<string, unknown>[] } };
  };
  const items = parsed?.rss?.channel?.item ?? [];

  return items.slice(0, 20).map((item, idx) => {
    const title = asString(item.title) || `트렌드 #${idx + 1}`;
    const trafficLabel = asString(item["ht:approx_traffic"]) || "200+";
    const pubDate = safeIsoDate(asString(item.pubDate));
    const picture = asString(item["ht:picture"]) || undefined;
    const rawNews = Array.isArray(item["ht:news_item"])
      ? (item["ht:news_item"] as Record<string, unknown>[])
      : [];

    const relatedNews: RelatedNewsItem[] = rawNews
      .slice(0, 3)
      .map((n) => ({
        title: asString(n["ht:news_item_title"]),
        url: asString(n["ht:news_item_url"]),
        source: asString(n["ht:news_item_source"]),
      }))
      .filter((n) => n.title && n.url);

    const primaryUrl =
      relatedNews[0]?.url ||
      `https://trends.google.com/trends/explore?geo=${geo}&q=${encodeURIComponent(title)}`;

    return {
      id: `gt-${geo}-${idx}-${Buffer.from(title).toString("base64").slice(0, 10)}`,
      title,
      source: "google-trends" as const,
      sourceLabel: `Google Trends ${geo}`,
      url: primaryUrl,
      publishedAt: pubDate,
      trafficLabel: `검색 ${trafficLabel}`,
      trafficValue: parseTrafficNumber(trafficLabel),
      thumbnail: picture,
      relatedNews,
      snippet: relatedNews[0]?.title,
    };
  });
}

interface NewsTopicConfig {
  url: string;
  categoryHint?: TrendCategory;
  limit: number;
}

function getGoogleNewsConfigs(geo: GeoCode): NewsTopicConfig[] {
  if (geo === "KR") {
    return [
      {
        url: "https://news.google.com/rss?hl=ko&gl=KR&ceid=KR:ko",
        limit: 5,
      },
      {
        url: "https://news.google.com/rss/headlines/section/topic/TECHNOLOGY?hl=ko&gl=KR&ceid=KR:ko",
        categoryHint: "tech",
        limit: 4,
      },
      {
        url: "https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=ko&gl=KR&ceid=KR:ko",
        categoryHint: "economy",
        limit: 4,
      },
      {
        url: "https://news.google.com/rss/headlines/section/topic/ENTERTAINMENT?hl=ko&gl=KR&ceid=KR:ko",
        categoryHint: "entertainment",
        limit: 4,
      },
      {
        url: "https://news.google.com/rss/headlines/section/topic/SPORTS?hl=ko&gl=KR&ceid=KR:ko",
        categoryHint: "sports",
        limit: 4,
      },
      {
        url: "https://news.google.com/rss/headlines/section/topic/HEALTH?hl=ko&gl=KR&ceid=KR:ko",
        categoryHint: "health",
        limit: 4,
      },
    ];
  }

  if (geo === "JP") {
    return [
      { url: "https://news.google.com/rss?hl=ja&gl=JP&ceid=JP:ja", limit: 8 },
      {
        url: "https://news.google.com/rss/headlines/section/topic/TECHNOLOGY?hl=ja&gl=JP&ceid=JP:ja",
        categoryHint: "tech",
        limit: 5,
      },
      {
        url: "https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=ja&gl=JP&ceid=JP:ja",
        categoryHint: "economy",
        limit: 5,
      },
    ];
  }

  return [
    { url: "https://news.google.com/rss?hl=en-US&gl=US&ceid=US:en", limit: 8 },
    {
      url: "https://news.google.com/rss/headlines/section/topic/TECHNOLOGY?hl=en-US&gl=US&ceid=US:en",
      categoryHint: "tech",
      limit: 5,
    },
    {
      url: "https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=en-US&gl=US&ceid=US:en",
      categoryHint: "economy",
      limit: 5,
    },
  ];
}

async function fetchGoogleNews(geo: GeoCode): Promise<RawTrendItem[]> {
  const configs = getGoogleNewsConfigs(geo);
  const results = await Promise.allSettled(
    configs.map(async (cfg) => {
      const res = await fetch(cfg.url, {
        signal: AbortSignal.timeout(7500),
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; RealtimeTrendAnalyzer/1.0)",
        },
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`Google News HTTP ${res.status}`);
      const xml = await res.text();
      const parsed = rssParser.parse(xml) as {
        rss?: { channel?: { item?: Record<string, unknown>[] } };
      };
      const items = parsed?.rss?.channel?.item ?? [];
      return { cfg, items };
    })
  );

  const seenTitles = new Set<string>();
  const collected: RawTrendItem[] = [];

  for (const res of results) {
    if (res.status !== "fulfilled") continue;
    const { cfg, items } = res.value;
    let added = 0;

    for (const item of items) {
      if (added >= cfg.limit) break;
      const rawTitle = asString(item.title);
      if (!rawTitle) continue;
      const { headline, outlet } = cleanNewsTitle(rawTitle);
      const norm = headline.toLowerCase().replace(/\s+/g, " ");
      if (seenTitles.has(norm)) continue;
      seenTitles.add(norm);

      const link = asString(item.link);
      const pubDate = safeIsoDate(asString(item.pubDate));
      const sourceText = asString(item.source) || outlet || "Google News";

      collected.push({
        id: `gn-${geo}-${collected.length}-${Buffer.from(headline).toString("base64").slice(0, 10)}`,
        title: headline,
        source: "google-news",
        sourceLabel: `Google News ${geo}`,
        url: link,
        publishedAt: pubDate,
        trafficLabel: sourceText,
        trafficValue: Math.max(1200, 12000 - added * 1400),
        categoryHint: cfg.categoryHint,
        relatedNews: link ? [{ title: headline, url: link, source: sourceText }] : [],
        snippet: `${sourceText} 실시간 주요 보도`,
      });
      added++;
    }
  }

  if (collected.length === 0) {
    throw new Error("No Google News items returned");
  }
  return collected;
}

const WIKI_SKIP_PREFIXES = [
  "위키백과:",
  "특수:",
  "파일:",
  "분류:",
  "포털:",
  "틀:",
  "사용자:",
  "토론:",
  "Main_Page",
  "Special:",
  "Wikipedia:",
  "Portal:",
  "File:",
  "메인_페이지",
  "特別:",
  "メインページ",
];

function formatUtcDateParts(daysAgo: number): { y: string; m: string; d: string } {
  const dt = new Date(Date.now() - daysAgo * 86_400_000);
  const y = String(dt.getUTCFullYear());
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return { y, m, d };
}

async function fetchWikimediaTop(geo: GeoCode): Promise<RawTrendItem[]> {
  const project =
    geo === "KR"
      ? "ko.wikipedia"
      : geo === "JP"
        ? "ja.wikipedia"
        : "en.wikipedia";
  const langHost = geo === "KR" ? "ko" : geo === "JP" ? "ja" : "en";

  let data: {
    items?: {
      year: string;
      month: string;
      day: string;
      articles?: { article: string; views: number; rank: number }[];
    }[];
  } | null = null;

  for (const daysAgo of [1, 2, 3]) {
    const { y, m, d } = formatUtcDateParts(daysAgo);
    const url = `https://wikimedia.org/api/rest_v1/metrics/pageviews/top/${project}/all-access/${y}/${m}/${d}`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(7500),
      headers: {
        "User-Agent": "RealtimeTrendAnalyzer/1.0 (https://github.com/jjaehyun97/realtime-trend-analyzer)",
      },
      cache: "no-store",
    });
    if (res.ok) {
      data = await res.json();
      break;
    }
  }

  const first = data?.items?.[0];
  const articles = first?.articles ?? [];
  if (articles.length === 0) {
    throw new Error("Wikimedia top pageviews unavailable");
  }

  const dateIso = `${first?.year}-${first?.month}-${first?.day}T09:00:00.000Z`;
  const filtered = articles.filter((a) => {
    const name = a.article || "";
    if (!name || name === "-" || name === "Cookie") return false;
    return !WIKI_SKIP_PREFIXES.some((prefix) => name.startsWith(prefix));
  });

  return filtered.slice(0, 14).map((a, idx) => {
    const title = a.article.replace(/_/g, " ");
    const pageUrl = `https://${langHost}.wikipedia.org/wiki/${encodeURIComponent(a.article)}`;
    return {
      id: `wiki-${geo}-${idx}-${Buffer.from(title).toString("base64").slice(0, 8)}`,
      title,
      source: "wikipedia",
      sourceLabel: `Wikipedia ${langHost.toUpperCase()}`,
      url: pageUrl,
      publishedAt: dateIso,
      trafficLabel: `조회 ${a.views.toLocaleString("ko-KR")}`,
      trafficValue: a.views,
      relatedNews: [],
      snippet: `${project} 일간 급상승 백과사전 문서 (#${idx + 1})`,
    };
  });
}

async function fetchHackerNewsTop(): Promise<RawTrendItem[]> {
  const idsRes = await fetch("https://hacker-news.firebaseio.com/v0/topstories.json", {
    signal: AbortSignal.timeout(7500),
    cache: "no-store",
  });
  if (!idsRes.ok) throw new Error(`HN topstories HTTP ${idsRes.status}`);
  const ids = (await idsRes.json()) as number[];
  const topIds = ids.slice(0, 10);

  const details = await Promise.allSettled(
    topIds.map(async (id) => {
      const res = await fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`, {
        signal: AbortSignal.timeout(5500),
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`HN item ${id} HTTP ${res.status}`);
      return (await res.json()) as {
        id: number;
        title?: string;
        url?: string;
        score?: number;
        time?: number;
        descendants?: number;
      };
    })
  );

  const items: RawTrendItem[] = [];
  for (const res of details) {
    if (res.status !== "fulfilled") continue;
    const item = res.value;
    if (!item?.title) continue;
    const storyUrl = item.url || `https://news.ycombinator.com/item?id=${item.id}`;
    const score = item.score ?? 100;
    items.push({
      id: `hn-${item.id}`,
      title: item.title,
      source: "hacker-news",
      sourceLabel: "Hacker News",
      url: storyUrl,
      publishedAt: safeIsoDate(item.time),
      trafficLabel: `▲ ${score} · 💬 ${item.descendants ?? 0}`,
      trafficValue: score * 40,
      categoryHint: "tech",
      relatedNews: [
        {
          title: `Hacker News 토론 (${item.descendants ?? 0} 댓글)`,
          url: `https://news.ycombinator.com/item?id=${item.id}`,
          source: "Y Combinator",
        },
      ],
      snippet: "글로벌 테크·AI 개발자 커뮤니티 실시간 인기 이슈",
    });
  }

  if (items.length === 0) {
    throw new Error("No Hacker News items returned");
  }
  return items;
}

export async function fetchLiveTrends(
  geo: GeoCode,
  forceRefresh = false
): Promise<{
  fetchedAt: string;
  cached: boolean;
  sourceHealth: SourceHealth[];
  items: RawTrendItem[];
}> {
  const existing = feedCache.get(geo);
  if (!forceRefresh && existing && existing.expiresAt > Date.now()) {
    return {
      fetchedAt: existing.fetchedAt,
      cached: true,
      sourceHealth: existing.sourceHealth,
      items: existing.items,
    };
  }

  const jobs = [
    { source: "google-trends" as const, label: `Google Trends ${geo}`, fn: () => fetchGoogleTrends(geo) },
    { source: "google-news" as const, label: `Google News ${geo}`, fn: () => fetchGoogleNews(geo) },
    { source: "wikipedia" as const, label: `Wikipedia Top`, fn: () => fetchWikimediaTop(geo) },
    { source: "hacker-news" as const, label: `Hacker News Tech`, fn: () => fetchHackerNewsTop() },
  ];

  const settled = await Promise.allSettled(
    jobs.map(async (job) => {
      const start = Date.now();
      const items = await job.fn();
      return { items, latencyMs: Date.now() - start };
    })
  );

  const sourceHealth: SourceHealth[] = [];
  const allItems: RawTrendItem[] = [];

  settled.forEach((res, idx) => {
    const job = jobs[idx];
    if (res.status === "fulfilled") {
      sourceHealth.push({
        source: job.source,
        label: job.label,
        status: "ok",
        count: res.value.items.length,
        latencyMs: res.value.latencyMs,
      });
      allItems.push(...res.value.items);
    } else {
      sourceHealth.push({
        source: job.source,
        label: job.label,
        status: "error",
        count: 0,
        latencyMs: 0,
        error: res.reason instanceof Error ? res.reason.message : "Fetch failed",
      });
    }
  });

  const fetchedAt = new Date().toISOString();
  if (allItems.length > 0) {
    feedCache.set(geo, {
      expiresAt: Date.now() + CACHE_TTL_MS,
      fetchedAt,
      sourceHealth,
      items: allItems,
    });
  }

  return {
    fetchedAt,
    cached: false,
    sourceHealth,
    items: allItems,
  };
}
