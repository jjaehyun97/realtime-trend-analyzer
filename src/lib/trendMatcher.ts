import type {
  AgeGroupId,
  CohortSignal,
  DeepResearchReport,
  EnrichedTrendItem,
  RawTrendItem,
  TrendCategory,
  TrendsSummary,
} from "@/types/trends";

export const AGE_GROUP_ORDER: AgeGroupId[] = [
  "10s",
  "20s",
  "30s",
  "40s",
  "50s",
  "60s",
];

export const CATEGORY_LABELS: Record<TrendCategory, string> = {
  tech: "AI · 테크",
  economy: "경제 · 재테크",
  entertainment: "연예 · 밈 · 문화",
  sports: "스포츠 · 직관",
  health: "건강 · 웰니스",
  lifestyle: "라이프 · F&B · 뷰티",
  society: "사회 · 시사 · 정책",
};

const CATEGORY_LEXICON: Record<TrendCategory, string[]> = {
  tech: [
    "ai", "인공지능", "제미나이", "gemini", "챗gpt", "chatgpt", "클로드", "claude", "오픈ai", "openai",
    "구글", "애플", "삼성", "갤럭시", "아이폰", "반도체", "엔비디아", "nvidia", "테슬라", "로봇", "자율주행",
    "앱", "소프트웨어", "개발", "코딩", "llm", "gpu", "유튜브", "틱톡", "인스타", "로블록스", "게임",
    "github", "software", "cloud", "model", "chip", "robot", "tech", "google", "meta", "microsoft",
  ],
  economy: [
    "주식", "코스피", "코스닥", "나스닥", "환율", "달러", "금리", "한국은행", "연준", "물가", "인플레이션",
    "부동산", "아파트", "전세", "청약", "연금", "퇴직", "세금", "연말정산", "비트코인", "코인", "가상자산",
    "etf", "배당", "투자", "경제", "수출", "관세", "매출", "실적", "상장", "ipo", "창업", "부업", "취업",
    "stock", "market", "economy", "inflation", "fed", "crypto", "bitcoin", "bank", "price", "tariffs",
  ],
  entertainment: [
    "드라마", "영화", "예능", "넷플릭스", "티빙", "디즈니", "아이돌", "케이팝", "kpop", "가수", "배우",
    "콘서트", "투어", "트로트", "임영웅", "뉴진스", "에스파", "아이브", "방탄", "bts", "블랙핑크", "방송",
    "mbc", "kbs", "sbs", "jtbc", "tvn", "유튜버", "인방", "웹툰", "애니", "뮤지컬", "시상식", "컴백",
    "meme", "viral", "netflix", "music", "movie", "actor", "idol", "concert", "drama", "show",
  ],
  sports: [
    "야구", "kbo", "메이저리그", "mlb", "축구", "k리그", "손흥민", "이강인", "김민재", "epl", "챔피언스리그",
    "농구", "kbl", "nba", "배구", "골프", "파크골프", "테니스", "올림픽", "월드컵", "아시안게임", "마라톤",
    "류현진", "이정후", "김도영", "오타니", "메츠", "양키스", "다저스", "e스포츠", "롤", "lck", "페이커", "t1",
    "baseball", "soccer", "football", "nba", "golf", "sports", "league", "match", "win", "mets",
  ],
  health: [
    "건강", "병원", "의료", "의사", "수면", "혈당", "당뇨", "혈압", "다이어트", "비만", "위고비", "영양제",
    "건기식", "비타민", "홍삼", "암", "치매", "감기", "독감", "바이러스", "백신", "피부", "탈모", "안티에이징",
    "웰니스", "스킨케어", "정신건강", "우울", "스트레스", "요양", "실버타운", "장수", "노화", "진료",
    "health", "medical", "sleep", "cancer", "diabetes", "diet", "wellness", "hospital", "doctor",
  ],
  lifestyle: [
    "맛집", "카페", "디저트", "빵", "케이크", "쿠키", "두바이", "모찌", "떡", "마라탕", "커피", "편의점",
    "다이소", "올리브영", "무신사", "쿠팡", "컬리", "당근", "패션", "뷰티", "화장품", "향수", "인테리어",
    "여행", "항공", "호텔", "숙소", "료칸", "온천", "캠핑", "팝업", "백화점", "세일", "신상", "레시피",
    "food", "travel", "hotel", "fashion", "beauty", "coffee", "restaurant", "shopping", "lifestyle",
  ],
  society: [
    "대통령", "국회", "정부", "정치", "선거", "법원", "검찰", "경찰", "사건", "사고", "화재", "날씨",
    "태풍", "폭설", "한파", "미세먼지", "지진", "교육", "수능", "대학", "교통", "지하철", "파업", "노조",
    "복지", "저출산", "고령화", "외교", "미국", "중국", "일본", "북한", "전쟁", "역사", "인물", "문화방송",
    "politics", "government", "election", "court", "police", "climate", "weather", "war", "law", "history",
  ],
};

