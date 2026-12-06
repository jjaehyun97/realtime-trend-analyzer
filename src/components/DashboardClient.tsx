"use client";

import {
  Activity,
  BarChart3,
  BrainCircuit,
  Clock,
  FileText,
  Flame,
  KeyRound,
  Radio,
  RefreshCw,
  Search,
  Sparkles,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AnalyticsCharts } from "@/components/AnalyticsCharts";
import { ApiKeyModal } from "@/components/ApiKeyModal";
import { DeepResearchView } from "@/components/DeepResearchView";
import { LiveGeminiStudio } from "@/components/LiveGeminiStudio";
import { TrendCard } from "@/components/TrendCard";
import { TrendInspector } from "@/components/TrendInspector";
import { CATEGORY_LABELS } from "@/lib/trendMatcher";
import type {
  AgeGroupId,
  CustomGeminiOverlay,
  DeepResearchReport,
  EnrichedTrendItem,
  GeoCode,
  TrendCategory,
  TrendSourceId,
  TrendsApiResponse,
} from "@/types/trends";

interface DashboardClientProps {
  report: DeepResearchReport;
  markdown: string;
}

type MainTab = "live" | "deep-research" | "analytics" | "studio";
type SortMode = "resonance" | "heat" | "recent";

const GEO_OPTIONS: { id: GeoCode; flag: string; label: string }[] = [
  { id: "KR", flag: "🇰🇷", label: "한국" },
  { id: "US", flag: "🇺🇸", label: "미국" },
  { id: "JP", flag: "🇯🇵", label: "일본" },
];

