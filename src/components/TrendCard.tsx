"use client";

import { ExternalLink, Flame, Sparkles, TrendingUp } from "lucide-react";
import { useState } from "react";
import type { AgeCohortProfile, EnrichedTrendItem } from "@/types/trends";

interface TrendCardProps {
  item: EnrichedTrendItem;
  cohorts: AgeCohortProfile[];
  isSelected: boolean;
  overlayKeywords: string[];
  onSelect: () => void;
}

const SOURCE_BADGE_MAP: Record<
  EnrichedTrendItem["source"],
  { bg: string; text: string; dot: string }
> = {
  "google-trends": {
    bg: "bg-cyan-500/10 border-cyan-500/30",
    text: "text-cyan-300",
    dot: "bg-cyan-400",
  },
  "google-news": {
    bg: "bg-indigo-500/10 border-indigo-500/30",
    text: "text-indigo-300",
    dot: "bg-indigo-400",
  },
  wikipedia: {
    bg: "bg-emerald-500/10 border-emerald-500/30",
    text: "text-emerald-300",
    dot: "bg-emerald-400",
  },
  "hacker-news": {
    bg: "bg-amber-500/10 border-amber-500/30",
    text: "text-amber-300",
    dot: "bg-amber-400",
  },
};

export function TrendCard({
  item,
  cohorts,
  isSelected,
  overlayKeywords,
  onSelect,
}: TrendCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const badge = SOURCE_BADGE_MAP[item.source];

  const primaryCohort = cohorts.find((c) => c.id === item.primaryAgeGroup);
  const secondaryCohort = cohorts.find((c) => c.id === item.secondaryAgeGroup);

  const combinedText =
    `${item.title} ${item.snippet ?? ""} ${item.relatedNews.map((n) => n.title).join(" ")}`.toLowerCase();
  const matchedOverlayKws = overlayKeywords.filter((kw) =>
    combinedText.includes(kw.toLowerCase())
  );

  return (
    <article
      onClick={onSelect}
      className={`group cursor-pointer rounded-2xl border p-4 transition-all ${
        isSelected
          ? "border-indigo-500/70 bg-[#151b2b] shadow-lg shadow-indigo-950/30"
          : "border-slate-800/90 bg-[#10141f] hover:border-slate-700 hover:bg-[#131826]"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {/* Top Metadata Row */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-medium ${badge.bg} ${badge.text}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
              {item.sourceLabel}
            </span>

            <span className="rounded-full border border-slate-800 bg-slate-900/90 px-2 py-0.5 text-slate-300">
              {item.categoryLabel}
            </span>

            <span className="inline-flex items-center gap-1 font-mono text-slate-400">
              <TrendingUp className="h-3 w-3 text-slate-500" />
              {item.trafficLabel}
            </span>

            {matchedOverlayKws.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-fuchsia-500/40 bg-fuchsia-500/15 px-2 py-0.5 font-medium text-fuchsia-300">
                <Sparkles className="h-3 w-3" />
                Live Gemini 매칭
              </span>
            )}
          </div>

          {/* Headline */}
          <h3 className="mt-2.5 text-base font-semibold leading-snug text-slate-100 group-hover:text-white">
            {item.title}
          </h3>

          {item.snippet && (
            <p className="mt-1 line-clamp-1 text-xs text-slate-400">
              {item.snippet}
            </p>
          )}
        </div>

        {/* Thumbnail or Heat Score Pill */}
        <div className="flex shrink-0 flex-col items-end gap-2">
          <div className="inline-flex items-center gap-1 rounded-xl border border-slate-800 bg-[#0b0e16] px-2.5 py-1 font-mono text-xs font-semibold text-amber-300">
            <Flame className="h-3.5 w-3.5 text-orange-400" />
            {item.heatScore}
          </div>
          {item.thumbnail && !imgFailed && (
            <img
              src={item.thumbnail}
              alt={item.title}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-12 w-16 rounded-lg border border-slate-800 object-cover"
            />
          )}
        </div>
      </div>

      {/* Age Resonance Bars + Macro Tags */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/70 pt-3">
        <div className="flex flex-wrap items-center gap-2">
          {primaryCohort && (
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0b0e16] px-2.5 py-1 text-xs">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: primaryCohort.colorHex }}
              />
              <span className="font-semibold text-white">
                1순위 {primaryCohort.label}
              </span>
              <span className="font-mono text-[11px] text-slate-400">
                {item.ageScores[primaryCohort.id]}%
              </span>
            </div>
          )}

          {secondaryCohort && (
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-800/70 bg-[#0b0e16]/70 px-2 py-1 text-[11px] text-slate-300">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: secondaryCohort.colorHex }}
              />
              <span>2순위 {secondaryCohort.label}</span>
              <span className="font-mono text-slate-500">
                {item.ageScores[secondaryCohort.id]}%
              </span>
            </div>
          )}

          {item.matchedMacroKeywords.slice(0, 2).map((macro) => (
            <span
              key={macro}
              className="rounded-md border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-[11px] font-medium text-indigo-300"
            >
              #{macro}
            </span>
          ))}
        </div>

        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 transition hover:text-indigo-300"
        >
          원문 보기
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    </article>
  );
}
