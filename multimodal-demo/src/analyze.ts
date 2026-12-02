// 데모 2: 에러 스크린샷을 Claude에 보내 JSON으로 받기 (구조화 출력)
// 필요: ANTHROPIC_API_KEY 환경 변수 또는 `ant auth login`
// 사용: npm run analyze -- [이미지 경로]   (기본값: samples/error-screenshot.png)
import fs from "node:fs";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { makeSamples } from "./make-samples.js";

const MODEL = "claude-opus-5-5";

// 받고 싶은 출력 형태를 스키마로 정합니다. 모델의 답이 이 형태를 따르도록 강제됩니다.
const ErrorReport = z.object({
  exceptionType: z.string().describe("예외 클래스 이름"),
  message: z.string().describe("예외 메시지 원문"),
  file: z.string().describe("우리 코드에서 예외가 난 파일"),
  line: z.number().int().describe("그 파일의 줄 번호"),
  method: z.string().describe("클래스.메서드"),
  callChain: z.array(z.string()).describe("우리 코드 프레임만, 바깥쪽 호출부터 순서대로"),
  likelyCause: z.string().describe("한국어로 한두 문장"),
  suggestedFix: z.string().describe("한국어로 한두 문장"),
  confidence: z.enum(["high", "medium", "low"]),
});

await makeSamples();
const imagePath = process.argv[2] ?? "./samples/error-screenshot.png";
const mediaType = imagePath.endsWith(".png") ? "image/png" : imagePath.match(/\.jpe?g$/) ? "image/jpeg" : "image/webp";
const data = fs.readFileSync(imagePath).toString("base64");

const client = new Anthropic();

const response = await client.messages.parse({
  model: MODEL,
  max_tokens: 16000,
  output_config: {
    effort: "low", // 간단한 추출 작업이라 낮은 effort로 충분합니다
    format: zodOutputFormat(ErrorReport),
  },
  messages: [
    {
      role: "user",
      content: [
        // 팁: 이미지를 먼저, 질문을 뒤에 둡니다
        { type: "image", source: { type: "base64", media_type: mediaType, data } },
        {
          type: "text",
          text:
            "이 스크린샷은 서버 에러 로그입니다. 이미지에 보이는 내용만 근거로 분석하세요. " +
            "프레임워크 프레임은 제외하고 com.example 패키지 코드만 callChain에 넣으세요. " +
            "이미지에서 읽을 수 없는 값은 추측하지 말고 confidence를 low로 두세요.",
        },
      ],
    },
  ],
});

if (response.stop_reason === "refusal") {
  console.error("모델이 요청을 거절했습니다:", response.stop_details);
  process.exit(1);
}

console.log("=== 구조화 출력 ===");
console.log(JSON.stringify(response.parsed_output, null, 2));

const u = response.usage;
console.log(`\n입력 토큰 ${u.input_tokens.toLocaleString()} (이미지 포함) · 출력 토큰 ${u.output_tokens.toLocaleString()}`);
