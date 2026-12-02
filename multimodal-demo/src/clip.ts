// 데모 1: CLIP으로 제로샷 분류와 텍스트→이미지 검색
// - 로컬에서 실행합니다. API 키가 필요 없습니다.
// - 처음 실행할 때 Hugging Face에서 CLIP 모델 파일(약 150MB)을 내려받아 캐시합니다.
import fs from "node:fs";
import path from "node:path";
import {
  AutoProcessor,
  AutoTokenizer,
  CLIPTextModelWithProjection,
  CLIPVisionModelWithProjection,
  RawImage,
} from "@huggingface/transformers";
import { makeSamples } from "./make-samples.js";

const MODEL = "Xenova/clip-vit-base-patch32"; // ViT-B/32: 224×224 이미지를 32×32 패치 49개로 자릅니다

// ── 1. 이미지 준비: 샘플 + images/ 폴더에 넣은 본인 이미지 ─────────────
const imagePaths = [...(await makeSamples())];
if (fs.existsSync("./images")) {
  for (const f of fs.readdirSync("./images")) {
    if (/\.(png|jpe?g|webp)$/i.test(f)) imagePaths.push(path.join("./images", f));
  }
}

// ── 2. 모델 불러오기: 이미지 인코더와 텍스트 인코더가 따로 있습니다 ──────
console.log(`CLIP 모델을 불러오는 중입니다 (${MODEL})...`);
const tokenizer = await AutoTokenizer.from_pretrained(MODEL);
const processor = await AutoProcessor.from_pretrained(MODEL);
const textModel = await CLIPTextModelWithProjection.from_pretrained(MODEL, { dtype: "fp32" });
const visionModel = await CLIPVisionModelWithProjection.from_pretrained(MODEL, { dtype: "fp32" });

const normalize = (v: number[]) => {
  const n = Math.hypot(...v);
  return v.map((x) => x / n);
};
const cosine = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0);

async function embedImages(paths: string[]): Promise<number[][]> {
  const out: number[][] = [];
  for (const p of paths) {
    const image = await RawImage.read(p);
    const inputs = await processor(image); // 224×224로 맞추고 정규화
    const { image_embeds } = await visionModel(inputs);
    out.push(normalize((image_embeds.tolist() as number[][])[0]));
  }
  return out;
}

async function embedTexts(texts: string[]): Promise<number[][]> {
  const inputs = tokenizer(texts, { padding: true, truncation: true });
  const { text_embeds } = await textModel(inputs);
  return (text_embeds.tolist() as number[][]).map(normalize);
}

const imageVecs = await embedImages(imagePaths);
console.log(`이미지 ${imagePaths.length}장을 벡터(${imageVecs[0].length}차원)로 만들었습니다.\n`);

// ── 3. 제로샷 분류: 이미지 벡터와 가장 가까운 문장을 고릅니다 ───────────
const labels = ["a sunset over the sea", "a bar chart", "a screenshot of source code", "a red circle", "a cat"];
const labelVecs = await embedTexts(labels.map((l) => `a photo of ${l}`));

console.log("=== 제로샷 분류 (학습 없이 문장만으로 분류) ===");
imagePaths.forEach((p, i) => {
  // CLIP은 유사도에 100을 곱한 뒤 softmax로 확률을 만듭니다
  const logits = labelVecs.map((t) => cosine(imageVecs[i], t) * 100);
  const max = Math.max(...logits);
  const exps = logits.map((l) => Math.exp(l - max));
  const sum = exps.reduce((a, b) => a + b, 0);
  const ranked = labels.map((l, j) => ({ l, p: exps[j] / sum })).sort((a, b) => b.p - a.p);
  console.log(
    `${path.basename(p).padEnd(22)} → ${ranked[0].l} (${(ranked[0].p * 100).toFixed(1)}%)` +
      `   2위: ${ranked[1].l} (${(ranked[1].p * 100).toFixed(1)}%)`,
  );
});

// ── 4. 텍스트 → 이미지 검색: RAG의 검색 단계와 같은 구조입니다 ──────────
const queries = process.argv.slice(2).length
  ? process.argv.slice(2)
  : ["evening at the beach", "sales going up", "a bug in my program"];

console.log("\n=== 텍스트로 이미지 검색 (코사인 유사도 Top 2) ===");
const queryVecs = await embedTexts(queries);
queries.forEach((q, qi) => {
  const hits = imagePaths
    .map((p, i) => ({ p: path.basename(p), s: cosine(queryVecs[qi], imageVecs[i]) }))
    .sort((a, b) => b.s - a.s)
    .slice(0, 2);
  console.log(`"${q}" → ${hits.map((h) => `${h.p} (${h.s.toFixed(3)})`).join(", ")}`);
});
console.log("\n팁: npm run clip -- \"your query\" 처럼 검색어를 넘길 수 있습니다. CLIP 원본은 영어로 학습되어 영어 검색어가 잘 맞습니다.");