function buildCombinedText(item: RawTrendItem): string {
  const parts = [
    item.title,
    item.snippet ?? "",
    ...item.relatedNews.map((n) => n.title),
  ];
  return parts.join(" ").toLowerCase();
}

export function classifyCategory(item: RawTrendItem): TrendCategory {
  if (item.categoryHint) return item.categoryHint;
  const text = buildCombinedText(item);

  let bestCat: TrendCategory = "society";
  let bestHits = 0;

  (Object.keys(CATEGORY_LEXICON) as TrendCategory[]).forEach((cat) => {
    let hits = 0;
    for (const kw of CATEGORY_LEXICON[cat]) {
      if (text.includes(kw.toLowerCase())) hits++;
    }
    if (hits > bestHits) {
      bestHits = hits;
      bestCat = cat;
    }
  });

  if (bestHits === 0) {
    if (item.source === "hacker-news") return "tech";
    if (item.source === "wikipedia") return "society";
    return "lifestyle";
  }

  return bestCat;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(n)));
}

function buildCohortInsight(
  cohortLabel: string,
  matchedTerms: string[],
  macroMatches: string[],
  category: TrendCategory,
  report: DeepResearchReport,
  ageGroup: AgeGroupId
): string {
  const profile = report.cohorts.find((c) => c.id === ageGroup);
  if (!profile) return "";

  if (matchedTerms.length > 0) {
    const termsPreview = matchedTerms.slice(0, 3).map((t) => `'${t}'`).join(", ");
    const macroHint =
      macroMatches.length > 0 ? ` (${macroMatches[0]} 키워드와 직결)` : "";
    return `${cohortLabel} 핵심 관심 키워드 ${termsPreview}와 직접 맞물리는 이슈입니다${macroHint}. ${profile.tagline}.`;
  }

  return `${CATEGORY_LABELS[category]} 분야 관심도가 반영된 이슈로, ${cohortLabel}의 주력 채널(${profile.topPlatforms[0]?.name ?? "유튜브"})을 중심으로 확산되는 흐름과 연결됩니다.`;
}