export function DashboardClient({ report, markdown }: DashboardClientProps) {
  const [geo, setGeo] = useState<GeoCode>("KR");
  const [activeTab, setActiveTab] = useState<MainTab>("live");
  const [ageFilter, setAgeFilter] = useState<AgeGroupId | "all">("all");
  const [sourceFilter, setSourceFilter] = useState<TrendSourceId | "all">(
    "all"
  );
  const [categoryFilter, setCategoryFilter] = useState<TrendCategory | "all">(
    "all"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [sortMode, setSortMode] = useState<SortMode>("resonance");

  const [trendsData, setTrendsData] = useState<TrendsApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);

  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);

  const [apiKey, setApiKey] = useState("");
  const [serverKeyConfigured, setServerKeyConfigured] = useState(false);
  const [apiKeyModalOpen, setApiKeyModalOpen] = useState(false);

  const [overlays, setOverlays] = useState<CustomGeminiOverlay[]>([]);
  const [studioPrefillTopic, setStudioPrefillTopic] = useState("");

  // Load session API key & check server env status
  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem("pulse_gemini_api_key");
      if (saved) setApiKey(saved);
    } catch {
      // ignore sessionStorage access errors
    }

    fetch("/api/deep-research")
      .then((r) => r.json())
      .then((d: { serverKeyConfigured?: boolean }) => {
        setServerKeyConfigured(Boolean(d.serverKeyConfigured));
      })
      .catch(() => {});
  }, []);

  const handleSaveApiKey = (newKey: string) => {
    setApiKey(newKey);
    try {
      if (newKey) {
        window.sessionStorage.setItem("pulse_gemini_api_key", newKey);
      } else {
        window.sessionStorage.removeItem("pulse_gemini_api_key");
      }
    } catch {
      // ignore
    }
  };

  const loadTrends = useCallback(
    async (targetGeo: GeoCode, forceRefresh = false) => {
      if (forceRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const res = await fetch(
          `/api/trends?geo=${targetGeo}${forceRefresh ? "&refresh=1" : ""}`,
          { cache: "no-store" }
        );
        const data = (await res.json()) as TrendsApiResponse & {
          error?: string;
        };
        if (!res.ok) {
          throw new Error(data.error || `HTTP ${res.status}`);
        }
        setTrendsData(data);
        setSelectedItemId((prev) =>
          prev && data.items.some((i) => i.id === prev)
            ? prev
            : (data.items[0]?.id ?? null)
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    loadTrends(geo, false);
  }, [geo, loadTrends]);

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = setInterval(() => {
      loadTrends(geo, true);
    }, 60_000);
    return () => clearInterval(timer);
  }, [autoRefresh, geo, loadTrends]);

  const overlayKeywords = useMemo(
    () =>
      Array.from(
        new Set(overlays.flatMap((ov) => ov.extractedKeywords))
      ),
    [overlays]
  );

  const filteredItems = useMemo(() => {
    const items = trendsData?.items ?? [];
    const q = searchQuery.trim().toLowerCase();

    const filtered = items.filter((item) => {
      if (sourceFilter !== "all" && item.source !== sourceFilter) return false;
      if (categoryFilter !== "all" && item.category !== categoryFilter)
        return false;

      if (ageFilter !== "all") {
        const isPrimaryOrSecondary =
          item.primaryAgeGroup === ageFilter ||
          item.secondaryAgeGroup === ageFilter ||
          item.ageScores[ageFilter] >= 62;
        if (!isPrimaryOrSecondary) return false;
      }

      if (q) {
        const hay = `${item.title} ${item.snippet ?? ""} ${item.matchedMacroKeywords.join(" ")} ${item.relatedNews.map((n) => n.title).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortMode === "heat") return b.heatScore - a.heatScore;
      if (sortMode === "recent") {
        return (
          new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
        );
      }
      if (ageFilter !== "all") {
        return b.ageScores[ageFilter] - a.ageScores[ageFilter];
      }
      return (
        b.ageScores[b.primaryAgeGroup] +
        b.heatScore * 0.4 -
        (a.ageScores[a.primaryAgeGroup] + a.heatScore * 0.4)
      );
    });
  }, [
    trendsData,
    sourceFilter,
    categoryFilter,
    ageFilter,
    searchQuery,
    sortMode,
  ]);

  const selectedItem = useMemo(() => {
    const all = trendsData?.items ?? [];
    return (
      all.find((i) => i.id === selectedItemId) ?? filteredItems[0] ?? null
    );
  }, [trendsData, selectedItemId, filteredItems]);

  const activeAgeProfile = useMemo(
    () =>
      ageFilter === "all"
        ? null
        : (report.cohorts.find((c) => c.id === ageFilter) ?? null),
    [ageFilter, report.cohorts]
  );

  const topAgeProfile = useMemo(() => {
    const id = trendsData?.summary.topAgeGroup ?? "20s";
    return report.cohorts.find((c) => c.id === id) ?? report.cohorts[1];
  }, [trendsData, report.cohorts]);

  const activeMacroCount = useMemo(
    () =>
      (trendsData?.summary.topMacroMatches ?? []).filter((m) => m.count > 0)
        .length,
    [trendsData]
  );

  const handleAskGeminiAboutTrend = (item: EnrichedTrendItem) => {
    const targetCohort =
      report.cohorts.find((c) => c.id === item.primaryAgeGroup)?.label ?? "";
    setStudioPrefillTopic(
      `실시간 이슈 "${item.title}"(${item.categoryLabel})에 대해 ${targetCohort}를 비롯한 전 연령대의 반응, 유행 배경, 콘텐츠·마케팅 전략을 분석해줘.`
    );
    setActiveTab("studio");
    setMobileInspectorOpen(false);
  };

  return (
    <div className="min-h-screen pb-16">
      {/* Sticky Top Command Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#090b10]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-white shadow-lg shadow-indigo-500/20">
              <Radio className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-white">
                  PULSE KR
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                  LIVE
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                실시간 트렌드 분석기 × Gemini Deep Research (2026.12)
              </p>
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Geo Switcher */}
            <div className="flex rounded-xl border border-slate-800 bg-[#10141f] p-0.5">
              {GEO_OPTIONS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGeo(g.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    geo === g.id
                      ? "bg-indigo-600 text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {g.flag} {g.label}
                </button>
              ))}
            </div>

            {/* Auto Refresh Toggle */}
            <button
              type="button"
              onClick={() => setAutoRefresh((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition ${
                autoRefresh
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : "border-slate-800 bg-[#10141f] text-slate-400"
              }`}
              title="60초마다 자동 새로고침"
            >
              <Clock className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {autoRefresh ? "자동갱신 60s" : "수동모드"}
              </span>
            </button>

            {/* Manual Refresh */}
            <button
              type="button"
              onClick={() => loadTrends(geo, true)}
              disabled={refreshing || loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-[#10141f] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-600 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              새로고침
            </button>

            {/* Gemini API Key Button */}
            <button
              type="button"
              onClick={() => setApiKeyModalOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                apiKey || serverKeyConfigured
                  ? "border-indigo-500/40 bg-indigo-500/15 text-indigo-200"
                  : "border-slate-700 bg-[#10141f] text-slate-200 hover:border-indigo-500/50"
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" />
              Gemini API 연동
            </button>
          </div>
        </div>

        {/* Live Source Health Strip */}
        {trendsData && (
          <div className="border-t border-slate-800/60 bg-[#0b0e16]/80">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-[11px] sm:px-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-slate-500">실시간 소스:</span>
                {trendsData.sourceHealth.map((sh) => (
                  <span
                    key={sh.source}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono ${
                      sh.status === "ok"
                        ? "bg-slate-900 text-slate-300"
                        : "bg-rose-950/50 text-rose-300"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        sh.status === "ok" ? "bg-emerald-400" : "bg-rose-400"
                      }`}
                    />
                    {sh.label}: {sh.status === "ok" ? `${sh.count}건` : "오류"}
                  </span>
                ))}
              </div>
              <span className="font-mono text-slate-500">
                갱신: {new Date(trendsData.fetchedAt).toLocaleTimeString("ko-KR")}
                {trendsData.cached ? " (캐시)" : " (실시간)"}
              </span>
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 pt-6 sm:px-6">
        {/* 4 KPI Cards */}
        <section className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-800/90 bg-[#10141f] p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>실시간 수집 이슈</span>
              <Activity className="h-4 w-4 text-cyan-400" />
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-white">
              {trendsData?.summary.totalItems ?? "—"}
              <span className="ml-1 text-xs font-normal text-slate-400">건</span>
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              Google Trends · News · Wikipedia · HN
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800/90 bg-[#10141f] p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>현재 최다 공명 세대</span>
              <Users className="h-4 w-4 text-indigo-400" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span
                className="text-2xl font-bold"
                style={{ color: topAgeProfile.colorHex }}
              >
                {topAgeProfile.label}
              </span>
              <span className="text-xs text-slate-300">
                {topAgeProfile.generationName}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              평균 공명도{" "}
              {trendsData?.summary.cohortDistribution[topAgeProfile.id]
                ?.avgScore ?? 0}
              % · 1순위{" "}
              {trendsData?.summary.cohortDistribution[topAgeProfile.id]?.count ??
                0}
              건
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800/90 bg-[#10141f] p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>활성 매크로 키워드</span>
              <Flame className="h-4 w-4 text-orange-400" />
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-white">
              {activeMacroCount}
              <span className="ml-1 text-xs font-normal text-slate-400">
                / {report.macroKeywords.length}개 매칭
              </span>
            </div>
            <p className="mt-1 truncate text-[11px] text-slate-500">
              TOP:{" "}
              {trendsData?.summary.topMacroMatches
                .slice(0, 2)
                .map((m) => `#${m.term}(${m.count})`)
                .join(" ") || "분석 중"}
            </p>
          </div>

          <div className="rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-[#131a2c] to-[#10141f] p-4">
            <div className="flex items-center justify-between text-xs text-indigo-300">
              <span>연결된 딥리서치 리포트</span>
              <BrainCircuit className="h-4 w-4 text-indigo-400" />
            </div>
            <div className="mt-2 text-lg font-bold text-white">
              2026–2027 연령대 리포트
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              6개 코호트 연결됨
              {overlays.length > 0 && ` + Live Gemini ${overlays.length}건`}
            </p>
          </div>
        </section>

        {/* Main Navigation Tabs */}
        <nav className="flex flex-wrap gap-2 border-b border-slate-800/80 pb-3">
          {[
            {
              id: "live" as const,
              label: "실시간 트렌드 × 연령대 분석",
              icon: Radio,
            },
            {
              id: "deep-research" as const,
              label: "제미나이 딥리서치 리포트",
              icon: BrainCircuit,
            },
            {
              id: "analytics" as const,
              label: "교차 인사이트 & 시각화",
              icon: BarChart3,
            },
            {
              id: "studio" as const,
              label: "원문 리포트 & Live Gemini 스튜디오",
              icon: FileText,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition sm:text-sm ${
                  active
                    ? "border-indigo-500 bg-indigo-600/20 text-white shadow-sm"
                    : "border-slate-800 bg-[#10141f] text-slate-400 hover:border-slate-700 hover:text-slate-200"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Error Banner */}
        {error && (
          <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
            실시간 피드 요청 오류: {error}
          </div>
        )}

        {/* TAB 1: Live Trends × Age Cohort Analyzer */}
        {activeTab === "live" && (
          <div className="space-y-5">
            {/* Age Cohort Filter Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setAgeFilter("all")}
                className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  ageFilter === "all"
                    ? "border-indigo-500 bg-indigo-600 text-white"
                    : "border-slate-800 bg-[#10141f] text-slate-300 hover:border-slate-700"
                }`}
              >
                전체 연령 ({trendsData?.items.length ?? 0})
              </button>

              {report.cohorts.map((cohort) => {
                const count =
                  trendsData?.summary.cohortDistribution[cohort.id]?.count ?? 0;
                const active = ageFilter === cohort.id;
                return (
                  <button
                    key={cohort.id}
                    type="button"
                    onClick={() => setAgeFilter(cohort.id)}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                      active
                        ? "border-white/40 bg-[#182035] text-white"
                        : "border-slate-800 bg-[#10141f] text-slate-300 hover:border-slate-700"
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: cohort.colorHex }}
                    />
                    <span>{cohort.label}</span>
                    <span className="rounded-md bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Cohort Deep Research Spotlight Banner when specific age selected */}
            {activeAgeProfile && (
              <div className="rounded-2xl border border-slate-700/80 bg-gradient-to-r from-[#13192a] to-[#10141f] p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: activeAgeProfile.colorHex }}
                      />
                      <span className="text-sm font-bold text-white">
                        {activeAgeProfile.label} ({activeAgeProfile.generationName})
                        딥리서치 스포트라이트
                      </span>
                    </div>
                    <p
                      className="mt-1 text-xs font-medium"
                      style={{ color: activeAgeProfile.colorHex }}
                    >
                      “{activeAgeProfile.tagline}”
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                      {activeAgeProfile.summary}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("deep-research")}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-3 py-1.5 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/25"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    코호트 리포트 상세 보기
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {activeAgeProfile.memesAndBuzzwords.map((kw) => (
                    <span
                      key={kw}
                      className="rounded-lg border border-slate-800 bg-[#090b10] px-2 py-0.5 text-[11px] text-slate-300"
                    >
                      #{kw}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Search / Source / Category / Sort Toolbar */}
            <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-slate-800/90 bg-[#10141f] p-3">
              <div className="relative min-w-[200px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="실시간 키워드, 매크로 태그 검색 (예: AI, 야구, 두바이, 연금)..."
                  className="w-full rounded-xl border border-slate-800 bg-[#090b10] py-2 pl-9 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <select
                value={sourceFilter}
                onChange={(e) =>
                  setSourceFilter(e.target.value as TrendSourceId | "all")
                }
                aria-label="소스 필터"
                className="rounded-xl border border-slate-800 bg-[#090b10] px-3 py-2 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
              >
                <option value="all">모든 소스</option>
                <option value="google-trends">Google Trends</option>
                <option value="google-news">Google News</option>
                <option value="wikipedia">Wikipedia Top</option>
                <option value="hacker-news">Hacker News</option>
              </select>

              <select
                value={categoryFilter}
                onChange={(e) =>
                  setCategoryFilter(e.target.value as TrendCategory | "all")
                }
                aria-label="카테고리 필터"
                className="rounded-xl border border-slate-800 bg-[#090b10] px-3 py-2 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
              >
                <option value="all">모든 카테고리</option>
                {(Object.keys(CATEGORY_LABELS) as TrendCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>

              <select
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                aria-label="정렬 방식"
                className="rounded-xl border border-slate-800 bg-[#090b10] px-3 py-2 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
              >
                <option value="resonance">연령 공명도순</option>
                <option value="heat">화제성(Heat)순</option>
                <option value="recent">최신순</option>
              </select>
            </div>

            {/* Two-Column Feed + Sticky Inspector */}
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-7">
                {loading ? (
                  <div className="space-y-3">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <div
                        key={n}
                        className="h-32 animate-pulse rounded-2xl border border-slate-800 bg-[#10141f]"
                      />
                    ))}
                  </div>
                ) : filteredItems.length === 0 ? (
                  <div className="rounded-2xl border border-slate-800 bg-[#10141f] p-10 text-center text-sm text-slate-400">
                    선택한 필터 조건에 맞는 실시간 트렌드가 없습니다. 필터를
                    초기화해 보세요.
                  </div>
                ) : (
                  filteredItems.map((item) => (
                    <TrendCard
                      key={item.id}
                      item={item}
                      cohorts={report.cohorts}
                      isSelected={selectedItem?.id === item.id}
                      overlayKeywords={overlayKeywords}
                      onSelect={() => {
                        setSelectedItemId(item.id);
                        setMobileInspectorOpen(true);
                      }}
                    />
                  ))
                )}
              </div>

              {/* Desktop Sticky Inspector */}
              <div className="hidden lg:col-span-5 lg:block">
                <div className="sticky top-28 max-h-[calc(100vh-8rem)] overflow-y-auto pr-1">
                  <TrendInspector
                    item={selectedItem}
                    cohorts={report.cohorts}
                    macroKeywords={report.macroKeywords}
                    onAskGeminiAboutTrend={handleAskGeminiAboutTrend}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Deep Research Report Explorer */}
        {activeTab === "deep-research" && (
          <DeepResearchView
            report={report}
            items={trendsData?.items ?? []}
            summary={trendsData?.summary ?? null}
            onSelectTrend={(item) => {
              setSelectedItemId(item.id);
              setActiveTab("live");
              setMobileInspectorOpen(true);
            }}
          />
        )}

        {/* TAB 3: Analytics Charts */}
        {activeTab === "analytics" && (
          <AnalyticsCharts
            report={report}
            summary={trendsData?.summary ?? null}
          />
        )}

        {/* TAB 4: Full Markdown Report & Live Gemini Studio */}
        {activeTab === "studio" && (
          <LiveGeminiStudio
            report={report}
            markdown={markdown}
            liveItems={trendsData?.items ?? []}
            apiKey={apiKey}
            serverKeyConfigured={serverKeyConfigured}
            prefilledTopic={studioPrefillTopic}
            overlays={overlays}
            onAddOverlay={(ov) => setOverlays((prev) => [ov, ...prev])}
            onRemoveOverlay={(id) =>
              setOverlays((prev) => prev.filter((x) => x.id !== id))
            }
            onOpenApiKeyModal={() => setApiKeyModalOpen(true)}
          />
        )}
      </main>

      {/* Mobile Inspector Drawer */}
      {mobileInspectorOpen && selectedItem && (
        <div className="fixed inset-0 z-40 flex items-end bg-black/75 p-3 backdrop-blur-sm lg:hidden">
          <div className="max-h-[88vh] w-full overflow-y-auto rounded-2xl">
            <TrendInspector
              item={selectedItem}
              cohorts={report.cohorts}
              macroKeywords={report.macroKeywords}
              onCloseMobile={() => setMobileInspectorOpen(false)}
              onAskGeminiAboutTrend={handleAskGeminiAboutTrend}
            />
          </div>
        </div>
      )}

      {/* Gemini API Key Modal */}
      <ApiKeyModal
        isOpen={apiKeyModalOpen}
        onClose={() => setApiKeyModalOpen(false)}
        apiKey={apiKey}
        serverKeyConfigured={serverKeyConfigured}
        onSaveKey={handleSaveApiKey}
      />
    </div>
  );
}
