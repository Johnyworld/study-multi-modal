# 멀티모달 데모

발표 "멀티모달 AI"의 데모 코드입니다. TypeScript, Node.js 20 이상.

```bash
npm install
```

## 1. CLIP 제로샷 분류와 텍스트→이미지 검색 (로컬, API 키 불필요)

```bash
npm run clip
npm run clip -- "a red object" "something about money"
```

- 처음 실행할 때 Hugging Face에서 `Xenova/clip-vit-base-patch32` 모델 파일을 내려받아 캐시합니다.
- 샘플 이미지 4장(`samples/`)은 코드가 직접 그립니다. 본인 이미지를 `images/` 폴더에 넣으면 검색 대상에 함께 들어갑니다.
- 보는 포인트: 이미지 벡터와 문장 벡터가 같은 공간에 있어서, 분류와 검색이 "가장 가까운 벡터 찾기" 하나로 풀립니다. 지난 RAG 스터디의 검색 단계에서 임베딩 모델만 바뀐 구조입니다.

## 2. 에러 스크린샷 → JSON (Claude API)

```bash
export ANTHROPIC_API_KEY=...   # 또는 `ant auth login`
npm run analyze
npm run analyze -- ./images/내-스크린샷.png
```

- 이미지를 먼저, 질문을 뒤에 둡니다.
- 출력 형태를 Zod 스키마로 강제해서 `response.parsed_output`을 바로 코드에서 씁니다.
- 실제 화면을 넣을 때는 회원 이름, 연락처 같은 개인정보가 찍혀 있지 않은지 먼저 확인하세요.

## 3. 해상도별 토큰 비용 측정 (Claude API, 무료)

```bash
npm run tokens
```

- `countTokens` API는 과금되지 않습니다.
- 계산식 `⌈가로/28⌉ × ⌈세로/28⌉`(상한: 긴 변 2,576px, 4,784토큰)과 실제 측정값을 나란히 보여 줍니다.

## 파일

| 파일 | 내용 |
|---|---|
| `src/make-samples.ts` | 샘플 이미지 생성 (SVG → PNG) |
| `src/clip.ts` | 데모 1 |
| `src/analyze.ts` | 데모 2 |
| `src/tokens.ts` | 데모 3 |