export function enrichTrendsWithDeepResearch(
  rawItems: RawTrendItem[],
  report: DeepResearchReport
): {
  items: EnrichedTrendItem[];
  summary: TrendsSummary;
} {
  const enriched: EnrichedTrendItem[] = rawItems.map((item) => {
    const category = classifyCategory(item);
    const text = buildCombinedText(item);

    // Match macro keywords from Gemini Deep Research 2026-2027 report
    const matchedMacros = report.macroKeywords.filter((mk) =>
      mk.matchKeywords.some((kw) => text.includes(kw.toLowerCase()))
    );
    const matchedMacroTerms = matchedMacros.map((m) => m.term);

    const ageScores = {} as Record<AgeGroupId, number>;
    const matchedByCohort = {} as Record<AgeGroupId, string[]>;

    for (const cohort of report.cohorts) {
      const catBase = cohort.categoryInterests[category] ?? 50;
      let score = catBase * 0.56;

      // Source demographic prior
      if (item.source === "hacker-news") {
        if (cohort.id === "20s" || cohort.id === "30s") score += 16;
        else if (cohort.id === "40s") score += 7;
        else if (cohort.id === "10s") score += 4;
        else score -= 8;
      } else if (item.source === "wikipedia") {
        if (cohort.id === "30s" || cohort.id === "40s" || cohort.id === "50s") score += 6;
        else score += 3;
      } else if (item.source === "google-trends") {
        if (cohort.id === "10s" || cohort.id === "20s" || cohort.id === "30s") score += 7;
        else score += 4;
      } else {
        // google-news
        if (cohort.id === "40s" || cohort.id === "50s" || cohort.id === "60s") score += 6;
      }

      // Direct lexical match against cohort Deep Research keywords
      const hits: string[] = [];
      for (const kw of cohort.matchKeywords) {
        if (text.includes(kw.toLowerCase())) {
          hits.push(kw);
        }
      }
      matchedByCohort[cohort.id] = Array.from(new Set(hits));
      score += Math.min(34, hits.length * 14);

      // Macro keyword target age boost
      for (const mk of matchedMacros) {
        if (mk.targetAges.includes(cohort.id)) {
          score += 9;
        }
      }

      ageScores[cohort.id] = clamp(score, 15, 98);
    }

    const sortedCohorts = [...AGE_GROUP_ORDER].sort(
      (a, b) => ageScores[b] - ageScores[a]
    );
    const primaryAgeGroup = sortedCohorts[0];
    const secondaryAgeGroup = sortedCohorts[1];

    const matchedCohortSignals: CohortSignal[] = sortedCohorts
      .slice(0, 3)
      .map((ageId) => {
        const profile = report.cohorts.find((c) => c.id === ageId);
        return {
          ageGroup: ageId,
          score: ageScores[ageId],
          matchedTerms: matchedByCohort[ageId],
          insight: buildCohortInsight(
            profile?.label ?? ageId,
            matchedByCohort[ageId],
            matchedMacroTerms,
            category,
            report,
            ageId
          ),
        };
      });

    // Normalized heatScore 35..99
    const logTraffic = Math.log10(Math.max(100, item.trafficValue));
    const macroBonus = Math.min(12, matchedMacroTerms.length * 5);
    const hitBonus = Math.min(10, matchedByCohort[primaryAgeGroup].length * 4);
    const heatScore = clamp(34 + logTraffic * 10 + macroBonus + hitBonus, 35, 99);

    return {
      ...item,
      category,
      categoryLabel: CATEGORY_LABELS[category],
      ageScores,
      primaryAgeGroup,
      secondaryAgeGroup,
      matchedMacroKeywords: matchedMacroTerms,
      matchedCohortSignals,
      heatScore,
    };
  });

  // Compute summary metrics
  const cohortDistribution = {} as TrendsSummary["cohortDistribution"];
  for (const age of AGE_GROUP_ORDER) {
    const primaryItems = enriched.filter((i) => i.primaryAgeGroup === age);
    const avgScore =
      enriched.length > 0
        ? Math.round(
            enriched.reduce((acc, i) => acc + i.ageScores[age], 0) / enriched.length
          )
        : 0;
    const topItem = [...enriched].sort(
      (a, b) => b.ageScores[age] - a.ageScores[age]
    )[0];
    cohortDistribution[age] = {
      count: primaryItems.length,
      avgScore,
      topHeadline: topItem?.title,
    };
  }

  const topAgeGroup = [...AGE_GROUP_ORDER].sort(
    (a, b) =>
      cohortDistribution[b].count * 10 +
      cohortDistribution[b].avgScore -
      (cohortDistribution[a].count * 10 + cohortDistribution[a].avgScore)
  )[0];

  const categoryDistribution: Record<TrendCategory, number> = {
    tech: 0,
    economy: 0,
    entertainment: 0,
    sports: 0,
    health: 0,
    lifestyle: 0,
    society: 0,
  };
  for (const item of enriched) {
    categoryDistribution[item.category]++;
  }

  const macroCounts = new Map<string, { count: number; year: "2026" | "2027" }>();
  for (const mk of report.macroKeywords) {
    macroCounts.set(mk.term, { count: 0, year: mk.year });
  }
  for (const item of enriched) {
    for (const term of item.matchedMacroKeywords) {
      const prev = macroCounts.get(term);
      if (prev) prev.count++;
    }
  }
  const topMacroMatches = Array.from(macroCounts.entries())
    .map(([term, v]) => ({ term, count: v.count, year: v.year }))
    .sort((a, b) => b.count - a.count);

  const kwCount = new Map<string, number>();
  for (const item of enriched) {
    for (const sig of item.matchedCohortSignals) {
      for (const t of sig.matchedTerms) {
        kwCount.set(t, (kwCount.get(t) ?? 0) + 1);
      }
    }
  }
  const trendingKeywords = Array.from(kwCount.entries())
    .map(([keyword, count]) => ({ keyword, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 14);

  return {
    items: enriched,
    summary: {
      totalItems: enriched.length,
      topAgeGroup,
      cohortDistribution,
      categoryDistribution,
      topMacroMatches,
      trendingKeywords,
    },
  };
}
