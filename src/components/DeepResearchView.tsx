"use client";

import {
  ArrowLeftRight,
  Bot,
  Flame,
  Hash,
  ShoppingBag,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { useState } from "react";
import type {
  AgeGroupId,
  DeepResearchReport,
  EnrichedTrendItem,
  TrendsSummary,
} from "@/types/trends";

interface DeepResearchViewProps {
  report: DeepResearchReport;
  items: EnrichedTrendItem[];
  summary: TrendsSummary | null;
  onSelectTrend: (item: EnrichedTrendItem) => void;
}

export function DeepResearchView({
  report,
  items,
  summary,
  onSelectTrend,
}: DeepResearchViewProps) {
  const [selectedCohortId, setSelectedCohortId] = useState<AgeGroupId>("20s");
  const [compareMode, setCompareMode] = useState(false);
  const [compareCohortId, setCompareCohortId] = useState<AgeGroupId>("50s");

  const activeCohort =
    report.cohorts.find((c) => c.id === selectedCohortId) ?? report.cohorts[0];
  const compareCohort =
    report.cohorts.find((c) => c.id === compareCohortId) ?? report.cohorts[4];

  const getTopLiveMatchesForCohort = (ageId: AgeGroupId) =>
    [...items]
      .sort((a, b) => b.ageScores[ageId] - a.ageScores[ageId])
      .slice(0, 5);

  const renderCohortCard = (cohort: typeof activeCohort, isSecondary = false) => {
    const liveTop5 = getTopLiveMatchesForCohort(cohort.id);
    const liveStats = summary?.cohortDistribution[cohort.id];

    return (
      <div
        key={`${cohort.id}-${isSecondary ? "cmp" : "main"}`}
        className="rounded-2xl border border-slate-800/90 bg-[#10141f] p-5"
      >
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800/80 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: cohort.colorHex }}
              />
              <span className="text-xl font-bold text-white">
                {cohort.label}
              </span>
              <span className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 text-xs text-slate-300">
                {cohort.generationName}
              </span>
              <span className="text-xs text-slate-500">{cohort.ageRange}</span>
            </div>
            <p
              className="mt-1.5 text-sm font-medium"
              style={{ color: cohort.colorHex }}
            >
              “{cohort.tagline}”
            </p>
          </div>

          {liveStats && (
            <div className="rounded-xl border border-slate-800 bg-[#0b0e16] px-3 py-2 text-right">
              <div className="text-[11px] text-slate-400">
                실시간 1순위 매칭
              </div>
              <div className="font-mono text-sm font-bold text-white">
                {liveStats.count}건 · 평균 {liveStats.avgScore}%
              </div>
            </div>
          )}
        </div>

        {/* Summary */}
        <p className="mt-4 text-sm leading-relaxed text-slate-300">
          {cohort.summary}
        </p>

        {/* Key Trends & Buzzwords */}
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-slate-800/80 bg-[#0b0e16] p-3.5">
            <h4 className="flex items-center gap-1.5 text-xs font-semibold text-indigo-300">
              <TrendingUp className="h-3.5 w-3.5" />
              핵심 라이프스타일·소비 트렌드
            </h4>
            <ul className="mt-2.5 space-y-1.5 text-xs text-slate-300">
              {cohort.keyTrends.map((t) => (
                <li key={t} className="flex items-start gap-2">
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: cohort.colorHex }}
                  />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <div className="rounded-xl border border-slate-800/80 bg-[#0b0e16] p-3.5">
              <h4 className="flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
                <Hash className="h-3.5 w-3.5" />
                유행 밈 · 핵심 버즈워드
              </h4>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {cohort.memesAndBuzzwords.map((m) => (
                  <span
                    key={m}
                    className="rounded-lg border border-slate-700/80 bg-slate-900 px-2 py-1 text-[11px] text-slate-200"
                  >
                    {m}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800/80 bg-[#0b0e16] p-3.5">
              <h4 className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                <Bot className="h-3.5 w-3.5" />
                AI 활용 &amp; 소비 문법
              </h4>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                {cohort.aiUsageProfile}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                <strong className="text-slate-200">소비 성향:</strong>{" "}
                {cohort.spendingStyle}
              </p>
            </div>
          </div>
        </div>

        {/* 5 Category Deep Dive */}
        <div className="mt-4 rounded-xl border border-slate-800/80 bg-[#0b0e16] p-3.5">
          <h4 className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
            <ShoppingBag className="h-3.5 w-3.5" />
            카테고리별 세부 리서치 (뷰티·패션 / 푸드 / 재테크 / 건강 / 여행·여가)
          </h4>
          <div className="mt-2.5 grid gap-2.5 text-xs sm:grid-cols-2">
            <div>
              <span className="font-semibold text-slate-200">뷰티·패션: </span>
              <span className="text-slate-400">
                {cohort.deepDiveSections.beautyFashion}
              </span>
            </div>
            <div>
              <span className="font-semibold text-slate-200">F&amp;B·푸드: </span>
              <span className="text-slate-400">
                {cohort.deepDiveSections.food}
              </span>
            </div>
            <div>
              <span className="font-semibold text-slate-200">재테크·금융: </span>
              <span className="text-slate-400">
                {cohort.deepDiveSections.finance}
              </span>
            </div>
            <div>
              <span className="font-semibold text-slate-200">건강·웰니스: </span>
              <span className="text-slate-400">
                {cohort.deepDiveSections.healthWellness}
              </span>
            </div>
            <div className="sm:col-span-2">
              <span className="font-semibold text-slate-200">여행·여가: </span>
              <span className="text-slate-400">
                {cohort.deepDiveSections.travelLeisure}
              </span>
            </div>
          </div>
        </div>

        {/* Live Connected Top 5 */}
        <div className="mt-4 rounded-xl border border-indigo-500/25 bg-indigo-950/15 p-3.5">
          <div className="flex items-center justify-between">
            <h4 className="flex items-center gap-1.5 text-xs font-semibold text-indigo-300">
              <Flame className="h-3.5 w-3.5 text-orange-400" />
              현재 실시간 트렌드 TOP 5 연결 이슈
            </h4>
            <span className="text-[11px] text-slate-400">
              클릭 시 상세 분석기 이동
            </span>
          </div>
          <div className="mt-2.5 space-y-1.5">
            {liveTop5.length === 0 ? (
              <p className="text-xs text-slate-500">
                실시간 피드 로딩 중입니다.
              </p>
            ) : (
              liveTop5.map((trend, idx) => (
                <button
                  key={trend.id}
                  type="button"
                  onClick={() => onSelectTrend(trend)}
                  className="flex w-full items-center justify-between gap-3 rounded-lg border border-slate-800/80 bg-[#0b0e16]/90 px-3 py-2 text-left text-xs transition hover:border-indigo-500/50"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="font-mono text-[11px] text-slate-500">
                      #{idx + 1}
                    </span>
                    <span className="truncate font-medium text-slate-200">
                      {trend.title}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
                      {trend.sourceLabel}
                    </span>
                    <span
                      className="font-mono font-semibold"
                      style={{ color: cohort.colorHex }}
                    >
                      {trend.ageScores[cohort.id]}%
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Executive Summary Banner */}
      <div className="rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-[#13192b] to-[#0e121d] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/40 bg-indigo-500/15 px-3 py-1 text-xs font-medium text-indigo-200">
            <Sparkles className="h-3.5 w-3.5" />
            {report.metadata.engine} · 기준일 {report.metadata.generatedAt}
          </div>
          <span className="font-mono text-xs text-slate-400">
            {report.metadata.scope}
          </span>
        </div>
        <h2 className="mt-3 text-xl font-bold text-white">
          {report.metadata.title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-300">
          {report.executiveSummary}
        </p>

        {/* AI Market & Travel Quick Numbers */}
        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-800 bg-[#090b10]/80 p-3">
            <div className="text-[11px] text-slate-400">Gemini 이용 경험률</div>
            <div className="mt-1 font-mono text-lg font-bold text-cyan-300">
              {report.aiMarketComparison.geminiExperienceRate}%
            </div>
            <div className="text-[10px] text-slate-500">
              ChatGPT {report.aiMarketComparison.chatgptExperienceRate}% 급추격
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#090b10]/80 p-3">
            <div className="text-[11px] text-slate-400">Gemini 검색 만족도</div>
            <div className="mt-1 font-mono text-lg font-bold text-emerald-300">
              {report.aiMarketComparison.geminiSatisfactionRate}%
            </div>
            <div className="text-[10px] text-slate-500">
              ChatGPT({report.aiMarketComparison.chatgptSatisfactionRate}%) 역전
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#090b10]/80 p-3">
            <div className="text-[11px] text-slate-400">10대 주력 소통</div>
            <div className="mt-1 font-mono text-lg font-bold text-indigo-300">
              인스타 DM 52.5%
            </div>
            <div className="text-[10px] text-slate-500">
              틱톡 MAU 1,200만+ 진원지
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#090b10]/80 p-3">
            <div className="text-[11px] text-slate-400">60대+ AI 성장률</div>
            <div className="mt-1 font-mono text-lg font-bold text-amber-300">
              +40% YoY
            </div>
            <div className="text-[10px] text-slate-500">
              전 세대 중 증가 속도 1위
            </div>
          </div>
        </div>
      </div>

      {/* 2026 -> 2027 Macro Keywords Linked to Live Feed */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#10141f] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-white">
              2026 HORSE POWER → 2027 ALPHA SHEEP 매크로 키워드
            </h3>
            <p className="text-xs text-slate-400">
              각 매크로 키워드에 현재 실시간 트렌드 몇 건이 연결되어 있는지
              실시간 카운트됩니다.
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {report.macroKeywords.map((mk) => {
            const liveMatch = summary?.topMacroMatches.find(
              (m) => m.term === mk.term
            );
            const matchCount = liveMatch?.count ?? 0;

            return (
              <div
                key={mk.id}
                className="rounded-xl border border-slate-800/90 bg-[#0b0e16] p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                        mk.year === "2026"
                          ? "bg-indigo-500/20 text-indigo-300"
                          : "bg-cyan-500/20 text-cyan-300"
                      }`}
                    >
                      {mk.year}
                    </span>
                    <span className="text-sm font-bold text-white">
                      {mk.term}
                    </span>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold ${
                      matchCount > 0
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-slate-800 text-slate-500"
                    }`}
                  >
                    실시간 {matchCount}건
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  {mk.englishTerm}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  {mk.summary}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Cohort Explorer + Side-by-Side Comparison */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {report.cohorts.map((cohort) => {
              const active = cohort.id === selectedCohortId;
              return (
                <button
                  key={cohort.id}
                  type="button"
                  onClick={() => setSelectedCohortId(cohort.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                    active
                      ? "border-indigo-500 bg-indigo-500/20 text-white"
                      : "border-slate-800 bg-[#10141f] text-slate-300 hover:border-slate-700"
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: cohort.colorHex }}
                  />
                  {cohort.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCompareMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                compareMode
                  ? "border-cyan-500/60 bg-cyan-500/15 text-cyan-200"
                  : "border-slate-800 bg-[#10141f] text-slate-300 hover:border-slate-700"
              }`}
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              {compareMode ? "비교 모드 해제" : "2개 세대 나란히 비교"}
            </button>

            {compareMode && (
              <select
                value={compareCohortId}
                onChange={(e) =>
                  setCompareCohortId(e.target.value as AgeGroupId)
                }
                aria-label="비교 대상 연령대"
                className="rounded-xl border border-slate-700 bg-[#10141f] px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
              >
                {report.cohorts.map((c) => (
                  <option key={c.id} value={c.id}>
                    비교: {c.label} ({c.generationName})
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        <div
          className={
            compareMode ? "grid gap-5 xl:grid-cols-2" : "grid grid-cols-1"
          }
        >
          {renderCohortCard(activeCohort)}
          {compareMode && renderCohortCard(compareCohort, true)}
        </div>
      </section>
    </div>
  );
}
