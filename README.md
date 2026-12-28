# 라르크앙씨엘 (L'Arc-en-Ciel) — 포트폴리오 홈페이지 (시안)

서울 강남 청담동 향기 공방 **라르크앙씨엘**의 상용급 포트폴리오 홈페이지 정적 시안입니다. 빌드 과정이 없는 순수 정적 사이트(HTML/CSS/JS 일체형)입니다.

## 구성
- `index.html` — 완성 페이지 본문(스타일·스크립트·JSON-LD 인라인 포함)
- `photos/` — 공식 이미지 61개 (2.3MB)
  - `hero-*.webp` 4종, `one-day-*.webp` 2종, `gift-*.webp` 3종
  - `events/event-XX.webp` 12종 (실제 출강 아카이브)
  - `logos/*.webp` 37종 (파트너·협력 기관 로고 — 페이지에는 24종 노출)
  - `brand/` (심볼·워드마크·파비콘)
- `vercel.json` — 보안 헤더(CSP·X-Frame-Options·nosniff·Referrer-Policy·Permissions-Policy·HSTS)와 캐시 설정
- `.gitignore` — 검수/원본 산출물 제외

## 보안 설정 요약
- 비밀번호·API 키·개인정보 없음 (순수 정적 페이지, 서버 함수 없음)
- CSP: `default-src 'self'` 기준, Google Fonts(`fonts.googleapis.com` 스타일, `fonts.gstatic.com` 폰트)만 허용
- `X-Frame-Options: DENY`, `frame-ancestors 'none'` — 외부 사이트의 iframe 삽입 차단
- `/photos/` 30일 immutable 캐시, `index.html`은 매 요청 재검증

## Vercel 배포
1. 이 저장소를 Vercel에 Import 합니다 (Framework Preset: **Other**).
2. 별도 빌드 명령·환경변수 없이 **Deploy** 하면 바로 배포됩니다.
3. 이후 `index.html`을 수정해 `main` 브랜치에 push하면 자동 재배포됩니다.

## 메모
- 현재 페이지의 `og:image`·JSON-LD `url`은 공식 사이트 `https://larcenciel.kr` 기준 값입니다. 별도 도메인을 연결하기 전까지는 데모 주소(`*.vercel.app`)로 열립니다.
- 검색엔진에 공식 사이트로 오인되지 않게 하려면 `<meta name="robots" content="noindex, nofollow">` 추가를 검토할 수 있습니다(현재는 원본 유지).
- 글꼴은 Google Fonts `Cormorant Garamond`·`Noto Serif KR`·`Noto Sans KR`를 불러오며, 오프라인에서는 시스템 폰트로 대체됩니다.
