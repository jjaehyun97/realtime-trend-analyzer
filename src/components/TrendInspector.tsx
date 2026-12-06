"use client";

import {
  ArrowUpRight,
  BrainCircuit,
  Layers,
  Newspaper,
  Sparkles,
  X,
} from "lucide-react";
import type {
  AgeCohortProfile,
  EnrichedTrendItem,
  MacroKeyword,
} from "@/types/trends";

interface TrendInspectorProps {
  item: EnrichedTrendItem | null;
  cohorts: AgeCohortProfile[];
  macroKeywords: MacroKeyword[];
  onCloseMobile?: () => void;
  onAskGeminiAboutTrend: (item: EnrichedTrendItem) => void;
}

export function TrendInspector({
  item,
  cohorts,
  macroKeywords,
  onCloseMobile,
  onAskGeminiAboutTrend,
}: TrendInspectorProps) {
  if (!item) {
    return (
      <div className="rounded-2xl border border-slate-800/90 bg-[#10141f] p-6 text-center">
        <BrainCircuit className="mx-auto h-9 w-9 text-slate-600" />
        <p className="mt-3 text-sm font-medium text-slate-300">
          실시간 이슈를 선택하세요
        </p>
        <p className="mt-1 text-xs text-slate-500">
          좌측 피드에서 트렌드를 클릭하면 10대~60대+ 연령대별 공명도와 Gemini Deep
          Research 연결 인사이트를 확인할 수 있습니다.
        </p>
      </div>
    );
  }

  const matchedMacroDetails = macroKeywords.filter((mk) =>
    item.matchedMacroKeywords.includes(mk.term)
  );

  return (
    <aside className="rounded-2xl border border-slate-800/90 bg-[#10141f] p-5 shadow-xl">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-medium text-indigo-300">
            <BrainCircuit className="h-3.5 w-3.5" />
            <span>DEEP RESEARCH 교차 분석 인스펙터</span>
          </div>
          <h2 className="mt-1.5 text-lg font-bold leading-snug text-white">
            {item.title}
          </h2>
          <p className="mt-1 font-mono text-[11px] text-slate-400">
            {item.sourceLabel} · {item.categoryLabel} · {item.trafficLabel}
          </p>
        </div>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="인스펙터 닫기"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Quick Action: Analyze with Live Gemini */}
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onAskGeminiAboutTrend(item)}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Gemini로 이 이슈 심층 분석
        </button>
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-[#0b0e16] px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-slate-500"
        >
          원문
          <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      </div>

      {/* 6-Cohort Resonance Breakdown */}
      <div className="mt-5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          연령대별 공명 지수 (10대–60대+)
        </h3>
        <div className="mt-2.5 space-y-2.5">
          {cohorts.map((cohort) => {
            const score = item.ageScores[cohort.id];
            const isPrimary = cohort.id === item.primaryAgeGroup;
            return (
              <div key={cohort.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: cohort.colorHex }}
                    />
                    <span
                      className={
                        isPrimary ? "font-bold text-white" : "text-slate-300"
                      }
                    >
                      {cohort.label}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {cohort.generationName}
                    </span>
                  </div>
                  <span className="font-mono text-xs font-semibold text-slate-200">
                    {score}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${score}%`,
                      backgroundColor: cohort.colorHex,
                      opacity: isPrimary ? 1 : 0.72,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Linked Deep Research Cohort Insights */}
      <div className="mt-5 space-y-2.5">
        <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
          <Layers className="h-3.5 w-3.5 text-indigo-400" />
          리포트 연결 인사이트 (상위 3개 세대)
        </h3>
        {item.matchedCohortSignals.map((sig) => {
          const profile = cohorts.find((c) => c.id === sig.ageGroup);
          return (
            <div
              key={sig.ageGroup}
              className="rounded-xl border border-slate-800/90 bg-[#0b0e16] p-3 text-xs"
            >
              <div className="flex items-center justify-between">
                <span
                  className="font-semibold"
                  style={{ color: profile?.colorHex ?? "#fff" }}
                >
                  {profile?.label} · {profile?.generationName}
                </span>
                <span className="font-mono text-[11px] text-slate-400">
                  적합도 {sig.score}%
                </span>
              </div>
              <p className="mt-1.5 leading-relaxed text-slate-300">
                {sig.insight}
              </p>
              {sig.matchedTerms.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {sig.matchedTerms.slice(0, 5).map((term) => (
                    <span
                      key={term}
                      className="rounded bg-slate-800/90 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300"
                    >
                      {term}
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Matched 2026-2027 Macro Keywords */}
      {matchedMacroDetails.length > 0 && (
        <div className="mt-5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            연결된 2026–2027 매크로 키워드
          </h3>
          <div className="mt-2 space-y-2">
            {matchedMacroDetails.map((mk) => (
              <div
                key={mk.id}
                className="rounded-xl border border-indigo-500/25 bg-indigo-500/10 p-3 text-xs"
              >
                <div className="flex items-center justify-between font-semibold text-indigo-200">
                  <span>
                    #{mk.term} ({mk.englishTerm})
                  </span>
                  <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 font-mono text-[10px]">
                    {mk.year}
                  </span>
                </div>
                <p className="mt-1 text-slate-300">{mk.summary}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Related Live News */}
      {item.relatedNews.length > 0 && (
        <div className="mt-5">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <Newspaper className="h-3.5 w-3.5" />
            관련 실시간 뉴스
          </h3>
          <ul className="mt-2 space-y-2">
            {item.relatedNews.map((news, idx) => (
              <li key={`${news.url}-${idx}`}>
                <a
                  href={news.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-xl border border-slate-800/80 bg-[#0b0e16] p-2.5 text-xs transition hover:border-slate-600"
                >
                  <div className="line-clamp-2 font-medium text-slate-200">
                    {news.title}
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                    <span>{news.source}</span>
                    <span className="inline-flex items-center gap-0.5 text-indigo-300">
                      읽기 <ArrowUpRight className="h-3 w-3" />
                    </span>
                  </div>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </aside>
  );
}
