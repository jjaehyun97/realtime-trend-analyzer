import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";
import { GEMINI_DEEP_RESEARCH_REPORT } from "@/data/deepResearchReport";
import type { AgeGroupId } from "@/types/trends";

export const dynamic = "force-dynamic";

function resolveApiKey(request: NextRequest): string | null {
  const headerKey = request.headers.get("x-gemini-api-key")?.trim();
  if (headerKey) return headerKey;
  const envKey = process.env.GEMINI_API_KEY?.trim();
  return envKey || null;
}

function getAgeLabel(ageGroup?: AgeGroupId | "all"): string {
  if (!ageGroup || ageGroup === "all") return "전 연령대(10대~60대+)";
  const found = GEMINI_DEEP_RESEARCH_REPORT.cohorts.find((c) => c.id === ageGroup);
  return found ? `${found.label} (${found.generationName})` : ageGroup;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const interactionId = searchParams.get("interactionId")?.trim();
  const apiKey = resolveApiKey(request);

  if (!interactionId) {
    return NextResponse.json({
      serverKeyConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  }

  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "GEMINI_API_KEY가 설정되어 있지 않습니다. 우측 상단 'Gemini API 연동'에서 키를 입력하거나 서버 환경변수를 설정해 주세요.",
      },
      { status: 400 }
    );
  }

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/interactions/${encodeURIComponent(interactionId)}`,
      {
        headers: {
          "x-goog-api-key": apiKey,
        },
        signal: AbortSignal.timeout(15000),
        cache: "no-store",
      }
    );

    const data = (await res.json()) as {
      id?: string;
      status?: string;
      error?: { message?: string } | string;
      outputs?: Array<{ text?: string }>;
    };

    if (!res.ok) {
      return NextResponse.json(
        {
          error:
            typeof data.error === "string"
              ? data.error
              : data.error?.message || `Interactions API HTTP ${res.status}`,
        },
        { status: res.status }
      );
    }

    const outputs = data.outputs ?? [];
    const reportText = outputs
      .map((o) => o?.text ?? "")
      .filter(Boolean)
      .join("\n\n");

    return NextResponse.json({
      interactionId: data.id ?? interactionId,
      status: data.status ?? "unknown",
      reportText,
      error:
        typeof data.error === "string" ? data.error : data.error?.message ?? null,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: "Gemini Deep Research 상태 조회 중 오류가 발생했습니다.",
        detail: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const apiKey = resolveApiKey(request);
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "Gemini API 키가 필요합니다. 우측 상단 'Gemini API 연동' 버튼에서 API 키를 입력하거나 환경변수 GEMINI_API_KEY를 설정해 주세요.",
      },
      { status: 400 }
    );
  }

  try {
    const body = (await request.json()) as {
      mode?: "fast-grounded" | "deep-research-agent";
      topic?: string;
      ageGroup?: AgeGroupId | "all";
      liveTrendTitles?: string[];
    };

    const mode = body.mode ?? "fast-grounded";
    const targetAge = body.ageGroup ?? "all";
    const ageLabel = getAgeLabel(targetAge);
    const liveList = (body.liveTrendTitles ?? []).slice(0, 14).join(" | ");
    const topic =
      body.topic?.trim() ||
      "현재 대한민국 실시간 급상승 트렌드와 연령대별 최신 유행·관심사 교차 분석";

    if (mode === "deep-research-agent") {
      const prompt = `당신은 대한민국 소비·문화 트렌드 전문 리서처입니다.
다음 주제와 현재 실시간 트렌드 이슈를 바탕으로 ${ageLabel} 중심의 심층 딥리서치 리포트를 한국어 Markdown으로 작성하세요.

[분석 요청 주제]
${topic}

[현재 실시간 트렌드 헤드라인]
${liveList || "실시간 한국 트렌드 전반"}

[리포트 필수 포함 항목]
1. 핵심 요약 (Executive Summary)
2. 연령대별 반응 및 유행 포인트 (10대/20대/30대/40대/50대/60대+ 중 대상 코호트 중심)
3. 플랫폼·소비·콘텐츠 시사점
4. 실시간 트렌드 분석기 태깅용 핵심 키워드 10개 (마지막에 '핵심키워드: 키워드1, 키워드2, ...' 형식으로 나열)`;

      const res = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/interactions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify({
            input: prompt,
            agent: "deep-research-preview-04-2026",
            background: true,
          }),
          signal: AbortSignal.timeout(20000),
        }
      );

      const data = (await res.json()) as {
        id?: string;
        status?: string;
        error?: { message?: string } | string;
      };

      if (!res.ok) {
        return NextResponse.json(
          {
            error:
              typeof data.error === "string"
                ? data.error
                : data.error?.message || `Deep Research Agent 시작 실패 (HTTP ${res.status})`,
          },
          { status: res.status }
        );
      }

      return NextResponse.json({
        mode,
        interactionId: data.id,
        status: data.status ?? "in_progress",
      });
    }

    // Fast Grounded mode using @google/genai + Google Search tool
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `당신은 대한민국 실시간 트렌드 애널리스트입니다. 최신 웹 검색(Google Search)을 활용해 아래 주제와 현재 실시간 트렌드 헤드라인을 교차 분석하고, 반드시 순수 JSON 형식으로만 응답하세요.

[분석 주제]
${topic}

[분석 대상 연령대]
${ageLabel}

[현재 실시간 트렌드 헤드라인]
${liveList || "없음"}

[출력 JSON 스키마 - 마크다운 코드블록 없이 유효한 JSON만 출력]
{
  "title": "리포트 제목",
  "summaryMarkdown": "한국어 마크다운 리포트 (핵심 인사이트, 연령대별 반응, 실행 전략 포함)",
  "extractedKeywords": ["실시간 피드 매칭용 핵심 키워드 6~10개"],
  "ageTakeaways": {
    "10s": "10대 한 줄 인사이트",
    "20s": "20대 한 줄 인사이트",
    "30s": "30대 한 줄 인사이트",
    "40s": "40대 한 줄 인사이트",
    "50s": "50대 한 줄 인사이트",
    "60s": "60대+ 한 줄 인사이트"
  }
}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    const rawText = response.text ?? "";
    const cleaned = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim();

    let parsed: {
      title?: string;
      summaryMarkdown?: string;
      extractedKeywords?: string[];
      ageTakeaways?: Partial<Record<AgeGroupId, string>>;
    } | null = null;

    try {
      const jsonStart = cleaned.indexOf("{");
      const jsonEnd = cleaned.lastIndexOf("}");
      if (jsonStart >= 0 && jsonEnd > jsonStart) {
        parsed = JSON.parse(cleaned.slice(jsonStart, jsonEnd + 1));
      }
    } catch {
      parsed = null;
    }

    return NextResponse.json({
      mode,
      title: parsed?.title || `${topic} — Gemini 실시간 분석`,
      summaryMarkdown: parsed?.summaryMarkdown || rawText,
      extractedKeywords: Array.isArray(parsed?.extractedKeywords)
        ? parsed.extractedKeywords
        : [],
      ageTakeaways: parsed?.ageTakeaways || {},
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: "Gemini API 호출 중 오류가 발생했습니다.",
        detail: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    );
  }
}
