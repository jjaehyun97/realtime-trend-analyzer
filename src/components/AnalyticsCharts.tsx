"use client";

import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CATEGORY_LABELS } from "@/lib/trendMatcher";
import type {
  AgeGroupId,
  DeepResearchReport,
  TrendCategory,
  TrendsSummary,
} from "@/types/trends";

interface AnalyticsChartsProps {
  report: DeepResearchReport;
  summary: TrendsSummary | null;
}

const PIE_COLORS = [
  "#6366f1",
  "#22d3ee",
  "#f59e0b",
  "#10b981",
  "#ec4899",
  "#f97316",
  "#8b5cf6",
];

export function AnalyticsCharts({ report, summary }: AnalyticsChartsProps) {
  const [radarAgeA, setRadarAgeA] = useState<AgeGroupId>("20s");
  const [radarAgeB, setRadarAgeB] = useState<AgeGroupId>("50s");

  // Chart 1: Live Trend Resonance Distribution by Age Group
  const liveAgeData = report.cohorts.map((c) => ({
    age: c.label,
    avgScore: summary?.cohortDistribution[c.id]?.avgScore ?? 0,
    primaryCount: summary?.cohortDistribution[c.id]?.count ?? 0,
    color: c.colorHex,
  }));

  // Chart 2: Platform Usage Intensity across Age Groups
  const platformData = report.cohorts.map((c) => ({
    age: c.label,
    YouTube: c.platformScores.YouTube,
    Instagram: c.platformScores.Instagram,
    TikTok: c.platformScores.TikTok,
    Naver: c.platformScores.Naver,
    GenAI: c.platformScores.GenAI,
  }));

  // Chart 3: Radar Comparison of Category Interests
  const cohortA = report.cohorts.find((c) => c.id === radarAgeA) ?? report.cohorts[1];
  const cohortB = report.cohorts.find((c) => c.id === radarAgeB) ?? report.cohorts[4];
  const radarData = (Object.keys(CATEGORY_LABELS) as TrendCategory[]).map((cat) => ({
    category: CATEGORY_LABELS[cat],
    [cohortA.label]: cohortA.categoryInterests[cat],
    [cohortB.label]: cohortB.categoryInterests[cat],
  }));

  // Chart 4: Live Category Breakdown
  const categoryPieData = (Object.keys(CATEGORY_LABELS) as TrendCategory[])
    .map((cat) => ({
      name: CATEGORY_LABELS[cat],
      value: summary?.categoryDistribution[cat] ?? 0,
    }))
    .filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Chart 1 */}
        <section className="rounded-2xl border border-slate-800/90 bg-[#10141f] p-5">
          <div className="mb-3">
            <h3 className="text-sm font-bold text-white">
              실시간 피드 연령대별 공명 분포 (Live)
            </h3>
            <p className="text-xs text-slate-400">
              현재 수집된 실시간 이슈들의 세대별 평균 공명도(%)와 1순위 매칭 건수
            </p>
          </div>
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={liveAgeData}
                margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="age" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={11} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0b0e16",
                    border: "1px solid #334155",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                  formatter={(value: unknown, name: unknown) => [
                    name === "avgScore"
                      ? `${Number(value ?? 0)}%`
                      : `${Number(value ?? 0)}건`,
                    name === "avgScore" ? "평균 공명도" : "1순위 매칭 수",
                  ]}
                />
                <Bar dataKey="avgScore" radius={[8, 8, 0, 0]}>
                  {liveAgeData.map((entry) => (
                    <Cell key={entry.age} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Chart 2 */}
        <section className="rounded-2xl border border-slate-800/90 bg-[#10141f] p-5">
          <div className="mb-3">
            <h3 className="text-sm font-bold text-white">
              연령대별 주요 플랫폼·생성형 AI 활용 강도
            </h3>
            <p className="text-xs text-slate-400">
              2026 오픈서베이·나스미디어·KOCCA 리포트 기반 플랫폼 친화 지수
            </p>
          </div>
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={platformData}
                margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="age" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={11} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0b0e16",
                    border: "1px solid #334155",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Bar dataKey="YouTube" fill="#ef4444" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Instagram" fill="#ec4899" radius={[4, 4, 0, 0]} />
                <Bar dataKey="TikTok" fill="#22d3ee" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Naver" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="GenAI" fill="#818cf8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Chart 3 */}
        <section className="rounded-2xl border border-slate-800/90 bg-[#10141f] p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-white">
                연령대별 7대 카테고리 관심 지수 비교
              </h3>
              <p className="text-xs text-slate-400">
                두 세대를 선택해 관심 분야 지형을 오버레이 비교하세요.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs">
              <select
                value={radarAgeA}
                onChange={(e) => setRadarAgeA(e.target.value as AgeGroupId)}
                aria-label="비교 세대 A"
                className="rounded-lg border border-slate-700 bg-[#0b0e16] px-2 py-1 text-white"
              >
                {report.cohorts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
              <span className="text-slate-500">vs</span>
              <select
                value={radarAgeB}
                onChange={(e) => setRadarAgeB(e.target.value as AgeGroupId)}
                aria-label="비교 세대 B"
                className="rounded-lg border border-slate-700 bg-[#0b0e16] px-2 py-1 text-white"
              >
                {report.cohorts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#1e293b" />
                <PolarAngleAxis
                  dataKey="category"
                  tick={{ fill: "#cbd5e1", fontSize: 11 }}
                />
                <Radar
                  name={cohortA.label}
                  dataKey={cohortA.label}
                  stroke={cohortA.colorHex}
                  fill={cohortA.colorHex}
                  fillOpacity={0.3}
                />
                <Radar
                  name={cohortB.label}
                  dataKey={cohortB.label}
                  stroke={cohortB.colorHex}
                  fill={cohortB.colorHex}
                  fillOpacity={0.25}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0b0e16",
                    border: "1px solid #334155",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Chart 4 */}
        <section className="rounded-2xl border border-slate-800/90 bg-[#10141f] p-5">
          <div className="mb-3">
            <h3 className="text-sm font-bold text-white">
              현재 실시간 트렌드 카테고리 구성비
            </h3>
            <p className="text-xs text-slate-400">
              지금 수집된 실시간 이슈들의 7대 주제 분포
            </p>
          </div>

          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryPieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={95}
                  paddingAngle={3}
                >
                  {categoryPieData.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={PIE_COLORS[idx % PIE_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0b0e16",
                    border: "1px solid #334155",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                  formatter={(val: unknown) => [`${Number(val ?? 0)}건`, "이슈 수"]}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Cross-Gen Insights Cards */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#10141f] p-5">
        <h3 className="text-base font-bold text-white">
          세대 교차 핵심 인사이트 (Cross-Generational Bridges)
        </h3>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {report.crossGenInsights.map((ins) => (
            <div
              key={ins.id}
              className="rounded-xl border border-slate-800 bg-[#0b0e16] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-white">{ins.title}</h4>
                <span className="shrink-0 rounded-full border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-0.5 font-mono text-[11px] text-indigo-200">
                  {ins.metricBadge}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                {ins.description}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {ins.cohorts.map((ageId) => {
                  const c = report.cohorts.find((x) => x.id === ageId);
                  return (
                    <span
                      key={ageId}
                      className="rounded-md bg-slate-900 px-2 py-0.5 text-[11px] font-medium"
                      style={{ color: c?.colorHex ?? "#cbd5e1" }}
                    >
                      {c?.label ?? ageId}
                    </span>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
