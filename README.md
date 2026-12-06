# PULSE KR — 실시간 트렌드 분석기 × Gemini Deep Research

실시간 검색·뉴스·위키·테크 트렌드 피드를 **Gemini Deep Research 연령대별(10대~60대+) 심층 리포트**와 실시간 교차 매칭해 시각화하는 Next.js 인텔리전스 대시보드입니다.

## 주요 기능

1. **멀티 소스 실시간 트렌드 수집 (`/api/trends`)**
   - **Google Trends RSS** (`KR` / `US` / `JP`)
   - **Google News RSS** (종합 · AI/테크 · 경제 · 연예 · 스포츠 · 건강 토픽별 균형 수집)
   - **Wikimedia Top Pageviews API** (`ko.wikipedia` / `en.wikipedia` / `ja.wikipedia`)
   - **Hacker News Top Stories API** (글로벌 테크·AI 개발자 펄스)
2. **Gemini Deep Research 연령대별 리포트 연결 (`reports/gemini-deep-research-age-trends-2026.md`)**
   - 2026년 12월 기준 대한민국 10대(알파세대)~60대+(디지털 시니어) 6개 코호트의 최신 유행, 밈, 플랫폼 이용 패턴, 소비 문법, AI 활용 특성 수록
   - 《트렌드 코리아 2026(HORSE POWER)》 & 《트렌드 코리아 2027(ALPHA SHEEP)》 12대 매크로 키워드 태깅 및 6개 세대 공명도 자동 스코어링
3. **4개 인터랙티브 대시보드 뷰**
   - **실시간 트렌드 × 연령대 분석**: 세대 필터, 스포트라이트 배너, 검색/소스/카테고리 필터, 스티키 인스펙터
   - **제미나이 딥리서치 리포트**: 2026–2027 매크로 키워드 실시간 카운트, 2개 세대 나란히 비교 모드, 세대별 실시간 TOP 5 연결 이슈
   - **교차 인사이트 & 시각화**: Recharts 기반 실시간 연령대 분포, 플랫폼·AI 강도, 7대 카테고리 레이더 비교
   - **원문 리포트 & Live Gemini 스튜디오**: 원문 MD/JSON 다운로드 + `Gemini 2.5 Flash (Google Search Grounding)` 및 `Gemini Deep Research Agent (Interactions API)` 추가 실행 및 분석기 오버레이 연결

## 로컬 실행 방법

```bash
npm install
npm run dev
```

선택 사항으로 `.env.local`에 `GEMINI_API_KEY`를 설정하거나, 웹 UI 우측 상단의 **`Gemini API 연동`** 버튼을 통해 브라우저 세션 키를 입력하면 Live Gemini 스튜디오에서 추가 심층 리서치를 즉시 실행할 수 있습니다. (키 없이도 기본 내장된 2026년 12월 Deep Research 리포트 + 실시간 피드는 100% 작동합니다.)

## Vercel 배포 안내

Vercel에 저장소를 Import하면 별도 설정 없이 즉시 배포되며, 서버 측 Live Gemini 실행을 기본 활성화하려면 Vercel Project Settings → Environment Variables에 `GEMINI_API_KEY`를 추가하세요.
