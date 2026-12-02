// 데모 3: 해상도별 이미지 토큰 수를 실제 API로 세고 계산식과 비교합니다.
// countTokens API는 과금되지 않습니다. 필요: ANTHROPIC_API_KEY 또는 `ant auth login`
import Anthropic from "@anthropic-ai/sdk";
import sharp from "sharp";

const MODEL = "claude-opus-5-5";
const PRICE_PER_MTOK = 4; // Claude Opus 5.5 입력 단가 (USD / 100만 토큰)

// Claude 4.7 이후 모델(고해상도 등급)의 상한
const MAX_LONG_EDGE = 2576;
const MAX_VISUAL_TOKENS = 4784;

const sizes: Array<[number, number]> = [
  [200, 200],
  [1000, 1000],
  [1280, 720],
  [1920, 1080],
  [3840, 2160],
];

const tokensFor = (w: number, h: number) => Math.ceil(w / 28) * Math.ceil(h / 28);

// 문서의 규칙을 단순화한 추정: 상한을 넘으면 비율을 유지하며 줄입니다.
// (정확한 규칙은 Vision 문서의 "How Claude resizes and pads images" 참고)
function estimate(w: number, h: number) {
  let scale = Math.min(1, MAX_LONG_EDGE / Math.max(w, h));
  while (tokensFor(Math.floor(w * scale), Math.floor(h * scale)) > MAX_VISUAL_TOKENS) scale *= 0.995;
  const [sw, sh] = [Math.floor(w * scale), Math.floor(h * scale)];
  return { sw, sh, tokens: tokensFor(sw, sh) };
}

const client = new Anthropic();
const question = { type: "text" as const, text: "What is in this image?" };

// 이미지 없이 질문만 보냈을 때의 토큰 수 (기준선)
const base = await client.messages.countTokens({
  model: MODEL,
  messages: [{ role: "user", content: [question] }],
});

console.log("크기          계산식 추정            API 측정   1,000장 비용");
console.log("─".repeat(64));
for (const [w, h] of sizes) {
  // 내용과 무관하게 크기만 중요하므로 단색 이미지를 만듭니다
  const png = await sharp({ create: { width: w, height: h, channels: 3, background: "#2451c7" } })
    .png()
    .toBuffer();
  const res = await client.messages.countTokens({
    model: MODEL,
    messages: [
      {
        role: "user",
        content: [{ type: "image", source: { type: "base64", media_type: "image/png", data: png.toString("base64") } }, question],
      },
    ],
  });
  const measured = res.input_tokens - base.input_tokens;
  const est = estimate(w, h);
  const resized = est.sw !== w ? ` (→${est.sw}×${est.sh})` : "";
  const cost = (measured * 1000 * PRICE_PER_MTOK) / 1_000_000;
  console.log(
    `${`${w}×${h}`.padEnd(13)} ${`${est.tokens.toLocaleString()}${resized}`.padEnd(22)} ${measured.toLocaleString().padStart(8)}   $${cost.toFixed(2)}`,
  );
}
console.log("\n측정값 = (이미지+질문 토큰) − (질문만 토큰). 이미지 블록 앞뒤의 구분 토큰 때문에 몇 개 차이가 날 수 있습니다.");
