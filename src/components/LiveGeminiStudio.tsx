"use client";

import {
  CheckCircle2,
  Download,
  FileText,
  KeyRound,
  Loader2,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";
import type {
  AgeGroupId,
  CustomGeminiOverlay,
  DeepResearchReport,
  EnrichedTrendItem,
} from "@/types/trends";

interface LiveGeminiStudioProps {
  report: DeepResearchReport;
  markdown: string;
  liveItems: EnrichedTrendItem[];
  apiKey: string;
  serverKeyConfigured: boolean;
  prefilledTopic: string;
  overlays: CustomGeminiOverlay[];
  onAddOverlay: (overlay: CustomGeminiOverlay) => void;
  onRemoveOverlay: (id: string) => void;
  onOpenApiKeyModal: () => void;
}

const PRESET_PROMPTS = [
  "현재 실시간 급상승 트렌드를 기준으로 10대·20대·30대 마케팅 및 콘텐츠 기획 기회를 분석해줘",
  "40대 엑스틴과 5060 액티브 시니어의 최신 소비·건강·여가 트렌드를 현재 실시간 뉴스와 연결해줘",
  "2026년 12월 기준 한국 1020 세대 밈·푸드·뷰티 유행과 지금 뜨는 키워드의 연관성을 리서치해줘",
];

function extractKeywordsFromMarkdown(text: string): string[] {
  const lineMatch = text.match(/핵심키워드\s*[:：]\s*(.+)/i);
  if (lineMatch && lineMatch[1]) {
    return lineMatch[1]
      .split(/[,，|·]/)
      .map((s) => s.replace(/[\[\]#*`]/g, "").trim())
      .filter((s) => s.length >= 2 && s.length <= 24)
      .slice(0, 10);
  }
  const boldMatches = Array.from(text.matchAll(/\*\*([가-힣a-zA-Z0-9\s]{2,18})\*\*/g))
    .map((m) => m[1].trim())
    .filter((w) => !w.includes("요약") && !w.includes("리포트"));
  return Array.from(new Set(boldMatches)).slice(0, 8);
}

export function LiveGeminiStudio({
  report,
  markdown,
  liveItems,
  apiKey,
  serverKeyConfigured,
  prefilledTopic,
  overlays,
  onAddOverlay,
  onRemoveOverlay,
  onOpenApiKeyModal,
}: LiveGeminiStudioProps) {
  const [mode, setMode] = useState<"fast-grounded" | "deep-research-agent">(
    "fast-grounded"
  );
  const [ageGroup, setAgeGroup] = useState<AgeGroupId | "all">("all");
  const [topic, setTopic] = useState(
    prefilledTopic ||
      "현재 실시간 급상승 이슈와 대한민국 연령대별(10대~60대+) 소비·관심사 교차 심층 분석"
  );
  const [loading, setLoading] = useState(false);
  const [pollStatus, setPollStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (prefilledTopic) {
      setTopic(prefilledTopic);
    }
  }, [prefilledTopic]);

  const hasAnyKey = Boolean(apiKey || serverKeyConfigured);

  const runLiveAnalysis = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setPollStatus(null);
    setLoading(true);

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (apiKey) headers["x-gemini-api-key"] = apiKey;

      const res = await fetch("/api/deep-research", {
        method: "POST",
        headers,
        body: JSON.stringify({
          mode,
          topic,
          ageGroup,
          liveTrendTitles: liveItems.slice(0, 15).map((i) => i.title),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gemini 요청 실패");
      }

      if (mode === "fast-grounded") {
        const newOverlay: CustomGeminiOverlay = {
          id: `gem-${Date.now()}`,
          title: data.title || topic,
          mode: "fast-grounded",
          createdAt: new Date().toLocaleTimeString("ko-KR"),
          targetAgeGroup: ageGroup,
          summaryMarkdown: data.summaryMarkdown || "",
          extractedKeywords: data.extractedKeywords || [],
          ageTakeaways: data.ageTakeaways || {},
        };
        onAddOverlay(newOverlay);
        setLoading(false);
        return;
      }

      // Async polling for Deep Research Agent Interactions API
      const interactionId = data.interactionId as string;
      if (!interactionId) {
        throw new Error("interactionId를 받지 못했습니다.");
      }

      setPollStatus(`Deep Research Agent 실행 중 (ID: ${interactionId.slice(0, 12)}...)`);

      for (let attempt = 0; attempt < 36; attempt++) {
        await new Promise((r) => setTimeout(r, 5000));
        const pollHeaders: Record<string, string> = {};
        if (apiKey) pollHeaders["x-gemini-api-key"] = apiKey;

        const pollRes = await fetch(
          `/api/deep-research?interactionId=${encodeURIComponent(interactionId)}`,
          { headers: pollHeaders }
        );
        const pollData = await pollRes.json();
        if (!pollRes.ok) {
          throw new Error(pollData.error || "상태 조회 실패");
        }

        setPollStatus(
          `Deep Research 진행 상태: ${pollData.status} (${(attempt + 1) * 5}초 경과)`
        );

        if (pollData.status === "completed") {
          const text = pollData.reportText || "";
          const newOverlay: CustomGeminiOverlay = {
            id: `dr-${Date.now()}`,
            title: `${topic} (Gemini Deep Research Agent)`,
            mode: "deep-research-agent",
            createdAt: new Date().toLocaleTimeString("ko-KR"),
            targetAgeGroup: ageGroup,
            summaryMarkdown: text,
            extractedKeywords: extractKeywordsFromMarkdown(text),
            ageTakeaways: {},
          };
          onAddOverlay(newOverlay);
          setPollStatus(null);
          setLoading(false);
          return;
        }

        if (pollData.status === "failed" || pollData.status === "cancelled") {
          throw new Error(pollData.error || `작업 종료: ${pollData.status}`);
        }
      }

      throw new Error("Deep Research Agent 대기 시간이 초과되었습니다.");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setLoading(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Full Deep Research Report Markdown + Downloads */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#10141f] p-5 lg:col-span-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-white">
              <FileText className="h-4 w-4 text-indigo-400" />
              연결된 Gemini Deep Research 원문 리포트
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              reports/gemini-deep-research-age-trends-2026.md ({report.metadata.generatedAt})
            </p>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="/reports/gemini-deep-research-age-trends-2026.md"
              download="gemini-deep-research-age-trends-2026.md"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0b0e16] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-indigo-500"
            >
              <Download className="h-3.5 w-3.5" />
              MD
            </a>
            <a
              href="/reports/gemini-deep-research-age-trends-2026.json"
              download="gemini-deep-research-age-trends-2026.json"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0b0e16] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-indigo-500"
            >
              <Download className="h-3.5 w-3.5" />
              JSON
            </a>
          </div>
        </div>

        <pre className="mt-4 max-h-[680px] overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-800/80 bg-[#090b10] p-4 font-sans text-xs leading-relaxed text-slate-300">
          {markdown}
        </pre>
      </section>

      {/* Right: Live Gemini Deep Research Studio */}
      <section className="space-y-5 lg:col-span-6">
        <div className="rounded-2xl border border-indigo-500/30 bg-[#10141f] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-white">
                <Sparkles className="h-4 w-4 text-cyan-400" />
                Live Gemini 추가 딥리서치 실행기
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                추가 리서치를 실행하면 추출된 키워드가 실시간 피드에 자동 태깅되어
                연결됩니다.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenApiKeyModal}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                hasAnyKey
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                  : "border-amber-500/40 bg-amber-500/10 text-amber-200"
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" />
              {hasAnyKey ? "Gemini 키 연결됨" : "API 키 입력"}
            </button>
          </div>

          <form onSubmit={runLiveAnalysis} className="mt-4 space-y-3.5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-400">
                  리서치 모드
                </label>
                <select
                  value={mode}
                  onChange={(e) =>
                    setMode(
                      e.target.value as "fast-grounded" | "deep-research-agent"
                    )
                  }
                  className="w-full rounded-xl border border-slate-700 bg-[#090b10] px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                >
                  <option value="fast-grounded">
                    실시간 웹 그라운딩 (Gemini 2.5 Flash · 빠름)
                  </option>
                  <option value="deep-research-agent">
                    Gemini Deep Research Agent (비동기 심층 리서치)
                  </option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-400">
                  집중 분석 연령대
                </label>
                <select
                  value={ageGroup}
                  onChange={(e) =>
                    setAgeGroup(e.target.value as AgeGroupId | "all")
                  }
                  className="w-full rounded-xl border border-slate-700 bg-[#090b10] px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                >
                  <option value="all">전 연령대 (10대~60대+)</option>
                  {report.cohorts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label} ({c.generationName})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-400">
                리서치 주제 / 프롬프트
              </label>
              <textarea
                rows={3}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-[#090b10] p-3 text-xs leading-relaxed text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
                placeholder="예: 현재 실시간 1위 이슈가 20대와 40대 소비 패턴에 미치는 영향 분석"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {PRESET_PROMPTS.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setTopic(preset)}
                  className="rounded-lg border border-slate-800 bg-[#0b0e16] px-2.5 py-1 text-[11px] text-slate-400 transition hover:border-indigo-500/40 hover:text-indigo-200"
                >
                  추천 #{idx + 1}
                </button>
              ))}
            </div>

            {error && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
                {error}
              </div>
            )}

            {pollStatus && (
              <div className="flex items-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/10 p-3 text-xs text-cyan-200">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{pollStatus}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Gemini 분석 실행 중...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  실시간 트렌드 × Gemini 리서치 실행 &amp; 분석기 연결
                </>
              )}
            </button>
          </form>
        </div>

        {/* Connected Live Gemini Reports */}
        <div className="rounded-2xl border border-slate-800/90 bg-[#10141f] p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">
              분석기에 연결된 Live Gemini 추가 리포트 ({overlays.length}건)
            </h3>
          </div>

          {overlays.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500">
              아직 추가 실행한 Live Gemini 리포트가 없습니다. 기본 2026년 12월
              Deep Research 리포트가 이미 모든 실시간 이슈와 연결되어 작동 중이며,
              API 키를 입력하면 언제든 추가 리포트를 생성해 오버레이할 수
              있습니다.
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              {overlays.map((ov) => (
                <div
                  key={ov.id}
                  className="rounded-xl border border-fuchsia-500/30 bg-[#0b0e16] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>분석기에 실시간 연결됨 · {ov.createdAt}</span>
                      </div>
                      <h4 className="mt-1 text-sm font-bold text-white">
                        {ov.title}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveOverlay(ov.id)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-800 hover:text-rose-300"
                      aria-label="리포트 제거"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {ov.extractedKeywords.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {ov.extractedKeywords.map((kw) => (
                        <span
                          key={kw}
                          className="rounded-md border border-fuchsia-500/30 bg-fuchsia-500/15 px-2 py-0.5 text-[11px] text-fuchsia-200"
                        >
                          #{kw}
                        </span>
                      ))}
                    </div>
                  )}

                  <pre className="mt-3 max-h-60 overflow-y-auto whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-300">
                    {ov.summaryMarkdown}
                  </pre>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
