# coupang-lite

쿠팡 사이트에 적용되는 크롬 확장 프로그램입니다.  
현재 기능: 쿠팡 검색 목록(`/np/search`)의 광고 상품과 상품 상세(`/vp/products/*`)의 광고성 추천 리스트에 반투명 광고 오버레이를 표시하고, 상품 상세의 쿠팡체험단 리뷰 오버레이 및 리뷰 조작 가능성 경고 배너를 표시합니다.

## 설치 방법 (개발용)

1. 크롬 주소창에 `chrome://extensions` 입력
2. 우측 상단 `개발자 모드` 활성화
3. `압축해제된 확장 프로그램을 로드합니다` 클릭
4. 이 저장소 루트 폴더를 선택

## 현재 동작

1. 주입 범위는 `https://www.coupang.com/*` 입니다.
2. 검색 광고 반투명 처리는 `/np/search` 경로에서 동작합니다.
3. 검색 목록의 상품 카드에서 `광고` 마커를 탐지하면 반투명 레이어와 `광고` 텍스트를 표시합니다.
4. 상품 상세에서는 `4점 이상 리뷰가 좋은 상품`, `연관 추천 상품`, `고르고 골랐어요`, `함께 비교하면 좋을 상품`, `이런 상품은 어때요?` 추천 리스트에 반투명 레이어와 `광고` 텍스트를 표시합니다.
5. 상품 상세 리뷰 규칙은 `/vp/products/*` 경로에서만 동작합니다.
6. 리뷰 루트 `.sdp-review` 아래 `article` 카드별로 체험단 안내 문구를 탐지합니다.
7. 탐지된 카드에 아래 오버레이를 표시합니다.
   - 메인 문구: `쿠팡체험단 리뷰입니다.`
   - 보조 문구: `클릭하면 리뷰를 볼 수 있습니다.`
8. 오버레이를 클릭하면 해당 카드만 해제됩니다.
9. 리뷰 페이지네이션 등 DOM 변경 시 `MutationObserver`로 다시 스캔합니다.
10. 리뷰 조작 검사는 현재 상품의 낮은 평점순 리뷰 후보 10개를 조회합니다.
11. 후보 리뷰 작성자별 프로필 리뷰는 첫 페이지 15개만 조회하고, `totalPages`의 추가 페이지는 요청하지 않습니다.
12. 후보 작성자들이 현재 상품 외 공통으로 리뷰한 상품이 3개 이상이면 조작 가능성 경고 배너를 표시합니다.

## 파일 구조

- `manifest.json`: MV3 매니페스트
- `content/constants.js`: 상수/선택자/문구/속성 키
- `content/dom-utils.js`: 텍스트 정규화, 체험단 판별, 오버레이 적용, 루트 관찰 유틸
- `content/review-manipulation-logic.js`: 리뷰 조작 의심 요약 계산 및 요청 쿼리 생성
- `content/rules/product-search-ad-rule.js`: 검색 목록 광고 상품과 상품 상세 추천 광고 리스트 반투명 처리 규칙 구현 (`id/match/start/stop`)
- `content/rules/product-review-experience-rule.js`: 상품 상세 리뷰 규칙 구현 (`id/match/start/stop`)
- `content/rules/product-review-manipulation-rule.js`: 상품 상세 리뷰 조작 의심 경고 규칙 구현 (`id/match/start/stop`)
- `content/index.js`: 룰 등록/실행 레지스트리

## 규칙 확장 방법

1. `content/rules/`에 새 규칙 파일을 추가합니다.
2. 새 규칙 객체는 아래 계약을 따라야 합니다.
   - `id: string`
   - `match(url: URL): boolean`
   - `start(): void`
   - `stop(): void`
3. `manifest.json`의 `content_scripts.js` 배열에 새 규칙 파일을 로드 순서에 맞게 추가합니다.
4. `content/index.js`의 `registerRules([...])`에 새 규칙을 등록합니다.
