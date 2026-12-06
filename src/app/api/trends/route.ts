import { NextRequest, NextResponse } from "next/server";
import { GEMINI_DEEP_RESEARCH_REPORT } from "@/data/deepResearchReport";
import { fetchLiveTrends } from "@/lib/feedFetcher";
import { enrichTrendsWithDeepResearch } from "@/lib/trendMatcher";
import type { GeoCode, TrendsApiResponse } from "@/types/trends";

export const dynamic = "force-dynamic";

function parseGeo(raw: string | null): GeoCode {
  const upper = (raw ?? "KR").toUpperCase();
  if (upper === "US" || upper === "JP" || upper === "KR") return upper;
  return "KR";
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const geo = parseGeo(searchParams.get("geo"));
    const forceRefresh = searchParams.get("refresh") === "1";

    const live = await fetchLiveTrends(geo, forceRefresh);
    const { items, summary } = enrichTrendsWithDeepResearch(
      live.items,
      GEMINI_DEEP_RESEARCH_REPORT
    );

    const payload: TrendsApiResponse = {
      geo,
      fetchedAt: live.fetchedAt,
      cached: live.cached,
      sourceHealth: live.sourceHealth,
      summary,
      items,
    };

    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: "실시간 트렌드 피드 수집 중 오류가 발생했습니다.",
        detail: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    );
  }
}
