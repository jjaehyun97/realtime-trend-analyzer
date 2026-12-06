export type AgeGroupId = "10s" | "20s" | "30s" | "40s" | "50s" | "60s";

export type TrendCategory =
  | "tech"
  | "economy"
  | "entertainment"
  | "sports"
  | "health"
  | "lifestyle"
  | "society";

export type TrendSourceId =
  | "google-trends"
  | "google-news"
  | "wikipedia"
  | "hacker-news";

export type GeoCode = "KR" | "US" | "JP";

export interface AgeCohortDeepDive {
  beautyFashion: string;
  food: string;
  finance: string;
  healthWellness: string;
  travelLeisure: string;
}

export interface AgeCohortProfile {
  id: AgeGroupId;
  label: string;
  generationName: string;
  ageRange: string;
  tagline: string;
  colorHex: string;
  summary: string;
  keyTrends: string[];
  memesAndBuzzwords: string[];
  topPlatforms: { name: string; shareNote: string }[];
  aiUsageProfile: string;
  spendingStyle: string;
  categoryInterests: Record<TrendCategory, number>;
  platformScores: {
    YouTube: number;
    Instagram: number;
    TikTok: number;
    Naver: number;
    Threads: number;
    Danggeun: number;
    GenAI: number;
  };
  matchKeywords: string[];
  deepDiveSections: AgeCohortDeepDive;
}

export interface MacroKeyword {
  id: string;
  term: string;
  englishTerm: string;
  year: "2026" | "2027";
  summary: string;
  targetAges: AgeGroupId[];
  matchKeywords: string[];
}

export interface CrossGenInsight {
  id: string;
  title: string;
  cohorts: AgeGroupId[];
  description: string;
  metricBadge: string;
}

export interface ReportSource {
  name: string;
  focus: string;
}

export interface DeepResearchReport {
  metadata: {
    title: string;
    generatedAt: string;
    engine: string;
    scope: string;
    version: string;
  };
  executiveSummary: string;
  aiMarketComparison: {
    chatgptExperienceRate: number;
    geminiExperienceRate: number;
    geminiSatisfactionRate: number;
    chatgptSatisfactionRate: number;
    travelFourAxesShare: number;
    note: string;
  };
  macroKeywords: MacroKeyword[];
  cohorts: AgeCohortProfile[];
  crossGenInsights: CrossGenInsight[];
  sources: ReportSource[];
}

export interface RelatedNewsItem {
  title: string;
  url: string;
  source: string;
}

export interface RawTrendItem {
  id: string;
  title: string;
  source: TrendSourceId;
  sourceLabel: string;
  url: string;
  publishedAt: string;
  trafficLabel: string;
  trafficValue: number;
  thumbnail?: string;
  categoryHint?: TrendCategory;
  relatedNews: RelatedNewsItem[];
  snippet?: string;
}

export interface CohortSignal {
  ageGroup: AgeGroupId;
  score: number;
  matchedTerms: string[];
  insight: string;
}

export interface EnrichedTrendItem extends RawTrendItem {
  category: TrendCategory;
  categoryLabel: string;
  ageScores: Record<AgeGroupId, number>;
  primaryAgeGroup: AgeGroupId;
  secondaryAgeGroup: AgeGroupId;
  matchedMacroKeywords: string[];
  matchedCohortSignals: CohortSignal[];
  heatScore: number;
}

export interface SourceHealth {
  source: TrendSourceId;
  label: string;
  status: "ok" | "error";
  count: number;
  latencyMs: number;
  error?: string;
}

export interface TrendsSummary {
  totalItems: number;
  topAgeGroup: AgeGroupId;
  cohortDistribution: Record<
    AgeGroupId,
    { count: number; avgScore: number; topHeadline?: string }
  >;
  categoryDistribution: Record<TrendCategory, number>;
  topMacroMatches: { term: string; count: number; year: "2026" | "2027" }[];
  trendingKeywords: { keyword: string; count: number }[];
}

export interface TrendsApiResponse {
  geo: GeoCode;
  fetchedAt: string;
  cached: boolean;
  sourceHealth: SourceHealth[];
  summary: TrendsSummary;
  items: EnrichedTrendItem[];
}

export interface CustomGeminiOverlay {
  id: string;
  title: string;
  mode: "fast-grounded" | "deep-research-agent";
  createdAt: string;
  targetAgeGroup: AgeGroupId | "all";
  summaryMarkdown: string;
  extractedKeywords: string[];
  ageTakeaways: Partial<Record<AgeGroupId, string>>;
}
